/* ============ PENGATURAN ============ */
// Tempel URL Web App dari Apps Script (hasil Deploy, berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbx3eeM-W9MYFLBg52j92xZdqMM5m7OtaAvaKMGquJ77aoaL5x78f7jpBQoWSXAdgTOE/exec';
/* ===================================== */

const $ = s => document.querySelector(s);
const WARNA = ['#4f46e5', '#059669', '#d97706', '#9333ea', '#db2777', '#0891b2'];
const HARI_S = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const BLN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

let token = localStorage.getItem('bd_token') || '';
let nama = localStorage.getItem('bd_nama') || '';
const S = { v: 'bulan', ym: '', cache: {}, tgl: '', d: null, weeks: [], req: 0, saran: [] };
let F = { id: '', lama: [], hapus: [], baru: [] };

/* ---------- Util tanggal ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const parse = t => t.split('-').map(Number);
const hariIni = () => { const n = new Date(); return ymd(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
const dow = t => { const [y, m, d] = parse(t); return (new Date(y, m - 1, d).getDay() + 6) % 7; };   // Senin = 0
function addDays(t, n) { const [y, m, d] = parse(t); const x = new Date(y, m - 1, d + n); return ymd(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
function addMonth(ym, n) { const [y, m] = parse(ym); const x = new Date(y, m - 1 + n, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`; }
function fmtBulan(ym) { const [y, m] = parse(ym); return new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); }
function tglIndo(t) { const [y, m, d] = parse(t); return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const badge = n => `<span class="badge" style="background:${WARNA[n - 1]}">RHK ${n}</span>`;
const chips = a => `<span class="chips">${a.map(r => `<i style="background:${WARNA[r - 1]}">${r}</i>`).join('')}</span>`;
const thumb = id => `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
S.ym = hariIni().slice(0, 7);

/* ---------- Toast ---------- */
function toast(m, err) {
  const t = $('#toast');
  t.textContent = m; t.className = err ? 'err' : '';
  if (t.matches(':popover-open')) t.hidePopover();
  t.showPopover();
  clearTimeout(toast.t); toast.t = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), err ? 5000 : 2200);
}
const toastErr = e => toast(e.message || String(e), 1);
function salin(teks, pesan) { navigator.clipboard.writeText(teks).then(() => toast(pesan || 'Disalin'), () => toast('Gagal menyalin', 1)); }

/* ---------- Overlay loading (selalu menyebut alasan) ---------- */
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
$('#dlgCfg').addEventListener('cancel', e => { if (!token) e.preventDefault(); });   // tidak bisa ditutup bila token belum ada
$('#cTutup').onclick = () => $('#dlgCfg').close();
$('#frmTok').onsubmit = async e => {
  e.preventDefault();
  const baru = $('#cTok').value.trim(), lama = token;
  if (!baru) return;
  $('#cErr').textContent = '';
  token = baru; S.cache = {};
  try {
    await loadBulan(S.ym, true, ['Memverifikasi token', 'Mengecek token ke server Apps Script dan memuat data bulan ini…']);
    localStorage.setItem('bd_token', token);
    nama = $('#cNama').value.trim(); localStorage.setItem('bd_nama', nama);
    $('#dlgCfg').close(); sapaRender(); toast('Tersimpan');
  } catch (err) { if (token) token = lama; $('#cErr').textContent = err.message; }
};
function sapaRender() {
  const h = new Date().getHours();
  $('#greetSmall').textContent = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
  $('#greetName').textContent = nama || 'Bapak/Ibu Guru';
  $('#btnProfile').textContent = (nama || 'G').charAt(0).toUpperCase();
}
$('#btnProfile').onclick = e => { e.stopPropagation(); $('#pop').hidden = !$('#pop').hidden; };
document.addEventListener('click', () => $('#pop').hidden = true);
$('#btnSet').onclick = () => needToken('');
$('#btnOut').onclick = () => { token = ''; localStorage.removeItem('bd_token'); S.cache = {}; renderLap(); needToken('Anda telah keluar. Masukkan token untuk masuk lagi.'); };

/* ---------- Sidebar ---------- */
const mq = matchMedia('(max-width:899px)'), shell = $('#shell');
if (localStorage.getItem('bd_col') === '1') shell.classList.add('collapsed');
$('#btnSide').onclick = () => {
  if (mq.matches) shell.classList.toggle('open');
  else { shell.classList.toggle('collapsed'); localStorage.setItem('bd_col', shell.classList.contains('collapsed') ? 1 : 0); }
};
$('#scrim').onclick = () => shell.classList.remove('open');
$('#menuLaporan').onclick = e => { e.preventDefault(); shell.classList.remove('open'); };

/* ---------- Tampilan Laporan: kalender & mingguan ---------- */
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

