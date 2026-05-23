#!/usr/bin/env python3
"""
Local Whisper transcription via faster-whisper.
Usage: python3 transcribe.py <audio_path> [model_size] [fmt]
fmt: "txt" (default) or "srt"
Prints transcript text to stdout. Errors go to stderr.
"""
import sys
import os

if len(sys.argv) < 2:
    print("Usage: transcribe.py <audio_path> [model_size] [fmt]", file=sys.stderr)
    sys.exit(1)

audio_path = sys.argv[1]
model_size = sys.argv[2] if len(sys.argv) > 2 else "small"
fmt = sys.argv[3] if len(sys.argv) > 3 else "txt"

cache_dir = os.environ.get("WHISPER_MODEL_DIR", "/var/www/chat-web/whisper-models")
os.makedirs(cache_dir, exist_ok=True)

try:
    from faster_whisper import WhisperModel
except ImportError:
    print("faster-whisper is not installed. Run: pip3 install faster-whisper", file=sys.stderr)
    sys.exit(2)


def format_srt_time(seconds):
    ms = int((seconds % 1) * 1000)
    s = int(seconds) % 60
    m = (int(seconds) // 60) % 60
    h = int(seconds) // 3600
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


try:
    model = WhisperModel(
        model_size,
        device="cpu",
        compute_type="int8",
        download_root=cache_dir,
    )

    segments, info = model.transcribe(audio_path, beam_size=5, language=None)

    if fmt == "srt":
        lines = []
        for i, segment in enumerate(segments, 1):
            text = segment.text.strip()
            if not text:
                continue
            start = format_srt_time(segment.start)
            end = format_srt_time(segment.end)
            lines.append(f"{i}\n{start} --> {end}\n{text}\n")
        result = "\n".join(lines).strip()
    else:
        lines = []
        for segment in segments:
            text = segment.text.strip()
            if text:
                lines.append(text)
        result = " ".join(lines).strip()

    if not result:
        print("(no speech detected)", file=sys.stderr)
        sys.exit(3)

    print(result)

except Exception as e:
    print(f"Transcription error: {e}", file=sys.stderr)
    sys.exit(1)
