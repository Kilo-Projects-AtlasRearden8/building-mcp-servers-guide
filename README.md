# Building MCP Servers — A Beginner's Guide

A plain-English, step-by-step manual for building your own Model Context Protocol (MCP) servers, published by Asdale Dynamics, LLC.

## The problem

Today, people copy MCP configuration blocks into Claude Desktop without understanding them. When a server fails to start, they have no way to test it locally or debug it, so they give up. This guide teaches you how to build an MCP server from scratch — stdio vs HTTP, tool schemas, local testing, and a starter server you can run today.

## What is inside

- `docs/` — the beginner manual in Markdown (5 documents, 3000+ words each)
- `site/` — a static HTML version of the same manual, with working local links
- `mcp-starter/` — a complete, working stdio MCP server with automated tests
- `LICENSE` — MIT license

## Usage

Clone or download this folder, then explore the manual:

```
# Read the docs in Markdown
ls docs/

# Or open the static site in your browser
open site/index.html
```

Build and test the starter server:

```
cd mcp-starter
npm install        # no external packages; Node.js built-ins only
npm test           # runs `node --test`, fully offline
npm start          # runs the MCP server over stdio
```

The starter server exposes two tools:

- `echo` — repeats text back to the caller
- `add` — adds two numbers and returns the sum

Connect it to an MCP client such as Claude Desktop with this configuration:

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

Replace `/absolute/path/to` with the real path on your computer.

## Manual contents

1. [Welcome](./docs/01-welcome.md) — what MCP is and who this guide is for
2. [stdio vs HTTP](./docs/02-stdio-vs-http.md) — how MCP servers connect to AI clients
3. [Tool schemas](./docs/03-tool-schemas.md) — describing your tools so AI clients understand them
4. [Local testing](./docs/04-local-testing.md) — running and debugging your server locally
5. [Starter server](./docs/05-starter-server.md) — a complete working server you can copy and modify

## Credit

Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.

Dylan Asdale is a registered nurse turned AI author and founder of Asdale Dynamics, LLC (Indiana, formed October 2026). His book The Massive AI Manual and hub site dylanasdale.github.io explain AI "like a friend would": plain English, step by step, never condescending.

## License

MIT. Copyright (c) 2026 Asdale Dynamics, LLC.
