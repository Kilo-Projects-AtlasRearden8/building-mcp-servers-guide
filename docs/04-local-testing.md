# Local Testing: Running and Debugging Your MCP Server

## What this chapter covers

Before you connect your MCP server to Claude Desktop or any AI client, you should test it on your own machine. Local testing means running your server in a terminal, sending it MCP messages yourself, and watching what comes back. It is the fastest way to find typos, broken paths, and logic errors — and it keeps you in control of exactly what your server does.

This chapter shows you how to:

- Start your MCP server from the terminal.
- Send MCP messages to it manually and read the responses.
- Automate those messages with a small Node.js test script.
- Test the initialize handshake, tools/list, and tools/call.
- Debug common problems: servers that will not start, messages that come back as errors, and configurations that fail in Claude Desktop.

Read `01-welcome.md`, `02-stdio-vs-http.md`, and `03-tool-schemas.md` first if you have not already.

## Why local testing matters

MCP configuration is famously finicky. A missing comma in a JSON config file, a wrong file path, or an outdated Node version can prevent a server from starting. When that happens inside Claude Desktop, the error messages are often vague: "Server failed to start" or "Unable to connect."

If you test locally first, you see the real error. You can fix it in seconds, then connect the client with confidence. Local testing also answers the most important question a beginner can ask: "Do I actually understand what my server is doing?" When you send a message and receive a response yourself, there is no mystery left.

Asdale Dynamics, LLC builds local-first tools precisely because they should be testable on your own computer, without uploading anything to the cloud.

## The starter server as our example

Throughout this chapter we will use the starter server from `05-starter-server.md`. It is a small Node.js program called `index.js` inside a folder named `mcp-starter`. It offers two tools:

- **echo** — repeats text back to the caller.
- **add** — adds two numbers and returns the sum.

You can find the full code in `mcp-starter/index.js`. If you have not created that folder yet, you can follow along with the tiny example at the end of `02-stdio-vs-http.md`, then return here once the starter server exists.

The server's package.json includes a test script:

```json
{
  "name": "mcp-starter",
  "version": "1.0.0",
  "description": "A beginner-friendly stdio MCP server with echo and add tools.",
  "main": "index.js",
  "scripts": {
    "test": "node --test"
  }
}
```

To run the automated tests:

```
cd mcp-starter
npm test
```

We will write and run these tests ourselves later in this chapter.

## Starting the server manually

Open a terminal in the `mcp-starter` folder and run:

```
node index.js
```

The server starts and waits for input. You will not see any welcome message, because stdio servers are silent by default — they only write MCP messages to stdout. If your terminal shows nothing and the cursor is blinking, the server is running correctly.

To stop the server, press `Ctrl+C` in that terminal.

## Sending MCP messages manually

You can be the MCP client yourself. The simplest way is to send JSON lines to the server's stdin and read its stdout.

Open two terminal windows. In the first, start the server:

```
cd mcp-starter
node index.js
```

In the second terminal, create a small Node.js script called `send-message.js`:

```javascript
#!/usr/bin/env node
'use strict';

const { spawn } = require('node:child_process');
const readline = require('node:readline');

const server = spawn(process.execPath, [require('path').resolve('index.js')], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

const rl = readline.createInterface({ input: server.stdout });

rl.on('line', (line) => {
  console.log('SERVER SAYS:', line);
});

server.stderr.on('data', (chunk) => {
  console.error('SERVER ERROR:', chunk.toString().trim());
});

process.stdin.on('data', (chunk) => {
  const text = chunk.toString().trim();
  if (text.length === 0) return;
  server.stdin.write(text + '\n');
});
```

This script starts your server, connects your keyboard to the server's stdin, and prints the server's stdout to your screen.

Run it:

```
node send-message.js
```

Now type an initialize message and press Enter:

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-12","capabilities":{},"clientInfo":{"name":"manual-test","version":"1.0.0"}}}
```

You should see the server reply:

```json
SERVER SAYS: {"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-12","capabilities":{"tools":{}},"serverInfo":{"name":"mcp-starter","version":"1.0.0"}}}
```

Now ask for the list of tools:

```json
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
```

The server responds with its menu of tools. Then call echo:

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"echo","arguments":{"text":"Hello, MCP"}}}
```

And the server replies:

```json
SERVER SAYS: {"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"Hello, MCP"}]}}
```

This manual loop is slow, but it teaches you exactly how the conversation works. When you are ready to stop, press `Ctrl+C` in both terminals.

## Automating tests with Node.js

Typing JSON by hand is fine for learning, but for real work you want repeatable tests. Node.js includes a built-in test runner since version 20: `node --test`. It needs no external packages and runs entirely offline.

