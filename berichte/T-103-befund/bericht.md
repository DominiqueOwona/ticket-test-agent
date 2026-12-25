# Testbericht T-103

## Ticket gelesen
- R1: Status nur Offen → In Arbeit → Abgeschlossen, kein Überspringen; sonst Meldung zum Wechsel.
- R2: Abschliessen nur mit Begründung ab 10 Zeichen.
- R3: Wieder öffnen (Abgeschlossen → In Arbeit) darf nur die Leitung.
- R4: Jede Änderung steht mit altem und neuem Status, Rolle und Begründung im Verlauf.
- R5: Eine abgelehnte Änderung hat keine Folgen.
- Die Regeln gelten für Oberfläche und Schnittstelle.

## Risiken
- R1: Dossier wird ohne Bearbeitung abgeschlossen (hoch).
- R2: Abschluss ohne nachvollziehbare Begründung (mittel).
- R3: Unbefugte öffnen abgeschlossene Dossiers, etwa direkt über die Schnittstelle (hoch).
- R4: Änderungen sind nicht nachvollziehbar (hoch).
- R5: Status oder Verlauf ändern sich trotz Ablehnung (hoch).

## Testfälle und Daten
UI = Oberfläche, API = Schnittstelle.

| Regel | Testfall | Daten | Erwartung und Herleitung |
|---|---|---|---|
| R1 | UI: ganzer Weg | 2026-004, Offen → In Arbeit (ohne Grund) → Abgeschlossen | erlaubt; Grund nur beim Abschliessen verlangt (R2) |
| R1 | UI: Überspringen | 2026-004 → Abgeschlossen | Meldung R1 |
| R1 | API: Überspringen, auch als Leitung | 2026-004 → Abgeschlossen; 2026-003 → Offen | 422 mit Meldung, nichts geändert |
| R1 | API: unbekannter Status | «Archiviert» | 422 (liegt nicht auf dem Weg), nichts geändert |
| R2 | UI: Grenzwert 9 und 10 | 2026-005, «abcdefghi», «abcdefghij» | 9 abgelehnt, 10 angenommen |
| R2 | API: ungültig | ohne Grund, leer, 9 Zeichen | 422 mit Meldung R2 |
| R2 | API: Grenzwert gültig | 10 Zeichen | angenommen |
| R3 | UI: Sachbearbeitung / Leitung | 2026-003 → In Arbeit | gesperrt / erlaubt |
| R3 | UI: Rolle Leitung und zurück | 2026-003 | wieder gesperrt |
| R3 | API: ohne Cookie / Cookie Leitung | 2026-003 → In Arbeit | 422 / erlaubt; Standardrolle ist Sachbearbeitung |
| R4 | UI: drei Änderungen, neu laden | 2026-004, beide Rollen | Einträge «Alt → Neu (Rolle): Begründung», 3 Einträge |
| R4 | API: drei Änderungen | 2026-004 | drei Einträge mit von, nach, rolle, grund |
| R5 | UI: je eine Ablehnung (R1, R2 leerer Grund, R3) | 2026-004, -005, -003 | Status, Liste und Verlauf unverändert |
| R5 | API: nach Ablehnungen gültiger Schritt | 2026-004 | Ablehnung hinterlässt nichts, In Arbeit geht |

Jede API-Ablehnung in R1 bis R3 prüft zusätzlich, dass Status und Verlauf gleich bleiben (R5).

## Ergebnis
Befehl: `npx playwright test tests/T-103.spec.ts`
16 Tests, 14 bestanden, 2 rot (letzter Lauf).

- Rot: `T-103 R2: Oberfläche lehnt 9 Zeichen ab und nimmt 10 Zeichen an`
- Rot: `T-103 R2: Schnittstelle lehnt fehlende, leere und 9 Zeichen lange Begründung ab`

Korrektur am Test nach dem ersten Lauf (3 rot): Der R5-Test verwendete als R2-Ablehnung 9 Zeichen und scheiterte damit am R2-Fehler, bevor er R3 erreichte. Er verwendet jetzt den leeren Grund. Die 9 Zeichen bleiben in den R2-Tests geprüft und rot.

## Abweichungen
**1. R2: Eine Begründung mit 9 Zeichen wird angenommen.**
Ticket verlangt: mindestens 10 Zeichen, sonst «Die Begründung muss mindestens 10 Zeichen lang sein.»
App tut: schliesst das Dossier ab, ohne Meldung; im Verlauf steht «In Arbeit → Abgeschlossen (Sachbearbeitung): abcdefghi».
Schritte UI: 2026-005 öffnen, Neuer Status «Abgeschlossen», Begründung «abcdefghi», «Status ändern».
Schritte API: `POST /api/dossiers/2026-005/status` mit `{ "status": "Abgeschlossen", "grund": "abcdefghi" }` gibt 200 statt 422.
Ohne Grund und mit leerem Grund wurde im selben API-Test abgelehnt.

## Offene Fragen
Zu entscheiden von der Leiterin (Auftraggeberin des Tickets):
- Ist der Rückschritt In Arbeit → Offen erlaubt?
- Was gilt bei gleichem Status (z. B. In Arbeit → In Arbeit)?
- Zählen Leerzeichen zu den 10 Zeichen (am Rand oder ausschliesslich)?
- Braucht das Wieder-Öffnen eine Begründung?
- Welche Meldung gilt, wenn zwei Regeln verletzt sind (Sachbearbeitung, Abgeschlossen → Offen)?
- Soll der Verlauf in einer bestimmten Reihenfolge stehen?

## Nicht getestet
- Die offenen Fragen oben: keine Erwartung im Ticket.
- Reihenfolge der Verlaufseinträge.
- Gleichzeitige Änderungen, gefälschte Rollen-Cookies (Anmeldung ist nicht Teil des Tickets).
- Andere Browser als Chromium (Desktop Chrome).
- Der UI-Schritt mit 10 Zeichen läuft wegen Abweichung 1 nicht bis zum Ende; 10 Zeichen sind über die API geprüft.
