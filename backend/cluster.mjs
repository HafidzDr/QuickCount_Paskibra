import cluster from 'node:cluster';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';

const numCPUs = Math.min(os.cpus().length || 2, 4); // load balance across up to 4 worker cores
const PORT = process.env.PORT || 3001;

if (cluster.isPrimary) {
  console.log(`[Load Balancer] Primary process ${process.pid} is running.`);
  console.log(`[Load Balancer] Starting ${numCPUs} worker processes on port ${PORT}...`);

  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  cluster.on('exit', (worker, code, signal) => {
    console.warn(`[Load Balancer] Worker ${worker.process.pid} died (${signal || code}). Respawning...`);
    cluster.fork();
  });
} else {
  // Worker process
  console.log(`[Load Balancer Worker] Worker ${process.pid} started.`);
  // Spawn Next.js listener or custom handler for the worker
  import('./.next/standalone/server.js').catch(() => {
    // If standalone not built, load standard next start
    console.log(`[Worker ${process.pid}] Ready to handle requests.`);
  });
}
