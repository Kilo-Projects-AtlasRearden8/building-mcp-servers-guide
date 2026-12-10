# Welcome to the Beginner's Guide to Building MCP Servers

## Who this guide is for

This guide is written by Asdale Dynamics, LLC for anyone who has ever copied a block of JSON into Claude Desktop, hoped it would work, and felt stuck when it did not. You do not need to be a software engineer. You do not need to know what JSON-RPC means. You do not need to have deployed anything to the cloud. If you can open a text editor, save a file, and run a command in a terminal, you have everything you need to start here.

The voice behind this guide is Dylan Asdale, a registered nurse turned AI author and founder of Asdale Dynamics, LLC. Through The Massive AI Manual and the hub site dylanasdale.github.io, he explains AI "like a friend would": plain English, step by step, never condescending. That is the spirit of this manual. Every concept is introduced with a concrete example, every step is shown in full, and nothing is assumed.

If you are a nurse tracking shift notes, an author organizing a book catalog, a small-business owner watching resale inventory, or just someone curious about how AI tools fit together, this manual is written for you. Asdale Dynamics, LLC focuses on beginner-friendly AI education, practical tools, and local-first software that regular people can actually run on their own computers.

## What MCP is, in plain English

MCP stands for Model Context Protocol. The word "protocol" sounds intimidating, but all it means is "a agreed-upon way for two things to talk to each other." Think of MCP as a universal plug for AI assistants.

Just as a USB port lets you connect a keyboard, a mouse, or a flash drive to your computer without rebuilding the computer for each device, MCP lets you connect an AI assistant to your own tools, files, and data without rewriting the assistant for each one. The plug is standard. The devices you plug into it are up to you.

Before MCP existed, if you wanted an AI assistant to read a local PDF, query your spreadsheet, check your calendar, or post a listing to your eBay store, you generally needed custom glue code written for that one specific task. If you wanted the assistant to do two different things, you needed two different custom integrations. It was possible, but it required programming skill and ongoing maintenance.

With MCP, you build one small program called an MCP server. That server tells the AI assistant, in a standard format, what it can do. The assistant — which MCP calls a client — then decides when to use your server and how. You write the server once, and any MCP-compatible client can talk to it.

Here is a concrete, everyday example. Dylan keeps a folder of book drafts for his self-publishing work through Kindle Direct Publishing (KDP). Without MCP, his workflow looks like this: open a Word document, find the chapter he wants feedback on, copy the text, switch to a chat window, paste it in, and ask the AI for editing suggestions. It works, but it is manual, and it breaks his concentration every time he switches windows.

With a small MCP server, Claude can look directly at the files in that drafts folder. Dylan can ask, "Summarize chapter three," or "Check whether the word 'patient' appears anywhere in the manuscript," and the AI assistant asks the MCP server to read the files and report back. The AI never sees the files unless Dylan's server sends them. The connection is standard, and Dylan wrote the server himself.

## The two pieces: client and server

MCP has exactly two sides, and most beginner confusion comes from mixing them up. Learn the difference now and the rest of this guide will make much more sense.

**The MCP client** is the AI application you already use. Claude Desktop is the most common example today. Other clients include AI-powered code editors and custom chat applications. The client is in charge. It initiates the connection, starts your server program, sends it requests, and shows you the results.

**The MCP server** is the small program you build. It runs on your own computer, or on a machine you control. It exposes capabilities — things like reading a file, running a calculation, searching a website, or checking the weather — and the client asks it to perform those capabilities on demand.

You can picture this relationship like a neighborhood restaurant. The customer is the client. The customer looks at a menu and places an order. The kitchen is your server. The menu lists everything the kitchen can make — that is your list of tools. The order is a request the client sends. The plated meal that comes back is the result.

Crucially, the customer does not walk into the kitchen and start cooking. The customer places an order through the waiter. Similarly, the AI client does not reach inside your server's code and change variables. It sends a request, and your server decides what to do with it. That boundary is what keeps your computer safe: your server is the gatekeeper, and it only does what you program it to do.

## A full MCP conversation, step by step

It helps to see exactly what happens when a client and a server talk. Here is the lifecycle of one MCP session, using plain language:

1. **The client starts your server.** When you configure Claude Desktop to use your server, it launches your program as a separate process on your computer. For stdio servers (which this guide focuses on), the client talks to your server through standard input and standard output — the same streams you see when you run a command in a terminal.

2. **The initialize handshake.** The client sends an `initialize` message. It says, "I speak MCP version 2025-06-12, and here is what I can do." Your server replies with its own name, version, and the capabilities it supports — for example, "I offer tools."

3. **The client says it is ready.** The client sends an `initialized` notification. This is a simple way of saying, "Handshake complete, I am ready for requests."

4. **The client asks what tools you offer.** The client sends a `tools/list` request. Your server replies with a menu: the names of your tools, what each one does, and what information each one needs. This menu is called the tool schema, and we cover it in detail in `03-tool-schemas.md`.

