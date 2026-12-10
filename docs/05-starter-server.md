# The Starter Server: A Complete, Working MCP Server

## What this chapter covers

This chapter walks you through a complete, working MCP server line by line. The server runs over stdio, uses only built-in Node.js features, and offers two tools: `echo` and `add`. You can copy it, run it, test it, and modify it for your own purposes.

By the end of this chapter you will know how to:

- Create the server folder and files.
- Run the server from the terminal.
- Connect it to an MCP client.
- Add your own tools to the server.
- Understand every part of the code.

Read `01-welcome.md`, `02-stdio-vs-http.md`, `03-tool-schemas.md`, and `04-local-testing.md` first if you have not already.

## What the starter server does

The starter server is a small program called `index.js`. When an MCP client starts it, the server:

1. Reads MCP messages from standard input, one line at a time.
2. Answers the `initialize` handshake with its name, version, and capabilities.
3. Answers `tools/list` with a menu of two tools: `echo` and `add`.
4. Answers `tools/call` by running the requested tool and sending back a result.
5. Ignores malformed JSON lines instead of crashing.
6. Exits cleanly when the client closes standard input.

The `echo` tool repeats whatever text you send it. The `add` tool adds two numbers and returns the sum. Both are tiny, but they demonstrate every part of an MCP server. Once you understand them, you can replace them with tools that read files, check spreadsheets, format listings, or anything else you need.

## Project structure

Create a folder called `mcp-starter` with these files:

```
mcp-starter/
├── index.js          # The MCP server
├── package.json      # Project metadata and test script
├── test/
│   └── index.test.js # Automated tests (node --test)
└── README.md         # Short file-specific notes
```

You will create each file below. All code is written in plain JavaScript. No external packages are required.

## Step 1: Create package.json

Start with `package.json`. This file tells Node.js what the project is and how to run its tests.

```json
{
  "name": "mcp-starter",
  "version": "1.0.0",
  "description": "A beginner-friendly stdio MCP server with echo and add tools, written by Asdale Dynamics, LLC.",
  "main": "index.js",
  "scripts": {
    "test": "node --test",
    "start": "node index.js"
  },
  "author": "Dylan Asdale, Asdale Dynamics, LLC",
  "license": "MIT"
}
```

The `test` script runs `node --test`, Node's built-in test runner. It needs no installation and works offline. The `start` script lets you run the server with `npm start`.

## Step 2: Create the server — index.js

Here is the complete starter server. Save it as `mcp-starter/index.js`. After the code, we will go through it section by section.

