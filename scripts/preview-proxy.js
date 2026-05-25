// Local proxy → Firebase preview channel. Lets the Claude preview sidebar
// (which needs a localhost server) attach to a remote *.web.app URL so we
// can read console output via the preview_* MCP tools.
//
// Usage: TARGET=cardestroyer-a61d1--preview-titlefix-v3-XXXX.web.app PORT=5174 node scripts/preview-proxy.js
//
// NB: harness debug only — not bundled, not run in CI/prod.

import http from 'http';
import { request as httpsRequest } from 'https';

const TARGET = process.env.TARGET || 'cardestroyer-a61d1--preview-v1-9-0-full-e52yh3xk.web.app';
const PORT = Number(process.env.PORT || 5174);

const server = http.createServer((req, res) => {
  const proxyReq = httpsRequest(
    {
      host: TARGET,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: TARGET },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  req.pipe(proxyReq);
  proxyReq.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end(`Proxy error: ${err.message}`);
  });
});

server.listen(PORT, () => {
  console.log(`[preview-proxy] http://localhost:${PORT}/  →  https://${TARGET}/`);
});
