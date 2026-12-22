// Serves the repo on :8080 and a private matchmaking server on :9000, so games can be tested without the internet.
const http = require('http'), fs = require('fs'), path = require('path'), { PeerServer } = require('peer');
const root = path.resolve(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary' };
http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (f !== root && !f.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => { res.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(e ? 'Not found' : d); });
}).listen(8080, '127.0.0.1', () => console.log('Games on http://127.0.0.1:8080/'));
PeerServer({ port: 9000, path: '/myapp', host: '127.0.0.1' });