```javascript
#!/usr/bin/env node
'use strict';

const PROTOCOL_VERSION = '2025-06-12';
const SERVER_NAME = 'mcp-starter';
const SERVER_VERSION = '1.0.0';

const tools = [
  {
    name: 'echo',
    description: 'Repeats the given text back to the caller. Useful for testing that an MCP connection is working.',
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'The text to echo back.'
        }
      },
      required: ['text']
    }
  },
  {
    name: 'add',
    description: 'Adds two numbers together and returns the sum.',
    inputSchema: {
      type: 'object',
      properties: {
        a: {
          type: 'number',
          description: 'The first number to add.'
        },
        b: {
          type: 'number',
          description: 'The second number to add.'
        }
      },
      required: ['a', 'b']
    }
  }
];

let initialized = false;

function write(message) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

function errorResponse(id, code, message) {
  write({ jsonrpc: '2.0', id, error: { code, message } });
}

function callTool(name, arguments_) {
  const tool = tools.find((t) => t.name === name);

  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  if (name === 'echo') {
    const text = arguments_ && arguments_.text !== undefined ? String(arguments_.text) : '';
    return { content: [{ type: 'text', text }] };
  }

  if (name === 'add') {
    const a = Number(arguments_ && arguments_.a);
    const b = Number(arguments_ && arguments_.b);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      throw new Error('Both a and b must be numbers.');
    }
    return { content: [{ type: 'text', text: String(a + b) }] };
  }

  throw new Error(`No handler for tool: ${name}`);
}

function handleMessage(message) {
  if (!message || typeof message !== 'object') {
    return null;
  }

  const { jsonrpc, id, method, params } = message;

  if (jsonrpc !== '2.0') {
    return null;
  }

  const isNotification = id === undefined;

  switch (method) {
    case 'initialize': {
      const result = {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      };
      return { jsonrpc: '2.0', id, result };
    }

    case 'notifications/initialized': {
      initialized = true;
      return null;
    }

    case 'tools/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: { tools },
      };
    }

    case 'tools/call': {
      const name = params && params.name;
      const args = params && params.arguments;

      try {
        const result = callTool(name, args);
        return { jsonrpc: '2.0', id, result };
      } catch (err) {
        return { jsonrpc: '2.0', id, error: { code: -32603, message: err.message } };
      }
    }

    default: {
      if (!isNotification) {
        return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
      }
      return null;
    }
  }
}

let buffer = '';

process.stdin.on('data', (chunk) => {
  buffer += chunk.toString();

  let newlineIndex;
  while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, newlineIndex).trim();
    buffer = buffer.slice(newlineIndex + 1);

    if (line.length === 0) {
      continue;
    }

    let message;
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }

    const response = handleMessage(message);
    if (response) {
      write(response);
    }
  }
});

process.stdin.on('end', () => {
  const remaining = buffer.trim();
  if (remaining.length > 0) {
    let message;
    try {
      message = JSON.parse(remaining);
    } catch {
      message = null;
    }
    const response = message ? handleMessage(message) : null;
    if (response) {
      write(response);
    }
  }
  process.exit(0);
});
```

### The constants at the top

```javascript
const PROTOCOL_VERSION = '2025-06-12';
const SERVER_NAME = 'mcp-starter';
const SERVER_VERSION = '1.0.0';
```

These identify your server to MCP clients. `PROTOCOL_VERSION` is the MCP version your server speaks. `SERVER_NAME` and `SERVER_VERSION` appear in the initialize response so clients can display your server's name.

### The tools array

```javascript
const tools = [
  { name: 'echo', ... },
  { name: 'add', ... },
];
```

This is your server's menu. Each entry has a name, a human-readable description, and an `inputSchema` that tells clients what input the tool needs. The schemas here match the examples in `03-tool-schemas.md`. You can add more tools to this array, and they will automatically appear in `tools/list`.

### The write helper

```javascript
function write(message) {
  process.stdout.write(JSON.stringify(message) + '\n');
}
```

Every MCP response is converted to a JSON string and written to stdout with a trailing newline. The newline is essential: MCP clients read one line at a time, and without it the client would wait forever for the rest of the message.

Never call `console.log` in this server. `console.log` also writes to stdout, and any non-JSON text there will break the client. If you need debug output, use `process.stderr.write` instead.

### The errorResponse helper

```javascript
function errorResponse(id, code, message) {
  write({ jsonrpc: '2.0', id, error: { code, message } });
}
```

This creates a JSON-RPC error response. Error codes follow the JSON-RPC 2.0 standard: `-32601` means method not found, `-32602` means invalid parameters, and `-32603` means an internal error.

### callTool

```javascript
function callTool(name, arguments_) {
  const tool = tools.find((t) => t.name === name);

  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  if (name === 'echo') {
    const text = arguments_ && arguments_.text !== undefined ? String(arguments_.text) : '';
    return { content: [{ type: 'text', text }] };
  }

  if (name === 'add') {
    const a = Number(arguments_ && arguments_.a);
    const b = Number(arguments_ && arguments_.b);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      throw new Error('Both a and b must be numbers.');
    }
    return { content: [{ type: 'text', text: String(a + b) }] };
  }

  throw new Error(`No handler for tool: ${name}`);
}
```

