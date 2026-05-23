#!/usr/bin/env python3
"""
Vocal/instrumental stem separator using demucs.
Usage: python3 vocal_remover.py <input_path> <output_dir>
Output: <output_dir>/htdemucs/<basename>/vocals.mp3
        <output_dir>/htdemucs/<basename>/no_vocals.mp3
Exit codes: 0=success, 2=demucs not installed, 1=other error
"""
import sys
import os
import subprocess

if len(sys.argv) < 3:
    print("Usage: vocal_remover.py <input_path> <output_dir>", file=sys.stderr)
    sys.exit(1)

input_path = sys.argv[1]
out_dir = sys.argv[2]

try:
    import demucs
except ImportError:
    print("demucs is not installed. Run: pip3 install demucs", file=sys.stderr)
    sys.exit(2)

result = subprocess.run(
    [
        sys.executable, "-m", "demucs",
        "--two-stems=vocals",
        "--mp3",
        "--mp3-bitrate", "192",
        "-o", out_dir,
        input_path,
    ],
    capture_output=True,
    text=True,
)

if result.returncode != 0:
    print(result.stderr[-1000:] if result.stderr else "demucs failed", file=sys.stderr)
    sys.exit(result.returncode)

print("done")
