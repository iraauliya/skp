/* ============ PENGATURAN ============ */
// Tempel URL Web App dari Apps Script (hasil Deploy, berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbzQcDcrt6IWaaQylfbOSoKAYz4MkM86kntGh7w1HYdgxRC6L9kOwZvGWFZwvE8sASW9/exec';
const BACKEND_VERSI = '2026-12-01c';   // harus sama dengan VERSI di Code.gs
/* ===================================== */

const $ = s => document.querySelector(s);
const WARNA = ['#4f46e5', '#059669', '#d97706', '#9333ea', '#db2777', '#0891b2'];
const HARI_S = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const BLN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

let token = localStorage.getItem('bd_token') || '';
let nama = localStorage.getItem('bd_nama') || '';
const S = {
  v: 'bulan', ym: '', cache: {}, tgl: '', saran: [], weeks: [], req: 0, mreq: 0,
  snap: {},      // tanggal -> data hari dari server (kegiatan, waktu, pdf)
  base: {},      // tanggal -> entri kalender sebelum perubahan (bila belum ada snapshot)
  ver: {},       // tanggal -> penghitung perubahan, untuk membuang respon baca yang sudah usang
  touched: {}    // tanggal -> waktu perubahan terakhir selesai
};
try { S.cache = JSON.parse(localStorage.getItem('bd_cache') || '{}'); } catch (e) { S.cache = {}; }
let F = { id: '', lama: [], hapus: [], baru: [], docs: [] };
const JOBS = [], busy = { data: false, pdf: false };
let seq = 0;

/* ---------- Util ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const parse = t => t.split('-').map(Number);
const hariIni = () => { const n = new Date(); return ymd(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
const dow = t => { const [y, m, d] = parse(t); return (new Date(y, m - 1, d).getDay() + 6) % 7; };   // Senin = 0
function addDays(t, n) { const [y, m, d] = parse(t); const x = new Date(y, m - 1, d + n); return ymd(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
function addMonth(ym, n) { const [y, m] = parse(ym); const x = new Date(y, m - 1 + n, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; }
const fmtBulan = ym => { const [y, m] = parse(ym); return new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); };
const tglIndo = t => { const [y, m, d] = parse(t); return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
const tglPendek = t => { const [, m, d] = parse(t); return `${d} ${BLN_S[m - 1]}`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = n => `<span class="badge" style="background:${WARNA[n - 1]}">RHK ${n}</span>`;
const chips = a => `<span class="chips">${a.map(r => `<i style="background:${WARNA[r - 1]}">${r}</i>`).join('')}</span>`;
const thumb = id => id.startsWith('data:') ? id : `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
const spin = '<span class="mini-spin"></span>';
S.ym = hariIni().slice(0, 7);
const persist = () => {
  try {
    const c = {};
    for (const k in S.cache) { c[k] = {}; for (const t in S.cache[k]) { const { proses, ...e } = S.cache[k][t]; c[k][t] = e; } }
    localStorage.setItem('bd_cache', JSON.stringify(c));
  } catch (e) { }
};

/* ---------- Toast ---------- */
function toast(m, err) {
  const t = $('#toast');
  t.textContent = m; t.className = err ? 'err' : '';
  if (t.matches(':popover-open')) t.hidePopover();
  t.showPopover();
  clearTimeout(toast.t); toast.t = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), err ? 6000 : 2400);
}
const toastErr = e => toast(e.message || String(e), 1);
function salin(teks, pesan) { navigator.clipboard.writeText(teks).then(() => toast(pesan || 'Disalin'), () => toast('Gagal menyalin', 1)); }

/* ---------- Overlay loading (hanya untuk hal singkat yang harus ditunggu: token, foto) ---------- */
let ldN = 0, ldT = 0, ldI;
function ldShow(judul, ket) {
  ldN++;
  $('#ldTitle').textContent = judul; $('#ldMsg').textContent = ket || '';
  if (ldN === 1) {
    ldT = Date.now(); $('#ldTime').textContent = '';
    ldI = setInterval(() => { const s = Math.floor((Date.now() - ldT) / 1000); $('#ldTime').textContent = s >= 3 ? `Sudah berjalan ${s} detik…` : ''; }, 1000);
    $('#loading').showModal();
  }
}
function ldHide() { if (--ldN <= 0) { ldN = 0; clearInterval(ldI); $('#loading').close(); } }
$('#loading').addEventListener('cancel', e => e.preventDefault());
$('#loading').addEventListener('close', () => { if (ldN > 0) $('#loading').showModal(); });

/* ---------- API ---------- */
async function api(action, p, ld) {
  if (API_URL.includes('GANTI_DENGAN')) throw new Error('Isi API_URL di app.js terlebih dulu');
  if (!token) { needToken('Masukkan token untuk melanjutkan'); throw new Error('Token belum diisi'); }
  if (ld) ldShow(ld[0], ld[1]);
  try {
    let r;
    try {
      r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token, action, ...p }) });
    } catch (e) { throw new Error('Tidak dapat terhubung ke server. Periksa internet dan API_URL di app.js.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('Respon server tidak valid. Pastikan Web App di-deploy dengan akses "Anyone".'); }
    if (!j.ok) throw new Error(j.error);
    return j.data;
  } catch (e) {
    if (e.message === 'Token salah') { token = ''; localStorage.removeItem('bd_token'); needToken('Token salah. Periksa lalu masukkan ulang.'); }
    throw e;
  } finally { if (ld) ldHide(); }
}

