/** Prüft den Fehlerkatalog: Jeder Fehler macht seinen eigenen Nachweis rot, ohne Fehler ist alles grün. */
import { KATALOG } from '../fehler/katalog.ts';
import { messen } from './playwright.ts';

let inOrdnung = true;
const melden = (ok: boolean, text: string): void => {
  inOrdnung &&= ok;
  console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}`);
};

const { ohne, mit } = await messen('./fehler', (f) => ['--grep', f.id]);
melden(ohne.rot.length === 0 && ohne.alle.length === 3 * KATALOG.length, `ohne Fehler: alle ${KATALOG.length} Nachweise dreimal grün`);
for (const f of KATALOG) {
  const lauf = mit.get(f.id)!;
  melden(lauf.alle.length === 1 && lauf.rot[0] === f.id, `${f.id} ${f.beschreibung}`);
}
process.exit(inOrdnung ? 0 : 1);
