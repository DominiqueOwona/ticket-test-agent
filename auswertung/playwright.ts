import { execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';
import { KATALOG } from '../fehler/katalog.ts';

export const WURZEL = fileURLToPath(new URL('..', import.meta.url));

/** Titel aller Tests und der roten Tests eines Laufs. Nach einem Abbruch nicht mehr gestartete Tests sind nicht rot. */
export interface Lauf { alle: string[]; rot: string[] }

function sammeln(suite: JSONReportSuite): { titel: string; rot: boolean }[] {
  const eigene = suite.specs.flatMap((spec) => spec.tests.map((t) => ({ titel: spec.title, rot: t.status === 'unexpected' })));
  return [...eigene, ...(suite.suites ?? []).flatMap(sammeln)];
}

/** Startet die App frisch (wahlweise mit einem eingebauten Fehler) und führt Tests dagegen aus. */
export async function testlauf(ordner: string, fehler: string, argumente: string[]): Promise<Lauf> {
  const cli = join(WURZEL, 'node_modules', '@playwright', 'test', 'cli.js');
  const port = 4200 + Number(fehler.slice(1) || 0);
  const stdout = await new Promise<string>((fertig) => {
    // Rote Tests ergeben Exit-Code 1. Das ist hier ein gültiges Ergebnis, darum entscheidet der Bericht.
    execFile(process.execPath, [cli, 'test', '--config=auswertung/messung.config.ts', ...argumente], {
      cwd: WURZEL,
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, TESTORDNER: resolve(WURZEL, ordner), FEHLER: fehler, PORT: String(port) },
    }, (_fehler, out, err) => fertig(out || err));
  });
  let bericht: JSONReport;
  try {
    bericht = JSON.parse(stdout) as JSONReport;
  } catch {
    throw new Error(`Playwright lieferte keinen Bericht:\n${stdout}`);
  }
  // Ein Startfehler darf nie als «Fehler gefunden» zählen. Der gewollte Abbruch nach dem ersten roten Test ist keiner.
  const stoerungen = bericht.errors.map((e) => e.message ?? '').filter((m) => !m.includes('Testing stopped early'));
  if (stoerungen.length > 0) throw new Error(stoerungen.join('\n'));
  const tests = bericht.suites.flatMap(sammeln);
  if (tests.length === 0) throw new Error(`Keine Tests in ${ordner} (${argumente.join(' ')})`);
  return { alle: tests.map((t) => t.titel), rot: tests.filter((t) => t.rot).map((t) => t.titel) };
}

/**
 * Misst alles: dreimal die ganze Suite ohne Fehler, daneben einen kurzen Lauf pro eingebautem Fehler.
 * Dieser endet beim ersten roten Test, denn einer genügt als Beweis. Höchstens drei solche Läufe gleichzeitig.
 */
export async function messen(ordner: string, auswahl: (f: (typeof KATALOG)[number]) => string[]): Promise<{ ohne: Lauf; mit: Map<string, Lauf> }> {
  const offen = [...KATALOG];
  const mit = new Map<string, Lauf>();
  const arbeiter = async (): Promise<void> => {
    for (let f = offen.shift(); f; f = offen.shift()) {
      mit.set(f.id, await testlauf(ordner, f.id, ['--workers=1', '--max-failures=1', ...auswahl(f)]));
    }
  };
  // Bei einer Störung zuerst alle Läufe enden lassen: Sonst bliebe ihre App im Hintergrund stehen.
  const [ohne, ...rest] = await Promise.allSettled([
    testlauf(ordner, '', ['--workers=3', '--repeat-each=3']), arbeiter(), arbeiter(), arbeiter(),
  ]);
  for (const r of rest) if (r.status === 'rejected') throw r.reason;
  if (ohne.status === 'rejected') throw ohne.reason;
  return { ohne: ohne.value, mit };
}
