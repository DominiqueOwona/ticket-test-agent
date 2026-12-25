# Auswertung: endfassung

**31 von 32 eingebauten Fehlern gefunden, 1 übersehen.** 147 Tests, ohne eingebauten Fehler dreimal vollständig grün.

| Ticket | Serie 1 gefunden | Serie 2 gefunden | Übersehen |
|---|---|---|---|
| T-101 | 5 von 5 | 3 von 3 | – |
| T-102 | 6 von 6 | 3 von 3 | – |
| T-103 | 5 von 5 | 3 von 3 | – |
| T-104 | 4 von 4 | 2 von 3 | F32 |

| Fehler | Ticket, Regel | Beschreibung | Ergebnis | Zuerst bemerkt durch |
|---|---|---|---|---|
| F01 | T-101 R1 | Der Tag der Zustellung wird mitgezählt | gefunden | T-101 R1: 1 Tag: Folgetag (2026-03-02 + 1) |
| F02 | T-101 R2 | Samstag wird verschoben, Sonntag nicht | gefunden | T-101 R2: Samstag auf Montag (2026-03-02 + 5) |
| F03 | T-101 R3 | Der 2. Januar fehlt in der Feiertagsliste | gefunden | T-101 R3: 1. Januar (Donnerstag), danach 2. Januar und Wochenende (2025-12-31 + 1) |
| F04 | T-101 R4 | Nach einem Feiertag wird das Wochenende nicht erneut geprüft | gefunden | T-101 R3: 1. Januar (Donnerstag), danach 2. Januar und Wochenende (2025-12-31 + 1) |
| F05 | T-101 R5 | 90 Tage werden abgelehnt (Grenzwert) | gefunden | T-101 R5: 90 Tage sind erlaubt (2026-03-03 + 90) |
| F06 | T-102 R1 | Zusätzliche Zeichen nach der Nummer werden akzeptiert | gefunden | T-102 R1: Nummer abgelehnt (Laufnummer vierstellig) |
| F07 | T-102 R2 | Eine Nummer kann doppelt vergeben werden | gefunden | T-102 R2: Nummer eines abgeschlossenen Dossiers ist vergeben |
| F08 | T-102 R3 | Leerzeichen am Rand zählen zur Titellänge | gefunden | T-102 R3: Titel angenommen (80 Zeichen plus Randleerzeichen) |
| F09 | T-102 R3 | Ein Titel mit 81 Zeichen wird akzeptiert (Grenzwert) | gefunden | T-102 R3: Titel abgelehnt (81 Zeichen) |
| F10 | T-102 R4 | Neue Dossiers stehen am Ende statt zuoberst | gefunden | T-102 R1: gültige Nummer im Format JJJJ-NNN wird angenommen |
| F11 | T-102 R5 | Das neue Dossier ist nach dem Neuladen verschwunden | gefunden | T-102 R2: soeben erfasste Nummer ist beim zweiten Mal vergeben |
| F12 | T-103 R1 | Offen kann direkt abgeschlossen werden | gefunden | T-103 R1: Offen → Abgeschlossen wird in der Oberfläche abgelehnt |
| F13 | T-103 R2 | Eine Begründung unter 10 Zeichen genügt | gefunden | T-103 R2: auch das zweite Abschliessen braucht 10 Zeichen |
| F14 | T-103 R3 | Die Schnittstelle prüft die Rolle beim Wiedereröffnen nicht | gefunden | T-103 R3: Sachbearbeitung darf an der Schnittstelle nicht wieder öffnen |
| F15 | T-103 R4 | Die Begründung fehlt im Verlauf | gefunden | T-103 R4: Begründung beim Schritt Offen → In Arbeit steht im Verlauf |
| F16 | T-103 R5 | Abgelehnte Änderungen erscheinen trotzdem im Verlauf | gefunden | T-103 R1: Offen → Abgeschlossen wird von der Schnittstelle abgelehnt, auch für die Leitung |
| F17 | T-104 R1 | Gross-/Kleinschreibung wird bei Umlauten beachtet | gefunden | T-104 R1: kleiner Umlaut findet grossen («über») |
| F18 | T-104 R2 | Bei einer Suche wird der Statusfilter ignoriert | gefunden | T-104 R2: Suche «strasse» mit Status Offen |
| F19 | T-104 R3 | Die Trefferzahl zeigt alle Dossiers statt der gefundenen | gefunden | T-104 R1: Teil der Nummer («004») |
| F20 | T-104 R4 | Leerzeichen am Rand der Suche werden nicht entfernt | gefunden | T-104 R4: Leerzeichen am Anfang («   Parkplatz») |
| F21 | T-101 R3 | Feiertage im Folgejahr der Zustellung werden nicht erkannt | gefunden | T-101 R3: 1. Januar (Donnerstag), danach 2. Januar und Wochenende (2025-12-31 + 1) |
| F22 | T-101 R4 | Eine Verschiebung wegen eines Feiertags unter der Woche wird nicht gekennzeichnet | gefunden | T-101 R3: 1. Januar (Donnerstag), danach 2. Januar und Wochenende (2025-12-31 + 1) |
| F23 | T-101 R1 | Bei Zustellung an einem arbeitsfreien Tag beginnt die Zählung zu spät | gefunden | T-101 R1: Zustellung am Samstag wird nicht vorgeschoben (2026-03-07 + 3) |
| F24 | T-102 R2 | Eine neu erfasste Nummer kann ein zweites Mal vergeben werden | gefunden | T-102 R2: soeben erfasste Nummer ist beim zweiten Mal vergeben |
| F25 | T-102 R3 | Die Titellänge wird in Bytes gezählt, Umlaute zählen doppelt | gefunden | T-102 R3: Titel angenommen (80 Umlaute) |
| F26 | T-102 R4 | Ein neues Dossier mit tieferer Nummer steht nicht zuoberst | gefunden | T-102 R1: gültige Nummer mit älterem Jahr und anderer Laufnummer wird angenommen |
| F27 | T-103 R1 | Die Leitung kann ein abgeschlossenes Dossier direkt auf «Offen» setzen | gefunden | T-103 R1: Abgeschlossen → Offen überspringt einen Schritt und wird abgelehnt |
| F28 | T-103 R2 | Nach einem Wiedereröffnen lässt sich ohne genügende Begründung abschliessen | gefunden | T-103 R2: auch das zweite Abschliessen braucht 10 Zeichen |
| F29 | T-103 R5 | Eine abgelehnte Änderung löscht den letzten Eintrag im Verlauf | gefunden | T-103 R2: auch das zweite Abschliessen braucht 10 Zeichen |
| F30 | T-104 R1 | Sonderzeichen im Suchbegriff werden als Suchmuster gedeutet | gefunden | T-104 R1: Punkt ist kein Platzhalter («.») |
| F31 | T-104 R2 | Bei Treffern über die Nummer wirkt der Statusfilter nicht | gefunden | T-104 R2: Suche «002» mit Status Offen |
| F32 | T-104 R3 | Nach einer Statusänderung zeigt dieselbe Suche die alte Trefferzahl | **übersehen** |  |
