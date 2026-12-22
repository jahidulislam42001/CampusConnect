/** Starts the app on a free port with an empty database. Uses TEST_MONGODB_URI, or downloads a throwaway MongoDB. */
import mongoose from 'mongoose';

let memory;
export async function startServer({ samples = true } = {}) {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    memory = await MongoMemoryServer.create();
    uri = memory.getUri();
  }
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = 'cc-test-' + process.pid + '-' + Date.now();
  process.env.SEED_SAMPLES = String(samples);
  const { createApp } = await import('../server/app.js');
  const { connect, disconnect } = await import('../server/db.js');
  await connect();
  const server = await new Promise((resolve) => { const s = createApp().listen(0, () => resolve(s)); });
  const url = 'http://localhost:' + server.address().port;
  return {
    url,
    async stop() {
      server.closeAllConnections(); await new Promise((r) => server.close(r));
      await mongoose.connection.dropDatabase(); await disconnect();
      if (memory) await memory.stop();
    }
  };
}

/** A browser-like client that keeps its cookies. */
export function client(url) {
  const jar = new Map();
  async function call(method, path, body, headers = {}) {
    const res = await fetch(url + '/api' + path, {
      method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), cookie: [...jar].map(([k, v]) => k + '=' + v).join('; '), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';'); const i = pair.indexOf('=');
      if (/expires=Thu, 01 Jan 1970/i.test(c)) jar.delete(pair.slice(0, i)); else jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
    const type = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, body: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  }
  return {
    jar, call,
    get: (p, h) => call('GET', p, undefined, h), post: (p, b = {}, h) => call('POST', p, b, h),
    patch: (p, b) => call('PATCH', p, b), put: (p) => call('PUT', p), del: (p) => call('DELETE', p)
  };
}

/** A tiny mail server that keeps what it receives, so tests can open the links. */
export async function startMailServer() {
  const { createServer } = await import('node:net');
  const inbox = []; let refuse = false;
  const server = createServer((socket) => {
    let to = '', data = null, buffer = '';
    socket.write('220 test\r\n');
    socket.on('error', () => {});
    socket.on('data', (chunk) => {
      buffer += chunk;
      for (let i; (i = buffer.indexOf('\r\n')) >= 0;) {
        const line = buffer.slice(0, i); buffer = buffer.slice(i + 2);
        if (data !== null) {
          if (line === '.') { inbox.push({ to, text: data.replace(/=\r\n/g, '').replace(/=3D/g, '=') }); data = null; socket.write('250 ok\r\n'); } else data += line + '\r\n';
        } else if (/^EHLO/i.test(line)) socket.write('250-test\r\n250 AUTH PLAIN\r\n');
        else if (/^AUTH/i.test(line)) socket.write('235 ok\r\n');
        else if (/^RCPT TO:<(.*?)>/i.test(line)) { to = line.match(/<(.*?)>/)[1]; socket.write(refuse ? '550 no\r\n' : '250 ok\r\n'); }
        else if (/^DATA/i.test(line)) { data = ''; socket.write('354 go\r\n'); }
        else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise((r) => server.listen(0, r));
  return {
    port: server.address().port, inbox, refuse(on) { refuse = on; },
    /** The token in the newest email to this address. */
    token(to, page) { const m = inbox.findLast((x) => x.to === to); return m && (m.text.match(new RegExp(page + '#([\\w-]{43})')) || [])[1]; },
    stop: () => new Promise((r) => server.close(r))
  };
}
