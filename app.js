(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const N=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
const fmtN=n=>Math.round(N(n)).toLocaleString("vi-VN");
const fmtK=n=>(Math.round(N(n)*100)/100).toLocaleString("vi-VN");
const vnd=k=>Math.round(N(k)*1000).toLocaleString("vi-VN")+"đ";
const vndShort=k=>{const v=N(k)*1000;const a=Math.abs(v);if(a>=1e9)return (v/1e9).toLocaleString("vi-VN",{maximumFractionDigits:1})+" tỷ";if(a>=1e6)return (v/1e6).toLocaleString("vi-VN",{maximumFractionDigits:1})+" tr";if(a>=1e3)return Math.round(v/1e3).toLocaleString("vi-VN")+"k";return fmtN(v)};
const pct=x=>(x>0?"+":"")+Math.round(x*100)+"%";
const norm=s=>String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"d").toLowerCase();
const pad=n=>String(n).padStart(2,"0");
const ds=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>ds(new Date());
const parseDs=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parseDs(s);d.setDate(d.getDate()+n);return ds(d)};
const WD=["CN","T2","T3","T4","T5","T6","T7"];
const viDate=s=>{const d=parseDs(s);return WD[d.getDay()]+", "+pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear()};
const dmy=x=>x.slice(8)+"/"+x.slice(5,7)+"/"+x.slice(0,4);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const key=(sp,qc)=>sp+"|"+qc;

/* ---------- state ---------- */
let BASE=[];                                   // [{sp,qc,gn0,gb0}] from the v5 workbook
let BASEKEY=new Map();
let cat={extra:[],prices:{},updatedAt:0};      // prices: key -> [{from,gn,gb}]
let days={};                                   // "yyyy-mm-dd" -> {sales:[],note:""}
let meta={lastExport:0};
let _items=null,_groups=null;
function setBase(list){BASE=list;BASEKEY=new Map(BASE.map(it=>[key(it.sp,it.qc),it]));invalidate()}
function invalidate(){_items=null;_groups=null}
function priceAt(it,date){
  const h=cat.prices[key(it.sp,it.qc)]||[];let p=null;
  for(const e of h){if(e.from<=date)p=e}
  return {gn:p&&p.gn!=null?p.gn:it.gn0,gb:p&&p.gb!=null?p.gb:it.gb0};
}
function items(){
  if(_items)return _items;
  const list=BASE.map(it=>({...it}));
  for(const e of cat.extra){if(!BASEKEY.has(key(e.sp,e.qc)))list.push({sp:e.sp,qc:e.qc,gn0:e.gn,gb0:e.gb,extra:true})}
  const t=today();
  _items=list.map(it=>{const p=priceAt(it,t);return {...it,gn:p.gn,gb:p.gb,changed:(cat.prices[key(it.sp,it.qc)]||[]).some(e=>e.from<=t)}});
  return _items;
}
function groups(){
  if(_groups)return _groups;
  const m=new Map();for(const it of items()){if(!m.has(it.sp))m.set(it.sp,[]);m.get(it.sp).push(it)}
  _groups=m;return m;
}
const findItem=(sp,qc)=>items().find(it=>it.sp===sp&&it.qc===qc);
function calc(s){const price=s.gbtt!=null?s.gbtt:s.gb;const dt=N(s.sl)*N(price);const von=N(s.sl)*N(s.gn);const gt=N(s.gt);return {price,dt,von,gt,lai:dt-gt-von}}
function sumSales(list){const r={n:0,sl:0,dt:0,von:0,gt:0,lai:0};for(const s of list){const c=calc(s);r.n++;r.sl+=N(s.sl);r.dt+=c.dt;r.von+=c.von;r.gt+=c.gt;r.lai+=c.lai}return r}
function salesBetween(from,to){const out=[];for(const d of Object.keys(days).sort()){if(d>=from&&d<=to)for(const s of days[d].sales||[])out.push({...s,date:d})}return out}

/* ---------- storage: IndexedDB in this phone (localStorage if unavailable) ---------- */
const store={idb:null,ok:true};
function openDB(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open("sobanhang",1)}catch(e){rej(e);return}
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("days"))d.createObjectStore("days");if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta")};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function idbAll(name){return new Promise((res,rej)=>{const out={};const rq=store.idb.transaction(name,"readonly").objectStore(name).openCursor();
  rq.onsuccess=()=>{const c=rq.result;if(c){out[c.key]=c.value;c.continue()}else res(out)};rq.onerror=()=>rej(rq.error)})}
function idbTx(name,fn){return new Promise((res,rej)=>{const tx=store.idb.transaction(name,"readwrite");fn(tx.objectStore(name));tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})}
const ls={get:k=>{try{return JSON.parse(localStorage.getItem("sbh2."+k)||"null")}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem("sbh2."+k,JSON.stringify(v));return true}catch(e){return false}}};
async function loadAll(){
  try{store.idb=await openDB();const d=await idbAll("days");const m=await idbAll("meta");
    days=d||{};if(m.base)setBase(m.base);if(m.cat)cat=m.cat;if(m.meta)meta={...meta,...m.meta};
  }catch(e){store.idb=null;days=ls.get("days")||{};const b=ls.get("base");if(b)setBase(b);cat=ls.get("cat")||cat;meta={...meta,...(ls.get("meta")||{})}}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
}
async function persistDay(date){
  const d=days[date];const empty=!d||(!(d.sales||[]).length&&!d.note);if(empty)delete days[date];
  try{
    if(store.idb)await idbTx("days",os=>{empty?os.delete(date):os.put(d,date)});
    else if(!ls.set("days",days))throw new Error("full");
    store.ok=true;
  }catch(e){store.ok=false;toast("Không lưu được vào máy – hãy xuất Excel ngay")}
  setStatus();
}
async function persistMeta(k,v){
  try{if(store.idb)await idbTx("meta",os=>os.put(v,k));else if(!ls.set(k,v))throw new Error("full");store.ok=true}
  catch(e){store.ok=false;toast("Không lưu được vào máy")}
  setStatus();
}
const saveCat=()=>{cat.updatedAt=Date.now();invalidate();return persistMeta("cat",cat)};
async function replaceAll(newDays){
  days=newDays;
  if(store.idb){await idbTx("days",os=>{os.clear();for(const [k,v] of Object.entries(days))os.put(v,k)})}else ls.set("days",days);
}