/* ---------- Token wajib & profil ---------- */
function needToken(msg) {
  $('#cErr').textContent = msg || '';
  $('#cTok').value = token; $('#cNama').value = nama;
  $('#cTutup').hidden = !token;
  const d = $('#dlgCfg'); if (!d.open) d.showModal();
}
$('#dlgCfg').addEventListener('cancel', e => { if (!token) e.preventDefault(); });
$('#cTutup').onclick = () => $('#dlgCfg').close();
$('#frmTok').onsubmit = async e => {
  e.preventDefault();
  const baru = $('#cTok').value.trim(), lama = token;
  if (!baru) return;
  $('#cErr').textContent = '';
  token = baru;
  try {
    await loadBulan(S.ym, ['Memverifikasi token', 'Mengecek token ke server Apps Script dan memuat data bulan ini…']);
    localStorage.setItem('bd_token', token);
    nama = $('#cNama').value.trim(); localStorage.setItem('bd_nama', nama);
    $('#dlgCfg').close(); sapaRender(); toast('Tersimpan'); cekVersi();
  } catch (err) { if (token) token = lama; $('#cErr').textContent = err.message; }
};
function sapaRender() {
  const h = new Date().getHours();
  $('#greetSmall').textContent = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
  $('#greetName').textContent = nama || 'Bapak/Ibu Guru';
  $('#btnProfile').textContent = (nama || 'G').charAt(0).toUpperCase();
}
$('#btnProfile').onclick = e => { e.stopPropagation(); $('#qPop').hidden = true; $('#pop').hidden = !$('#pop').hidden; };
document.addEventListener('click', () => { $('#pop').hidden = true; $('#qPop').hidden = true; });
$('#btnSet').onclick = () => needToken('');
$('#btnOut').onclick = () => {
  if (JOBS.length && !confirm('Masih ada proses di latar belakang. Tetap keluar?')) return;
  token = ''; localStorage.removeItem('bd_token'); localStorage.removeItem('bd_cache'); S.cache = {}; S.snap = {}; renderLap();
  needToken('Anda telah keluar. Masukkan token untuk masuk lagi.');
};
async function cekVersi() {   // memastikan backend sudah di-deploy ulang
  try {
    const v = await api('versi');
    const ok = v.versi === BACKEND_VERSI;
    $('#verInfo').innerHTML = ok ? `Backend ${esc(v.versi)} ✓` : `⚠ Backend ${esc(v.versi)}, seharusnya ${BACKEND_VERSI}`;
    if (!ok) toast('Versi backend berbeda. Tempel Code.gs terbaru lalu Deploy → New version.', 1);
  } catch (e) {
    if (e.message === 'Aksi tidak dikenal') {
      $('#verInfo').textContent = '⚠ Backend lama (belum di-deploy ulang)';
      toast('Backend masih versi lama. Tempel Code.gs terbaru lalu Deploy → Manage deployments → New version.', 1);
    }
  }
}

/* ---------- Sidebar ---------- */
const mq = matchMedia('(max-width:899px)'), shell = $('#shell');
if (localStorage.getItem('bd_col') === '1') shell.classList.add('collapsed');
$('#btnSide').onclick = () => {
  if (mq.matches) shell.classList.toggle('open');
  else { shell.classList.toggle('collapsed'); localStorage.setItem('bd_col', shell.classList.contains('collapsed') ? 1 : 0); }
};
$('#scrim').onclick = () => shell.classList.remove('open');
$('#menuLaporan').onclick = e => { e.preventDefault(); shell.classList.remove('open'); };

/* =====================================================================
   ANTREAN PROSES LATAR BELAKANG
   Simpan/hapus/waktu berjalan berurutan (jalur "data"), PDF berjalan di jalur sendiri ("pdf").
   Tampilan langsung berubah (optimistic) tanpa menunggu server.
   ===================================================================== */
const jobsOf = t => JOBS.filter(j => j.tgl === t);
function addJob(j) {
  j.id = ++seq; j.status = 'antri'; j.err = '';
  if (!S.snap[j.tgl] && S.base[j.tgl] === undefined) { const e = cacheOf(j.tgl); S.base[j.tgl] = e ? { ...e } : null; }
  JOBS.push(j); renderQ(); refreshDate(j.tgl); pump(j.lane);
}
const siapJalan = (lane, x) => x.lane === lane && x.status === 'antri' &&
  (lane === 'data' || !JOBS.some(d => d.lane === 'data' && d.tgl === x.tgl && d.status !== 'gagal'));   // PDF menunggu simpanan hari itu selesai
