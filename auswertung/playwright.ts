import { execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';

export const WURZEL = fileURLToPath(new URL('..', import.meta.url));

export interface Testergebnis { variante: string; titel: string; bestanden: boolean }

function sammeln(suite: JSONReportSuite): Testergebnis[] {
  const eigene = suite.specs.flatMap((spec) =>
    spec.tests.map((t) => ({ variante: t.projectName, titel: spec.title, bestanden: t.status === 'expected' })));
  return [...eigene, ...(suite.suites ?? []).flatMap(sammeln)];
}

/** Führt die Tests eines Ordners gegen die App ohne Fehler («ohne») und gegen jede fehlerhafte Variante aus. */
export async function messen(ordner: string): Promise<Testergebnis[]> {
  const cli = join(WURZEL, 'node_modules', '@playwright', 'test', 'cli.js');
  const stdout = await new Promise<string>((fertig) => {
    // Rote Tests ergeben Exit-Code 1. Das ist hier ein gültiges Ergebnis, darum entscheidet der Bericht.
    execFile(process.execPath, [cli, 'test', '--config=auswertung/messung.config.ts'], {
      cwd: WURZEL,
      maxBuffer: 256 * 1024 * 1024,
      env: { ...process.env, TESTORDNER: resolve(WURZEL, ordner) },
    }, (_fehler, out, err) => fertig(out || err));
  });
  let bericht: JSONReport;
  try {
    bericht = JSON.parse(stdout) as JSONReport;
  } catch {
    throw new Error(`Playwright lieferte keinen Bericht:\n${stdout}`);
  }
  // Ein Startfehler darf nie als «Fehler gefunden» zählen.
  if (bericht.errors.length > 0) throw new Error(bericht.errors.map((e) => e.message).join('\n'));
  const tests = bericht.suites.flatMap(sammeln);
  if (tests.length === 0) throw new Error(`Keine Tests in ${ordner}`);
  return tests;
}
