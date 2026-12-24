// Builderbee start hook for the Greenroom Next.js app (greenroom2-web).
// The default launcher appends Vite flags (`-c`) that `next dev` rejects, so
// this hook starts Next.js on a free port and waits until it serves `/`.
import { spawn } from 'node:child_process';
import net from 'node:net';

const RESERVED_PORTS = new Set<number>([5173]);
const READY_TIMEOUT_MS = 170_000;

async function freePort(): Promise<number> {
  for (;;) {
    const port = await new Promise<number>((resolve, reject) => {
      const probe = net.createServer();
      probe.once('error', reject);
      probe.listen(0, '0.0.0.0', () => {
        const { port } = probe.address() as net.AddressInfo;
        probe.close(() => resolve(port));
      });
    });
    if (!RESERVED_PORTS.has(port)) return port;
  }
}

export async function startDev(): Promise<{ port: number; stop: () => void }> {
  const port = await freePort();
  const child = spawn('npx', ['next', 'dev', '--port', String(port), '--hostname', '0.0.0.0'], {
    stdio: 'inherit',
    env: { ...process.env, PORT: String(port) },
  });
  const deadline = Date.now() + READY_TIMEOUT_MS;

  const childExited = new Promise<never>((_, reject) => {
    child.once('exit', (code, signal) => {
      reject(new Error(`next dev exited before becoming ready (code: ${code}, signal: ${signal})`));
    });
  });

  const serverReady = (async () => {
    while (Date.now() < deadline) {
      try {
        // The first request compiles the page, so allow a long response time.
        const response = await fetch(`http://127.0.0.1:${port}/`, {
          signal: AbortSignal.timeout(60_000),
        });
        if (response.status < 400) return;
      } catch {
        // The server is still starting.
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`next dev did not become ready on port ${port}`);
  })();

  try {
    await Promise.race([serverReady, childExited]);
    return { port, stop: () => child.kill('SIGTERM') };
  } catch (error) {
    child.kill('SIGTERM');
    throw error;
  }
}