async function pump(lane) {
  if (busy[lane]) return;
  busy[lane] = true;
  try {
    let j;
    while ((j = JOBS.find(x => siapJalan(lane, x)))) {
      j.status = 'jalan'; renderQ(); refreshDate(j.tgl);
      try { jobDone(j, await api(j.action, j.payload)); }
      catch (e) { j.status = 'gagal'; j.err = e.message; renderQ(); refreshDate(j.tgl); toast(`Gagal: ${j.label} (${tglPendek(j.tgl)}). ${e.message}`, 1); }
      pump(lane === 'data' ? 'pdf' : 'data');   // buka antrean lain yang menunggu
    }
  } finally { busy[lane] = false; }
}
function jobDone(j, d) {
  JOBS.splice(JOBS.indexOf(j), 1);
  S.touched[j.tgl] = Date.now(); S.ver[j.tgl] = (S.ver[j.tgl] || 0) + 1;
  const sn = S.snap[j.tgl];
  if (!sn) S.snap[j.tgl] = d;
  else if (j.lane === 'pdf') { sn.pdf_url = d.pdf_url; sn.basi = d.basi; }
  else { sn.kegiatan = d.kegiatan; sn.waktu = d.waktu; sn.saran = d.saran; if (sn.pdf_url) sn.basi = true; }
  if (d.saran) S.saran = d.saran;
  delete S.base[j.tgl];
  renderQ(); refreshDate(j.tgl);
  toast(j.lane === 'pdf' ? `PDF ${tglPendek(j.tgl)} siap` : 'Tersimpan ✓');
}

/* Gambaran satu hari = data server + perubahan yang masih mengantre */
function viewDay(t) {
  const sn = S.snap[t]; if (!sn) return null;
  const v = { ...sn, kegiatan: sn.kegiatan.map(k => ({ ...k })), pdfBusy: false, dataPend: false };
  for (const j of jobsOf(t)) {
    if (j.type === 'simpan') {
      const it = j.item, rec = { id: it.id || j.tmp, jam_mulai: it.jam_mulai, jam_selesai: it.jam_selesai, rhk: it.rhk, rencana_aksi: it.rencana_aksi,
        uraian: it.uraian, hasil: it.hasil, foto: [...it.keep, ...it.baru], dokumen: it.dokumen || [], st: j.status, jobId: j.id };
      const i = v.kegiatan.findIndex(k => k.id === rec.id);
      i >= 0 ? v.kegiatan[i] = rec : v.kegiatan.push(rec); v.dataPend = true;
    } else if (j.type === 'hapus' && j.status !== 'gagal') { v.kegiatan = v.kegiatan.filter(k => k.id !== j.target); v.dataPend = true; }
    else if (j.type === 'waktu' && j.status !== 'gagal') { v.waktu = j.waktu; v.dataPend = true; }
    else if (j.type === 'pdf') v.pdfBusy = j.status !== 'gagal';
  }
  v.kegiatan.sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));
  v.basi = !!v.pdf_url && (sn.basi || v.dataPend);
  return v;
}
const cacheOf = t => (S.cache[t.slice(0, 7)] || {})[t];
function updateEntry(t) {   // sinkronkan kalender dengan keadaan terbaru (termasuk yang masih mengantre)
  const m = (S.cache[t.slice(0, 7)] ||= {}), js = jobsOf(t), v = viewDay(t);
  let e = null;
  if (v) {
    if (v.kegiatan.length) e = { tanggal: t, rhk: [...new Set(v.kegiatan.map(k => String(k.rhk)))].sort(), jumlah: v.kegiatan.length, pdf_url: v.pdf_url || '', basi: v.basi };
  } else {
    const adds = js.filter(j => j.type === 'simpan' && !j.item.id), b = S.base[t];
    if (!adds.length) e = b || null;
    else e = { tanggal: t, rhk: [...new Set([...(b?.rhk || []), ...adds.map(j => String(j.item.rhk))])].sort(), jumlah: (b?.jumlah || 0) + adds.length, pdf_url: b?.pdf_url || '', basi: !!b?.pdf_url };
  }
  if (e) { e.proses = js.length > 0; m[t] = e; } else delete m[t];
}
function refreshDate(t) {
  updateEntry(t); persist();
  if (t.slice(0, 7) === S.ym) renderLap();
  if (dh.open && S.tgl === t && S.snap[t]) renderHari();
}

