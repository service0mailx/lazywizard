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

type AudioQuality = "128K" | "192K" | "256K" | "320K";

const QUALITY_OPTIONS: { value: AudioQuality; label: string; sub: string }[] = [
  { value: "128K", label: "128 kbps", sub: "Standard" },
  { value: "192K", label: "192 kbps", sub: "High" },
  { value: "256K", label: "256 kbps", sub: "Very High" },
  { value: "320K", label: "320 kbps", sub: "Maximum" },
];

export default function SpotifyPage() {
  const [url, setUrl] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playlistName, setPlaylistName] = useState("");
  const [convertToMp3, setConvertToMp3] = useState(true);
  const [audioQuality, setAudioQuality] = useState<AudioQuality>("192K");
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
          audioQuality,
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
            {/* Left: Track List */}
            <div className="lg:col-span-8 flex flex-col min-h-[400px] md:min-h-[500px]">
              {/* Input Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6 mb-4"
              >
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

                {/* Status bar */}
                <div className="glass-panel rounded-xl p-3 flex items-center justify-between">
                  <span className="text-sm text-on-surface-variant">
                    {loading ? "Fetching tracks…" : tracks.length > 0 ? `${tracks.length} tracks loaded` : "Paste a playlist URL above"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${loading ? "bg-cyan-400 animate-pulse" : tracks.length > 0 ? "bg-green-400" : "bg-gray-500"}`} />
                    <span className="text-xs font-semibold text-on-surface-variant">{loading ? "Loading" : tracks.length > 0 ? "Ready" : "Idle"}</span>
                  </div>
                </div>
              </motion.div>

              {/* Track List */}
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
                    <div className="flex items-center gap-3">
                      <button onClick={toggleAll} className="text-cyan-400 text-[13px] font-semibold hover:underline">
                        {tracks.every((t) => t.selected) ? "Deselect All" : "Select All"}
                      </button>
                      <span className="text-on-surface-variant text-[13px]">{selectedCount}/{tracks.length}</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto max-h-[55vh] p-2">
                  {tracks.length > 0 ? (
                    <div className="space-y-1">
                      {tracks.map((track, idx) => (
                        <div
                          key={`${track.name}-${idx}`}
                          className={`flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg transition-all border ${
                            track.selected ? "bg-cyan-500/10 border-cyan-500/20" : "bg-transparent border-transparent hover:bg-white/5"
                          }`}
                        >
                          <div className="flex items-center justify-center w-5 h-5 shrink-0 cursor-pointer" onClick={() => toggleTrack(idx)}>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${track.selected ? "bg-cyan-500 border-cyan-500" : "border-outline-variant"}`}>
                              {track.selected && <span className="material-symbols-outlined text-white text-[14px]">check</span>}
                            </div>
                          </div>

                          {track.album?.images?.[0]?.url ? (
                            <img src={track.album.images[0].url} alt={track.album.name} className="w-8 h-8 sm:w-10 sm:h-10 rounded-md object-cover shrink-0" loading="lazy" />
                          ) : (
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-md bg-surface-container-highest flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-on-surface-variant/50 text-lg">music_note</span>
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-on-surface truncate font-medium">{track.name}</p>
                            <p className="text-xs text-on-surface-variant truncate">
                              {track.artists.map((a) => a.name).join(", ")}
                              {track.album && ` · ${track.album.name}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                            {track.status === "downloading" && <span className="animate-spin material-symbols-outlined text-cyan-400 text-sm">progress_activity</span>}
                            {track.status === "done" && <span className="material-symbols-outlined text-green-400 text-sm">check_circle</span>}
                            {track.status === "failed" && <span className="material-symbols-outlined text-red-400 text-sm">error</span>}
                            <span className="hidden sm:block text-xs text-on-surface-variant w-10 text-right">{formatDuration(track.duration_ms)}</span>
                            <button
                              onClick={(e) => { e.stopPropagation(); downloadSingle(track); }}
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
                    <div className="flex flex-col items-center justify-center text-center h-full py-12 px-4">
                      <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-3xl text-red-400">error</span>
                      </div>
                      <h4 className="text-on-surface mb-2 font-medium">Fetch Failed</h4>
                      <p className="text-on-surface-variant text-sm max-w-sm">{error}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full py-12 px-4">
                      <div className="w-20 h-20 rounded-full bg-surface-container-highest flex items-center justify-center mb-4 border border-white/[0.04] relative">
                        <div className="absolute inset-0 rounded-full border border-cyan-400/20 animate-[spin_4s_linear_infinite]" />
                        <span className="material-symbols-outlined text-4xl text-on-surface-variant/50">queue_music</span>
                      </div>
                      <h4 className="font-[family-name:var(--font-space-grotesk)] text-lg text-on-surface mb-1">No Tracks Loaded</h4>
                      <p className="text-on-surface-variant text-sm px-4">
                        Paste a public Spotify playlist URL and click Fetch Playlist.
                      </p>
                    </div>
                  )}
                </div>

                <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
              </motion.div>
            </div>

            {/* Right: Advanced Settings (sticky) */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:sticky lg:top-6 flex flex-col gap-4"
              >
                {/* Advanced Settings */}
                <div className="glass-panel rounded-2xl p-5 border border-cyan-500/10">
                  <h3 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] flex items-center gap-1.5 mb-4">
                    <span className="material-symbols-outlined text-cyan-400 text-sm">tune</span>
                    Advanced Settings
                  </h3>

                  {/* Format toggle */}
                  <div className="mb-5">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">Output Format</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: true, label: "MP3", icon: "headphones", sub: "Universal" },
                        { value: false, label: "M4A", icon: "audio_file", sub: "High Compat" },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          onClick={() => setConvertToMp3(opt.value)}
                          className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border transition-all ${
                            convertToMp3 === opt.value
                              ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                              : "bg-surface-container/40 border-white/[0.06] text-on-surface-variant hover:border-white/[0.12]"
                          }`}
                        >
                          <span className="material-symbols-outlined text-xl">{opt.icon}</span>
                          <span className="text-sm font-semibold">{opt.label}</span>
                          <span className="text-[10px] opacity-70">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Audio Quality — only for MP3 */}
                  {convertToMp3 && (
                    <div className="mb-5">
                      <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">Audio Quality</p>
                      <div className="grid grid-cols-2 gap-2">
                        {QUALITY_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => setAudioQuality(opt.value)}
                            className={`flex flex-col items-start px-3 py-2.5 rounded-xl border transition-all ${
                              audioQuality === opt.value
                                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                                : "bg-surface-container/40 border-white/[0.06] text-on-surface-variant hover:border-white/[0.12]"
                            }`}
                          >
                            <span className="text-xs font-bold">{opt.label}</span>
                            <span className="text-[10px] opacity-70">{opt.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download button */}
                  {tracks.length > 0 && (
                    <button
                      onClick={handleDownloadAll}
                      disabled={selectedCount === 0 || downloading}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
                    >
                      {downloading ? (
                        <>
                          <span className="material-symbols-outlined animate-spin">progress_activity</span>
                          Downloading {selectedCount}…
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined">download</span>
                          Download {selectedCount} Track{selectedCount !== 1 ? "s" : ""}
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Summary */}
                {tracks.length > 0 && (
                  <div className="glass-panel rounded-2xl p-4 border border-white/[0.06]">
                    <h3 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] mb-3">Download Summary</h3>
                    <div className="space-y-2">
                      {[
                        { label: "Format", value: convertToMp3 ? "MP3" : "M4A" },
                        { label: "Quality", value: convertToMp3 ? audioQuality : "Best native" },
                        { label: "Selected", value: `${selectedCount} / ${tracks.length} tracks` },
                        {
                          label: "Status",
                          value: `${tracks.filter((t) => t.status === "done").length} done, ${tracks.filter((t) => t.status === "failed").length} failed`,
                        },
                      ].map((row) => (
                        <div key={row.label} className="flex justify-between items-center text-sm">
                          <span className="text-on-surface-variant">{row.label}</span>
                          <span className="font-semibold text-on-surface">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* About */}
                <div className="glass-panel rounded-2xl p-4">
                  <h3 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] flex items-center gap-1.5 mb-3">
                    <span className="material-symbols-outlined text-sm">info</span>
                    About This Tool
                  </h3>
                  <ul className="space-y-2 text-sm text-on-surface-variant">
                    {[
                      "Fetches playlists via Spotify embed pages — no login required.",
                      "Matches tracks to YouTube Music equivalents.",
                      "Select specific tracks and download individually.",
                    ].map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-cyan-400 text-sm mt-0.5">check_circle</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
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
