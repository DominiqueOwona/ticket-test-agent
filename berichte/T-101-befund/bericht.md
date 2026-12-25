# Testbericht T-101

## Ticket gelesen
- R1: Gezählt wird ab dem Tag nach der Zustellung.
- R2: Ein Ende am Samstag oder Sonntag rückt auf den nächsten Werktag.
- R3: 1.1., 2.1., 1.8., 25.12. und 26.12. zählen wie ein Sonntag.
- R4: Verschoben wird bis zu einem Werktag; das Ergebnis trägt «(verschoben)».
- R5: Erlaubt sind 1 bis 90 Tage, sonst erscheint die vorgegebene Meldung.

## Risiken
- R1 (hoch): Um einen Tag falsch gezählt, auch bei Monatswechsel, Schaltjahr oder Zeitumstellung; Termin verpasst.
- R2 (hoch): Wochenende nicht oder falsch verschoben; falsches Fristende.
- R3 (hoch): Ein Feiertag fehlt oder ein Nicht-Feiertag wird verschoben; im zweiten Fall könnte die Frist zu spät angezeigt werden.
- R4 (hoch): Bei aufeinanderfolgenden freien Tagen zu früh abgebrochen; Kennzeichen fehlt (mittel).
- R5 (mittel): Grenzen falsch, ungültige Eingabe liefert trotzdem ein Datum.

## Testfälle und Daten
Fristen zählen in Kalendertagen (aus R1 und R2 abgeleitet).

| Regel | Testfall | Daten (Zustellung + Tage) | Erwartung und Herleitung |
|---|---|---|---|
| R1 | 1 Tag | Mo 02.03.2026 + 1 | Di 03.03. |
| R1 | Monatswechsel | Mo 30.03.2026 + 3 | Do 02.04. |
| R1 | Schaltjahr | Mo 28.02.2028 + 1 | Di 29.02. |
| R1 | Sommer- und Winterzeit | Fr 27.03.2026 + 3, Fr 23.10.2026 + 3 | Mo 30.03., Mo 26.10. |
| R2 | Fr, Sa, So, Mo als Ende | Do 05.03. + 1; Fr 06.03.2026 + 1, 2, 3 | Fr 06.03. bleibt; Sa und So werden Mo 09.03. (verschoben); Mo 09.03. bleibt |
| R3 | 1. Januar | So 31.12.2028 + 1 | 1.1. und 2.1. frei: Mi 03.01.2029 (verschoben) |
| R3 | 2. Januar | Mo 01.01.2029 + 1 | 2.1. frei: Mi 03.01.2029 (verschoben) |
| R3 | 1. August | Mo 31.07.2028 + 1 | Mi 02.08. (verschoben) |
| R3 | 25. und 26. Dezember | Di 24.12.2030 + 1; Mo 25.12.2028 + 1 | Fr 27.12.2030; Mi 27.12.2028 (verschoben) |
| R3 | Kein Feiertag | Mi 23.12.2026 + 1; Do 30.04.2026 + 1 | Do 24.12., Fr 01.05. ohne Verschiebung |
| R4 | Feiertag und Wochenende | Do 24.12.2026 + 1; Mi 31.12.2025 + 1; Do 31.12.2026 + 1; Fr 31.07.2026 + 1 | Mo 28.12.2026; Mo 05.01.2026; Mo 04.01.2027; Mo 03.08.2026 (verschoben) |
| R5 | Gültige Grenzen | 1 (siehe R1), 2, 89, 90 | Datum: Mi 04.03., Mo 01.06., Di 02.06.2026 |
| R5 | Ungültig | 0, -1, 91, 1000, leer | Meldung, kein Datum |
| R5 | Korrektur nach Ablehnung | 91, danach 1 | Di 03.03.2026, keine Meldung mehr |
| R5 | Schnittstelle | 0 und 91 | 422 mit `fehler` |
| R4 | Schnittstelle | Do 24.12.2026 + 1 | `verschoben: true`, Ablauf 28.12.2026 |

## Ergebnis
Befehl: `npx playwright test`. 32 Tests, 29 bestanden, 3 rot.

## Abweichungen
Eine Abweichung, drei rote Tests: **Der 2. Januar wird nicht als Feiertag behandelt** (R3, R4).

Schritte: Unter «Frist berechnen» Zustelldatum und Tage eingeben, berechnen.

| Zustellung + Tage | Ticket verlangt | App tut |
|---|---|---|
| 01.01.2029 + 1 | 03.01.2029 (verschoben) | 02.01.2029, ohne Kennzeichen |
| 31.12.2028 + 1 | 03.01.2029 (verschoben) | 02.01.2029 (verschoben) |
| 31.12.2025 + 1 | 05.01.2026 (verschoben) | 02.01.2026 (verschoben) |

Folge: Die App zeigt ein Fristende an einem Feiertag, also früher als nach Ticket.

## Offene Fragen
An die fachlich Verantwortlichen (Auftraggeber des Tickets):
- Sind Dezimalzahlen wie 1,5 Tage abzulehnen, und mit welcher Meldung?
- Was soll bei fehlendem oder ungültigem Zustelldatum erscheinen?
- Muss ein früher berechnetes Ergebnis verschwinden, wenn die nächste Eingabe abgelehnt wird? Ein stehen gebliebenes Datum könnte falsch gelesen werden.
- Sind weitere Feiertage (zum Beispiel Karfreitag, Ostermontag) bewusst nicht enthalten?
- Darf das Zustelldatum in der Zukunft oder weit in der Vergangenheit liegen?

## Nicht getestet
- Dezimalzahlen, fehlendes Datum, altes Ergebnis nach Ablehnung: Verhalten im Ticket offen.
- Andere Browser als Chromium (nur dieser ist konfiguriert).
- Andere Zeitzonen und Spracheinstellungen.
- Schnittstelle: nur Stichproben (0, 91, eine Verschiebung).
- Die Rolle im Kopf: Das Ticket nennt keinen Einfluss auf die Fristberechnung.
