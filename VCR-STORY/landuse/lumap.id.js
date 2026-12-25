// Interactive land-use map for the Land use view: land cover, zoning blocks, building use,
// VCR buildings and road use, drawn from landuse/layers.json (traced from FollowBoard's map).
(function(){
'use strict';
const root=document.getElementById('lumap');if(!root)return;
const cv=root.querySelector('canvas'),g=cv.getContext('2d'),box=root.querySelector('.lu-canvas');
const info=root.querySelector('.lu-info'),legend=root.querySelector('.lu-legend'),note=root.querySelector('.lu-note');
const hit=document.createElement('canvas').getContext('2d');
let L=null,base=null,loading=false,layer='cover',showBase=false,hover=null,pinned=null;
const view={s:0.2,cx:1500,cy:2300};let W=0,H=0,dpr=1;
const ATLAS=[3145,4096];
const LAYERS={
  cover:{label:'Tutupan lahan',pick:'cover',text:'Tutupan lahan hasil penelusuran peta, dengan bentuk bangunan yang sudah dirapikan. Arahkan kursor untuk melihat kelas dan luasnya.'},
  zoning:{label:'Blok zonasi',pick:'blocks',text:'Blok yang dibatasi jaringan jalan, rel, dan garis pantai, diwarnai menurut fungsi rancangan yang mendominasi luas lantai bangunannya (LBCS).'},
  buildings:{label:'Fungsi bangunan',pick:'buildings',text:'Semua 1,717 bangunan diwarnai menurut fungsi lahannya (LBCS). Arahkan kursor untuk melihat fungsi, sumber data, dan tingkat keyakinannya.'},
  vcr:{label:'Bangunan VCR',pick:'buildings',text:'Bangunan yang dipakai pemain VCR, diwarnai menurut fungsinya di VCR. Bangunan abu-abu belum memiliki fungsi VCR yang terverifikasi.'},
  roads:{label:'Penggunaan jalan di VCR',pick:'roads',text:'Ruas jalan diwarnai menurut jumlah perjalanan VCR selama 12 malam (13–24 Des), skala logaritmik.'}
};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>n>=1000?(n/1000).toFixed(n>=10000?0:1)+'k':String(n);

function decode(d,q,close){const p=new Path2D();let x=0,y=0,bb=[1e9,1e9,-1e9,-1e9];
  for(let i=0;i<d.length;i+=2){x+=d[i];y+=d[i+1];const X=x/q,Y=y/q;i?p.lineTo(X,Y):p.moveTo(X,Y);
    if(X<bb[0])bb[0]=X;if(Y<bb[1])bb[1]=Y;if(X>bb[2])bb[2]=X;if(Y>bb[3])bb[3]=Y;}
  if(close)p.closePath();return [p,bb];}
function polyPath(polys,q){const p=new Path2D(),bb=[1e9,1e9,-1e9,-1e9];
  for(const rings of polys)for(const r of rings){const [rp,b]=decode(r,q,true);p.addPath(rp);
    bb[0]=Math.min(bb[0],b[0]);bb[1]=Math.min(bb[1],b[1]);bb[2]=Math.max(bb[2],b[2]);bb[3]=Math.max(bb[3],b[3]);}
  return [p,bb];}
function prepare(raw){const q=raw.q,F=raw.fields;
  const obj=(names,row)=>{const o={};names.forEach((n,i)=>o[n]=row[i]);return o;};
  raw.cover=raw.cover.map(([c,ha,pp])=>{const [p,bb]=polyPath([pp],q);return {c,ha,p,bb};});
  raw.blocks=raw.blocks.map(r=>{const o=obj(F.blocks,r);[o.p,o.bb]=polyPath([o.polys],q);delete o.polys;return o;});
  raw.buildings=raw.buildings.map(r=>{const o=obj(F.buildings,r);[o.p,o.bb]=polyPath(o.polys,q);
    o.cx=(o.bb[0]+o.bb[2])/2;o.cy=(o.bb[1]+o.bb[3])/2;delete o.polys;return o;});
  raw.roads=raw.roads.map(r=>{const o=obj(F.roads,r);[o.p,o.bb]=decode(o.line,q,false);delete o.line;return o;});
  raw.maxTrips=Math.max(...raw.roads.map(r=>r.vcr_trips));
  raw.roadPath={};for(const r of raw.roads){(raw.roadPath[r.network_class]||(raw.roadPath[r.network_class]=new Path2D())).addPath(r.p);}
  // one label per VCR place: buildings sharing a label within 200 m are one place, labelled at its largest building
  const groups=[];for(const b of raw.buildings){if(!b.vcr_category)continue;const t=b.vcr_label||b.vcr_category;
    const g=groups.find(x=>x.t===t&&Math.hypot(x.cx-b.cx,x.cy-b.cy)<66);if(g){g.n++;if(b.footprint_m2>g.fp){g.fp=b.footprint_m2;g.b=b;}}
    else groups.push({t,cx:b.cx,cy:b.cy,fp:b.footprint_m2,b,n:1});}
  raw.labels=groups.sort((a,b)=>b.fp-a.fp);
  return raw;}

// colours
const ROADW={freeway:6,arterial:4.5,'local street':3,track:2};
const ROADC={freeway:'#f0b93a',arterial:'#ffffff','local street':'#e4e4e4',track:'#a8754a'};
const ramp=['#3b2a52','#5b3a8c','#8f3f9e','#c94c8a','#f0715f','#fba64b','#fde24f'];
function rampCol(t){t=Math.max(0,Math.min(1,t))*(ramp.length-1);const i=Math.min(ramp.length-2,Math.floor(t)),f=t-i;
  const a=parseInt(ramp[i].slice(1),16),b=parseInt(ramp[i+1].slice(1),16);
  const m=(s)=>Math.round(((a>>s)&255)*(1-f)+((b>>s)&255)*f);return `rgb(${m(16)},${m(8)},${m(0)})`;}
const tripT=n=>n<=0?0:Math.log10(1+n)/Math.log10(1+L.maxTrips);
const blockCol=b=>b.lbcs_top_code===9000?L.undevCol:L.topCol[b.lbcs_top_code];

function size(){const r=box.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);
  if(!r.width)return false;W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);return true;}