/* Indikator & daftar proses */
function jobText(j) {
  if (j.status === 'gagal') return 'Gagal: ' + j.err;
  if (j.status === 'antri') return j.lane === 'pdf' && JOBS.some(d => d.lane === 'data' && d.tgl === j.tgl && d.status !== 'gagal') ? 'Menunggu penyimpanan kegiatan selesai' : 'Menunggu giliran';
  return ({
    simpan: j.item?.baru?.length ? `Mengunggah ${j.item.baru.length} foto ke Google Drive dan menyimpan ke Google Sheet…` : 'Menyimpan ke Google Sheet…',
    hapus: 'Menghapus data di Google Sheet dan foto di Google Drive…', waktu: 'Menyimpan waktu kerja ke Google Sheet…',
    pdf: 'Menyusun tabel, memasukkan foto, membuat PDF, lalu mengunggah ke Google Drive…'
  })[j.type];
}
function renderQ() {
  const gagal = JOBS.filter(j => j.status === 'gagal').length, aktif = JOBS.length - gagal, b = $('#qBtn');
  b.hidden = !JOBS.length; b.className = 'q-btn' + (gagal ? ' bad' : '');
  b.innerHTML = gagal ? `⚠ ${gagal} gagal${aktif ? ` · ${aktif} berjalan` : ''}` : `${spin} ${aktif} proses`;
  $('#qPop').innerHTML = JOBS.map(j => `<div class="qi ${j.status}"><div><b>${esc(j.label)}</b> <span class="muted">${tglPendek(j.tgl)}</span>
    <div class="muted">${esc(jobText(j))}</div></div>${j.status === 'gagal' ? `<div class="qa"><button data-q="retry" data-j="${j.id}">Coba lagi</button><button data-q="drop" data-j="${j.id}">Buang</button></div>` : ''}</div>`).join('');
  if (!JOBS.length) $('#qPop').hidden = true;
}
$('#qBtn').onclick = e => { e.stopPropagation(); $('#pop').hidden = true; $('#qPop').hidden = !$('#qPop').hidden; };
$('#qPop').onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-q]'); if (b) aksiJob(+b.dataset.j, b.dataset.q); };
function aksiJob(id, a) {
  const j = JOBS.find(x => x.id === id); if (!j) return;
  if (a === 'retry') { j.status = 'antri'; j.err = ''; renderQ(); refreshDate(j.tgl); pump(j.lane); }
  else { JOBS.splice(JOBS.indexOf(j), 1); if (!S.snap[j.tgl] && JOBS.every(x => x.tgl !== j.tgl)) delete S.base[j.tgl]; renderQ(); refreshDate(j.tgl); pump('pdf'); }
}
addEventListener('beforeunload', e => { if (JOBS.some(j => j.status !== 'gagal')) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Tampilan Laporan: Harian (kalender) & Mingguan ---------- */
function showView(v) {
  S.v = v;
  $('#cal').hidden = v !== 'bulan'; $('#weeks').hidden = v !== 'minggu';
  document.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { showView(b.dataset.v); renderLap(); });
$('#mPrev').onclick = () => gantiBulan(addMonth(S.ym, -1));
$('#mNext').onclick = () => gantiBulan(addMonth(S.ym, 1));
$('#mNow').onclick = () => gantiBulan(hariIni().slice(0, 7));
function gantiBulan(ym) { S.ym = ym; renderLap(); loadBulan(ym).catch(toastErr); }
const setSync = txt => { const el = $('#mSync'); el.hidden = !txt; el.innerHTML = txt ? `${spin} ${txt}` : ''; };

async function loadBulan(ym, ld) {   // data lama dari cache langsung tampil, pembaruan berjalan diam-diam
  const ada = !!S.cache[ym], id = ++S.mreq, t0 = Date.now();
  if (ada && ym === S.ym) renderLap();
  if (!ld) setSync(ada ? 'Memperbarui data…' : `Memuat laporan ${fmtBulan(ym)}…`);
  try {
    const r = await api('rekap', { bulan: ym }, ld), m = {}, lama = S.cache[ym] || {};
    r.forEach(x => m[x.tanggal] = x);
    Object.keys(S.touched).forEach(t => { if (t.startsWith(ym) && S.touched[t] >= t0) { if (lama[t]) m[t] = lama[t]; else delete m[t]; } });   // jangan timpa perubahan yang baru selesai
    S.cache[ym] = m;
    JOBS.filter(j => j.tgl.startsWith(ym)).forEach(j => { if (!S.snap[j.tgl]) S.base[j.tgl] = m[j.tgl] ? { ...m[j.tgl] } : null; updateEntry(j.tgl); });
    persist(); if (ym === S.ym) renderLap();
  } finally { if (id === S.mreq) setSync(''); }
}
function stat(x) {
  if (!x.pdf_url) return { k: 'bad', i: '○', t: 'PDF belum dibuat' };
  return x.basi ? { k: 'warn', i: '⚠', t: 'PDF perlu diperbarui' } : { k: 'ok', i: '✓', t: 'PDF siap' };
}
function renderLap() {
  $('#mLabel').textContent = fmtBulan(S.ym);
  const m = S.cache[S.ym] || {}, a = Object.values(m), n = k => a.filter(x => stat(x).k === k).length;
  $('#stat').innerHTML = `<div><b>${a.length}</b><span>Hari ada kegiatan</span></div>
    <div class="s-ok"><b>${n('ok')}</b><span>✓ PDF siap</span></div>
    <div class="s-warn"><b>${n('warn')}</b><span>⚠ Perlu diperbarui</span></div>
    <div class="s-bad"><b>${n('bad')}</b><span>○ PDF belum dibuat</span></div>`;
  S.v === 'minggu' ? renderWeeks(m) : renderCal(m);
}
function renderCal(m) {
  const [y, mo] = parse(S.ym), n = new Date(y, mo, 0).getDate(), lead = dow(ymd(y, mo, 1)), now = hariIni();
  let h = HARI_S.map(x => `<div class="ch">${x}</div>`).join('') + '<div class="day empty"></div>'.repeat(lead);
  for (let d = 1; d <= n; d++) {
    const t = ymd(y, mo, d), x = m[t], s = x && stat(x);
    h += `<div class="day${dow(t) >= 5 ? ' wk' : ''}${t === now ? ' today' : ''}${x ? ' has s-' + s.k : ''}" data-t="${t}" role="button" tabindex="0" aria-label="${tglIndo(t)}${x ? ', ' + s.t : ''}">
      <div class="top"><span class="num">${d}</span><span class="tr">${x?.proses ? `<span class="st" title="Sedang diproses">${spin}</span>` : ''}${x ? `<span class="st" title="${s.t}">${s.i}</span>` : ''}<button class="dots" data-menu="${t}" aria-label="Menu tanggal ${d}">⋮</button></span></div>
      ${x ? chips(x.rhk) + `<span class="cnt">${x.jumlah} kegiatan</span>` : ''}</div>`;
  }
  $('#cal').innerHTML = `<div class="cal">${h}</div>`;
}
function renderWeeks(m) {
  const [y, mo] = parse(S.ym), n = new Date(y, mo, 0).getDate(), lead = dow(ymd(y, mo, 1)), now = hariIni();
  S.weeks = [];
  for (let d = 1; d <= n; d++) (S.weeks[Math.floor((lead + d - 1) / 7)] ||= []).push(ymd(y, mo, d));
  $('#weeks').innerHTML = S.weeks.map((w, i) => {
    const a = w.map(t => m[t]).filter(Boolean), [, , d1] = parse(w[0]), [, , d2] = parse(w[w.length - 1]);
    const rentang = d1 === d2 ? `${d1} ${BLN_S[mo - 1]} ${y}` : `${d1} – ${d2} ${BLN_S[mo - 1]} ${y}`;
    return `<section class="week"><div class="week-h"><b>Minggu ke-${i + 1}</b>
      <span class="muted">${rentang} · ${a.length} hari terisi · ${a.filter(x => x.pdf_url).length} PDF</span></div>` +
      w.map(t => {
        const x = m[t], s = x && stat(x);
        return `<div class="wrow${dow(t) >= 5 ? ' wk' : ''}${x ? ' has s-' + s.k : ''}" data-t="${t}">
          <div class="wd"><b>${HARI_S[dow(t)]}</b> ${parse(t)[2]} ${BLN_S[mo - 1]}${t === now ? '<em class="tdy">Hari ini</em>' : ''}</div>
          <div class="wr">${x ? chips(x.rhk) + ` <span class="muted">${x.jumlah} kegiatan</span>` : '<span class="muted">Belum ada kegiatan</span>'}</div>
          <div class="wp">${x ? s.i + ' ' + s.t : ''}${x?.proses ? ` · ${spin} diproses` : ''}</div>
          <div class="wa">${x && x.pdf_url && !x.basi ? `<button data-copy="${x.pdf_url}">Salin link</button>` : ''}<button class="dots" data-menu="${t}" aria-label="Menu tanggal">⋮</button></div>
        </div>`;
      }).join('') + '</section>';
  }).join('');
}
function menuBtn(e) {   // tombol ⋮
  const m = e.target.closest('[data-menu]'); if (!m) return false;
  e.stopPropagation();
  const r = m.getBoundingClientRect(); ctxOpen(m.dataset.menu, r.right, r.bottom + 4, true);
  return true;
}
$('#cal').onclick = e => { if (menuBtn(e)) return; const b = e.target.closest('.day[data-t]'); if (b) bukaHari(b.dataset.t); };
$('#cal').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.day[data-t]')) { e.preventDefault(); bukaHari(e.target.dataset.t); } };
$('#weeks').onclick = e => {
  if (menuBtn(e)) return;
  const c = e.target.closest('[data-copy]'); if (c) return salin(c.dataset.copy, 'Link disalin');
  const r = e.target.closest('[data-t]'); if (r) bukaHari(r.dataset.t);
};

/* ---------- Detail hari (modal) ---------- */
const dh = $('#dlgHari');
async function fetchDay(t, tries = 2) {   // buang respon bila ada perubahan selesai selagi menunggu
  for (let i = 0; i < tries; i++) {
    const v0 = S.ver[t] || 0, d = await api('hari', { tanggal: t });
    if ((S.ver[t] || 0) === v0) { S.snap[t] = d; S.saran = d.saran; renderSaran(); return d; }
  }
  return null;
}
async function bukaHari(t) {
  const id = ++S.req, ada = !!S.snap[t];
  S.tgl = t; $('#hLabel').textContent = tglIndo(t);
  $('#hPrev').disabled = $('#hNext').disabled = !ada;
  if (!dh.open) dh.showModal();          // popup tampil lebih dulu
  dh.scrollTop = 0;
  if (ada) { $('#hLoad').hidden = true; $('#hContent').hidden = false; renderHari(); $('#hSync').hidden = false; }
  else {
    $('#hLoadMsg').textContent = `Mengambil kegiatan ${tglIndo(t)} dari Google Sheet…`;
    $('#hLoad').hidden = false; $('#hContent').hidden = true; $('#hSync').hidden = true;
  }
  try {
    await fetchDay(t);
    if (id !== S.req) return;
    if (!S.snap[t]) throw new Error('Gagal memuat data hari ini, coba lagi.');
    updateEntry(t); persist(); if (t.slice(0, 7) === S.ym) renderLap();
    $('#hLoad').hidden = true; $('#hContent').hidden = false; renderHari();
  } catch (e) { if (id === S.req) { toastErr(e); if (!ada) dh.close(); } }
  finally { if (id === S.req) { $('#hPrev').disabled = $('#hNext').disabled = false; $('#hSync').hidden = true; } }
}
$('#hClose').onclick = () => dh.close();
let downEl = null;
dh.addEventListener('mousedown', e => downEl = e.target);
dh.addEventListener('click', e => { if (e.target === dh && downEl === dh) dh.close(); });
dh.addEventListener('close', () => {
  if (!S.tgl) return;
  const ym = S.tgl.slice(0, 7);
  if (ym !== S.ym) { S.ym = ym; loadBulan(ym).catch(toastErr); } else renderLap();
});
$('#hPrev').onclick = () => bukaHari(addDays(S.tgl, -1));
$('#hNext').onclick = () => bukaHari(addDays(S.tgl, 1));

const renderSaran = () => { $('#saran').innerHTML = (S.saran || []).map(x => `<option value="${esc(x.rencana_aksi)}">`).join(''); };
function kartu(k, i) {
  const st = k.st === 'gagal' ? '<span class="pill bad">⚠ Gagal tersimpan</span>' : k.st ? `<span class="pill wait">${spin} Menyimpan…</span>` : '';
  const aksi = k.st === 'gagal' ? `<button data-a="retry" data-j="${k.jobId}">Coba lagi</button><button data-a="drop" data-j="${k.jobId}">Buang</button>`
    : k.st ? '<span class="muted">Sedang diproses di latar belakang…</span>' : '<button data-a="edit">Edit</button><button data-a="del">Hapus</button>';
  return `<div class="card item${k.st ? ' pend' : ''}" data-id="${k.id}">
    <div class="meta">${i + 1}. ${esc(k.jam_mulai)} – ${esc(k.jam_selesai)} ${badge(k.rhk)} ${st}</div>
    <div class="ra">${esc(k.rencana_aksi)}</div>
    <div class="muted">${esc(k.uraian).slice(0, 140)}${k.uraian.length > 140 ? '…' : ''}</div>
    <div class="thumbs">${k.foto.map(f => `<img src="${thumb(f)}" loading="lazy" alt="">`).join('')}</div>
    ${(k.dokumen || []).map(d => `<div class="doc">📎 <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.label || d.url)}</a></div>`).join('')}
    <div class="btns">${aksi}</div></div>`;
}
function renderHari() {
  const d = viewDay(S.tgl); if (!d) return;
  $('#hLabel').textContent = tglIndo(S.tgl);
  if (document.activeElement !== $('#waktu')) $('#waktu').value = d.waktu;
  const rhk = [...new Set(d.kegiatan.map(k => +k.rhk))].sort();
  $('#ringkas').innerHTML = rhk.length ? `RHK hari ini: ${rhk.map(badge).join('')} <span class="muted">(${d.kegiatan.length} kegiatan)</span>` : '';
  $('#list').innerHTML = d.kegiatan.map(kartu).join('') || '<p class="muted">Belum ada kegiatan di tanggal ini.</p>';
  const link = d.pdf_url ? `<a href="${d.pdf_url}" target="_blank" rel="noopener">${esc(d.pdf_url)}</a>` : '';
  $('#pdfInfo').innerHTML = (d.pdfBusy ? `<div>${spin} PDF sedang dibuat di latar belakang. Anda tetap bisa menambah kegiatan lain.</div>` : '') +
    (link || (d.pdfBusy ? '' : 'Belum ada PDF.')) +
    (d.basi && !d.pdfBusy ? `<div class="warn">⚠ Ada perubahan setelah PDF dibuat${d.dataPend ? ' (menunggu penyimpanan selesai)' : ''}. Klik “Perbarui PDF”.</div>` : '');
  const b = $('#btnPdf'); b.disabled = d.pdfBusy;
  b.innerHTML = d.pdfBusy ? `${spin} PDF diproses…` : d.pdf_url ? 'Perbarui PDF' : 'Buat PDF';
  S.saran = d.saran; renderSaran();
}
$('#waktu').onchange = () => {
  const w = $('#waktu').value.trim(); if (!w) return toast('Waktu kerja tidak boleh kosong', 1);
  addJob({ lane: 'data', type: 'waktu', action: 'waktu', tgl: S.tgl, label: 'Simpan waktu kerja', waktu: w, payload: { tanggal: S.tgl, waktu: w } });
};
$('#list').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'retry' || a === 'drop') return aksiJob(+b.dataset.j, a);
  const id = b.closest('.card').dataset.id;
  if (a === 'edit') return bukaForm(viewDay(S.tgl).kegiatan.find(k => k.id === id));
  if (!confirm('Hapus kegiatan ini beserta fotonya?')) return;
  addJob({ lane: 'data', type: 'hapus', action: 'hapus', tgl: S.tgl, label: 'Hapus kegiatan', target: id, payload: { id, tanggal: S.tgl } });
};
$('#btnSalin').onclick = () => {
  const d = viewDay(S.tgl);
  if (!d?.pdf_url) return toast('Belum ada link PDF', 1);
  salin(d.pdf_url, d.basi ? 'Link disalin (PDF belum memuat perubahan terakhir)' : 'Link disalin');
};
function aksiPdf(t) {
  if (jobsOf(t).some(j => j.type === 'pdf' && j.status !== 'gagal')) return toast('PDF tanggal ini sedang diproses', 1);
  const ada = !!(cacheOf(t)?.pdf_url);
  addJob({ lane: 'pdf', type: 'pdf', action: 'pdf', tgl: t, label: ada ? 'Perbarui PDF' : 'Buat PDF', payload: { tanggal: t } });
  toast('PDF diproses di latar belakang. Anda bisa lanjut bekerja.');
}
$('#btnPdf').onclick = () => aksiPdf(S.tgl);
function tambahKegiatan(t) {   // dari menu ⋮ / klik kanan: form langsung muncul
  S.tgl = t; bukaForm(null);
  fetchDay(t).then(() => { updateEntry(t); persist(); if (t.slice(0, 7) === S.ym) renderLap(); }).catch(() => { });   // saran rencana aksi menyusul
}

