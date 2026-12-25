# Testbericht T-101

## Ticket gelesen
- R1: Die Zählung beginnt am Tag nach der Zustellung.
- R2: Endet die Frist am Samstag oder Sonntag, gilt der nächste Werktag.
- R3: 1.1., 2.1., 1.8., 25.12. und 26.12. zählen wie ein Sonntag.
- R4: Verschoben wird bis zu einem Werktag; das Ergebnis trägt «(verschoben)».
- R5: Zulässig sind 1 bis 90 Tage, sonst erscheint die vorgegebene Meldung.

## Risiken
- R1 (hoch): Ein Fehler um einen Tag (auch bei Schaltjahr oder Zeitumstellung) führt zu einer verpassten Frist.
- R2 (hoch): Die Frist wird nicht oder zu weit verschoben.
- R3 (hoch): Ein Feiertag fehlt, oder ein normaler Tag gilt als Feiertag (Frist scheinbar länger).
- R4 (hoch): Die Verschiebung endet nach einem Schritt auf einem weiteren freien Tag; die Kennzeichnung fehlt (mittel).
- R5 (mittel): Grenzen falsch, unsinnige Frist wird berechnet, oder ein altes Ergebnis bleibt neben der Fehlermeldung stehen.

## Testfälle und Daten
Erwartung in der Oberfläche: «Frist läuft ab am …», bei Verschiebung mit «(verschoben)» (v).

| Regel | Testfall | Daten | Erwartung und Herleitung |
|---|---|---|---|
| R1 | Folgetag | Mo 02.03.2026 + 1 | Di 03.03.2026 |
| R1 | 10 Tage | Mo 02.03.2026 + 10 | Do 12.03.2026 |
| R1 | Schalttag | Mo 28.02.2028 + 1 | Di 29.02.2028 |
| R1 | Sommerzeit | Fr 27.03.2026 + 4 | Di 31.03.2026 |
| R1 | Winterzeit | Fr 23.10.2026 + 3 | Mo 26.10.2026 |
| R1 | Zustellung am Samstag | Sa 07.03.2026 + 3 | Di 10.03.2026 |
| R2 | Freitag bleibt | Mo 02.03.2026 + 4 | Fr 06.03.2026 |
| R2 | Samstag | Mo 02.03.2026 + 5 | Sa, also Mo 09.03.2026 (v) |
| R2 | Sonntag | Mo 02.03.2026 + 6 | So, also Mo 09.03.2026 (v) |
| R2 | Montag bleibt | Mo 02.03.2026 + 7 | Mo 09.03.2026 |
| R3 | 1. Januar | Mi 31.12.2025 + 1 | Do 1.1., Fr 2.1., Wochenende: Mo 05.01.2026 (v) |
| R3 | 2. Januar | Do 01.01.2026 + 1 | Fr 2.1.: Mo 05.01.2026 (v) |
| R3 | 1. August, Dienstag | Mo 31.07.2028 + 1 | Mi 02.08.2028 (v) |
| R3 | 1. August, Freitag | Do 31.07.2025 + 1 | Mo 04.08.2025 (v) |
| R3 | 25. Dezember | Do 24.12.2026 + 1 | Fr 25.12., Wochenende: Mo 28.12.2026 (v) |
| R3 | 26. Dezember | Do 25.12.2025 + 1 | Fr 26.12.: Mo 29.12.2025 (v) |
| R3 | Kein Feiertag | Mi 23.12.2026 + 1; Mi 30.12.2026 + 1 | Do 24.12.2026; Do 31.12.2026 |
| R3 | Feiertage innerhalb der Frist | Mi 23.12.2026 + 5 | Mo 28.12.2026 |
| R3 | Karfreitag nicht in der Liste | Do 02.04.2026 + 1 | Fr 03.04.2026 |
| R3 | Ostermontag nicht in der Liste | Fr 03.04.2026 + 3 | Mo 06.04.2026 |
| R3 | 1. Mai nicht in der Liste | Do 30.04.2026 + 1 | Fr 01.05.2026 |
| R3 | Auffahrt nicht in der Liste | Mi 13.05.2026 + 1 | Do 14.05.2026 |
| R3 | Pfingstmontag nicht in der Liste | Fr 22.05.2026 + 3 | Mo 25.05.2026 |
| R3 | 1.8. am Samstag, kein Ersatztag | Fr 31.07.2026 + 1 | Mo 03.08.2026 (v) |
| R3 | 25./26.12. am Wochenende, kein Ersatztag | Fr 24.12.2027 + 1 | Mo 27.12.2027 (v) |
| R4 | Zwei Feiertage in Folge | Fr 22.12.2028 + 3 | Mo 25.12., Di 26.12.: Mi 27.12.2028 (v) |
| R4 | Wochenende und Feiertage | Fr 22.12.2028 + 1 | Sa bis Di frei: Mi 27.12.2028 (v) |
| R4 | Jahreswechsel | Do 31.12.2026 + 1 | Fr 1.1. bis So frei: Mo 04.01.2027 (v) |
| R4 | Neujahr | Fr 29.12.2028 + 3 | Mo 1.1., Di 2.1.: Mi 03.01.2029 (v) |
| R5 | 90 Tage | Di 03.03.2026 + 90 | Mo 01.06.2026 |
| R5 | 89 Tage | Di 03.03.2026 + 89 | So 31.05., also Mo 01.06.2026 (v) |
| R5 | Ungültig | Mo 02.03.2026 + 0, -1, 91, 100, 0.5, 90.5 | Meldung, kein Ergebnis (alle ausserhalb 1 bis 90) |
| R5 | Gültig nach Ablehnung | + 91, dann + 10 | 12.03.2026, keine Meldung |
| R5 | Ablehnung nach Ergebnis | + 10, dann + 91 | Meldung; altes Ergebnis nur protokolliert |
| R5 | Schnittstelle | + 0, + 91, + 100 | Status 422 mit `fehler` |
| R2 | Schnittstelle | Mo 02.03.2026 + 5 | 09.03.2026, `verschoben: true` |

