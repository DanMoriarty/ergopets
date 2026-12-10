// HTTPS dev server for sideloading into Excel: https://localhost:3000
// First run installs a trusted localhost certificate (Windows asks you to confirm).
//   npm run dev-server            (normally started for you by `npm start`)
//   node tools/dev-server.mjs --http   (plain HTTP, for machines without certificates)
import { serve } from './serve.mjs';

const PORT = 3000;
const plain = process.argv.includes('--http');
let opts = null;
if (!plain) {
  const certs = (await import('office-addin-dev-certs')).default;
  opts = await certs.getHttpsServerOptions();
}
await serve(PORT, undefined, opts);
console.log(`ErgoPets dev server on ${plain ? 'http' : 'https'}://localhost:${PORT}/pane/taskpane.html`);