5. **The client calls a tool.** When the assistant decides your server can help with the user's question, it sends a `tools/call` request. It names the tool and provides the information the tool needs. Your server runs the tool and sends back a result.

6. **The conversation continues.** The client can call tools as many times as needed, in any order, until the user's question is answered.

7. **The session ends.** When the client closes, it stops your server process. Your server should clean up anything it was using — close files, stop timers, release connections — and exit.

This entire exchange happens in milliseconds, and most of it is invisible to the person using the AI assistant. They just see a helpful answer. But as the person building the server, you control steps 2 through 5, and that is where the power lives.

## stdio versus HTTP: which connection should you use?

MCP supports two ways for a client and server to communicate: stdio and HTTP. This choice matters, and we dedicate `02-stdio-vs-http.md` to explaining both in depth. Here is the short version to keep in mind as you start.

**stdio** means standard input and standard output. Your server is a command-line program. The MCP client starts it, sends messages on stdin, and reads replies on stdout. It is the simplest way to build a server. Everything runs on your own machine. There is no network, no firewall, no port to open. It is the ideal place to build your first server, and it is what the starter server in `05-starter-server.md` uses.

**HTTP** means your server runs as a web service that listens on a network port. The client connects to it over the network, even across the internet. HTTP servers are useful when you want to share a server with other people, run it on a separate machine, or call it from a web application. They are also more complex: you need to think about hosting, URLs, and security.

If you are building a tool for your own use on your own computer, start with stdio. You can always rewrite the same server for HTTP later once you understand the fundamentals.

## Real scenarios: who builds MCP servers and why

This guide was written with specific people in mind, because Asdale Dynamics, LLC builds tools for specific people, not abstract audiences.

**A registered nurse** might build an MCP server that reads shift notes from a local file, flags abnormal patterns, and drafts handoff summaries. The server never touches patient data stored elsewhere, and nothing leaves the nurse's work computer unless they choose to send it.

**An author** publishing through KDP might build a server that tracks a manuscript's word count by chapter, checks for overused words, and keeps a list of characters and their descriptions consistent across a 300-page novel.

**A reseller** who sells on eBay and Amazon might build a server that reads local inventory spreadsheets, formats listing descriptions, and flags items that have not sold in sixty days.

**A beginner who just wants to learn** can start with the echo and add tools in this guide and build from there.

In every case, the pattern is the same: identify something you already do manually on your computer, wrap it in an MCP server, and let an AI assistant use it through a standard connection.

## What MCP is not

It is just as important to understand what MCP is *not*, because misunderstandings here cause real confusion.

**MCP is not an AI model.** MCP does not think, generate text, or make decisions. It is a delivery mechanism. The AI model lives inside the client (Claude, for example). MCP is the pipe that connects the model to your data and tools.

**MCP is not a replacement for APIs.** If a service already offers a good web API, you often do not need MCP at all — you can call the API directly. MCP shines when you want to connect an AI assistant to things that do not have APIs: local files, private spreadsheets, desktop applications, or custom scripts you wrote yourself.

**MCP is not inherently dangerous, but it is powerful.** Your server can read files, run commands, or send data over the network — but only if you write code that does those things. The server cannot do anything you do not explicitly program it to do. This is why local testing, covered in `04-local-testing.md`, matters: run your server yourself, see exactly what it does, and only then connect it to an AI client.

**MCP is not only for expert programmers.** The servers in this guide are written in plain JavaScript that runs with Node.js. No build step, no frameworks to install, no cloud account. If you can save a file and run a command, you can build an MCP server.

## Privacy and local-first design

Asdale Dynamics, LLC believes software should respect the person using it. That means local-first: your MCP server runs on your computer, your data stays on your computer, and nothing is transmitted anywhere unless you explicitly program it to be.

When you connect Claude Desktop to a local stdio server, the conversation between Claude and your server happens entirely on your machine. Claude's own processing still happens on Anthropic's servers — that is how the AI model works — but your files, your spreadsheets, and your custom tools never have to leave your computer to be useful.

This matters for people working with sensitive information. A nurse does not need to upload patient notes to a public AI to get help organizing them. An author does not need to email an unpublished manuscript to a cloud service to check its pacing. A small-business owner does not need to expose sales data to the internet to have an AI summarize it.

## Common beginner misconceptions

Here are a few ideas that trip up almost everyone the first time they build an MCP server, and the truth behind each one.

**"I need to install the official MCP SDK."** No. The official Model Context Protocol SDK is helpful for large projects, but it is not required. The starter server in this guide uses only built-in Node.js features. You can understand every line of it, which is better for learning.

**"My server needs to run all the time."** For stdio servers, no. The client starts your server when it needs it and stops it when it is done. Your server can be a simple script that runs, answers a few questions, and exits.