## Ergebnis
- Befehl: `npx playwright test`
- Tests: 44, bestanden: 44, rot: 0.
- Zeitzone des Browsers im Test: Europe/Zurich.

## Abweichungen
Keine gefunden.

## Offene Fragen
Zu entscheiden durch die fachlich verantwortliche Person (Product Owner).
- Was soll bei leerem Zustelldatum oder leerer Frist erscheinen?
- Wie sind Dezimalzahlen innerhalb des Bereichs (z. B. 1,5 Tage) zu behandeln?
- Muss das alte Ergebnis bei einer abgelehnten Eingabe verschwinden? Im Lauf war `frist-ergebnis` danach leer; das Ticket verlangt dazu nichts.
- Soll die Feiertagsliste um weitere (auch kantonale) Feiertage ergänzt werden? Getestet ist die Aufzählung in R3.
- Sind Zustellungen am Wochenende, am Feiertag oder in der Zukunft zulässig?
- In welchem Format liefert die Schnittstelle `ablauf`? Die Dokumentation legt es nicht fest; der Test lässt JJJJ-MM-TT und TT.MM.JJJJ zu.

## Nicht getestet
- Leeres Feld, leeres Datum und nicht ganze Zahlen innerhalb des Bereichs: Verhalten nicht festgelegt (siehe offene Fragen).
- Kantonale Feiertage und Dezimalzahlen an der Schnittstelle.
- Zeitzone des Servers: aus dem Test nicht steuerbar.
- Ungültige Anfragen an die Schnittstelle (fehlende Felder, falsches Datum): nicht festgelegt.
- Andere Browser als Chromium (Desktop Chrome) und andere Browser-Zeitzonen als Europe/Zurich: nicht konfiguriert.
- Nicht jeder Wert von 1 bis 90 und nicht jedes Jahr: Auswahl über Grenzwerte und typische Fälle.

## Gegenprüfung
| Vorschlag | Entscheidung | Begründung |
|---|---|---|
| 1 Zustellung am Samstag | übernommen | Folgt aus R1 und R2. |
| 2 Feiertage innerhalb der Frist | übernommen | R2 und R3 betreffen nur den letzten Tag. |
| 3 Keine zusätzlichen Feiertage | übernommen | R3 zählt die Feiertage auf; eine Erweiterung bleibt offene Frage. |
| 4 Kein Ersatzfeiertag | übernommen | R3 nennt nur Daten, keinen Ersatztag. |
| 5 100 Tage, Oberfläche und Schnittstelle | übernommen | R5, «sonst». |
| 6a 90.5 und 0.5 | übernommen | Beide liegen ausserhalb von 1 bis 90. |
| 6b Leeres Feld | abgelehnt | Die Erwartung wäre eine Auslegung; als offene Frage geführt, ebenso 1,5. |
| 7 Zeitzone Europe/Zurich | übernommen | Sonst könnten die Zeitumstellungsfälle Fehler übersehen. |

Die in der Tabelle der Gegenprüfung genannten Lücken sind durch die Vorschläge 1 bis 6a abgedeckt, ausser dem leeren Feld.