/* ---------- status chip: reminds to back up ---------- */
function setStatus(){
  const el=$("#status");const ns=Object.values(days).reduce((a,d)=>a+(d.sales||[]).length,0);
  let cls="chip",txt;
  if(!store.ok){cls+=" bad";txt="Lỗi lưu – xuất Excel ngay"}
  else if(!ns){cls+=" ok";txt="✓ Lưu trong máy"}
  else{const dd=meta.lastExport?Math.floor((Date.now()-meta.lastExport)/864e5):null;
    if(dd==null){cls+=" warn";txt="Chưa sao lưu lần nào"}
    else if(dd>=7){cls+=" warn";txt=`Sao lưu ${dd} ngày trước`}
    else{cls+=" ok";txt=dd===0?"✓ Đã sao lưu hôm nay":`✓ Sao lưu ${dd} ngày trước`}}
  el.className=cls;el.textContent=txt;
  const bi=$("#backup-info");
  if(bi)bi.innerHTML=meta.lastExport?`Lần xuất đầy đủ gần nhất: <b>${dmy(ds(new Date(meta.lastExport)))}</b>. Nên xuất ít nhất mỗi tuần.`:`<b style="color:var(--brass)">Chưa xuất lần nào.</b> Dữ liệu chỉ nằm trong iPhone này; hãy xuất để có bản trên Google Drive.`;
  const si=$("#store-info");
  if(si){const nd=Object.keys(days).filter(d=>(days[d].sales||[]).length).length;si.textContent=`${ns} món đã bán trong ${nd} ngày · danh mục ${BASE.length} quy cách${cat.extra.length?` + ${cat.extra.length} mới thêm`:""}. Dữ liệu lưu trong iPhone này; xóa app hoặc xóa dữ liệu Safari sẽ mất dữ liệu chưa sao lưu.`}
}

/* ---------- ui state ---------- */
let curDate=today();
let openSp=null;
let year=+today().slice(0,4),metric="sl",selMonth=0;
let edit=null;
function toast(msg){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true},2400)}
function haptic(){try{navigator.vibrate&&navigator.vibrate(10)}catch(e){}}

/* ---------- BÁN HÀNG ---------- */
function renderBan(){
  const has=BASE.length||cat.extra.length;
  $("#onboard").hidden=!!has;$("#ban-main").hidden=!has;
  if(!has)return;
  $("#ban-date").textContent=viDate(curDate);
  $("#ban-date-sub").textContent=curDate===today()?"hôm nay":"ngày bán (không phải hôm nay)";
  $("#ban-date-in").value=curDate;
  const r=sumSales((days[curDate]||{}).sales||[]);const td=curDate===today()?"hôm nay":"ngày này";
  $("#ban-sum").innerHTML=r.n?`<span><span class="small">Đã bán ${td}</span><br><b class="num">${vnd(r.dt)}</b></span><span class="small num" style="text-align:right">${fmtN(r.sl)} cái · ${r.n} lượt<br>lãi ${vnd(r.lai)} ›</span>`
    :`<span><span class="small">Chưa bán món nào ${td}</span><br><b>Chọn sản phẩm bên dưới</b></span><span class="small">Tổng kết ›</span>`;
  renderFav();renderPlist();
}
function renderFav(){
  const from=addDays(today(),-90),cnt=new Map();
  for(const s of salesBetween(from,today()))cnt.set(s.sp,(cnt.get(s.sp)||0)+N(s.sl));
  let top=[...cnt.entries()].filter(([sp])=>groups().has(sp)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]);
  if(!top.length)top=[...groups().keys()].slice(0,6);
  $("#fav").innerHTML=top.map(sp=>`<button data-act="open-sp" data-sp="${esc(sp)}">${esc(sp)}</button>`).join("");
  $("#fav-wrap").hidden=!!$("#q").value.trim();
}
function specRow(it){
  return `<button class="spec" data-act="pick" data-sp="${esc(it.sp)}" data-qc="${esc(it.qc)}"><span class="q">${esc(it.qc)}${it.changed?'<span class="tag">giá mới</span>':""}${it.extra?'<span class="tag">mới</span>':""}</span><span class="p num">nhập ${fmtK(it.gn)}<br><b>${fmtK(it.gb)}</b></span><span class="plus" aria-hidden="true">+</span></button>`;
}
function renderPlist(){
  const q=norm($("#q").value.trim());let html="";
  for(const [sp,list] of groups()){
    let specs=list,open=openSp===sp;
    if(q){const spHit=norm(sp).includes(q);specs=spHit?list:list.filter(it=>norm(it.qc).includes(q)||norm(sp+" "+it.qc).includes(q));if(!specs.length)continue;open=open||!spHit||specs.length<=4}
    html+=`<div class="prod${open?" open":""}"><button data-act="toggle-sp" data-sp="${esc(sp)}" aria-expanded="${open}"><span class="n">${esc(sp)}</span><span class="c">${list.length} quy cách ${open?"▴":"▾"}</span></button>${open?`<div>${specs.map(specRow).join("")}</div>`:""}</div>`;
  }
  $("#plist").innerHTML=html||`<div class="empty">Không tìm thấy “${esc($("#q").value)}”. Thêm sản phẩm mới ở tab Xuất &amp; giá.</div>`;
}

