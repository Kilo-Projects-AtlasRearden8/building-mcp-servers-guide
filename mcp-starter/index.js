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
