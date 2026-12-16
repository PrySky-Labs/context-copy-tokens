**Token Saver** — zero-dependency local context token auditor, code-skeleton extractor, and slim `git diff` packer by **[PrySky Labs](https://prysky.com)**.

![Token Saver Demo](https://raw.githubusercontent.com/alter7/alter7/main/context-copy-tokens-demo.gif)

*[Full product overview & documentation at **prysky.com/extensions/token-saver/**](https://prysky.com/extensions/token-saver/)*

---

## ⚡ Quick Install (Agent CLI & MCP)

### 1. Google Antigravity 2.0 (`agy`)
```bash
agy plugin install https://github.com/PrySky-Labs/context-copy-tokens
```

### 2. Claude Code (`/plugin`)
```text
/plugin install PrySky-Labs/context-copy-tokens
```
*(For Claude Code versions older than `v2.1.337`: first run `/plugin marketplace add PrySky-Labs/context-copy-tokens`, then `/plugin install context-copy-tokens@prysky-labs`.)*

### 3. GitHub Copilot CLI
```bash
copilot plugin marketplace add PrySky-Labs/context-copy-tokens
```
*(Then install `Token Saver` via `/plugin install` inside `copilot`.)*

### 4. Google Gemini CLI
```bash
gemini extensions install https://github.com/PrySky-Labs/context-copy-tokens
```

### 5. Cursor / Grok Build / Any MCP Client (`mcp.json`)
```json
{
  "mcpServers": {
    "context-copy-tokens": {
      "command": "npx",
      "args": ["-y", "github:PrySky-Labs/context-copy-tokens", "mcp"]
    }
  }
}
```

---

## Features
- **Workspace Token Audit (`token_saver_audit`):** Spots giant files burning your context window before an agent reads them.
- **Code Skeleton Extractor (`token_saver_skeleton`):** Compresses large JS/TS/Python/Go/Rust files down to clean signatures (70–85% fewer tokens).
- **Slim Git Diff (`token_saver_slim_diff`):** Strips lockfiles and minified bundles automatically.
- **Full Guides & Overview:** Step-by-step documentation at **[prysky.com/extensions/token-saver/](https://prysky.com/extensions/token-saver/)**.
