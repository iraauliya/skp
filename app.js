/* ============ PENGATURAN ============ */
// Tempel URL Web App dari Apps Script (hasil Deploy, berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbyvGOej1WIsRAMb9dfJflYXCOe5JbXGtU3mzMMF73nPvaDSGRD1jCJkHTKQv8pHpKed/exec';
/* ===================================== */

const $ = s => document.querySelector(s);
const WARNA = ['#2563eb', '#059669', '#d97706', '#9333ea', '#db2777', '#0891b2'];
let token = localStorage.getItem('bd_token') || '';
let cur = { tgl: hariIni(), d: null };
let rekapData = [];
let F = { id: '', lama: [], hapus: [], baru: [] };

/* ---------- Util ---------- */
function hariIni() {
  const n = new Date();
  return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
}
function tglIndo(t) {
  const [y, m, d] = t.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function badge(n) { return `<span class="badge" style="background:${WARNA[n - 1]}">RHK ${n}</span>`; }
function thumb(id) { return `https://drive.google.com/thumbnail?id=${id}&sz=w300`; }
function toast(m, err) {
  const t = $('#toast');
  t.textContent = m; t.className = err ? 'err' : ''; t.style.display = 'block';
  clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', err ? 5000 : 2200);
}
function salin(teks, pesan) {
  navigator.clipboard.writeText(teks).then(() => toast(pesan || 'Disalin'), () => toast('Gagal menyalin', 1));
}

async function api(action, p = {}) {
  if (API_URL.includes('GANTI_DENGAN')) throw new Error('Isi API_URL di app.js terlebih dulu');
  if (!token) { $('#dlgCfg').showModal(); throw new Error('Isi token di Pengaturan'); }
  const r = await fetch(API_URL, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, action, ...p })
  });
  let j;
  try { j = await r.json(); } catch (e) { throw new Error('Respon server tidak valid. Pastikan Web App di-deploy dengan akses "Anyone".'); }
  if (!j.ok) throw new Error(j.error);
  return j.data;
}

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

/* ---------- Pengaturan & tab ---------- */
$('#btnCfg').onclick = () => { $('#cTok').value = token; $('#dlgCfg').showModal(); };
$('#frmCfg').onsubmit = e => {
  if (e.submitter?.value !== 'ok') return;
  token = $('#cTok').value; localStorage.setItem('bd_token', token); loadHari();
};
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#hari').hidden = b.dataset.tab !== 'hari';
  $('#rekap').hidden = b.dataset.tab !== 'rekap';
  if (b.dataset.tab === 'rekap') loadRekap();
});

/* ---------- Harian ---------- */
$('#tgl').value = cur.tgl;
$('#tgl').onchange = () => { if ($('#tgl').value) { cur.tgl = $('#tgl').value; loadHari(); } };
$('#waktu').onchange = async () => {
  try { cur.d = await api('waktu', { tanggal: cur.tgl, waktu: $('#waktu').value }); render(); toast('Waktu tersimpan'); }
  catch (e) { toast(e.message, 1); }
};

async function loadHari() {
  $('#list').innerHTML = '<p class="muted">Memuat…</p>';
  try { cur.d = await api('hari', { tanggal: cur.tgl }); render(); }
  catch (e) { toast(e.message, 1); $('#list').innerHTML = ''; }
}

function render() {
  const d = cur.d;
  $('#judul').textContent = tglIndo(cur.tgl);
  $('#waktu').value = d.waktu;
  const rhk = [...new Set(d.kegiatan.map(k => +k.rhk))].sort();
  $('#ringkas').innerHTML = rhk.length
    ? `RHK hari ini: ${rhk.map(badge).join('')} <span class="muted">(${d.kegiatan.length} kegiatan)</span>` : '';
  $('#list').innerHTML = d.kegiatan.map((k, i) => `
    <div class="card item" data-id="${k.id}">
      <div class="meta">${i + 1}. ${esc(k.jam_mulai)} – ${esc(k.jam_selesai)} ${badge(k.rhk)}</div>
      <div class="ra">${esc(k.rencana_aksi)}</div>
      <div class="muted">${esc(k.uraian).slice(0, 140)}${k.uraian.length > 140 ? '…' : ''}</div>
      <div class="thumbs">${k.foto.map(f => `<img src="${thumb(f)}" loading="lazy" alt="">`).join('')}</div>
      <div class="btns"><button data-a="edit">Edit</button><button data-a="del">Hapus</button></div>
    </div>`).join('') || '<p class="muted">Belum ada kegiatan di tanggal ini.</p>';
  $('#pdfInfo').innerHTML = d.pdf_url
    ? `<a href="${d.pdf_url}" target="_blank" rel="noopener">${esc(d.pdf_url)}</a>` +
      (d.basi ? '<div class="warn">⚠ Ada perubahan setelah PDF dibuat. Klik “Buat / Perbarui PDF”.</div>' : '')
    : 'Belum ada PDF.';
  $('#saran').innerHTML = d.saran.map(s => `<option value="${esc(s.rencana_aksi)}">`).join('');
}

