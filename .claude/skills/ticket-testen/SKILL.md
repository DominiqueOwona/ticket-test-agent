---
name: ticket-testen
description: Testet ein Ticket aus tickets/ mit Playwright. Liest das Ticket, leitet Risiken und Testfälle ab, schreibt und startet den Test, lässt ihn gegenprüfen und schreibt einen Bericht mit Belegen. Verwenden bei «/ticket-testen T-101» oder «Teste Ticket T-101».
argument-hint: <Ticketnummer>
---

# Ticket testen

Ticket: $ARGUMENTS

Du steuerst den Ablauf. Die Arbeit machen zwei Subagenten, die sich nur über Dateien verständigen.

1. **Entwurf.** Starte den Subagenten `testautor` mit dem Auftrag «Entwurf für <Ticket>».
   Ergebnis: `tests/<Ticket>.spec.ts` und `berichte/<Ticket>/bericht.md`.
2. **Entwurf sichern.** Kopiere den Testcode unverändert nach `berichte/<Ticket>/entwurf.ts`.
3. **Gegenprüfung.** Starte den Subagenten `gegenpruefer` mit dem Auftrag «Prüfe den Test zu <Ticket>».
   Gib ihm keine Zusammenfassung und keine Begründungen mit: Er soll unvoreingenommen lesen.
   Ergebnis: `berichte/<Ticket>/gegenpruefung.md`.
4. **Überarbeitung.** Starte `testautor` noch einmal mit dem Auftrag «Überarbeitung für <Ticket> nach der Gegenprüfung».
5. **Abschluss.** Nenne in höchstens fünf Sätzen Ergebnis, Abweichungen und offene Fragen.

## Regeln für alle Schritte
- Massgebend ist das Ticket, nicht das Verhalten der App. Weicht die App ab, bleibt der Test rot, und die Abweichung steht im Bericht. **Nie die Erwartung an die App anpassen.**
- Nur in diesem Arbeitsordner lesen und schreiben. Den Quellcode der App nicht suchen: Getestet wird von aussen.
- Jedes Ergebnis im Bericht stammt aus einem Lauf, der wirklich stattgefunden hat.
