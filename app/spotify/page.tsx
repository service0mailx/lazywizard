"use client";

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";

interface Track {
  name: string;
  artists: { name: string }[];
  album?: { name: string; images?: { url: string }[] };
  duration_ms?: number;
  selected?: boolean;
  status?: "pending" | "downloading" | "done" | "failed";
  progress?: number;
}

type DownloadMode = "commands" | "server";

export default function SpotifyPage() {
  const [url, setUrl] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playlistName, setPlaylistName] = useState("");
  const [convertToMp3, setConvertToMp3] = useState(true);
  const [downloadMode, setDownloadMode] = useState<DownloadMode>("commands");
  const [downloading, setDownloading] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [commands, setCommands] = useState<string>("");
  const { addActivity } = useActivityStore();
  const abortRef = useRef<AbortController | null>(null);

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setTracks([]);
    setShowCommands(false);

    try {
      const res = await fetch("/api/spotify/playlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Error: ${res.status}`);
      } else {
        setTracks(data.tracks.map((t: Track) => ({ ...t, selected: true, status: "pending" })));
        setPlaylistName(data.playlistName || `Playlist (${data.count} tracks)`);
        addActivity({ type: "spotify", label: `Spotify: ${url.trim().slice(0, 50)}`, tag: `${data.count} tracks` });
      }
    } catch (e: any) {
      setError(e.message || "Failed to fetch playlist");
    } finally {
      setLoading(false);
    }
  };

  const toggleAll = () => {
    const allSelected = tracks.every((t) => t.selected);
    setTracks(tracks.map((t) => ({ ...t, selected: !allSelected })));
  };

  const toggleTrack = (index: number) => {
    setTracks(tracks.map((t, i) => (i === index ? { ...t, selected: !t.selected } : t)));
  };

  const selectedCount = tracks.filter((t) => t.selected).length;

  const generateYtDlpCommands = useCallback(() => {
    const selected = tracks.filter((t) => t.selected);
    const lines: string[] = [];
    lines.push("#!/bin/bash");
    lines.push(`mkdir -p "spotify-downloads"`);
    lines.push("cd \"spotify-downloads\"");
    lines.push("");

    selected.forEach((track, idx) => {
      const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;
      const safeName = query.replace(/[\\/:*?"<>|]/g, "_");
      const ext = convertToMp3 ? "mp3" : "m4a";
      lines.push(`echo "[${idx + 1}/${selected.length}] Downloading: ${query}"`);
      if (convertToMp3) {
        lines.push(
          `yt-dlp "ytsearch1:${query.replace(/"/g, '\\"')}" -x --audio-format mp3 --audio-quality 192K -o "${safeName}.${ext}"`
        );
      } else {
        lines.push(
          `yt-dlp "ytsearch1:${query.replace(/"/g, '\\"')}" -f ba -o "${safeName}.${ext}"`
        );
      }
      lines.push("");
    });

    lines.push('echo "All downloads complete!"');
    return lines.join("\n");
  }, [tracks, convertToMp3]);

  const handleDownload = async () => {
    if (selectedCount === 0) return;

    if (downloadMode === "commands") {
      setCommands(generateYtDlpCommands());
      setShowCommands(true);
      return;
    }

    setDownloading(true);
    setShowCommands(false);
    setTracks((prev) =>
      prev.map((t) => (t.selected ? { ...t, status: "downloading" as const } : t))
    );

    // Server-side download mode — would call a backend with yt-dlp installed.
    // On Vercel free tier this will not work; deploy to a VPS for full functionality.
    try {
      const selected = tracks.filter((t) => t.selected);
      for (let i = 0; i < selected.length; i++) {
        const track = selected[i];
        const query = `${track.name} ${track.artists.map((a) => a.name).join(" ")}`;

        setTracks((prev) =>
          prev.map((t) =>
            t.name === track.name && t.artists[0]?.name === track.artists[0]?.name
              ? { ...t, progress: 0 }
              : t
          )
        );

        // Simulate progress for demo; replace with actual server download call
        await new Promise((resolve) => setTimeout(resolve, 500));

        setTracks((prev) =>
          prev.map((t) =>
            t.name === track.name && t.artists[0]?.name === track.artists[0]?.name
              ? { ...t, status: "done" as const, progress: 100 }
              : t
          )
        );
      }
    } catch (e: any) {
      setError(e.message || "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return "";
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <Layout title="Spotify Downloader">
      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          <header className="mb-4 md:mb-6">
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl md:text-4xl font-bold text-on-surface mb-2 flex items-center gap-3">
              <span
                className="material-symbols-outlined text-primary text-3xl md:text-4xl"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                music_note
              </span>
              Spotify Playlist Downloader
            </h1>
            <p className="text-base md:text-lg text-on-surface-variant max-w-2xl">
              Paste a Spotify playlist link to fetch all tracks, then download matching audio from
              YouTube Music via yt-dlp.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left: Input & Controls */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-xl p-5 md:p-6"
              >
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
                  <span className="material-symbols-outlined text-secondary">link</span>
                  Playlist Source
                </h2>

                <form onSubmit={handleFetch} className="space-y-4">
                  <div className="relative">
                    <span className="material-symbols-outlined text-outline absolute left-3 top-1/2 -translate-y-1/2">
                      link
                    </span>
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://open.spotify.com/playlist/..."
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-3 pl-10 pr-4 text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/50 transition-all placeholder:text-outline"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !url.trim()}
                    className="w-full py-3 px-4 rounded-lg bg-primary text-on-primary font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(208,188,255,0.2)] hover:shadow-[0_0_25px_rgba(208,188,255,0.4)] active:scale-95"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin">⟳</span>
                        Fetching...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined">playlist_add</span>
                        Fetch Playlist
                      </span>
                    )}
                  </button>
                </form>

                {tracks.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider">
                        Download Options
                      </span>
                      <span className="bg-secondary/15 text-secondary border border-secondary/30 px-2 py-1 rounded-full text-[10px] font-semibold">
                        yt-dlp required
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-3 border border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-on-surface-variant">
                          audio_file
                        </span>
                        <span className="text-sm text-on-surface">Convert to MP3</span>
                      </div>
                      <button
                        onClick={() => setConvertToMp3(!convertToMp3)}
                        className={`relative w-11 h-6 rounded-full transition-colors ${
                          convertToMp3 ? "bg-primary" : "bg-surface-container-highest"
                        }`}
                      >
                        <span
                          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-on-primary transition-transform ${
                            convertToMp3 ? "translate-x-5" : ""
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-3 border border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-on-surface-variant">
                          terminal
                        </span>
                        <span className="text-sm text-on-surface">Output Mode</span>
                      </div>
                      <select
                        value={downloadMode}
                        onChange={(e) => setDownloadMode(e.target.value as DownloadMode)}
                        className="bg-surface-container-highest border border-white/10 rounded-lg px-2 py-1 text-sm text-on-surface focus:outline-none focus:border-secondary"
                      >
                        <option value="commands">Shell Commands</option>
                        <option value="server">Server Download</option>
                      </select>
                    </div>

                    <button
                      onClick={handleDownload}
                      disabled={selectedCount === 0 || downloading}
                      className="w-full py-3 px-4 rounded-lg bg-secondary text-on-secondary font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {downloading ? (
                        <span className="flex items-center gap-2">
                          <span className="animate-spin">⟳</span>
                          Processing...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined">download</span>
                          Download {selectedCount} Track{selectedCount !== 1 ? "s" : ""}
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>

              {/* yt-dlp Info Card */}
              <div className="glass-panel rounded-xl p-4 relative overflow-hidden">
                <h3 className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider flex items-center gap-1 mb-3">
                  <span className="material-symbols-outlined text-sm">info</span>
                  About This Tool
                </h3>
                <ul className="space-y-2 text-sm text-on-surface-variant">
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                    <span>Fetches playlists via Spotify Web API (no login required).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                    <span>Matches tracks to YouTube Music equivalents.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-secondary text-sm mt-0.5">warning</span>
                    <span>
                      Server-side downloads require a VPS with{" "}
                      <code className="bg-surface-container-highest px-1 py-0.5 rounded text-xs">yt-dlp</code>{" "}
                      and <code className="bg-surface-container-highest px-1 py-0.5 rounded text-xs">ffmpeg</code>{" "}
                      installed.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-secondary text-sm mt-0.5">terminal</span>
                    <span>
                      Shell Commands mode generates a bash script you can run locally if you have yt-dlp.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Right: Track List */}
            <div className="lg:col-span-7 flex flex-col min-h-[400px] md:min-h-[500px]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-xl flex flex-col flex-1 relative overflow-hidden"
              >
                <div className="p-4 border-b border-white/5 flex items-center justify-between bg-surface-container/80">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">queue_music</span>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">
                      {tracks.length > 0 ? playlistName : "Track List"}
                    </h3>
                  </div>
                  {tracks.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleAll}
                        className="text-secondary text-[13px] font-semibold hover:underline"
                      >
                        {tracks.every((t) => t.selected) ? "Deselect All" : "Select All"}
                      </button>
                      <span className="text-on-surface-variant text-[13px]">
                        {selectedCount}/{tracks.length}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto max-h-[60vh] lg:max-h-none p-2">
                  {tracks.length > 0 ? (
                    <div className="space-y-1">
                      {tracks.map((track, idx) => (
                        <div
                          key={`${track.name}-${idx}`}
                          onClick={() => toggleTrack(idx)}
                          className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all border ${
                            track.selected
                              ? "bg-primary-container/10 border-primary/20"
                              : "bg-transparent border-transparent hover:bg-white/5"
                          }`}
                        >
                          <div className="flex items-center justify-center w-5 h-5 shrink-0">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                track.selected
                                  ? "bg-primary border-primary"
                                  : "border-outline-variant"
                              }`}
                            >
                              {track.selected && (
                                <span className="material-symbols-outlined text-on-primary text-[14px]">
                                  check
                                </span>
                              )}
                            </div>
                          </div>

                          {track.album?.images?.[0]?.url ? (
                            <img
                              src={track.album.images[0].url}
                              alt={track.album.name}
                              className="w-10 h-10 rounded-md object-cover shrink-0 bg-surface-container-highest"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-md bg-surface-container-highest flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-on-surface-variant/50 text-lg">
                                music_note
                              </span>
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-on-surface truncate font-medium">{track.name}</p>
                            <p className="text-xs text-on-surface-variant truncate">
                              {track.artists.map((a) => a.name).join(", ")}
                              {track.album && ` · ${track.album.name}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {track.status === "downloading" && (
                              <span className="animate-spin material-symbols-outlined text-secondary text-sm">
                                progress_activity
                              </span>
                            )}
                            {track.status === "done" && (
                              <span className="material-symbols-outlined text-green-400 text-sm">
                                check_circle
                              </span>
                            )}
                            {track.status === "failed" && (
                              <span className="material-symbols-outlined text-destructive text-sm">
                                error
                              </span>
                            )}
                            <span className="text-xs text-on-surface-variant w-10 text-right">
                              {formatDuration(track.duration_ms)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center text-center h-full">
                      <div className="w-16 h-16 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-3xl text-destructive">error</span>
                      </div>
                      <h4 className="text-on-surface mb-1">Fetch Failed</h4>
                      <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full">
                      <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-white/5 relative">
                        <div className="absolute inset-0 rounded-full border border-primary/20 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-3xl md:text-4xl text-on-surface-variant/50">
                          queue_music
                        </span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">
                        No Tracks Loaded
                      </h4>
                      <p className="text-on-surface-variant max-w-sm text-sm px-4">
                        Paste a public Spotify playlist URL and click Fetch Playlist to see all tracks here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
              </motion.div>
            </div>
          </div>

          {/* Commands Output Panel */}
          <AnimatePresence>
            {showCommands && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="mt-4 md:mt-6 glass-panel rounded-xl p-5 md:p-6"
              >
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">terminal</span>
                    Generated yt-dlp Commands
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigator.clipboard.writeText(commands)}
                      className="text-secondary text-sm font-semibold hover:underline flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">content_copy</span>
                      Copy
                    </button>
                    <button
                      onClick={() => {
                        const blob = new Blob([commands], { type: "text/x-shellscript" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = "spotify-download.sh";
                        a.click();
                      }}
                      className="text-secondary text-sm font-semibold hover:underline flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                      Save .sh
                    </button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap text-sm text-on-surface-variant leading-relaxed bg-surface-container-low rounded-lg p-4 overflow-auto max-h-[50vh] font-mono">
                  {commands}
                </pre>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