/* ---------- Form kegiatan ---------- */
function bukaForm(k) {
  F = { id: k?.id || '', lama: k ? [...k.foto] : [], hapus: [], baru: [], docs: (k?.dokumen || []).map(d => ({ label: d.label || '', url: d.url || '' })) };
  $('#fTitle').textContent = k ? 'Edit Kegiatan' : 'Tambah Kegiatan';
  $('#fMulai').value = k?.jam_mulai || ''; $('#fSelesai').value = k?.jam_selesai || '';
  $('#fRhk').value = k?.rhk || '1'; $('#fRencana').value = k?.rencana_aksi || '';
  $('#fUraian').value = k?.uraian || ''; $('#fHasil').value = k?.hasil || ''; $('#fFoto').value = '';
  $('#fErr').textContent = ''; renderSaran(); fotoRender(); docsRender();
  if (!$('#dlgForm').open) $('#dlgForm').showModal();
}
function fotoRender() {
  $('#fThumbs').innerHTML =
    F.lama.map((id, i) => `<div><img src="${thumb(id)}" alt=""><button type="button" class="x" data-l="${i}">✕</button></div>`).join('') +
    F.baru.map((u, i) => `<div><img src="${u}" alt=""><button type="button" class="x" data-b="${i}">✕</button></div>`).join('');
}
$('#fThumbs').onclick = e => {
  const d = e.target.dataset;
  if (d.l !== undefined) F.hapus.push(F.lama.splice(+d.l, 1)[0]);
  if (d.b !== undefined) F.baru.splice(+d.b, 1);
  fotoRender();
};
/* Link dokumen bukti (file diunggah ke Google Drive dulu, lalu link-nya ditempel di sini) */
function docsRender() {
  $('#fDocs').innerHTML = F.docs.map((d, i) => `<div class="docrow"><div class="docin">
      <input data-i="${i}" data-f="label" placeholder="Judul dokumen, mis. Buku Materi Pembelajaran" value="${esc(d.label)}" autocomplete="off">
      <input data-i="${i}" data-f="url" type="url" inputmode="url" placeholder="https://drive.google.com/…" value="${esc(d.url)}" autocomplete="off"></div>
      <button type="button" class="x2" data-del="${i}" aria-label="Hapus link">✕</button></div>`).join('');
}
$('#fDocs').oninput = e => { const i = e.target.dataset.i; if (i !== undefined) { F.docs[+i][e.target.dataset.f] = e.target.value; $('#fErr').textContent = ''; } };
$('#fDocs').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { F.docs.splice(+b.dataset.del, 1); docsRender(); } };
$('#fDocAdd').onclick = () => { F.docs.push({ label: '', url: '' }); docsRender(); $('#fDocs').querySelector('.docrow:last-child input')?.focus(); };
function compress(file, max = 1600, q = .8) {
  return new Promise((ok, no) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', q));
    };
    im.onerror = no; im.src = u;
  });
}
$('#fFoto').onchange = async e => {
  const fs = [...e.target.files]; if (!fs.length) return;
  ldShow('Memproses foto', `Mengecilkan ${fs.length} foto agar unggahan lebih cepat…`);
  try { for (const f of fs) F.baru.push(await compress(f)); } catch (err) { toast('Gagal memproses salah satu foto', 1); } finally { ldHide(); }
  e.target.value = ''; $('#fErr').textContent = ''; fotoRender();
};
$('#fRencana').oninput = () => {
  const s = S.saran.find(x => x.rencana_aksi === $('#fRencana').value); if (!s) return;
  $('#fRhk').value = s.rhk;
  if (!$('#fUraian').value) $('#fUraian').value = s.uraian;
  if (!$('#fHasil').value) $('#fHasil').value = s.hasil;
};
$('#btnTambah').onclick = () => bukaForm(null);
$('#fBatal').onclick = () => $('#dlgForm').close();
$('#frm').onsubmit = e => {
  e.preventDefault();
  const v = { jam_mulai: $('#fMulai').value, jam_selesai: $('#fSelesai').value, rhk: $('#fRhk').value,
    rencana_aksi: $('#fRencana').value.trim(), uraian: $('#fUraian').value.trim(), hasil: $('#fHasil').value.trim() };
  if (Object.values(v).some(x => !x)) return ($('#fErr').textContent = 'Semua isian wajib diisi (tidak boleh kosong atau hanya spasi).');
  const dokumen = F.docs.map(d => ({ label: d.label.trim(), url: d.url.trim() })).filter(d => d.label || d.url);
  const salah = dokumen.find(d => !/^https?:\/\/\S+$/i.test(d.url));
  if (salah) return ($('#fErr').textContent = salah.url ? 'Link dokumen harus diawali https:// (contoh: link dari Google Drive).' : `Link untuk "${salah.label}" belum diisi.`);
  if (F.lama.length + F.baru.length + dokumen.length < 1) return ($('#fErr').textContent = 'Bukti wajib: minimal 1 foto atau 1 link dokumen.');
  const t = S.tgl, item = { id: F.id, ...v, keep: [...F.lama], baru: [...F.baru], dokumen };
  addJob({
    lane: 'data', type: 'simpan', action: 'simpan', tgl: t, label: F.id ? 'Ubah kegiatan' : 'Simpan kegiatan', tmp: 'tmp' + Date.now(), item,
    payload: { tanggal: t, item: { id: F.id, ...v, dokumen, hapus_foto: F.hapus, foto_baru: F.baru.map((u, i) => ({ name: 'f' + i, data: u.split(',')[1] })) } }
  });
  $('#dlgForm').close(); toast('Menyimpan di latar belakang…');
};

