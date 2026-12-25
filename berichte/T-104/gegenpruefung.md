# Gegenprüfung T-104

Geprüft durch Lesen von Ticket, Oberflächenbeschreibung und `tests/T-104.spec.ts`. Es wurde kein Test ausgeführt.

## Mögliche Fehler

| Regel | Möglicher Fehler | bemerkt durch (Testtitel) oder LÜCKE |
|---|---|---|
| R1 | Suche nur im Titel, nicht in der Nummer | «R1: Teil der Nummer» (Zeilen und `1 Treffer`) |
| R1 | Suche nur in der Nummer, nicht im Titel | «R1: Wortteil mitten im Titel» |
| R1 | Nur Anfang oder ganzer Wert wird verglichen | «R1: Wortteil mitten im Titel», «R1: Titelende», «R1: Teil der Nummer mit Bindestrich» |
| R1 | Gross-/Kleinschreibung wird beachtet | «R1: klein geschrieben», «R1: gross geschrieben» |
| R1 | Umlaute werden nicht umgewandelt (nur ASCII) | «R1: kleiner Umlaut findet grossen», «R1: grosser Umlaut findet kleinen» |
| R1 | Suchbegriff wird als Muster (RegExp) ausgewertet | LÜCKE |
| R1 | Suchbegriff wird unkodiert an die Adresse gehängt, `&` oder `#` schneidet ihn ab | LÜCKE |
| R1 | Suche trifft auch andere Felder, zum Beispiel den Status | LÜCKE |
| R1 | Nummer und Titel werden zusammengehängt durchsucht | LÜCKE |
| R1 | Wörter werden einzeln gesucht und mit ODER verknüpft | LÜCKE |
| R1, R3 | Neu erfasste Dossiers werden nicht gefunden oder nicht mitgezählt | LÜCKE |
| R2 | Status wird ignoriert, sobald gesucht wird | «R2: Suche «strasse» mit Status Offen» |
| R2 | Suche wird ignoriert, sobald ein Status gewählt ist | «R2: Suche «strasse» mit Status In Arbeit» |
| R2 | ODER statt UND, auch nur für Nummer oder nur für Titel | «R2: Suche «002» mit Status Offen», «R2: Suche «strasse» mit Status Offen» |
| R2 | Ein Statuswert filtert falsch | die drei R2-Fälle ohne Suchbegriff |
| R2 | Früherer Status bleibt nach Wechsel auf «Alle» aktiv | «R2: Status zurück auf Alle behält nur die Suche» |
| R3 | Zahl zeigt den Gesamtbestand statt der Treffer | alle Fälle mit weniger als fünf Treffern (`toHaveText`) |
| R3 | Zahl fehlt beim ersten Laden und erscheint erst nach «Suchen» | LÜCKE (`beforeEach` prüft nur die fünf Zeilen) |
| R3 | Zahl steht unter der Liste | «R3: Zahl steht über der Liste» |
| R3 | Leermeldung fehlt | «R1: kein Treffer» |
| R3 | Leermeldung bleibt stehen oder erscheint trotz Treffern | «R3: Leermeldung verschwindet bei der nächsten Suche mit Treffern», `toBeHidden` in `erwarte` |
| R4 | Leerzeichen nur am Anfang oder nur am Ende entfernt | «R4: Leerzeichen am Ende», «R4: Leerzeichen am Anfang» |
| R4 | Nur ein einzelnes Leerzeichen wird entfernt | «R4: Leerzeichen am Anfang» (drei Leerzeichen) |
| R4 | Alle Leerzeichen werden aus dem Suchbegriff entfernt | «R4: Leerzeichen innen bleibt erhalten» |
| R4 | Nur die Oberfläche kürzt, die Schnittstelle nicht | «R4: Schnittstelle mit suche=«  Parkplatz  »» |
| R4 | Nur Leerzeichen ergibt keine Treffer | «R4: nur Leerzeichen gilt als leerer Suchbegriff» |

## Falsche Erwartungen

Keine. Die erwarteten Nummern und Trefferzahlen wurden gegen die fünf Testdossiers nachgerechnet und folgen aus R1 bis R4.

Ein Grün aus falschem Grund wurde bei den heutigen Fällen nicht gefunden: Die Suche mit fünf Treffern schränkt vorher ein, sodass nicht der Ausgangszustand geprüft wird.

## Vorschläge

1. **Zahl beim ersten Laden (R3).** Direkt nach `page.goto('/')`, ohne Suche: `treffer` hat den Text `5 Treffer`, `liste-leer` ist verborgen.
2. **Sonderzeichen wörtlich (R1).** Suche `.` mit Status Alle: erwartet `0 Treffer`, keine Zeile, «Keine Dossiers gefunden.» (weder Nummer noch Titel enthalten einen Punkt).
3. **Kodierung (R1).** Suche `strasse&x`, ebenso `strasse#x`: erwartet je `0 Treffer`. Wird der Begriff abgeschnitten, erscheinen 2026-004 und 2026-005.
4. **Nur Nummer und Titel (R1).** Suche `Arbeit` mit Status Alle: erwartet `0 Treffer`. Kein Titel enthält «arbeit», nur der Status «In Arbeit». Die Ausschliesslichkeit ist eine Auslegung von R1.
5. **Felder getrennt (R1).** Suche `004 Über` mit Status Alle: erwartet `0 Treffer` (weder Teil der Nummer noch Teil des Titels). Tiefe Priorität.
6. **Begriff als Ganzes (R1).** Suche `Baugesuch Parkplatz`: erwartet `0 Treffer`. Bei ODER-Verknüpfung erschienen 2026-001 und 2026-003.
7. **Neues Dossier (R1, R3).** Mit `neu-nummer` = `2026-006`, `neu-titel` = `Rekurs Gartenweg` erfassen (`neu-speichern`). Suche `gartenweg`: erwartet `1 Treffer`, nur 2026-006. Danach leere Suche: erwartet `6 Treffer`.
8. **Leermeldung über die Test-ID prüfen.** Im Zweig mit Treffern `getByTestId('liste-leer')` mit `toBeHidden()` statt `getByText(...)`. So fällt auch eine sichtbare Meldung mit abweichendem Wortlaut auf.
