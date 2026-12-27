#!/bin/bash
set -eu
cd "$(dirname "$0")"
for profile in "$@"; do
  python3 run-guarded.py "$profile" > "evidence/$profile.txt" 2>&1
  tail -3 "evidence/$profile.txt"
done
