/* Diario di bordo · Stivale per il mondo
   App personale offline (PWA). Tutti i dati restano sul telefono (IndexedDB).
*/
'use strict';
const APP_VERSION = '1.0.2';
const DB_NAME = 'stivale-diario';
const STORES = ['days','tracks','trackpts','photos','photodata','places','expenses','vehicles','maintenance','borders','documents'];

/* ================= Liste di valori ================= */
const EXP_CATS = ['Carburante','Spesa alimentare','Ristoranti e bar','Alloggio / campeggio','Dogane, visti, permessi','Assicurazioni','Traghetti e trasporti','Pedaggi e parcheggi','Manutenzione e ricambi','Attrezzatura','SIM e comunicazioni','Salute','Ingressi e attività','Altro'];
const PLACE_TYPES = [['bivacco','⛺ Bivacco / campeggio libero'],['campeggio','🏕️ Campeggio'],['alloggio','🏨 Hotel / ostello / ospiti'],['panorama','📸 Punto panoramico'],['acqua','💧 Acqua potabile'],['carburante','⛽ Distributore'],['officina','🔧 Officina / gommista'],['spesa','🛒 Negozio / mercato'],['pericolo','⚠️ Pericolo / attenzione'],['contatto','🤝 Persona / contatto'],['frontiera','🛂 Frontiera'],['altro','📍 Altro']];
const PLACE_EMOJI = Object.fromEntries(PLACE_TYPES.map(([k,l])=>[k,l.split(' ')[0]]));
const NIGHT_TYPES = ['','Bivacco / campeggio libero','Campeggio','Hotel / ostello','Ospiti da persone del posto','Area sosta','In viaggio (traghetto, notte)','Casa','Altro'];
const MAINT_TYPES = ['Tagliando','Olio motore','Filtri','Pneumatici','Freni','Catena / trasmissione','Batteria','Sospensioni','Elettrico','Riparazione guasto','Ingrassaggio / controlli','Altro'];
const VEHICLE_TYPES = [['4x4','4x4'],['moto','Moto'],['altro','Altro']];
const PAY_METHODS = [['Contanti','Contanti'],['Bancomat','Bancomat'],['Carta di debito','Carta di debito'],['Carta di credito','Carta di credito'],['Carta','Carta (non specificata)'],['Bonifico / app','Bonifico / app'],['Altro','Altro']];
/* Traghetto, aereo e treno: mezzi "pubblici". Non sono nell'archivio dei mezzi, quindi i loro km
   entrano solo nel totale del viaggio e mai nei km di SimBa, Nala o degli altri mezzi propri. */
const TRANSPORTS = [['tr:traghetto','⛴️ Traghetto'],['tr:aereo','✈️ Aereo'],['tr:treno','🚆 Treno']];
const TRANSPORT_NAME = Object.fromEntries(TRANSPORTS);
const isTransport = id => typeof id === 'string' && id.startsWith('tr:');
const CURRENCIES = 'EUR USD GBP CHF NOK SEK DKK ISK PLN CZK HUF RON BGN RSD BAM MKD ALL TRY GEL AMD AZN RUB KZT UZS KGS TJS TMT MNT CNY JPY KRW INR NPR PKR IRR AED OMR SAR JOD EGP MAD TND DZD XOF XAF NGN GHS KES TZS UGX ETB ZAR NAD BWP ZMW MZN MWK THB LAK KHR VND MYR SGD IDR PHP AUD NZD CAD MXN GTQ CRC PAB COP PEN BOB CLP ARS UYU PYG BRL'.split(' ');
const COUNTRIES = 'Italia|Francia|Svizzera|Austria|Slovenia|Croazia|Bosnia ed Erzegovina|Montenegro|Serbia|Kosovo|Albania|Macedonia del Nord|Grecia|Bulgaria|Romania|Moldavia|Ungheria|Slovacchia|Repubblica Ceca|Polonia|Germania|Paesi Bassi|Belgio|Lussemburgo|Danimarca|Norvegia|Svezia|Finlandia|Islanda|Estonia|Lettonia|Lituania|Ucraina|Bielorussia|Regno Unito|Irlanda|Spagna|Portogallo|Andorra|Monaco|San Marino|Malta|Cipro|Turchia|Georgia|Armenia|Azerbaigian|Russia|Kazakistan|Uzbekistan|Kirghizistan|Tagikistan|Turkmenistan|Mongolia|Cina|Giappone|Corea del Sud|India|Nepal|Bhutan|Pakistan|Bangladesh|Sri Lanka|Iran|Iraq|Siria|Libano|Giordania|Israele|Arabia Saudita|Emirati Arabi Uniti|Oman|Qatar|Kuwait|Bahrein|Yemen|Egitto|Libia|Tunisia|Algeria|Marocco|Mauritania|Senegal|Gambia|Guinea|Guinea-Bissau|Sierra Leone|Liberia|Costa d\'Avorio|Mali|Burkina Faso|Ghana|Togo|Benin|Niger|Nigeria|Camerun|Ciad|Repubblica Centrafricana|Gabon|Congo|Rep. Dem. del Congo|Angola|Namibia|Botswana|Sudafrica|Lesotho|Eswatini|Mozambico|Zimbabwe|Zambia|Malawi|Tanzania|Kenya|Uganda|Ruanda|Burundi|Etiopia|Eritrea|Gibuti|Somalia|Sudan|Sud Sudan|Madagascar|Thailandia|Laos|Cambogia|Vietnam|Myanmar|Malesia|Singapore|Indonesia|Filippine|Timor Est|Australia|Nuova Zelanda|Papua Nuova Guinea|Canada|Stati Uniti|Messico|Guatemala|Belize|Honduras|El Salvador|Nicaragua|Costa Rica|Panama|Colombia|Venezuela|Ecuador|Perù|Bolivia|Cile|Argentina|Uruguay|Paraguay|Brasile|Guyana|Suriname|Guyana francese|Cuba|Antartide'.split('|');

/* ================= Utility ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const z2 = n => String(n).padStart(2, '0');
const todayStr = (d = new Date()) => `${d.getFullYear()}-${z2(d.getMonth()+1)}-${z2(d.getDate())}`;
const dateObj = s => new Date(s + 'T12:00:00');
const addDays = (s, n) => { const d = dateObj(s); d.setDate(d.getDate() + n); return todayStr(d); };
const daysBetween = (a, b) => Math.round((dateObj(b) - dateObj(a)) / 86400000);
const fmtDate = s => s ? dateObj(s).toLocaleDateString('it-IT', {weekday:'short', day:'numeric', month:'short', year:'numeric'}) : '';
const fmtDateLong = s => dateObj(s).toLocaleDateString('it-IT', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
const fmtNum = (n, dec = 0) => Number(n || 0).toLocaleString('it-IT', {minimumFractionDigits:dec, maximumFractionDigits:dec});
const fmtTime = t => t ? new Date(t).toLocaleTimeString('it-IT', {hour:'2-digit', minute:'2-digit'}) : '';
const fmtDur = ms => { if (!ms) return '–'; const m = Math.round(ms / 60000); return `${Math.floor(m/60)}h ${z2(m%60)}m`; };
const num = v => (v === null || v === undefined || v === '' || isNaN(v)) ? null : Number(v);

function haversine(a, b) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b[0]-a[0]) * toR, dLon = (b[1]-a[1]) * toR;
  const h = Math.sin(dLat/2)**2 + Math.cos(a[0]*toR) * Math.cos(b[0]*toR) * Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, ms);
}

/* ================= Database (IndexedDB) ================= */
let db;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      STORES.forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, {keyPath:'id'}).createIndex('date', 'date'); });
      if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', {keyPath:'key'});
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const store = (s, mode = 'readonly') => db.transaction(s, mode).objectStore(s);
const P = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function all(s, withDeleted = false) { const a = await P(store(s).getAll()); return withDeleted ? a : a.filter(x => !x.deleted); }
async function get(s, id) { const o = await P(store(s).get(id)); return o && !o.deleted ? o : null; }
async function getRaw(s, id) { return P(store(s).get(id)); }
async function put(s, o) { if (!o.id) o.id = uid(); o.updatedAt = Date.now(); await P(store(s, 'readwrite').put(o)); return o; }
async function putRaw(s, o) { await P(store(s, 'readwrite').put(o)); }
async function remove(s, id) { const o = await getRaw(s, id); if (!o) return; await P(store(s, 'readwrite').put({id, date:o.date, deleted:true, updatedAt:Date.now()})); }
async function byDate(s, date) { return (await P(store(s).index('date').getAll(date))).filter(x => !x.deleted); }

/* ================= Impostazioni ================= */
const S = {travelers:['Simone','Barbara'], tripStart:'', rates:{EUR:1}, lastBackup:0, mapLayer:'Stradale', defaultVehicle:'', device:'', lastCurrency:'EUR', installHintHidden:false};
async function loadSettings() { (await all('settings', true)).forEach(r => S[r.key] = r.value); }
async function saveSetting(k, v) { S[k] = v; await P(store('settings', 'readwrite').put({key:k, value:v})); }
function toEUR(amount, cur) {
  if (!amount) return 0;
  if (!cur || cur === 'EUR') return amount;
  const r = S.rates[cur]; return r ? amount / r : null;
}

/* ================= Form generici ================= */
function fieldHTML(f, v) {
  const id = 'f_' + f.k; const val = v ?? f.def ?? '';
  let input;
  if (f.type === 'select') {
    input = `<select id="${id}" name="${f.k}">${f.options.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${esc(ol || '—')}</option>`; }).join('')}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 4}" placeholder="${esc(f.ph || '')}">${esc(val)}</textarea>`;
  } else if (f.type === 'checkbox') {
    input = `<label class="chk"><input type="checkbox" id="${id}" name="${f.k}" ${val ? 'checked' : ''}> ${esc(f.cl || '')}</label>`;
  } else if (f.type === 'geo') {
    return `<div class="field" data-k="${f.k}"><label>${esc(f.label)}</label><div class="two"><input name="lat" placeholder="Latitudine" inputmode="decimal" value="${esc(v?.lat ?? '')}"><input name="lon" placeholder="Longitudine" inputmode="decimal" value="${esc(v?.lon ?? '')}"></div><button type="button" class="btn ghost sm" data-geo style="margin-top:6px">📍 Usa posizione attuale</button></div>`;
  } else {
    const isNum = f.type === 'number';
    input = `<input id="${id}" name="${f.k}" type="${isNum ? 'text' : (f.type || 'text')}" ${isNum ? 'inputmode="decimal"' : ''} value="${esc(val)}" ${f.list ? `list="dl_${f.list}"` : ''} placeholder="${esc(f.ph || '')}" autocomplete="off">`;
  }
  return `<div class="field" data-k="${f.k}"><label for="${id}">${esc(f.label)}</label>${input}${f.help ? `<small>${esc(f.help)}</small>` : ''}</div>`;
}
function readForm(root, fields) {
  const o = {};
  fields.forEach(f => {
    if (f.type === 'geo') { o.lat = num(parseFloat(String($('[name=lat]', root).value).replace(',', '.'))); o.lon = num(parseFloat(String($('[name=lon]', root).value).replace(',', '.'))); return; }
    const el = root.querySelector(`[name="${f.k}"]`); if (!el) return;
    if (f.type === 'checkbox') o[f.k] = el.checked;
    else if (f.type === 'number') o[f.k] = el.value.trim() === '' ? null : num(parseFloat(el.value.replace(',', '.')));
    else o[f.k] = el.value.trim();
  });
  return o;
}
function bindForm(root, fields) {
  const upd = () => { const v = readForm(root, fields); fields.forEach(f => { if (f.showIf) { const el = root.querySelector(`.field[data-k="${f.k}"]`); if (el) el.style.display = f.showIf(v) ? '' : 'none'; } }); };
  root.addEventListener('input', upd); root.addEventListener('change', upd); upd();
  $$('[data-geo]', root).forEach(b => b.onclick = async () => {
    b.textContent = '⏳ Cerco il GPS…';
    try { const c = await getPos(); $('[name=lat]', root).value = c.latitude.toFixed(6); $('[name=lon]', root).value = c.longitude.toFixed(6); b.textContent = `✅ Posizione presa (±${Math.round(c.accuracy)} m)`; }
    catch (e) { b.textContent = '📍 Usa posizione attuale'; toast('GPS non disponibile: ' + e.message); }
  });
}
function datalists() {
  return `<datalist id="dl_countries">${COUNTRIES.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <datalist id="dl_currencies">${CURRENCIES.map(c => `<option value="${c}">`).join('')}</datalist>`;
}

