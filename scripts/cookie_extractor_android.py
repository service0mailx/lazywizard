#!/usr/bin/env python3
"""
AIVault Android Cookie Extractor
==================================
Extracts cookies from Bromite (org.bromite.chromium) on a rooted Android device.
Run this in Termux. Requires root (su).

How it works:
  1. Uses 'su' to copy the Bromite SQLite cookie DB to a temp location
  2. Reads the plaintext cookie values (Bromite stores cookies unencrypted)
  3. Converts to Netscape format (what yt-dlp expects)
  4. Saves per-platform .txt files to ./ytdlp/
  5. Optionally pushes to the AIVault admin API

Requires:
  - Termux with root (su) access
  - Python 3 (built-in sqlite3 — no extra packages needed)
  - org.bromite.chromium installed and you must be logged in to each platform

Usage:
  python3 cookie_extractor_android.py
  python3 cookie_extractor_android.py --push-to https://yourdomain.com --token ADMIN_TOKEN
  python3 cookie_extractor_android.py --platform youtube
  python3 cookie_extractor_android.py --verify
"""

import argparse
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import time
from pathlib import Path
from typing import Optional

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BROMITE_COOKIE_DB  = "/data/data/org.bromite.chromium/app_chrome/Default/Cookies"
TEMP_COPY          = "/data/local/tmp/aivault_bromite_cookies.db"
OUTPUT_DIR         = Path("./ytdlp")

# Chrome epoch offset: Chrome time is microseconds since 1601-01-01
CHROME_EPOCH_OFFSET = 11644473600

# ---------------------------------------------------------------------------
# Platform → domain filter map
# These are the domains whose cookies yt-dlp needs per platform
# ---------------------------------------------------------------------------
PLATFORM_DOMAINS = {
    "youtube": [
        ".youtube.com",
        ".google.com",
        "www.youtube.com",
        "accounts.google.com",
    ],
    "tiktok": [
        ".tiktok.com",
        "www.tiktok.com",
    ],
    "facebook": [
        ".facebook.com",
        "www.facebook.com",
        ".messenger.com",
    ],
    "instagram": [
        ".instagram.com",
        "www.instagram.com",
    ],
    "twitter": [
        ".twitter.com",
        "twitter.com",
        ".x.com",
        "x.com",
    ],
}

# Cookies that are most important for authentication per platform
AUTH_COOKIE_NAMES = {
    "youtube":   {"SAPISID", "SSID", "SID", "HSID", "APISID", "__Secure-1PSID", "__Secure-3PSID", "__Secure-1PAPISID"},
    "tiktok":    {"sessionid", "sessionid_ss", "sid_tt", "tt_chain_token"},
    "facebook":  {"c_user", "xs", "fr", "datr"},
    "instagram": {"sessionid", "csrftoken", "ds_user_id", "rur"},
    "twitter":   {"auth_token", "ct0", "twid"},
}