$('#list').onclick = async e => {
  const a = e.target.dataset.a; if (!a) return;
  const id = e.target.closest('.card').dataset.id;
  if (a === 'edit') return bukaForm(cur.d.kegiatan.find(k => k.id === id));
  if (!confirm('Hapus kegiatan ini beserta fotonya?')) return;
  try { cur.d = await api('hapus', { id, tanggal: cur.tgl }); render(); } catch (err) { toast(err.message, 1); }
};
$('#btnSalin').onclick = () => cur.d?.pdf_url ? salin(cur.d.pdf_url, 'Link disalin') : toast('Belum ada link PDF', 1);
$('#btnPdf').onclick = async () => {
  const b = $('#btnPdf'); b.disabled = true; b.textContent = 'Membuat PDF… (10–60 detik)';
  try { cur.d = await api('pdf', { tanggal: cur.tgl }); render(); toast('PDF siap'); }
  catch (e) { toast(e.message, 1); }
  finally { b.disabled = false; b.textContent = 'Buat / Perbarui PDF'; }
};

/* ---------- Form kegiatan ---------- */
function bukaForm(k) {
  F = { id: k?.id || '', lama: k ? [...k.foto] : [], hapus: [], baru: [] };
  $('#fTitle').textContent = k ? 'Edit Kegiatan' : 'Tambah Kegiatan';
  $('#fMulai').value = k?.jam_mulai || ''; $('#fSelesai').value = k?.jam_selesai || '';
  $('#fRhk').value = k?.rhk || '1'; $('#fRencana').value = k?.rencana_aksi || '';
  $('#fUraian').value = k?.uraian || ''; $('#fHasil').value = k?.hasil || ''; $('#fFoto').value = '';
  fotoRender(); $('#dlgForm').showModal();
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
$('#fFoto').onchange = async e => {
  for (const f of e.target.files) F.baru.push(await compress(f));
  e.target.value = ''; fotoRender();
};
$('#fRencana').oninput = () => {
  const s = cur.d.saran.find(x => x.rencana_aksi === $('#fRencana').value); if (!s) return;
  $('#fRhk').value = s.rhk;
  if (!$('#fUraian').value) $('#fUraian').value = s.uraian;
  if (!$('#fHasil').value) $('#fHasil').value = s.hasil;
};
$('#btnTambah').onclick = () => bukaForm(null);
$('#fBatal').onclick = () => $('#dlgForm').close();
$('#frm').onsubmit = async e => {
  e.preventDefault();
  const b = $('#fSimpan'); b.disabled = true; b.textContent = 'Menyimpan…';
  try {
    const item = {
      id: F.id, jam_mulai: $('#fMulai').value, jam_selesai: $('#fSelesai').value, rhk: $('#fRhk').value,
      rencana_aksi: $('#fRencana').value.trim(), uraian: $('#fUraian').value.trim(), hasil: $('#fHasil').value.trim(),
      hapus_foto: F.hapus, foto_baru: F.baru.map((u, i) => ({ name: 'f' + i, data: u.split(',')[1] }))
    };
    cur.d = await api('simpan', { tanggal: cur.tgl, item });
    $('#dlgForm').close(); render(); toast('Tersimpan');
  } catch (err) { toast(err.message, 1); }
  finally { b.disabled = false; b.textContent = 'Simpan'; }
};

/* ---------- Rekap ---------- */
$('#bulan').value = cur.tgl.slice(0, 7);
$('#bulan').onchange = loadRekap;
async function loadRekap() {
  const el = $('#rekapList'); el.innerHTML = '<p class="muted">Memuat…</p>';
  try {
    rekapData = await api('rekap', { bulan: $('#bulan').value });
    el.innerHTML = rekapData.map(x => `
      <div class="card rekap-item">
        <div>
          <b>${tglIndo(x.tanggal)}</b>
          <div style="margin:6px 0">${x.rhk.map(badge).join('')} <span class="muted">${x.jumlah} kegiatan</span></div>
          ${x.pdf_url ? `<div class="muted" style="word-break:break-all">${esc(x.pdf_url)}</div>` : '<span class="muted">Belum ada PDF</span>'}
          ${x.basi ? '<div class="warn">⚠ PDF perlu diperbarui</div>' : ''}
        </div>
        <div class="aksi">
          ${x.pdf_url ? `<button class="pr" data-copy="${x.pdf_url}">Salin link</button><a class="btn" href="${x.pdf_url}" target="_blank" rel="noopener">Buka</a>` : ''}
          <button data-go="${x.tanggal}">Edit hari</button>
        </div>
      </div>`).join('') || '<p class="muted">Tidak ada data di bulan ini.</p>';
  } catch (e) { toast(e.message, 1); el.innerHTML = ''; }
}
$('#rekapList').onclick = e => {
  const d = e.target.dataset;
  if (d.copy) salin(d.copy, 'Link disalin');
  if (d.go) { cur.tgl = d.go; $('#tgl').value = d.go; document.querySelector('.tabs button[data-tab=hari]').click(); loadHari(); }
};
$('#btnSalinSemua').onclick = () => {
  const baris = [...rekapData].reverse().filter(x => x.pdf_url).map(x => `${tglIndo(x.tanggal)}\t${x.pdf_url}`);
  baris.length ? salin(baris.join('\n'), baris.length + ' link disalin') : toast('Belum ada link PDF di bulan ini', 1);
};

/* ---------- Mulai ---------- */
if (token) loadHari();
else $('#list').innerHTML = '<p class="muted">Klik ⚙ Pengaturan dan isi token untuk memulai.</p>';
