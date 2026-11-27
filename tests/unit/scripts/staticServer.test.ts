import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { request, type IncomingHttpHeaders, type Server } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createStaticServer } from '../../../scripts/static-server.mjs';

/** The size of big.bin, far more than one read of a file stream (64 KB), so it streams in many chunks. */
const BIG_SIZE = 8_000_000;

/** Text of a file kept beside the export, which no request may ever reach. */
const SECRET = 'outside the export';

/** A throwaway export holding the given files, in a folder that also holds secret.txt beside the export. */
function root(files: Record<string, string>): string {
  const parent = mkdtempSync(join(tmpdir(), 'static-'));
  writeFileSync(join(parent, 'secret.txt'), SECRET);
  const dir = join(parent, 'out');
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

interface Reply {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

/**
 * Sends one request with the path exactly as given (fetch would normalise dot segments first), on a
 * fresh connection that closes after the reply, so no request lands on a kept-alive socket the server
 * is closing, however loaded the machine is.
 */
function send(origin: string, path: string, method = 'GET'): Promise<Reply> {
  const { hostname, port } = new URL(origin);
  return new Promise((resolve, reject) => {
    const req = request({ hostname, port, path, method, agent: false, headers: { connection: 'close' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

/** Waits until `check` holds, for up to `ms` milliseconds. */
async function until(check: () => boolean, ms = 2_000): Promise<void> {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 10));
}

/** The `fs` module object that file streams open and close their descriptors through. */
const fs = createRequire(import.meta.url)('node:fs') as typeof import('node:fs');

interface Counts {
  opened: number;
  closed: number;
}

/**
 * Counts the file descriptors opened under `folder` through `fs` while `body` runs, and the closes of those same
 * descriptors (it sees the live counts). Files the test runner itself opens meanwhile are not counted.
 */
async function countDescriptors(folder: string, body: (counts: Counts) => Promise<void>): Promise<Counts> {
  const counts = { opened: 0, closed: 0 };
  const mine = new Set<number>();
  const { open, close } = fs;
  fs.open = ((...args: unknown[]) => {
    const callback = args[args.length - 1];
    if (String(args[0]).startsWith(folder) && typeof callback === 'function') {
      counts.opened += 1;
      args[args.length - 1] = (error: NodeJS.ErrnoException | null, fd: number) => {
        if (!error) mine.add(fd);
        callback(error, fd);
      };
    }
    return (open as (...a: unknown[]) => void)(...args);
  }) as typeof open;
  fs.close = ((fd: number, ...rest: unknown[]) => {
    if (mine.delete(fd)) counts.closed += 1;
    return (close as (...a: unknown[]) => void)(fd, ...rest);
  }) as typeof close;
  try {
    await body(counts);
  } finally {
    fs.open = open;
    fs.close = close;
  }
  return { ...counts };
}

/** How many file reads and open file handles the process holds now. */
function fileResources(): number {
  return process.getActiveResourcesInfo().filter((r) => r === 'FSReqCallback' || r === 'FileHandle').length;
}

// Each path tries to reach secret.txt, which sits beside the export folder: plain, encoded and mixed
// dot segments, encoded slashes and backslashes, a double-encoded form and a null byte. The last three are
// malformed escapes (not hex, cut short, half a UTF-8 character), which must be refused, not crash the server.
const TRAVERSALS = [
  '/../secret.txt',
  '/..%2fsecret.txt',
  '/..%2Fsecret.txt',
  '/%2e%2e/secret.txt',
  '/%2E%2E/secret.txt',
  '/%2e%2e%2fsecret.txt',
  '/.%2e/secret.txt',
  '/%2e./secret.txt',
  '/..%5csecret.txt',
  '/..%5Csecret.txt',
  '/%2e%2e%5csecret.txt',
  '/numpad/..%5c..%5csecret.txt',
  '/numpad/%2e%2e/%2e%2e/secret.txt',
  '/numpad/..%2f.%2e%5csecret.txt',
  '/%252e%252e/secret.txt',
  '/..%00/secret.txt',
  '/%zz',
  '/%',
  '/%e0%a4',
];

describe('static server', () => {
  let server: Server;
  let base: string;
  let dir: string;

  beforeAll(async () => {
    dir = root({
      'index.html': '<p>home</p>',
      'numpad/index.html': '<p>numpad</p>',
      '404.html': '<p>not found</p>',
      '_next/static/app.js': 'console.log(1);',
      'manifest.webmanifest': '{}',
      // Large enough that a reply is still streaming when the browser goes away.
      'big.bin': 'x'.repeat(BIG_SIZE),
    });
    server = createStaticServer(dir);
    // Its own ephemeral port, so no other test file or stale server can be on it.
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  });

  it('serves index.html for / and for a folder with a trailing slash', async () => {
    const home = await send(base, '/');
    expect(home.status).toBe(200);
    expect(home.headers['content-type']).toMatch(/^text\/html/);
    expect(home.body).toBe('<p>home</p>');

    const numpad = await send(base, '/numpad/?from=app');
    expect(numpad.status).toBe(200);
    expect(numpad.body).toBe('<p>numpad</p>');
  });

  it('gives each file its content type', async () => {
    const script = await send(base, '/_next/static/app.js');
    expect(script.status).toBe(200);
    expect(script.headers['content-type']).toMatch(/^application\/javascript/);
    expect(script.body).toBe('console.log(1);');
    const manifest = await send(base, '/manifest.webmanifest');
    expect(manifest.headers['content-type']).toMatch(/^application\/manifest\+json/);
  });

  it('answers HEAD with the headers of GET and no body, and other methods with 405', async () => {
    const head = await send(base, '/numpad/', 'HEAD');
    expect(head.status).toBe(200);
    expect(head.headers['content-type']).toMatch(/^text\/html/);
    expect(head.headers['content-length']).toBe(String('<p>numpad</p>'.length));
    expect(head.body).toBe('');
    expect((await send(base, '/nope/', 'HEAD')).status).toBe(404);
    const post = await send(base, '/', 'POST');
    expect(post.status).toBe(405);
    expect(post.headers.allow).toBe('GET, HEAD');
  });

  it('sends a folder asked for without its slash to the slashed URL', async () => {
    const moved = await send(base, '/numpad');
    expect(moved.status).toBe(301);
    expect(moved.headers.location).toBe('/numpad/');
    // A file is served as it is, and a missing name is not redirected.
    expect((await send(base, '/_next/static/app.js')).status).toBe(200);
    expect((await send(base, '/nope')).status).toBe(404);
  });

  it('answers 404 for a missing file or folder', async () => {
    const missing = await send(base, '/nope/');
    expect(missing.status).toBe(404);
    expect(missing.body).toBe('<p>not found</p>');
  });

  it.each(TRAVERSALS)('never leaves the export: %s', async (path) => {
    const reply = await send(base, path);
    expect(reply.status).toBe(404);
    expect(reply.body).not.toContain(SECRET);
    // The server is still up after the request.
    expect((await send(base, '/')).status).toBe(200);
  });

  it('closes the file when the browser goes away mid-reply, and keeps serving', async () => {
    const { hostname, port } = new URL(base);
    let length = '';
    let received = 0;
    const { opened, closed } = await countDescriptors(dir, async (counts) => {
      await new Promise<void>((resolve, reject) => {
        const req = request({ hostname, port, path: '/big.bin', agent: false, headers: { connection: 'close' } }, (res) => {
          length = res.headers['content-length'] ?? '';
          res.once('data', (chunk: Buffer) => {
            received = chunk.length;
            req.destroy();
            resolve();
          });
        });
        req.on('error', (error: NodeJS.ErrnoException) => {
          if (error.code !== 'ECONNRESET') reject(error);
        });
        req.end();
      });
      await until(() => counts.opened > 0 && counts.closed >= counts.opened);
    });
    // The browser went away with only part of the file: the reply was cut off mid-stream.
    expect(length).toBe(String(BIG_SIZE));
    expect(received).toBeGreaterThan(0);
    expect(received).toBeLessThan(BIG_SIZE);
    expect(opened).toBe(1);
    expect(closed).toBe(1);
    expect((await send(base, '/')).status).toBe(200);
  });

  it('closes every file it opens over 2,000 requests', async () => {
    const before = fileResources();
    const { opened, closed } = await countDescriptors(dir, async () => {
      for (let i = 0; i < 2000; i += 1) await send(base, i % 2 === 0 ? '/numpad/' : '/_next/static/app.js');
      // Let any stream that is closing finish.
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(fileResources()).toBeLessThanOrEqual(before);
    expect(opened).toBe(2000);
    expect(closed).toBe(opened);
  }, 60_000);
});

describe('static server under a prefix, as GitHub Pages serves a project site', () => {
  let server: Server;
  let base = '';

  beforeAll(async () => {
    server = createStaticServer(root({ 'index.html': 'home', 'topic/A09/index.html': 'A09', '404.html': 'missing' }), '/site');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', resolve);
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('serves the export under the prefix only', async () => {
    expect(await send(base, '/site/')).toMatchObject({ status: 200, body: 'home' });
    expect(await send(base, '/site/topic/A09/')).toMatchObject({ status: 200, body: 'A09' });
    expect(await send(base, '/topic/A09/')).toMatchObject({ status: 404, body: 'missing' });
    expect(await send(base, '/sitex/')).toMatchObject({ status: 404 });
  });

  it('sends the bare prefix and a folder without its slash to the slashed URL', async () => {
    expect((await send(base, '/site')).headers.location).toBe('/site/');
    expect((await send(base, '/site/topic/A09')).headers.location).toBe('/site/topic/A09/');
  });
});