/* ---------- sheet: add / edit a sale ---------- */
function openSheet(opts){
  edit=opts;const sp=opts.sp;const list=groups().get(sp)||[];
  $("#sh-title").textContent=sp;
  const qcs=list.map(it=>it.qc);if(opts.qc&&!qcs.includes(opts.qc))qcs.unshift(opts.qc);
  $("#f-qc").innerHTML=qcs.map(q=>`<option>${esc(q)}</option>`).join("");$("#f-qc").value=opts.qc;
  $("#f-date").value=opts.date;
  if(opts.mode==="edit"){
    const s=(days[opts.date].sales||[]).find(x=>x.id===opts.id);
    $("#f-sl").value=s.sl;$("#f-gb").value=s.gbtt!=null?s.gbtt:s.gb;$("#f-gt").value=s.gt||"";$("#f-note").value=s.note||"";
    $("#f-save").textContent="Lưu thay đổi";$("#f-del").hidden=false;
  }else{
    const it=findItem(sp,opts.qc);const p=it?priceAt(it,opts.date):{gb:0};
    $("#f-sl").value=1;$("#f-gb").value=p.gb;$("#f-gt").value="";$("#f-note").value="";
    $("#f-save").textContent="Thêm vào ngày";$("#f-del").hidden=true;
  }
  $("#f-del").classList.remove("armed");$("#f-del").textContent="Xóa";$("#f-err").textContent="";
  $("#sheet").hidden=false;document.body.style.overflow="hidden";updatePreview();
}
function closeSheet(){$("#sheet").hidden=true;document.body.style.overflow="";edit=null}
function sheetBase(){
  const qc=$("#f-qc").value,date=$("#f-date").value||curDate;
  if(edit.mode==="edit"){const s=(days[edit.date].sales||[]).find(x=>x.id===edit.id);if(s&&s.qc===qc&&edit.date===date)return {gn:s.gn,gb:s.gb}}
  const it=findItem(edit.sp,qc);return it?priceAt(it,date):{gn:0,gb:0};
}
function updatePreview(){
  if(!edit)return;const b=sheetBase();
  const sl=N($("#f-sl").value),gb=$("#f-gb").value===""?b.gb:N($("#f-gb").value),gt=N($("#f-gt").value);
  const dt=sl*gb,von=sl*b.gn,lai=dt-gt-von;
  $("#sh-sub").textContent=`Giá nhập ${fmtK(b.gn)} · giá bảng ${fmtK(b.gb)} (nghìn đ)`;
  $("#f-gb-hint").textContent=gb!==b.gb?`Bán khác giá bảng (${fmtK(b.gb)}) – sẽ ghi vào cột “Giá bán thực tế”.`:"";
  $("#f-prev").innerHTML=`<div><div class="l">Doanh thu</div><div class="v">${vnd(dt)}</div></div><div><div class="l">Giá vốn</div><div class="v">${vnd(von)}</div></div><div><div class="l">Lãi gộp</div><div class="v" style="color:${lai<0?"var(--bad)":"var(--good)"}">${vnd(lai)}</div></div>`;
}
function saveSheet(){
  const sl=N($("#f-sl").value),qc=$("#f-qc").value,date=$("#f-date").value,gbIn=$("#f-gb").value,gt=N($("#f-gt").value);
  if(!(sl>0)){$("#f-err").textContent="Số lượng phải lớn hơn 0.";return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){$("#f-err").textContent="Chọn ngày bán.";return}
  if(gbIn!==""&&N(gbIn)<0){$("#f-err").textContent="Giá bán không được âm.";return}
  if(gt<0){$("#f-err").textContent="Giảm trừ không được âm.";return}
  const b=sheetBase();const gb=gbIn===""?b.gb:N(gbIn);
  const sale={id:edit.mode==="edit"?edit.id:uid(),sp:edit.sp,qc,sl,gn:b.gn,gb:b.gb,gbtt:gb!==b.gb?gb:null,gt,note:$("#f-note").value.trim(),t:Date.now()};
  const touched=new Set([date]);
  if(edit.mode==="edit"){const old=days[edit.date];old.sales=old.sales.filter(x=>x.id!==edit.id);touched.add(edit.date)}
  if(!days[date])days[date]={sales:[],note:""};
  days[date].sales=[...days[date].sales,sale];
  for(const d of touched)persistDay(d);
  const msg=(edit.mode==="edit"?"Đã lưu: ":"Đã thêm: ")+edit.sp+" ×"+fmtN(sl);
  closeSheet();haptic();toast(msg);renderAll();
}
function deleteSale(){
  const btn=$("#f-del");
  if(!btn.classList.contains("armed")){btn.classList.add("armed");btn.textContent="Chạm lần nữa để xóa";return}
  const d=days[edit.date];d.sales=d.sales.filter(x=>x.id!==edit.id);persistDay(edit.date);
  closeSheet();toast("Đã xóa 1 món");renderAll();
}

/* ---------- TỔNG KẾT NGÀY ---------- */
let noteTimer=null,noteDirty=false,noteDate=null;
function renderNgay(){
  $("#ngay-date").textContent=viDate(curDate);$("#ngay-date-in").value=curDate;
  const list=(days[curDate]||{}).sales||[];const r=sumSales(list);
  const margin=r.dt?r.lai/r.dt:null;
  $("#kpis").innerHTML=`
    <div class="kpi hero"><div class="l">Doanh thu</div><div class="v num">${vnd(r.dt)}</div></div>
    <div class="kpi ${r.lai<0?"loss":"gain"}"><div class="l">Lãi gộp</div><div class="v num">${vnd(r.lai)}</div></div>
    <div class="kpi"><div class="l">Tổng giá vốn</div><div class="v num">${vnd(r.von)}</div></div>
    <div class="kpi"><div class="l">Số lượng bán</div><div class="v num">${fmtN(r.sl)} cái</div><div class="small muted">${r.n} lượt bán</div></div>
    <div class="kpi"><div class="l">Giảm trừ · Biên lãi</div><div class="v num">${vnd(r.gt)}</div><div class="small muted">biên lãi ${margin==null?"–":(margin*100).toLocaleString("vi-VN",{maximumFractionDigits:1})+"%"}</div></div>`;
  const m=sumSales(salesBetween(curDate.slice(0,8)+"01",curDate));
  $("#mtd").innerHTML=`<div><div class="l">SL tháng này</div><div class="v num">${fmtN(m.sl)} cái</div></div><div><div class="l">Doanh thu tháng</div><div class="v num">${vndShort(m.dt)}</div></div><div><div class="l">Lãi gộp tháng</div><div class="v num">${vndShort(m.lai)}</div></div>`;
  const ta=$("#day-note");if(noteDate!==curDate||!noteDirty){ta.value=(days[curDate]||{}).note||"";noteDate=curDate;noteDirty=false;$("#note-st").textContent=""}
  $("#sales-h").textContent=list.length?`Đã bán (${list.length})`:"Đã bán";
  $("#sales").innerHTML=list.length?`<div class="sales">${list.slice().reverse().map(s=>{const c=calc(s);return `<button class="sale" data-act="edit-sale" data-id="${esc(s.id)}"><span class="main"><span class="t">${esc(s.sp)}</span><span class="s">${esc(s.qc)} · ${fmtN(s.sl)} cái × ${fmtK(c.price)}${s.gbtt!=null?' <span class="tag">giá khác</span>':""}</span><span class="s">vốn ${vnd(c.von)}${c.gt?" · giảm "+vnd(c.gt):""}${s.note?" · "+esc(s.note):""}</span></span><span class="amt num"><b>${vnd(c.dt)}</b><span class="small" style="color:${c.lai<0?"var(--bad)":"var(--good)"}">lãi ${vnd(c.lai)}</span></span></button>`}).join("")}</div>`
    :`<div class="empty">Chưa có món nào ngày này.<br><a href="#ban" style="color:var(--accent);font-weight:600">Chạm Bán hàng để thêm</a></div>`;
}
function saveNote(){
  clearTimeout(noteTimer);noteTimer=null;
  if(!noteDirty||!noteDate)return;
  noteDirty=false;
  const v=$("#day-note").value,dt=noteDate;const d=days[dt];
  if((d?d.note||"":"")===v)return;
  if(!days[dt])days[dt]={sales:[],note:""};
  days[dt].note=v;persistDay(dt);$("#note-st").textContent="Đã lưu";
}

