import test from 'node:test';
import assert from 'node:assert/strict';

process.env.VERCEL = '1';
process.env.JWT_SECRET = 'test-secret';

const { default: app } = await import('../src/server.js');

async function withServer(run) {
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('unknown API route returns 404 JSON', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).success, false);
  });
});

test('protected endpoint rejects missing authentication', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/auth/profile`);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).success, false);
  });
});
