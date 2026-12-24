# Native Sculta setup

Sculta is **0.4.8-dev**, clean at `5029d2597ae1c1408bc4baa1cb691758af8f5464`. The local workspace manifest and lock file identify `sculta-cli` and `sculta-mcp` at this version and declare Rust 1.82 as the minimum. Fedora provides `/usr/bin/rustc` 1.100.0 and `/usr/bin/cargo` 1.100.0. Git and Codex resolved at `/usr/bin/git` and `/home/adityadugar/.local/bin/codex`. The setup guide, agent instructions, bundled skill, and local language and format reference define the commands used here.

| Verified executable | Bytes |
| --- | ---: |
| `/home/adityadugar/Documents/sculta/target/release/sculta` | 6,051,608 |
| `/home/adityadugar/Documents/sculta/target/release/sculta-mcp` | 5,760,824 |

`sculta --version` printed `sculta 0.4.8-dev`. `sculta spec` printed the Sculta-Pipe header. Native MCP initialized at the same version. Both pre-existing release binaries executed the strict smoke test, so this milestone reused them. Fresh Cargo build time and peak build memory have no sample. A future authorized rebuild from this clone would use `cargo build --release --locked -j 2`; the existing executables meet the current validation need.

## Optional project-local skill proposal

Sculta's checked-out `docs/agent-setup.md` calls for asking the owner before installing the optional skill. The proposed change is to add exactly `.agents/skills/sculta/SKILL.md` as a byte-for-byte copy of `/home/adityadugar/Documents/sculta/skills/sculta/SKILL.md`. That directory in the clone contains only the skill file. It uses the already configured MCP, optionally the CLI, and refers readers to the local engine language docs. Its WASM and companion-planner examples are optional. The proposed copy awaits approval. Check the upstream GPL terms before distributing a copy outside private local use.
