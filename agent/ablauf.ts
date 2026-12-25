/**
 * Ablauf rund um den Agenten.
 *
 *   node agent/ablauf.ts lauf T-101           alles: vorbereiten, App starten, Claude Code starten, übernehmen
 *   node agent/ablauf.ts vorbereiten T-101    nur den abgeschotteten Arbeitsraum bauen
 *   node agent/ablauf.ts uebernehmen T-101    Ergebnis nachkontrollieren und ins Projekt übernehmen
 *
 *   --befund F04    Der Agent testet eine App mit diesem Fehler, ohne es zu wissen.
 *
 * Der Agent arbeitet ausserhalb des Projekts. In seinem Arbeitsraum liegen nur Ticket, Dokumentation, Skill und Playwright:
 * kein Quellcode der App, kein Fehlerkatalog, keine Auswertung.
 */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const WURZEL = fileURLToPath(new URL('..', import.meta.url));
const { positionals: [befehl, ticket = ''], values: opt } = parseArgs({
  allowPositionals: true,
  options: { befund: { type: 'string', default: '' }, port: { type: 'string', default: '4300' } },
});
if (!/^T-\d{3}$/.test(ticket) || !existsSync(join(WURZEL, 'tickets', `${ticket}.md`))) {
  console.error('Aufruf: node agent/ablauf.ts <lauf|vorbereiten|uebernehmen> <Ticket> [--befund F04] [--port 4300]');
  process.exit(2);
}
const lauf = opt.befund ? `${ticket}-befund` : ticket;
const raum = resolve(process.env.ARBEITSRAUM ?? join(tmpdir(), 'ticket-test-agent'), opt.befund ? `${ticket}-2` : ticket);  // Der Ordnername verrät dem Agenten nichts.
const basisUrl = `http://127.0.0.1:${opt.port}`;

function vorbereiten(): void {
  rmSync(raum, { recursive: true, force: true });
  for (const ordner of ['tickets', 'tests', `berichte/${ticket}`]) mkdirSync(join(raum, ordner), { recursive: true });
  cpSync(join(WURZEL, 'tickets', `${ticket}.md`), join(raum, 'tickets', `${ticket}.md`));
  for (const teil of ['docs', '.claude', 'node_modules']) cpSync(join(WURZEL, teil), join(raum, teil), { recursive: true });
  writeFileSync(join(raum, 'package.json'), '{ "name": "arbeitsraum", "private": true, "type": "module" }\n');
  writeFileSync(join(raum, 'playwright.config.ts'), `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  timeout: 15_000,
  expect: { timeout: 2_000 },
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: '${basisUrl}' },
});
`);
  console.log(`Arbeitsraum: ${raum}\nApp erwartet auf ${basisUrl}`);
}