/* ================= Modale ================= */
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
function openModal(title, body, buttons = []) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog"><div class="sheet-h"><h3>${esc(title)}</h3><button class="x" aria-label="Chiudi">✕</button></div><div class="sheet-b">${body}${datalists()}</div><div class="sheet-f"></div></div>`;
  m.hidden = false;
  $('.x', m).onclick = closeModal;
  m.onclick = e => { if (e.target === m) closeModal(); };
  const foot = $('.sheet-f', m);
  if (!buttons.length) foot.remove();
  else { const c = document.createElement('button'); c.className = 'btn ghost'; c.textContent = 'Annulla'; c.onclick = closeModal; foot.appendChild(c); }
  buttons.forEach(b => {
    const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.textContent = b.label;
    el.onclick = async () => { el.disabled = true; try { const r = await b.onClick(m); if (r !== false) closeModal(); } catch (e) { console.error(e); toast('Errore: ' + e.message); } el.disabled = false; };
    foot.appendChild(el);
  });
  return m;
}
function formModal({title, fields, vals = {}, onSave, onDelete, extra = ''}) {
  const btns = [];
  if (onDelete) btns.push({label:'Elimina', cls:'danger', onClick: async () => { if (!confirm('Eliminare definitivamente?')) return false; await onDelete(); refresh(); }});
  btns.push({label:'Salva', cls:'accent', onClick: async m => { const v = readForm($('.sheet-b', m), fields); const r = await onSave(v); if (r === false) return false; refresh(); }});
  const m = openModal(title, extra + fields.map(f => fieldHTML(f, f.type === 'geo' ? vals : vals[f.k])).join(''), btns);
  bindForm($('.sheet-b', m), fields);
  return m;
}

/* ================= GPS ================= */
function getPos() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('non supportato'));
    navigator.geolocation.getCurrentPosition(p => res(p.coords), e => rej(new Error(e.message || 'permesso negato')), {enableHighAccuracy:true, timeout:25000, maximumAge:20000});
  });
}

/* ================= Import GPX ================= */
function parseGPX(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('file non valido');
  const pts = [];
  for (const tag of ['trkpt', 'rtept']) {
    for (const p of doc.getElementsByTagName(tag)) {
      const lat = parseFloat(p.getAttribute('lat')), lon = parseFloat(p.getAttribute('lon'));
      if (!isFinite(lat) || !isFinite(lon)) continue;
      const t = p.getElementsByTagName('time')[0], e = p.getElementsByTagName('ele')[0];
      pts.push([+lat.toFixed(6), +lon.toFixed(6), e ? Math.round(parseFloat(e.textContent)) : null, t ? Date.parse(t.textContent) : null]);
    }
  }
  const wpts = [...doc.getElementsByTagName('wpt')].map(w => {
    const n = w.getElementsByTagName('name')[0], d = w.getElementsByTagName('desc')[0], t = w.getElementsByTagName('time')[0];
    return {lat:parseFloat(w.getAttribute('lat')), lon:parseFloat(w.getAttribute('lon')), name:n ? n.textContent : 'Punto', notes:d ? d.textContent : '', time:t ? Date.parse(t.textContent) : null};
  }).filter(w => isFinite(w.lat) && isFinite(w.lon));
  return {pts, wpts};
}
function cleanPts(pts) {
  if (pts.length && pts.every(p => p[3])) pts.sort((a, b) => a[3] - b[3]);
  const out = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last) { out.push(p); continue; }
    const d = haversine(last, p);
    if (d < 0.005) continue; // meno di 5 m: rumore da fermo
    if (last[3] && p[3] && p[3] > last[3] && d / ((p[3] - last[3]) / 3600000) > 350) continue; // salto GPS impossibile
    out.push(p);
  }
  return out;
}
function simplify(pts, tol = 0.0003) { // Douglas-Peucker su lat/lon
  if (pts.length < 3) return pts.map(p => [p[0], p[1]]);
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let maxD = 0, idx = -1;
    const [ax, ay] = [pts[a][1], pts[a][0]], [bx, by] = [pts[b][1], pts[b][0]];
    const dx = bx - ax, dy = by - ay, L = dx*dx + dy*dy;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][1], py = pts[i][0];
      let t = L ? ((px-ax)*dx + (py-ay)*dy) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t*dx), py - (ay + t*dy));
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]).map(p => [p[0], p[1]]);
}
function trackStats(pts) {
  let dist = 0, moving = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = haversine(pts[i-1], pts[i]); dist += d;
    if (pts[i][3] && pts[i-1][3]) { const dt = pts[i][3] - pts[i-1][3]; if (dt > 0 && dt < 600000 && d / (dt / 3600000) > 3) moving += dt; }
  }
  const eles = pts.map(p => p[2]).filter(e => e !== null);
  return {distanceKm:+dist.toFixed(2), movingMs:moving, start:pts[0]?.[3] || null, end:pts[pts.length-1]?.[3] || null,
    eleMin:eles.length ? Math.min(...eles) : null, eleMax:eles.length ? Math.max(...eles) : null};
}
async function importGPXFiles(files, fallbackDate) {
  let nTracks = 0, nSkip = 0, km = 0, nWpt = 0; const daysTouched = new Set();
  for (const file of files) {
    let parsed;
    try { parsed = parseGPX(await file.text()); } catch (e) { toast(`${file.name}: ${e.message}`); continue; }
    const groups = {};
    parsed.pts.forEach(p => { const d = p[3] ? todayStr(new Date(p[3])) : (fallbackDate || todayStr()); (groups[d] = groups[d] || []).push(p); });
    for (const [date, raw] of Object.entries(groups)) {
      const pts = cleanPts(raw); if (pts.length < 2) continue;
      const id = `trk-${date}-${pts[0][3] || (file.name + pts.length)}`;
      const old = await getRaw('tracks', id);
      if (old && !old.deleted && old.count >= pts.length) { nSkip++; continue; }
      const st = trackStats(pts);
      const meta = Object.assign({}, old && !old.deleted ? old : {}, {id, date, name: old?.name || file.name.replace(/\.gpx$/i, ''), count:pts.length, lite:simplify(pts), vehicleId: old?.vehicleId ?? S.defaultVehicle ?? '', source:file.name}, st);
      await put('tracks', meta);
      await put('trackpts', {id, date, pts});
      nTracks++; km += st.distanceKm; daysTouched.add(date);
    }
    for (const w of parsed.wpts) {
      const date = w.time ? todayStr(new Date(w.time)) : (fallbackDate || todayStr());
      const id = `wpt-${date}-${w.lat.toFixed(5)}-${w.lon.toFixed(5)}`;
      if (await getRaw('places', id)) continue;
      await put('places', {id, date, lat:w.lat, lon:w.lon, name:w.name, notes:w.notes, type:'altro'}); nWpt++;
    }
  }
  toast(nTracks ? `✅ ${nTracks} tracce in ${daysTouched.size} giorni · ${fmtNum(km, 1)} km${nWpt ? ` · ${nWpt} punti` : ''}${nSkip ? ` (${nSkip} già presenti)` : ''}` : (nSkip ? 'Tracce già importate, nessuna novità' : 'Nessuna traccia trovata nel file'), 4500);
  refresh();
}

