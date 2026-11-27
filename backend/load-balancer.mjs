import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';

const PUBLIC_PORT = Number(process.env.PORT || 3001);
const WORKER_COUNT = Math.min(Math.max(os.cpus().length, 2), 4);
const BASE_WORKER_PORT = 3011;

const workers = Array.from({ length: WORKER_COUNT }, (_, i) => ({
  id: i + 1,
  port: BASE_WORKER_PORT + i,
  activeConnections: 0,
  healthy: false,
  proc: null,
}));

function spawnWorker(w) {
  const isWin = process.platform === 'win32';
  const cmd = isWin ? 'npx.cmd' : 'npx';
  const proc = spawn(cmd, ['next', 'start', '-p', String(w.port)], {
    stdio: 'pipe',
    env: { ...process.env, PORT: String(w.port) },
  });

  proc.stdout.on('data', (d) => {
    const msg = d.toString().trim();
    if (msg.includes('Ready') || msg.includes('started')) {
      w.healthy = true;
      console.log(`[LB] Worker #${w.id} ready on :${w.port}`);
    }
  });

  proc.on('exit', (code) => {
    w.healthy = false;
    console.warn(`[LB] Worker #${w.id} exited (${code}). Restarting...`);
    setTimeout(() => spawnWorker(w), 1000);
  });

  w.proc = proc;
}

// Least-Connections + Round-Robin selector
let rrIndex = 0;
function pickWorker() {
  const healthy = workers.filter((w) => w.healthy);
  const pool = healthy.length > 0 ? healthy : workers;

  pool.sort((a, b) => a.activeConnections - b.activeConnections);
  const minConn = pool[0].activeConnections;
  const tied = pool.filter((w) => w.activeConnections === minConn);

  const chosen = tied[rrIndex % tied.length];
  rrIndex = (rrIndex + 1) % 100000;
  return chosen;
}

// Health check polling
setInterval(() => {
  for (const w of workers) {
    const req = http.get(`http://127.0.0.1:${w.port}/api/health`, { timeout: 1500 }, (res) => {
      w.healthy = res.statusCode === 200;
      res.resume();
    });
    req.on('error', () => {
      w.healthy = false;
    });
  }
}, 5000);

const server = http.createServer((clientReq, clientRes) => {
  const worker = pickWorker();
  worker.activeConnections += 1;

  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: worker.port,
      path: clientReq.url,
      method: clientReq.method,
      headers: {
        ...clientReq.headers,
        'x-forwarded-for': clientReq.socket.remoteAddress || '127.0.0.1',
        'x-lb-worker': String(worker.id),
      },
    },
    (proxyRes) => {
      clientRes.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(clientRes);
      proxyRes.on('end', () => {
        worker.activeConnections = Math.max(0, worker.activeConnections - 1);
      });
    }
  );

  proxyReq.on('error', () => {
    worker.activeConnections = Math.max(0, worker.activeConnections - 1);
    worker.healthy = false;
    if (!clientRes.headersSent) {
      clientRes.writeHead(503, { 'Content-Type': 'application/json' });
      clientRes.end(JSON.stringify({ ok: false, error: 'Service temporarily unavailable' }));
    }
  });

  clientReq.pipe(proxyReq);
});

for (const w of workers) {
  spawnWorker(w);
}

server.listen(PUBLIC_PORT, () => {
  console.log(`[LB] QuickCount Load Balancer listening on :${PUBLIC_PORT} -> ${WORKER_COUNT} workers`);
});
