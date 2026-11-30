#!/usr/bin/env bash
# Print the title and a clean, timestamped transcript of a YouTube video.
#
# Usage: transcript.sh <youtube-url>
#
# Downloads subtitles only (never the video) with yt-dlp. Track order:
# manual pt (pt, pt-BR, pt-PT), manual en (en, en-US, en-GB), then the
# automatic captions in the video's spoken language when it is pt or en.
# Automatic "pt" on a non-Portuguese video is a machine translation, so it
# is skipped in favor of the original English track.
#
# Output: the title, a blank line, then one "[mm:ss] text" line per caption
# line ("[hh:mm:ss]" when the video passes one hour). Rolling duplicates of
# YouTube auto-captions are removed.
#
# Exit codes: 2 usage, 1 no pt/en subtitles, other non-zero from yt-dlp.
set -euo pipefail

if [[ $# -ne 1 || -z "${1:-}" ]]; then
  echo "usage: $(basename "$0") <youtube-url>" >&2
  exit 2
fi
url="$1"

if ! command -v yt-dlp >/dev/null 2>&1; then
  echo "error: yt-dlp not found in PATH (install: https://github.com/yt-dlp/yt-dlp#installation)" >&2
  exit 127
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# 1. Metadata only: title, language and the available subtitle tracks.
yt-dlp --skip-download --no-playlist --no-warnings --quiet \
  --write-info-json -o "$work/video.%(ext)s" -- "$url"

# 2. Pick the track: "<manual|auto> <lang>".
choice="$(python3 - "$work/video.info.json" <<'PY'
import json, sys

info = json.load(open(sys.argv[1], encoding="utf-8"))
manual = info.get("subtitles") or {}
auto = info.get("automatic_captions") or {}
PT = ["pt", "pt-BR", "pt-PT"]
EN = ["en", "en-US", "en-GB"]

for lang in PT + EN:
    if manual.get(lang):
        print("manual", lang)
        sys.exit(0)

spoken = (info.get("language") or "").lower()
if spoken.startswith("pt"):
    candidates = ["pt-orig"] + PT
elif spoken.startswith("en"):
    candidates = ["en-orig"] + EN
else:
    # Unknown spoken language: only accept original (non-translated) tracks.
    candidates = ["pt-orig", "en-orig"]
for lang in candidates:
    if auto.get(lang):
        print("auto", lang)
        sys.exit(0)
PY
)"

if [[ -z "$choice" ]]; then
  echo "error: no pt or en subtitles found for this video" >&2
  exit 1
fi
read -r kind lang <<<"$choice"
sub_flag="--write-subs"
[[ "$kind" == "auto" ]] && sub_flag="--write-auto-subs"

# 3. Download only that track, preferring vtt.
yt-dlp --skip-download --no-playlist --no-warnings --quiet \
  --load-info-json "$work/video.info.json" \
  "$sub_flag" --sub-langs "$lang" --sub-format "vtt/srt/best" \
  -o "$work/subs.%(ext)s"

sub_file="$(find "$work" -maxdepth 1 -type f \( -name 'subs.*.vtt' -o -name 'subs.*.srt' \) | head -n 1)"
if [[ -z "$sub_file" ]]; then
  echo "error: yt-dlp did not write a vtt or srt subtitle file for '$lang'" >&2
  exit 1
fi

# 4. Clean and print.
python3 - "$work/video.info.json" "$sub_file" <<'PY'
import html, json, re, sys

info = json.load(open(sys.argv[1], encoding="utf-8"))
raw = open(sys.argv[2], encoding="utf-8-sig").read()

TIME = re.compile(r"(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{3})\s*-->")
TAG = re.compile(r"<[^>]+>")


def seconds(match):
    hours, minutes, secs, _ms = match.groups()
    return int(hours or 0) * 3600 + int(minutes) * 60 + int(secs)


cues = []  # (start seconds, [lines])
for block in re.split(r"\n\s*\n", raw.replace("\r\n", "\n")):
    lines = block.strip("\n").split("\n")
    for index, line in enumerate(lines):
        match = TIME.search(line)
        if match:  # Cue settings after the arrow are dropped with the line.
            text = []
            for cue_line in lines[index + 1:]:
                cleaned = html.unescape(TAG.sub("", cue_line)).replace(" ", " ")
                cleaned = re.sub(r"\s+", " ", cleaned).strip()
                if cleaned:
                    text.append(cleaned)
            if text:
                cues.append((seconds(match), text))
            break

# Rolling auto-captions repeat the previous line at the top of each cue, and
# short "hold" cues repeat it again: emit each line only when it differs from
# the lines emitted just before it.
out = []
recent = []
for start, lines in cues:
    for line in lines:
        if line in recent:
            continue
        out.append((start, line))
        recent = (recent + [line])[-3:]

long_video = (info.get("duration") or 0) >= 3600 or any(start >= 3600 for start, _ in out)


def stamp(total):
    hours, rest = divmod(total, 3600)
    minutes, secs = divmod(rest, 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}" if long_video else f"{minutes:02d}:{secs:02d}"


print(info.get("title") or "(untitled)")
print()
for start, line in out:
    print(f"[{stamp(start)}] {line}")
PY
