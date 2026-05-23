import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkUsage, trackUsage } from "@/lib/usage";

interface SpotifyTrack {
  name: string;
  artists: { name: string }[];
  album?: { name: string; images?: { url: string }[] };
  duration_ms?: number;
  uri?: string;
}

function extractPlaylistId(url: string): string | null {
  const match = url.match(/playlist\/([a-zA-Z0-9]+)(?:[/?#].*)?$/);
  if (match) return match[1];
  const loose = url.match(/playlist\/([a-zA-Z0-9]+)/);
  return loose ? loose[1] : null;
}

async function fetchEmbedPage(playlistId: string): Promise<string> {
  const url = `https://open.spotify.com/embed/playlist/${playlistId}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
      },
    });

    if (!res.ok) {
      throw new Error(`Spotify embed returned HTTP ${res.status}`);
    }

    return res.text();
  } finally {
    clearTimeout(timeout);
  }
}

function parseTracksFromHtml(html: string, playlistId: string): {
  tracks: SpotifyTrack[];
  playlistName: string;
  coverArt?: string;
} {
  // Try __NEXT_DATA__ first (embed v2)
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nextDataMatch) {
    try {
      const data = JSON.parse(nextDataMatch[1]);

      // Try several known paths Spotify has used
      const candidates = [
        data?.props?.pageProps?.state?.data?.entity,
        data?.props?.pageProps?.state?.data,
        data?.props?.pageProps?.data?.entity,
        data?.props?.pageProps?.initialState?.entities?.items?.[`spotify:playlist:${playlistId}`],
      ];

      for (const entity of candidates) {
        if (!entity) continue;

        const playlistName = entity.name || entity.title || "Spotify Playlist";
        const coverArt =
          entity.coverArt?.sources?.[0]?.url ||
          entity.images?.[0]?.url;

        // trackList style (embed v2)
        const trackList: any[] = entity.trackList || entity.tracks?.items || [];
        if (trackList.length > 0) {
          const tracks: SpotifyTrack[] = trackList.map((t: any) => {
            const trackObj = t.track || t;
            return {
              name: t.title || trackObj.name || "Unknown Track",
              artists: t.subtitle
                ? [{ name: t.subtitle }]
                : (trackObj.artists || []).map((a: any) => ({ name: a.name })),
              duration_ms: t.duration || trackObj.duration_ms || 0,
              uri: t.uri || trackObj.uri,
              album: coverArt
                ? { name: playlistName, images: [{ url: coverArt }] }
                : undefined,
            };
          });
          return { tracks, playlistName, coverArt };
        }
      }
    } catch {
      // Fall through to regex parsing
    }
  }

  // Fallback: try to extract track names from the HTML directly via JSON-LD or meta
  const jsonLdMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  if (jsonLdMatch) {
    try {
      const ld = JSON.parse(jsonLdMatch[1]);
      const playlistName = ld?.name || "Spotify Playlist";
      const items: any[] = ld?.track || ld?.tracks || [];
      if (items.length > 0) {
        const tracks: SpotifyTrack[] = items.map((t: any) => ({
          name: t.name || t["@name"] || "Unknown",
          artists: t.byArtist ? [{ name: t.byArtist.name }] : [],
          duration_ms: 0,
        }));
        return { tracks, playlistName };
      }
    } catch {
      // Ignore
    }
  }

  throw new Error(
    "Could not extract playlist data. The playlist may be private, or Spotify's embed structure has changed. Try a different public playlist."
  );
}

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

    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing playlist URL" }, { status: 400 });
    }

    const playlistId = extractPlaylistId(url);
    if (!playlistId) {
      return NextResponse.json({ error: "Invalid Spotify playlist URL" }, { status: 400 });
    }

    const html = await fetchEmbedPage(playlistId);
    const { tracks, playlistName, coverArt } = parseTracksFromHtml(html, playlistId);

    if (tracks.length === 0) {
      return NextResponse.json(
        { error: "No tracks found. The playlist may be empty or private." },
        { status: 404 }
      );
    }

    await trackUsage({ userId, guestSessionId, guestIp, tool: "spotify", isAdmin });
    return NextResponse.json({
      success: true,
      playlistId,
      playlistName,
      coverArt,
      count: tracks.length,
      tracks,
    });
  } catch (err: any) {
    console.error("[spotify/playlist]", err?.message);
    return NextResponse.json(
      { error: err.message || "Failed to fetch playlist" },
      { status: 500 }
    );
  }
}
