const KEY='warehouse-data-v1';
const today=()=>new Date().toISOString().slice(0,10);
let db;
try{db=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!db||!db.barang){db={barang:[
{kode:'BRG-001',nama:'Kardus besar',satuan:'pcs',rak:'A-01'},
{kode:'BRG-002',nama:'Lakban cokelat',satuan:'roll',rak:'A-02'},
{kode:'BRG-003',nama:'Palet kayu',satuan:'pcs',rak:'B-01'},
{kode:'BRG-004',nama:'Plastik wrap',satuan:'roll',rak:'A-02'},
{kode:'BRG-005',nama:'Sarung tangan kerja',satuan:'pasang',rak:'C-01'}],
trx:[
{tgl:'2026-12-01',jenis:'masuk',kode:'BRG-001',jumlah:120,pihak:'CV Sumber Kemas'},
{tgl:'2026-12-01',jenis:'masuk',kode:'BRG-002',jumlah:40,pihak:'CV Sumber Kemas'},
{tgl:'2026-12-02',jenis:'masuk',kode:'BRG-003',jumlah:30,pihak:'UD Kayu Jaya'},
{tgl:'2026-12-03',jenis:'masuk',kode:'BRG-004',jumlah:15,pihak:'PT Plastindo'},
{tgl:'2026-12-03',jenis:'masuk',kode:'BRG-005',jumlah:10,pihak:'Toko Safety'},
{tgl:'2026-12-05',jenis:'keluar',kode:'BRG-001',jumlah:45,pihak:'Divisi Pengiriman'},
{tgl:'2026-12-06',jenis:'keluar',kode:'BRG-005',jumlah:6,pihak:'Tim Bongkar Muat'}]}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}};
const stok=k=>db.trx.filter(t=>t.kode===k).reduce((s,t)=>s+(t.jenis==='masuk'?t.jumlah:-t.jumlah),0);
const find=k=>db.barang.find(b=>b.kode===k);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=id=>document.getElementById(id);
function msg(id,text,ok){const m=$(id);m.textContent=text;m.style.color=ok?'var(--green)':'var(--red)';setTimeout(()=>m.textContent='',3500)}

function render(){
  const q=$('cari').value.toLowerCase();
  const rows=db.barang.filter(b=>(b.kode+b.nama).toLowerCase().includes(q));
  $('tStok').innerHTML=rows.length?rows.map(b=>{const s=stok(b.kode);return `<tr><td>${esc(b.kode)}</td><td>${esc(b.nama)}</td><td class="${s<=5?'low':''}">${s}</td><td>${esc(b.satuan)}</td><td><span class="rak">${esc(b.rak)}</span></td><td><button class="del" data-kode="${esc(b.kode)}">Hapus</button></td></tr>`}).join(''):'<tr><td colspan="6" class="empty">Belum ada barang. Tambahkan lewat formulir di atas.</td></tr>';
  const opts=db.barang.map(b=>`<option value="${esc(b.kode)}">${esc(b.kode)} – ${esc(b.nama)} (stok ${stok(b.kode)})</option>`).join('');
  document.querySelectorAll('.selBarang').forEach(s=>{const v=s.value;s.innerHTML=opts;if(v)s.value=v});
  const racks={};db.barang.forEach(b=>(racks[b.rak]=racks[b.rak]||[]).push(b));
  $('racks').innerHTML=Object.keys(racks).sort().map(r=>`<div class="rackbox"><span class="rak">Rak ${esc(r)}</span><ul>${racks[r].map(b=>`<li>${esc(b.nama)}: ${stok(b.kode)} ${esc(b.satuan)}</li>`).join('')}</ul></div>`).join('')||'<p class="empty">Belum ada rak terisi.</p>';
  $('tRiwayat').innerHTML=[...db.trx].reverse().map(t=>{const b=find(t.kode);return `<tr><td>${t.tgl}</td><td class="${t.jenis==='masuk'?'in':'out'}">${t.jenis==='masuk'?'Masuk':'Keluar'}</td><td>${esc(b?b.nama:t.kode)}</td><td>${t.jumlah}</td><td>${esc(t.pihak)}</td></tr>`}).join('')||'<tr><td colspan="5" class="empty">Belum ada transaksi.</td></tr>';
  $('sJenis').textContent=db.barang.length;
  $('sStok').textContent=db.barang.reduce((s,b)=>s+stok(b.kode),0);
  $('sRak').textContent=Object.keys(racks).length;
  $('sLow').textContent=db.barang.filter(b=>stok(b.kode)<=5).length;
}

document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b===btn));
  document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==btn.dataset.tab);
});
document.querySelectorAll('input[type=date]').forEach(i=>i.value=today());
$('cari').oninput=render;

$('fBarang').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  Object.keys(f).forEach(k=>f[k]=f[k].trim());f.kode=f.kode.toUpperCase();f.rak=f.rak.toUpperCase();
  if(find(f.kode))return msg('mBarang','Kode '+f.kode+' sudah dipakai. Gunakan kode lain.');
  db.barang.push(f);save();render();e.target.reset();msg('mBarang','Barang '+f.nama+' ditambahkan.',1)};

function trx(form,jenis,mid){form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));
  const j=parseInt(f.jumlah,10);if(!(j>0))return msg(mid,'Jumlah harus lebih dari 0.');
  if(jenis==='keluar'&&j>stok(f.kode))return msg(mid,'Stok tidak cukup. Stok tersedia: '+stok(f.kode)+'.');
  db.trx.push({tgl:f.tgl,jenis,kode:f.kode,jumlah:j,pihak:f.pihak.trim()});save();render();
  form.jumlah.value='';form.pihak.value='';msg(mid,'Barang '+jenis+' tersimpan: '+j+' '+find(f.kode).satuan+'.',1)}}
trx($('fMasuk'),'masuk','mMasuk');trx($('fKeluar'),'keluar','mKeluar');

$('tStok').onclick=e=>{const b=e.target.closest('.del');if(!b)return;
  if(b.dataset.ok){const k=b.dataset.kode;db.barang=db.barang.filter(x=>x.kode!==k);db.trx=db.trx.filter(t=>t.kode!==k);save();render()}
  else{b.dataset.ok=1;b.textContent='Yakin hapus?';setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent='Hapus'}},3000)}};
render();