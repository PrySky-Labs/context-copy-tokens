---
name: token-saver
description: Audit token-heavy workspace files, compress large source files into API signature skeletons (saving 70-85% tokens), and pack slim git diffs.
---

# Token Saver (PrySky Labs)

Use the `context-copy-tokens` MCP tools:
1. `token_saver_audit` — rank token-heavy files before scanning large repos.
2. `token_saver_skeleton` — read function/class signatures of large files before reading full bodies.
3. `token_saver_slim_diff` — inspect compact diffs without lockfile bloat.