async function loadBulan(ym, force, ld) {
  if (!force && S.cache[ym]) return renderLap();
  const r = await api('rekap', { bulan: ym }, ld || ['Memuat laporan', `Mengambil data kegiatan ${fmtBulan(ym)} dari Google Sheet…`]);
  const m = {}; r.forEach(x => m[x.tanggal] = x);
  S.cache[ym] = m; renderLap();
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
      <div class="top"><span class="num">${d}</span><span class="tr">${x ? `<span class="st" title="${s.t}">${s.i}</span>` : ''}<button class="dots" data-menu="${t}" aria-label="Menu tanggal ${d}">⋮</button></span></div>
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
          <div class="wp">${x ? s.i + ' ' + s.t : ''}</div>
          <div class="wa">${x && x.pdf_url ? `<button data-copy="${x.pdf_url}">Salin link</button>` : ''}<button class="dots" data-menu="${t}" aria-label="Menu tanggal">⋮</button></div>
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
async function bukaHari(t) {
  const id = ++S.req;
  S.tgl = t; $('#hLabel').textContent = tglIndo(t);
  $('#hLoadMsg').textContent = `Mengambil kegiatan ${tglIndo(t)} dari Google Sheet…`;
  $('#hLoad').hidden = false; $('#hContent').hidden = true; $('#hPrev').disabled = $('#hNext').disabled = true;
  if (!dh.open) dh.showModal();          // popup tampil lebih dulu
  dh.scrollTop = 0;
  try {
    const d = await api('hari', { tanggal: t });
    if (id !== S.req) return;
    S.d = d; renderHari(); $('#hLoad').hidden = true; $('#hContent').hidden = false;
  } catch (e) { if (id === S.req) { toastErr(e); dh.close(); } }
  finally { if (id === S.req) $('#hPrev').disabled = $('#hNext').disabled = false; }
}
$('#hClose').onclick = () => dh.close();
let downEl = null;
dh.addEventListener('mousedown', e => downEl = e.target);
dh.addEventListener('click', e => { if (e.target === dh && downEl === dh) dh.close(); });   // klik area gelap = tutup
dh.addEventListener('close', () => {
  if (!S.tgl) return;
  const ym = S.tgl.slice(0, 7);
  if (ym !== S.ym) { S.ym = ym; loadBulan(ym).catch(toastErr); } else renderLap();
});
$('#hPrev').onclick = () => bukaHari(addDays(S.tgl, -1));
$('#hNext').onclick = () => bukaHari(addDays(S.tgl, 1));

function syncCache() {   // perbarui kalender/mingguan tanpa memuat ulang
  const d = S.d, ym = S.tgl.slice(0, 7), m = (S.cache[ym] ||= {});
  if (!d.kegiatan.length) return delete m[S.tgl];
  m[S.tgl] = { tanggal: S.tgl, rhk: [...new Set(d.kegiatan.map(k => k.rhk))].sort(), jumlah: d.kegiatan.length, pdf_url: d.pdf_url, basi: d.basi };
}
function renderHari() {
  const d = S.d;
  $('#hLabel').textContent = tglIndo(S.tgl); $('#waktu').value = d.waktu;
  const rhk = [...new Set(d.kegiatan.map(k => +k.rhk))].sort();
  $('#ringkas').innerHTML = rhk.length ? `RHK hari ini: ${rhk.map(badge).join('')} <span class="muted">(${d.kegiatan.length} kegiatan)</span>` : '';
  $('#list').innerHTML = d.kegiatan.map((k, i) => `
    <div class="card item" data-id="${k.id}">
      <div class="meta">${i + 1}. ${esc(k.jam_mulai)} – ${esc(k.jam_selesai)} ${badge(k.rhk)}</div>
      <div class="ra">${esc(k.rencana_aksi)}</div>
      <div class="muted">${esc(k.uraian).slice(0, 140)}${k.uraian.length > 140 ? '…' : ''}</div>
      <div class="thumbs">${k.foto.map(f => `<img src="${thumb(f)}" loading="lazy" alt="">`).join('')}</div>
      <div class="btns"><button data-a="edit">Edit</button><button data-a="del">Hapus</button></div>
    </div>`).join('') || '<p class="muted">Belum ada kegiatan di tanggal ini.</p>';
  $('#pdfInfo').innerHTML = d.pdf_url
    ? `<a href="${d.pdf_url}" target="_blank" rel="noopener">${esc(d.pdf_url)}</a>` + (d.basi ? '<div class="warn">⚠ Ada perubahan setelah PDF dibuat. Klik “Perbarui PDF”.</div>' : '')
    : 'Belum ada PDF.';
  $('#btnPdf').textContent = d.pdf_url ? 'Perbarui PDF' : 'Buat PDF';
  S.saran = d.saran; renderSaran();
  syncCache();
}
$('#waktu').onchange = async () => {
  try { S.d = await api('waktu', { tanggal: S.tgl, waktu: $('#waktu').value }, ['Menyimpan waktu kerja', 'Memperbarui data di Google Sheet…']); renderHari(); toast('Waktu tersimpan'); }
  catch (e) { toastErr(e); }
};
$('#list').onclick = async e => {
  const a = e.target.dataset.a; if (!a) return;
  const id = e.target.closest('.card').dataset.id;
  if (a === 'edit') return bukaForm(S.d.kegiatan.find(k => k.id === id));
  if (!confirm('Hapus kegiatan ini beserta fotonya?')) return;
  try { S.d = await api('hapus', { id, tanggal: S.tgl }, ['Menghapus kegiatan', 'Menghapus data di Google Sheet dan foto di Google Drive…']); renderHari(); }
  catch (err) { toastErr(err); }
};
$('#btnSalin').onclick = () => S.d?.pdf_url ? salin(S.d.pdf_url, 'Link disalin') : toast('Belum ada link PDF', 1);
const cacheOf = t => (S.cache[t.slice(0, 7)] || {})[t];
const renderSaran = () => { $('#saran').innerHTML = (S.saran || []).map(x => `<option value="${esc(x.rencana_aksi)}">`).join(''); };
function refreshAfter() {                    // setelah data berubah: segarkan modal bila terbuka, kalau tidak segarkan kalender
  S.saran = S.d.saran; renderSaran();
  if (dh.open) renderHari(); else { syncCache(); renderLap(); }
}
async function aksiPdf(t) {
  const ada = !!(cacheOf(t)?.pdf_url || (S.d?.tanggal === t && S.d.pdf_url));
  S.tgl = t;
  try {
    S.d = await api('pdf', { tanggal: t }, [ada ? 'Memperbarui PDF' : 'Membuat PDF',
      'Menyusun tabel kegiatan, memasukkan foto, mengubahnya menjadi PDF, lalu mengunggah ke Google Drive. Biasanya 10–60 detik, jangan tutup halaman ini.']);
    refreshAfter(); toast('PDF siap');
  } catch (e) { toastErr(e); }
}
$('#btnPdf').onclick = () => aksiPdf(S.tgl);
function tambahKegiatan(t) {                 // dari menu ⋮ / klik kanan: form langsung muncul
  S.tgl = t; bukaForm(null);
  api('hari', { tanggal: t }).then(d => { S.saran = d.saran; renderSaran(); }).catch(() => { });   // saran rencana aksi menyusul
}

/* ---------- Form kegiatan ---------- */
function bukaForm(k) {
  F = { id: k?.id || '', lama: k ? [...k.foto] : [], hapus: [], baru: [] };
  $('#fTitle').textContent = k ? 'Edit Kegiatan' : 'Tambah Kegiatan';
  $('#fMulai').value = k?.jam_mulai || ''; $('#fSelesai').value = k?.jam_selesai || '';
  $('#fRhk').value = k?.rhk || '1'; $('#fRencana').value = k?.rencana_aksi || '';
  $('#fUraian').value = k?.uraian || ''; $('#fHasil').value = k?.hasil || ''; $('#fFoto').value = '';
  $('#fErr').textContent = ''; renderSaran(); fotoRender();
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
$('#frm').onsubmit = async e => {
  e.preventDefault();
  const v = { jam_mulai: $('#fMulai').value, jam_selesai: $('#fSelesai').value, rhk: $('#fRhk').value,
    rencana_aksi: $('#fRencana').value.trim(), uraian: $('#fUraian').value.trim(), hasil: $('#fHasil').value.trim() };
  if (Object.values(v).some(x => !x)) return ($('#fErr').textContent = 'Semua isian wajib diisi (tidak boleh kosong atau hanya spasi).');
  if (F.lama.length + F.baru.length < 1) return ($('#fErr').textContent = 'Foto wajib diunggah, minimal 1.');
  $('#fErr').textContent = '';
  const n = F.baru.length;
  try {
    const item = { id: F.id, ...v, hapus_foto: F.hapus, foto_baru: F.baru.map((u, i) => ({ name: 'f' + i, data: u.split(',')[1] })) };
    S.d = await api('simpan', { tanggal: S.tgl, item }, ['Menyimpan kegiatan',
      n ? `Mengunggah ${n} foto ke Google Drive dan menyimpan data ke Google Sheet…` : 'Menyimpan data ke Google Sheet…']);
    $('#dlgForm').close(); refreshAfter(); toast('Tersimpan');
  } catch (err) { toastErr(err); }
};

/* ---------- Menu tanggal: klik kanan dan tombol ⋮ ---------- */
const ctx = $('#ctx');
const ctxClose = () => { ctx.hidden = true; };
function ctxOpen(t, x, y, kanan) {
  const d = cacheOf(t);
  let h = `<div class="ctx-h">${tglIndo(t)}</div><button data-act="add" data-t="${t}">➕ Tambahkan kegiatan</button>`;
  if (d?.pdf_url) h += `<button data-act="copy" data-t="${t}">📋 Salin link PDF${d.basi ? '<small>PDF belum memuat perubahan terakhir</small>' : ''}</button>`;
  if (d && (d.basi || !d.pdf_url)) h += `<button data-act="pdf" data-t="${t}">🔄 ${d.pdf_url ? 'Perbarui' : 'Buat'} PDF<small>${d.pdf_url ? 'Ada kegiatan yang belum masuk PDF' : 'Belum ada PDF untuk tanggal ini'}</small></button>`;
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
renderLap();
if (!token) needToken('Masukkan token untuk mulai memakai aplikasi.');
else loadBulan(S.ym, true).catch(toastErr);
