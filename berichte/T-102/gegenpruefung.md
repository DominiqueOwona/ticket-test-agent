# Gegenprüfung T-102

## Mögliche Fehler

Die Testtitel sind ohne den Vorsatz «T-102» angegeben. Die Prüfung beruht auf dem Lesen des Codes, der Test wurde dabei nicht ausgeführt.

| Regel | Möglicher Fehler | bemerkt durch (Testtitel) oder LÜCKE |
|---|---|---|
| R1 | Muster ohne Anker am Anfang oder Ende | «R1: Nummer abgelehnt (Jahr fünfstellig / Zusatz vorne / Zusatz hinten / Laufnummer vierstellig)», `neu-fehler` = Formatmeldung |
| R1 | Zu wenige Ziffern erlaubt | «R1: Nummer abgelehnt (Jahr dreistellig / Laufnummer zweistellig)» |
| R1 | Bindestrich fehlt, ist optional oder beliebiges Zeichen | «R1: Nummer abgelehnt (ohne Bindestrich / Schrägstrich)» |
| R1 | Buchstaben oder innere Leerzeichen erlaubt, leere Nummer angenommen | «R1: Nummer abgelehnt (Buchstaben im Jahr / in der Laufnummer / Leerzeichen innen / leer)» |
| R1 | Muster zu eng: nur Jahre 202x oder nur Laufnummern 00x | LÜCKE: gültig geprüft werden nur 2026-006 und 2025-001 |
| R1 | Prüfung nur in der Oberfläche | «R1: Schnittstelle lehnt ab (falsches Format)», Status 422 |
| R2 | Keine Prüfung auf Duplikate oder nur gegen den Ausgangsbestand | «R2: vorhandene Nummer wird abgelehnt …», «R2: soeben erfasste Nummer …» |
| R2 | Meldung mit fester oder ohne Nummer | dieselben zwei Tests (zwei verschiedene Nummern) |
| R2 | Duplikat überschreibt das bestehende Dossier | «R2: vorhandene Nummer …» (Titel der letzten Zeile), «R2: soeben erfasste Nummer …» (`erwarteZuoberst` nach Neuladen) |
| R2 | Eindeutigkeit nur unter offenen (nicht abgeschlossenen) Dossiers geprüft | LÜCKE: 2026-001 und 2026-006 haben beide den Status «Offen» |
| R3 | Grenzen um eins verschoben (2/3, 80/81) | «R3: Titel angenommen (3 Zeichen / 80 Zeichen)», «R3: Titel abgelehnt (2 Zeichen / 81 Zeichen)» |
| R3 | Kein Trimmen, nur einseitig oder erst nach der Längenprüfung | «R3: Titel abgelehnt (2 Zeichen plus Randleerzeichen / nur Leerzeichen)», «R3: Titel angenommen (80 Zeichen plus Randleerzeichen)» |
| R3 | Auch innere Leerzeichen werden nicht gezählt | LÜCKE: kein Grenzwerttitel enthält ein inneres Leerzeichen |
| R3 | Länge in Bytes statt Zeichen (Umlaute) | LÜCKE: alle Grenzwerttitel sind reines ASCII |
| R3 | Zu langer Titel wird abgeschnitten statt abgelehnt | «R3: Titel abgelehnt (81 Zeichen)» |
| R4 | Falscher Status | alle Tests mit `erwarteZuoberst` (`zeile-status` = «Offen») |
| R4 | Unten angehängt oder nach Nummer sortiert | «R4: neues Dossier steht zuoberst, auch mit tieferer Nummer …», «R4: … auch nach neuem Laden zuoberst» |
| R4 | Nur vor dem Ausgangsbestand eingefügt, aber nicht vor früher erfassten Dossiers | LÜCKE: kein Test erfasst zwei Dossiers erfolgreich nacheinander |
| R5 | Nur in der Anzeige, nicht gespeichert | «R5: Dossier ist nach neuem Laden und über die Schnittstelle vorhanden» |
| R5 | Abgelehnte Eingabe wird trotzdem gespeichert | `erwarteUnveraendert` in den Ablehnungstests |

## Falsche Erwartungen

Keine. Meldungen und Längen (3, 80, 81) stimmen mit dem Ticket überein.

Hinweis: `toHaveText` normalisiert Leerraum. Die Erwartung «Abc» bei der Eingabe «  Abc  » belegt deshalb nicht, dass der Titel ohne Randleerzeichen gespeichert wird. Das Ticket verlangt dies auch nicht ausdrücklich.

## Vorschläge

1. **R1, gültige Nummer ausserhalb des üblichen Bereichs:** Nummer `1999-123`, Titel `Altes Baugesuch` erfassen. Erwartet: kein Formatfehler, 6 Zeilen, zuoberst `1999-123`, «Offen».
2. **R2, Duplikat eines abgeschlossenen Dossiers:** Nummer `2026-003`, Titel `Anderer Titel`. Erwartet: «Die Nummer 2026-003 ist bereits vergeben.», nach Neuladen weiterhin 5 Zeilen, Zeile 2026-003 mit Titel «Einsprache Parkplatz» und Status «Abgeschlossen».
3. **R3, innere Leerzeichen zählen:** Nummer `2026-006`, Titel `A c` (3 Zeichen). Erwartet: angenommen. Titel `'x'.repeat(40) + ' ' + 'x'.repeat(40)` (81 Zeichen). Erwartet: «Der Titel muss 3 bis 80 Zeichen lang sein.»
4. **R3, Umlaute:** Titel `'ü'.repeat(80)`. Erwartet: angenommen und vollständig angezeigt. Titel `Ää` (2 Zeichen). Erwartet: «Der Titel muss 3 bis 80 Zeichen lang sein.»
5. **R4, zwei neue Dossiers:** Zuerst `2026-006` / `Erstes Dossier`, 6 Zeilen abwarten, dann `2025-001` / `Zweites Dossier`. Erwartet nach Neuladen: `zeile-nummer` = `2025-001, 2026-006, 2026-005, 2026-004, 2026-003, 2026-002, 2026-001`.