Here is a complete test file for the starter server, saved as `mcp-starter/test/index.test.js`:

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
  const exited = await new Promise((resolve) => {
    server.on('close', resolve);
  });
  assert.strictEqual(typeof exited, 'number');
});
```

Run the tests:

```
cd mcp-starter
npm test
```

You should see output like:

```
ok 1 - initialize returns server info
ok 2 - tools/list returns echo and add
ok 3 - tools/call echo returns the same text
ok 4 - tools/call add returns the sum
ok 5 - unknown method returns an error
ok 6 - malformed JSON line does not crash the server
ok 7 - server exits when stdin closes
```

All tests pass. If any test fails, Node prints the assertion that failed and the line number, so you know exactly what to fix.

## How the test script works

If you are new to Node.js testing, here is what each piece does:

- `spawn(process.execPath, [...])` starts your server as a separate Node.js process. `process.execPath` is the path to the `node` executable itself.
- `stdio: ['pipe', 'pipe', 'pipe']` connects the server's stdin, stdout, and stderr to pipes your test can read and write.
- `send(server, message)` writes a JSON line to the server's stdin.
- `readResponse(server)` waits for one line on the server's stdout and parses it as JSON.
- `closeServer(server)` closes the server's stdin and waits for it to exit.
- Each `test(...)` block starts a fresh server, runs one scenario, and shuts the server down. This keeps tests isolated from one another.

You do not need to understand every line to run the tests. Copy the file, run `npm test`, and see green checks. As you modify the starter server, update the tests to match.

## What to test in your own server

When you build your own tools, add tests for each one:

1. **initialize** — does your server answer with the right name, version, and capabilities?
2. **tools/list** — does it list every tool you intend to offer, with correct names?
3. **tools/call for each tool** — does calling a tool with valid input return the expected result?
4. **Missing required input** — what happens if the caller omits a required field? Your server should return an error, not crash.
5. **Unknown tool** — what happens if the caller requests a tool that does not exist?
6. **Malformed input** — what happens if someone sends garbage JSON?

A server that fails gracefully is better than a server that crashes. Your tests prove which kind yours is.

## Debugging common problems

### Problem: The server will not start

You run `node index.js` and see an error like:

```
node:internal/modules/cjs/helper: ... 
SyntaxError: Unexpected token ...
```

**What it means:** There is a syntax error in your JavaScript — a missing comma, bracket, or quote.

**What to do:** Read the error message. It includes a line number. Open that line in your editor and fix the syntax. Run `node index.js` again. If it starts silently, the syntax is fixed.

### Problem: The server starts but the client cannot connect

In Claude Desktop, your MCP configuration might look like:

```json
{
  "mcpServers": {
    "mcp-starter": {
      "command": "node",
      "args": ["/home/dylan/building-mcp-servers-guide/mcp-starter/index.js"]
    }
  }
}
```

**What it means:** Claude Desktop tries to run your server with that command and arguments.

**What to do:** Verify the path is absolute and correct. Run the same command yourself in a terminal:

```
node /home/dylan/building-mcp-servers-guide/mcp-starter/index.js
```

If it starts and waits, the path is fine. If it errors, fix the path or the code. On Windows, use forward slashes or double backslashes in JSON paths.

Also make sure you are not running two copies of the server at once. Close your terminal test before configuring Claude Desktop, or the port/stdin may already be in use.

### Problem: tools/list returns an empty list

You connect the client, but no tools appear.

**What it means:** Your server answered initialize successfully, but its `tools/list` handler returns no tools, or the handler has a bug.

**What to do:** Run `tools/list` manually from your terminal (as shown earlier). If the list is empty, check your server code: the tools array must be defined and included in the `tools/list` response.

### Problem: Calling a tool returns an error

The tool exists, but calling it returns `{"error": {...}}`.

**What it means:** Your server recognized the tool name but something went wrong inside — wrong argument name, wrong type, or a crash in the tool logic.

**What to do:** Check that the argument names in your `tools/call` match the property names in your `inputSchema`. If your schema says `text` but your code reads `message`, the tool will fail. Add temporary `console.error` messages to your server (stderr, not stdout) to see what is happening.

### Problem: Debug text appears in MCP responses

You connect the client and get a JSON parse error on the first message.

**What it means:** Your server printed something to stdout that is not MCP JSON — perhaps a `console.log("Starting...")` line.

**What to do:** Move all debug output to `process.stderr`, or remove it. stdout is reserved for MCP messages only.

### Problem: The server hangs after one message

The server answers once, then stops responding.

**What it means:** Your server may have exited after the first response, or it is waiting for input that never comes.

**What to do:** Check that your server keeps reading stdin after sending a response. The starter server uses `process.stdin.on('data', ...)` which stays active until stdin closes.

## Testing from Claude Desktop (when you are ready)

Once your server passes local tests, connecting it to Claude Desktop is the final step. Claude Desktop's MCP configuration file is located at:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- Linux: `~/.config/Claude/claude_desktop_config.json`

Add your server:

```json
{
  "mcpServers": {
    "mcp-starter": {
      "command": "node",
      "args": ["ABSOLUTE/PATH/TO/mcp-starter/index.js"]
    }
  }
}
```

Replace `ABSOLUTE/PATH/TO` with the real path on your computer. Save the file, restart Claude Desktop, and start a new conversation. You should be able to ask Claude to use your echo or add tool.

If Claude reports an error, go back to local testing. Run your server from the terminal with the exact command in the config file. If it works there but not in Claude, the issue is the configuration path or the Claude version, not your server code.

## Keeping tests offline and dependency-free

The starter server and its tests use only Node.js built-in modules: `node:assert`, `node:test`, `node:child_process`, and `node:path`. There is nothing to install, no network access required, and no risk of a package disappearing from the internet. Run `npm test` anywhere you have Node.js 20 or newer, and the tests will pass the same way every time.

## Testing edge cases on purpose

A good server behaves well when things go wrong. Once your basic tests pass, deliberately feed your server bad input to make sure it fails safely.

**Missing required arguments.** Call `add` with only `a`:

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"add","arguments":{"a":5}}}
```

