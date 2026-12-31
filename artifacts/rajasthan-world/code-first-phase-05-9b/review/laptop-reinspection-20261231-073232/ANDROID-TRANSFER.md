# Android recovery without touching the laptop checkout

**Status on 31 December 2026** • No Android files were imported. The laptop and live main end at `2368cf43ffa74aac4300d9d2ba3004561a89d280`. A pull from that branch cannot recover uncommitted phone work. Keep the Termux checkout intact.

## What to preserve

- The entire phone directory `artifacts/rajasthan-world/code-first-phase-05-9b/`, including its material and regional changes, Android helpers, any candidate files and attribution, earlier review notes and evidence.
- The entire phone directory `artifacts/rajasthan-world/code-first-phase-05-9c/`, including all source, workers, configuration, asset references, inspection tools, documentation, screenshots and untracked files. A generated distribution alone is insufficient.
- All phone-side Chittorgarh dependencies outside those trees. Check material assets, Android preview helpers, the experimental Vijay Sculta source, exported model and provenance. Look for modified shared inputs and local-only paths. Preserve any changes to protected files as separate evidence only. No phone listing was available to establish exact filenames outside the two trees. The inventory below identifies them without guessing.
- For comparison the laptop B source includes `index.html`, `main.js`, `chittor.js`, `regional.js`, `materials.js`, `layout.js`, `geography.json`, `monuments.js`, `landscape.js`, `defenses.js`, `prepare.worker.js`, `vite.config.mts`, `tsconfig.json`, `run-guarded.py`, `serve.mjs`, `browser.mjs`, `checks.mjs` and related tools. The complete tracked B inventory is in [recovery.txt](records/recovery.txt). Names may differ on Android. The existing Fedora preview also depends on the older local A asset distribution and F.9 LOD files. Preserve the laptop copies.

## On Android, in the Termux repository

Use Bash. Review the inventories locally before exporting. These commands create only a fresh private staging directory outside the repository.

```bash
cd "$(git rev-parse --show-toplevel)" || exit 1
base=2368cf43ffa74aac4300d9d2ba3004561a89d280
out=$(mktemp -d "$HOME/chittor-export.XXXXXXXX") || exit 1
b=artifacts/rajasthan-world/code-first-phase-05-9b
c=artifacts/rajasthan-world/code-first-phase-05-9c
git rev-parse HEAD > "$out/phone-head.txt"
git status --short --branch -uall > "$out/status.txt"
git diff --cached --name-status > "$out/staged.txt"
git diff --name-status > "$out/unstaged.txt"
git ls-files --others --exclude-standard > "$out/untracked.txt"
git ls-files --others --ignored --exclude-standard -- artifacts/rajasthan-world > "$out/ignored.txt"
if git cat-file -e "$base^{commit}" 2>/dev/null; then
  git diff --name-status "$base" -- > "$out/since-laptop.txt"
fi
printf '%s\n' "$out"
ls -ld "$b" "$c"
```

If C is absent, locate the actual Android worktree using `git worktree list` and check whether C changes live inside B. Preserve the available tree and its change inventory even if C has a different name. Never manufacture an empty C. Check deleted and renamed paths and resolve any symlinks or external imports before packaging. If the phone has staged versions different from its working copies, preserve those separately using `git show :relative/path` into a new staging file. Keep credentials, private keys, unrelated files and dependency installations out of the export.

With both folders verified, use the same shell. Append any separately identified Chittorgarh paths as quoted arguments to the array before running tar. The archive includes ignored phase files and hidden files, so check their names first.

```bash
paths=("$b" "$c")
# Add confirmed extra paths here, for example with paths+=("relative/path")
test -d "$b" && test -d "$c" && test ! -e "$out/phone.tar" &&
  tar --exclude=node_modules --exclude=.git -cf "$out/phone.tar" -- "${paths[@]}" &&
  (cd "$out" && sha256sum phone.tar *.txt > SHA256SUMS && sha256sum -c SHA256SUMS)
```

Copy the **entire staging folder** to a new directory on Fedora via private USB storage or a trusted local transfer. If using USB/MTP, first copy it from Termux home to a new accessible Downloads directory. Keep the phone originals. No Git commit, remote upload or public server is needed.

## On Fedora, outside this repository

From the newly copied export folder, check the phone checksum against the original and inspect the archive listing before extracting. Stop on absolute paths, parent traversal or unexpected links. Run as the ordinary desktop user.

```bash
sha256sum -c SHA256SUMS || exit 1
tar -tvf phone.tar | less
stage=$(mktemp -d "$HOME/chittor-import.XXXXXXXX") || exit 1
tar --keep-old-files --no-same-owner --no-same-permissions -xf phone.tar -C "$stage" || exit 1
repo="$HOME/Documents/Projects/Portfolio-experiment"
b=artifacts/rajasthan-world/code-first-phase-05-9b
c=artifacts/rajasthan-world/code-first-phase-05-9c
printf '%s\n' "$stage"
diff -qr --exclude=dist --exclude=review --exclude=evidence "$repo/$b" "$stage/$b"
find "$stage/$c" -type f | sort
```

A diff exit status of 1 means differences were found. Check the recorded status and any omitted evidence separately. Compare C against both B copies and the Android report, including route endpoints, wall additions and heights, reservoir edges, material bindings and whether the candidate is inactive. Check imports and provenance before running any phone code. Leave the import separate until the owner selects the baseline. Do not copy over either checkout, apply patches, run Android helpers on Fedora or start 05.9D during recovery.
