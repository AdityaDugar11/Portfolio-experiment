# Native Codex MCP verification

The existing configuration matched the requested registration. `codex mcp get sculta` reported an enabled stdio server, the binary below, zero arguments, and no cwd or env overrides.

```toml
[mcp_servers.sculta]
command = "/home/adityadugar/Documents/sculta/target/release/sculta-mcp"
args = []
```

There was no configuration delta or restart requirement. The direct newline-delimited stdio probe returned protocol `2024-11-05` and server `sculta-mcp 0.4.8-dev`. The saved [JSON-RPC transcript](evidence/smoke/protocol.jsonl) includes all four schemas. `eval` accepts code, strict mode, and output paths. `inspect` supports part, lint, and topic. `tx` supports checkpoint and rollback. `export` accepts part, scene, view, and paths.

The separate [active Codex session trace](evidence/smoke/mcp-active.json) contains real calls. A checkpoint recorded zero scene parts. Strict `eval` built and exported a named flange to GLB, `inspect` returned the five bores, and `export` rendered a PNG. Rollback returned the scene to zero parts. The three tool round trips took 19, 8, and 9 ms respectively. Sculta reported 5.22 ms for evaluation and 2.62 ms for the render. These are single samples including different work per call.

The same active server also evaluated the complete gateway in 300.88 ms in-engine (373 ms tool round trip) and exported its scene in a separate 28 ms tool round trip. The direct MCP GLB and native CLI GLB were byte-identical, SHA-256 `6e2309b722f4d7d5ae4138ad10350a0a6b67e3a0172eb013a2439b4e1b3ea196`. Rollback again returned to zero parts. [Gateway MCP trace](evidence/mcp-gateway.json).
