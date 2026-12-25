# Gegenprüfung T-101

Grundlage: Ticket, Oberflächenbeschreibung, Testcode und Playwright-Konfiguration. Es wurde kein Test ausgeführt; die Aussagen beruhen auf dem Lesen des Codes und auf nachgerechneten Daten.

## Mögliche Fehler

| Regel | Möglicher Fehler | bemerkt durch (Testtitel) oder LÜCKE |
|---|---|---|
| R1 | Zustelltag wird mitgezählt | «R1: 10 Tage» (erwartet 12.03.2026) |
| R1 | Gezählt werden nur Werktage statt Kalendertage | «R1: 10 Tage» |
| R1 | Zustellung am Wochenende wird vor dem Zählen auf Montag verschoben | **LÜCKE**: kein Zustelldatum ist ein Samstag oder Sonntag |
| R1/R3 | Feiertage innerhalb der Frist werden nicht mitgezählt (Wochenenden schon) | **LÜCKE**: In den Fällen mit Feiertag ergibt diese Fehlrechnung dasselbe Enddatum, die übrigen Zeiträume enthalten keinen Feiertag |
| R1 | Monats-, Jahres- oder Schaltjahrwechsel falsch | «R1: Schalttag», «R4: Neujahr Montag und Dienstag» |
| R1 | Datumsfehler über die Zeitumstellung | «R1: über die Umstellung auf Sommerzeit / Winterzeit», nur in passender Zeitzone (siehe Vorschlag 7) |
| R2 | Samstag oder Sonntag wird nicht verschoben | «R2: Samstag auf Montag», «R2: Sonntag auf Montag» |
| R2 | Freitag oder Montag wird fälschlich verschoben oder markiert | «R2: Freitag bleibt», «R2: Montag bleibt» |
| R3 | Einer der fünf Feiertage fehlt | 1.1.: «R3: 1. Januar»; 2.1.: «R3: 2. Januar»; 1.8.: beide Fälle «R3: 1. August»; 25.12.: «R3: 25. Dezember»; 26.12.: «R3: 26. Dezember» |
| R3 | 24.12. oder 31.12. gilt fälschlich als Feiertag | «R3: 24. / 31. Dezember ist kein Feiertag» |
| R3 | Weitere Feiertage (Karfreitag, Ostermontag, 1. Mai, Auffahrt, Pfingstmontag) gelten fälschlich | **LÜCKE**: keine Frist endet auf einem dieser Tage |
| R3 | Feiertag am Wochenende erzeugt einen Ersatzfeiertag am Montag | **LÜCKE** für 1.8., 25.12. und 26.12. (für Januar deckt «R4: Kette über den Jahreswechsel» den Fall teilweise ab) |
| R4 | Es wird nur einmal verschoben | «R4: Kette ...» |
| R4 | «(verschoben)» fehlt oder steht zu viel | alle Fälle in der Tabelle (exakter `toHaveText`) |
| R5 | Grenze um eins falsch (0, 1, 90, 91) | «R5: 0 Tage», «R1: 1 Tag», «R5: 90 Tage», «R5: 91 Tage» |
| R5 | Grenze wird als Text verglichen, z. B. 100 wird angenommen | **LÜCKE**: oberhalb von 90 wird nur 91 geprüft |
| R5 | Kommazahl ausserhalb des Bereichs oder leeres Feld wird angenommen | **LÜCKE** |
| R5 | Schnittstelle prüft die Grenzen nicht | «R5: Schnittstelle lehnt 0 / 91 Tage ab» |
| R5 | Fehlermeldung bleibt nach gültiger Eingabe stehen | «R5: nach einer Ablehnung ...» |

## Falsche Erwartungen
Keine. Die erwarteten Daten und Wochentage wurden nachgerechnet und folgen aus R1 bis R5.

## Vorschläge

1. Zustellung am Samstag: `2026-03-07` + 3 Tage, erwartet `Frist läuft ab am 10.03.2026` (ohne «verschoben»).
2. Feiertage innerhalb der Frist: `2026-12-23` + 5 Tage, erwartet `Frist läuft ab am 28.12.2026` (ohne «verschoben»).
3. Keine zusätzlichen Feiertage, jeweils ohne «verschoben»: `2026-04-02` + 1 → `03.04.2026`; `2026-04-03` + 3 → `06.04.2026`; `2026-04-30` + 1 → `01.05.2026`; `2026-05-13` + 1 → `14.05.2026`; `2026-05-22` + 3 → `25.05.2026`.
4. Feiertag am Wochenende ohne Ersatztag: `2026-07-31` + 1 → `03.08.2026 (verschoben)`; `2027-12-24` + 1 → `27.12.2027 (verschoben)`.
5. Weit über der Grenze: Zustellung `2026-03-02`, `tage = 100`, in der Oberfläche und an der Schnittstelle. Erwartet: Meldung «Die Frist muss zwischen 1 und 90 Tagen liegen.» (Schnittstelle: Status 422).
6. Ungültige Werte: `tage = 90.5` und `0.5`, erwartet dieselbe Meldung. Leeres Feld ebenfalls; hier ist die Erwartung eine Auslegung von «Sonst» in R5 und sollte als offene Frage vermerkt werden (ebenso `1.5`, das im Bereich liegt, aber keine ganze Zahl ist).
7. Zeitzone festlegen: `test.use({ timezoneId: 'Europe/Zurich' })`. Ohne diese Angabe können die beiden Zeitumstellungstests auf einem Rechner in UTC grün sein, obwohl der Browser-Code bei Sommerzeit falsch rechnet. Die Zeitzone des Servers lässt sich damit nicht steuern.
