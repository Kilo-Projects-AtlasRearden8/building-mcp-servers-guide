# stdio vs HTTP: Choosing How Your MCP Server Talks

## The question this chapter answers

Every MCP server needs a way to talk to an AI client. In the Model Context Protocol, that conversation happens over one of two transports: **stdio** or **HTTP**. This chapter explains what each one means, how they differ, and — most importantly — which one you should choose when you are building your first server.

The short answer: start with **stdio**. It is simpler, runs entirely on your own computer, and needs no network setup. You can always learn HTTP later. The rest of this guide, including the starter server in `05-starter-server.md`, uses stdio so you can focus on what your server *does* rather than how to host it.

Read `01-welcome.md` first if you have not already. This chapter assumes you know what an MCP client and server are.

## What stdio means

**stdio** is short for "standard input and standard output." These are two communication channels that nearly every command-line program already has.

- **Standard input (stdin)** is where a program receives information. When you type in a terminal, your keystrokes go to the program's stdin.
- **Standard output (stdout)** is where a program sends information back. When a program prints text, it usually goes to stdout.

You have used stdio even if you never knew the name. When you run `node -e "console.log('hello')"`, Node.js prints `hello` to stdout. When you run `cat` and type text, cat reads from stdin and writes to stdout.

In MCP over stdio, the AI client starts your server as a separate process on your computer. The client writes MCP messages to your server's stdin, and your server writes MCP messages back to stdout. Each message is a single line of JSON. The client and your server take turns speaking, like two people passing notes back and forth.

Here is what that looks like in everyday terms. Imagine you run your server in a terminal window:

```
$ node server.js
```

The server starts and waits. Meanwhile, Claude Desktop has been configured to launch that same command. Claude sends a line of JSON to the server's stdin. Your server reads it, decides what to do, and writes a line of JSON back to stdout. Claude reads that line and continues the conversation.

There is no network. No Wi-Fi. No IP address. No port number. The client and server are two processes on the same machine, talking through the operating system's standard input and output.

## What HTTP means

**HTTP** is the protocol that powers the web. When you visit a website, your browser sends an HTTP request to a server somewhere on the internet, and that server sends back an HTTP response.

An MCP server over HTTP works similarly, but instead of a human using a browser, an MCP client connects to your server. Your server runs as a web service that listens on a network port — for example, `http://localhost:3456` on your own computer, or `https://mcp-server.example.com` if you host it online.

The client sends HTTP requests to your server's URL. Your server reads the request, figures out which MCP method is being called, and sends back an HTTP response containing the MCP result.

HTTP servers are powerful. They let you share one server with many clients. They let you run your server on one machine and connect to it from another. They let you put your server on the internet so anyone with the URL can use it.

But they are also more complex to build and run. You need to:

- Choose and open a port number.
- Make sure your firewall allows traffic on that port.
- Handle network errors, timeouts, and dropped connections.
- Think about who can reach your server, especially if it is on the public internet.
- Keep the server process running all the time, because clients connect whenever they need to.

For a first server, HTTP adds a lot of infrastructure work that has nothing to do with what your server actually does. That is why stdio is the better place to start.

## A side-by-side comparison

| | stdio | HTTP |
|---|---|---|
| Where it runs | Your computer | Your computer or a remote server |
| Network needed | No | Yes |
| Setup | Start a command | Start a service, open a port |
| Best for | Personal tools, learning, local-first | Sharing, remote access, web apps |
| Security model | You control access on your machine | You must secure the network endpoint |
| Used in this guide | Yes (`05-starter-server.md`) | No |

## Why stdio is the right choice for your first server

There are four reasons to begin with stdio, and each one matters more when you are learning.

### 1. Nothing to configure except your server code

With stdio, there is no port to pick, no firewall rule to write, and no URL to manage. You write a program, run it with `node server.js`, and the MCP client connects to it automatically. Your entire focus can be on the tools your server offers, not on the plumbing around it.

### 2. It works entirely offline

