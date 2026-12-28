#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p evidence/final
for profile in "$@"; do
  case "$profile" in
    stress|bench|basestress|basebench|trial) python3 pressure.py "$profile" & monitor=$! ;;
    *) monitor='' ;;
  esac
  result=0
  python3 run-guarded.py "$profile" > "evidence/final/$profile.txt" 2>&1 || result=$?
  if [[ -n "$monitor" ]]; then wait "$monitor"; fi
  if [[ "$result" != 0 ]]; then tail -12 "evidence/final/$profile.txt"; exit "$result"; fi
  tail -3 "evidence/final/$profile.txt"
done