TEST_URLS = {
    "youtube":   "https://www.youtube.com/watch?v=jNQXAC9IVRw",
    "tiktok":    "https://www.tiktok.com/@tiktok/video/6584647400055959557",
    "facebook":  "https://www.facebook.com/watch/?v=10155209876995695",
    "instagram": "https://www.instagram.com/p/B-x44eZHaVf/",
    "twitter":   "https://twitter.com/Twitter/status/560070183650213889",
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def hr(char="─", width=58): print(char * width)
def ok(m):   print(f"  \033[92m✓\033[0m  {m}")
def info(m): print(f"  \033[94m·\033[0m  {m}")
def warn(m): print(f"  \033[93m!\033[0m  {m}")
def err(m):  print(f"  \033[91m✗\033[0m  {m}")
def ask(m):  return input(f"  \033[96m?\033[0m  {m} ").strip()


def chrome_time_to_unix(chrome_us: int) -> int:
    """Convert Chrome microseconds timestamp to Unix timestamp."""
    if chrome_us <= 0:
        return 0
    return max(0, int(chrome_us / 1_000_000) - CHROME_EPOCH_OFFSET)


def copy_db_with_root() -> bool:
    """Copy Bromite Cookies DB to a readable temp location via su."""
    cmd = f"cp {BROMITE_COOKIE_DB} {TEMP_COPY} && chmod 644 {TEMP_COPY}"
    result = subprocess.run(["su", "-c", cmd], capture_output=True, text=True, timeout=10)
    if result.returncode != 0:
        err(f"su failed: {result.stderr.strip() or 'permission denied'}")
        return False
    return Path(TEMP_COPY).exists()


def read_cookies_for_platform(platform: str) -> list[dict]:
    """Read all cookies for a platform from the copied DB."""
    domains = PLATFORM_DOMAINS.get(platform, [])
    if not domains:
        return []

    con = sqlite3.connect(TEMP_COPY)
    con.row_factory = sqlite3.Row
    cur = con.cursor()

    placeholders = ",".join("?" * len(domains))
    cur.execute(
        f"""
        SELECT host_key, name, value, encrypted_value, path,
               expires_utc, is_secure, is_httponly, is_persistent
        FROM cookies
        WHERE host_key IN ({placeholders})
        ORDER BY host_key, name
        """,
        domains,
    )
    rows = cur.fetchall()
    con.close()

    cookies = []
    for r in rows:
        value = r["value"]
        # If value is empty but encrypted_value exists, we can't decrypt — skip
        if not value and r["encrypted_value"]:
            warn(f"  {r['host_key']} → {r['name']}: encrypted (skipping)")
            continue
        if not value:
            continue
        cookies.append({
            "host":       r["host_key"],
            "name":       r["name"],
            "value":      value,
            "path":       r["path"] or "/",
            "expires":    chrome_time_to_unix(r["expires_utc"]),
            "secure":     bool(r["is_secure"]),
            "httponly":   bool(r["is_httponly"]),
            "persistent": bool(r["is_persistent"]),
        })
    return cookies


def cookies_to_netscape(cookies: list[dict]) -> str:
    """Convert cookie dicts to Netscape format string."""
    lines = [
        "# Netscape HTTP Cookie File",
        "# Extracted by AIVault Android Cookie Extractor",
        "# https://curl.se/docs/http-cookies.html",
        "",
    ]
    for c in cookies:
        host = c["host"]
        # include_subdomains = TRUE if host starts with dot
        include_sub = "TRUE" if host.startswith(".") else "FALSE"
        secure = "TRUE" if c["secure"] else "FALSE"
        expires = str(c["expires"]) if c["expires"] > 0 else "0"
        lines.append(
            f"{host}\t{include_sub}\t{c['path']}\t{secure}\t{expires}\t{c['name']}\t{c['value']}"
        )
    return "\n".join(lines) + "\n"


def save_cookies(platform: str, content: str) -> Path:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUTPUT_DIR / f"{platform}.txt"
    path.write_text(content)
    path.chmod(0o600)
    return path


def push_to_api(base_url: str, token: str, platform: str, content: str):
    try:
        import urllib.request
        url = f"{base_url.rstrip('/')}/api/admin/ytdlp-config"
        payload = json.dumps({f"ytdlp_cookies_{platform}": content}).encode()
        req = urllib.request.Request(
            url, data=payload,
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = json.loads(resp.read())
            if body.get("success"):
                ok(f"Pushed to API — {platform} cookies saved in DB")
            else:
                warn(f"API response: {body}")
    except Exception as e:
        err(f"API push failed: {e}")


def verify_with_ytdlp(platform: str, cookie_path: Path) -> bool:
    if not shutil.which("yt-dlp"):
        warn("yt-dlp not in PATH — skipping verification")
        return False
    url = TEST_URLS.get(platform)
    if not url:
        return False
    info(f"Verifying with yt-dlp ({url[:50]}...)...")
    result = subprocess.run(
        ["yt-dlp", "--cookies", str(cookie_path),
         "--skip-download", "--no-playlist",
         "--print", "%(uploader)s",
         "--quiet", "--no-warnings", url],
        capture_output=True, text=True, timeout=25,
    )
    if result.returncode == 0 and result.stdout.strip():
        ok(f"Authenticated! Channel/Uploader: {result.stdout.strip()}")
        return True
    combined = (result.stderr + result.stdout).lower()
    if "sign in" in combined or "login" in combined:
        warn("Not authenticated — log in to this platform in Bromite first")
    elif "bot" in combined:
        warn("Bot detection triggered")
    else:
        warn(f"Unverified: {result.stderr.strip()[:80] or result.stdout.strip()[:80]}")
    return False


# ---------------------------------------------------------------------------
# Main extractor
# ---------------------------------------------------------------------------
def extract_platform(platform: str, push_url: str = None, push_token: str = None, verify: bool = True):
    print()
    hr()
    print(f"  Extracting: {platform.upper()}")
    hr()

    cookies = read_cookies_for_platform(platform)
    if not cookies:
        warn(f"No cookies found for {platform}.")
        warn(f"Make sure you are logged into {platform} in Bromite, then re-run.")
        return

    auth_names = AUTH_COOKIE_NAMES.get(platform, set())
    found_auth = [c for c in cookies if c["name"] in auth_names]
    all_names  = [c["name"] for c in cookies]

    info(f"Found {len(cookies)} cookies for {platform}")
    print()
    print("  All cookies:")
    for c in cookies:
        tag = " \033[92m← auth\033[0m" if c["name"] in auth_names else ""
        print(f"    {c['host']:<30} {c['name']}{tag}")

    if not found_auth:
        print()
        warn(f"No authentication cookies found for {platform}.")
        warn(f"Auth cookies needed: {', '.join(sorted(auth_names))}")
        warn(f"Log in to {platform} in Bromite and re-run.")
        save_anyway = ask("Save these cookies anyway? [y/n]:").lower()
        if save_anyway != "y":
            return
    else:
        print()
        ok(f"Auth cookies present: {', '.join(c['name'] for c in found_auth)}")

    content = cookies_to_netscape(cookies)
    path = save_cookies(platform, content)
    ok(f"Saved → {path}")

    if verify and shutil.which("yt-dlp"):
        verify_with_ytdlp(platform, path)

    if push_url and push_token:
        push_to_api(push_url, push_token, platform, content)


def show_status():
    print()
    hr()
    print("  Cookie File Status")
    hr()
    print()
    for p in PLATFORM_DOMAINS:
        path = OUTPUT_DIR / f"{p}.txt"
        if path.exists():
            size = path.stat().st_size
            lines = path.read_text().splitlines()
            cookie_count = sum(1 for l in lines if l and not l.startswith("#"))
            ok(f"{p:<12} {cookie_count} cookies  ({size} bytes)  → {path}")
        else:
            warn(f"{p:<12} not extracted yet")
    print()


def show_db_summary():
    """Show what platforms have cookies in the current Bromite DB."""
    print()
    hr()
    print("  Bromite DB — Platform Coverage")
    hr()
    print()
    for platform, domains in PLATFORM_DOMAINS.items():
        con = sqlite3.connect(TEMP_COPY)
        cur = con.cursor()
        placeholders = ",".join("?" * len(domains))
        cur.execute(
            f"SELECT name FROM cookies WHERE host_key IN ({placeholders}) AND value != ''",
            domains,
        )
        names = [r[0] for r in cur.fetchall()]
        con.close()

        auth_names = AUTH_COOKIE_NAMES.get(platform, set())
        has_auth = bool(set(names) & auth_names)

        if names:
            status = "\033[92mlogged in\033[0m" if has_auth else "\033[93mpartial\033[0m"
            print(f"  {platform:<12} {status}  ({len(names)} cookies: {', '.join(names[:4])}{'...' if len(names)>4 else ''})")
        else:
            print(f"  {platform:<12} \033[90mnot visited / not logged in\033[0m")
    print()


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
def main():
    parser = argparse.ArgumentParser(description="AIVault Android Cookie Extractor")
    parser.add_argument("--platform", choices=list(PLATFORM_DOMAINS.keys()), help="Extract only one platform")
    parser.add_argument("--push-to", metavar="URL", help="Admin API base URL")
    parser.add_argument("--token", metavar="TOKEN", help="Admin API bearer token")
    parser.add_argument("--no-verify", action="store_true", help="Skip yt-dlp verification step")
    parser.add_argument("--verify", action="store_true", help="Only verify existing cookie files")
    args = parser.parse_args()

    push_url   = args.push_to
    push_token = args.token
    do_verify  = not args.no_verify

    print()
    print("  ╔═══════════════════════════════════════════╗")
    print("  ║  AIVault Android Cookie Extractor v1.0   ║")
    print("  ║  Bromite (org.bromite.chromium) → yt-dlp ║")
    print("  ╚═══════════════════════════════════════════╝")
    print()

    # Verify-only mode
    if args.verify:
        show_status()
        for p in (PLATFORM_DOMAINS if not args.platform else [args.platform]):
            path = OUTPUT_DIR / f"{p}.txt"
            if path.exists():
                info(f"Verifying {p}...")
                verify_with_ytdlp(p, path)
        return

    # Copy DB from Bromite
    info("Copying Bromite Cookies DB (requires root)...")
    if not copy_db_with_root():
        err("Could not copy Bromite cookie database.")
        err(f"Expected path: {BROMITE_COOKIE_DB}")
        err("Make sure:")
        err("  1. org.bromite.chromium is installed")
        err("  2. Your device is rooted and 'su' works in Termux")
        sys.exit(1)
    ok("Cookie DB copied successfully")

    # Show what's in the DB
    show_db_summary()

    if args.platform:
        extract_platform(args.platform, push_url, push_token, do_verify)
        show_status()
        return

    # Interactive menu
    platforms = list(PLATFORM_DOMAINS.keys())
    while True:
        print("  What would you like to extract?")
        print()
        for i, p in enumerate(platforms, 1):
            path = OUTPUT_DIR / f"{p}.txt"
            tag = " \033[92m[saved]\033[0m" if path.exists() else ""
            print(f"    {i}. {p}{tag}")
        print(f"    {len(platforms)+1}. Extract ALL platforms")
        print(f"    {len(platforms)+2}. Refresh DB (re-copy from Bromite)")
        print(f"    {len(platforms)+3}. Show file status")
        print(f"    {len(platforms)+4}. Exit")
        print()
        choice = input("  Choice: ").strip()

        try:
            idx = int(choice)
        except ValueError:
            continue

        if 1 <= idx <= len(platforms):
            extract_platform(platforms[idx-1], push_url, push_token, do_verify)
        elif idx == len(platforms) + 1:
            for p in platforms:
                extract_platform(p, push_url, push_token, do_verify)
        elif idx == len(platforms) + 2:
            info("Re-copying DB from Bromite...")
            if copy_db_with_root():
                ok("DB refreshed")
                show_db_summary()
            else:
                err("Failed to refresh DB")
        elif idx == len(platforms) + 3:
            show_status()
        elif idx == len(platforms) + 4:
            print()
            ok("Done. Copy the .txt files to your VPS ytdlp/ directory or use --push-to")
            break


if __name__ == "__main__":
    main()