/* ---------- THỐNG KÊ ---------- */
const val=r=>metric==="sl"?r.sl:metric==="dt"?r.dt:r.lai;
const fmtMetric=v=>metric==="sl"?fmtN(v):vndShort(v);
const mName=()=>metric==="sl"?"Số lượng":metric==="dt"?"Doanh thu":"Lãi gộp";
function monthAgg(y){const out=[];for(let m=1;m<=12;m++)out.push(sumSales(salesBetween(y+"-"+pad(m)+"-01",y+"-"+pad(m)+"-31")));return out}
function cutoffMonth(y){const t=today();return y===+t.slice(0,4)?+t.slice(5,7):12}
function barChart(cur,prev,sel,clickable){
  const W=340,H=170,L=34,B=20,T=14,R=4,cw=(W-L-R)/12;
  const max=Math.max(1,...cur,...prev);
  const nice=(()=>{const p=Math.pow(10,Math.floor(Math.log10(max)));for(const k of [1,2,2.5,5,10])if(k*p>=max)return k*p;return 10*p})();
  const y=v=>T+(H-T-B)*(1-v/nice);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ theo tháng">`;
  for(let i=0;i<=2;i++){const v=nice*i/2;s+=`<line class="grid" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-4}" y="${y(v)+3}" text-anchor="end">${esc(fmtMetric(v))}</text>`}
  for(let m=0;m<12;m++){
    const x=L+m*cw,bw=cw*0.36;
    if(prev[m]>0)s+=`<rect class="ghost" x="${x+cw*0.1}" y="${y(prev[m])}" width="${bw}" height="${Math.max(0,y(0)-y(prev[m]))}" rx="1.5"/>`;
    if(cur[m]>0){s+=`<rect class="bar${sel===m+1?" sel":""}" x="${x+cw*0.1+bw}" y="${y(cur[m])}" width="${bw}" height="${Math.max(0,y(0)-y(cur[m]))}" rx="1.5"/>`;
      if(metric==="sl")s+=`<text class="val" x="${x+cw*0.1+bw*1.5}" y="${y(cur[m])-3}" text-anchor="middle">${esc(fmtN(cur[m]))}</text>`}
    s+=`<text x="${x+cw/2}" y="${H-6}" text-anchor="middle"${sel===m+1?' style="fill:var(--brass);font-weight:700"':""}>T${m+1}</text>`;
    if(clickable)s+=`<rect class="hit" data-act="sel-month" data-m="${m+1}" x="${x}" y="0" width="${cw}" height="${H}"/>`;
  }
  return s+"</svg>";
}
function renderThongKe(){
  $("#yr").textContent=year;$("#lg-y").textContent=year;$("#lg-p").textContent=year-1;
  for(const b of $("#metric").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.m===metric));
  const cur=monthAgg(year),prev=monthAgg(year-1),cut=cutoffMonth(year);
  const tot=sumSales(salesBetween(year+"-01-01",year+"-12-31"));
  const prevYtd=prev.slice(0,cut).reduce((a,r)=>a+val(r),0);
  const ch=prevYtd>0?val(tot)/prevYtd-1:null;
  $("#yr-kpis").innerHTML=`<div class="kpi hero"><div class="l">${mName()} năm ${year}</div><div class="v num">${metric==="sl"?fmtN(val(tot))+" cái":vnd(val(tot))}</div><div class="small">${ch==null?"Năm trước chưa có số liệu để so":"So với cùng kỳ năm trước (đến T"+cut+"): "+pct(ch)}</div></div>
    <div class="kpi"><div class="l">Doanh thu</div><div class="v num">${vndShort(tot.dt)}</div></div><div class="kpi"><div class="l">Lãi gộp · biên</div><div class="v num">${vndShort(tot.lai)}</div><div class="small muted">${tot.dt?Math.round(tot.lai/tot.dt*1000)/10+"%":"–"}</div></div>`;
  $("#chart-t").textContent=mName()+" theo tháng";
  $("#chart").innerHTML=barChart(cur.map(val),prev.map(val),selMonth,true);
  let rows=`<thead><tr><th>Tháng</th><th>SL</th><th>Doanh thu</th><th>Lãi gộp</th><th>± cùng kỳ</th></tr></thead><tbody>`;
  for(let m=1;m<=12;m++){const c=cur[m-1],p=prev[m-1];let cmp="";
    if(m<=cut){if(p.sl>0)cmp=`<span class="${c.sl>=p.sl?"up":"down"}">${pct(c.sl/p.sl-1)}</span>`;else if(c.sl>0)cmp=`<span class="up">mới</span>`}
    rows+=`<tr${selMonth===m?' class="sel"':""}><td>T${m}</td><td>${c.sl?fmtN(c.sl):"-"}</td><td>${c.dt?vndShort(c.dt):"-"}</td><td>${c.lai?vndShort(c.lai):"-"}</td><td>${cmp}</td></tr>`}
  rows+=`<tr class="tot"><td>Cả năm</td><td>${fmtN(tot.sl)}</td><td>${vndShort(tot.dt)}</td><td>${vndShort(tot.lai)}</td><td>${ch==null?"":`<span class="${ch>=0?"up":"down"}">${pct(ch)}</span>`}</td></tr></tbody>`;
  $("#mtable").innerHTML=rows;
  const f=selMonth?year+"-"+pad(selMonth)+"-01":year+"-01-01",t=selMonth?year+"-"+pad(selMonth)+"-31":year+"-12-31";
  const by=new Map();for(const s of salesBetween(f,t)){const c=calc(s);const r=by.get(s.sp)||{sl:0,dt:0,lai:0};r.sl+=N(s.sl);r.dt+=c.dt;r.lai+=c.lai;by.set(s.sp,r)}
  const top=[...by.entries()].sort((a,b)=>val(b[1])-val(a[1])).slice(0,10);const mx=top.length?Math.max(1,val(top[0][1])):1;
  $("#top-h").textContent="Top 10 · "+(selMonth?"tháng "+selMonth+"/"+year:"cả năm "+year);
  $("#top").innerHTML=top.length?top.map(([sp,r],i)=>`<div class="it"><span class="i">${i+1}</span><div class="nm"><div>${esc(sp)}</div><div class="bar"><span style="width:${Math.max(2,val(r)/mx*100)}%"></span></div></div><span class="q num">${metric==="sl"?fmtN(r.sl):vndShort(val(r))}</span></div>`).join(""):`<div class="muted small">Chưa có số liệu trong kỳ này.</div>`;
  renderProdStat();renderSlow();
}
function renderProdStat(){
  const spSel=$("#ps-sp"),qcSel=$("#ps-qc");const names=[...groups().keys()];
  if(spSel.options.length!==names.length){const keep=spSel.value;spSel.innerHTML=names.map(n=>`<option>${esc(n)}</option>`).join("");if(names.includes(keep))spSel.value=keep}
  const sp=spSel.value;const specs=(groups().get(sp)||[]).map(it=>it.qc);
  const keepQ=qcSel.value;qcSel.innerHTML=`<option value="">Tất cả quy cách</option>`+specs.map(q=>`<option>${esc(q)}</option>`).join("");if(specs.includes(keepQ))qcSel.value=keepQ;
  const qc=qcSel.value;
  const agg=y=>{const out=Array.from({length:12},()=>({sl:0,dt:0,lai:0}));for(const s of salesBetween(y+"-01-01",y+"-12-31")){if(s.sp!==sp||(qc&&s.qc!==qc))continue;const c=calc(s);const r=out[+s.date.slice(5,7)-1];r.sl+=N(s.sl);r.dt+=c.dt;r.lai+=c.lai}return out};
  const cur=agg(year),prev=agg(year-1);
  $("#ps-chart").innerHTML=barChart(cur.map(val),prev.map(val),0,false);
  const t=cur.reduce((a,r)=>({sl:a.sl+r.sl,dt:a.dt+r.dt,lai:a.lai+r.lai}),{sl:0,dt:0,lai:0});
  const tp=prev.reduce((a,r)=>a+r.sl,0);
  $("#ps-sum").textContent=sp?`Năm ${year}: ${fmtN(t.sl)} cái · doanh thu ${vnd(t.dt)} · lãi ${vnd(t.lai)}. Năm ${year-1}: ${fmtN(tp)} cái.`:"";
}
function renderSlow(){
  const last=new Map();for(const d of Object.keys(days))for(const s of days[d].sales||[]){if(!last.has(s.sp)||last.get(s.sp)<d)last.set(s.sp,d)}
  const t=today();const slow=[];
  for(const [sp,d] of last){const n=Math.round((parseDs(t)-parseDs(d))/864e5);if(n>60)slow.push([sp,d,n])}
  slow.sort((a,b)=>b[2]-a[2]);
  $("#slow").innerHTML=slow.length?slow.slice(0,15).map(([sp,d,n])=>`<div class="li"><span>${esc(sp)}</span><span class="small muted num">${n} ngày · lần cuối ${dmy(d)}</span></div>`).join("")
    :`<div class="small muted">Không có sản phẩm chậm bán.${last.size?"":" (Chưa có số liệu bán.)"}</div>`;
}

