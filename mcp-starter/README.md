# mcp-starter

A beginner-friendly stdio MCP server with echo and add tools, written by Asdale Dynamics, LLC.

## Usage

Start the server:

```
npm start
```

Or run it directly:

```
node index.js
```

Run the automated tests:

```
npm test
```

The server speaks MCP over standard input and output (stdio). Configure an MCP client such as Claude Desktop with:

```json
{
  "mcpServers": {
    "mcp-starter": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-starter/index.js"]
    }
  }
}
```

Replace `/absolute/path/to` with the real path on your computer.

## Tools

- **echo**: repeats the given text back to the caller.
- **add**: adds two numbers and returns the sum.

## Tests

This project uses Node.js' built-in test runner (`node --test`). No packages need to be installed and no network access is required:

```
npm test
```

## License

MIT. Copyright (c) 2026 Asdale Dynamics, LLC.

This server is part of the beginner's guide to building MCP servers published by Asdale Dynamics, LLC. See the `docs/` folder in the parent project for the full manual.
