import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { Dossierablage, type Rolle } from './dossiers.ts';
import { Ablehnung, fristBerechnen } from './fristen.ts';

const PORT = Number(process.env.PORT ?? 4173);
const datei = (name: string): Buffer => readFileSync(new URL(`./public/${name}`, import.meta.url));
const STATISCH: Record<string, { typ: string; inhalt: Buffer }> = {
  '/': { typ: 'text/html; charset=utf-8', inhalt: datei('index.html') },
  '/app.js': { typ: 'text/javascript; charset=utf-8', inhalt: datei('app.js') },
  '/stil.css': { typ: 'text/css; charset=utf-8', inhalt: datei('stil.css') },
};

/**
 * Jeder Browser-Kontext bekommt über ein Cookie seinen eigenen Datenbestand.
 * Darum können Tests parallel laufen, ohne sich zu stören, und starten immer mit denselben fünf Dossiers.
 */
const ablagen = new Map<string, Dossierablage>();

function cookies(req: IncomingMessage): Record<string, string> {
  const paare = (req.headers.cookie ?? '').split(';').map((c) => c.trim().split('='));
  return Object.fromEntries(paare.map(([k, v]) => [k ?? '', decodeURIComponent(v ?? '')]));
}

function ablageFuer(req: IncomingMessage, res: ServerResponse): Dossierablage {
  let raum = cookies(req).raum ?? '';
  if (!ablagen.has(raum)) {
    raum = randomUUID();
    ablagen.set(raum, new Dossierablage());
    res.setHeader('Set-Cookie', `raum=${raum}; Path=/; HttpOnly; SameSite=Strict`);
  }
  return ablagen.get(raum)!;
}

async function lesen(req: IncomingMessage): Promise<Record<string, unknown>> {
  let text = '';
  for await (const teil of req) text += teil;
  try {
    const daten: unknown = JSON.parse(text);
    if (daten !== null && typeof daten === 'object') return daten as Record<string, unknown>;
  } catch { /* fällt unten durch */ }
  throw new Ablehnung('Ungültige Anfrage.');
}

function json(res: ServerResponse, code: number, daten: unknown): void {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(daten));
}

async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const ablage = ablageFuer(req, res);
  const weg = `${req.method} ${url.pathname}`;
  if (weg === 'POST /api/frist') {
    const { zustellung, tage } = await lesen(req);
    return json(res, 200, fristBerechnen(zustellung, tage));
  }
  if (weg === 'GET /api/dossiers') {
    return json(res, 200, ablage.suchen(url.searchParams.get('suche') ?? '', url.searchParams.get('status') ?? ''));
  }
  if (weg === 'POST /api/dossiers') {
    const { nummer, titel } = await lesen(req);
    return json(res, 201, ablage.erfassen(nummer, titel));
  }
  const treffer = /^(GET|POST) \/api\/dossiers\/([^/]+?)(\/status)?$/.exec(weg);
  const dossier = treffer ? ablage.holen(decodeURIComponent(treffer[2]!)) : undefined;
  if (treffer && dossier && treffer[1] === 'GET' && !treffer[3]) return json(res, 200, dossier);
  if (treffer && dossier && treffer[1] === 'POST' && treffer[3]) {
    const { status, grund } = await lesen(req);
    const rolle: Rolle = cookies(req).rolle === 'Leitung' ? 'Leitung' : 'Sachbearbeitung';
    return json(res, 200, ablage.statusAendern(dossier, status, grund, rolle));
  }
  json(res, 404, { fehler: 'Nicht gefunden.' });
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const statisch = STATISCH[url.pathname];
  if (statisch) {
    ablageFuer(req, res);
    res.writeHead(200, { 'Content-Type': statisch.typ }).end(statisch.inhalt);
    return;
  }
  api(req, res, url).catch((e: unknown) => {
    if (e instanceof Ablehnung) return json(res, 422, { fehler: e.message });
    console.error(e);
    json(res, 500, { fehler: 'Interner Fehler.' });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Fristenbuch läuft auf http://127.0.0.1:${PORT}`));