/* ---------- XUẤT ---------- */
function exportRange(){let f=$("#ex-from").value,t=$("#ex-to").value;if(!f)f="2000-01-01";if(!t)t="2999-12-31";if(f>t)[f,t]=[t,f];return [f,t]}
function exportRows(f,t){
  if(!f)[f,t]=exportRange();
  return salesBetween(f,t).map(s=>{const base=BASEKEY.get(key(s.sp,s.qc));const c=calc(s);
    const priceCol=s.gbtt!=null?s.gbtt:(!base||N(base.gb0)!==N(s.gb)?s.gb:null);
    return {s,c,priceCol}});
}
function priceChangeRows(){const out=[];for(const k of Object.keys(cat.prices)){const i=k.indexOf("|");for(const e of cat.prices[k])out.push([e.from,k.slice(0,i),k.slice(i+1),e.gn??"",e.gb??""])}return out.sort((a,b)=>a[0]<b[0]?-1:1)}
function renderExport(){
  const rows=exportRows();const r=sumSales(rows.map(x=>x.s));
  $("#ex-count").textContent=rows.length?`${rows.length} dòng · ${fmtN(r.sl)} cái · doanh thu ${vnd(r.dt)}`:"Không có dòng bán nào trong khoảng ngày này.";
}
function buildWorkbook(rows){
  const d=x=>parseDs(x);
  const main=[["Ngày bán","Sản phẩm","Quy cách","SL (cái)","Giá bán thực tế/cái","Giảm trừ DT","Ghi chú / Khách hàng"]];
  for(const {s,priceCol} of rows)main.push([d(s.date),s.sp,s.qc,N(s.sl),priceCol==null?null:N(priceCol),N(s.gt)||null,s.note||null]);
  const det=[["Ngày bán","Sản phẩm","Quy cách","SL","Giá nhập/cái","Giá bán/cái","Giảm trừ","Tổng giá vốn","Doanh thu","Lãi gộp","Ghi chú"]];
  for(const {s,c} of rows)det.push([d(s.date),s.sp,s.qc,N(s.sl),N(s.gn),N(c.price),c.gt,c.von,c.dt,c.lai,s.note||""]);
  const pc=[["Ngày áp dụng","Sản phẩm","Quy cách","Giá nhập mới","Giá bán mới"]];
  for(const r of priceChangeRows())pc.push([d(r[0]),r[1],r[2],r[3]===""?null:N(r[3]),r[4]===""?null:N(r[4])]);
  const sumRows=[["Tháng","Số lượt bán","SL (cái)","Tổng giá vốn","Doanh thu","Giảm trừ","Lãi gộp","Biên lãi"]];
  const byM=new Map();for(const {s} of rows){const k=s.date.slice(0,7);if(!byM.has(k))byM.set(k,[]);byM.get(k).push(s)}
  for(const k of [...byM.keys()].sort()){const r=sumSales(byM.get(k));sumRows.push([k.slice(5)+"/"+k.slice(0,4),r.n,r.sl,r.von,r.dt,r.gt,r.lai,r.dt?Math.round(r.lai/r.dt*1000)/1000:null])}
  const wb=XLSX.utils.book_new();
  const mk=(aoa,w)=>{const ws=XLSX.utils.aoa_to_sheet(aoa,{cellDates:true,dateNF:"dd/mm/yyyy"});ws["!cols"]=w.map(x=>({wch:x}));return ws};
  XLSX.utils.book_append_sheet(wb,mk(main,[12,30,30,8,18,12,28]),"Dán vào v5");
  XLSX.utils.book_append_sheet(wb,mk(det,[12,30,30,6,12,12,10,14,14,12,24]),"Chi tiết");
  XLSX.utils.book_append_sheet(wb,mk(pc,[14,30,30,14,14]),"Đổi giá");
  const sws=mk(sumRows,[10,12,10,14,14,12,14,10]);
  for(let i=2;i<=sumRows.length;i++){const c=sws["H"+i];if(c)c.z="0.0%";for(const col of "DEFG"){const x=sws[col+i];if(x)x.z="#,##0"}}
  XLSX.utils.book_append_sheet(wb,sws,"Tổng hợp tháng");
  return XLSX.write(wb,{bookType:"xlsx",type:"array"});
}
const XMIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
function shareFile(blob,name,onDone){
  const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:name}).then(()=>{onDone&&onDone();toast("Đã chia sẻ "+name)}).catch(e=>{if(e&&e.name!=="AbortError")downloadFile(blob,name,onDone);else toast("Đã hủy")});
  }else downloadFile(blob,name,onDone);
}
function downloadFile(blob,name,onDone){
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);onDone&&onDone();toast("Đã tạo file "+name);
}
function doXlsx(full){
  const rows=full?exportRows("2000-01-01","2999-12-31"):exportRows();
  if(!rows.length){toast("Chưa có dòng bán nào để xuất");return}
  if(!window.XLSX){toast("Cần mạng lần đầu để tải bộ tạo Excel – thử lại khi có mạng");return}
  const buf=buildWorkbook(rows);
  const [f,t]=exportRange();const all=!$("#ex-from").value&&!$("#ex-to").value;
  const name=full?"SoBanHang_DuLieu.xlsx":all?"BanHang_tat_ca.xlsx":`BanHang_${f===t?f:f+"_den_"+t}.xlsx`;
  shareFile(new Blob([buf],{type:XMIME}),name,full?()=>{meta.lastExport=Date.now();persistMeta("meta",meta)}:null);
}
async function doCopy(){
  const rows=exportRows();if(!rows.length){toast("Không có dữ liệu trong khoảng ngày này");return}
  const clean=v=>String(v??"").replace(/[\t\r\n]+/g," ");
  const text=rows.map(({s,priceCol})=>[dmy(s.date),clean(s.sp),clean(s.qc),N(s.sl),priceCol==null?"":N(priceCol),N(s.gt)||"",clean(s.note)].join("\t")).join("\n");
  const box=$("#ex-box");box.value=text;
  try{await navigator.clipboard.writeText(text);box.hidden=true;toast(`Đã sao chép ${rows.length} dòng`)}
  catch(e){box.hidden=false;box.focus();box.select();toast("Chạm giữ vào ô bên dưới → Sao chép")}
}

