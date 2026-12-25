# Gegenprüfung T-103

## Mögliche Fehler

| Regel | Möglicher Fehler | bemerkt durch (Testtitel) oder LÜCKE |
|---|---|---|
| R1 | Offen → Abgeschlossen erlaubt | «Offen → Abgeschlossen wird in der Oberfläche abgelehnt» und «… von der Schnittstelle abgelehnt, auch für die Leitung» (422, Meldung, Dossier unverändert) |
| R1 | Abgeschlossen → Offen erlaubt | «Abgeschlossen → Offen überspringt einen Schritt und wird abgelehnt» |
| R1 | Rückschritt In Arbeit → Offen erlaubt | LÜCKE |
| R1 | Wechsel auf denselben Status angenommen (mit Verlaufseintrag) | LÜCKE |
| R1 | Unbekannter Status an der Schnittstelle angenommen | LÜCKE |
| R1 | Erlaubter Weg blockiert | «Offen → In Arbeit → Abgeschlossen ist in der Oberfläche möglich» |
| R2 | Grenze falsch (9 angenommen oder 10 abgelehnt) | R2-Tests «9 Zeichen» und «genau 10 Zeichen» (Oberfläche und Schnittstelle) |
| R2 | Prüfung nur in der Oberfläche | «Abschliessen mit Begründung … wird von der Schnittstelle abgelehnt» |
| R2 | Schnittstelle prüft nur, wenn das Feld `grund` mitgeschickt wird | LÜCKE (`setze` schickt `grund` immer mit) |
| R2 | 10 Leerzeichen gelten als Begründung | LÜCKE (Ticket sagt nicht, ob Leerzeichen zählen) |
| R2 | Mindestlänge gilt nur beim ersten Abschliessen (alte Begründung wird mitgezählt) | LÜCKE |
| R2 | Mindestlänge auch bei Offen → In Arbeit verlangt | «Offen → In Arbeit → Abgeschlossen …», R4 Schnittstelle |
| R2 | Mindestlänge auch beim Wiederöffnen verlangt | LÜCKE (alle Wiederöffnungen haben eine lange Begründung) |
| R3 | Sachbearbeitung darf wieder öffnen | beide Tests «Sachbearbeitung darf … nicht wieder öffnen» |
| R3 | Leitung darf nicht wieder öffnen | «Leitung öffnet in der Oberfläche wieder» und «… an der Schnittstelle wieder» |
| R3 | Rolle bleibt nach Rückwechsel «Leitung» | «nach Rollenwechsel zurück zur Sachbearbeitung …» |
| R3 | Sperre nur für den Wert «Sachbearbeitung»; unbekannter Cookie-Wert darf wieder öffnen | LÜCKE |
| R4 | Eintrag fehlt, wird überschrieben oder doppelt geschrieben | R4 Schnittstelle (`toHaveLength(vorher + 3)`), R4 Oberfläche (`toHaveCount(1)`) |
| R4 | Falscher alter/neuer Status, Rolle oder Begründung | beide R4-Tests |
| R4 | Begründung bei Offen → In Arbeit wird verworfen | LÜCKE (dort nur mit leerer Begründung getestet) |
| R4 | Oberfläche zeigt Einträge ohne Begründung nicht an | LÜCKE (R4 Oberfläche prüft nur Einträge mit Begründung) |
| R5 | Abgelehnte Änderung ändert Status oder Verlauf | `erwarteAblehnung` (Vergleich des ganzen Dossiers), R5-Tests |
| R5 | Liste zeigt nach Ablehnung neuen Status | R5-Tests (`zeile-status` nach Neuladen) |

## Falsche Erwartungen

Keine. Meldungstexte stimmen mit dem Ticket überein, die Dossiernummern und Ausgangsstatus mit den Testdaten. Die Längen stimmen (`GRUND` 22, `ZEHN` 10, `NEUN` 9 Zeichen).

Grün aus falschem Grund: In den R5-Tests stammt `anzahl` aus der Oberfläche selbst (`count()` wartet nicht). Zeigt sie den Verlauf gar nicht oder unvollständig an, bleiben die Vergleiche trotzdem grün (siehe Vorschlag 11).

## Vorschläge

1. Rückschritt: `POST /api/dossiers/2026-005/status` mit `{status: 'Offen', grund: 'Verfahren ist erledigt'}`, je als Sachbearbeitung und Leitung. Erwartet: 422, «Der Wechsel von «In Arbeit» zu «Offen» ist nicht erlaubt.», Dossier unverändert.
2. Gleicher Status: 2026-004 → `Offen`, 2026-005 → `In Arbeit`, 2026-003 → `Abgeschlossen` (Leitung, Begründung `Verfahren ist erledigt`). Erwartet: 422, Dossier samt Verlauf unverändert; bei 2026-004 Meldung «Der Wechsel von «Offen» zu «Offen» ist nicht erlaubt.» (aus R1 abgeleitet).
3. Unbekannter Status: 2026-005 → `{status: 'Archiviert', grund: 'Verfahren ist erledigt'}`. Erwartet: 422, Dossier unverändert (Meldungstext nicht festlegen).
4. Feld fehlt: `POST /api/dossiers/2026-005/status` mit `{status: 'Abgeschlossen'}` ohne `grund`. Erwartet: 422, «Die Begründung muss mindestens 10 Zeichen lang sein.», Dossier unverändert.
5. Leerzeichen: 2026-005 → `Abgeschlossen` mit 10 Leerzeichen. Erwartet nach dem Zweck von R2: 422 mit derselben Meldung. Als offene Frage an die Leitung im Bericht festhalten, da das Ticket dazu schweigt.
6. Zweites Abschliessen: 2026-005 mit `Verfahren ist erledigt` abschliessen, als Leitung mit `Neue Unterlagen eingetroffen` öffnen, dann mit `abcdefghi` abschliessen. Erwartet: 422, Längenmeldung, Status bleibt «In Arbeit».
7. Wiederöffnen ohne Begründung: als Leitung 2026-003 → `In Arbeit` mit `''`. Erwartet: Erfolg, Status «In Arbeit», Eintrag `{von: 'Abgeschlossen', nach: 'In Arbeit', rolle: 'Leitung', grund: ''}`.
8. Unbekannte Rolle: Cookie `rolle=Admin` setzen (`page.context().addCookies`), 2026-003 → `In Arbeit` mit `Verfahren ist erledigt`. Erwartet: 422, «Nur die Leitung darf ein Dossier wieder öffnen.», Dossier unverändert. Zusätzlich derselbe Aufruf ohne Rollen-Cookie (Fixture `request`, ohne Seitenaufruf), gleiche Erwartung.
9. Begründung beim ersten Schritt: 2026-004 → `In Arbeit` mit `Akten sind da`. Erwartet: Verlaufseintrag `{von: 'Offen', nach: 'In Arbeit', rolle: 'Sachbearbeitung', grund: 'Akten sind da'}`.
10. Verlauf ohne Begründung in der Oberfläche: 2026-004 öffnen, auf «In Arbeit» mit leerer Begründung. Erwartet: genau ein neuer `verlauf-eintrag` mit `Offen → In Arbeit (Sachbearbeitung)`.
11. R5 schärfen: statt `count()` `await expect(page.getByTestId('verlauf-eintrag')).toHaveCount(vorher.verlauf.length)` verwenden, und zwar für ein Dossier mit mindestens einem Eintrag (vorher 2026-005 abschliessen, dann als Sachbearbeitung das Wiederöffnen versuchen: Anzahl bleibt gleich, Status bleibt «Abgeschlossen»).