A stdio MCP server does not need internet access. You can build and test it on a laptop with no Wi-Fi, on an airplane, or in a building with spotty connectivity. Asdale Dynamics, LLC builds local-first tools precisely because they should work wherever you are, not only when you have a strong signal.

### 3. Errors are easier to see

When a stdio server prints something to stdout or stderr, you see it in your terminal. When something goes wrong, the error message is right in front of you. With an HTTP server, errors can happen inside a network request, inside a web framework, or inside a reverse proxy, and tracking them down means checking multiple logs.

### 4. You keep full control of your machine

Because the client starts your server process only when it needs it, your server is not a background service that runs all the time. It starts, answers questions, and stops. You can see it running in your process list, and you can stop it anytime.

## When HTTP makes sense (and when it does not)

HTTP is not worse than stdio. It is just different, and it is the right choice in specific situations.

**Choose HTTP when:**

- You want other people to use your server from their own computers.
- Your server needs to run on a server machine and be called by clients on different machines.
- You are building a web application that needs to call MCP tools from JavaScript running in a browser.
- You need your server to be available 24/7 without a client process starting it.

**Stay with stdio when:**

- You are building a tool for your own use on your own computer.
- You are learning how MCP works for the first time.
- Your data is sensitive and you want it to stay on your machine.
- You want the simplest possible setup so you can ship something today.

The starter server in this guide uses stdio. Once you understand how it works, moving to HTTP mostly means changing how messages travel; the tool definitions and the logic inside your server stay largely the same.

## How a stdio MCP session works, line by line

Let us walk through an actual stdio conversation so the abstract becomes concrete. Your server is a Node.js program. The MCP client (Claude Desktop, for example) is configured with a command like:

```
node /home/dylan/mcp-server/index.js
```

When Claude needs your server, it runs that command. Now two processes are talking.

