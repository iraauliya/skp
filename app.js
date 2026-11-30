/* ===== Token warna ===== */
:root{--bg:#f3f4f9;--card:#fff;--tx:#1e2433;--mu:#6b7280;--bd:#e3e6ee;--pr:#4f46e5;--pr2:#eef0ff;--side:#1e1b4b;
  --ok:#1f9d6b;--warn:#c98a12;--bad:#d4504b;--err:var(--bad);--r:14px;--sh:0 1px 3px #0f172a14,0 4px 14px #0f172a0d}
@media(prefers-color-scheme:dark){:root{--bg:#0f1220;--card:#1a1f33;--tx:#eef0f7;--mu:#9aa3b8;--bd:#2c3350;--pr:#818cf8;--pr2:#262c52;--side:#0a0d1c;
  --ok:#4cc38a;--warn:#e5b04a;--bad:#f0716c;--sh:none}}
.s-ok{--sc:var(--ok)}.s-warn{--sc:var(--warn)}.s-bad{--sc:var(--bad)}   /* warna status PDF */

*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--tx);-webkit-text-size-adjust:100%}
h1,h2,h3{margin:0}h3{font-size:18px;margin-bottom:6px}
a{color:var(--pr)}code{background:var(--bd);padding:1px 5px;border-radius:5px;font-size:13px}
button,input,select,textarea{font:inherit;color:inherit}
button{min-height:42px;padding:8px 14px;border:1px solid var(--bd);border-radius:10px;background:var(--card);cursor:pointer}
button:hover:not(:disabled){border-color:var(--pr)}
button.pr{background:var(--pr);color:#fff;border-color:var(--pr);font-weight:600}
button:disabled{opacity:.6;cursor:default}
input,select,textarea{width:100%;min-height:44px;padding:9px 11px;border:1px solid var(--bd);border-radius:10px;background:var(--card)}
input:focus,select:focus,textarea:focus{outline:2px solid var(--pr);outline-offset:-1px}
textarea{min-height:90px;resize:vertical}
label{display:block;font-size:13px;color:var(--mu);margin:12px 0 4px}
.muted{color:var(--mu);font-size:13px}.err{color:var(--err);font-size:13px;min-height:1em;margin:8px 0 0}
.card{background:var(--card);border:1px solid var(--bd);border-radius:var(--r);padding:14px;margin:10px 0;box-shadow:var(--sh)}
.row{display:flex;gap:8px}.row>*{flex:1}
.row3{display:grid;grid-template-columns:1fr 1fr 80px;gap:8px}
.badge{display:inline-block;color:#fff;font-size:12px;font-weight:600;padding:2px 9px;border-radius:99px;margin-right:4px}

/* ===== Shell: sidebar + konten ===== */
.shell{display:grid;grid-template-columns:var(--sbw,236px) 1fr;min-height:100dvh;transition:grid-template-columns .2s}
.col{min-width:0}
.sidebar{position:sticky;top:0;height:100dvh;background:var(--side);color:#c7d2fe;padding:14px 10px;overflow:hidden;z-index:30}
.brand{display:flex;align-items:center;gap:10px;padding:6px 8px 18px;color:#fff;font-weight:700;white-space:nowrap}
.brand small{display:block;font-weight:400;font-size:12px;color:#a5b4fc}
.logo{font-size:24px}
.menu-item{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;color:inherit;text-decoration:none;white-space:nowrap}
.menu-item:hover{background:#ffffff14}.menu-item.active{background:#4f46e5;color:#fff;font-weight:600}
.ico{font-size:18px;width:24px;text-align:center}
.scrim{display:none}

.topbar{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:12px;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));background:color-mix(in srgb,var(--card) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--bd)}
.topbar h1{font-size:18px;flex:1}
.icon-btn{width:42px;padding:0;font-size:18px}
.profile{position:relative;display:flex;align-items:center;gap:10px}
.greet{display:flex;flex-direction:column;text-align:right;line-height:1.2}.greet small{color:var(--mu);font-size:12px}
.avatar{width:42px;height:42px;padding:0;border-radius:50%;background:var(--pr);color:#fff;border:0;font-weight:700;font-size:17px}
.pop{position:absolute;right:0;top:50px;min-width:180px;background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:0 8px 24px #0003;padding:6px;display:flex;flex-direction:column;z-index:20}
.pop button{border:0;text-align:left;background:none}.pop button:hover{background:var(--pr2)}

main{max-width:1100px;margin:0 auto;padding:14px 16px 60px}

/* ===== Toolbar, statistik, legenda ===== */
.toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}
.monthnav{display:flex;align-items:center;gap:6px}.monthnav h2{font-size:18px;min-width:150px;text-align:center}
.monthnav button{min-width:42px}
.seg{display:flex;background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:3px}
.seg button{border:0;background:none;min-height:36px}.seg button.on{background:var(--pr);color:#fff;font-weight:600}
.stat{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}
.stat div{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column}
.stat div[class^=s-]{background:color-mix(in srgb,var(--sc) 11%,var(--card));border-color:color-mix(in srgb,var(--sc) 40%,var(--bd))}
.stat b{font-size:22px;color:var(--sc,inherit)}.stat span{font-size:12px;color:var(--mu)}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 6px;font-size:13px;color:var(--mu)}
.sw{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:6px;border:2px solid var(--sc,var(--bd));background:color-mix(in srgb,var(--sc,var(--bd)) 22%,var(--card))}
.sw.today{--sc:var(--pr);background:var(--card)}
.legend b{color:var(--sc)}
.hint{margin:0 0 12px}

/* ===== Tampilan Harian (kalender bulan) ===== */
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.ch{text-align:center;font-size:12px;font-weight:700;color:var(--mu);padding:4px 0}
.ch:nth-child(n+6){color:var(--bad)}
.day{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-height:92px;padding:8px;text-align:left;border-radius:12px;background:var(--card)}
.day.empty{background:none;border:0;pointer-events:none}
.day .num{font-weight:600;line-height:1.5}.day.wk .num{color:var(--bad)}
.day.has{background:color-mix(in srgb,var(--sc) 16%,var(--card));border-color:color-mix(in srgb,var(--sc) 55%,var(--bd))}
.day.has:hover{border-color:var(--sc)}
.day .st{position:absolute;right:8px;top:7px;font-size:14px;font-weight:700;color:var(--sc)}
.day .cnt{font-size:11px;color:var(--mu)}
.day.today{outline:2px solid var(--pr);outline-offset:1px}
.day.today .num{background:var(--pr);color:#fff;border-radius:99px;padding:0 9px}
.chips{display:flex;flex-wrap:wrap;gap:3px}
.chips i{font-style:normal;display:inline-grid;place-items:center;width:19px;height:19px;border-radius:6px;color:#fff;font-size:11px;font-weight:700}

/* ===== Tampilan Mingguan ===== */
.week{margin:0 0 26px;border:1px solid var(--bd);border-left:8px solid var(--wc,var(--pr));border-radius:var(--r);background:var(--card);overflow:hidden;box-shadow:var(--sh)}
.week:nth-child(3n+2){--wc:#14b8a6}.week:nth-child(3n){--wc:#a78bfa}
.week-h{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding:12px 14px;background:color-mix(in srgb,var(--wc) 14%,var(--card));border-bottom:2px solid var(--wc)}
.week-h b{font-size:15px}.week-h .muted{margin-left:8px}
.wrow{display:grid;grid-template-columns:150px 1fr 190px auto;gap:10px;align-items:center;padding:10px 14px;border-top:1px solid var(--bd);border-left:5px solid transparent;cursor:pointer}
.week-h+.wrow{border-top:0}
.wrow:hover{background:var(--pr2)}
.wrow.has{background:color-mix(in srgb,var(--sc) 12%,var(--card));border-left-color:var(--sc)}
.wrow.has:hover{background:color-mix(in srgb,var(--sc) 20%,var(--card))}
.wrow.wk .wd{color:var(--bad)}
.wp{font-size:13px;font-weight:600;color:var(--sc,var(--mu))}
.wa{display:flex;gap:6px;justify-content:flex-end}.wa button{min-height:38px}
.tdy{font-style:normal;font-size:11px;font-weight:700;background:var(--pr);color:#fff;border-radius:99px;padding:1px 8px;margin-left:6px}

/* ===== Menu klik kanan ===== */
.ctx{position:fixed;z-index:1000;min-width:230px;background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:0 10px 30px #0006;padding:6px}
.ctx button{display:flex;flex-direction:column;align-items:flex-start;width:100%;min-height:0;border:0;background:none;text-align:left;padding:8px 10px;border-radius:8px}
.ctx button:hover{background:var(--pr2)}.ctx small{color:var(--mu)}

/* ===== Modal detail hari ===== */
dialog{border:0;border-radius:16px;padding:18px;width:min(520px,94vw);max-height:92dvh;overflow:auto;background:var(--card);color:var(--tx)}
dialog::backdrop{background:#0f172a99}
#dlgHari{width:min(1000px,96vw);max-height:94dvh;padding:0;background:var(--bg)}
.dh-head{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 16px;background:var(--card);border-bottom:1px solid var(--bd)}
.dh-head .monthnav h2{font-size:17px;min-width:0}
#hClose{width:42px;padding:0}
#dlgHari .layout{padding:4px 16px 16px}
.layout{display:grid;grid-template-areas:"tgl" "content" "pdf"}
.panel-tgl{grid-area:tgl}.content{grid-area:content}.panel-pdf{grid-area:pdf}
#pdfInfo{margin:8px 0 12px;word-break:break-all}#ringkas{margin-top:10px}
.item .meta{font-size:13px;color:var(--mu)}.item .ra{margin:4px 0;font-weight:600}
.item .btns{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}.item .btns button{min-height:40px}
.warn{color:var(--warn);font-size:13px;margin-top:4px}
.thumbs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.thumbs div{position:relative}
.thumbs img{width:84px;height:84px;object-fit:cover;border-radius:8px;border:1px solid var(--bd);display:block}
.thumbs .x{position:absolute;top:3px;right:3px;min-height:0;width:26px;height:26px;padding:0;border-radius:50%;background:#000b;color:#fff;border:0}
#btnTambah{width:100%;margin:6px 0 10px}

/* ===== Dialog lain, loading, toast ===== */
.actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;position:sticky;bottom:-18px;padding:10px 0 4px;background:var(--card)}
#dlgForm{width:min(600px,94vw)}
#loading[open]{display:flex}
#loading{width:min(440px,92vw);gap:16px;align-items:center;padding:20px}
#loading::backdrop{background:#0f172ab3;backdrop-filter:blur(2px);cursor:wait}
#loading p{margin:4px 0 0;color:var(--mu);font-size:14px}
.spin{flex:none;width:38px;height:38px;border-radius:50%;border:4px solid var(--bd);border-top-color:var(--pr);animation:sp .8s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
#toast{inset:auto auto 24px 50%;transform:translateX(-50%);margin:0;border:0;background:#111827;color:#fff;padding:10px 16px;border-radius:10px;max-width:90vw}
#toast.err{background:#b91c1c}

/* ===== HP ===== */
@media(max-width:899px){
  .shell{grid-template-columns:1fr}
  .sidebar{position:fixed;left:0;top:0;width:250px;transform:translateX(-100%);transition:transform .2s}
  .shell.open .sidebar{transform:none;box-shadow:0 0 40px #0008}
  .shell.open .scrim{display:block;position:fixed;inset:0;background:#0006;z-index:25}
}
@media(max-width:600px){
  .greet small{display:none}.greet b{font-size:14px}
  main{padding:10px 10px 60px}
  .stat{grid-template-columns:1fr 1fr}
  .cal{gap:4px}.day{min-height:62px;padding:5px;gap:4px;border-radius:9px}
  .day .st{right:4px;top:4px;font-size:11px}.day .cnt{display:none}
  .chips i{width:15px;height:15px;font-size:10px;border-radius:4px}
  .day.today .num{padding:0 6px}
  .monthnav h2{min-width:0;flex:1;font-size:16px}.monthnav{flex:1}.seg{width:100%}.seg button{flex:1}
  .wrow{grid-template-columns:1fr auto;grid-template-areas:"d a" "r a" "p a"}
  .wd{grid-area:d}.wr{grid-area:r}.wp{grid-area:p}.wa{grid-area:a;flex-direction:column}
  #dlgForm,#dlgHari{width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border-radius:0}
}

/* ===== Desktop ===== */
@media(min-width:900px){
  .shell.collapsed{--sbw:68px}
  .shell.collapsed .lbl{display:none}
  .shell.collapsed .menu-item{justify-content:center;padding:11px 0}
  .shell.collapsed .brand{justify-content:center;padding-left:0;padding-right:0}
  #dlgHari .layout{grid-template-columns:1fr 330px;grid-template-areas:"content tgl" "content pdf";column-gap:16px;align-items:start}
  .item .btns{justify-content:flex-start}
}