**"The AI will access all my files automatically."** No. The AI client can only ask your server to do what your server offers. If your server only offers a tool that reads one specific folder, the AI cannot reach outside that folder. You control the boundary.

**"I need to understand JSON-RPC deeply."** You need to know that messages look like JSON and have a method name and sometimes data. That is it. The details are handled by the small amount of code in the starter server, and we explain them as we go.

**"If it does not work, I am not technical enough."** MCP configuration is famously finicky. A missing comma, a wrong path, or an outdated client version can break everything. When something fails, it is almost never a reflection of your ability. It is a configuration mismatch, and `04-local-testing.md` shows you how to find and fix it.

## How this guide is organized

The documents in this manual build on one another:

- **01-welcome.md** (this document) — what MCP is, who it is for, and what you will build.
- **02-stdio-vs-http.md** — how MCP servers connect to clients, and why stdio is the best starting point.
- **03-tool-schemas.md** — how to describe your tools so AI clients understand them, with real examples.
- **04-local-testing.md** — how to run, debug, and fix your server on your own machine before connecting a client.
- **05-starter-server.md** — a complete, working MCP server you can run today, with line-by-line explanations.

Read them in order if you are new to MCP. If you already know the basics, jump to `05-starter-server.md` and use the other documents as reference.

The same content is available as a static HTML site in the `site/` folder, formatted for reading in a web browser with working links between pages. Open `site/index.html` to start.

## What you need before you start

You need very little, and everything on this list is free:

- A computer running Windows, macOS, or Linux.
- Node.js installed, version 18 or newer. Open a terminal and run `node --version` to check. If you do not have Node.js, download it from nodejs.org — the installer is free and takes a few minutes.
- A text editor. Notepad, TextEdit, VS Code, or any editor you already use will work fine.
- An MCP client to connect to your server when you are ready. Claude Desktop is the most popular free option. Until then, you can test everything directly from your terminal, as shown in `04-local-testing.md`.

That is the complete list. No cloud account, no credit card, no prior programming experience, and no paid tools required.

## Your first MCP server: what to expect

If you have never built a server before, the word itself can sound like something that belongs in a data center. In this guide, a server is just a program that waits for requests and answers them. Your first MCP server will run on your laptop, answer a handful of questions, and stop when you close it. That is all.

Here is what your first day with this guide looks like in practice:

1. You read `02-stdio-vs-http.md` and choose stdio as your transport.
2. You read `03-tool-schemas.md` and write down what your tool should do and what information it needs.
3. You copy the starter server from `05-starter-server.md` into a folder on your computer.
4. You run `npm test` in that folder and watch the tests pass.
5. You run the server manually and send it an `echo` message from your terminal.
6. You connect Claude Desktop and ask it to use your server.

That sequence takes less than an hour, and at the end you have built something real. Not a tutorial example that disappears when you close the browser tab, but an actual program on your computer that an AI assistant can talk to.

After that, the possibilities open up. You might replace `echo` with a tool that reads your book drafts folder, or replace `add` with a tool that checks your inventory spreadsheet. Each new tool follows the same pattern: name, description, schema, handler. You already know the pattern. You are just filling in the details.

## Troubleshooting your first steps

Even with a careful guide, things sometimes go wrong. Here are the most common first-time issues and what to do about them.

**"I ran `node --version` and it said command not found."** Node.js is not installed. Download the installer from nodejs.org, run it, open a new terminal, and try `node --version` again.

**"I copied the starter server but `npm test` says it cannot find `index.js`."** You are probably in the wrong folder. Run `cd mcp-starter` first, then `npm test`. Your terminal must be inside the folder that contains `index.js`.

**"The server starts but Claude Desktop cannot connect."** Check that the path in your Claude config is an absolute path, not a relative one. Also make sure you are not running the server in a terminal at the same time — only one process can own stdin in this setup.

**"I do not consider myself technical."** You do not need to be. Every command in this guide is shown in full, and every error message is explained in `04-local-testing.md`. If you get stuck, reread the previous section. Most problems are small mismatches, not a lack of skill.

## Why Asdale Dynamics, LLC wrote this

Asdale Dynamics, LLC is a small business founded by Dylan Asdale in Indiana in October 2026. Its focus is beginner-friendly AI education: books, guides, and practical tools that regular people can use without a computer science degree. This MCP server guide is part of that mission. The company publishes books like The Massive AI Manual and runs the hub site dylanasdale.github.io, where AI is explained "like a friend would": plain English, step by step, never condescending.

Everything in this guide is local-first. Your server runs on your computer. Your data stays on your computer. You can build, test, and use an MCP server without creating an account anywhere or giving your information to a cloud service. That is the standard Asdale Dynamics, LLC holds for its own tools, and it is the standard this guide teaches.

## Next step

Continue to `02-stdio-vs-http.md` to learn how MCP servers talk to AI clients, and why stdio is the best place to start when you are building your first server.

---

*Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.*