/* ================= Foto (con lettura EXIF) ================= */
function readExif(buf) {
  const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return {};
  let off = 2;
  while (off < v.byteLength - 4) {
    const marker = v.getUint16(off); const size = v.getUint16(off + 2);
    if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
    if ((marker & 0xFF00) !== 0xFF00) break;
    off += 2 + size;
  }
  return {};
}
function parseTiff(v, start) {
  const le = v.getUint16(start) === 0x4949;
  const u16 = o => v.getUint16(start + o, le), u32 = o => v.getUint32(start + o, le);
  const readIFD = o => { const n = u16(o), tags = {}; for (let i = 0; i < n; i++) { const e = o + 2 + i * 12; tags[u16(e)] = {type:u16(e + 2), count:u32(e + 4), off:e + 8}; } return tags; };
  const valOff = t => (t.type === 2 && t.count <= 4) || (t.type === 3 && t.count <= 2) ? t.off : u32(t.off);
  const ascii = t => { let s = '', o = valOff(t); for (let i = 0; i < t.count - 1; i++) s += String.fromCharCode(v.getUint8(start + o + i)); return s; };
  const rats = t => { const o = u32(t.off), a = []; for (let i = 0; i < t.count; i++) a.push(u32(o + i * 8) / (u32(o + i * 8 + 4) || 1)); return a; };
  const out = {};
  try {
    const ifd0 = readIFD(u32(4));
    if (ifd0[0x8769]) { const ex = readIFD(u32(ifd0[0x8769].off)); if (ex[0x9003]) out.dateTime = ascii(ex[0x9003]); }
    if (ifd0[0x8825]) {
      const g = readIFD(u32(ifd0[0x8825].off));
      if (g[2] && g[4]) {
        const dms = a => a[0] + a[1] / 60 + a[2] / 3600;
        let lat = dms(rats(g[2])), lon = dms(rats(g[4]));
        if (g[1] && String.fromCharCode(v.getUint8(g[1].off)) === 'S') lat = -lat;
        if (g[3] && String.fromCharCode(v.getUint8(g[3].off)) === 'W') lon = -lon;
        if (isFinite(lat) && isFinite(lon) && (lat || lon)) { out.lat = +lat.toFixed(6); out.lon = +lon.toFixed(6); }
      }
    }
  } catch (e) { /* EXIF incompleto: ignoro */ }
  return out;
}
async function resizeImage(file, max, q) {
  let src;
  try { src = await createImageBitmap(file, {imageOrientation:'from-image'}); }
  catch (e) { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  const w = src.width, h = src.height, k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
async function posFromTracks(date, time) {
  const tr = await byDate('trackpts', date); let best = null, bd = Infinity;
  tr.forEach(t => t.pts.forEach(p => { if (p[3]) { const d = Math.abs(p[3] - time); if (d < bd) { bd = d; best = p; } } }));
  return best && bd < 2 * 3600000 ? {lat:best[0], lon:best[1]} : null;
}
async function importPhotos(files, contextDate) {
  let n = 0, geo = 0;
  toast(`⏳ Elaboro ${files.length} foto…`, 10000);
  for (const f of files) {
    try {
      let ex = {};
      try { ex = readExif(await f.slice(0, 256 * 1024).arrayBuffer()); } catch (e) {}
      let date = contextDate || todayStr(new Date(f.lastModified || Date.now())), time = null;
      if (ex.dateTime && /^\d{4}:\d\d:\d\d \d\d:\d\d/.test(ex.dateTime)) {
        const [d, t] = ex.dateTime.split(' '); date = d.replace(/:/g, '-'); time = new Date(`${date}T${t}`).getTime();
      }
      let lat = ex.lat ?? null, lon = ex.lon ?? null;
      if (lat === null && time) { const p = await posFromTracks(date, time); if (p) ({lat, lon} = p); }
      if (lat !== null) geo++;
      const id = uid();
      const [thumb, data] = await Promise.all([resizeImage(f, 320, .7), resizeImage(f, 1280, .72)]);
      await put('photos', {id, date, time, lat, lon, caption:'', thumb, name:f.name});
      await put('photodata', {id, date, data});
      n++;
    } catch (e) { console.error(e); toast('Foto non leggibile: ' + f.name); }
  }
  toast(`📷 ${n} foto salvate${geo ? `, ${geo} posizionate sulla mappa` : ''}`, 3500);
  refresh();
}
async function showPhoto(id) {
  const p = await get('photos', id); if (!p) return;
  const full = await get('photodata', id);
  const fields = [{k:'caption', label:'Didascalia', type:'textarea', rows:2}, {k:'date', label:'Giorno', type:'date'}];
  formModal({title:fmtDate(p.date), fields, vals:p,
    extra:`<img class="full-photo" src="${full ? full.data : p.thumb}" alt=""><p class="small muted">${p.time ? 'Scattata alle ' + fmtTime(p.time) + ' · ' : ''}${p.lat !== null ? `📍 ${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}` : 'Senza posizione'}</p>`,
    onSave: async v => { Object.assign(p, v); await put('photos', p); if (full && full.date !== p.date) { full.date = p.date; await put('photodata', full); } },
    onDelete: async () => { await remove('photos', id); await remove('photodata', id); }});
}

/* ================= Dati aggregati ================= */
async function vehicles() { return (await all('vehicles')).sort((a, b) => (a.order || 0) - (b.order || 0)); }
async function vehicleOptions(withEmpty = true) { const v = await vehicles(); return [...(withEmpty ? [['', '—']] : []), ...v.map(x => [x.id, x.name])]; }
async function trackVehicleOptions() { return [...await vehicleOptions(), ...TRANSPORTS]; }
function vehicleName(id, vmap) { return isTransport(id) ? TRANSPORT_NAME[id] : vmap[id]?.name; }
function payerOptions() { return [...S.travelers, 'Cassa comune']; }
function dayKm(day, tracks) { if (day && num(day.km) !== null) return day.km; return tracks.reduce((s, t) => s + (t.distanceKm || 0), 0); }

async function summaries() {
  const [days, tracks, photos, places, expenses, borders] = await Promise.all(['days','tracks','photos','places','expenses','borders'].map(s => all(s)));
  const map = {};
  const g = d => map[d] = map[d] || {date:d, day:null, tracks:[], photos:0, places:0, expenses:0, eur:0, borders:[]};
  days.forEach(d => g(d.date).day = d);
  tracks.forEach(t => g(t.date).tracks.push(t));
  photos.forEach(p => g(p.date).photos++);
  places.forEach(p => g(p.date).places++);
  expenses.forEach(e => { const s = g(e.date); s.expenses++; s.eur += toEUR(e.amount, e.currency) || 0; });
  borders.forEach(b => g(b.date).borders.push(b));
  return Object.values(map).map(s => (s.km = dayKm(s.day, s.tracks), s)).sort((a, b) => b.date.localeCompare(a.date));
}
async function currentOdometer(vid) {
  const [v, exp, mt] = await Promise.all([get('vehicles', vid), all('expenses'), all('maintenance')]);
  let odo = num(v?.odometer) || 0;
  exp.filter(e => e.vehicleId === vid && num(e.odometer)).forEach(e => odo = Math.max(odo, e.odometer));
  mt.filter(m => m.vehicleId === vid && num(m.odometer)).forEach(m => odo = Math.max(odo, m.odometer));
  return odo;
}
async function consumption(vid) {
  const fuels = (await all('expenses')).filter(e => e.vehicleId === vid && e.category === 'Carburante' && num(e.liters)).sort((a, b) => (a.odometer || 0) - (b.odometer || 0) || a.date.localeCompare(b.date));
  const segs = []; let lastFull = null, liters = 0;
  for (const f of fuels) {
    if (!num(f.odometer)) { liters += f.liters; continue; }
    if (lastFull) liters += f.liters;
    if (f.fullTank) {
      if (lastFull && f.odometer > lastFull.odometer) segs.push({date:f.date, km:f.odometer - lastFull.odometer, liters, l100:liters / (f.odometer - lastFull.odometer) * 100});
      lastFull = f; liters = 0;
    }
  }
  const tk = segs.reduce((s, x) => s + x.km, 0), tl = segs.reduce((s, x) => s + x.liters, 0);
  return {segs, avg:tk ? tl / tk * 100 : null, totalLiters:fuels.reduce((s, f) => s + f.liters, 0)};
}
async function alerts() {
  const out = []; const today = todayStr();
  (await all('documents')).forEach(d => {
    if (!d.expiry) return; const n = daysBetween(today, d.expiry);
    if (n < 0) out.push({cls:'red', txt:`📄 <b>${esc(d.name)}</b> scaduto il ${fmtDate(d.expiry)}`, href:'#confini'});
    else if (n <= 60) out.push({cls:n <= 14 ? 'red' : '', txt:`📄 <b>${esc(d.name)}</b> scade tra ${n} giorni (${fmtDate(d.expiry)})`, href:'#confini'});
  });
  for (const v of await vehicles()) {
    const odo = await currentOdometer(v.id);
    (await all('maintenance')).filter(m => m.vehicleId === v.id && !m.done).forEach(m => {
      if (num(m.nextKm) && m.nextKm - odo <= 1000) out.push({cls:m.nextKm - odo <= 0 ? 'red' : '', txt:`🔧 ${esc(v.name)}: <b>${esc(m.type)}</b> ${m.nextKm - odo <= 0 ? 'da fare (superati i ' + fmtNum(m.nextKm) + ' km)' : 'tra ' + fmtNum(m.nextKm - odo) + ' km'}`, href:'#mezzo/' + v.id});
      if (m.nextDate && daysBetween(today, m.nextDate) <= 30) out.push({cls:daysBetween(today, m.nextDate) < 0 ? 'red' : '', txt:`🔧 ${esc(v.name)}: <b>${esc(m.type)}</b> entro il ${fmtDate(m.nextDate)}`, href:'#mezzo/' + v.id});
    });
  }
  const hasData = (await all('days')).length + (await all('tracks')).length + (await all('expenses')).length > 0;
  if (hasData && Date.now() - (S.lastBackup || 0) > 7 * 86400000) out.push({cls:'', txt:`💾 ${S.lastBackup ? 'Ultimo backup ' + Math.floor((Date.now() - S.lastBackup) / 86400000) + ' giorni fa' : 'Non hai ancora fatto un backup'}: fallo ora`, href:'#altro'});
  return out;
}

/* ================= Mappe ================= */
let maps = [];
function destroyMaps() { maps.forEach(m => { try { m.remove(); } catch (e) {} }); maps = []; }
function makeMap(el) {
  const m = L.map(el, {zoomControl:true, worldCopyJump:true});
  const o = {crossOrigin:true};
  const layers = {
    'Stradale': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {...o, maxZoom:19, attribution:'© OpenStreetMap'}),
    'Topografica': L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {...o, maxZoom:17, attribution:'© OpenStreetMap, SRTM · © OpenTopoMap (CC-BY-SA)'}),
    'Satellite': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {...o, maxZoom:19, attribution:'Immagini © Esri'})
  };
  (layers[S.mapLayer] || layers['Stradale']).addTo(m);
  L.control.layers(layers, null, {position:'topright'}).addTo(m);
  m.on('baselayerchange', e => saveSetting('mapLayer', e.name));
  m.setView([42, 12.5], 4);
  maps.push(m); return m;
}
const VCOLORS = {'4x4':'#d9692b', 'moto':'#2f6db3', 'altro':'#7a4fb3'};
function trackColor(t, vmap) { if (isTransport(t.vehicleId)) return '#0e8a8a'; const v = vmap[t.vehicleId]; return v ? (VCOLORS[v.type] || '#7a4fb3') : '#3f5135'; }
function photoIcon(p) { return L.divIcon({className:'', html:`<img class="photo-pin" src="${p.thumb}">`, iconSize:[38, 38], iconAnchor:[19, 19]}); }
function emojiIcon(e) { return L.divIcon({className:'', html:`<div class="emoji-pin">${e}</div>`, iconSize:[26, 26], iconAnchor:[13, 24]}); }