/* ---------- DANH MỤC & GIÁ ---------- */
let catOpen=null;
function renderCatalog(){
  const q=norm($("#cq").value.trim());
  const list=q?items().filter(it=>norm(it.sp+" "+it.qc).includes(q)).slice(0,30):items().filter(it=>it.changed||it.extra).slice(0,30);
  $("#clist").innerHTML=list.length?list.map(it=>{const k=key(it.sp,it.qc);const open=catOpen===k;
    const h=cat.prices[k]||[];const last=h[h.length-1];
    return `<div class="li" style="flex-direction:column;align-items:stretch"><button class="row between" style="background:none;border:0;padding:0;text-align:left;width:100%;min-height:44px" data-act="cat-open" data-k="${esc(k)}"><span><b>${esc(it.sp)}</b><br><span class="small muted">${esc(it.qc)}${it.extra?' <span class="tag">mới thêm</span>':""}${last?` <span class="tag">đổi từ ${esc(dmy(last.from))}</span>`:""}</span></span><span class="small num" style="text-align:right">nhập ${fmtK(it.gn)}<br><b>bán ${fmtK(it.gb)}</b></span></button>${open?`
      <div class="grid2" style="margin-top:8px"><div><label class="lab" for="cp-gn">Giá nhập mới</label><input class="field num" id="cp-gn" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.gn)}"></div><div><label class="lab" for="cp-gb">Giá bán mới</label><input class="field num" id="cp-gb" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.gb)}"></div></div>
      <div style="margin-top:8px"><label class="lab" for="cp-from">Áp dụng từ ngày</label><input class="field" id="cp-from" type="date" value="${today()}"></div>
      <div class="small muted" style="margin-top:6px">Các món đã bán trước ngày áp dụng giữ nguyên giá cũ.</div>
      <div class="row" style="margin-top:8px">${h.length?`<button class="btn" data-act="cat-reset" data-k="${esc(k)}">Về giá gốc</button>`:""}<button class="btn primary block" data-act="cat-save" data-k="${esc(k)}">Lưu giá mới</button></div>`:""}</div>`}).join("")
    :`<div class="small muted">${q?"Không tìm thấy.":"Gõ tên để tìm. Sản phẩm đã đổi giá hoặc mới thêm sẽ hiện ở đây."}</div>`;
}
function saveCatPrice(k){
  const it=items().find(x=>key(x.sp,x.qc)===k);if(!it)return;
  const gn=N($("#cp-gn").value),gb=N($("#cp-gb").value),from=$("#cp-from").value||today();
  if(!(gb>0)||gn<0){toast("Nhập giá hợp lệ (nghìn đồng)");return}
  const h=(cat.prices[k]||[]).filter(e=>e.from!==from);h.push({from,gn,gb});h.sort((a,b)=>a.from<b.from?-1:1);
  cat.prices={...cat.prices,[k]:h};saveCat();catOpen=null;toast("Đã lưu giá mới");renderAll();
}
function resetCatPrice(k){const p={...cat.prices};delete p[k];cat.prices=p;saveCat();catOpen=null;toast("Đã về giá gốc");renderAll()}
function addProduct(){
  const sp=$("#np-sp").value.trim(),qc=$("#np-qc").value.trim(),gn=N($("#np-gn").value),gb=N($("#np-gb").value);const msg=$("#np-msg");
  if(!sp||!qc){msg.textContent="Nhập tên sản phẩm và quy cách.";return}
  if(!(gb>0)||gn<0){msg.textContent="Nhập giá nhập và giá bán (nghìn đồng).";return}
  if(findItem(sp,qc)){msg.textContent="Sản phẩm + quy cách này đã có trong danh mục.";return}
  cat.extra=[...cat.extra,{sp,qc,gn,gb}];saveCat();
  for(const id of ["np-sp","np-qc","np-gn","np-gb"])$("#"+id).value="";
  msg.textContent=`Đã thêm “${sp} – ${qc}”. Nhớ thêm dòng này vào sheet Danh Mục của file v5 trên máy tính.`;renderAll();
}

