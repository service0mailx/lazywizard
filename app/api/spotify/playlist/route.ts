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
  const match = url.match(/playlist\/([a-zA-Z0-9]+)(?:\?.*)?$/);
  if (match) return match[1];
  // Also try with any trailing path/query
  const loose = url.match(/playlist\/([a-zA-Z0-9]+)/);
  return loose ? loose[1] : null;
}

async function fetchEmbedPage(playlistId: string): Promise<string> {
  const url = `https://open.spotify.com/embed/playlist/${playlistId}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Spotify embed page error: ${res.status} ${text.slice(0, 200)}`);
  }

  return res.text();
}

function parseTracksFromHtml(html: string): {
  tracks: SpotifyTrack[];
  playlistName: string;
  coverArt?: string;
} {
  // Extract __NEXT_DATA__ JSON from the embed page
  const match = html.match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
  );

  if (!match) {
    throw new Error(
      "Could not find playlist data in Spotify embed page. The playlist may be private or the page structure has changed."
    );
  }

  let data: any;
  try {
    data = JSON.parse(match[1]);
  } catch {
    throw new Error("Failed to parse Spotify embed page data");
  }

  const state = data?.props?.pageProps?.state;
  const entity = state?.data?.entity;

  if (!entity) {
    throw new Error("Playlist data not found in embed page");
  }

  const playlistName = entity.name || "Unknown Playlist";
  const coverArt = entity.coverArt?.sources?.[0]?.url;

  const trackList: any[] = entity.trackList || [];

  const tracks: SpotifyTrack[] = trackList.map((t: any) => ({
    name: t.title || "Unknown Track",
    artists: t.subtitle ? [{ name: t.subtitle }] : [],
    duration_ms: t.duration || 0,
    uri: t.uri,
    album: coverArt
      ? { name: playlistName, images: [{ url: coverArt }] }
      : undefined,
  }));

  return { tracks, playlistName, coverArt };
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
      return NextResponse.json(
        { error: "Missing playlist URL" },
        { status: 400 }
      );
    }

    const playlistId = extractPlaylistId(url);
    if (!playlistId) {
      return NextResponse.json(
        { error: "Invalid Spotify playlist URL" },
        { status: 400 }
      );
    }

    const html = await fetchEmbedPage(playlistId);
    const { tracks, playlistName, coverArt } = parseTracksFromHtml(html);

    if (tracks.length === 0) {
      return NextResponse.json(
        { error: "No tracks found in this playlist. It may be empty or private." },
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
    return NextResponse.json(
      { error: err.message || "Failed to fetch playlist" },
      { status: 500 }
    );
  }
}
