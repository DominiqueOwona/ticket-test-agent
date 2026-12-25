/**
 * Startet alle Varianten der App gleichzeitig: eine ohne Fehler (Port 4200) und eine pro eingebautem Fehler.
 * Erst wenn alle antworten, meldet sich Port 4199 bereit.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { KATALOG } from '../fehler/katalog.ts';

const app = fileURLToPath(new URL('../app/server.ts', import.meta.url));
const prozesse = ['', ...KATALOG.map((f) => f.id)].map((fehler, i) => {
  const p = spawn(process.execPath, [app], {
    env: { ...process.env, PORT: String(4200 + i), FEHLER: fehler },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const bereit = new Promise<void>((ja, nein) => {
    p.stdout.once('data', () => ja());
    p.once('exit', () => nein(new Error(`Variante ${fehler || 'ohne'} ist nicht gestartet`)));
  });
  return { p, bereit };
});
const beenden = (): void => prozesse.forEach(({ p }) => p.kill());
process.on('exit', beenden);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit());

await Promise.all(prozesse.map(({ bereit }) => bereit));
createServer((_req, res) => res.end('bereit')).listen(4199, '127.0.0.1');
