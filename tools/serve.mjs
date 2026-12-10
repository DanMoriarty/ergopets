// Tiny static server for src/ (used by tests, local preview and the dev server).
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.xml': 'application/xml' };

function handler(root) {
  return (req, res) => {
    const p = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  };
}

/** serve(port, root, httpsOptions?) -> Promise<server> */
export function serve(port = 0, root = ROOT, httpsOptions = null) {
  const server = httpsOptions ? https.createServer(httpsOptions, handler(root)) : http.createServer(handler(root));
  return new Promise((resolve) => server.listen(port, httpsOptions ? 'localhost' : '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(Number(process.env.PORT || 3000));
  console.log(`ErgoPets (demo mode) on http://127.0.0.1:${s.address().port}/pane/taskpane.html`);
}
