import { fehlerAktiv } from '../fehler/katalog.ts';

/** Fachliche Ablehnung: Die Meldung wird dem Benutzer angezeigt. */
export class Ablehnung extends Error {}

const FEIERTAGE = ['01-01', '01-02', '08-01', '12-25', '12-26'];

const alsText = (d: Date): string => d.toISOString().slice(0, 10);
const plusTage = (d: Date, tage: number): Date => new Date(d.getTime() + tage * 86_400_000);

function istWochenende(d: Date): boolean {
  if (d.getUTCDay() === 0) return !fehlerAktiv('F02');
  return d.getUTCDay() === 6;
}

function istFeiertag(d: Date): boolean {
  const tag = alsText(d).slice(5);
  if (fehlerAktiv('F03') && tag === '01-02') return false;
  return FEIERTAGE.includes(tag);
}

export function fristBerechnen(zustellung: unknown, tage: unknown): { ablauf: string; verschoben: boolean } {
  // Alles in UTC: Sommer- und Winterzeit können das Datum so nicht verschieben.
  const start = typeof zustellung === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(zustellung)
    ? new Date(`${zustellung}T00:00:00Z`)
    : new Date(NaN);
  if (Number.isNaN(start.getTime()) || alsText(start) !== zustellung) {
    throw new Ablehnung('Bitte ein gültiges Zustelldatum angeben.');
  }
  const maximum = fehlerAktiv('F05') ? 89 : 90;
  if (typeof tage !== 'number' || !Number.isInteger(tage) || tage < 1 || tage > maximum) {
    throw new Ablehnung('Die Frist muss zwischen 1 und 90 Tagen liegen.');
  }

  const istFrei = (d: Date): boolean =>
    istWochenende(d) || (istFeiertag(d) && !(fehlerAktiv('F21') && d.getUTCFullYear() !== start.getUTCFullYear()));

  let beginn = start;
  if (fehlerAktiv('F23')) {
    while (istFrei(beginn)) beginn = plusTage(beginn, 1);
  }
  const regulaer = plusTage(beginn, fehlerAktiv('F01') ? tage - 1 : tage);
  let ende = regulaer;
  if (fehlerAktiv('F04')) {
    while (istWochenende(ende)) ende = plusTage(ende, 1);
    while (istFeiertag(ende)) ende = plusTage(ende, 1);
  } else {
    while (istFrei(ende)) ende = plusTage(ende, 1);
  }
  const verschoben = fehlerAktiv('F22') ? istWochenende(regulaer) : ende.getTime() !== regulaer.getTime();
  return { ablauf: alsText(ende), verschoben };
}
