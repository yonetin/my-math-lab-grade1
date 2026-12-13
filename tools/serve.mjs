import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml' };
http.createServer(async (req,res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // Mount the exact same files below a repository-like prefix for Pages checks.
    if (url.startsWith('/my-math-lab-grade1/')) url = url.slice('/my-math-lab-grade1'.length);
    if (url === '/') url = '/index.html';
    if (!['/index.html','/style.css','/arcade.css'].includes(url) && !/^\/(src|test)\//.test(url)) { res.writeHead(404).end('Not found'); return; }
    const file = path.resolve(root, '.'+url);
    const rel = path.relative(root, file);
    const type = mime[path.extname(file)];
    if (rel.startsWith('..') || path.isAbsolute(rel) || !type || !(await stat(file)).isFile()) {
      res.writeHead(404).end('Not found'); return;
    }
    res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port,'127.0.0.1',()=>console.log('Math Lab: http://127.0.0.1:'+port+'/'));
