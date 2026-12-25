# Testbericht T-102

## Ticket gelesen
- R1: Nummer nur im Format JJJJ-NNN, sonst Meldung.
- R2: Jede Nummer nur einmal, sonst Meldung mit der eingegebenen Nummer.
- R3: Titel 3 bis 80 Zeichen, Randleerzeichen zählen nicht, sonst Meldung.
- R4: Neues Dossier hat Status «Offen» und steht zuoberst.
- R5: Das Dossier ist gespeichert.

## Risiken
- R1 (mittel): Falsche Nummern gelangen in den Bestand; Suche und Ablage werden unzuverlässig.
- R2 (hoch): Zwei Dossiers mit gleicher Nummer oder ein überschriebenes Dossier; Verwechslung und Datenverlust.
- R3 (tief bis mittel): Leere oder unbrauchbare Titel, oder gültige Titel werden abgewiesen.
- R4 (mittel): Falscher Status oder neues Dossier wird nicht gefunden und doppelt erfasst.
- R5 (hoch): Dossier geht verloren, obwohl es angezeigt wurde.

## Testfälle und Daten
Ausgangsbestand: 2026-005 bis 2026-001. Nach jeder Ablehnung wird neu geladen und der unveränderte Bestand geprüft.

| Regel | Testfall | Daten | Erwartung und Herleitung |
|---|---|---|---|
| R1 | gültig | 2026-006 | angenommen, Format erfüllt |
| R1 | gültig, älteres Jahr und andere Laufnummer | 1999-123 | angenommen, R1 verlangt nur JJJJ-NNN und schränkt das Jahr nicht ein |
| R1 | ungültig (12 Fälle) | leer, 202-006, 12026-006, 2026-06, 2026-0006, 2026006, 2026/006, ABCD-006, 2026-ABC, 2026-006a, a2026-006, «2026 -006» | Formatmeldung, nichts gespeichert |
| R2 | vorhandene Nummer | 2026-001 | Meldung mit 2026-001, alter Titel bleibt |
| R2 | Nummer eines abgeschlossenen Dossiers | 2026-003 | Meldung mit 2026-003 (R2 gilt für jeden Status), Titel und Status bleiben |
| R2 | zweimal erfasst | 2026-006 | beim zweiten Mal Meldung, erster Titel bleibt |
| R3 | Grenzen gültig | 3 und 80 Zeichen, je auch mit Randleerzeichen | angenommen, Randleerzeichen zählen nicht |
| R3 | Grenzen ungültig | leer, 2, 81 Zeichen, nur Leerzeichen, «  Ab  » | Titelmeldung, nichts gespeichert |
| R3 | innere Leerzeichen zählen | «A c» (3) gültig; 40 + Leerzeichen + 40 (81) ungültig | nur Randleerzeichen zählen nicht |
| R3 | Umlaute | 80 × «ü» gültig; «Ää» ungültig | Länge in Zeichen: 80 erlaubt, 2 zu kurz |
| R3 | Folge einer Ablehnung | 2026-006, «Ab», dann «Abc» | Nummer bleibt frei |
| R4 | tiefere Nummer als Bestand | 2025-001, auch nach Neuladen | zuoberst, «Offen» |
| R4 | zwei neue Dossiers nacheinander | 2026-006, dann 2025-001 | nach Neuladen: 2025-001, 2026-006, dann der Bestand; zuoberst «Offen» |
| R5 | Persistenz | 2026-006 | nach Neuladen und über `GET /api/dossiers/2026-006` vorhanden |
| R1 bis R3 | Schnittstelle | 2026-6; 2026-001; «  Ab  »; 81 Zeichen | 422 mit der Meldung aus dem Ticket, nichts gespeichert |

## Ergebnis
`npx playwright test` (Chromium): 39 Tests, 39 bestanden, 0 rot.

## Abweichungen
Keine gefunden.

## Offene Fragen
An die Fachverantwortung (Product Owner):
- Sollen Leerzeichen am Anfang oder Ende der Nummer entfernt oder abgelehnt werden?
- Soll der Titel ohne Randleerzeichen gespeichert werden? R3 regelt nur das Zählen.
- Welche Meldung gilt, wenn Nummer und Titel zugleich falsch sind?
- Ist jedes Jahr zulässig (0000, Zukunft) und die Laufnummer 000?
- Soll ein neues Dossier auch bei aktivem Filter oder aktiver Suche sichtbar sein?
- Zählt R2 auch bei gleichzeitigem Erfassen durch zwei Personen als zugesichert?

## Nicht getestet
- Die offenen Fragen oben (keine Erwartung im Ticket).
- Gleichzeitiges Erfassen derselben Nummer.
- Speicherung über den Browser-Kontext hinaus (Neustart der App): Jeder Kontext hat einen eigenen Datenbestand.
- Erfassen in der Rolle Leitung; das Ticket nennt nur die Sachbearbeitung.
- Titel mit Emojis oder kombinierten Zeichen (Zählweise offen) und HTML im Titel; an Sonderzeichen sind nur Umlaute geprüft.
- Gültige Eingaben direkt über `POST /api/dossiers`, andere Browser, Barrierefreiheit.

## Gegenprüfung
5 Vorschläge übernommen, 0 abgelehnt. Alle Erwartungen folgen aus dem Ticket.

| Nr. | Vorschlag | Entscheidung |
|---|---|---|
| 1 | R1: gültige Nummer 1999-123 | Übernommen: deckt ein zu enges Muster auf (nur 202x oder 00x). |
| 2 | R2: Duplikat eines abgeschlossenen Dossiers (2026-003) | Übernommen: bisher nur gegen Dossiers mit Status «Offen» geprüft. |
| 3 | R3: innere Leerzeichen, 3 und 81 Zeichen | Übernommen: R3 nimmt nur Randleerzeichen vom Zählen aus. |
| 4 | R3: Umlaute, 80 und 2 Zeichen | Übernommen: deckt eine Zählung in Bytes auf. |
| 5 | R4: zwei neue Dossiers nacheinander | Übernommen: die Reihenfolge unter neuen Dossiers war ungeprüft. |

Falsche Erwartungen: Die Gegenprüfung hat keine gefunden. Ihr Hinweis, dass `toHaveText` Leerraum normalisiert und damit das gespeicherte Trimmen nicht belegt, ändert nichts am Test: Das Ticket verlangt das nicht, die Frage steht unter «Offene Fragen».
