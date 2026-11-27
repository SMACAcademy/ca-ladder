// Serves a static export (out/) for the static end-to-end run: `node scripts/static-server.mjs [dir] [port] [prefix]`.
// With a prefix (`/ca-ladder`) the export is served under it, as GitHub Pages serves a project site.
// A folder URL ending in "/" gets its index.html, as the host does. Every file is streamed and its handle
// closed when the response ends or the browser goes away; nothing is watched or cached, so a run of
// thousands of tests never runs out of file handles.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

/** Content types by extension; anything else is sent as bytes. */
export const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
};

/** The file under `base` that `urlPath` names (a folder's index.html), or null when it is outside `base`. */
function fileFor(base, urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (path.includes('\0')) return null;
  const file = resolve(base, `.${path.endsWith('/') ? `${path}index.html` : path}`);
  return file === base || file.startsWith(base + sep) ? file : null;
}

/** The size of the regular file at `file`, or null when there is none. */
async function sizeOf(file) {
  try {
    const info = await stat(file);
    return info.isFile() ? info.size : null;
  } catch {
    return null;
  }
}

/** Streams `file` as the response; the read stream is closed however the response ends. */
function send(req, res, status, file, size) {
  res.writeHead(status, {
    'content-type': CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': size,
    'cache-control': 'no-cache',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  pipeline(createReadStream(file), res, () => {});
}

/** An HTTP server for the static export in `dir`, under `prefix` ('' or '/name'); it answers GET and HEAD only. */
export function createStaticServer(dir, prefix = '') {
  const base = resolve(dir);
  const notFound = join(base, '404.html');
  return createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { allow: 'GET, HEAD' }).end();
        return;
      }
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      // Outside the prefix there is nothing, as on a project site.
      if (prefix !== '' && pathname === prefix) {
        res.writeHead(301, { location: `${prefix}/` }).end();
        return;
      }
      const inside = prefix === '' || pathname.startsWith(`${prefix}/`);
      const file = inside ? fileFor(base, pathname.slice(prefix.length) || '/') : null;
      const size = file ? await sizeOf(file) : null;
      if (file && size !== null) {
        send(req, res, 200, file, size);
        return;
      }
      // A folder asked for without its slash goes to the slashed URL, as the host does.
      if (file && !pathname.endsWith('/') && (await sizeOf(join(file, 'index.html'))) !== null) {
        res.writeHead(301, { location: `${pathname}/` }).end();
        return;
      }
      const notFoundSize = await sizeOf(notFound);
      if (notFoundSize !== null) send(req, res, 404, notFound, notFoundSize);
      else res.writeHead(404, { 'content-type': CONTENT_TYPES['.txt'] }).end('Not found');
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}

const isCli = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isCli) {
  const dir = process.argv[2] ?? join(ROOT, 'out');
  const port = Number(process.argv[3] ?? 4173);
  const prefix = process.argv[4] ?? '';
  createStaticServer(dir, prefix).listen(port, () => {
    console.log(`Serving ${resolve(dir)} at http://localhost:${port}${prefix}/`);
  });
}