/* ================= Router ================= */
const view = () => $('#view');
let currentRoute = '';
function refresh() { route(true); }
async function route(keepScroll) {
  const h = location.hash.slice(1) || 'diario';
  const [name, arg] = h.split('/');
  const y = window.scrollY;
  destroyMaps();
  $$('#tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === name || (name === 'giorno' && a.dataset.tab === 'diario') || (name === 'mezzo' && a.dataset.tab === 'mezzi')));
  $('#backBtn').hidden = !['giorno', 'mezzo'].includes(name);
  view().classList.toggle('full', name === 'mappa');
  const views = {diario:vDiario, giorno:vGiorno, mappa:vMappa, spese:vSpese, mezzi:vMezzi, mezzo:vMezzo, confini:vConfini, altro:vAltro};
  try { await (views[name] || vDiario)(arg); } catch (e) { console.error(e); view().innerHTML = `<div class="card alert red">Errore: ${esc(e.message)}</div>`; }
  if (keepScroll === true && currentRoute === h) window.scrollTo(0, y); else window.scrollTo(0, 0);
  currentRoute = h;
}
function setTitle(t) { $('#pageTitle').textContent = t; }

/* ================= Azioni rapide ================= */
function pickGPX(date) { const i = $('#gpxInput'); i.value = ''; i.onchange = () => i.files.length && importGPXFiles([...i.files], date); i.click(); }
function pickPhotos(date) { const i = $('#photoInput'); i.value = ''; i.onchange = () => i.files.length && importPhotos([...i.files], date); i.click(); }

async function expenseForm(e = {}, preset = {}) {
  const isNew = !e.id; const vals = Object.assign({date:todayStr(), currency:S.lastCurrency || 'EUR', category:'Altro', paidBy:payerOptions()[0], payMethod:S.lastPayMethod || 'Contanti', fullTank:true}, preset, e);
  const fuel = v => v.category === 'Carburante';
  const fields = [
    {k:'date', label:'Data', type:'date'},
    {k:'amount', label:'Importo', type:'number', ph:'es. 45,50'},
    {k:'currency', label:'Valuta', list:'currencies', help:'Codice a 3 lettere (EUR, USD, TRY…). Il cambio si imposta in Altro → Impostazioni.'},
    {k:'category', label:'Categoria', type:'select', options:EXP_CATS},
    {k:'desc', label:'Descrizione', ph:'es. gasolio, spesa al mercato, visto…'},
    {k:'vehicleId', label:'Mezzo', type:'select', options:await vehicleOptions(), showIf:fuel},
    {k:'liters', label:'Litri', type:'number', showIf:fuel},
    {k:'odometer', label:'Km contachilometri', type:'number', help:'Serve per calcolare i consumi', showIf:fuel},
    {k:'fullTank', label:'', type:'checkbox', cl:'Pieno completo', showIf:fuel},
    {k:'paidBy', label:'Pagato da', type:'select', options:payerOptions()},
    {k:'payMethod', label:'Metodo', type:'select', options:PAY_METHODS},
    {k:'notes', label:'Note', type:'textarea', rows:2}
  ];
  formModal({title:isNew ? (fuel(vals) ? '⛽ Rifornimento' : '💶 Nuova spesa') : 'Modifica spesa', fields, vals,
    onSave: async v => {
      if (!num(v.amount)) { toast('Inserisci l\'importo'); return false; }
      v.currency = (v.currency || 'EUR').toUpperCase().slice(0, 3);
      if (v.currency !== 'EUR' && !S.rates[v.currency]) toast(`Ricorda di impostare il cambio per ${v.currency} in Altro`);
      saveSetting('lastCurrency', v.currency); if (v.payMethod) saveSetting('lastPayMethod', v.payMethod);
      await put('expenses', Object.assign(e, v)); toast('Spesa salvata');
    },
    onDelete: isNew ? null : () => remove('expenses', e.id)});
}
async function placeForm(p = {}, preset = {}) {
  const isNew = !p.id; const vals = Object.assign({date:todayStr(), type:'bivacco'}, preset, p);
  const fields = [
    {k:'type', label:'Tipo', type:'select', options:PLACE_TYPES},
    {k:'name', label:'Nome', ph:'es. Bivacco sul lago'},
    {k:'date', label:'Data', type:'date'},
    {k:'geo', label:'Posizione', type:'geo'},
    {k:'rating', label:'Valutazione', type:'select', options:[['', '—'], ['5', '★★★★★ Top'], ['4', '★★★★ Ottimo'], ['3', '★★★ Buono'], ['2', '★★ Così così'], ['1', '★ Da evitare']]},
    {k:'notes', label:'Note', type:'textarea', rows:3, ph:'Accesso, sicurezza, acqua, contatti…'}
  ];
  formModal({title:isNew ? '📍 Segna un punto' : 'Modifica punto', fields, vals,
    onSave: async v => { if (v.lat === null || v.lon === null) { toast('Manca la posizione: premi “Usa posizione attuale”'); return false; } await put('places', Object.assign(p, v)); toast('Punto salvato'); },
    onDelete: isNew ? null : () => remove('places', p.id)});
}
async function markHere() {
  toast('⏳ Cerco la posizione GPS…', 25000);
  try { const c = await getPos(); toast(`Posizione presa (±${Math.round(c.accuracy)} m)`); placeForm({}, {lat:+c.latitude.toFixed(6), lon:+c.longitude.toFixed(6)}); }
  catch (e) { toast('GPS non disponibile: ' + e.message); placeForm(); }
}
async function borderForm(b = {}) {
  const isNew = !b.id;
  const fields = [
    {k:'date', label:'Data', type:'date'},
    {k:'fromCountry', label:'Da (paese)', list:'countries'},
    {k:'toCountry', label:'A (paese)', list:'countries'},
    {k:'post', label:'Valico / posto di frontiera', ph:'Nome del valico'},
    {k:'vehicles', label:'Mezzi', ph:'es. 4x4 + moto'},
    {k:'waitMin', label:'Tempo totale (minuti)', type:'number'},
    {k:'cost', label:'Costi pagati', type:'number'},
    {k:'currency', label:'Valuta costi', list:'currencies'},
    {k:'docs', label:'Documenti richiesti / ottenuti', type:'textarea', rows:2, ph:'Carnet, permesso temporaneo veicolo, assicurazione locale, visto…'},
    {k:'geo', label:'Posizione', type:'geo'},
    {k:'notes', label:'Note e consigli', type:'textarea', rows:3}
  ];
  formModal({title:isNew ? '🛂 Attraversamento frontiera' : 'Modifica frontiera', fields, vals:Object.assign({date:todayStr(), currency:S.lastCurrency}, b),
    onSave: async v => { v.currency = (v.currency || '').toUpperCase(); await put('borders', Object.assign(b, v)); toast('Frontiera salvata'); },
    onDelete: isNew ? null : () => remove('borders', b.id)});
}
function docForm(d = {}) {
  const fields = [
    {k:'name', label:'Documento', ph:'es. Passaporto, Carnet de Passages, visto…'},
    {k:'owner', label:'Di chi / di cosa', type:'select', options:[...S.travelers, 'Entrambi', '4x4', 'Moto', 'Altro']},
    {k:'expiry', label:'Scadenza', type:'date'},
    {k:'notes', label:'Note', type:'textarea', rows:2, help:'Per sicurezza non scrivere qui numeri di documenti o carte.'}
  ];
  formModal({title:d.id ? 'Modifica documento' : '📄 Nuovo documento', fields, vals:d,
    onSave: async v => { if (!v.name) { toast('Scrivi il nome del documento'); return false; } await put('documents', Object.assign(d, v)); },
    onDelete: d.id ? () => remove('documents', d.id) : null});
}
async function vehicleForm(v = {}) {
  const fields = [
    {k:'name', label:'Nome', ph:'es. 4x4, Moto'},
    {k:'type', label:'Tipo', type:'select', options:VEHICLE_TYPES},
    {k:'odometer', label:'Km attuali (contachilometri)', type:'number'},
    {k:'fuel', label:'Carburante', type:'select', options:['Gasolio', 'Benzina', 'Altro']},
    {k:'tank', label:'Capacità serbatoio (litri)', type:'number'},
    {k:'notes', label:'Note (pressioni gomme, ricambi a bordo…)', type:'textarea', rows:3}
  ];
  formModal({title:v.id ? 'Modifica mezzo' : '🚙 Nuovo mezzo', fields, vals:Object.assign({type:'4x4', fuel:'Gasolio'}, v),
    onSave: async x => { if (!x.name) { toast('Dai un nome al mezzo'); return false; } await put('vehicles', Object.assign(v, x)); },
    onDelete: v.id ? async () => { await remove('vehicles', v.id); location.hash = '#mezzi'; } : null});
}
async function maintForm(vid, m = {}) {
  const fields = [
    {k:'date', label:'Data', type:'date'},
    {k:'type', label:'Intervento', type:'select', options:MAINT_TYPES},
    {k:'odometer', label:'Km al momento', type:'number'},
    {k:'cost', label:'Costo', type:'number'},
    {k:'currency', label:'Valuta', list:'currencies'},
    {k:'where', label:'Dove / officina'},
    {k:'notes', label:'Dettagli (ricambi, prodotti, problemi)', type:'textarea', rows:3},
    {k:'nextKm', label:'Prossimo intervento a km', type:'number', help:'Riceverai un avviso 1.000 km prima'},
    {k:'nextDate', label:'…oppure entro la data', type:'date'},
    {k:'done', label:'', type:'checkbox', cl:'Promemoria già completato (non avvisare più)'}
  ];
  formModal({title:m.id ? 'Modifica intervento' : '🔧 Nuovo intervento', fields, vals:Object.assign({date:todayStr(), type:'Tagliando', currency:S.lastCurrency, odometer:await currentOdometer(vid) || ''}, m),
    onSave: async v => { v.currency = (v.currency || '').toUpperCase(); await put('maintenance', Object.assign(m, v, {vehicleId:vid})); },
    onDelete: m.id ? () => remove('maintenance', m.id) : null});
}

async function moveForm(m = {}, preset = {}) {
  const isNew = !m.id;
  const fields = [
    {k:'vehicleId', label:'Mezzo', type:'select', options:TRANSPORTS},
    {k:'date', label:'Data', type:'date'},
    {k:'from', label:'Da', ph:'es. Bari'},
    {k:'to', label:'A', ph:'es. Igoumenitsa'},
    {k:'distanceKm', label:'Km percorsi', type:'number', help:'Contano nel totale del viaggio, non nei km di SimBa, Nala o degli altri vostri mezzi'},
    {k:'notes', label:'Note (compagnia, orari, posto auto/moto…)', type:'textarea', rows:2}
  ];
  formModal({title:isNew ? '⛴️ Traghetto, aereo o treno' : 'Modifica spostamento', fields, vals:Object.assign({vehicleId:'tr:traghetto', date:todayStr()}, preset, m),
    extra:'<p class="small muted">Il costo del biglietto registralo come spesa, categoria “Traghetti e trasporti”.</p>',
    onSave: async v => {
      if (!num(v.distanceKm)) { toast('Inserisci i km'); return false; }
      const name = `${TRANSPORT_NAME[v.vehicleId]} ${[v.from, v.to].filter(Boolean).join(' → ')}`.trim();
      await put('tracks', Object.assign(m, v, {id:m.id || 'mov-' + uid(), manual:true, name, count:0, lite:[], movingMs:0, start:null, end:null, eleMin:null, eleMax:null}));
      toast('Spostamento salvato');
    },
    onDelete: isNew ? null : () => remove('tracks', m.id)});
}

/* ================= VISTA: Diario ================= */
async function vDiario() {
  setTitle('Diario di bordo');
  const sums = await summaries(); const al = await alerts(); const today = todayStr();
  const dayN = S.tripStart && today >= S.tripStart ? daysBetween(S.tripStart, today) + 1 : null;
  const totKm = sums.reduce((s, x) => s + x.km, 0);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let html = `
  <div class="card hero">
    <div class="small muted">${fmtDateLong(today)}</div>
    <div class="big">${dayN ? `Giorno ${dayN} del viaggio` : (S.tripStart && today < S.tripStart ? `Mancano ${daysBetween(today, S.tripStart)} giorni alla partenza` : 'Diario di bordo')}</div>
    <div class="small muted">${fmtNum(totKm)} km registrati · ${sums.length} giorni nel diario</div>
  </div>
  ${!standalone && !S.installHintHidden ? `<div class="card alert info small">📲 <b>Installa l'app</b> sulla schermata Home (iPhone: Condividi → “Aggiungi a Home”; Android: menu ⋮ → “Installa app”). Così funziona offline e i dati sono protetti. <a href="#" id="hideHint">Nascondi</a></div>` : ''}
  ${al.map(a => `<a href="${a.href}" style="text-decoration:none;color:inherit"><div class="card alert ${a.cls} small">${a.txt}</div></a>`).join('')}
  <div class="grid-actions">
    <button class="qa" data-a="today"><b>📝</b>Oggi</button>
    <button class="qa" data-a="exp"><b>💶</b>Spesa</button>
    <button class="qa" data-a="fuel"><b>⛽</b>Rifornimento</button>
    <button class="qa" data-a="here"><b>📍</b>Segna punto</button>
    <button class="qa" data-a="photo"><b>📷</b>Foto</button>
    <button class="qa" data-a="gpx"><b>🛰️</b>Importa GPX</button>
  </div>
  <h2>Giorni</h2>`;
  if (!sums.length) html += `<div class="card empty">Nessun giorno ancora.<br>Tocca <b>📝 Oggi</b> per iniziare il diario o <b>🛰️ Importa GPX</b> per caricare le tracce.</div>`;
  const shown = sums.slice(0, vDiario.limit || 40);
  html += shown.map(s => {
    const d = dateObj(s.date);
    const chips = [s.km ? `🛣️ ${fmtNum(s.km, s.km < 10 ? 1 : 0)} km` : '', s.day?.country ? `🏳️ ${esc(s.day.country)}` : '', s.photos ? `📷 ${s.photos}` : '', s.expenses ? `💶 ${fmtNum(s.eur)} €` : '', s.places ? `📍 ${s.places}` : '', s.borders.length ? `🛂 ${s.borders.map(b => esc(b.toCountry)).join(', ')}` : '', s.day?.night ? `🌙 ${esc(s.day.night)}` : ''].filter(Boolean);
    return `<div class="card daycard" data-date="${s.date}">
      <div class="datebox"><div class="d">${d.getDate()}</div><div class="m">${d.toLocaleDateString('it-IT', {month:'short'})} ${String(d.getFullYear()).slice(2)}</div></div>
      <div style="flex:1;min-width:0"><div class="t" style="font-weight:700">${esc(s.day?.title || (s.day?.from || s.day?.to ? `${s.day.from || '…'} → ${s.day.to || '…'}` : d.toLocaleDateString('it-IT', {weekday:'long'})))}</div>
      <div class="chips">${chips.map(c => `<span class="chip">${c}</span>`).join('')}</div></div></div>`;
  }).join('');
  if (sums.length > shown.length) html += `<button class="btn ghost block" id="more">Mostra altri giorni</button>`;
  view().innerHTML = html;
  $$('.daycard').forEach(c => c.onclick = () => location.hash = '#giorno/' + c.dataset.date);
  $('#hideHint') && ($('#hideHint').onclick = e => { e.preventDefault(); saveSetting('installHintHidden', true); refresh(); });
  $('#more') && ($('#more').onclick = () => { vDiario.limit = (vDiario.limit || 40) + 60; refresh(); });
  $$('.qa').forEach(b => b.onclick = () => ({
    today:() => location.hash = '#giorno/' + today, exp:() => expenseForm(), fuel:() => expenseForm({}, {category:'Carburante', vehicleId:S.defaultVehicle}),
    here:markHere, photo:() => pickPhotos(null), gpx:() => pickGPX(null)})[b.dataset.a]());
}

/* ================= VISTA: Giorno ================= */
async function vGiorno(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) date = todayStr();
  setTitle(fmtDate(date));
  const [day, tracks, photos, places, expenses, borders, vs] = await Promise.all([get('days', date), byDate('tracks', date), byDate('photos', date), byDate('places', date), byDate('expenses', date), byDate('borders', date), vehicles()]);
  const d = day || {id:date, date};
  const vmap = Object.fromEntries(vs.map(v => [v.id, v]));
  const autoKm = tracks.reduce((s, t) => s + (t.distanceKm || 0), 0);
  const fields = [
    {k:'title', label:'Titolo della giornata', ph:'es. Attraverso le Alpi Dinariche'},
    {k:'from', label:'Partenza da'}, {k:'to', label:'Arrivo a'},
    {k:'country', label:'Paese/i', list:'countries', ph:'es. Albania'},
    {k:'vehicle', label:'Con cosa abbiamo viaggiato', type:'select', options:['', '4x4', 'Moto', '4x4 + moto', 'A piedi', 'Traghetto', 'Aereo', 'Treno', 'Traghetto / altro', 'Fermi']},
    {k:'km', label:`Km percorsi${autoKm ? ` (dalle tracce: ${fmtNum(autoKm, 1)} — lascia vuoto per usarli)` : ''}`, type:'number'},
    {k:'night', label:'Dove abbiamo dormito', type:'select', options:NIGHT_TYPES},
    {k:'nightPlace', label:'Nome del posto per la notte'},
    {k:'weather', label:'Meteo / strada', ph:'es. sole, sterrato fangoso'},
    {k:'mood', label:'Voto alla giornata', type:'select', options:[['', '—'], ['5', '🤩 Epica'], ['4', '😀 Bella'], ['3', '🙂 Normale'], ['2', '😕 Faticosa'], ['1', '😫 Da dimenticare']]},
    {k:'notes', label:'Diario', type:'textarea', rows:7, ph:'Cosa è successo oggi, persone incontrate, idee per i contenuti…'},
    {k:'content', label:'Idee contenuti (reel, short, articolo)', type:'textarea', rows:3}
  ];
  const expTot = expenses.reduce((s, e) => s + (toEUR(e.amount, e.currency) || 0), 0);
  view().innerHTML = `
  <div class="row" style="margin-bottom:10px"><a class="btn ghost sm" href="#giorno/${addDays(date, -1)}">‹ Giorno prima</a><span class="spacer"></span><a class="btn ghost sm" href="#giorno/${addDays(date, 1)}">Giorno dopo ›</a></div>
  <div class="card"><h3>${fmtDateLong(date)}</h3>
    <div class="chips" style="margin-bottom:6px"><span class="chip">🛣️ ${fmtNum(dayKm(day, tracks), 1)} km</span>${tracks.length ? `<span class="chip">🛰️ ${tracks.length} tracce</span>` : ''}${expenses.length ? `<span class="chip">💶 ${fmtNum(expTot, 2)} €</span>` : ''}</div>
    <div id="dayMap" class="map"></div>
    <div class="btns"><button class="btn sm" id="gGpx">🛰️ Importa GPX</button><button class="btn sm" id="gPhoto">📷 Foto</button><button class="btn sm" id="gPlace">📍 Punto</button><button class="btn sm" id="gExp">💶 Spesa</button><button class="btn sm" id="gBorder">🛂 Frontiera</button><button class="btn sm" id="gMove">⛴️ Traghetto / aereo / treno</button></div>
  </div>
  <div class="card"><h3>📝 Diario del giorno</h3><div id="dayForm" style="margin-top:10px">${fields.map(f => fieldHTML(f, d[f.k])).join('')}${datalists()}</div><button class="btn accent block" id="saveDay">Salva giornata</button></div>
  ${photos.length ? `<div class="card"><h3>📷 Foto (${photos.length})</h3><div class="photos">${photos.sort((a, b) => (a.time || 0) - (b.time || 0)).map(p => `<img src="${p.thumb}" data-photo="${p.id}" alt="${esc(p.caption)}">`).join('')}</div></div>` : ''}
  ${tracks.length ? `<div class="card"><h3>🛰️ Tracce</h3><ul class="list">${tracks.sort((a, b) => (a.start || 0) - (b.start || 0)).map(t => `<li class="tap" data-track="${t.id}"><div class="main"><div class="t">${esc(t.name)}</div><div class="s">${t.start ? fmtTime(t.start) + '–' + fmtTime(t.end) + ' · ' : ''}${t.manual ? 'inserito a mano' : 'in movimento ' + fmtDur(t.movingMs)} · ${esc(vehicleName(t.vehicleId, vmap) || 'mezzo non indicato')}${t.eleMax !== null ? ` · quota max ${fmtNum(t.eleMax)} m` : ''}</div></div><div class="v">${fmtNum(t.distanceKm, 1)} km</div></li>`).join('')}</ul></div>` : ''}
  ${places.length ? `<div class="card"><h3>📍 Punti</h3><ul class="list">${places.map(p => `<li class="tap" data-place="${p.id}"><div class="main"><div class="t">${PLACE_EMOJI[p.type] || '📍'} ${esc(p.name || 'Punto')}</div><div class="s">${esc(p.notes || '')}</div></div></li>`).join('')}</ul></div>` : ''}
  ${expenses.length ? `<div class="card"><h3>💶 Spese</h3><ul class="list">${expenses.map(e => `<li class="tap" data-exp="${e.id}"><div class="main"><div class="t">${esc(e.desc || e.category)}</div><div class="s">${esc(e.category)} · ${esc(e.paidBy || '')}${e.liters ? ` · ${fmtNum(e.liters, 1)} L` : ''}</div></div><div class="v">${fmtNum(e.amount, 2)} ${esc(e.currency)}</div></li>`).join('')}</ul></div>` : ''}
  ${borders.length ? `<div class="card"><h3>🛂 Frontiere</h3><ul class="list">${borders.map(b => `<li class="tap" data-border="${b.id}"><div class="main"><div class="t">${esc(b.fromCountry)} → ${esc(b.toCountry)}</div><div class="s">${esc(b.post || '')}${b.waitMin ? ` · ${b.waitMin} min` : ''}</div></div></li>`).join('')}</ul></div>` : ''}
  ${day ? `<button class="btn danger sm" id="delDay" style="margin-top:4px">Elimina testo del diario di questo giorno</button>` : ''}`;
  const form = $('#dayForm'); bindForm(form, fields);
  $('#saveDay').onclick = async () => { await put('days', Object.assign(d, readForm(form, fields), {id:date, date})); toast('✅ Giornata salvata'); refresh(); };
  $('#delDay') && ($('#delDay').onclick = async () => { if (confirm('Eliminare il testo del diario di questo giorno? (tracce, foto e spese restano)')) { await remove('days', date); refresh(); } });
  $('#gGpx').onclick = () => pickGPX(date); $('#gPhoto').onclick = () => pickPhotos(date);
  $('#gPlace').onclick = async () => { try { toast('⏳ GPS…'); const c = await getPos(); placeForm({}, {date, lat:+c.latitude.toFixed(6), lon:+c.longitude.toFixed(6)}); } catch (e) { placeForm({}, {date}); } };
  $('#gExp').onclick = () => expenseForm({}, {date}); $('#gBorder').onclick = () => borderForm({date});
  $('#gMove').onclick = () => moveForm({}, {date});
  $$('[data-photo]').forEach(i => i.onclick = () => showPhoto(i.dataset.photo));
  $$('[data-place]').forEach(i => i.onclick = async () => placeForm(await get('places', i.dataset.place)));
  $$('[data-exp]').forEach(i => i.onclick = async () => expenseForm(await get('expenses', i.dataset.exp)));
  $$('[data-border]').forEach(i => i.onclick = async () => borderForm(await get('borders', i.dataset.border)));
  $$('[data-track]').forEach(i => i.onclick = async () => {
    const t = await get('tracks', i.dataset.track);
    if (t.manual) return moveForm(t);
    formModal({title:'Traccia', fields:[{k:'name', label:'Nome'}, {k:'vehicleId', label:'Mezzo', type:'select', options:await trackVehicleOptions(), help:'Se la traccia è stata registrata su traghetto, aereo o treno, sceglilo qui: i suoi km non verranno contati per i vostri mezzi.'}], vals:t,
      extra:`<p class="small muted">${fmtNum(t.distanceKm, 2)} km · ${t.count} punti · file: ${esc(t.source || '')}</p><button class="btn ghost sm" id="expOne">⬇️ Esporta questa traccia in GPX</button><br><br>`,
      onSave: async v => { Object.assign(t, v); await put('tracks', t); },
      onDelete: async () => { await remove('tracks', t.id); await remove('trackpts', t.id); }});
    $('#expOne').onclick = () => exportGPX(date, date, t.id);
  });
  // mappa del giorno
  const m = makeMap($('#dayMap')); const bounds = [];
  for (const t of tracks) {
    const full = await get('trackpts', t.id); const ll = (full ? full.pts : t.lite).map(p => [p[0], p[1]]);
    if (ll.length) { L.polyline(ll, {color:trackColor(t, vmap), weight:4, opacity:.85}).addTo(m).bindPopup(`${esc(t.name)} · ${fmtNum(t.distanceKm, 1)} km`); bounds.push(...ll); L.circleMarker(ll[0], {radius:5, color:'#3c7a3c', fillOpacity:1}).addTo(m); L.circleMarker(ll[ll.length - 1], {radius:5, color:'#b3361f', fillOpacity:1}).addTo(m); }
  }
  places.forEach(p => { L.marker([p.lat, p.lon], {icon:emojiIcon(PLACE_EMOJI[p.type] || '📍')}).addTo(m).bindPopup(esc(p.name || '')); bounds.push([p.lat, p.lon]); });
  photos.filter(p => p.lat !== null).forEach(p => { L.marker([p.lat, p.lon], {icon:photoIcon(p)}).addTo(m).on('click', () => showPhoto(p.id)); bounds.push([p.lat, p.lon]); });
  borders.filter(b => num(b.lat) !== null).forEach(b => { L.marker([b.lat, b.lon], {icon:emojiIcon('🛂')}).addTo(m); bounds.push([b.lat, b.lon]); });
  if (bounds.length) m.fitBounds(bounds, {padding:[24, 24], maxZoom:15});
  else { const last = (await summaries()).find(s => s.tracks.length); if (last) { const tl = last.tracks[0].lite; m.setView(tl[tl.length - 1], 9); } }
  setTimeout(() => m.invalidateSize(), 200);
}

/* ================= VISTA: Mappa ================= */
async function vMappa() {
  setTitle('Mappa del viaggio');
  view().innerHTML = `<div class="fullmap"><div id="bigMap" style="position:absolute;inset:0"></div>
  <div class="mapbar"><select id="mFilter"><option value="all">Tutto il viaggio</option><option value="7">Ultimi 7 giorni</option><option value="30">Ultimi 30 giorni</option><option value="90">Ultimi 90 giorni</option></select>
  <button id="mPhotos">📷</button><button id="mMe">🎯</button></div></div>`;
  const m = makeMap($('#bigMap'));
  const [tracks, photos, places, borders, vs] = await Promise.all([all('tracks'), all('photos'), all('places'), all('borders'), vehicles()]);
  const vmap = Object.fromEntries(vs.map(v => [v.id, v]));
  const grp = L.layerGroup().addTo(m), photoGrp = L.layerGroup();
  let showPhotos = S.mapPhotos !== false; if (showPhotos) photoGrp.addTo(m);
  const draw = () => {
    grp.clearLayers(); photoGrp.clearLayers();
    const f = $('#mFilter').value; const from = f === 'all' ? '0000' : addDays(todayStr(), -parseInt(f));
    const b = [];
    tracks.filter(t => t.date >= from).forEach(t => { if (!t.lite?.length) return; L.polyline(t.lite, {color:trackColor(t, vmap), weight:3, opacity:.85}).addTo(grp).bindPopup(`<b>${fmtDate(t.date)}</b><br>${esc(t.name)} · ${fmtNum(t.distanceKm, 1)} km<br><a href="#giorno/${t.date}">Apri il giorno ›</a>`); b.push(...t.lite); });
    places.filter(p => p.date >= from).forEach(p => { L.marker([p.lat, p.lon], {icon:emojiIcon(PLACE_EMOJI[p.type] || '📍')}).addTo(grp).bindPopup(`<b>${esc(p.name || 'Punto')}</b><br>${fmtDate(p.date)}<br>${esc(p.notes || '')}<br><a href="#giorno/${p.date}">Apri il giorno ›</a>`); b.push([p.lat, p.lon]); });
    borders.filter(x => x.date >= from && num(x.lat) !== null).forEach(x => L.marker([x.lat, x.lon], {icon:emojiIcon('🛂')}).addTo(grp).bindPopup(`${esc(x.fromCountry)} → ${esc(x.toCountry)}<br>${fmtDate(x.date)}`));
    photos.filter(p => p.date >= from && p.lat !== null).forEach(p => L.marker([p.lat, p.lon], {icon:photoIcon(p)}).addTo(photoGrp).on('click', () => showPhoto(p.id)));
    if (b.length) m.fitBounds(b, {padding:[30, 30], maxZoom:13});
  };
  $('#mFilter').onchange = draw;
  $('#mPhotos').onclick = () => { showPhotos = !showPhotos; saveSetting('mapPhotos', showPhotos); showPhotos ? photoGrp.addTo(m) : photoGrp.remove(); };
  $('#mMe').onclick = async () => { try { const c = await getPos(); m.setView([c.latitude, c.longitude], 14); L.circleMarker([c.latitude, c.longitude], {radius:8, color:'#fff', weight:3, fillColor:'#2f6db3', fillOpacity:1}).addTo(grp); } catch (e) { toast('GPS non disponibile'); } };
  draw();
  if (!tracks.length && !places.length) toast('Nessuna traccia ancora: importa un GPX dal Diario');
  setTimeout(() => m.invalidateSize(), 200);
}

/* ================= VISTA: Spese ================= */
async function vSpese() {
  setTitle('Spese');
  const exps = (await all('expenses')).sort((a, b) => b.date.localeCompare(a.date));
  const months = [...new Set(exps.map(e => e.date.slice(0, 7)))];
  const sel = vSpese.month ?? 'all';
  const list = sel === 'all' ? exps : exps.filter(e => e.date.startsWith(sel));
  let tot = 0, missing = new Set(); const byCat = {}, byPayer = {};
  list.forEach(e => { const v = toEUR(e.amount, e.currency); if (v === null) { missing.add(e.currency); return; } tot += v; byCat[e.category] = (byCat[e.category] || 0) + v; byPayer[e.paidBy || '—'] = (byPayer[e.paidBy || '—'] || 0) + v; });
  const nDays = new Set(list.map(e => e.date)).size;
  const maxCat = Math.max(1, ...Object.values(byCat));
  const fuelL = list.filter(e => e.category === 'Carburante').reduce((s, e) => s + (e.liters || 0), 0);
  view().innerHTML = `
  <div class="btns" style="margin-top:0;margin-bottom:12px"><button class="btn accent" id="addExp">💶 Nuova spesa</button><button class="btn" id="addFuel">⛽ Rifornimento</button></div>
  <div class="field"><select id="monthSel"><option value="all">Tutto il viaggio</option>${months.map(m => `<option value="${m}" ${m === sel ? 'selected' : ''}>${dateObj(m + '-15').toLocaleDateString('it-IT', {month:'long', year:'numeric'})}</option>`).join('')}</select></div>
  <div class="stat-grid"><div class="stat"><div class="n">${fmtNum(tot, 0)} €</div><div class="l">Totale</div></div><div class="stat"><div class="n">${nDays ? fmtNum(tot / nDays, 0) : 0} €</div><div class="l">Media per giorno con spese</div></div>
  <div class="stat"><div class="n">${list.length}</div><div class="l">Movimenti</div></div><div class="stat"><div class="n">${fmtNum(fuelL, 0)} L</div><div class="l">Carburante</div></div></div>
  ${missing.size ? `<div class="card alert small" style="margin-top:12px">⚠️ Manca il cambio per: <b>${[...missing].join(', ')}</b>. Impostalo in <a href="#altro">Altro → Cambi valuta</a>.</div>` : ''}
  ${Object.keys(byCat).length ? `<div class="card" style="margin-top:12px"><h3>Per categoria</h3>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="margin:8px 0"><div class="row small"><span>${esc(c)}</span><span class="spacer"></span><b>${fmtNum(v)} €</b></div><div class="bar"><i style="width:${v / maxCat * 100}%"></i></div></div>`).join('')}</div>
  <div class="card"><h3>Chi ha pagato</h3><ul class="list">${Object.entries(byPayer).map(([p, v]) => `<li><div class="main">${esc(p)}</div><div class="v">${fmtNum(v)} €</div></li>`).join('')}</ul></div>` : ''}
  <h2>Movimenti</h2>
  ${list.length ? `<div class="card"><ul class="list">${list.slice(0, 300).map(e => `<li class="tap" data-exp="${e.id}"><div class="main"><div class="t">${esc(e.desc || e.category)}</div><div class="s">${fmtDate(e.date)} · ${esc(e.category)}${e.liters ? ` · ${fmtNum(e.liters, 1)} L` : ''} · ${esc(e.paidBy || '')}</div></div><div class="v">${fmtNum(e.amount, 2)} ${esc(e.currency)}${e.currency !== 'EUR' && toEUR(e.amount, e.currency) !== null ? `<div class="small muted">${fmtNum(toEUR(e.amount, e.currency), 2)} €</div>` : ''}</div></li>`).join('')}</ul></div>` : '<div class="card empty">Nessuna spesa registrata.</div>'}
  <button class="btn ghost block" id="csv">⬇️ Esporta spese (CSV per Excel)</button>`;
  $('#monthSel').onchange = e => { vSpese.month = e.target.value; refresh(); };
  $('#addExp').onclick = () => expenseForm(); $('#addFuel').onclick = () => expenseForm({}, {category:'Carburante', vehicleId:S.defaultVehicle});
  $$('[data-exp]').forEach(i => i.onclick = async () => expenseForm(await get('expenses', i.dataset.exp)));
  $('#csv').onclick = async () => {
    const vs = Object.fromEntries((await vehicles()).map(v => [v.id, v.name]));
    const rows = [['Data', 'Importo', 'Valuta', 'Importo EUR', 'Categoria', 'Descrizione', 'Pagato da', 'Metodo', 'Mezzo', 'Litri', 'Km', 'Pieno', 'Note']];
    exps.slice().reverse().forEach(e => rows.push([e.date, fmtNum(e.amount, 2), e.currency, toEUR(e.amount, e.currency) === null ? '' : fmtNum(toEUR(e.amount, e.currency), 2), e.category, e.desc, e.paidBy, e.payMethod, vs[e.vehicleId] || '', e.liters ? fmtNum(e.liters, 2) : '', e.odometer || '', e.fullTank ? 'sì' : '', e.notes]));
    const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    saveFile(`spese-stivale-${todayStr()}.csv`, csv, 'text/csv');
  };
}