Your server should return an error, not crash. In the starter server, `Number(undefined)` is `NaN`, `Number.isFinite(NaN)` is false, and the server throws "Both a and b must be numbers." The client receives a JSON-RPC error instead of a broken connection.

**Wrong types.** Call `echo` with a number instead of text:

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"echo","arguments":{"text":42}}}
```

The starter server converts it with `String(...)`, so it returns `"42"`. If your own tool truly requires a string, add a `typeof` check and return an error for non-strings.

**Unknown tool.** Call a tool that does not exist:

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"do_not_exist","arguments":{}}}
```

The starter server returns error code `-32603` with message `Unknown tool: do_not_exist`. The connection stays open.

**Empty arguments.** Call `tools/call` with no `arguments` field at all. Your server should treat missing arguments as empty, not crash.

**Very long input.** Send a tool a string with thousands of characters. Your server should handle it without hanging.

**Rapid-fire messages.** Send ten `tools/list` requests in quick succession. Your server should answer each one in order.

You can add these as automated tests in `test/index.test.js`. Every edge case you test now is one less surprise when a real client connects.

## More troubleshooting scenarios

### Problem: The test file itself fails to load

If `npm test` prints an error about `Cannot find module` or a syntax error in `test/index.test.js`, the issue is in your test file, not your server.

**What to do:** Run `node --check test/index.test.js` to check the test file's syntax. Fix any reported problems, then run `npm test` again.

### Problem: Tests pass manually but fail when run together

Tests that share state can interfere with each other. The starter server starts a fresh process for every test, which prevents this. If you write tests that write to the same file or use the same port, isolate them or clean up between runs.

### Problem: A tool works in tests but not in Claude Desktop

The automated tests send perfectly formed messages. Claude Desktop sends messages too, but its timing and framing might differ slightly. If a tool works in `npm test` but not in Claude:

1. Confirm your server's `tools/list` output matches what you expect.
2. Confirm the tool name in Claude's request matches the name in your schema exactly (case-sensitive).
3. Check Claude Desktop's own logs for the error message.

### Problem: The server starts, answers once, then stops

If your server answers one message and then exits, something is closing stdin early, or your code calls `process.exit` after the first response.

**What to do:** Search your server code for `process.exit`. The starter server only calls it inside `process.stdin.on('end', ...)`. Remove any other `process.exit` calls and try again.

### Problem: You see `ECONNREFUSED` or port errors

Those errors belong to HTTP servers, not stdio servers. If you see them, check whether you accidentally started an HTTP example instead of the stdio starter server. This guide's starter server uses stdio and has no port.

## Keeping tests maintainable

As you add tools, your test file will grow. Keep it organized:

- One `test(...)` block per behavior.
- Descriptive test names so failures are easy to read.
- Fresh server processes for each test so nothing leaks between them.
- No hardcoded absolute paths — use `join(__dirname, '..', 'index.js')` so tests work on any computer.

## Local links in this guide

- [`01-welcome.md`](./01-welcome.md) — what MCP is and who this guide is for
- [`02-stdio-vs-http.md`](./02-stdio-vs-http.md) — how MCP servers connect to clients
- [`03-tool-schemas.md`](./03-tool-schemas.md) — describing your tools so AI clients understand them
- [`05-starter-server.md`](./05-starter-server.md) — a complete working stdio MCP server with echo and add tools

## Next step

Continue to `05-starter-server.md` for a line-by-line walkthrough of the complete starter server, including how to modify it for your own tools.

---

*Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.*