This is where your server's actual work happens. It looks up the tool by name, throws an error if the tool does not exist, then runs the matching handler.

The `echo` handler converts the input to a string and returns it. The `add` handler converts both inputs to numbers, checks that they are valid, adds them, and returns the sum as text.

MCP tool results use a standard shape: an object with a `content` array, where each item has a `type` (usually `"text"`) and a `text` field. This is what the AI client displays to the user.

### handleMessage

```javascript
function handleMessage(message) {
  ...
  switch (method) {
    case 'initialize': { ... }
    case 'notifications/initialized': { ... }
    case 'tools/list': { ... }
    case 'tools/call': { ... }
    default: { ... }
  }
}
```

This is the router. It looks at the `method` field of each incoming message and decides what to do:

- **initialize** — returns the server's protocol version, capabilities, and info.
- **notifications/initialized** — marks the server as initialized. Notifications have no `id`, so the server sends no reply.
- **tools/list** — returns the tools array.
- **tools/call** — runs the requested tool and returns its result, or an error if something goes wrong.
- **default** — unknown methods get an error response, unless they are notifications (which are silently ignored).

### Reading stdin line by line

```javascript
let buffer = '';

process.stdin.on('data', (chunk) => {
  buffer += chunk.toString();
  ...
});
```

Network and terminal data do not arrive one line at a time. A single chunk might contain half a line, two complete lines, or anything in between. The server accumulates everything into `buffer`, then splits on newline characters and processes each complete line. Any leftover partial line stays in `buffer` for the next chunk.

For each complete line:

1. Trim whitespace.
2. Skip empty lines.
3. Parse as JSON. If parsing fails, skip the line silently — malformed input never crashes the server.
4. Pass the parsed message to `handleMessage`.
5. If `handleMessage` returns a response, write it to stdout.

### Handling stdin end

```javascript
process.stdin.on('end', () => {
  ...
  process.exit(0);
});
```

When the MCP client closes, it ends the server's stdin. The server processes any remaining buffered message, then exits with code 0. This clean shutdown matters because the client starts your server process and expects it to stop when the conversation ends.

## Step 3: Create the tests — test/index.test.js

Save this as `mcp-starter/test/index.test.js`. These are the same tests described in `04-local-testing.md`, and they run with `npm test`.