/* ================= VISTA: Mezzi ================= */
async function vMezzi() {
  setTitle('Mezzi e manutenzione');
  const vs = await vehicles(); const [tracks, mt] = await Promise.all([all('tracks'), all('maintenance')]);
  let html = '';
  for (const v of vs) {
    const odo = await currentOdometer(v.id), c = await consumption(v.id);
    const km = tracks.filter(t => t.vehicleId === v.id).reduce((s, t) => s + t.distanceKm, 0);
    const last = mt.filter(m => m.vehicleId === v.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    html += `<div class="card tap" data-v="${v.id}" style="cursor:pointer"><div class="row"><h3 style="margin:0">${v.type === 'moto' ? '🏍️' : v.type === '4x4' ? '🚙' : '🚐'} ${esc(v.name)}</h3><span class="spacer"></span><span class="muted">›</span></div>
    <div class="stat-grid" style="margin-top:10px"><div class="stat"><div class="n">${odo ? fmtNum(odo) : '–'}</div><div class="l">Km contachilometri</div></div><div class="stat"><div class="n">${c.avg ? fmtNum(c.avg, 1) : '–'}</div><div class="l">L/100 km medi</div></div>
    <div class="stat"><div class="n">${fmtNum(km)}</div><div class="l">Km da tracce GPS</div></div><div class="stat"><div class="n" style="font-size:15px">${last ? esc(last.type) : '–'}</div><div class="l">${last ? 'Ultimo intervento · ' + fmtDate(last.date) : 'Nessun intervento'}</div></div></div></div>`;
  }
  view().innerHTML = `${html || '<div class="card empty">Nessun mezzo.</div>'}<button class="btn accent block" id="addV">+ Aggiungi mezzo</button>
  <p class="small muted">Colori sulla mappa: <b style="color:${VCOLORS['4x4']}">━ 4x4</b> · <b style="color:${VCOLORS.moto}">━ moto</b> · <b style="color:#3f5135">━ non indicato</b></p>`;
  $$('[data-v]').forEach(c => c.onclick = () => location.hash = '#mezzo/' + c.dataset.v);
  $('#addV').onclick = () => vehicleForm();
}
async function vMezzo(id) {
  const v = await get('vehicles', id); if (!v) { location.hash = '#mezzi'; return; }
  setTitle(v.name);
  const odo = await currentOdometer(id), c = await consumption(id);
  const mt = (await all('maintenance')).filter(m => m.vehicleId === id).sort((a, b) => b.date.localeCompare(a.date));
  const fuels = (await all('expenses')).filter(e => e.vehicleId === id && e.category === 'Carburante').sort((a, b) => b.date.localeCompare(a.date));
  const mcost = mt.reduce((s, m) => s + (toEUR(m.cost, m.currency || 'EUR') || 0), 0);
  view().innerHTML = `
  <div class="card"><div class="row"><h3>${esc(v.name)}</h3><span class="spacer"></span><button class="btn ghost sm" id="editV">Modifica</button></div>
  <div class="stat-grid" style="margin-top:10px"><div class="stat"><div class="n">${fmtNum(odo)}</div><div class="l">Km attuali</div></div><div class="stat"><div class="n">${c.avg ? fmtNum(c.avg, 1) : '–'}</div><div class="l">L/100 km medi</div></div>
  <div class="stat"><div class="n">${fmtNum(c.totalLiters)}</div><div class="l">Litri totali</div></div><div class="stat"><div class="n">${fmtNum(mcost)} €</div><div class="l">Manutenzione</div></div></div>
  ${v.notes ? `<p class="small" style="white-space:pre-wrap">${esc(v.notes)}</p>` : ''}</div>
  <div class="btns" style="margin-bottom:12px"><button class="btn accent" id="addM">🔧 Nuovo intervento</button><button class="btn" id="addF">⛽ Rifornimento</button></div>
  <h2>Interventi e promemoria</h2>
  ${mt.length ? `<div class="card"><ul class="list">${mt.map(m => { const due = num(m.nextKm) && !m.done ? m.nextKm - odo : null; return `<li class="tap" data-m="${m.id}"><div class="main"><div class="t">${esc(m.type)}</div><div class="s">${fmtDate(m.date)}${m.odometer ? ' · ' + fmtNum(m.odometer) + ' km' : ''}${m.where ? ' · ' + esc(m.where) : ''}${m.notes ? ' · ' + esc(m.notes) : ''}</div></div><div class="v">${m.cost ? fmtNum(m.cost, 0) + ' ' + esc(m.currency || '') : ''}${due !== null ? `<div><span class="badge ${due <= 0 ? 'red' : due <= 1000 ? 'orange' : 'green'}">prossimo ${due <= 0 ? 'scaduto' : 'tra ' + fmtNum(due) + ' km'}</span></div>` : ''}${m.nextDate && !m.done ? `<div><span class="badge">entro ${fmtDate(m.nextDate)}</span></div>` : ''}</div></li>`; }).join('')}</ul></div>` : '<div class="card empty">Nessun intervento registrato.</div>'}
  <h2>Rifornimenti e consumi</h2>
  ${fuels.length ? `<div class="card"><ul class="list">${fuels.map(f => { const seg = c.segs.find(s => s.date === f.date && f.fullTank); return `<li class="tap" data-exp="${f.id}"><div class="main"><div class="t">${fmtNum(f.liters, 1)} L ${f.fullTank ? '· pieno' : ''}</div><div class="s">${fmtDate(f.date)}${f.odometer ? ' · ' + fmtNum(f.odometer) + ' km' : ''}${f.liters && f.amount ? ' · ' + fmtNum(f.amount / f.liters, 2) + ' ' + esc(f.currency) + '/L' : ''}</div></div><div class="v">${seg ? fmtNum(seg.l100, 1) + ' L/100' : ''}</div></li>`; }).join('')}</ul></div>` : '<div class="card empty small">Registra i rifornimenti con litri, km e “pieno completo” per calcolare i consumi.</div>'}`;
  $('#editV').onclick = () => vehicleForm(v); $('#addM').onclick = () => maintForm(id);
  $('#addF').onclick = () => expenseForm({}, {category:'Carburante', vehicleId:id});
  $$('[data-m]').forEach(i => i.onclick = async () => maintForm(id, await get('maintenance', i.dataset.m)));
  $$('[data-exp]').forEach(i => i.onclick = async () => expenseForm(await get('expenses', i.dataset.exp)));
}

/* ================= VISTA: Confini ================= */
async function vConfini() {
  setTitle('Paesi, frontiere, documenti');
  const [days, borders, docs] = await Promise.all([all('days'), all('borders'), all('documents')]);
  const seen = {};
  const addC = (c, d) => { (c || '').split(/[,;/→]| - /).map(x => x.trim()).filter(Boolean).forEach(x => { if (!seen[x] || d < seen[x]) seen[x] = d; }); };
  days.forEach(d => addC(d.country, d.date)); borders.forEach(b => { addC(b.toCountry, b.date); addC(b.fromCountry, b.date); });
  const countries = Object.entries(seen).sort((a, b) => a[1].localeCompare(b[1]));
  const today = todayStr();
  view().innerHTML = `
  <div class="stat-grid"><div class="stat"><div class="n">${countries.length}</div><div class="l">Paesi visitati</div></div><div class="stat"><div class="n">${borders.length}</div><div class="l">Frontiere attraversate</div></div></div>
  <h2>🌍 Paesi</h2>
  <div class="card">${countries.length ? `<div class="chips">${countries.map(([c, d]) => `<span class="chip" title="dal ${fmtDate(d)}">${esc(c)}</span>`).join('')}</div>` : '<span class="muted small">Si riempie da solo con i paesi indicati nel diario e nelle frontiere.</span>'}</div>
  <div class="row"><h2>🛂 Frontiere</h2><span class="spacer"></span><button class="btn accent sm" id="addB">+ Frontiera</button></div>
  ${borders.length ? `<div class="card"><ul class="list">${borders.sort((a, b) => b.date.localeCompare(a.date)).map(b => `<li class="tap" data-b="${b.id}"><div class="main"><div class="t">${esc(b.fromCountry)} → ${esc(b.toCountry)}</div><div class="s">${fmtDate(b.date)}${b.post ? ' · ' + esc(b.post) : ''}${b.waitMin ? ' · ' + fmtDur(b.waitMin * 60000) : ''}${b.docs ? ' · ' + esc(b.docs) : ''}</div></div><div class="v">${b.cost ? fmtNum(b.cost, 0) + ' ' + esc(b.currency || '') : ''}</div></li>`).join('')}</ul></div>` : '<div class="card empty small">Registra ogni attraversamento: tempi, costi e documenti saranno oro per i contenuti e per chi viaggia dopo di voi.</div>'}
  <div class="row"><h2>📄 Documenti e scadenze</h2><span class="spacer"></span><button class="btn accent sm" id="addD">+ Documento</button></div>
  ${docs.length ? `<div class="card"><ul class="list">${docs.sort((a, b) => (a.expiry || '9999').localeCompare(b.expiry || '9999')).map(d => { const n = d.expiry ? daysBetween(today, d.expiry) : null; return `<li class="tap" data-d="${d.id}"><div class="main"><div class="t">${esc(d.name)}</div><div class="s">${esc(d.owner || '')}${d.notes ? ' · ' + esc(d.notes) : ''}</div></div><div class="v">${d.expiry ? `<span class="badge ${n < 0 ? 'red' : n <= 60 ? 'orange' : 'green'}">${n < 0 ? 'scaduto' : fmtDate(d.expiry)}</span>` : ''}</div></li>`; }).join('')}</ul></div>` : '<div class="card empty small">Passaporti, visti, carnet, assicurazioni, patenti internazionali: inserisci le scadenze e l\'app ti avvisa 60 giorni prima.</div>'}`;
  $('#addB').onclick = () => borderForm(); $('#addD').onclick = () => docForm();
  $$('[data-b]').forEach(i => i.onclick = async () => borderForm(await get('borders', i.dataset.b)));
  $$('[data-d]').forEach(i => i.onclick = async () => docForm(await get('documents', i.dataset.d)));
}

/* ================= VISTA: Altro (statistiche, backup, impostazioni) ================= */
async function vAltro() {
  setTitle('Statistiche e impostazioni');
  const sums = await summaries(); const tracks = await all('tracks'); const vs = await vehicles();
  const exps = await all('expenses'); const days = await all('days');
  const totKm = sums.reduce((s, x) => s + x.km, 0);
  const totEur = exps.reduce((s, e) => s + (toEUR(e.amount, e.currency) || 0), 0);
  const tripDays = S.tripStart && todayStr() >= S.tripStart ? daysBetween(S.tripStart, todayStr()) + 1 : sums.length;
  const nights = {}; days.forEach(d => d.night && (nights[d.night] = (nights[d.night] || 0) + 1));
  const moving = tracks.reduce((s, t) => s + (t.movingMs || 0), 0);
  const eleMax = Math.max(-Infinity, ...tracks.map(t => t.eleMax ?? -Infinity));
  const longest = sums.slice().sort((a, b) => b.km - a.km)[0];
  let usage = '';
  try { const e = await navigator.storage.estimate(); usage = `${fmtNum(e.usage / 1048576, 1)} MB usati`; } catch (e) {}
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : false;
  const usedCur = [...new Set(exps.map(e => e.currency).filter(c => c && c !== 'EUR'))];
  const allCur = [...new Set([...usedCur, ...Object.keys(S.rates).filter(c => c !== 'EUR')])].sort();
  view().innerHTML = `
  <h2 style="margin-top:4px">📊 Statistiche</h2>
  <div class="stat-grid">
    <div class="stat"><div class="n">${fmtNum(totKm)}</div><div class="l">Km totali</div></div>
    <div class="stat"><div class="n">${tripDays}</div><div class="l">Giorni di viaggio</div></div>
    <div class="stat"><div class="n">${fmtNum(totEur)} €</div><div class="l">Spesa totale</div></div>
    <div class="stat"><div class="n">${tripDays ? fmtNum(totEur / tripDays) : 0} €</div><div class="l">Media al giorno</div></div>
    <div class="stat"><div class="n">${fmtDur(moving)}</div><div class="l">Tempo in movimento</div></div>
    <div class="stat"><div class="n">${isFinite(eleMax) ? fmtNum(eleMax) + ' m' : '–'}</div><div class="l">Quota massima</div></div>
    <div class="stat"><div class="n">${longest && longest.km ? fmtNum(longest.km) : '–'}</div><div class="l">Tappa più lunga ${longest && longest.km ? '(' + fmtDate(longest.date) + ')' : ''}</div></div>
    <div class="stat"><div class="n">${(await all('photos')).length}</div><div class="l">Foto nel diario</div></div>
  </div>
  ${vs.length ? `<div class="card" style="margin-top:12px"><h3>Km per mezzo</h3><ul class="list">${vs.map(v => `<li><div class="main">${esc(v.name)}</div><div class="v">${fmtNum(tracks.filter(t => t.vehicleId === v.id).reduce((s, t) => s + t.distanceKm, 0))} km</div></li>`).join('')}${TRANSPORTS.map(([id, name]) => { const k = tracks.filter(t => t.vehicleId === id).reduce((s, t) => s + t.distanceKm, 0); return k ? `<li><div class="main">${name}</div><div class="v">${fmtNum(k)} km</div></li>` : ''; }).join('')}<li><div class="main muted">Non indicato</div><div class="v">${fmtNum(tracks.filter(t => !isTransport(t.vehicleId) && !vs.some(v => v.id === t.vehicleId)).reduce((s, t) => s + t.distanceKm, 0))} km</div></li></ul><p class="small muted" style="margin-bottom:0">Traghetto, aereo e treno contano nel totale del viaggio, non nei km dei vostri mezzi.</p></div>` : ''}
  ${Object.keys(nights).length ? `<div class="card"><h3>Notti</h3><ul class="list">${Object.entries(nights).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><div class="main">${esc(k)}</div><div class="v">${n}</div></li>`).join('')}</ul></div>` : ''}

  <h2>💾 Backup e sincronizzazione</h2>
  <div class="card">
    <p class="small">Tutti i dati vivono <b>solo su questo telefono</b>. Fai un backup almeno una volta a settimana e salvalo nel cloud (Drive, LifetimeCloud…) o invialo all'altro telefono. ${S.lastBackup ? `Ultimo backup: <b>${new Date(S.lastBackup).toLocaleString('it-IT')}</b>.` : '<b>Nessun backup ancora.</b>'}</p>
    <div class="btns"><button class="btn accent" id="bkFull">💾 Backup completo (con foto)</button><button class="btn" id="bkLite">💾 Backup solo dati</button></div>
    <div class="btns"><button class="btn ghost" id="bkImport">📥 Importa / unisci un backup</button></div>
    <p class="small muted">“Importa / unisci” serve anche per sincronizzare: Barbara ti manda il suo backup, tu lo importi e i dati si uniscono (vince la modifica più recente, nulla viene duplicato).</p>
    <p class="small muted">${usage}${persisted ? ' · 🔒 archiviazione protetta' : ' · ⚠️ archiviazione non protetta: installa l\'app sulla Home'}</p>
  </div>
  <div class="card"><h3>🛰️ Esporta tracce GPX</h3>
    <div class="two" style="margin-top:8px"><div class="field"><label>Dal</label><input type="date" id="gxFrom" value="${sums.length ? sums[sums.length - 1].date : todayStr()}"></div><div class="field"><label>Al</label><input type="date" id="gxTo" value="${todayStr()}"></div></div>
    <button class="btn block" id="gxExp">⬇️ Esporta GPX (tracce + punti)</button>
    <p class="small muted">Utile per mapanimator, Google Earth, Komoot, per i video e per il sito.</p></div>

  <h2>⚙️ Impostazioni</h2>
  <div class="card" id="setForm">
    ${fieldHTML({k:'travelers', label:'Viaggiatori (separati da virgola)'}, S.travelers.join(', '))}
    ${fieldHTML({k:'device', label:'Nome di questo telefono', ph:'es. Telefono Simone', help:'Compare nel nome dei file di backup'}, S.device)}
    ${fieldHTML({k:'tripStart', label:'Data di partenza del viaggio', type:'date'}, S.tripStart)}
    ${fieldHTML({k:'defaultVehicle', label:'Mezzo predefinito per le tracce importate da questo telefono', type:'select', options:await vehicleOptions()}, S.defaultVehicle)}
    <button class="btn accent block" id="saveSet">Salva impostazioni</button>
  </div>
  <div class="card"><h3>💱 Cambi valuta</h3><p class="small muted">Scrivi quante unità di valuta locale valgono 1 €. Aggiornali quando cambi paese (anche dal cambiavalute o dal bancomat).</p>
    <div id="rates">${allCur.map(c => `<div class="row" style="margin-bottom:8px"><b style="width:52px">${c}</b><span class="small">1 € =</span><input data-rate="${c}" inputmode="decimal" value="${S.rates[c] ? String(S.rates[c]).replace('.', ',') : ''}" style="flex:1;font-size:16px;padding:8px;border:1px solid var(--line);border-radius:8px" placeholder="tasso"></div>`).join('') || '<p class="small muted">Nessuna valuta estera ancora.</p>'}</div>
    <div class="row"><input id="newCur" list="dl_currencies" placeholder="Aggiungi valuta (es. TRY)" style="flex:1;font-size:16px;padding:8px;border:1px solid var(--line);border-radius:8px"><button class="btn sm" id="addCur">Aggiungi</button></div>
    ${datalists()}
    <button class="btn accent block" id="saveRates" style="margin-top:10px">Salva cambi</button></div>

  <h2>📖 Come usare l'app</h2>
  <div class="card guide small">
    <ol>
      <li><b>Traccia automatica</b>: un'app GPS registra tutto il giorno da sola (Android: GPSLogger · iPhone: Arc Timeline). Non devi premere nulla.</li>
      <li><b>Ogni sera</b> (o quando vuoi): Diario → 🛰️ Importa GPX e scegli i file. L'app divide le tracce per giorno, calcola km e tempi, e non crea doppioni se reimporti lo stesso file.</li>
      <li><b>Durante il giorno</b>: 💶 spese, ⛽ rifornimenti, 📍 punti (bivacchi, acqua, officine), 🛂 frontiere.</li>
      <li><b>La sera</b>: 📝 scrivi il diario e aggiungi le foto migliori (vengono messe sulla mappa da sole se hanno la posizione).</li>
      <li><b>Ogni settimana</b>: 💾 backup completo nel cloud, e scambio dei backup tra i due telefoni.</li>
    </ol>
    <p class="muted">Versione ${APP_VERSION}</p>
  </div>`;
  $('#saveSet').onclick = async () => {
    const f = $('#setForm');
    await saveSetting('travelers', $('[name=travelers]', f).value.split(',').map(s => s.trim()).filter(Boolean));
    await saveSetting('device', $('[name=device]', f).value.trim());
    await saveSetting('tripStart', $('[name=tripStart]', f).value);
    await saveSetting('defaultVehicle', $('[name=defaultVehicle]', f).value);
    toast('Impostazioni salvate'); refresh();
  };
  $('#addCur').onclick = () => { const c = $('#newCur').value.trim().toUpperCase().slice(0, 3); if (!/^[A-Z]{3}$/.test(c) || c === 'EUR') return toast('Codice valuta non valido'); if (!$(`[data-rate="${c}"]`)) $('#rates').insertAdjacentHTML('beforeend', `<div class="row" style="margin-bottom:8px"><b style="width:52px">${c}</b><span class="small">1 € =</span><input data-rate="${c}" inputmode="decimal" style="flex:1;font-size:16px;padding:8px;border:1px solid var(--line);border-radius:8px" placeholder="tasso"></div>`); $('#newCur').value = ''; };
  $('#saveRates').onclick = async () => { const r = {EUR:1}; $$('[data-rate]').forEach(i => { const v = parseFloat(i.value.replace(',', '.')); if (v > 0) r[i.dataset.rate] = v; }); await saveSetting('rates', r); toast('Cambi salvati'); refresh(); };
  $('#bkFull').onclick = () => exportBackup(true); $('#bkLite').onclick = () => exportBackup(false);
  $('#bkImport').onclick = () => { const i = $('#backupInput'); i.value = ''; i.onchange = () => i.files[0] && importBackup(i.files[0]); i.click(); };
  $('#gxExp').onclick = () => exportGPX($('#gxFrom').value, $('#gxTo').value);
}

/* ================= Esportazioni e backup ================= */
async function saveFile(name, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], {type:mime});
  try {
    const file = new File([blob], name, {type:mime});
    if (navigator.canShare && navigator.canShare({files:[file]}) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({files:[file], title:name}); return true; }
  } catch (e) { if (e.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true;
}
async function exportBackup(withPhotos) {
  toast('⏳ Preparo il backup…', 20000);
  const data = {};
  for (const s of STORES) { if (s === 'photodata' && !withPhotos) continue; data[s] = await all(s, true); }
  const settings = {}; Object.keys(S).forEach(k => { if (!['installHintHidden', 'lastBackup', 'defaultVehicle', 'device', 'mapLayer', 'mapPhotos'].includes(k)) settings[k] = S[k]; });
  const parts = [`{"app":"stivale-diario","version":"${APP_VERSION}","exportedAt":${Date.now()},"device":${JSON.stringify(S.device || '')},"withPhotos":${withPhotos},"settings":${JSON.stringify(settings)},"data":{`];
  STORES.filter(s => data[s]).forEach((s, i) => { parts.push((i ? ',' : '') + JSON.stringify(s) + ':['); data[s].forEach((r, j) => parts.push((j ? ',' : '') + JSON.stringify(r))); parts.push(']'); });
  parts.push('}}');
  const blob = new Blob(parts, {type:'application/json'});
  const dev = (S.device || 'telefono').replace(/[^\w-]+/g, '_');
  const ok = await saveFile(`backup-stivale-${dev}-${todayStr()}${withPhotos ? '' : '-solo-dati'}.json`, blob, 'application/json');
  if (ok) { await saveSetting('lastBackup', Date.now()); toast(`✅ Backup pronto (${fmtNum(blob.size / 1048576, 1)} MB)`); refresh(); }
}
async function importBackup(file) {
  toast('⏳ Leggo il backup…', 20000);
  let j; try { j = JSON.parse(await file.text()); } catch (e) { return toast('File non valido'); }
  if (j.app !== 'stivale-diario' || !j.data) return toast('Questo non è un backup del Diario');
  if (!confirm(`Unire il backup${j.device ? ' di “' + j.device + '”' : ''} del ${new Date(j.exportedAt).toLocaleString('it-IT')}?\nI dati più recenti vincono, nulla viene duplicato.`)) return;
  let added = 0, updated = 0;
  const vmapIn = await unifyVehicles(j.data.vehicles || []);
  const merged = Object.keys(vmapIn).length;
  for (const s of STORES) {
    for (let r of (j.data[s] || [])) {
      if (s === 'vehicles' && vmapIn[r.id]) continue; // stesso mezzo già presente: non lo duplico
      if (r.vehicleId && vmapIn[r.vehicleId]) r = Object.assign({}, r, {vehicleId:vmapIn[r.vehicleId]});
      const cur = await getRaw(s, r.id);
      if (!cur) { await putRaw(s, r); added++; }
      else if ((r.updatedAt || 0) > (cur.updatedAt || 0)) { await putRaw(s, r); updated++; }
    }
  }
  if (j.settings?.rates) await saveSetting('rates', Object.assign({}, j.settings.rates, S.rates));
  if (j.settings?.tripStart && !S.tripStart) await saveSetting('tripStart', j.settings.tripStart);
  toast(`✅ Unione completata: ${added} nuovi, ${updated} aggiornati${merged ? ` · ${merged} mezzi riconosciuti come già presenti` : ''}`, 5000); refresh();
}
/* Mezzi con lo stesso nome e tipo sui due telefoni sono lo STESSO mezzo (es. i "4x4" e "Moto" creati
   da ciascun telefono al primo avvio). Invece di duplicarli li unisco: entrambi i telefoni finiscono per
   usare lo stesso codice (il più "piccolo" dei due), così le sincronizzazioni successive restano pulite. */
const vehicleKey = v => `${String(v.name || '').trim().toLowerCase()}|${v.type || ''}`;
async function remapVehicle(fromId, toId) {
  for (const st of ['tracks', 'expenses', 'maintenance']) {
    for (const r of await all(st, true)) if (r.vehicleId === fromId) { r.vehicleId = toId; await putRaw(st, r); }
  }
  if (S.defaultVehicle === fromId) await saveSetting('defaultVehicle', toId);
}
async function unifyVehicles(incoming) {
  const map = {}; // codice in arrivo -> codice locale da usare
  for (const v of incoming) {
    if (v.deleted || await getRaw('vehicles', v.id)) continue;
    const local = (await all('vehicles')).find(l => vehicleKey(l) === vehicleKey(v));
    if (!local) continue;
    const odo = Math.max(num(local.odometer) || 0, num(v.odometer) || 0) || null;
    const newer = (v.updatedAt || 0) > (local.updatedAt || 0) ? v : local;
    if (v.id < local.id) {
      // il codice che arriva diventa quello comune: sposto qui sotto tutti i dati del mezzo locale
      await putRaw('vehicles', Object.assign({}, local, newer, {id:v.id, odometer:odo, updatedAt:Date.now()}));
      await remapVehicle(local.id, v.id);
      await putRaw('vehicles', {id:local.id, deleted:true, updatedAt:Date.now()});
    } else {
      map[v.id] = local.id;
      if (odo !== (num(local.odometer) || null) || newer === v) await putRaw('vehicles', Object.assign({}, local, newer, {id:local.id, odometer:odo, updatedAt:Date.now()}));
    }
  }
  return map;
}
async function exportGPX(from, to, onlyTrack) {
  if (!from || !to) return toast('Scegli le date');
  const tracks = (await all('tracks')).filter(t => !t.manual && t.date >= from && t.date <= to && (!onlyTrack || t.id === onlyTrack)).sort((a, b) => a.date.localeCompare(b.date) || (a.start || 0) - (b.start || 0));
  const places = onlyTrack ? [] : (await all('places')).filter(p => p.date >= from && p.date <= to);
  if (!tracks.length && !places.length) return toast('Nessuna traccia nel periodo');
  const x = s => esc(s);
  let g = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Diario di bordo Stivale per il mondo" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>Stivale per il mondo ${from} – ${to}</name></metadata>\n`;
  places.forEach(p => g += `<wpt lat="${p.lat}" lon="${p.lon}"><name>${x(p.name || p.type)}</name><desc>${x(p.notes || '')}</desc><type>${x(p.type)}</type><time>${new Date(p.date + 'T12:00:00').toISOString()}</time></wpt>\n`);
  for (const t of tracks) {
    const full = await get('trackpts', t.id); const pts = full ? full.pts : t.lite;
    g += `<trk><name>${x(t.date + ' ' + t.name)}</name><trkseg>\n`;
    pts.forEach(p => g += `<trkpt lat="${p[0]}" lon="${p[1]}">${p[2] !== null && p[2] !== undefined ? `<ele>${p[2]}</ele>` : ''}${p[3] ? `<time>${new Date(p[3]).toISOString()}</time>` : ''}</trkpt>\n`);
    g += `</trkseg></trk>\n`;
  }
  g += '</gpx>';
  saveFile(`stivale-${from}${from !== to ? '_' + to : ''}.gpx`, g, 'application/gpx+xml');
}

/* ================= Avvio ================= */
async function init() {
  db = await openDB();
  await loadSettings();
  if (!(await all('vehicles', true)).length) {
    const a = await put('vehicles', {name:'4x4', type:'4x4', fuel:'Gasolio', order:1});
    await put('vehicles', {name:'Moto', type:'moto', fuel:'Benzina', order:2});
    if (!S.defaultVehicle) await saveSetting('defaultVehicle', a.id);
  }
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch (e) {}
  const net = () => $('#netState').classList.toggle('off', !navigator.onLine);
  addEventListener('online', net); addEventListener('offline', net); net();
  $('#backBtn').onclick = () => history.length > 1 ? history.back() : (location.hash = '#diario');
  addEventListener('hashchange', () => route());
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(r => r.update()).catch(e => console.warn('SW', e));
  }
}
init().catch(e => { document.body.innerHTML = `<p style="padding:20px">Impossibile avviare l'app: ${esc(e.message)}</p>`; });
