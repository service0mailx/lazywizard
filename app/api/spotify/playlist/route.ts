import { NextRequest, NextResponse } from "next/server";

const CLIENT_ID = "5e87cb9e103b4d41a68f61fa7dc72733";
const CLIENT_SECRET = "9f968a5401c1430ea4928195c9efa026";

interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface SpotifyTrack {
  name: string;
  artists: { name: string }[];
  album?: { name: string; images?: { url: string }[] };
  duration_ms?: number;
}

function extractPlaylistId(url: string): string | null {
  const match = url.match(/playlist\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

async function getAccessToken(): Promise<string> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spotify auth failed: ${res.status} ${text}`);
  }

  const data: SpotifyTokenResponse = await res.json();
  return data.access_token;
}

async function fetchPlaylistTracks(playlistId: string, token: string): Promise<SpotifyTrack[]> {
  const tracks: SpotifyTrack[] = [];
  let url: string | null = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100`;

  while (url) {
    const response: Response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Spotify API error: ${response.status} ${text}`);
    }

    const pageData: any = await response.json();
    for (const item of pageData.items || []) {
      const track = item.track;
      if (track) {
        tracks.push({
          name: track.name,
          artists: track.artists.map((a: { name: string }) => ({ name: a.name })),
          album: track.album
            ? {
                name: track.album.name,
                images: track.album.images,
              }
            : undefined,
          duration_ms: track.duration_ms,
        });
      }
    }

    url = pageData.next || null;
  }

  return tracks;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing playlist URL" }, { status: 400 });
    }

    const playlistId = extractPlaylistId(url);
    if (!playlistId) {
      return NextResponse.json({ error: "Invalid Spotify playlist URL" }, { status: 400 });
    }

    const token = await getAccessToken();
    const tracks = await fetchPlaylistTracks(playlistId, token);

    return NextResponse.json({
      success: true,
      playlistId,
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