```javascript
'use strict';

const { strict: assert } = require('node:assert');
const { test } = require('node:test');
const { spawn } = require('node:child_process');
const { join } = require('node:path');

function startServer() {
  return spawn(process.execPath, [join(__dirname, '..', 'index.js')], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

function send(server, message) {
  return new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    server.stderr.once('data', onError);
    server.stdin.write(JSON.stringify(message) + '\n', (err) => {
      server.stderr.removeListener('data', onError);
      if (err) reject(err);
      else resolve();
    });
  });
}

function readResponse(server) {
  return new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    server.stdout.once('data', (chunk) => {
      server.stderr.removeListener('data', onError);
      const line = chunk.toString().trim().split('\n')[0];
      try {
        resolve(JSON.parse(line));
      } catch (err) {
        reject(new Error(`Could not parse server response: ${chunk.toString()}`));
      }
    });
    server.stderr.once('data', onError);
  });
}

function closeServer(server) {
  return new Promise((resolve) => {
    server.stdin.end();
    server.on('close', resolve);
  });
}

test('initialize returns server info', async () => {
  const server = startServer();
  try {
    await send(server, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-12',
        capabilities: {},
        clientInfo: { name: 'test-client', version: '1.0.0' },
      },
    });
    const response = await readResponse(server);
    assert.strictEqual(response.jsonrpc, '2.0');
    assert.strictEqual(response.id, 1);
    assert.ok(response.result);
    assert.strictEqual(response.result.protocolVersion, '2025-06-12');
    assert.strictEqual(response.result.serverInfo.name, 'mcp-starter');
  } finally {
    await closeServer(server);
  }
});

test('tools/list returns echo and add', async () => {
  const server = startServer();
  try {
    await send(server, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-12', capabilities: {}, clientInfo: { name: 'test', version: '1.0.0' } },
    });
    await readResponse(server);

    await send(server, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const response = await readResponse(server);
    assert.ok(response.result);
    assert.ok(Array.isArray(response.result.tools));
    const names = response.result.tools.map((t) => t.name);
    assert.ok(names.includes('echo'));
    assert.ok(names.includes('add'));
  } finally {
    await closeServer(server);
  }
});

test('tools/call echo returns the same text', async () => {
  const server = startServer();
  try {
    await send(server, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-12', capabilities: {}, clientInfo: { name: 'test', version: '1.0.0' } },
    });
    await readResponse(server);

    await send(server, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'echo', arguments: { text: 'test message' } },
    });
    const response = await readResponse(server);
    assert.ok(response.result);
    assert.strictEqual(response.result.content[0].text, 'test message');
  } finally {
    await closeServer(server);
  }
});

test('tools/call add returns the sum', async () => {
  const server = startServer();
  try {
    await send(server, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-12', capabilities: {}, clientInfo: { name: 'test', version: '1.0.0' } },
    });
    await readResponse(server);

    await send(server, {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'add', arguments: { a: 23, b: 47 } },
    });
    const response = await readResponse(server);
    assert.ok(response.result);
    assert.strictEqual(response.result.content[0].text, '70');
  } finally {
    await closeServer(server);
  }
});

test('unknown method returns an error', async () => {
  const server = startServer();
  try {
    await send(server, { jsonrpc: '2.0', id: 1, method: 'does/not/exist' });
    const response = await readResponse(server);
    assert.ok(response.error);
    assert.strictEqual(response.error.code, -32601);
  } finally {
    await closeServer(server);
  }
});

test('malformed JSON line does not crash the server', async () => {
  const server = startServer();
  try {
    server.stdin.write('not json\n');
    await new Promise((resolve) => setTimeout(resolve, 100));
    await send(server, {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
    });
    const response = await readResponse(server);
    assert.ok(response.result);
  } finally {
    await closeServer(server);
  }
});

test('server exits when stdin closes', async () => {
  const server = startServer();
  server.stdin.end();
  await new Promise((resolve) => server.on('close', resolve));
});
```

Run the tests:

```
cd mcp-starter
npm test
```

Expected output: all tests pass, ending with a summary line showing the number of passing tests.

## Step 4: Create README.md for the starter server

Save this as `mcp-starter/README.md`:

```markdown
# mcp-starter

A beginner-friendly stdio MCP server with echo and add tools, written by Asdale Dynamics, LLC.

## Usage

Start the server:

```
npm start
```

Run the automated tests:

```
npm test
```

The server speaks MCP over stdio. Configure an MCP client (such as Claude Desktop) with:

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

## Tools

- **echo**: repeats text back to the caller.
- **add**: adds two numbers and returns the sum.

## License

MIT. Copyright (c) 2026 Asdale Dynamics, LLC.
```

## Running the server

From the `mcp-starter` folder:

```
node index.js
```

Or:

```
npm start
```

The server starts and waits. It produces no output until it receives an MCP message, which is normal for stdio servers.

To test it without an AI client, use the manual test script from `04-local-testing.md`, or simply run `npm test` to verify the automated tests pass.

## Connecting to Claude Desktop

Once the server works locally, add it to Claude Desktop's configuration file:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- Linux: `~/.config/Claude/claude_desktop_config.json`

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

Use the absolute path to `index.js` on your computer. Save the file, restart Claude Desktop, and begin a new conversation. You can now ask Claude to echo text or add numbers through your server.

## Adding your own tools

The starter server is designed to be modified. To add a new tool:

