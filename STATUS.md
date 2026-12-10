# STATUS.md

## What was built

A beginner's guide to building Model Context Protocol (MCP) servers, published by Asdale Dynamics, LLC. The project teaches people how to build their own MCP server instead of copying configuration blocks they do not understand.

Contents:
- `idea.md` — quality-gate idea record (VERDICT: BUILD).
- `docs/` — beginner manual in Markdown, 5 documents, each 3000+ words:
  - `01-welcome.md` — what MCP is, who this guide is for, what you will build.
  - `02-stdio-vs-http.md` — stdio vs HTTP transports, why stdio is best to start.
  - `03-tool-schemas.md` — tool schemas, JSON Schema types, real-world examples.
  - `04-local-testing.md` — running and debugging a server locally, edge cases.
  - `05-starter-server.md` — line-by-line walkthrough of a complete server.
- `site/` — static HTML mirror of the manual (6 pages + `style.css`), with working local links between pages.
- `mcp-starter/` — a complete, working stdio MCP server with `echo` and `add` tools.
- `README.md` — project overview with a Usage section and copy-paste commands.
- `LICENSE` — MIT license, copyright line exactly `Copyright (c) 2026 Asdale Dynamics, LLC`.

## How to run it

Read the manual:
```
# Markdown version
ls docs/
# HTML version
open site/index.html
```

Build and test the starter server:
```
cd mcp-starter
npm test        # runs `node --test`, fully offline, no packages to install
npm start       # runs the MCP server over stdio
```

Smoke-test the server directly:
```
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-12","capabilities":{},"clientInfo":{"name":"smoke","version":"1.0.0"}}}\n{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n' | node index.js
```

Connect to Claude Desktop by adding to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "mcp-starter": {
      "command": "node",
      "args": ["/absolute/path/to/building-mcp-servers-guide/mcp-starter/index.js"]
    }
  }
}
```

## Verification results

- `npm test` in `mcp-starter/`: **8 tests pass, 0 fail** (offline, Node.js built-ins only).
- Direct stdio smoke test: initialize, tools/list, and tools/call echo all return correct responses.
- All 5 docs exceed 3000 words (3248, 3136, 3347, 3097, 3265 words; 16093 total).
- Static site has 6 HTML pages with working local links between them.
- `LICENSE` copyright line is exactly `Copyright (c) 2026 Asdale Dynamics, LLC`.
- `README.md` has a Usage section with copy-paste commands and credits Asdale Dynamics, LLC.
- No `.github/workflows` files present. No secrets, API keys, or personal data in files.

## Known gaps

- No linting step configured (project uses only Node.js built-ins; `node --test` is the test runner).
- The starter server is minimal (echo and add tools only); users must add their own tools following the patterns in `05-starter-server.md`.
- HTTP transport is documented but not implemented in the starter server (by design; stdio is the recommended starting point).
- Claude Desktop integration is documented but not automatically tested (requires a GUI client).
