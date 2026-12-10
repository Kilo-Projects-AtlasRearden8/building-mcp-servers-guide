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

test('unknown tool returns an error', async () => {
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
      params: { name: 'does_not_exist', arguments: {} },
    });
    const response = await readResponse(server);
    assert.ok(response.error);
    assert.strictEqual(response.error.code, -32603);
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