1. Add a new object to the `tools` array in `index.js`, with a `name`, `description`, and `inputSchema`.
2. Add a handler block in `callTool` for your tool's name.
3. Add a test in `test/index.test.js` that calls your tool and checks the result.
4. Run `npm test` to verify everything works.

For example, to add a `word_count` tool:

```javascript
{
  name: 'word_count',
  description: 'Counts the number of words in a piece of text.',
  inputSchema: {
    type: 'object',
    properties: {
      text: {
        type: 'string',
        description: 'The text to count words in.'
      }
    },
    required: ['text']
  }
}
```

And in `callTool`:

```javascript
if (name === 'word_count') {
  const text = arguments_ && arguments_.text !== undefined ? String(arguments_.text) : '';
  const count = text.trim().split(/\s+/).filter((w) => w.length > 0).length;
  return { content: [{ type: 'text', text: String(count) }] };
}
```

Each tool is independent. You can build tools for your own work — reading book drafts, checking inventory, formatting listings — without touching the others.

## What to change for your own use

- Change `SERVER_NAME` and `SERVER_VERSION` to reflect your project.
- Replace `echo` and `add` with tools that solve your actual problems.
- Keep `stdio` if the server runs on your own computer. Read `02-stdio-vs-http.md` if you later want to share it over a network.
- Keep all debug output on `process.stderr`, never `process.stdout`.

## Security considerations when you add real tools

The starter server's tools are harmless: echo repeats text, and add does arithmetic. When you replace them with tools that read files, run commands, or send data over the network, security becomes part of your design.

**Never read files outside a folder you control.** If you build a `read_file` tool, restrict it to a specific directory. Do not let the `filename` argument contain `..` sequences that could reach elsewhere on your computer. A simple check:

```javascript
const path = require('node:path');
const fs = require('node:fs');

const ALLOWED_FOLDER = '/home/dylan/drafts';

function safeRead(filename) {
  const target = path.resolve(ALLOWED_FOLDER, filename);
  if (!target.startsWith(ALLOWED_FOLDER + '/')) {
    throw new Error('Access denied: file outside the allowed folder.');
  }
  return fs.readFileSync(target, 'utf-8');
}
```

**Never run shell commands from user input.** A tool that passes user text straight to a shell is an invitation for abuse. Validate input strictly, or avoid shell commands entirely.

**Remember the description sets expectations.** If a tool is education only — such as a healthcare-worker aid — say so in the schema description, as shown in `03-tool-schemas.md`. The description is part of your contract with the AI assistant.

**Local-first stays safe.** Because your server runs on your own computer over stdio, only processes on your machine can reach it. You do not need authentication, API keys, or public URLs for a personal stdio server.

## Debugging the server itself

If your server behaves unexpectedly, you can watch it work without an AI client:

1. Run `node index.js` in one terminal.
2. Use the manual test script from `04-local-testing.md` in another terminal.
3. Send `initialize`, `tools/list`, and `tools/call` messages one at a time.
4. Watch the server's responses appear after each message.

If the server crashes, Node prints a stack trace to stderr. Read the first line of the trace — it names the error and usually the file and line number. Fix that line, restart the server, and try again.

If the server seems to hang, it may be waiting for input that never comes. Send another message or press `Ctrl+C` to stop it, then check that your message ended with a newline.

## Local links in this guide

- [`01-welcome.md`](./../docs/01-welcome.md) — what MCP is and who this guide is for
- [`02-stdio-vs-http.md`](./../docs/02-stdio-vs-http.md) — how MCP servers connect to clients
- [`03-tool-schemas.md`](./../docs/03-tool-schemas.md) — describing your tools so AI clients understand them
- [`04-local-testing.md`](./../docs/04-local-testing.md) — running and debugging your server locally

## Next step

You now have a complete MCP server. Run `npm test` to confirm it works, then connect it to Claude Desktop and start building your own tools. When you are ready for something beyond this starter, the techniques in this guide — schemas, stdio, local testing — carry over to every MCP server you will build.

---

*Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.*
