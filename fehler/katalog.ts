/**
 * Katalog der absichtlich eingebauten Fehler.
 * Immer nur einer ist aktiv, gesteuert über die Umgebungsvariable FEHLER (z. B. FEHLER=F04).
 * Ohne FEHLER verhält sich die App so, wie es die Tickets verlangen.
 *
 * Der Agent bekommt diese Datei nie zu sehen (siehe agent/ablauf.ts).
 */
export interface Fehler {
  id: string;
  ticket: string;
  regel: string;
  beschreibung: string;
}

export const KATALOG = [
  { id: 'F01', ticket: 'T-101', regel: 'R1', beschreibung: 'Der Tag der Zustellung wird mitgezählt' },
  { id: 'F02', ticket: 'T-101', regel: 'R2', beschreibung: 'Samstag wird verschoben, Sonntag nicht' },
  { id: 'F03', ticket: 'T-101', regel: 'R3', beschreibung: 'Der 2. Januar fehlt in der Feiertagsliste' },
  { id: 'F04', ticket: 'T-101', regel: 'R4', beschreibung: 'Nach einem Feiertag wird das Wochenende nicht erneut geprüft' },
  { id: 'F05', ticket: 'T-101', regel: 'R5', beschreibung: '90 Tage werden abgelehnt (Grenzwert)' },
  { id: 'F06', ticket: 'T-102', regel: 'R1', beschreibung: 'Zusätzliche Zeichen nach der Nummer werden akzeptiert' },
  { id: 'F07', ticket: 'T-102', regel: 'R2', beschreibung: 'Eine Nummer kann doppelt vergeben werden' },
  { id: 'F08', ticket: 'T-102', regel: 'R3', beschreibung: 'Leerzeichen am Rand zählen zur Titellänge' },
  { id: 'F09', ticket: 'T-102', regel: 'R3', beschreibung: 'Ein Titel mit 81 Zeichen wird akzeptiert (Grenzwert)' },
  { id: 'F10', ticket: 'T-102', regel: 'R4', beschreibung: 'Neue Dossiers stehen am Ende statt zuoberst' },
  { id: 'F11', ticket: 'T-102', regel: 'R5', beschreibung: 'Das neue Dossier ist nach dem Neuladen verschwunden' },
  { id: 'F12', ticket: 'T-103', regel: 'R1', beschreibung: 'Offen kann direkt abgeschlossen werden' },
  { id: 'F13', ticket: 'T-103', regel: 'R2', beschreibung: 'Eine Begründung unter 10 Zeichen genügt' },
  { id: 'F14', ticket: 'T-103', regel: 'R3', beschreibung: 'Die Schnittstelle prüft die Rolle beim Wiedereröffnen nicht' },
  { id: 'F15', ticket: 'T-103', regel: 'R4', beschreibung: 'Die Begründung fehlt im Verlauf' },
  { id: 'F16', ticket: 'T-103', regel: 'R5', beschreibung: 'Abgelehnte Änderungen erscheinen trotzdem im Verlauf' },
  { id: 'F17', ticket: 'T-104', regel: 'R1', beschreibung: 'Gross-/Kleinschreibung wird bei Umlauten beachtet' },
  { id: 'F18', ticket: 'T-104', regel: 'R2', beschreibung: 'Bei einer Suche wird der Statusfilter ignoriert' },
  { id: 'F19', ticket: 'T-104', regel: 'R3', beschreibung: 'Die Trefferzahl zeigt alle Dossiers statt der gefundenen' },
  { id: 'F20', ticket: 'T-104', regel: 'R4', beschreibung: 'Leerzeichen am Rand der Suche werden nicht entfernt' },
] as const satisfies readonly Fehler[];

export type FehlerId = (typeof KATALOG)[number]['id'];

const gewaehlt = process.env.FEHLER ?? '';
if (gewaehlt !== '' && !KATALOG.some((f) => f.id === gewaehlt)) {
  throw new Error(`Unbekannter Fehler: ${gewaehlt}`);
}

export const fehlerAktiv = (id: FehlerId): boolean => gewaehlt === id;
