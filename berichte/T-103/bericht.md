# Testbericht T-103
## Ticket gelesen
- R1: Status läuft Offen → In Arbeit → Abgeschlossen ohne Überspringen, sonst Meldung «… nicht erlaubt».
- R2: Abschliessen nur mit Begründung ab 10 Zeichen.
- R3: Wieder öffnen (Abgeschlossen → In Arbeit) darf nur die Leitung.
- R4: Jede Änderung steht im Verlauf mit altem und neuem Status, Rolle und Begründung.
- R5: Eine abgelehnte Änderung hat keine Folgen.
- Alle Regeln gelten für Oberfläche und Schnittstelle.

## Risiken
- R1 (hoch): Dossier wird ohne Bearbeitung abgeschlossen, die Nachvollziehbarkeit geht verloren.
- R2 (mittel): Abschluss ohne brauchbare Begründung. Grenzfehler bei 9/10 Zeichen.
- R3 (hoch): Unberechtigte öffnen abgeschlossene Dossiers, vor allem direkt über die Schnittstelle.
- R4 (hoch): Änderungen sind nicht oder falsch belegt.
- R5 (hoch): Trotz Fehlermeldung wird Status oder Verlauf verändert.

## Testfälle und Daten
| Regel | Testfall | Daten | Erwartung und Herleitung |
|---|---|---|---|
| R1 | Ganzer Weg (Oberfläche) | 2026-004 | Abgeschlossen, Weg laut R1 |
| R1 | Schritt überspringen (Oberfläche, Schnittstelle, beide Rollen) | 2026-004 → Abgeschlossen | Meldung R1, Status bleibt |
| R1 | Überspringen rückwärts | 2026-003 → Offen, Leitung | Meldung R1, Wiederöffnen führt laut R3 nach «In Arbeit» |
| R1 | Unbekannter Status (Schnittstelle) | 2026-005 → Archiviert | 422, Dossier bleibt; R1 kennt nur drei Status, Meldung offen |
| R2 | Ungültig (Oberfläche und Schnittstelle) | 2026-005, leer und 9 Zeichen | Meldung R2 |
| R2 | Feld `grund` fehlt (Schnittstelle) | 2026-005 | Meldung R2 |
| R2 | Zweites Abschliessen | 2026-005, abschliessen, öffnen, mit 9 Zeichen abschliessen | Meldung R2, bleibt In Arbeit |
| R2 | Grenzwert gültig (Oberfläche und Schnittstelle) | 2026-005, 10 Zeichen | Abgeschlossen |
| R3 | Sachbearbeitung (Oberfläche, Schnittstelle, nach Rollenwechsel) | 2026-003 | Meldung R3 |
| R3 | Leitung (Oberfläche, Schnittstelle) | 2026-003 | In Arbeit |
| R3 | Wiederöffnen ohne Begründung | 2026-003, Leitung, leer | Erfolg und Eintrag; R2 verlangt die Begründung nur zum Abschliessen |
| R3 | Unbekannte Rolle, fehlendes Cookie (Schnittstelle) | 2026-003, `rolle=Admin` bzw. ohne | Meldung R3; «nur die Leitung» |
| R4 | Begründung beim ersten Schritt | 2026-004, «Akten sind da» | Eintrag mit dieser Begründung |
| R4 | Änderung ohne Begründung (Oberfläche) | 2026-004 | Genau ein neuer Eintrag Offen → In Arbeit |
| R4 | Einträge in der Oberfläche | 2026-005, abschliessen und wieder öffnen | Format laut docs/oberflaeche.md |
| R4 | Drei Änderungen an der Schnittstelle | 2026-004, erste ohne Begründung | Drei neue Einträge mit von, nach, rolle, grund |
| R5 | Drei Ablehnungsarten über die Oberfläche | 2026-004, 2026-005 (zweimal, einmal vorher abgeschlossen) | Status, Verlauf und Liste unverändert, auch nach Neuladen; Anzahl Einträge aus der Schnittstelle |

An der Schnittstelle prüft jede Ablehnung zusätzlich Status 422, das unveränderte Dossier (R5) und, ausser beim unbekannten Status, die Meldung.

## Ergebnis
Befehl: `npx playwright test`. 28 Tests, 28 bestanden, 0 rot.

## Abweichungen
Keine gefunden.

## Offene Fragen
- Ist In Arbeit → Offen erlaubt? R1 nennt nur den Vorwärtsweg. (Leitung / Product Owner)
- Was gilt beim Wechsel auf den gleichen Status? (Product Owner)
- Zählen Leerzeichen zu den 10 Zeichen, etwa 10 Leerschläge als Begründung? (Leitung)
- Soll das Wiederöffnen oder «In Arbeit» künftig eine Begründung verlangen? Das Ticket verlangt sie nur zum Abschliessen, so ist es getestet. (Leitung)
- Welche Meldung gilt, wenn mehrere Regeln verletzt sind (z. B. Offen → Abgeschlossen mit zu kurzer Begründung)? (Product Owner)
- Ist die Reihenfolge der Einträge im Verlauf vorgegeben? (Product Owner)

## Nicht getestet
- Die offenen Fragen oben: keine Erwartung im Ticket.
- Unbekannte Dossiernummern und ein fehlendes Feld `status`: nicht im Ticket beschrieben.
- Echtheit der Rolle: Sie ist laut Oberfläche frei wählbar, eine Anmeldung gibt es nicht.
- Gleichzeitige Änderungen und andere Browser als Chromium.

## Gegenprüfung
| Nr. | Vorschlag | Entscheidung |
|---|---|---|
| 1 | Rückschritt In Arbeit → Offen ablehnen | Abgelehnt: Es wird kein Schritt übersprungen, und R1 regelt den Rückschritt nicht. Bleibt offene Frage. |
| 2 | Wechsel auf denselben Status ablehnen | Abgelehnt: Das Ticket schweigt dazu. Bleibt offene Frage. |
| 3 | Unbekannter Status | Übernommen, ohne Meldungstext. |
| 4 | Feld `grund` fehlt | Übernommen. |
| 5 | 10 Leerzeichen ablehnen | Abgelehnt: Die Erwartung wäre geraten. Die Frage steht schon unter «Offene Fragen». |
| 6 | Zweites Abschliessen mit 9 Zeichen | Übernommen. |
| 7 | Wiederöffnen ohne Begründung | Übernommen: R2 gilt nur zum Abschliessen, R3 verlangt nur die Leitung. |
| 8 | Unbekannte Rolle und fehlendes Cookie | Übernommen (zwei Tests). |
| 9 | Begründung bei Offen → In Arbeit im Verlauf | Übernommen. |
| 10 | Eintrag ohne Begründung in der Oberfläche | Übernommen. |
| 11 | R5 schärfen | Übernommen: Anzahl aus der Schnittstelle; der Fall «fehlende Berechtigung» nutzt jetzt 2026-005 mit vorhandenem Eintrag. |
