# Testbericht T-104

## Ticket gelesen
- R1: Die Suche findet Teilstücke von Nummer und Titel, unabhängig von Gross- und Kleinschreibung.
- R2: Ein Dossier erscheint nur, wenn es Suchbegriff und Statusfilter erfüllt.
- R3: Über der Liste steht die Trefferzahl; bei null Treffern zusätzlich «Keine Dossiers gefunden.»
- R4: Leerzeichen am Anfang und Ende des Suchbegriffs zählen nicht.

## Risiken
- R1: Vorhandene Dossiers werden nicht gefunden (Teilstück, Schreibweise, Umlaut) und allenfalls doppelt erfasst oder übersehen. Hoch.
- R2: Filter hebt die Suche auf oder umgekehrt; falsche Dossiers werden bearbeitet oder fehlen. Hoch.
- R3: Falsche Zahl oder stehen gebliebene Leermeldung führt in die Irre. Mittel.
- R4: Ein kopierter Begriff mit Leerzeichen findet nichts. Mittel.

## Testfälle und Daten
Daten: die fünf Ausgangsdossiers 2026-001 bis 2026-005. Geprüft werden Trefferzahl, Nummern der Zeilen (ohne Reihenfolge) und Leermeldung.

| Regel | Testfall | Daten | Erwartung und Herleitung |
|---|---|---|---|
| R1 | Teil der Nummer, ganze Nummer | «004», «6-00», «2026-001» | 004; alle fünf; 001 (Teilstück der Nummer) |
| R1 | Teil des Titels | «strasse», «platz» | 004 und 005; 003 |
| R1 | Gross/klein, mit Umlaut | «mietvertrag», «BAUGESUCH», «über», «ERHÖHUNG» | 002; 001; 002 und 004; 005 |
| R1 | Kein Treffer | «Zonenplan» | 0, kein Titel enthält das Wort |
| R4 | Vorne, hinten, beidseits, Leerzeichen innen | «   Parkplatz», «Parkplatz   », « 2026-004 », « Einsprache Parkplatz » | 003; 003; 004; 003 |
| R4 | Nur Leerzeichen | «   » | alle fünf, der Begriff ist nach R4 leer |
| R2 | Nur Status | Offen; In Arbeit; Abgeschlossen | 001, 004; 002, 005; 003 |
| R2 | Suche und Status | «strasse» je Status; «002» mit In Arbeit und Offen; «  ÜBER  » mit Offen | 004; 005; 0; 002; 0; 004 |
| R2 | Status zurück auf Alle | «strasse», Offen, dann Alle | zuerst 004, dann 004 und 005 |
| R3 | Zahl über der Liste | «strasse» | Zahl liegt oberhalb der ersten Zeile |
| R3 | Leermeldung verschwindet | «Zonenplan», dann leer | 0 mit Meldung, dann alle fünf ohne Meldung |
| R1 bis R4 | Schnittstelle `GET /api/dossiers` | «ÜBER»; «strasse» + Offen; «Zonenplan»; «  Parkplatz  » | 002, 004; 004; 0; 003 |
| R1 | Sonderzeichen gelten wörtlich | «.», «strasse&x», «strasse#x» | je 0 mit Meldung, weil kein Titel und keine Nummer diese Zeichenfolge enthält |
| R1, R3 | Neu erfasstes Dossier | 2026-006 «Rekurs Gartenweg» erfassen; «gartenweg», dann leer | nur 2026-006; dann sechs Treffer (fünf plus eines) |
| R3 | Zahl beim ersten Laden | keine Suche | «5 Treffer», alle fünf, keine Meldung |

Bei jeder Prüfung mit Treffern muss `liste-leer` verborgen sein.

## Ergebnis
`npx playwright test`: 36 Tests, 36 bestanden, 0 rot.

## Abweichungen
Keine gefunden.

## Offene Fragen
- Soll «ue» auch «ü» finden (und «ss» auch «ß»)? Fachstelle.
- In welcher Reihenfolge sollen die Treffer erscheinen? Fachstelle.
- Soll die Suche nur Nummer und Titel durchsuchen oder auch andere Felder, etwa den Status? Fachstelle.
- Sollen mehrere Wörter in beliebiger Reihenfolge gefunden werden? Fachstelle.

## Nicht getestet
- Geänderte Status in Suche und Filter, sowie neu erfasste Dossiers im Statusfilter.
- Suche über andere Felder, Begriffe über Nummer und Titel hinweg und mehrere Wörter: siehe offene Fragen.
- Auslösen der Suche mit der Eingabetaste oder beim Tippen: das Ticket verlangt nichts dazu.
- Andere Randzeichen (Tabulator, geschützte Leerzeichen), weitere Sonderzeichen ausser «.», «&», «#», sehr lange Begriffe.
- Grosse Datenbestände, Antwortzeiten.
- Andere Browser als Chromium (Desktop).

## Gegenprüfung
| Nr. | Vorschlag | Entscheidung |
|---|---|---|
| 1 | Zahl beim ersten Laden | Übernommen. R3 gilt für jede angezeigte Liste. |
| 2 | Sonderzeichen wörtlich («.») | Übernommen. R1 verlangt Teile von Nummer oder Titel; «.» ist in keinem. |
| 3 | Kodierung («&», «#») | Übernommen. Ein abgeschnittener Begriff ist nicht mehr der gesuchte. |
| 4 | Nur Nummer und Titel («Arbeit») | Abgelehnt. Ob weitere Felder durchsucht werden, lässt das Ticket offen (offene Frage an die Fachstelle). |
| 5 | Felder getrennt («004 Über») | Abgelehnt. Wie ein Begriff aus mehreren Wörtern über Felder hinweg wirkt, regelt das Ticket nicht; gehört zur Frage nach mehreren Wörtern. |
| 6 | Begriff als Ganzes («Baugesuch Parkplatz») | Abgelehnt. Die Behandlung mehrerer Wörter lässt das Ticket offen (offene Frage). |
| 7 | Neues Dossier | Übernommen. R1 und R3 gelten auch für neu erfasste Dossiers. |
| 8 | Leermeldung über die Test-ID | Übernommen; die Textprüfung bleibt zusätzlich, damit auch eine Meldung ausserhalb der Test-ID auffällt. |
