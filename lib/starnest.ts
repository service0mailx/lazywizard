import { request } from "https";
import crypto from "crypto";

export interface StarnestResponse {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
  json: () => Promise<any>;
}

interface FetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string | Buffer;
  timeout?: number;
}

const KID = process.env.STARNEST_KID || "36ccfe00-78fc-4cab-9c5b-5460b0c78513";
const PRIMARY_BASE = "https://api-aichat.starnestsolution.com";
const FALLBACK_BASE = "https://api-akeyboard.starnestsolution.com";

/* ------------------------------------------------------------------ */
/* Circuit breaker                                                    */
/* ------------------------------------------------------------------ */

interface CircuitState {
  failures: number;
  lastFailure: number;
  open: boolean;
}

const circuits = new Map<string, CircuitState>();

const CIRCUIT_THRESHOLD = 3;
const CIRCUIT_COOLDOWN_MS = 30000;

function getCircuit(host: string): CircuitState {
  if (!circuits.has(host)) {
    circuits.set(host, { failures: 0, lastFailure: 0, open: false });
  }
  return circuits.get(host)!;
}

function isCircuitOpen(host: string): boolean {
  const state = getCircuit(host);
  if (!state.open) return false;
  if (Date.now() - state.lastFailure > CIRCUIT_COOLDOWN_MS) {
    state.open = false;
    state.failures = 0;
    return false;
  }
  return true;
}

function recordSuccess(host: string) {
  const state = getCircuit(host);
  state.failures = 0;
  state.open = false;
}

function recordFailure(host: string) {
  const state = getCircuit(host);
  state.failures++;
  state.lastFailure = Date.now();
  if (state.failures >= CIRCUIT_THRESHOLD) {
    state.open = true;
  }
}

/* ------------------------------------------------------------------ */
/* Signature & headers                                                */
/* ------------------------------------------------------------------ */

export function generateSignature(): string {
  const epoch = Math.floor(Date.now() / 1000).toString();
  const signatureValue = crypto
    .createHash("sha256")
    .update(`${KID}${epoch}90`)
    .digest("hex");
  return `Signature kid=${KID}&algorithm=sha256&timestamp=${epoch}&validity=90&userId=&value=${signatureValue}`;
}

export function getStarnestHeaders(
  extra: Record<string, string> = {}
): Record<string, string> {
  return {
    Authorization: generateSignature(),
    "package-id": "starnest.aichat.aichatbot.assistant",
    "device-id": "web-client-001",
    isUserInAdMode: "false",
    ...extra,
  };
}

/* ------------------------------------------------------------------ */
/* Core fetch with timeout and SSL validation                         */
/* ------------------------------------------------------------------ */

function fetchWithTimeout(
  url: string,
  options: FetchOptions = {}
): Promise<StarnestResponse> {
  return new Promise((resolve, reject) => {
    const timeout = options.timeout ?? 30000;
    const timer = setTimeout(() => {
      reject(new Error(`Request timeout after ${timeout}ms`));
    }, timeout);

    const req = request(
      url,
      {
        method: options.method || "GET",
        headers: options.headers,
      },
      (res) => {
        clearTimeout(timer);
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          resolve({
            ok: (res.statusCode || 0) < 400,
            status: res.statusCode || 0,
            text: async () => data,
            json: async () => JSON.parse(data),
          });
        });
      }
    );

    req.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

interface StarnestFetchOptions extends FetchOptions {
  fallback?: boolean;
  retryInternal?: boolean;
}

export async function starnestFetch(
  endpoint: string,
  options: StarnestFetchOptions = {}
): Promise<StarnestResponse> {
  const primaryUrl = `${PRIMARY_BASE}${endpoint}`;
  const primaryHost = new URL(primaryUrl).host;

  if (isCircuitOpen(primaryHost)) {
    if (!options.fallback) {
      throw new Error("Service temporarily unavailable (circuit breaker open)");
    }
    const fallbackUrl = `${FALLBACK_BASE}${endpoint}`;
    const res = await fetchWithTimeout(fallbackUrl, options);
    if (res.ok) recordSuccess(primaryHost);
    return res;
  }

  try {
    let res = await fetchWithTimeout(primaryUrl, options);

    if (!res.ok && options.retryInternal) {
      const data = await res.json().catch(() => ({}));
      if (res.status >= 500 || data.errorCode === "INTERNAL_EXCEPTION") {
        await new Promise((r) => setTimeout(r, 500));
        const retry = await fetchWithTimeout(primaryUrl, options);
        if (retry.ok) {
          recordSuccess(primaryHost);
          return retry;
        }
        res = retry;
      }
    }

    if (res.ok) {
      recordSuccess(primaryHost);
    } else {
      recordFailure(primaryHost);
    }

    if (!res.ok && options.fallback) {
      const fallbackUrl = `${FALLBACK_BASE}${endpoint}`;
      const fallbackRes = await fetchWithTimeout(fallbackUrl, options);
      if (fallbackRes.ok) recordSuccess(primaryHost);
      return fallbackRes;
    }

    return res;
  } catch (err) {
    recordFailure(primaryHost);

    if (options.fallback) {
      const fallbackUrl = `${FALLBACK_BASE}${endpoint}`;
      return fetchWithTimeout(fallbackUrl, options);
    }

    throw err;
  }
}