**Message 1 — Client to server (stdin):**

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-12","capabilities":{},"clientInfo":{"name":"Claude Desktop","version":"1.0.0"}}}
```

This is the initialize handshake. The client says which MCP version it speaks and tells the server about itself.

**Message 2 — Server to client (stdout):**

```json
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-12","capabilities":{"tools":{}},"serverInfo":{"name":"mcp-starter","version":"1.0.0"}}}
```

Your server replies with its name, version, and what it can do — in this case, tools.

**Message 3 — Client to server (stdin):**

```json
{"jsonrpc":"2.0","method":"notifications/initialized"}
```

The client announces it is ready. This is a notification, which means it has no `id` and your server does not need to reply.

**Message 4 — Client to server (stdin):**

```json
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
```

The client asks for your menu of tools.

**Message 5 — Server to client (stdout):**

```json
{"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"echo","description":"Repeats text back","inputSchema":{"type":"object","properties":{"text":{"type":"string"}},"required":["text"]}},{"name":"add","description":"Adds two numbers","inputSchema":{"type":"object","properties":{"a":{"type":"number"},"b":{"type":"number"}},"required":["a","b"]}}]}}
```

Your server lists the tools it offers, along with what each tool needs.

**Message 6 — Client to server (stdin):**

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"echo","arguments":{"text":"Hello, MCP"}}}
```

The assistant decides to use your echo tool and sends it the text "Hello, MCP."

**Message 7 — Server to client (stdout):**

```json
{"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"Hello, MCP"}]}}
```

Your server runs the tool and sends the result back.

Every one of these messages travels over stdin and stdout, one line at a time. There is no network, no encryption to configure, and no server to keep running. When Claude Desktop closes, it ends your server process, and the conversation is over.

## What an HTTP session looks like

If you used HTTP instead, the same conversation would look different. There is no process startup. Instead, your server is already running and listening on a port, say `http://localhost:3456/mcp`.

**Message 1 — Client to server (HTTP POST):**

```
POST /mcp HTTP/1.1
Host: localhost:3456
Content-Type: application/json
Content-Length: 178

{"jsonrpc":"2.0","id":1,"method":"initialize","params":{...}}
```

**Message 2 — Server to client (HTTP response):**

```
HTTP/1.1 200 OK
Content-Type: application/json

{"jsonrpc":"2.0","id":1,"result":{...}}
```

The MCP payload inside is identical. Only the wrapper changes — from stdin/stdout lines to HTTP requests and responses. This is an important point: **learning stdio first teaches you the MCP protocol itself. When you move to HTTP later, the messages inside stay the same.**

## Writing a minimal stdio server

Here is the smallest possible MCP server over stdio, written in plain Node.js with no external packages. Save this as `tiny-stdio.js`:

```javascript
#!/usr/bin/env node
'use strict';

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
      // Ignore malformed JSON lines.
      continue;
    }

    const response = handleMessage(message);
    if (response) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  }
});

function handleMessage(message) {
  if (!message || typeof message !== 'object') {
    return null;
  }

  const { jsonrpc, id, method } = message;

  if (jsonrpc !== '2.0') {
    return null;
  }

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-06-12',
        capabilities: { tools: {} },
        serverInfo: { name: 'tiny-stdio', version: '1.0.0' },
      },
    };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: [] },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}
```

This server does almost nothing — it answers initialize, offers no tools, and rejects everything else — but it is a complete, working MCP stdio server. You can run it with:

```
node tiny-stdio.js
```

And an MCP client configured to launch that command can connect to it. The full starter server in `05-starter-server.md` builds on this exact pattern.

## Testing stdio from your terminal

You do not need Claude Desktop to test a stdio server. You can be the client yourself, typing messages into your server's stdin and reading its stdout. This is one of stdio's biggest advantages for learning.

Open two terminal windows. In the first, run your server:

```
node tiny-stdio.js
```

In the second, you can send it a message using a small Node.js script, or even echo text into its stdin. The testing techniques in `04-local-testing.md` show you how to do this systematically with automated scripts, but for a quick manual test, this is enough to verify your server starts and responds.

## What changes when you move to HTTP

Once you have built a stdio server and understand its tools, moving to HTTP is mostly a change in packaging, not in purpose.

The MCP messages — initialize, tools/list, tools/call — stay the same inside. What changes is:

1. Your server becomes an HTTP listener instead of a stdio reader. In Node.js, you would use the built-in `http` module to listen on a port and parse POST requests.
2. Each MCP method call becomes an HTTP POST to your server's endpoint.
3. Your server sends HTTP responses instead of writing lines to stdout.
4. You must keep the server process running, because HTTP clients connect whenever they need to rather than starting the server themselves.

The tool logic — the echo function, the add function, anything you build — can move from a stdio server to an HTTP server with almost no changes. That is another reason to start with stdio: you invest in learning the protocol, and that investment carries over.

## Security differences between stdio and HTTP

With stdio, access control is simple: only processes on your computer can start and talk to your server. The MCP client runs with your user's permissions, and your server runs with your user's permissions. If you can run a command in your terminal, you can run the server.

With HTTP, anyone who can reach your network port can send requests to your server. If your server listens on `localhost`, only your computer can reach it. If it listens on all network interfaces or is exposed to the internet, anyone can connect. You would need authentication, encryption (HTTPS), and careful input validation.

This is another reason stdio is ideal for learning and for personal tools: the security boundary is the boundary of your own computer.

## Common stdio mistakes to avoid

These are the issues beginners run into most often:

**Printing debug text to stdout.** Your stdout is reserved for MCP messages. If your server prints `console.log("Starting...")` to stdout, the MCP client will try to parse it as JSON and fail. Use `process.stderr` for debug messages, or remove them before connecting a client.

**Not ending messages with a newline.** The client reads one line at a time. Every MCP message from your server must end with `\n`, or the client will wait forever for the rest of the line.

**Blocking the event loop.** If your tool performs a long calculation or waits on a slow operation, your server cannot read new messages until that operation finishes. Keep tools fast, or learn about asynchronous handling (covered in the starter server in `05-starter-server.md`).

**Wrong command in the client configuration.** Claude Desktop needs the exact command to start your server, including the full path to `node` and to your script. A wrong path means the client cannot start your server at all, and the error message can be vague.

## A complete stdio session, trace by trace

Reading about stdio is one thing. Seeing every byte of a real session makes it concrete. Below is a full transcript of a client talking to the starter server from `05-starter-server.md`. Lines prefixed with `CLIENT ->` are sent to the server's stdin. Lines prefixed with `SERVER ->` are written to the server's stdout.

```
CLIENT -> {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-12","capabilities":{},"clientInfo":{"name":"test-client","version":"1.0.0"}}}
SERVER -> {"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-12","capabilities":{"tools":{}},"serverInfo":{"name":"mcp-starter","version":"1.0.0"}}}
CLIENT -> {"jsonrpc":"2.0","method":"notifications/initialized"}
SERVER -> (no reply — notifications have no id)
CLIENT -> {"jsonrpc":"2.0","id":2,"method":"tools/list"}
SERVER -> {"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"echo","description":"Repeats the given text back to the caller. Useful for testing that an MCP connection is working.","inputSchema":{"type":"object","properties":{"text":{"type":"string","description":"The text to echo back."}},"required":["text"]}},{"name":"add","description":"Adds two numbers together and returns the sum.","inputSchema":{"type":"object","properties":{"a":{"type":"number","description":"The first number to add."},"b":{"type":"number","description":"The second number to add."}},"required":["a","b"]}}]}}
CLIENT -> {"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"echo","arguments":{"text":"testing, one two three"}}}
SERVER -> {"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"testing, one two three"}]}}
CLIENT -> {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"add","arguments":{"a":100,"b":25}}}
SERVER -> {"jsonrpc":"2.0","id":4,"result":{"content":[{"type":"text","text":"125"}]}}
CLIENT -> (closes stdin)
SERVER -> (exits)
```

Notice a few details:

- Every message is one line. There are no pretty-print line breaks inside a message.
- The `id` matches between request and response. The client uses it to know which answer belongs to which question.
- The `notifications/initialized` message gets no response. That is normal — notifications are announcements, not questions.
- The server lists both tools in one `tools/list` reply. The client stores this menu for the whole conversation.
- When the client closes stdin, the server exits. It does not stay running in the background.

You can reproduce this transcript yourself with the manual testing steps in `04-local-testing.md`.

## Why message framing matters

In stdio MCP, the newline character is the frame boundary. The client reads until it sees a `\n`, then tries to parse what came before as JSON. If your server sends a response without a trailing newline, the client keeps waiting. If your server sends two responses without a newline between them, the client tries to parse them as one message and fails.

The starter server handles this with `process.stdout.write(JSON.stringify(message) + '\n')`. Exactly one newline, exactly one message per line. When you write your own servers, keep this rule: **one JSON line per MCP message, always terminated with a newline.**

## Why stdout stays clean

The starter server never uses `console.log`. That is deliberate. `console.log` writes to stdout, and stdout is the MCP channel. If you debug-print `"Server starting"` to stdout, the client tries to parse `Server starting` as JSON, fails, and may disconnect.

This is one of the most common stdio bugs, and it is easy to avoid: use `process.stderr` for debug messages, or remove them before you connect a client. stderr is a separate channel that the MCP client does not read, so your debug output goes to your terminal while your MCP messages go to the client.

## When to stick with stdio even after you are comfortable

Some beginners assume HTTP is the "professional" choice and stdio is just for toys. That is not true. stdio is the right choice for:

- Personal automation tools on your own computer.
- Servers that read local files you do not want on a network.
- Anything you want to set up in ten minutes and forget about.

HTTP becomes worth the extra complexity when you need to share a server with other people or run it on a machine that is not yours. Until then, stdio is not a compromise. It is a deliberate, sensible choice.

## Local links in this guide

- [`01-welcome.md`](./01-welcome.md) — what MCP is and who this guide is for
- [`03-tool-schemas.md`](./03-tool-schemas.md) — describing your tools so AI clients understand them
- [`04-local-testing.md`](./04-local-testing.md) — running and debugging your server locally
- [`05-starter-server.md`](./05-starter-server.md) — a complete working stdio MCP server

## Next step

Continue to `03-tool-schemas.md` to learn how to describe what your server can do, so an AI client knows when to use it and what information to send.

---

*Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.*
