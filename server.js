// Minimal static file server for localhost hosting (no dependencies)
const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const root = path.resolve(__dirname);

const types = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function send(res, status, data, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain' });
  res.end(data);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(root, urlPath === '/' ? 'index.html' : urlPath.replace(/^\//, ''));

  // Prevent path traversal
  if (!filePath.startsWith(root)) return send(res, 403, 'Forbidden');

  fs.stat(filePath, (err, stat) => {
    if (err) {
      // Fallback to index.html for unknown routes (SPA behavior)
      const fallback = path.join(root, 'index.html');
      return fs.readFile(fallback, (e2, data) => {
        if (e2) return send(res, 404, 'Not Found');
        send(res, 200, data, types['.html']);
      });
    }
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    fs.readFile(filePath, (e3, data) => {
      if (e3) return send(res, 404, 'Not Found');
      const ext = path.extname(filePath).toLowerCase();
      send(res, 200, data, types[ext] || 'application/octet-stream');
    });
  });
});

server.listen(port, () => {
  console.log(`MLOps Onboarding UI running at http://localhost:${port}`);
});

