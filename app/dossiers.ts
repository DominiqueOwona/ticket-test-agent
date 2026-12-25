import { fehlerAktiv } from '../fehler/katalog.ts';
import { Ablehnung } from './fristen.ts';

export const STATUS = ['Offen', 'In Arbeit', 'Abgeschlossen'] as const;
export type Status = (typeof STATUS)[number];
export type Rolle = 'Sachbearbeitung' | 'Leitung';

export interface Eintrag { von: Status; nach: Status; rolle: Rolle; grund: string }
export interface Dossier { nummer: string; titel: string; status: Status; verlauf: Eintrag[] }

/** Datenbestand eines Browsers. Jeder Browser-Kontext erhält einen eigenen (siehe server.ts). */
export class Dossierablage {
  private dossiers: Dossier[] = [
    { nummer: '2026-005', titel: 'Mietzinserhöhung Bahnhofstrasse', status: 'In Arbeit', verlauf: [] },
    { nummer: '2026-004', titel: 'Überbauung Seestrasse', status: 'Offen', verlauf: [] },
    { nummer: '2026-003', titel: 'Einsprache Parkplatz', status: 'Abgeschlossen', verlauf: [] },
    { nummer: '2026-002', titel: 'Überprüfung Mietvertrag', status: 'In Arbeit', verlauf: [] },
    { nummer: '2026-001', titel: 'Baugesuch Lindenweg', status: 'Offen', verlauf: [] },
  ];
  /** Nur für F24: Nummern beim Start. */
  private readonly anfangsnummern = new Set(this.dossiers.map((d) => d.nummer));
  /** Nur für F32: gemerkte Trefferzahlen je Suche und Filter. */
  private readonly trefferzahlen = new Map<string, number>();
  /** Nur für F11: wird einmal angezeigt und ist danach weg. */
  private fluechtig: string | null = null;

  suchen(suche: string, status: string): { treffer: number; dossiers: Dossier[] } {
    const klein = (s: string): string =>
      fehlerAktiv('F17') ? s.replace(/[A-Z]/g, (z) => z.toLowerCase()) : s.toLowerCase();
    const begriff = klein(fehlerAktiv('F20') ? suche : suche.trim());
    const gefunden = this.dossiers.filter((d) => {
      const enthaelt = (s: string): boolean =>
        fehlerAktiv('F30') ? new RegExp(begriff).test(klein(s)) : klein(s).includes(begriff);
      const passtSuche = enthaelt(d.nummer) || enthaelt(d.titel);
      const filterIgnorieren = fehlerAktiv('F18') && begriff !== '';
      const passtStatus = status === '' || filterIgnorieren || d.status === status;
      if (fehlerAktiv('F31') && begriff !== '' && klein(d.nummer).includes(begriff)) return true;
      return passtSuche && passtStatus;
    });
    if (fehlerAktiv('F26')) gefunden.sort((a, b) => b.nummer.localeCompare(a.nummer));
    const antwort = { treffer: fehlerAktiv('F19') ? this.dossiers.length : gefunden.length, dossiers: gefunden };
    if (fehlerAktiv('F32')) {
      const schluessel = JSON.stringify([begriff, status]);
      antwort.treffer = this.trefferzahlen.get(schluessel) ?? antwort.treffer;
      this.trefferzahlen.set(schluessel, antwort.treffer);
    }
    if (this.fluechtig !== null) {
      this.dossiers = this.dossiers.filter((d) => d.nummer !== this.fluechtig);
      this.fluechtig = null;
    }
    return antwort;
  }

  holen(nummer: string): Dossier | undefined {
    return this.dossiers.find((d) => d.nummer === nummer);
  }

  erfassen(nummer: unknown, titel: unknown): Dossier {
    const format = fehlerAktiv('F06') ? /^\d{4}-\d{3}/ : /^\d{4}-\d{3}$/;
    if (typeof nummer !== 'string' || !format.test(nummer)) {
      throw new Ablehnung('Die Nummer muss das Format JJJJ-NNN haben.');
    }
    const vergeben = fehlerAktiv('F24') ? this.anfangsnummern.has(nummer) : this.holen(nummer) !== undefined;
    if (!fehlerAktiv('F07') && vergeben) {
      throw new Ablehnung(`Die Nummer ${nummer} ist bereits vergeben.`);
    }
    const text = typeof titel === 'string' ? titel : '';
    const gezaehlt = fehlerAktiv('F08') ? text : text.trim();
    const laenge = fehlerAktiv('F25') ? Buffer.byteLength(gezaehlt, 'utf8') : gezaehlt.length;
    if (laenge < 3 || laenge > (fehlerAktiv('F09') ? 81 : 80)) {
      throw new Ablehnung('Der Titel muss 3 bis 80 Zeichen lang sein.');
    }
    const neu: Dossier = { nummer, titel: text.trim(), status: 'Offen', verlauf: [] };
    if (fehlerAktiv('F10')) this.dossiers.push(neu);
    else this.dossiers.unshift(neu);
    if (fehlerAktiv('F11')) this.fluechtig = nummer;
    this.trefferzahlen.clear();
    return neu;
  }

  statusAendern(dossier: Dossier, nach: unknown, grund: unknown, rolle: Rolle): Dossier {
    const ziel = STATUS.find((s) => s === nach);
    if (!ziel) throw new Ablehnung('Unbekannter Status.');
    const text = typeof grund === 'string' ? grund.trim() : '';
    const eintrag: Eintrag = { von: dossier.status, nach: ziel, rolle, grund: fehlerAktiv('F15') ? '' : text };
    try {
      const schonOffenGewesen = dossier.verlauf.some((v) => v.von === 'Abgeschlossen');
      this.uebergangPruefen(dossier.status, ziel, text, rolle, fehlerAktiv('F28') && schonOffenGewesen);
    } catch (e) {
      if (fehlerAktiv('F16')) dossier.verlauf.push(eintrag);
      if (fehlerAktiv('F29')) dossier.verlauf.pop();
      throw e;
    }
    dossier.status = ziel;
    dossier.verlauf.push(eintrag);
    return dossier;
  }

  private uebergangPruefen(von: Status, nach: Status, grund: string, rolle: Rolle, ohneGrund: boolean): void {
    const wiedereroeffnen = von === 'Abgeschlossen' && nach === 'In Arbeit';
    const erlaubt =
      (von === 'Offen' && nach === 'In Arbeit') ||
      (von === 'In Arbeit' && nach === 'Abgeschlossen') ||
      (fehlerAktiv('F12') && von === 'Offen' && nach === 'Abgeschlossen') ||
      (fehlerAktiv('F27') && von === 'Abgeschlossen' && nach === 'Offen' && rolle === 'Leitung') ||
      wiedereroeffnen;
    if (!erlaubt) throw new Ablehnung(`Der Wechsel von «${von}» zu «${nach}» ist nicht erlaubt.`);
    if (wiedereroeffnen && rolle !== 'Leitung' && !fehlerAktiv('F14')) {
      throw new Ablehnung('Nur die Leitung darf ein Dossier wieder öffnen.');
    }
    if (nach === 'Abgeschlossen' && !ohneGrund && grund.length < (fehlerAktiv('F13') ? 1 : 10)) {
      throw new Ablehnung('Die Begründung muss mindestens 10 Zeichen lang sein.');
    }
  }
}
