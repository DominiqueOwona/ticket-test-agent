// Dünne Oberfläche: Alle Fachregeln liegen auf dem Server.
const $ = (auswahl) => document.querySelector(auswahl);
const feld = (id) => $(`[data-testid="${id}"]`);
let offenesDossier = null;

async function ruf(weg, daten) {
  const antwort = await fetch(weg, daten && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten),
  });
  const inhalt = await antwort.json();
  if (!antwort.ok) throw new Error(inhalt.fehler);
  return inhalt;
}

function element(name, text, testid) {
  const e = document.createElement(name);
  e.textContent = text;
  if (testid) e.dataset.testid = testid;
  return e;
}

async function listeLaden() {
  const f = new FormData($('#such-form'));
  const { treffer, dossiers } = await ruf(`/api/dossiers?${new URLSearchParams(f)}`);
  feld('treffer').textContent = `${treffer} Treffer`;
  $('#leer').hidden = dossiers.length > 0;
  $('#liste').replaceChildren(...dossiers.map((d) => {
    const zeile = document.createElement('tr');
    zeile.dataset.testid = 'dossier-zeile';
    const zelle = document.createElement('td');
    const knopf = element('button', 'Öffnen', `oeffnen-${d.nummer}`);
    knopf.type = 'button';
    knopf.onclick = async () => { feld('status-fehler').textContent = ''; zeigen(await ruf(`/api/dossiers/${d.nummer}`)); };
    zelle.append(knopf);
    zeile.append(element('td', d.nummer, 'zeile-nummer'), element('td', d.titel, 'zeile-titel'),
      element('td', d.status, 'zeile-status'), zelle);
    return zeile;
  }));
}

function zeigen(d) {
  offenesDossier = d;
  $('#detail').hidden = false;
  $('#t-detail').textContent = `${d.nummer} ${d.titel}`;
  feld('detail-status').textContent = d.status;
  $('#verlauf').replaceChildren(...d.verlauf.map((v) =>
    element('li', `${v.von} → ${v.nach} (${v.rolle})${v.grund ? `: ${v.grund}` : ''}`, 'verlauf-eintrag')));
}

const datumCH = (iso) => iso.split('-').reverse().join('.');

$('#frist-form').onsubmit = async (e) => {
  e.preventDefault();
  feld('frist-ergebnis').textContent = feld('frist-fehler').textContent = '';
  const f = new FormData(e.target);
  try {
    const r = await ruf('/api/frist', { zustellung: f.get('zustellung'), tage: Number(f.get('tage')) });
    feld('frist-ergebnis').textContent = `Frist läuft ab am ${datumCH(r.ablauf)}${r.verschoben ? ' (verschoben)' : ''}`;
  } catch (err) { feld('frist-fehler').textContent = err.message; }
};

$('#neu-form').onsubmit = async (e) => {
  e.preventDefault();
  feld('neu-fehler').textContent = '';
  try {
    await ruf('/api/dossiers', Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    await listeLaden();
  } catch (err) { feld('neu-fehler').textContent = err.message; }
};

$('#such-form').onsubmit = (e) => { e.preventDefault(); listeLaden(); };

$('#status-form').onsubmit = async (e) => {
  e.preventDefault();
  feld('status-fehler').textContent = '';
  const f = Object.fromEntries(new FormData(e.target));
  try {
    if (offenesDossier.status === 'Abgeschlossen' && f.status === 'In Arbeit' && $('#rolle').value !== 'Leitung') {
      throw new Error('Nur die Leitung darf ein Dossier wieder öffnen.');
    }
    zeigen(await ruf(`/api/dossiers/${offenesDossier.nummer}/status`, f));
    e.target.elements.grund.value = '';
    await listeLaden();
  } catch (err) {
    feld('status-fehler').textContent = err.message;
    zeigen(await ruf(`/api/dossiers/${offenesDossier.nummer}`));
  }
};

$('#rolle').onchange = (e) => { document.cookie = `rolle=${e.target.value}; path=/; SameSite=Strict`; };
$('#rolle').value = document.cookie.includes('rolle=Leitung') ? 'Leitung' : 'Sachbearbeitung';
listeLaden();
