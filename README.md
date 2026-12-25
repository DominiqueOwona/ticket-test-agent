# ticket-test-agent

Ein Agent liest ein Ticket, schreibt einen Playwright-Test in TypeScript, führt ihn aus und legt einen Bericht mit Belegen vor. Danach wird der Agent selbst geprüft: In der getesteten App stecken 32 absichtliche Fehler, die sich einzeln einschalten lassen. Gezählt wird, wie viele seine Tests bemerken und wie viele nicht.

Die Frage dahinter: **Woran misst man, ob ein Agent ein Ticket ausreichend getestet hat?** Ein grüner Test beantwortet sie nicht. Er kann auch grün sein, weil er nichts prüft.

Persönliches Projekt. Der Agent läuft mit [Claude Code](https://claude.com/claude-code).

## Ergebnis

| | Tests | Serie 1 (20 Fehler) | Serie 2 (12 Fehler) | Übersehen |
|---|---|---|---|---|
| Entwurf des Agenten | 114 | 20 | 7 | F25, F28, F29, F30, F32 |
| Nach der Gegenprüfung durch einen zweiten Agenten | 147 | 20 | 11 | F32 |

Einzelheiten pro Fehler: [Entwurf](auswertung/ergebnisse/entwurf.md), [Endfassung](auswertung/ergebnisse/endfassung.md).

- **Serie 1 war zu leicht.** Sie entstand zusammen mit der App und dem Agenten, also aus derselben Denkweise. Serie 2 baute darum ein getrennter Agent, der die Tests nicht kannte. Erst sie zeigte Lücken.
- **Die Gegenprüfung hat sich gelohnt.** Der zweite Agent sieht Ticket und Testcode, aber nicht die Begründungen des ersten. Vier von fünf Lücken waren danach geschlossen.
- **F32 bleibt übersehen und steht hier mit Absicht.** Der Fehler zeigt sich nur, wenn man einen Status ändert (T-103) und danach dieselbe Suche wiederholt (T-104). Der Agent arbeitet Ticket für Ticket. Sein [Bericht](berichte/T-104/bericht.md) nennt geänderte Status in der Suche unter «Nicht getestet». Hier braucht es einen Menschen oder einen eigenen Schritt für das Zusammenspiel der Tickets.

**Und wenn die App wirklich falsch ist?** Zweimal testete der Agent, ohne es zu wissen, eine fehlerhafte App (F03 und F13, ausgelost). Beide Male meldete er die richtige Abweichung und liess den Test rot, statt die Erwartung anzupassen: [Bericht zu F03](berichte/T-101-befund/bericht.md), [Bericht zu F13](berichte/T-103-befund/bericht.md).

## Ablauf

```
Ticket ──> Testautor ──> Gegenprüfer ──> Testautor ──> Nachkontrolle ──> tests/agent
           Entwurf       sucht Lücken    überarbeitet   durch ein Skript
```

1. [`agent/ablauf.ts`](agent/ablauf.ts) baut einen Arbeitsraum ausserhalb des Projekts. Darin liegen nur Ticket, Dokumentation, Skill und Playwright: kein Quellcode der App, kein Fehlerkatalog.
2. Der Skill [`ticket-testen`](.claude/skills/ticket-testen/SKILL.md) steuert zwei Subagenten, [`testautor`](.claude/agents/testautor.md) und [`gegenpruefer`](.claude/agents/gegenpruefer.md). Sie verständigen sich nur über Dateien.
3. Das Skript glaubt dem Bericht nicht. Es führt den Test selbst dreimal aus und prüft Typen, Regelabdeckung, verbotene Abkürzungen (`skip`, `only`, `waitForTimeout`) und die Vollständigkeit des Berichts. T-103 wurde so einmal wegen eines Typfehlers zurückgewiesen.
4. Fragen, die das Ticket offen lässt, stehen im Bericht unter «Offene Fragen». Der Agent soll nicht raten.

## Getestete App

«Fristenbuch», eine kleine erfundene Dossierverwaltung: Frist berechnen, Dossier erfassen, Status ändern, suchen. Die vier [Tickets](tickets) enthalten 19 Regeln. Fristen und Feiertage sind für die Übung erfunden und keine Rechtsauskunft. Die Rolle ist frei wählbar, eine Anmeldung gibt es nicht.

## Ausführen

Voraussetzung: Node.js ab 22.18.

```
npm ci
npx playwright install chromium

npm run app                 # App auf http://127.0.0.1:4173
npm test                    # Tests des Agenten gegen die korrekte App: grün
npm run fehler:nachweis     # jeder der 32 Fehler ist von aussen sichtbar
npm run auswertung          # zählt gefundene und übersehene Fehler (einige Minuten)
```

Gegenprobe von Hand, hier mit F05 (90 Tage werden abgelehnt). Der Lauf muss rot sein:

```
FEHLER=F05 npm test                      # Bash
$env:FEHLER='F05'; npm test              # PowerShell, danach: Remove-Item Env:FEHLER
```

Den Agenten starten (Claude Code installiert und angemeldet, verbraucht Kontingent):

```
npm run agent -- T-101                   # überschreibt Test und Bericht zu T-101
npm run agent -- T-101 --befund F04      # der Agent testet eine fehlerhafte App
```

## GitHub Actions

Die [Pipeline](.github/workflows/tests.yml) braucht keinen API-Schlüssel. Sie startet nicht den Agenten, sondern prüft seine Tests: Typen, Tests gegen die korrekte App, Nachweis aller Fehler, Auswertung. Findet die Auswertung andere Fehler als die eingecheckte, wird die Pipeline rot.

## Wie gemessen wird

- «Gefunden» heisst: Mit genau diesem Fehler wird ein Test **des zugehörigen Tickets** rot. Zufallstreffer aus anderen Tickets zählen nicht.
- Ohne Fehler muss die ganze Suite dreimal hintereinander grün sein. Sonst ist die Auswertung ungültig.
- Ein Startfehler bricht die Messung ab und zählt nie als «gefunden».
- Zu jedem Fehler gibt es einen eigenen [Nachweis](fehler/nachweis.spec.ts). Sonst liesse sich «übersehen» nicht von «wirkt gar nicht» unterscheiden.
- Beide Fehlerserien wurden eingecheckt, bevor mit ihnen gemessen wurde.

## Grenzen

- Vier Tickets, eine kleine App, ein Durchgang pro Ticket. 31 von 32 ist kein allgemeiner Wert, und ein neuer Durchgang kann anders ausfallen.
- Tickets, Dokumentation und Testdaten sind sauberer als im Alltag. Jedes Element hat eine Test-ID.
- Die Läufe in `berichte/` entstanden mit Subagenten innerhalb einer Claude-Code-Sitzung. Dass sie ihren Arbeitsraum nicht verlassen haben, wurde an den Protokollen geprüft, aber nicht technisch erzwungen. Der Weg über `npm run agent` ist bis zur Anmeldung geprüft, noch nicht von Anfang bis Ende.
- Geprüft wird nur mit Chromium.