/* ---------- Menu tanggal: klik kanan dan tombol ⋮ ---------- */
const ctx = $('#ctx');
const ctxClose = () => { ctx.hidden = true; };
function ctxOpen(t, x, y, kanan) {
  const d = cacheOf(t), pdfJob = jobsOf(t).some(j => j.type === 'pdf' && j.status !== 'gagal');
  let h = `<div class="ctx-h">${tglIndo(t)}</div><button data-act="add" data-t="${t}">➕ Tambahkan kegiatan</button>`;
  if (d?.pdf_url && !d.basi) h += `<button data-act="copy" data-t="${t}">📋 Salin link PDF</button>`;   // tidak ditawarkan bila PDF sudah usang
  if (pdfJob) h += `<button disabled>${spin} PDF sedang diproses…</button>`;
  else if (d && (d.basi || !d.pdf_url)) h += `<button data-act="pdf" data-t="${t}">🔄 ${d.pdf_url ? 'Perbarui' : 'Buat'} PDF<small>${d.pdf_url ? 'Ada kegiatan yang belum masuk PDF' : 'Belum ada PDF untuk tanggal ini'}</small></button>`;
  ctx.innerHTML = h; ctx.hidden = false;
  const w = ctx.offsetWidth, hh = ctx.offsetHeight, left = kanan ? x - w : x;
  ctx.style.left = Math.max(8, Math.min(left, innerWidth - w - 8)) + 'px';
  ctx.style.top = Math.max(8, Math.min(y, innerHeight - hh - 8)) + 'px';
}
document.addEventListener('contextmenu', e => {
  const el = e.target.closest('.day[data-t], .wrow[data-t]');
  if (!el) return ctxClose();
  e.preventDefault(); ctxOpen(el.dataset.t, e.clientX, e.clientY);
});
ctx.onclick = e => {
  const b = e.target.closest('[data-act]'); ctxClose(); if (!b) return;
  const t = b.dataset.t, a = b.dataset.act;
  if (a === 'add') tambahKegiatan(t);
  if (a === 'copy') salin(cacheOf(t).pdf_url, 'Link PDF disalin');
  if (a === 'pdf') aksiPdf(t);
};
document.addEventListener('click', ctxClose);
addEventListener('scroll', ctxClose, true); addEventListener('resize', ctxClose);
addEventListener('keydown', e => { if (e.key === 'Escape') ctxClose(); });

/* ---------- Mulai ---------- */
sapaRender(); setInterval(sapaRender, 60000);
renderLap(); renderQ();
if (!token) needToken('Masukkan token untuk mulai memakai aplikasi.');
else loadBulan(S.ym).then(cekVersi).catch(toastErr);
