/** Prüft den Fehlerkatalog: Jeder Fehler macht seinen eigenen Nachweis rot, ohne Fehler ist alles grün.
 *  Weitere rote Nachweise sind erlaubt: Wer Sonntage falsch behandelt, rechnet auch andere Fristen falsch. */
import { KATALOG } from '../fehler/katalog.ts';
import { messen } from './playwright.ts';

let inOrdnung = true;
const melden = (ok: boolean, text: string): void => {
  inOrdnung &&= ok;
  console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}`);
};

const tests = await messen('./fehler');
const roteTitel = (variante: string): string[] =>
  tests.filter((t) => t.variante === variante && !t.bestanden).map((t) => t.titel);

melden(new Set(tests.map((t) => t.titel)).size === KATALOG.length && roteTitel('ohne').length === 0,
  `ohne Fehler: alle ${KATALOG.length} Nachweise dreimal grün`);
for (const f of KATALOG) {
  const rot = roteTitel(f.id);
  melden(rot.includes(f.id), `${f.id} ${f.beschreibung} (rot: ${rot.join(', ') || 'keiner'})`);
}
process.exit(inOrdnung ? 0 : 1);
