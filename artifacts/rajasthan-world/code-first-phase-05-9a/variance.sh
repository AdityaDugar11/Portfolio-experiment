#!/bin/bash
set -eu
cd "$(dirname "$0")"
guard=../code-first-phase-05-8f-9/run-guarded.py
python3 "$guard" status | grep 'preview stopped' || exit 1
python3 "$guard" preview &
pid=$!
trap 'python3 "$guard" stop; wait "$pid"' EXIT
sleep 2
bash review.sh basevariance