function fit(){view.s=Math.min(W/1200,H/1250);view.cx=1310;view.cy=2830;}
function fitWhole(){view.s=Math.min(W/ATLAS[0],H/ATLAS[1])*0.98;view.cx=ATLAS[0]/2;view.cy=ATLAS[1]/2;}
let raf=0;const req=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});};
const toAtlas=(x,y)=>[view.cx+(x-W/2)/view.s,view.cy+(y-H/2)/view.s];
function visible(bb,pad){const [x0,y0]=toAtlas(-pad,-pad),[x1,y1]=toAtlas(W+pad,H+pad);return bb[2]>=x0&&bb[0]<=x1&&bb[3]>=y0&&bb[1]<=y1;}

const ROADORDER=['track','local street','arterial','freeway'];
function roadsUnder(color){const s=view.s;
  for(const c of ROADORDER){const p=L.roadPath[c];if(!p)continue;const w=Math.max(ROADW[c]||2,0.9/s);
    if(!color&&c==='freeway'){g.strokeStyle='#b8862a';g.lineWidth=w+Math.max(1.2,1.6/s);g.stroke(p);}
    g.strokeStyle=color||ROADC[c];g.lineWidth=w;g.stroke(p);}}
function draw(){if(!W)return;const s=view.s;
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#17121c';g.fillRect(0,0,W,H);
  g.setTransform(dpr*s,0,0,dpr*s,dpr*(W/2-view.cx*s),dpr*(H/2-view.cy*s));
  const lw=1/s;g.lineJoin='round';g.lineCap='round';
  if(showBase&&base){g.globalAlpha=layer==='roads'?0.55:0.35;g.filter=layer==='roads'?'saturate(0.3) brightness(0.55)':'saturate(0.4)';
    g.drawImage(base,0,0,ATLAS[0],ATLAS[1]);g.filter='none';g.globalAlpha=1;}
  if(!L){g.setTransform(dpr,0,0,dpr,0,0);return;}
  const a=showBase?0.8:1;
  if(layer==='cover'){g.globalAlpha=a;if(!showBase){g.fillStyle='#e7e4df';g.fillRect(0,0,ATLAS[0],ATLAS[1]);}
    for(const f of L.cover){if(!visible(f.bb,4))continue;g.fillStyle=L.coverCol[f.c];g.strokeStyle=L.coverCol[f.c];g.lineWidth=0.6;g.fill(f.p,'evenodd');g.stroke(f.p);}
    g.globalAlpha=1;g.fillStyle=L.coverCol[1];g.strokeStyle='#2c2c2c';g.lineWidth=0.5*lw;
    for(const b of L.buildings){if(!visible(b.bb,4))continue;g.fill(b.p,'evenodd');g.stroke(b.p);}
    roadsUnder();}
  else if(layer==='zoning'){g.globalAlpha=showBase?0.75:1;if(!showBase){g.fillStyle=L.undevCol;g.fillRect(0,0,ATLAS[0],ATLAS[1]);}
    for(const b of L.blocks){if(!visible(b.bb,4))continue;g.fillStyle=blockCol(b);g.strokeStyle=blockCol(b);g.lineWidth=0.6;g.fill(b.p,'evenodd');g.stroke(b.p);}
    g.globalAlpha=1;roadsUnder('#ffffff');}
  else if(layer==='buildings'||layer==='vcr'){
    if(!showBase){g.globalAlpha=.5;roadsUnder('#5a4f63');g.globalAlpha=1;}
    for(const b of L.buildings){if(!visible(b.bb,4))continue;
      if(layer==='buildings')g.fillStyle=L.topCol[b.lbcs_top_code]||'#888';
      else g.fillStyle=b.vcr_category?L.vcrCol[b.vcr_category]:'rgba(200,195,205,.55)';
      g.fill(b.p,'evenodd');}
    g.strokeStyle='rgba(15,11,19,.8)';g.lineWidth=0.8*lw;
    for(const b of L.buildings)if(visible(b.bb,4)&&(layer==='buildings'||b.vcr_category))g.stroke(b.p);
    if(layer==='vcr'&&s>0.45){g.setTransform(dpr,0,0,dpr,0,0);g.font='600 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='bottom';
      const placed=[],pad=3,ctrl={x0:W-64,y0:0,x1:W,y1:200},scale={x0:W-150,y0:H-36,x1:W,y1:H};
      const hit=(r,q)=>r.x0<q.x1&&r.x1>q.x0&&r.y0<q.y1&&r.y1>q.y0;
      for(const L_ of L.labels){const b=L_.b;const x0=W/2+(b.cx-view.cx)*s,y=H/2+(b.bb[1]-view.cy)*s-5;
        if(x0<0||x0>W||y<14||y>H)continue;const t=L_.t,w=g.measureText(t).width;
        const x=Math.max(w/2+6,Math.min(W-w/2-6,x0));const r={x0:x-w/2-pad,y0:y-14,x1:x+w/2+pad,y1:y+2};
        if(hit(r,ctrl)||hit(r,scale)||placed.some(q=>hit(r,q)))continue;placed.push(r);
        g.lineWidth=3;g.strokeStyle='#17121c';g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y);}
      g.textBaseline='alphabetic';g.setTransform(dpr*s,0,0,dpr*s,dpr*(W/2-view.cx*s),dpr*(H/2-view.cy*s));}}
  else if(layer==='roads'){const rs=L.roads.filter(r=>visible(r.bb,20)).sort((x,y)=>x.vcr_trips-y.vcr_trips);
    for(const r of rs){g.strokeStyle=r.vcr_trips?rampCol(tripT(r.vcr_trips)):'rgba(140,130,150,.45)';
      g.lineWidth=Math.max((ROADW[r.network_class]||2)*(r.vcr_trips?1.25:0.8),1.2/s);g.stroke(r.p);}}
  const sel=pinned||hover;
  if(sel){g.lineWidth=2.5*lw;g.strokeStyle='#fff1b8';if(sel.kind==='roads'){g.lineWidth=Math.max(8,5/s);g.strokeStyle='rgba(255,241,184,.6)';}g.stroke(sel.f.p);}
  g.setTransform(dpr,0,0,dpr,0,0);
  // scale bar: 1 atlas px = 3.0236 m (inverse of 0.3307 px per m)
  const m=1/0.3307388004537984,want=[100,250,500,1000,2000,5000].find(v=>v/m*s>=70)||5000,px=want/m*s;
  g.fillStyle='rgba(15,11,19,.7)';g.fillRect(W-px-24,H-30,px+16,22);g.fillStyle='#f6f0f7';g.fillRect(W-px-16,H-14,px,2);
  g.font='12px system-ui,sans-serif';g.textAlign='center';g.fillText(want>=1000?want/1000+' km':want+' m',W-16-px/2,H-18);
  g.textAlign='left';g.fillStyle='rgba(246,240,247,.7)';g.font='11px system-ui,sans-serif';g.fillText('Peta © Rockstar Games · ditelusuri dari FollowBoard',8,H-8);}

