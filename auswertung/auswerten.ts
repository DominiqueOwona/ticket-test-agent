/**
 * Misst, wie viele der eingebauten Fehler die Tests des Agenten finden.
 *
 *   node auswertung/auswerten.ts                          Endfassung (tests/agent)
 *   node auswertung/auswerten.ts --tests <Ordner> --name <Name>
 *   node auswertung/auswerten.ts --vergleichen            bricht ab, wenn das Ergebnis vom eingecheckten abweicht
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { KATALOG } from '../fehler/katalog.ts';
import { messen, WURZEL } from './playwright.ts';

const { values: opt } = parseArgs({
  options: {
    tests: { type: 'string', default: './tests/agent' },
    name: { type: 'string', default: 'endfassung' },
    vergleichen: { type: 'boolean', default: false },
  },
});

const tests = await messen(opt.tests);
const roteTitel = (variante: string): string[] =>
  tests.filter((t) => t.variante === variante && !t.bestanden).map((t) => t.titel);

// 1. Ohne Fehler muss alles grün sein, dreimal hintereinander. Sonst sagt ein roter Test nichts aus.
if (roteTitel('ohne').length > 0) {
  console.error('Ohne eingebauten Fehler rot, Auswertung ungültig:', roteTitel('ohne'));
  process.exit(1);
}
const anzahlTests = tests.filter((t) => t.variante === 'ohne').length / 3;

// 2. Gefunden heisst: Mit diesem einen Fehler wird mindestens ein Test rot.
const ergebnisse = KATALOG.map((f) => {
  const rot = roteTitel(f.id);
  return { ...f, gefunden: rot.length > 0, tests: rot };
});

// 3. Tabelle und Rohdaten schreiben.
const gefunden = ergebnisse.filter((e) => e.gefunden).length;
const tickets = [...new Set(KATALOG.map((f) => f.ticket))];
const zeile = (...zellen: (string | number)[]): string => `| ${zellen.join(' | ')} |`;
const tabelle = [
  `# Auswertung: ${opt.name}`,
  '',
  `**${gefunden} von ${ergebnisse.length} eingebauten Fehlern gefunden, ${ergebnisse.length - gefunden} übersehen.** ` +
    `${anzahlTests} Tests, ohne eingebauten Fehler dreimal vollständig grün.`,
  '',
  zeile('Ticket', 'Gefunden', 'Übersehen'),
  '|---|---|---|',
  ...tickets.map((t) => {
    const eigene = ergebnisse.filter((e) => e.ticket === t);
    const treffer = eigene.filter((e) => e.gefunden).length;
    return zeile(t, treffer, eigene.length - treffer);
  }),
  '',
  zeile('Fehler', 'Ticket, Regel', 'Beschreibung', 'Ergebnis', 'Rote Tests'),
  '|---|---|---|---|---|',
  ...ergebnisse.map((e) =>
    zeile(e.id, `${e.ticket} ${e.regel}`, e.beschreibung, e.gefunden ? 'gefunden' : '**übersehen**', e.tests.length)),
  '',
].join('\n');
const daten = `${JSON.stringify({ name: opt.name, tests: anzahlTests, gefunden, gesamt: ergebnisse.length, ergebnisse }, null, 2)}\n`;

const ordner = join(WURZEL, 'auswertung', 'ergebnisse');
const pfad = join(ordner, `${opt.name}.json`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, tabelle, { flag: 'a' });
console.log(`\n${tabelle}`);

if (opt.vergleichen) {
  const kurz = (text: string): string =>
    JSON.stringify((JSON.parse(text) as { ergebnisse: { id: string; gefunden: boolean }[] }).ergebnisse.map((e) => [e.id, e.gefunden]));
  const gleich = existsSync(pfad) && kurz(readFileSync(pfad, 'utf8')) === kurz(daten);
  console.log(gleich ? 'Ergebnis stimmt mit der eingecheckten Auswertung überein.' : 'Ergebnis WEICHT von der eingecheckten Auswertung AB.');
  process.exit(gleich ? 0 : 1);
}
mkdirSync(ordner, { recursive: true });
writeFileSync(pfad, daten);
writeFileSync(join(ordner, `${opt.name}.md`), tabelle);
