"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useActivityStore } from "../hooks/useActivityStore";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

interface Track {
  name: string;
  artists: { name: string }[];
  album?: { name: string; images?: { url: string }[] };
  duration_ms?: number;
  selected?: boolean;
  status?: "pending" | "downloading" | "done" | "failed";
}

export default function SpotifyPage() {
  const [url, setUrl] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playlistName, setPlaylistName] = useState("");
  const [convertToMp3, setConvertToMp3] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const { addActivity } = useActivityStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const allowed = await checkUsage("spotify");
    if (!allowed) return;

    setLoading(true);
    setError("");
    setTracks([]);

    try {
      const res = await fetch("/api/spotify/playlist", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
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

  const downloadSingle = async (track: Track) => {
    const allowed = await checkUsage("spotify");
    if (!allowed) return;

    setTracks((prev) =>
      prev.map((t) => (t.name === track.name ? { ...t, status: "downloading" } : t))
    );

    try {
      const res = await fetch("/api/spotify/download", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({
          tracks: [{ name: track.name, artists: track.artists }],
          convertToMp3,
        }),
      });

      if (!res.ok) {
        setTracks((prev) =>
          prev.map((t) => (t.name === track.name ? { ...t, status: "failed" } : t))
        );
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const ext = convertToMp3 ? "mp3" : "m4a";
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${track.name.replace(/[\\/:*?"<>|]/g, "_")}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);

      setTracks((prev) =>
        prev.map((t) => (t.name === track.name ? { ...t, status: "done" } : t))
      );
    } catch {
      setTracks((prev) =>
        prev.map((t) => (t.name === track.name ? { ...t, status: "failed" } : t))
      );
    }
  };

  const handleDownloadAll = async () => {
    if (selectedCount === 0) return;
    setDownloading(true);

    const selected = tracks.filter((t) => t.selected);
    for (const track of selected) {
      await downloadSingle(track);
    }

    setDownloading(false);
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return "";
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <Layout title="Spotify Downloader">
      <div className="flex-1 overflow-auto p-4 md:p-6 relative">
        {/* Background glow */}
        <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(6,182,212,0.06)_0%,transparent_70%)] rounded-full -top-[100px] right-[10%] pointer-events-none z-0" />
        <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(59,130,246,0.05)_0%,transparent_70%)] rounded-full bottom-[10%] -left-[100px] pointer-events-none z-0" />

        <div className="max-w-6xl mx-auto relative z-10">
          {/* Page Header */}
          <motion.header
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20 flex items-center justify-center mx-auto mb-4 relative">
              <div className="absolute inset-0 bg-cyan-500 rounded-2xl blur-xl opacity-10" />
              <span className="material-symbols-outlined text-cyan-400 text-3xl relative" style={{ fontVariationSettings: "'FILL' 1" }}>music_note</span>
            </div>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-2">
              Spotify Playlist Downloader
            </h1>
            <p className="text-on-surface-variant max-w-md mx-auto">
              Paste a Spotify playlist link to fetch all tracks. Select songs and download them as MP3.
            </p>
          </motion.header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left: Input & Controls */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                {/* Gradient border input */}
                <div className="relative mb-4">
                  <div className="absolute inset-[-2px] rounded-[18px] bg-gradient-to-r from-cyan-500 to-blue-500 opacity-60" />
                  <div className="relative bg-[#111827]/90 backdrop-blur-xl rounded-2xl p-1">
                    <form onSubmit={handleFetch} className="space-y-3">
                      <div className="flex items-center px-4 py-3">
                        <span className="material-symbols-outlined text-gray-400 mr-3 text-[20px]">link</span>
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder="https://open.spotify.com/playlist/..."
                          className="w-full bg-transparent border-none text-on-surface placeholder:text-gray-500 focus:ring-0 outline-none text-base"
                        />
                      </div>
                      <div className="px-2 pb-1">
                        <button
                          type="submit"
                          disabled={loading || !url.trim()}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                        >
                          {loading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin">progress_activity</span>
                              Fetching...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined">playlist_add</span>
                              Fetch Playlist
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Status */}
                <div className="glass-panel rounded-xl p-4 relative overflow-hidden mb-4">
                  <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-0" />
                  <div className="flex items-center justify-between z-10 relative">
                    <span className="text-on-surface text-sm">{loading ? "Fetching tracks..." : tracks.length > 0 ? `${tracks.length} tracks loaded` : "System Idle"}</span>
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${loading ? "bg-cyan-400 animate-pulse" : tracks.length > 0 ? "bg-green-400" : "bg-gray-500"}`} />
                      <span className="text-[13px] font-semibold text-on-surface-variant">{loading ? "Running" : tracks.length > 0 ? "Ready" : "Idle"}</span>
                    </div>
                  </div>
                  <div className="w-full h-1 bg-surface-container-highest rounded-full overflow-hidden z-10 relative mt-2">
                    <div className={`h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500 ${loading ? "w-full animate-pulse" : "w-0"}`} />
                  </div>
                </div>

                {tracks.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-on-surface-variant uppercase tracking-wider">
                        Download Options
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-3 border border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-on-surface-variant">audio_file</span>
                        <span className="text-sm text-on-surface">Convert to MP3</span>
                      </div>
                      <button
                        onClick={() => setConvertToMp3(!convertToMp3)}
                        className={`relative w-11 h-6 rounded-full transition-colors ${convertToMp3 ? "bg-cyan-500" : "bg-surface-container-highest"}`}
                      >
                        <span
                          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${convertToMp3 ? "translate-x-5" : ""}`}
                        />
                      </button>
                    </div>

                    <button
                      onClick={handleDownloadAll}
                      disabled={selectedCount === 0 || downloading}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                    >
                      {downloading ? (
                        <>
                          <span className="material-symbols-outlined animate-spin">progress_activity</span>
                          Downloading {selectedCount}...
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined">download</span>
                          Download {selectedCount} Track{selectedCount !== 1 ? "s" : ""}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>

              {/* About card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-panel rounded-2xl p-4 relative overflow-hidden"
              >
                <h3 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] flex items-center gap-1.5 mb-3">
                  <span className="material-symbols-outlined text-sm">info</span>
                  About This Tool
                </h3>
                <ul className="space-y-2 text-sm text-on-surface-variant">
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-cyan-400 text-sm mt-0.5">check_circle</span>
                    <span>Fetches playlists via Spotify embed pages (no login required).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-cyan-400 text-sm mt-0.5">check_circle</span>
                    <span>Matches tracks to YouTube Music equivalents.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-cyan-400 text-sm mt-0.5">check_circle</span>
                    <span>Select specific tracks and download them individually as MP3.</span>
                  </li>
                </ul>
              </motion.div>
            </div>

            {/* Right: Track List */}
            <div className="lg:col-span-7 flex flex-col min-h-[400px] md:min-h-[500px]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-2xl flex flex-col flex-1 relative overflow-hidden"
              >
                <div className="p-4 border-b border-white/[0.04] flex items-center justify-between bg-surface-container/80">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-cyan-400">queue_music</span>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">
                      {tracks.length > 0 ? playlistName : "Track List"}
                    </h3>
                  </div>
                  {tracks.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleAll}
                        className="text-cyan-400 text-[13px] font-semibold hover:underline"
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
                          className={`flex items-center gap-3 p-3 rounded-lg transition-all border ${
                            track.selected
                              ? "bg-cyan-500/10 border-cyan-500/20"
                              : "bg-transparent border-transparent hover:bg-white/5"
                          }`}
                        >
                          <div
                            className="flex items-center justify-center w-5 h-5 shrink-0 cursor-pointer"
                            onClick={() => toggleTrack(idx)}
                          >
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                track.selected
                                  ? "bg-cyan-500 border-cyan-500"
                                  : "border-outline-variant"
                              }`}
                            >
                              {track.selected && (
                                <span className="material-symbols-outlined text-white text-[14px]">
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
                              <span className="animate-spin material-symbols-outlined text-cyan-400 text-sm">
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
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadSingle(track);
                              }}
                              disabled={track.status === "downloading"}
                              className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition-colors disabled:opacity-50"
                              title="Download this track"
                            >
                              <span className="material-symbols-outlined text-sm">download</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/15 flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-3xl text-destructive">error</span>
                      </div>
                      <h4 className="text-on-surface mb-1 font-medium">Fetch Failed</h4>
                      <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full px-4">
                      <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-white/[0.04] relative">
                        <div className="absolute inset-0 rounded-full border border-cyan-400/20 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-3xl md:text-4xl text-on-surface-variant/50">queue_music</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">No Tracks Loaded</h4>
                      <p className="text-on-surface-variant max-w-sm text-sm px-4">
                        Paste a public Spotify playlist URL and click Fetch Playlist to see all tracks here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