/* ---------- nhập file: danh mục v5, dữ liệu app cũ, sao lưu ---------- */
function readXlsx(file){return file.arrayBuffer().then(b=>XLSX.read(b,{type:"array",cellDates:true}))}
function sheetBy(wb,want){const n=wb.SheetNames.find(x=>norm(x).includes(want));return n?wb.Sheets[n]:null}
function toDs(v){
  if(v instanceof Date&&!isNaN(v))return ds(new Date(v.getFullYear(),v.getMonth(),v.getDate()+(v.getHours()>=12?1:0)));
  if(typeof v==="number"&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return ds(new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()))}
  if(typeof v==="string"){let m=v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return m[3]+"-"+pad(+m[2])+"-"+pad(+m[1]);m=v.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+"-"+m[2]+"-"+m[3]}
  return null;
}
async function importCatalog(file){
  if(!window.XLSX){toast("Cần có mạng lần đầu để đọc file Excel");return}
  try{
    const wb=await readXlsx(file);const ws=sheetBy(wb,"danh muc");
    if(!ws){dataMsg("Không thấy sheet “Danh Mục” trong file này. Hãy chọn file Quan_Ly_Ban_Hang_v5.xlsx.",true);return}
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false});const list=[];const seen=new Set();
    for(const r of rows){const sp=r[1],qc=r[2],gn=r[3],gb=r[4];
      if(typeof sp!=="string"||!sp.trim()||qc==null||typeof gn!=="number"||typeof gb!=="number")continue;
      const it={sp:sp.trim(),qc:String(qc).trim(),gn0:gn,gb0:gb};const k=key(it.sp,it.qc);if(seen.has(k))continue;seen.add(k);list.push(it)}
    if(!list.length){dataMsg("Sheet Danh Mục không có dòng sản phẩm nào có đủ tên, quy cách và giá.",true);return}
    setBase(list);await persistMeta("base",list);
    dataMsg(`Đã nhập ${list.length} quy cách của ${new Set(list.map(x=>x.sp)).size} sản phẩm.`);toast("Đã nhập danh mục");renderAll();
  }catch(e){dataMsg("Không đọc được file. Hãy chọn đúng file Excel .xlsx.",true)}
}
async function importOld(file){
  if(!window.XLSX){toast("Cần có mạng lần đầu để đọc file Excel");return}
  try{
    const wb=await readXlsx(file);const ws=sheetBy(wb,"chi tiet");
    if(!ws){dataMsg("Không thấy sheet “Chi tiết”. Hãy chọn file SoBanHang_DuLieu.xlsx xuất từ app cũ.",true);return}
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false}).slice(1);
    const sig=s=>[s.date,s.sp,s.qc,N(s.sl),N(s.gbtt??s.gb),N(s.gt),s.note||""].join("|");
    const have=new Set();for(const d of Object.keys(days))for(const s of days[d].sales||[])have.add(sig({...s,date:d}));
    let add=0,skip=0;const touched=new Set();
    for(const r of rows){const date=toDs(r[0]);const sp=r[1],qc=r[2];if(!date||typeof sp!=="string"||qc==null||!(N(r[3])>0)){continue}
      const s={id:uid(),sp:sp.trim(),qc:String(qc).trim(),sl:N(r[3]),gn:N(r[4]),gb:N(r[5]),gbtt:null,gt:N(r[6]),note:r[10]?String(r[10]):"",t:Date.now()};
      const base=BASEKEY.get(key(s.sp,s.qc));if(base){const p=priceAt(base,date);if(N(p.gb)!==s.gb){s.gbtt=s.gb;s.gb=N(p.gb)}}
      if(have.has(sig({...s,date}))){skip++;continue}
      have.add(sig({...s,date}));if(!days[date])days[date]={sales:[],note:""};days[date].sales.push(s);touched.add(date);add++}
    for(const d of touched)await persistDay(d);
    dataMsg(`Đã chuyển ${add} món${skip?`, bỏ qua ${skip} món đã có`:""}.`);toast("Đã chuyển dữ liệu");renderAll();
  }catch(e){dataMsg("Không đọc được file. Hãy chọn file SoBanHang_DuLieu.xlsx.",true)}
}
function backup(){
  const data={app:"SoBanHang",version:1,exportedAt:new Date().toISOString(),base:BASE,cat,days,meta};
  shareFile(new Blob([JSON.stringify(data)],{type:"application/json"}),`SoBanHang_SaoLuu_${today()}.json`,null);
}
let pendingRestore=null;
async function pickRestore(file){
  try{const d=JSON.parse(await file.text());if(!d||d.app!=="SoBanHang"||typeof d.days!=="object")throw 0;
    pendingRestore=d;const ns=Object.values(d.days).reduce((a,x)=>a+(x.sales||[]).length,0);
    dataMsg(`Bản sao lưu ngày ${String(d.exportedAt||"").slice(0,10)}: ${ns} món. Dữ liệu hiện tại sẽ bị thay toàn bộ.`);$("#restore-confirm").hidden=false;
  }catch(e){dataMsg("File này không phải bản sao lưu của Sổ Bán Hàng.",true)}
}
async function doRestore(){
  const d=pendingRestore;if(!d)return;pendingRestore=null;$("#restore-confirm").hidden=true;
  try{setBase(Array.isArray(d.base)?d.base:[]);cat=d.cat||{extra:[],prices:{},updatedAt:0};await persistMeta("base",BASE);await persistMeta("cat",cat);
    await replaceAll(d.days||{});dataMsg("Đã khôi phục xong.");toast("Đã khôi phục");renderAll();setStatus();
  }catch(e){dataMsg("Khôi phục không thành công.",true)}
}
function dataMsg(t,bad){const el=$("#data-msg");el.textContent=t;el.style.color=bad?"var(--bad)":"var(--good)"}
for(const [id,fn] of [["file-catalog",importCatalog],["file-old",importOld],["file-restore",pickRestore]]){
  $("#"+id).addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(f){if(id!=="file-catalog"||location.hash!=="#ban")location.hash="#them";fn(f)}});
}