// picking
function pick(x,y){if(!L)return null;const [ax,ay]=toAtlas(x,y),kind=LAYERS[layer].pick,arr=L[kind];
  hit.setTransform(1,0,0,1,0,0);
  if(layer==='cover'){for(let i=L.buildings.length-1;i>=0;i--){const f=L.buildings[i];if(ax<f.bb[0]||ax>f.bb[2]||ay<f.bb[1]||ay>f.bb[3])continue;if(hit.isPointInPath(f.p,ax,ay,'evenodd'))return {kind:'buildings',f};}}
  if(kind==='roads'){hit.lineWidth=Math.max(6,8/view.s);let best=null;
    for(const r of arr){const p=hit.lineWidth;if(ax<r.bb[0]-p||ax>r.bb[2]+p||ay<r.bb[1]-p||ay>r.bb[3]+p)continue;
      if(hit.isPointInStroke(r.p,ax,ay)&&(!best||r.vcr_trips>best.vcr_trips))best=r;}
    return best&&{kind,f:best};}
  for(let i=arr.length-1;i>=0;i--){const f=arr[i];if(ax<f.bb[0]||ax>f.bb[2]||ay<f.bb[1]||ay>f.bb[3])continue;
    if(layer==='vcr'&&!f.vcr_category)continue;if(hit.isPointInPath(f.p,ax,ay,'evenodd'))return {kind,f};}
  if(layer==='vcr'){for(let i=arr.length-1;i>=0;i--){const f=arr[i];if(ax<f.bb[0]||ax>f.bb[2]||ay<f.bb[1]||ay>f.bb[3])continue;
    if(hit.isPointInPath(f.p,ax,ay,'evenodd'))return {kind,f};}}
  return null;}
