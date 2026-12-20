import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/map.js', ['map.js', 'text/javascript']],
  ['/simulation.js', ['simulation.js', 'text/javascript']],
]);

const port = Number(process.env.AFTERPLOW_PORT ?? 4173);
createServer(async (request, response) => {
  const asset = assets.get(new URL(request.url, 'http://localhost').pathname);
  if (!asset) {
    response.writeHead(404).end('File not found');
    return;
  }
  try {
    const [file, type] = asset;
    const data = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(data);
  } catch {
    response.writeHead(500).end('Unable to read the app asset');
  }
}).listen(port, '127.0.0.1', () => console.log('AfterPlow preview: http://127.0.0.1:' + port));
