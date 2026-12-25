#!/usr/bin/env bash
# Prerequisite: 36 frames from render-encounter-fragment.py, at 24 fps.
set -euo pipefail
cd "$(dirname "$0")/.."
frames="${1:?pass rendered frames directory}"
out=public/encounters
mkdir -p "$out"
grade='hqdn3d=3:3:4:4,eq=gamma=0.70:saturation=0.60:contrast=1.22,colorbalance=bs=.09:bm=.04:rh=.04,vignette=PI/3.0'
ffmpeg -hide_banner -loglevel error -y -framerate 24 -i "$frames/%04d.png" -an -vf "$grade" -threads 2 -c:v libvpx-vp9 -b:v 0 -crf 27 -row-mt 1 -cpu-used 4 -pix_fmt yuv420p "$out/mai-door.webm"
# A fully moving, one-shot fallback on systems without a video decoder.
ffmpeg -hide_banner -loglevel error -y -framerate 24 -i "$frames/%04d.png" -an -vf "$grade,scale=512:288" -threads 2 -c:v libwebp_anim -q:v 70 -loop 1 "$out/mai-door.webp"