const row=(k,v)=>v===null||v===undefined||v===''?'':`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
function describe(sel){if(!sel)return '';const f=sel.f;let t='',rows='';
  if(sel.kind==='cover'){t=L.coverNames[f.c];rows=row('Luas petak ini',f.ha>=1?f.ha+' ha':Math.round(f.ha*1e4)+' m²');}
  else if(sel.kind==='blocks'){t=`Blok ${f.block_id}: ${f.zone_name}`;
    rows=row('Kode LBCS',f.lbcs_top_code)+row('Bagian',f.block_part)+row('Luas',f.area_ha+' ha')+row('Jumlah bangunan',f.n_buildings)+row('Tutupan bangunan',Math.round(f.building_cover_share*100)+'%');}
  else if(sel.kind==='buildings'){t=f.vcr_category&&layer==='vcr'?`${f.vcr_label||f.vcr_category}`:(f.ingame_name||`Bangunan ${f.building_id}`);
    rows=(f.vcr_category?row('Fungsi di VCR',f.vcr_category)+row('Kelompok VCR',f.vcr_group):'')+row('Fungsi lahan',f.lbcs_function)+row('Kategori LBCS',L.top[f.lbcs_top_code])
      +row('Nama di dalam game',f.ingame_name)+row('Sumber fungsi',f.use_source)+row('Tingkat keyakinan',f.use_confidence)+row('Luas tapak',fmt(f.footprint_m2)+' m²')
      +(f.vcr_stop_hours?row('Jam singgah VCR',f.vcr_stop_hours):'')+row('ID bangunan',f.building_id);}
  else if(sel.kind==='roads'){t=`${f.network_class[0].toUpperCase()+f.network_class.slice(1)}${f.nearest_place?' dekat '+f.nearest_place:''}`;
    rows=row('Perjalanan VCR, 12 malam',fmt(f.vcr_trips))+row('Per malam',(f.vcr_trips/12).toFixed(1))+row('Panjang',f.length_m+' m')+row('ID ruas',f.segment_id);}
  return `<b>${esc(t)}</b>${rows?`<table>${rows}</table>`:''}${pinned?'<span class="lu-hint">Klik area kosong di peta untuk melepas sematan</span>':''}`;}
function showInfo(){const sel=pinned||hover;info.innerHTML=sel?describe(sel):'<span class="lu-hint">Arahkan kursor atau ketuk sebuah objek untuk melihat atributnya.</span>';}

function buildLegend(){if(!L){legend.innerHTML='';return;}let items=[];
  const sw=(c,t,line)=>`<span class="lu-k"><i style="background:${c}${line?';height:4px;border-radius:2px':''}"></i>${esc(t)}</span>`;
  if(layer==='cover'){for(const c of [1,2,7,8,9,6,5])items.push(sw(L.coverCol[c],L.coverNames[c]));
    items.push(sw('#ffffff','Jalan',1),sw('#f0b93a','Jalan tol',1),sw('#a8754a','Jalan tanah',1));}
  else if(layer==='zoning'){const seen=[...new Set(L.blocks.map(b=>b.lbcs_top_code))].sort();
    for(const c of seen)items.push(sw(c===9000?L.undevCol:L.topCol[c],c===9000?'Lahan kosong':L.top[c]));}
  else if(layer==='buildings'){const seen=[...new Set(L.buildings.map(b=>b.lbcs_top_code))].sort();for(const c of seen)items.push(sw(L.topCol[c],`${c} ${L.top[c]}`));}
  else if(layer==='vcr'){const n={};for(const b of L.buildings)if(b.vcr_category)n[b.vcr_category]=(n[b.vcr_category]||0)+1;
    for(const [k,v] of Object.entries(n).sort((a,b)=>b[1]-a[1]))items.push(sw(L.vcrCol[k],`${k} (${v})`));items.push(sw('rgba(200,195,205,.55)','Fungsi VCR belum terverifikasi'));}
  else if(layer==='roads'){legend.innerHTML=`<div class="lu-ramp"><span>0</span><i style="background:linear-gradient(90deg,${ramp.join(',')})"></i><span>${fmt(L.maxTrips)} perjalanan</span></div><span class="lu-k"><i style="background:rgba(140,130,150,.6);height:4px"></i>Tidak ada perjalanan VCR</span>`;return;}
  legend.innerHTML=items.join('');}
function setLayer(k){layer=k;pinned=hover=null;for(const b of root.querySelectorAll('[data-lu]'))b.setAttribute('aria-pressed',b.dataset.lu===k);
  note.textContent=LAYERS[k].text;buildLegend();showInfo();req();}

// interaction
let drag=null,pts=new Map(),pinch=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:view.s};drag=null;}
  else drag={x:e.offsetX,y:e.offsetY,cx:view.cx,cy:view.cy,moved:false};});
cv.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pinch&&pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,pinch.s*d/pinch.d/view.s);return;}
  if(drag){const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
    if(drag.moved){view.cx=drag.cx-dx/view.s;view.cy=drag.cy-dy/view.s;req();}return;}
  if(e.pointerType==='mouse'){const h=pick(e.offsetX,e.offsetY);if((h&&h.f)!==(hover&&hover.f)){hover=h;cv.style.cursor=h?'pointer':'grab';showInfo();req();}}});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;
  if(drag&&!drag.moved){const h=pick(e.offsetX,e.offsetY);pinned=h;hover=null;showInfo();req();}drag=null;};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>{if(hover){hover=null;showInfo();req();}});
function zoomAt(x,y,k){const [ax,ay]=toAtlas(x,y);view.s=Math.max(0.12,Math.min(6,view.s*k));view.cx=ax-(x-W/2)/view.s;view.cy=ay-(y-H/2)/view.s;req();}
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.offsetX,e.offsetY,Math.exp(-e.deltaY*0.0015));},{passive:false});
root.querySelector('[data-z="in"]').onclick=()=>zoomAt(W/2,H/2,1.6);
root.querySelector('[data-z="out"]').onclick=()=>zoomAt(W/2,H/2,1/1.6);
root.querySelector('[data-z="fit"]').onclick=()=>{fit();req();};
root.querySelector('[data-z="all"]').onclick=()=>{fitWhole();req();};
for(const b of root.querySelectorAll('[data-lu]'))b.onclick=()=>setLayer(b.dataset.lu);
const bt=root.querySelector('#luBase');bt.onchange=()=>{showBase=bt.checked;req();};

function loadBase(){const srcs=['display-map.webp',document.getElementById('getmap')?.href].filter(Boolean);let i=0;
  const tryNext=()=>{if(i>=srcs.length)return;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{base=im;req();};im.onerror=()=>{i++;tryNext();};im.src=srcs[i];};tryNext();}
function load(){if(loading)return;loading=true;info.innerHTML='<span class="lu-hint">Memuat lapisan tata guna lahan (sekitar 0.5 MB)…</span>';loadBase();
  fetch('landuse/layers.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(raw=>{L=prepare(window.TXD?TXD.layers(raw):raw);setLayer(layer);})
  .catch(err=>{info.innerHTML='<span class="lu-hint">Lapisan gagal dimuat ('+esc(err.message)+'). Buka halaman ini dari situs web atau server lokal.</span>';});}
let fitted=false;
new ResizeObserver(()=>{if(size()){if(!fitted){fit();fitted=true;}if(!loading)load();req();}}).observe(box);
note.textContent=LAYERS[layer].text;
})();