/* ---------- routing & events ---------- */
const VIEWS=["ban","ngay","thong-ke","them"];
function view(){const h=location.hash.slice(1);return VIEWS.includes(h)?h:"ban"}
function renderAll(){const v=view();
  for(const x of VIEWS)$("#v-"+x).hidden=x!==v;
  for(const a of document.querySelectorAll("nav.tabs a")){if(a.dataset.v===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
  if(v==="ban")renderBan();if(v==="ngay")renderNgay();if(v==="thong-ke")renderThongKe();if(v==="them"){renderExport();renderCatalog();renderSpList()}
  setStatus();
}
function renderSpList(){const dl=$("#sp-list");if(dl.options.length!==groups().size)dl.innerHTML=[...groups().keys()].map(n=>`<option value="${esc(n)}"></option>`).join("")}
window.addEventListener("hashchange",()=>{saveNote();renderAll();window.scrollTo(0,0)});
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-act]");if(!el)return;const a=el.dataset.act;
  if(a==="go"){location.hash=el.dataset.to}
  else if(a==="day-prev"){saveNote();curDate=addDays(curDate,-1);renderAll()}
  else if(a==="day-next"){saveNote();curDate=addDays(curDate,1);renderAll()}
  else if(a==="toggle-sp"||a==="open-sp"){const sp=el.dataset.sp;openSp=(a==="toggle-sp"&&openSp===sp)?null:sp;if(a==="open-sp")$("#q").value="";renderBan();if(a==="open-sp"){const t=document.querySelector(".prod.open");t&&t.scrollIntoView({block:"start",behavior:"smooth"})}}
  else if(a==="pick"){openSheet({mode:"add",sp:el.dataset.sp,qc:el.dataset.qc,date:curDate})}
  else if(a==="edit-sale"){const s=((days[curDate]||{}).sales||[]).find(x=>x.id===el.dataset.id);if(s)openSheet({mode:"edit",sp:s.sp,qc:s.qc,date:curDate,id:s.id})}
  else if(a==="sh-close"){closeSheet()}
  else if(a==="sh-save"){saveSheet()}
  else if(a==="sh-del"){deleteSale()}
  else if(a==="sl-dec"){$("#f-sl").value=Math.max(1,N($("#f-sl").value)-1);updatePreview()}
  else if(a==="sl-inc"){$("#f-sl").value=N($("#f-sl").value)+1;updatePreview()}
  else if(a==="yr-prev"){year--;selMonth=0;renderThongKe()}
  else if(a==="yr-next"){year++;selMonth=0;renderThongKe()}
  else if(a==="sel-month"){const m=+el.dataset.m;selMonth=selMonth===m?0:m;renderThongKe()}
  else if(a==="ex-range"){const t=today(),r=el.dataset.r;let f=t,to=t;
    if(r==="week")f=addDays(t,-6);else if(r==="month")f=t.slice(0,8)+"01";else if(r==="prev"){const d=parseDs(t.slice(0,8)+"01");d.setDate(0);to=ds(d);f=to.slice(0,8)+"01"}else if(r==="all"){f="";to=""}
    $("#ex-from").value=f;$("#ex-to").value=to;$("#ex-box").hidden=true;renderExport()}
  else if(a==="ex-xlsx"){doXlsx(false)}
  else if(a==="full-export"){doXlsx(true)}
  else if(a==="ex-copy"){doCopy()}
  else if(a==="cat-open"){catOpen=catOpen===el.dataset.k?null:el.dataset.k;renderCatalog()}
  else if(a==="cat-save"){saveCatPrice(el.dataset.k)}
  else if(a==="cat-reset"){resetCatPrice(el.dataset.k)}
  else if(a==="np-add"){addProduct()}
  else if(a==="backup"){backup()}
  else if(a==="restore-ok"){doRestore()}
  else if(a==="restore-cancel"){pendingRestore=null;$("#restore-confirm").hidden=true;dataMsg("Đã hủy khôi phục.")}
});
$("#metric").addEventListener("click",e=>{const b=e.target.closest("button[data-m]");if(!b)return;metric=b.dataset.m;renderThongKe()});
$("#q").addEventListener("input",()=>{renderPlist();$("#fav-wrap").hidden=!!$("#q").value.trim()});
$("#cq").addEventListener("input",()=>{catOpen=null;renderCatalog()});
for(const id of ["ban-date-in","ngay-date-in"])$("#"+id).addEventListener("change",e=>{if(e.target.value){saveNote();curDate=e.target.value;renderAll()}});
for(const id of ["f-sl","f-gb","f-gt","f-date"])$("#"+id).addEventListener("input",updatePreview);
$("#f-qc").addEventListener("change",()=>{const it=findItem(edit.sp,$("#f-qc").value);if(it)$("#f-gb").value=priceAt(it,$("#f-date").value||curDate).gb;updatePreview()});
$("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet")closeSheet()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#sheet").hidden)closeSheet()});
$("#day-note").addEventListener("input",()=>{noteDirty=true;noteDate=noteDate||curDate;$("#note-st").textContent="Đang gõ…";clearTimeout(noteTimer);noteTimer=setTimeout(saveNote,800)});
$("#day-note").addEventListener("blur",saveNote);
for(const id of ["ex-from","ex-to"])$("#"+id).addEventListener("change",()=>{$("#ex-box").hidden=true;renderExport()});
$("#ps-sp").addEventListener("change",()=>{$("#ps-qc").value="";renderProdStat()});
$("#ps-qc").addEventListener("change",renderProdStat);
let lastDay=today();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveNote();else{const t=today();if(t!==lastDay){if(curDate===lastDay)curDate=t;lastDay=t;renderAll()}}});

/* ---------- start ---------- */
(async()=>{
  {const t=today();$("#ex-from").value=t.slice(0,8)+"01";$("#ex-to").value=t}
  await loadAll();
  renderAll();
  if("serviceWorker" in navigator&&location.protocol==="https:"){navigator.serviceWorker.register("sw.js").catch(()=>{})}
})();
})();
