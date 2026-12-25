# Fristenbuch: Oberfläche und Schnittstelle

Eine Seite unter `/`. Elemente sind mit `data-testid` markiert (`page.getByTestId('…')`).

| Bereich | Elemente |
|---|---|
| Kopf | `rolle` (Auswahl: Sachbearbeitung, Leitung; Standard Sachbearbeitung) |
| Frist berechnen | `frist-zustellung` (Datum), `frist-tage` (Zahl), `frist-berechnen`, `frist-ergebnis`, `frist-fehler` |
| Dossier erfassen | `neu-nummer`, `neu-titel`, `neu-speichern`, `neu-fehler` |
| Dossiers | `suche`, `filter-status` (Alle, Offen, In Arbeit, Abgeschlossen), `suchen`, `treffer`, `liste-leer`; je Zeile `dossier-zeile` mit `zeile-nummer`, `zeile-titel`, `zeile-status` und `oeffnen-<Nummer>` |
| Detail (nach «Öffnen») | `detail`, `detail-status`, `status-neu`, `status-grund`, `status-aendern`, `status-fehler`, `verlauf`, `verlauf-eintrag` |

Ergebnis der Fristberechnung: `Frist läuft ab am TT.MM.JJJJ`, bei Verschiebung mit ` (verschoben)` am Ende.
Eintrag im Verlauf: `Alt → Neu (Rolle): Begründung`.

## Schnittstelle (JSON)
| Aufruf | Inhalt | Antwort |
|---|---|---|
| `POST /api/frist` | `{ zustellung: "JJJJ-MM-TT", tage }` | `{ ablauf, verschoben }` |
| `GET /api/dossiers?suche=&status=` | | `{ treffer, dossiers }` |
| `POST /api/dossiers` | `{ nummer, titel }` | 201, Dossier |
| `GET /api/dossiers/<Nummer>` | | `{ nummer, titel, status, verlauf: [{ von, nach, rolle, grund }] }` |
| `POST /api/dossiers/<Nummer>/status` | `{ status, grund }` | Dossier |

Abgelehnte Eingaben: Status 422 mit `{ fehler: "Meldung" }`. Die Rolle steht im Cookie `rolle`, das die Auswahl im Kopf setzt.
In Playwright teilt `page.request` die Cookies mit der Seite.

## Testdaten
Jeder Browser-Kontext (also jeder Test) beginnt mit denselben fünf Dossiers und einem eigenen Datenbestand:

| Nummer | Titel | Status |
|---|---|---|
| 2026-005 | Mietzinserhöhung Bahnhofstrasse | In Arbeit |
| 2026-004 | Überbauung Seestrasse | Offen |
| 2026-003 | Einsprache Parkplatz | Abgeschlossen |
| 2026-002 | Überprüfung Mietvertrag | In Arbeit |
| 2026-001 | Baugesuch Lindenweg | Offen |