function claudeStarten(): void {
  const p = spawnSync(process.env.CLAUDE_BIN ?? 'claude', [
    '-p', `/ticket-testen ${ticket}`,
    '--setting-sources', 'project', '--strict-mcp-config',       // keine persönlichen Einstellungen, keine Konnektoren
    '--allowedTools', 'Read,Write,Edit,Glob,Grep,Skill,Agent,Bash(npx playwright test:*),Bash(cp:*)',
    '--max-budget-usd', '5',
    '--output-format', 'json',
  ], { cwd: raum, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (p.error) throw new Error(`Claude Code nicht gefunden (${p.error.message}). Installiert? Sonst CLAUDE_BIN setzen.`);
  const antwort = JSON.parse(p.stdout) as { is_error: boolean; result: string; total_cost_usd: number };
  if (antwort.is_error) throw new Error(`Claude Code: ${antwort.result}`);
  console.log(`${antwort.result}\nKosten: ${antwort.total_cost_usd.toFixed(2)} USD`);
}

/** Startet den Test des Agenten selbst. Dem Bericht allein wird nicht geglaubt. */
function nachstellen(spec: string, fehler: string): { gruen: boolean; ausgabe: string } {
  const ordner = join(WURZEL, 'test-results', 'nachkontrolle', lauf);
  rmSync(ordner, { recursive: true, force: true });
  mkdirSync(ordner, { recursive: true });
  cpSync(spec, join(ordner, `${ticket}.spec.ts`));
  const cli = join(WURZEL, 'node_modules', '@playwright', 'test', 'cli.js');
  const p = spawnSync(process.execPath, [cli, 'test', '--repeat-each=3', '--reporter=list', '--trace=off', `--output=${ordner}-spuren`], {
    cwd: WURZEL,
    encoding: 'utf8',
    env: { ...process.env, TESTORDNER: ordner, FEHLER: fehler, PORT: String(Number(opt.port) + 50), BASIS_URL: '' },
  });
  return { gruen: p.status === 0, ausgabe: `${p.stdout}${p.stderr}` };
}

function uebernehmen(): void {
  const spec = join(raum, 'tests', `${ticket}.spec.ts`);
  const berichte = join(raum, 'berichte', ticket);
  const pruefungen: { ok: boolean; text: string }[] = [];
  const pruefen = (ok: boolean, text: string): void => { pruefungen.push({ ok, text }); };

  const code = readFileSync(spec, 'utf8');
  const bericht = readFileSync(join(berichte, 'bericht.md'), 'utf8');
  const regeln = [...readFileSync(join(WURZEL, 'tickets', `${ticket}.md`), 'utf8').matchAll(/\*\*(R\d+)\*\*/g)].map((m) => m[1]!);
  pruefen(!/\.(skip|only|fixme|fail)\(|waitForTimeout/.test(code), 'Kein skip, only, fixme, fail oder waitForTimeout');
  const abschnitte = ['Ticket gelesen', 'Risiken', 'Testfälle und Daten', 'Ergebnis', 'Abweichungen', 'Offene Fragen', 'Nicht getestet'];
  const fehlend = abschnitte.filter((a) => !bericht.includes(`## ${a}`));
  pruefen(fehlend.length === 0, `Bericht vollständig${fehlend.length ? `, es fehlt: ${fehlend.join(', ')}` : ''}`);
  const kopie = join(WURZEL, 'test-results', 'nachkontrolle', `${lauf}.typen.ts`);
  mkdirSync(join(WURZEL, 'test-results', 'nachkontrolle'), { recursive: true });
  cpSync(spec, kopie);
  const typen = spawnSync(process.execPath, [join(WURZEL, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '--strict',
    '--noUncheckedIndexedAccess', '--skipLibCheck', '--target', 'es2023', '--module', 'nodenext', '--moduleResolution', 'nodenext',
    '--types', 'node', kopie], { cwd: WURZEL, encoding: 'utf8' });
  pruefen(typen.status === 0, 'TypeScript-Typen stimmen');
  if (typen.status !== 0) console.log(typen.stdout);
  const korrekt = nachstellen(spec, '');
  // Massgebend sind die Titel aus dem Lauf: Im Code können sie zusammengesetzt sein.
  const ohneTest = regeln.filter((r) => !korrekt.ausgabe.includes(`${ticket} ${r}:`));
  pruefen(ohneTest.length === 0, `Jede Regel hat einen Test${ohneTest.length ? `, ausser ${ohneTest.join(', ')}` : ''}`);
  pruefen(korrekt.gruen, 'Gegen die korrekte App dreimal grün');
  if (!korrekt.gruen) console.log(korrekt.ausgabe);
  if (opt.befund) pruefen(!nachstellen(spec, opt.befund).gruen, `Gegen die App mit ${opt.befund} rot (Erwartung nicht angepasst)`);

  const ok = pruefungen.every((p) => p.ok);
  const text = `# Nachkontrolle ${lauf}\n\nVom Skript geprüft, nicht vom Agenten.\n\n${pruefungen.map((p) => `- ${p.ok ? 'ok' : '**NICHT ERFÜLLT**'}: ${p.text}`).join('\n')}\n`;
  console.log(text);
  if (!ok) process.exit(1);

  const ziel = join(WURZEL, 'berichte', lauf);
  mkdirSync(ziel, { recursive: true });
  cpSync(berichte, ziel, { recursive: true, filter: (pfad) => !pfad.endsWith('entwurf.ts') });
  const entwurf = join(berichte, 'entwurf.ts');
  if (!opt.befund && existsSync(entwurf)) cpSync(entwurf, join(WURZEL, 'auswertung', 'entwurf', `${ticket}.spec.ts`));
  writeFileSync(join(ziel, 'nachkontrolle.md'), text);
  // Befund-Läufe gehören nicht zur Testsuite: Sie zeigen nur, wie der Agent eine Abweichung meldet.
  cpSync(spec, opt.befund ? join(ziel, 'test.ts') : join(WURZEL, 'tests', 'agent', `${ticket}.spec.ts`));
  console.log(`Übernommen nach ${ziel}`);
}

async function alles(): Promise<void> {
  vorbereiten();
  const app = spawn(process.execPath, [join(WURZEL, 'app', 'server.ts')], {
    env: { ...process.env, PORT: opt.port, FEHLER: opt.befund }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    await new Promise((ja, nein) => { app.stdout.once('data', ja); app.once('exit', () => nein(new Error('App startet nicht'))); });
    claudeStarten();
  } finally {
    app.kill();
  }
  uebernehmen();
}

const befehle: Record<string, () => void | Promise<void>> = { lauf: alles, vorbereiten, uebernehmen };
await (befehle[befehl ?? ''] ?? (() => { throw new Error(`Unbekannter Befehl: ${befehl}`); }))();
