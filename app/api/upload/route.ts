import { NextRequest, NextResponse } from "next/server";
import { starnestFetch, getStarnestHeaders } from "@/lib/starnest";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    const tier = (session?.user?.plan as string) || "guest";
    const isAdmin = session?.user?.isAdmin ?? false;
    const guestSessionId = request.headers.get("x-guest-session-id") || undefined;
    const guestIp = request.headers.get("x-forwarded-for") || undefined;

    const usageCheck = await checkUsage({ userId, guestSessionId, guestIp, tier, isAdmin });
    if (!usageCheck.allowed) {
      return NextResponse.json(
        { error: "Daily usage limit reached", usage: usageCheck },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Backend only accepts PDFs for file search
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are supported for upload." },
        { status: 400 }
      );
    }

    // Validate file size (50 MB max)
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 50 MB." },
        { status: 413 }
      );
    }

    // Read file into buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Build multipart body manually so we can control headers exactly
    const boundary = `----FormBoundary${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
    const contentType = file.type || "application/octet-stream";

    const pre = Buffer.from(
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${file.name}"\r\n` +
      `Content-Type: ${contentType}\r\n\r\n`,
      "utf-8"
    );
    const post = Buffer.from(`\r\n--${boundary}--\r\n`, "utf-8");

    const body = Buffer.concat([pre, buffer, post]);

    const headers = getStarnestHeaders({
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
    });

    async function tryUpload() {
      const res = await starnestFetch("/api/files/upload", {
        method: "POST",
        headers,
        body,
        fallback: false,
      });
      const responseText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        return { ok: false, status: res.status, data: { error: "Invalid response from backend", raw: responseText } };
      }
      if (!res.ok) {
        const isInternal = data.errorCode === "INTERNAL_EXCEPTION" || data.error === "INTERNAL_EXCEPTION";
        return {
          ok: false,
          status: res.status,
          data: {
            error: isInternal
              ? "The upload service is temporarily unavailable. Please try again shortly."
              : data.message || data.error || `Backend error: ${res.status}`,
            raw: data,
          },
        };
      }
      return { ok: true, data };
    }

    const primary = await tryUpload();
    if (primary.ok) {
      await trackUsage({ userId, guestSessionId, guestIp, tool: "upload", isAdmin });
      return NextResponse.json(primary.data);
    }

    // Retry once on internal exception before falling back
    const isPrimaryInternal = primary.data.error?.includes("temporarily unavailable");
    if (isPrimaryInternal) {
      await new Promise((r) => setTimeout(r, 500));
      const retry = await tryUpload();
      if (retry.ok) {
        await trackUsage({ userId, guestSessionId, guestIp, tool: "upload", isAdmin });
        return NextResponse.json(retry.data);
      }
    }

    // Fallback
    const fallback = await starnestFetch("/api/files/upload", {
      method: "POST",
      headers,
      body,
      fallback: true,
    });
    const fallbackText = await fallback.text();
    let fallbackData: any = {};
    try {
      fallbackData = JSON.parse(fallbackText);
    } catch {
      return NextResponse.json(primary.data, { status: primary.status });
    }

    if (fallback.ok) {
      await trackUsage({ userId, guestSessionId, guestIp, tool: "upload", isAdmin });
      return NextResponse.json(fallbackData);
    }

    return NextResponse.json(primary.data, { status: primary.status });
  } catch (error: any) {
    logger.error("Upload API error", { error });
    return NextResponse.json(
      { error: error.message || "Failed to upload file" },
      { status: 500 }
    );
  }
}
