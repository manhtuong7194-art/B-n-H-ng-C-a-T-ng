/* Sổ Bán Hàng – phần chính. boot.js nạp dữ liệu từ máy xong mới gọi. */
window.sbhStart=function(){
"use strict";
(()=>{const r=document.documentElement;let m="dark";try{if(localStorage.getItem("sbh.nen")==="light")m="light"}catch(e){}
  const f=()=>{if(r.dataset.theme!==m)r.dataset.theme=m;for(const b of document.querySelectorAll("#nen button"))b.setAttribute("aria-pressed",String(b.dataset.nen===m));const t=document.querySelector('meta[name="theme-color"]');if(t)t.content=m==="dark"?"#0A1A28":"#10324A"};
  new MutationObserver(f).observe(r,{attributes:true,attributeFilter:["data-theme"]});f();
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#nen button");if(!b)return;m=b.dataset.nen;try{localStorage.setItem("sbh.nen",m)}catch(x){}f()})})();
document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest(".btn,.icon-btn,.chips button,.cats button,.seg button,.dseg button,.daysum,.spec");if(!b)return;const t=b.classList.contains("spec")?b.querySelector(".plus")||b:b,r=t.getBoundingClientRect();t.style.setProperty("--mx",(e.clientX-r.left)+"px");t.style.setProperty("--my",(e.clientY-r.top)+"px")},{passive:true});document.addEventListener("touchstart",()=>{},{passive:true});
const $=(s,r=document)=>r.querySelector(s);
window.sbhChep=async t=>{t=String(t);
  try{await navigator.clipboard.writeText(t);return}catch(e){}
  const a=document.activeElement,x=document.createElement("textarea");x.value=t;x.readOnly=true;x.setAttribute("aria-hidden","true");x.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";document.body.append(x);
  let ok=false;const h=e=>{e.clipboardData.setData("text/plain",t);e.preventDefault();ok=true};
  x.focus({preventScroll:true});x.setSelectionRange(0,t.length);document.addEventListener("copy",h,true);
  try{ok=document.execCommand("copy")&&ok}catch(e){ok=false}
  document.removeEventListener("copy",h,true);x.remove();if(a&&a.focus)a.focus({preventScroll:true});
  if(!ok)throw new Error("copy")};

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
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const lsGet=k=>window.sbhKV.get(k);
const lsSet=(k,v)=>window.sbhKV.set(k,v);
/* ---------- KHÓA APP BẰNG MẬT KHẨU: mỗi máy đặt riêng, chỉ lưu dấu vết đã băm, không lưu mật khẩu ---------- */
const KHOA_CHO=5*60e3;                                      // rời app quá 5 phút thì khóa lại
const khoa={tat:false,luc:0,dang:false};
const khoaGet=()=>{try{const o=JSON.parse(lsGet("sbh.khoa")||"null");return o&&o.s&&o.h?o:null}catch(e){return null}};
async function khoaBam(mk,s){
  const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(mk.normalize("NFC")),"PBKDF2",false,["deriveBits"]);
  const b=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode(s),iterations:150000},k,256);
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function khoaDung(mk){                                // đúng mật khẩu? sai 5 lần thì chờ 30 giây
  const o=khoaGet();if(!o)return {ok:true};
  const con=Math.ceil((N(o.cho)-Date.now())/1000);if(con>0&&con<=30)return {ok:false,loi:`Sai nhiều lần. Chờ ${con} giây rồi thử lại.`};
  const ok=await khoaBam(mk,o.s)===o.h,sai=ok?0:N(o.sai)+1;
  lsSet("sbh.khoa",JSON.stringify({s:o.s,h:o.h,sai:sai>=5?0:sai,cho:sai>=5?Date.now()+30e3:0}));
  return ok?{ok}:{ok,loi:sai>=5?"Sai 5 lần. Chờ 30 giây rồi thử lại.":"Sai mật khẩu, thử lại."}}
function khoaMan(){                                         // hiện màn hình khóa
  if(!khoaGet())return;khoa.dang=true;document.documentElement.classList.add("khoa");$("#khoa").hidden=false;$("#khoa-in").value="";$("#khoa-loi").textContent="";$("#khoa-quen").hidden=true;
  setTimeout(()=>khoa.dang&&$("#khoa-in").focus(),60)}
function khoaMo(){khoa.dang=false;document.documentElement.classList.remove("khoa");$("#khoa").hidden=true;$("#khoa-in").value="";window.scrollTo(0,0)}
function khoaVe(){                                          // thẻ cài đặt trong Xuất & giá
  const co=!!khoaGet();$("#kh-st").textContent=co?"Đang bật trên máy này. Mở app, hoặc quay lại sau hơn 5 phút, phải nhập mật khẩu.":"Chưa bật. Đặt mật khẩu để người khác cầm máy không xem và không nhập được gì.";
  $("#kh-cu-w").hidden=!co;$("#kh-luu").textContent=co?"Đổi mật khẩu":"Bật khóa";$("#kh-khac").hidden=!co;$("#kh-loi").textContent="";for(const i of ["cu","moi","lai"])$("#kh-"+i).value=""}
async function khoaLuu(){
  const moi=$("#kh-moi").value,loi=t=>{$("#kh-loi").textContent=t};
  if(moi.trim().length<4)return loi("Mật khẩu cần ít nhất 4 ký tự.");
  if(moi!==$("#kh-lai").value)return loi("Hai ô mật khẩu mới chưa giống nhau.");
  const co=khoaGet();if(co){const r=await khoaDung($("#kh-cu").value);if(!r.ok)return loi("Mật khẩu hiện tại: "+r.loi)}
  const s=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
  lsSet("sbh.khoa",JSON.stringify({s,h:await khoaBam(moi,s)}));
  if(!khoaGet())return loi("Trình duyệt này không cho lưu, chưa bật được khóa.");
  khoaVe();toast(co?"Đã đổi mật khẩu":"Đã bật khóa app")}
async function khoaTat(){if(!$("#kh-cu").value){$("#kh-loi").textContent="Nhập mật khẩu hiện tại để tắt khóa.";$("#kh-cu").focus();return}const r=await khoaDung($("#kh-cu").value);if(!r.ok){$("#kh-loi").textContent=r.loi;$("#kh-cu").focus();return}lsSet("sbh.khoa","");khoaVe();toast("Đã tắt khóa app")}
function khoaQuen(){                                        // quên mật khẩu: dùng mã kết nối Google Sheet thay thế
  let cfg=null;try{cfg=(JSON.parse(lsGet("sbh.sync")||"null")||{}).cfg}catch(e){}
  const v=$("#khoa-ma").value.trim(),m=v.match(/SBH1\.([A-Za-z0-9+/=]+)/);let k=v;if(m){try{k=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0))))[1]}catch(e){k=""}}
  if(!cfg||!cfg.k||!k||k!==cfg.k){$("#khoa-loi").textContent="Mã không đúng.";return}
  lsSet("sbh.khoa","");$("#khoa-ma").value="";khoaMo();khoaVe();toast("Đã gỡ mật khẩu cũ. Vào Xuất & giá để đặt lại")}
$("#khoa-f").addEventListener("submit",async e=>{e.preventDefault();if(khoa.ban)return;khoa.ban=true;$("#khoa-loi").textContent="Đang kiểm tra…";
  try{const r=await khoaDung($("#khoa-in").value);if(r.ok)khoaMo();else{$("#khoa-loi").textContent=r.loi;$("#khoa-in").value="";$("#khoa-in").focus()}}catch(x){$("#khoa-loi").textContent="Không kiểm tra được, thử lại."}khoa.ban=false});
$("#khoa-q").addEventListener("click",()=>{$("#khoa-quen").hidden=!$("#khoa-quen").hidden;let c=null;try{c=(JSON.parse(lsGet("sbh.sync")||"null")||{}).cfg}catch(e){}$("#khoa-co").hidden=!c;$("#khoa-ko").hidden=!!c});
$("#khoa-go").addEventListener("click",khoaQuen);
$("#kh-f").addEventListener("submit",e=>{e.preventDefault();khoaLuu().catch(()=>{$("#kh-loi").textContent="Trình duyệt này không hỗ trợ khóa."})});
$("#kh-tat").addEventListener("click",khoaTat);$("#kh-ngay").addEventListener("click",khoaMan);
document.addEventListener("visibilitychange",()=>{if(document.hidden)khoa.luc=Date.now();else if(!khoa.dang&&khoa.luc&&Date.now()-khoa.luc>KHOA_CHO)khoaMan()});
khoaMan();khoaVe();

/* ---------- catalog ---------- */
const EMBED=JSON.parse($("#catalog-data").textContent);
let BASE=[],BASEKEY=new Map(),STT=new Map();
const sttOf=sp=>(STT.get(sp)||{}).i||"";
const sttHtml=sp=>sttOf(sp)?`<span class="st num">${esc(sttOf(sp))}.</span> `:"";
const CATVER=0;
let base={rows:null,file:"",updatedAt:0};   // danh mục nhập từ file v5: rows=[{s,q,n,b}]
function setBase(rows){
  const st=new Map();   // số thứ tự và nhóm của từng sản phẩm, ghi ở dòng đầu tiên
  BASE=rows?rows.map(r=>{if(r.c&&!st.has(r.s))st.set(r.s,{i:String(r.i||""),c:r.c});return {sp:r.s,qc:r.q,gn0:r.n,gb0:r.b}}):EMBED.map(([sp,qc,gn,gb,i,c])=>{if(c&&!st.has(sp))st.set(sp,{i:String(i||""),c});return {sp,qc,gn0:gn,gb0:gb}});
  STT=st;
  BASEKEY=new Map(BASE.map(it=>[it.sp+"|"+it.qc,it]));
}
setBase(null);
let cat={extra:[],prices:{},updatedAt:0};   // prices: key -> [{from,gn,gb}] sorted by from
let days={};                                  // "yyyy-mm-dd" -> {sales:[],note:"",updatedAt}
let _items=null,_groups=null;
const key=(sp,qc)=>sp+"|"+qc;
/* đổi tên theo danh mục mới: "tên cũ|quy cách cũ" -> [tên mới, quy cách mới] (hoặc chỉ tên mới) */
const RENAME=new Map((()=>{try{return JSON.parse(($("#rename-data")||{}).textContent||"[]").map(r=>[r[0],[r[1],r[2]]])}catch(e){return []}})());
const renTo=(n,qc)=>Array.isArray(n)?n:[n,qc];
function migSales(sales,map=RENAME){let ch=false;for(const s of sales||[]){const n=map.get(key(s.sp,s.qc));if(n){[s.sp,s.qc]=renTo(n,s.qc);ch=true}}return ch}
function migCat(map=RENAME){
  let ch=false;const p={};
  for(const k of Object.keys(cat.prices||{})){const n=map.get(k);if(n){p[key(...renTo(n,k.slice(k.indexOf("|")+1)))]=cat.prices[k];ch=true}else p[k]=cat.prices[k]}
  if(ch)cat.prices=p;
  for(const e of cat.extra||[]){const n=map.get(key(e.sp,e.qc));if(n){[e.sp,e.qc]=renTo(n,e.qc);ch=true}}
  return ch;
}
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
/* nhóm lớn: theo chữ đầu của tên sản phẩm */
const CATS=[["ban","Bàn"],["ghe","Ghế"],["ke","Kệ"],["tu","Tủ"],["nem","Nệm"],["giuong","Giường"],["sofa","Sofa"],["khac","Khác"]];
const CATLABEL=new Map(CATS);
function catOf(sp){const g=(STT.get(sp)||{}).c;if(g&&CATLABEL.has(g))return g;const w=norm(sp).trim().split(/[^a-z0-9]+/)[0];return w!=="khac"&&CATLABEL.has(w)?w:"khac"}
const CATICON={
ban:'<path d="M3 8h18v3H3z"/><path d="M5 11v9M19 11v9"/>',
ghe:'<path d="M7 3h3v9"/><path d="M7 3v9"/><path d="M5 12h14v3H5z"/><path d="M7 15v6M17 15v6"/>',
ke:'<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 9h16M4 15h16M8 5.5v2M11 5.5v2"/>',
tu:'<rect x="4" y="3" width="16" height="16" rx="1.5"/><path d="M12 3v16M10 10v2M14 10v2M6.5 19v2M17.5 19v2"/>',
nem:'<rect x="2" y="9" width="20" height="7" rx="2.5"/><path d="M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01"/>',
giuong:'<path d="M3 5v15M3 14h18v6M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
sofa:'<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>',
khac:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'};
const ico=c=>`<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${CATICON[c]||CATICON.khac}</svg>`;
/* ảnh minh họa theo "sản phẩm|quy cách" → file ảnh của trang */
const PIMG={"Ghế Xoay Văn Phòng|Có tựa đầu":"ghe-xoay-co-tua-dau.jpg",
"Ghế Xoay Văn Phòng|Không Tựa đầu L1":"ghe-xoay-khong-tua-dau-l1.jpg",
"Bàn U-Gấp Gọn|100x50":"anh-001.jpg",
"Bàn U-Gấp Gọn|120x60":"anh-002.jpg",
"Bàn U-Gấp Gọn|140x60":"anh-003.jpg",
"Bàn U-Gấp Gọn|150x60/150x40 cm":"anh-004.jpg",
"Bàn U,K,Z|Lẻ Chân sắt 40x20mm, hàng cứng":"anh-005.jpg",
"Bàn U,K,Z|Chân 50x25,120x60":"anh-006.jpg",
"Bàn U,K,Z|Chân 50x25,120x60- Lõi Xanh":"anh-007.jpg",
"Bàn U,K,Z|Chân 50x25,120x70- Lõi Xanh":"anh-008.jpg",
"Bàn U,K,Z|Chân 50x25,100x50":"anh-009.jpg",
"Bàn U,K,Z|Chân 40x20,120x60":"anh-010.jpg",
"Bàn U,K,Z|Chân 40x20,120x60- Lõi Xanh":"anh-011.jpg",
"Bàn U,K,Z|Chân 40x20,100x50":"anh-012.jpg",
"Bàn U,K,Z|Chân 40x20,140x60":"anh-013.jpg",
"Bàn U,K Bệt|100x50x35":"anh-026.jpg",
"Bàn U,K Bệt|120x60x35":"anh-027.jpg",
"Bàn LV để PC|120x60":"anh-041.jpg",
"Bàn LV IKEA|120x60":"anh-042.jpg",
"Bàn LV IKEA|120x60: Lõi Xanh":"anh-043.jpg",
"Bàn LV IKEA|140x60":"anh-044.jpg",
"Bàn LV IKEA|140x60: Lõi Xanh":"anh-045.jpg",
"Bàn LV IKEA|160x60":"anh-046.jpg",
"Bàn LV IKEA|160x60: Lõi Xanh":"anh-047.jpg",
"Bàn LV IKEA|180x60":"anh-048.jpg",
"Bàn LV IKEA|180x60: Lõi Xanh":"anh-049.jpg"};
const pimg=(sp,qc)=>PIMG[sp+"|"+qc]||"";
$("#sh-img").addEventListener("click",e=>e.currentTarget.classList.toggle("big"));   // chạm để phóng to
function setShImg(){$("#sh-img").classList.remove("big");const el=$("#sh-img");if(!el||!edit)return;const u=pimg(edit.sp,$("#f-qc").value);el.hidden=!u;if(u){el.src=u;el.alt=edit.sp+" – "+$("#f-qc").value}else el.removeAttribute("src")}
function catCounts(){const m=new Map();for(const sp of groups().keys()){const c=catOf(sp);m.set(c,(m.get(c)||0)+1)}return m}

/* ---------- money for one sale ---------- */
function calc(s){const price=s.gbtt!=null?s.gbtt:s.gb;const dt=N(s.sl)*N(price);const von=N(s.sl)*N(s.gn);const gt=N(s.gt);return {price,dt,von,gt,lai:dt-gt-von}}
function sumSales(list){const r={n:0,sl:0,dt:0,von:0,gt:0,lai:0};for(const s of list){const c=calc(s);r.n++;r.sl+=N(s.sl);r.dt+=c.dt;r.von+=c.von;r.gt+=c.gt;r.lai+=c.lai}return r}
function salesBetween(from,to){const out=[];for(const d of Object.keys(days).sort()){if(d>=from&&d<=to)for(const s of days[d].sales||[])out.push({...s,date:d})}return out}

/* ---------- storage: claude db with a local mirror ---------- */
const store={mode:"local",col:null,pending:new Set(),queues:{},synced:false,err:null,timer:null};
function loadLocal(){
  try{const d=JSON.parse(lsGet("sbh.days")||"{}");if(d&&typeof d==="object")days=d}catch(e){}
  try{const c=JSON.parse(lsGet("sbh.cat")||"null");if(c&&typeof c==="object")cat={extra:c.extra||[],prices:c.prices||{},vids:c.vids,updatedAt:c.updatedAt||0}}catch(e){}
  try{for(const p of JSON.parse(lsGet("sbh.pending")||"[]"))store.pending.add(p)}catch(e){}
  try{const b=JSON.parse(lsGet("sbh.base")||"null");if(b&&Array.isArray(b.rows)&&b.rows.length&&N(b.updatedAt)>CATVER){base={rows:b.rows,file:String(b.file||""),updatedAt:N(b.updatedAt)};setBase(base.rows);invalidate()}}catch(e){}
  if(!base.rows)store.pending.delete("catbase");
  let ch=false;
  for(const d of Object.keys(days)){if(days[d]&&migSales(days[d].sales)){days[d].updatedAt=Date.now();store.pending.add(d);ch=true}}
  if(migCat()){cat.updatedAt=Date.now();store.pending.add("catalog");ch=true}
  if(ch)saveLocal();
}
let _baseSaved=-1;
function saveLocal(){if(!sync.applying)syncKick();lsSet("sbh.days",JSON.stringify(days));lsSet("sbh.cat",JSON.stringify(cat));lsSet("sbh.pending",JSON.stringify([...store.pending]));
  if(_baseSaved!==base.updatedAt){lsSet("sbh.base",JSON.stringify(base));_baseSaved=base.updatedAt}}
const docIdFor=name=>name==="catalog"||name==="catbase"?name:"d"+name.replace(/-/g,"");
function bodyFor(name){
  if(name==="catalog")return {kind:"catalog",extra:cat.extra,prices:cat.prices,updatedAt:cat.updatedAt};
  if(name==="catbase")return {kind:"catbase",rows:base.rows||[],file:base.file,updatedAt:base.updatedAt};
  const d=days[name]||{sales:[],note:"",updatedAt:Date.now()};
  return {kind:"day",date:name,year:+name.slice(0,4),month:+name.slice(5,7),sales:d.sales,ship:d.ship||[],hs:d.hs||[],note:d.note||"",updatedAt:d.updatedAt};
}
function stampOf(name){return name==="catalog"?cat.updatedAt:name==="catbase"?base.updatedAt:(days[name]&&days[name].updatedAt)}
function persist(name){store.pending.add(name);saveLocal();flush(name);setStatus()}
function flush(name){
  if(!store.col)return;
  const prev=store.queues[name]||Promise.resolve();
  const run=prev.then(async()=>{
    if(!store.pending.has(name))return;
    const body=JSON.parse(JSON.stringify(bodyFor(name)));const stamp=body.updatedAt;
    let tries=0;
    while(tries<2){
      try{await store.col.doc(docIdFor(name)).set(body);if(stampOf(name)===stamp){store.pending.delete(name);saveLocal()}store.err=null;break}
      catch(e){store.err=(e&&e.code)||"unavailable";if(store.err!=="unavailable"||tries>0)break;await new Promise(r=>setTimeout(r,600+Math.random()*900))}
      tries++;
    }
    setStatus();
  });
  store.queues[name]=run.catch(()=>{});
}
function flushAll(){for(const n of [...store.pending])flush(n)}
function onServer(snap){
  let changed=false;
  for(const doc of snap.docs){
    const b=doc.data();if(!b)continue;
    if(b.kind==="day"&&typeof b.date==="string"){
      const loc=days[b.date];
      if(!loc||N(b.updatedAt)>N(loc.updatedAt)){days[b.date]={sales:Array.isArray(b.sales)?b.sales:[],ship:Array.isArray(b.ship)?b.ship:(loc&&loc.ship)||[],hs:Array.isArray(b.hs)?b.hs:(loc&&loc.hs)||[],note:String(b.note||""),updatedAt:N(b.updatedAt)};store.pending.delete(b.date);changed=true;
        if(migSales(days[b.date].sales)){days[b.date].updatedAt=Date.now();store.pending.add(b.date);flush(b.date)}}
    }else if(b.kind==="catbase"){
      if(N(b.updatedAt)>Math.max(CATVER,N(base.updatedAt))&&Array.isArray(b.rows)&&b.rows.length){base={rows:b.rows,file:String(b.file||""),updatedAt:N(b.updatedAt)};setBase(base.rows);invalidate();store.pending.delete("catbase");changed=true}
    }else if(b.kind==="catalog"){
      if(N(b.updatedAt)>N(cat.updatedAt)){cat={extra:Array.isArray(b.extra)?b.extra:[],prices:b.prices&&typeof b.prices==="object"?b.prices:{},updatedAt:N(b.updatedAt)};store.pending.delete("catalog");invalidate();changed=true;
        if(migCat()){cat.updatedAt=Date.now();store.pending.add("catalog");flush("catalog")}}
    }
  }
  if(!snap.metadata.fromCache){
    clearTimeout(store.timer);store.timer=null;
    if(!store.synced){
      store.synced=true;
      const server=new Map(snap.docs.map(d=>[d.id,d.data()||{}]));
      for(const name of Object.keys(days)){const s=server.get(docIdFor(name));if(!s||N(s.updatedAt)<N(days[name].updatedAt))store.pending.add(name)}
      const sc=server.get("catalog");if(cat.updatedAt&&(!sc||N(sc.updatedAt)<cat.updatedAt))store.pending.add("catalog");
      const sb=server.get("catbase");if(base.updatedAt&&(!sb||N(sb.updatedAt)<base.updatedAt))store.pending.add("catbase");
      flushAll();
    }
  }
  saveLocal();
  if(changed)renderAll();
  setStatus();
}
async function connect(){
  const use=n=>(window.claude&&typeof window.claude.use==="function")?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  use("downloads").then(d=>{store.downloads=d;renderExport()});
  const [db,user]=await Promise.all([use("db"),use("user")]);
  let id=null;if(user){try{id=await user.id()}catch(e){}}
  if(!db||!id){store.mode="local";setStatus();renderStoreInfo();return}
  try{store.col=db.collection("data/users/"+id)}catch(e){store.mode="local";setStatus();return}
  store.mode="db";setStatus();
  store.timer=setTimeout(()=>{store.err="slow";setStatus()},10000);
  const sub=q=>q.onSnapshot(onServer,e=>{store.err=(e&&e.code)||"unavailable";setStatus()});
  try{sub(store.col.orderBy("updatedAt","desc").limit(1000))}catch(e){try{sub(store.col)}catch(e2){store.err="unavailable";setStatus()}}
  flushAll();
}
window.addEventListener("online",flushAll);
function setStatus(){
  const el=$("#status");let cls="chip",txt;
  const last=N(lsGet("sbh.lastBackup")),has=Object.values(days).some(d=>(d.sales||[]).length),n=last?Math.floor((Date.now()-last)/864e5):null;
  if(window.sbhKV.bad){cls+=" bad";txt="Lỗi lưu – hãy sao lưu ngay"}
  else if(sync.cfg){const w=sync.busy?0:syncDirty().length;
    if(sync.err==="key"||sync.err==="html"){cls+=" bad";txt="Lỗi kết nối Sheet"}
    else if(sync.busy&&!sync.last){txt="Đang đồng bộ…"}
    else if(sync.err){cls+=" warn";txt=w?"Chờ mạng · "+w+" ngày/mục":"Chờ mạng"}
    else if(w){txt="Đang gửi…"}
    else{cls+=" ok";txt="✓ Đã đồng bộ"}}
  else if(!has){cls+=" ok";txt="✓ Lưu trong máy"}
  else if(n==null){cls+=" warn";txt="Chưa sao lưu"}
  else if(n>=7){cls+=" warn";txt="Sao lưu "+n+" ngày trước"}
  else{cls+=" ok";txt=n?"✓ Sao lưu "+n+" ngày trước":"✓ Đã sao lưu hôm nay"}
  el.className=cls;el.textContent=txt;
  renderStoreInfo();
}

/* ---------- ui state ---------- */
let curDate=today();
let openSp=null;
let curCat=(()=>{const c=lsGet("sbh.catSel");return c&&CATLABEL.has(c)?c:null})();
function setCat(c){curCat=c&&CATLABEL.has(c)?c:null;lsSet("sbh.catSel",curCat||"")}
let year=+today().slice(0,4),metric="sl",selMonth=0;
let edit=null;   // {mode:"add"|"edit", date, id, sp}
function toast(msg){const t=$("#toast");t.textContent=msg;lastDeleted=null;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true},2200)}

/* ---------- BÁN HÀNG ---------- */
function renderBan(){
  {const no=!items().length;$("#setup").hidden=!no;for(const id of ["cats","ban-sum","plist"])$("#"+id).hidden=no;$("#q").parentElement.hidden=no;$("#v-ban .datebar").hidden=no;$("#fav-wrap").hidden=no;if(no)return}
  $("#ban-date").textContent=viDate(curDate);
  $("#ban-date-sub").textContent=curDate===today()?"hôm nay":"ngày bán (không phải hôm nay)";
  $("#ban-date-in").value=curDate;
  const r=sumSales((days[curDate]||{}).sales||[]);
  $("#ban-sum").innerHTML=r.n?`<span><span class="small">Đã bán ${curDate===today()?"hôm nay":"ngày này"}</span><br><b class="num">${vnd(r.dt)}</b></span><span class="small num">${fmtN(r.sl)} cái · ${r.n} lượt<br>lãi ${vnd(r.lai)} ›</span>`
    :`<span><span class="small">Chưa bán món nào ${curDate===today()?"hôm nay":"ngày này"}</span><br><b>Chọn sản phẩm bên dưới</b></span><span class="small">Tổng kết ›</span>`;
  renderCats();renderFav();renderPlist();
}
function renderCats(){
  const cnt=catCounts();
  $("#cats").innerHTML=CATS.map(([k,l])=>`<button data-act="cat" data-c="${k}" aria-pressed="${curCat===k}"><b>${ico(k)}${l}</b><span class="num">${cnt.get(k)||0} loại</span></button>`).join("");
  $("#q").placeholder=curCat?`Tìm trong nhóm ${CATLABEL.get(curCat)}…`:"Tìm sản phẩm hoặc quy cách…";
}
function renderFav(){
  const from=addDays(today(),-90),cnt=new Map();
  for(const s of salesBetween(from,today()))cnt.set(s.sp,(cnt.get(s.sp)||0)+N(s.sl));
  let top=[...cnt.entries()].filter(([sp])=>groups().has(sp)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]);
  if(!top.length)top=[...groups().keys()].slice(0,6);
  $("#fav").innerHTML=top.map(sp=>`<button data-act="open-sp" data-sp="${esc(sp)}">${ico(catOf(sp))}${esc(sp)}</button>`).join("");
  $("#fav-wrap").hidden=!!$("#q").value.trim()||!!curCat;
}
function specRow(it){
  return `<button class="spec" data-act="pick" data-sp="${esc(it.sp)}" data-qc="${esc(it.qc)}">${pimg(it.sp,it.qc)?`<img class="spi" src="${esc(pimg(it.sp,it.qc))}" alt="" loading="lazy">`:""}<span class="q">${esc(it.qc)}${it.changed?'<span class="tag">giá mới</span>':""}</span><span class="p num">nhập ${fmtK(it.gn)}<br><b>${fmtK(it.gb)}</b></span><span class="plus" aria-hidden="true">+</span></button>`;
}
/* ---------- video thực tế: tên sản phẩm -> [{u:link, t:tên}] ---------- */
const VLINK={"Bàn U-Gấp Gọn": [{"u": "https://www.facebook.com/share/r/1A1V43cKd7/", "t": "Xám"}], "Bàn U,K,Z": [{"u": "https://www.facebook.com/share/r/1EauLWbGBr/", "t": "bàn chữ u game"}, {"u": "https://www.facebook.com/share/r/1EfMvDqoLz/", "t": "u m6 đen"}, {"u": "https://www.facebook.com/share/r/1NGzzGAhsA/", "t": "Bàn z nâu"}, {"u": "https://www.facebook.com/share/r/19ubdP9Tdc/", "t": "Bàn u xám"}, {"u": "https://www.facebook.com/share/r/1ABJSCdTA4/", "t": "bàn u,k z"}, {"u": "https://www.facebook.com/share/r/1JeT8YuN1u/", "t": "bàn k mặt gỗ vàng"}, {"u": "https://www.facebook.com/share/r/1AK6WHMuQD/", "t": "bàn z đen"}, {"u": "https://www.facebook.com/share/r/18ZCTbU1j5/", "t": "bàn k trắng"}, {"u": "https://www.facebook.com/share/r/1VC6a3Xm3Q/", "t": ""}], "Bàn L": [{"u": "https://www.facebook.com/share/r/19tgitpWL5/", "t": "Có yếm che"}], "Bàn K-Cong- mặt game": [{"u": "https://www.facebook.com/share/r/19zjnVSBf2/", "t": "Trắng"}, {"u": "https://www.facebook.com/share/r/19FV2KU2ry/", "t": "Xám"}, {"u": "https://www.facebook.com/share/r/1CYQVDEzgc/", "t": "Đen chân trắng"}, {"u": "https://www.facebook.com/share/r/1G39BLaxz1/", "t": "Full đen"}, {"u": "https://www.facebook.com/share/r/1EWUHxaEj5/", "t": ""}, {"u": "https://www.facebook.com/share/r/1Cn8XU6DtF/", "t": "Full đen"}], "Bàn Chữ Y": [{"u": "https://www.facebook.com/share/r/1CWhUuJt4F/", "t": ""}, {"u": "https://www.facebook.com/share/r/1FqqkKrVM2/", "t": ""}], "Bàn U,K Bệt": [{"u": "https://www.facebook.com/share/r/1FJCE8WiuG/", "t": "Đen"}], "Bàn LV Chân U kèm giá sách": [{"u": "https://www.facebook.com/share/r/1Fvr2MrBcg/", "t": "Bàn 2nk, màu vàng"}, {"u": "https://www.facebook.com/share/r/18t5YgxP4V/", "t": "Bàn 2nk nâu"}, {"u": "https://www.facebook.com/share/r/1GF1VHGNXc/", "t": "u uốn xám"}, {"u": "https://www.facebook.com/share/r/1CeQR2qEbU/", "t": "u uốn gỗ vàng"}, {"u": "https://www.facebook.com/share/r/1FwKUu6vtY/", "t": "u uốn xanh"}, {"u": "https://www.facebook.com/share/r/1JHutMeza4/", "t": "u uốn hồng"}, {"u": "https://www.facebook.com/share/r/1Jrkkiwi3F/", "t": "u uốn nâu"}], "Bàn LV Chân K Kèm Kệ Sách": [{"u": "https://www.facebook.com/share/r/1ELdHZDRVB/", "t": "Nâu"}, {"u": "https://www.facebook.com/share/r/1JVMqH4hvG/", "t": "Gỗ Vàng"}, {"u": "https://www.facebook.com/share/r/1FDfooALkw/", "t": "xám"}, {"u": "https://www.facebook.com/share/r/1FcU4Ben3M/", "t": "Màu Vàng"}], "Bàn LV Chân U Kèm Kệ Dưới": [{"u": "https://www.facebook.com/share/r/1MRihU9QrD/", "t": "Trắng"}, {"u": "https://www.facebook.com/share/r/1J9qJc2txy/", "t": "đen"}, {"u": "https://www.facebook.com/share/r/18pz7c9n1x/", "t": "Xám, trắng"}, {"u": "https://www.facebook.com/share/r/1WoZb1Ejbq/", "t": "Gỗ Vàng"}, {"u": "https://www.facebook.com/share/r/16Vs4puiu8k/", "t": "Xám"}], "Bàn LV 6 chân+kệ 1 bên": [{"u": "https://www.facebook.com/share/r/1CiBBLdPyw/", "t": "Đen"}, {"u": "https://www.facebook.com/share/r/1ES4Y2TqUE/", "t": "Trắng"}, {"u": "https://www.facebook.com/share/r/1BveeWWjzp/", "t": "vàng"}, {"u": "https://www.facebook.com/share/r/1AL7uLh35P/", "t": "Xám"}], "Bàn LV để PC": [{"u": "https://www.facebook.com/share/r/1ec1gqRsF1/", "t": "Nầu"}, {"u": "https://www.facebook.com/share/r/1DYjzDRn74/", "t": "Vàng"}], "Bàn LV IKEA": [{"u": "https://www.facebook.com/share/r/1EhbVrEwVS/", "t": "Màu Trắng Lõi Xanh"}, {"u": "https://www.facebook.com/share/r/1AHjiGEmCn/", "t": "Mặt Nâu Lõi Xanh"}, {"u": "https://www.facebook.com/share/r/19tSAnX7ZM/", "t": "2 Hộc, Lõi Xanh"}, {"u": "https://www.facebook.com/share/r/19n63bTEgc/", "t": "Full đen"}, {"u": "https://www.facebook.com/share/r/1CgVCwtA7A/", "t": "Mặt Đen Lõi Xanh"}, {"u": "https://www.facebook.com/share/r/1ALi8w17WU/", "t": "2 hộc Lõi xanh"}, {"u": "https://www.facebook.com/share/r/1FFpDCKyM1/", "t": "2 hộc màu trắng"}], "Bàn LV có yếm che": [{"u": "https://www.facebook.com/share/r/1Soq7Ux7it/", "t": "lõi xanh"}, {"u": "https://www.facebook.com/share/r/1ETfjQgyNC/", "t": ""}], "Bàn LV có yếm che+ có Hộc": [{"u": "https://www.facebook.com/share/r/1FgmDd24PD/", "t": "Xám"}, {"u": "https://www.facebook.com/share/r/1DzzAnzvgZ/", "t": "Vàng Gỗ"}], "Bàn Học Tiểu Học": [{"u": "https://www.facebook.com/share/r/19zLZB74BM/", "t": "Hồng"}, {"u": "https://www.facebook.com/share/r/1c8iGBqjKU/", "t": "xanh"}], "Bàn kèm ghế lớp học": [{"u": "https://www.facebook.com/share/r/1dDFfQgmDq/", "t": ""}, {"u": "https://www.facebook.com/share/r/1CV9Jm281x/", "t": "bàn và ghế xếp tốt"}, {"u": "https://www.facebook.com/share/r/1Fsg14mCue/", "t": ""}, {"u": "https://www.facebook.com/share/r/1E5ZV9UACR/", "t": "Nâu"}, {"u": "https://www.facebook.com/share/r/1EYFWwGcMC/", "t": "xám"}, {"u": "https://www.facebook.com/share/r/1Ccx2ya61A/", "t": "Vàng gỗ"}], "Bàn Giám Đốc": [{"u": "https://www.facebook.com/share/r/1HwxfPor1J/", "t": "bàn 1 hộc màu trắng"}, {"u": "https://www.facebook.com/share/r/19xL9r895o/", "t": "Nâu"}, {"u": "https://www.facebook.com/share/r/1A5NAWrhDt/", "t": ""}, {"u": "https://www.facebook.com/share/r/1AWdK3zm5V/", "t": "K hộc"}, {"u": "https://www.facebook.com/share/r/1EKKvroaPW/", "t": "Nâu k hộc"}], "Bàn họp văn phòng": [{"u": "https://www.facebook.com/share/r/1HzYKDDG1r/", "t": "Xám"}, {"u": "https://www.facebook.com/share/r/19ytSSCiNk/", "t": "Màu 61"}, {"u": "https://www.facebook.com/share/r/1CEjq1SheQ/", "t": "trắng đen"}, {"u": "https://www.facebook.com/share/r/1A7k5Px5dv/", "t": "Nâu- Lõi Xanh"}, {"u": "https://www.facebook.com/share/r/1FrEesAipa/", "t": "Nâu"}, {"u": "https://www.facebook.com/share/r/1JGqa4bV2b/", "t": "388"}], "Bàn họp văn phòng (Chân Hộp)": [{"u": "https://www.facebook.com/share/r/1CyRkqihQV/", "t": "chân gỗ hộp"}], "Bàn Cụm 4 Có Hộc": [{"u": "https://www.facebook.com/share/r/1JYHop9bRp/", "t": "3 chỗ ngồi"}], "Bàn Cụm 4 Không Hộc": [{"u": "https://www.facebook.com/share/r/1L8K7pxaUv/", "t": "4 chỗ ngồi"}], "Bàn Ăn Căn Hộ": [{"u": "https://www.facebook.com/share/r/1HKjhSKGbc/", "t": "4 Ghế Nệm"}, {"u": "https://www.facebook.com/share/r/18cEHzhvsA/", "t": "4 ghế 7 nan"}, {"u": "https://www.facebook.com/share/r/1A2iLAAZC5/", "t": "d75, 2 ghế nệm"}, {"u": "https://www.facebook.com/share/r/1Gpps8ym3A/", "t": "mặt đá"}, {"u": "https://www.facebook.com/share/r/1MyGXX25Vg/", "t": "4 ghế 7 nan nâu"}, {"u": "https://www.facebook.com/share/r/1AHo2fSoxd/", "t": "nâu m6"}, {"u": "https://www.facebook.com/share/r/1ENfnWWifL/", "t": "d60 2 ghế nệm nâu"}, {"u": "https://www.facebook.com/share/r/18zWm2gKjT/", "t": "d60 2 ghế vàng"}, {"u": "https://www.facebook.com/share/r/1ALjEBMjGM/", "t": "d75 2 ghế mango"}], "Bàn Ăn Nhập Khẩu": [{"u": "https://www.facebook.com/share/r/1ARhCZaQcV/", "t": "4 ghế chân côn I"}, {"u": "https://www.facebook.com/share/r/14gnjMUMDpy/", "t": "D80 2 ghế, đá trắng"}, {"u": "https://www.facebook.com/share/r/1A2B81qL1z/", "t": "D80 2 ghế, đá đen"}, {"u": "https://www.facebook.com/share/r/1JgPgwXBdE/", "t": "4 ghế mặt xám"}, {"u": "https://www.facebook.com/share/r/1EEC9nu6jP/", "t": "6 ghế mặt xám"}, {"u": "https://www.facebook.com/share/r/1HMoT9jWFn/", "t": "4 ghế chân X"}], "Bàn Trang điểm bẹt": [{"u": "https://www.facebook.com/share/r/1K8qKehEE4/", "t": ""}, {"u": "https://www.facebook.com/share/r/1DcwiDQkF1/", "t": ""}], "Bàn Trang điểm cao": [{"u": "https://www.facebook.com/share/r/1dD9Z6ke5u/", "t": "Nhựa"}, {"u": "https://www.facebook.com/share/r/1FPye6EHbu/", "t": "Điện Tủ"}, {"u": "https://www.facebook.com/share/r/1F8rSySAs9/", "t": "điện Tủ Xám"}, {"u": "https://www.facebook.com/share/r/1DMyA6oqea/", "t": "Gỗ Nâu"}, {"u": "https://www.facebook.com/reel/2186154985502075", "t": "Điện tử"}], "Bàn Ghế Xếp Camping": [{"u": "https://www.facebook.com/share/r/1FQPhT7BNi/", "t": ""}], "Bàn Sofa": [{"u": "https://www.facebook.com/share/r/14yBCdLVmYh/", "t": "oval"}, {"u": "https://www.facebook.com/share/r/1ERdQZr1Ba/", "t": "Kim Cương"}], "Bàn Gỗ Hình Chữ Nhất Café": [{"u": "https://www.facebook.com/share/r/1Z96KmzeHo/", "t": "Bộ bàn ghế Lotte"}], "Bàn Gỗ Café Tròn": [{"u": "https://www.facebook.com/share/r/19EpDtcgqL/", "t": ""}, {"u": "https://www.facebook.com/share/r/1EfHWXrWmS/", "t": ""}, {"u": "https://www.facebook.com/share/r/1JidqPufSR/", "t": "Vuông"}], "Ghế Xoay Văn Phòng": [{"u": "https://www.facebook.com/share/r/1EGjSDcV4s/", "t": "Có Tựa Đầu"}, {"u": "https://www.facebook.com/reel/1619240339274294", "t": "Không Tựa Đầu"}, {"u": "https://www.facebook.com/share/r/1CCF9TdJGx/", "t": "Chân Nhựa có tựa"}, {"u": "https://www.facebook.com/share/r/1ADGnF4wh8/", "t": "L1"}, {"u": "https://www.facebook.com/share/r/1Qb1zgbg7H/", "t": "Xoay tựa đầu"}, {"u": "https://www.facebook.com/share/r/1TQHuGDCfW/", "t": "xoay l2"}, {"u": "https://www.facebook.com/share/v/1D2mVR6Vie/", "t": "Lưng lưới"}, {"u": "https://www.facebook.com/share/r/1HZq65xAYr/", "t": "Chân Nhựa k tựa"}], "Ghế Chân Qùy": [{"u": "https://www.facebook.com/share/r/1CkPRn11gb/", "t": "Da Nhân Viên"}, {"u": "https://www.facebook.com/share/r/1Ex2kEA5a5/", "t": "Chéo"}, {"u": "https://www.facebook.com/share/r/1KHiH9cx4g/", "t": "Da"}, {"u": "https://www.facebook.com/share/r/1dh9ebo81o/", "t": "K tay vịn"}], "Ghế Công Thái Học": [{"u": "https://www.facebook.com/share/r/1K1FhfZmH3/", "t": "LS902 Đen"}, {"u": "https://www.facebook.com/share/r/1FVY6YpkvR/", "t": "LS901 Đen"}, {"u": "https://www.facebook.com/share/r/1K28KDcyc4/", "t": "LS903"}, {"u": "https://www.facebook.com/share/r/1AHUtTnC8g/", "t": "ghế 04"}, {"u": "https://www.facebook.com/share/r/1AAEQkbuXG/", "t": "LS902 Xám"}, {"u": "https://www.facebook.com/share/r/19vjNDqjXQ/", "t": "ls904 đen"}, {"u": "https://www.facebook.com/share/r/1FU6yGuVnA/", "t": "818 đen"}, {"u": "https://www.facebook.com/share/r/1AbqhDSKrN/", "t": "419 đen"}, {"u": "https://www.facebook.com/reel/1344041743913669", "t": "04 xám"}, {"u": "https://www.facebook.com/share/r/1BTKTt4L3Y/", "t": "04 hồng"}, {"u": "https://www.facebook.com/share/r/1PVX3ADsdW/", "t": "818 trắng đen"}], "Ghế Gaming": [{"u": "https://www.facebook.com/share/r/1F8MvmT12k/", "t": "Den"}, {"u": "https://www.facebook.com/share/r/14zf6wBhEBS/", "t": "Hồng"}, {"u": "https://www.facebook.com/share/r/1AhCfe2R8K/", "t": "Đen"}, {"u": "https://www.facebook.com/share/r/194PBJXctL/", "t": ""}], "Ghế gấp gọn liền bàn": [{"u": "https://www.facebook.com/share/r/1QK7TGtu2J/", "t": ""}], "Ghế gấp gọn không bàn": [{"u": "https://www.facebook.com/share/r/1FK2QBfPBN/", "t": ""}], "Ghế giám đốc": [{"u": "https://www.facebook.com/share/r/1PCgsQmUQg/", "t": "Ghế xoay da"}, {"u": "https://www.facebook.com/share/r/1JT5e9Wd3D/", "t": ""}], "Ghế gấp Décor": [{"u": "https://www.facebook.com/share/r/1FZH9DXDvJ/", "t": ""}], "Ghế Ăn căn Hộ": [{"u": "https://www.facebook.com/share/r/19hXjNDM5u/", "t": ""}, {"u": "https://www.facebook.com/share/r/1GFQopz657/", "t": ""}, {"u": "https://www.facebook.com/share/r/1GbucrTBd2/", "t": ""}, {"u": "https://www.facebook.com/share/r/1REccTcgMx/", "t": "7 nan nâu"}, {"u": "https://www.facebook.com/share/r/18xKoG8UrV/", "t": "7 nan vàng"}, {"u": "https://www.facebook.com/share/r/1JQXuHLrd8/", "t": "mang gô nâu"}], "Ghế Tatami": [{"u": "https://www.facebook.com/share/r/1559LddBSCz/", "t": ""}, {"u": "https://www.facebook.com/share/r/1Drenf57V1/", "t": "xám"}], "Ghế Nhựa": [{"u": "https://www.facebook.com/share/r/1JhjmysPFg/", "t": ""}], "Ghế Lotte": [{"u": "https://www.facebook.com/share/r/1JbShqLBPk/", "t": "Ghế lotte"}, {"u": "https://www.facebook.com/reel/679675668471972", "t": ""}, {"u": "https://www.facebook.com/share/r/1EY37v9CCU/", "t": ""}], "Kệ đồ dùng (Gỗ dày 12li)": [{"u": "https://www.facebook.com/share/r/1GfyFHpgFZ/", "t": ""}, {"u": "https://www.facebook.com/share/r/1GPFNFHj4r/", "t": ""}, {"u": "https://www.facebook.com/share/r/1D6DHx4S1x/", "t": "4 tầng"}], "Kệ đồ dùng (Gỗ dày 17li)": [{"u": "https://www.facebook.com/share/r/1GfyFHpgFZ/", "t": ""}], "Kệ Nhà Bếp": [{"u": "https://www.facebook.com/share/r/1TaRhoxkDB/", "t": "1 bên"}], "Kệ TIVI": [{"u": "https://www.facebook.com/share/r/1AmWV6Thui/", "t": ""}, {"u": "https://www.facebook.com/share/r/1AGqS7jrQM/", "t": ""}], "Kệ Giày Dép (Gỗ Tự Nhiên)": [{"u": "https://www.facebook.com/share/r/1EVP5oWpGB/", "t": ""}], "Tủ Giày Nhựa-ecoimi": [{"u": "https://www.facebook.com/share/r/1ADeedAve5/", "t": "4 cánh"}, {"u": "https://www.facebook.com/share/r/18vVZC3G1n/", "t": "4 cánh"}, {"u": "https://www.facebook.com/share/r/151HsNEPJM5/", "t": "3 cánh"}, {"u": "https://www.facebook.com/share/r/1LQQSHwELb/", "t": "2 cánh"}], "Tủ Quần Aó": [{"u": "https://www.facebook.com/share/r/1AJbarwFf2/", "t": "2 cánh kệ Nâu"}, {"u": "https://www.facebook.com/share/r/1ERKCiuymF/", "t": "4 cánh trắng"}, {"u": "https://www.facebook.com/share/r/1FXkykY8FG/", "t": "2 cánh xám"}, {"u": "https://www.facebook.com/share/r/1LbiNg3gEj/", "t": "2 cánh kệ trắng"}, {"u": "https://www.facebook.com/share/r/1FWr1xU8jA/", "t": "2 cánh kệ ghi"}, {"u": "https://www.facebook.com/share/r/1CiDjRoeb6/", "t": "3 cánh xám"}, {"u": "https://www.facebook.com/share/r/1GGDAW7XPT/", "t": "2 cánh lùa nâu"}, {"u": "https://www.facebook.com/share/r/1AQknvNxT9/", "t": "3 cánh kệ"}], "Tủ Trẻ Em": [{"u": "https://www.facebook.com/share/r/1eTwdNEeCY/", "t": ""}, {"u": "https://www.facebook.com/share/r/1G8y9cUJHN/", "t": ""}, {"u": "https://www.facebook.com/share/r/1LQumHwfgQ/", "t": ""}, {"u": "https://www.facebook.com/share/r/152HH9GV2jA/", "t": ""}, {"u": "https://www.facebook.com/share/r/1JP8BRzZiZ/", "t": ""}], "Tủ Hồ Sơ 3 Ngăn": [{"u": "https://www.facebook.com/share/r/14z3bRjneQF/", "t": "Loi xanh"}, {"u": "https://www.facebook.com/share/r/1AMokJSns1/", "t": ""}], "Tủ Gỗ Hồ Sơ VP": [{"u": "https://www.facebook.com/share/r/1AdRaJqaEa/", "t": "3 cánh 388"}, {"u": "https://www.facebook.com/share/r/1A1Qqx7gBX/", "t": "3 cánh"}, {"u": "https://www.facebook.com/share/r/1GZ4C34aBe/", "t": "2 cánh nâu"}, {"u": "https://www.facebook.com/share/r/1HqZcrGnGF/", "t": "2 cánh trắng"}, {"u": "https://www.facebook.com/share/r/1F147RAvME/", "t": "2 cánh vàng"}], "Sofa": [{"u": "https://www.facebook.com/share/r/1ANC3MSMWE/", "t": "Bộ Sofa da đen"}, {"u": "https://www.facebook.com/share/r/1Kdy7MaX3B/", "t": "Bộ Sofa da nâu"}, {"u": "https://www.facebook.com/share/r/1QpDYm4YXB/", "t": "Da Xám"}, {"u": "https://www.facebook.com/share/r/1Eikk3rDkQ/", "t": "da xám có tay vịn"}, {"u": "https://www.facebook.com/share/r/1A5crd7xok/", "t": "da xám bàn oval"}, {"u": "https://www.facebook.com/share/r/1A8UdTKv7L/", "t": "có tay vịn bàn oval"}], "Giuong Gỗ Công Nghiệp": [{"u": "https://www.facebook.com/share/r/1DQ4k92yd8/", "t": "Màu Trắng"}, {"u": "https://www.facebook.com/share/r/19tJGdomHH/", "t": "Màu 388"}, {"u": "https://www.facebook.com/share/r/1HWna8x4Ec/", "t": "Màu 61"}, {"u": "https://www.facebook.com/share/r/1R9rmy3F7m/", "t": "Nâu"}, {"u": "https://www.facebook.com/share/r/1L7Qy2Pthw/", "t": ""}], "Giuong Ballet Gỗ Thông": [{"u": "https://www.facebook.com/share/r/1Fh5vitSU5/", "t": ""}, {"u": "https://www.facebook.com/share/r/1L6D6qJzib/", "t": "Thông bo viền"}], "Giuong Ballet Gỗ Quế": [{"u": "https://www.facebook.com/share/r/1LCTUXoTUJ/", "t": "K Chân K đầu"}, {"u": "https://www.facebook.com/share/r/1AE8eCyAkP/", "t": "Có Chân Có Đầu"}, {"u": "https://www.facebook.com/share/r/1A5R4PzJrF/", "t": "Có Chân k đầu"}, {"u": "https://www.facebook.com/share/r/1FfjrK3WVQ/", "t": "Kho"}], "Nệm Lò Xo WinDy": [{"u": "https://www.facebook.com/share/r/1DrrepXqxg/", "t": ""}], "Nệm Bông Ép Korea": [{"u": "https://www.facebook.com/share/r/1EdQ59BLd5/", "t": ""}], "Nệm Cao Su Non Thắng Lợi": [{"u": "https://www.facebook.com/share/r/1DoJ9nzFRE/", "t": ""}], "Nệm Cao su non America": [{"u": "https://www.facebook.com/share/r/1ACwLToHdp/", "t": "america"}, {"u": "https://www.facebook.com/share/r/18GucFp39o/", "t": "pnp"}, {"u": "https://www.facebook.com/share/r/1ASA5bu2Xv/", "t": ""}], "Quầy Thu Ngân": [{"u": "https://www.facebook.com/share/r/1eU53UhoJg/", "t": "2 ngắn kéo"}, {"u": "https://www.facebook.com/share/r/197Tt3gZjQ/", "t": "1 ngắn kéo"}, {"u": "https://www.facebook.com/share/r/18WLHi15qD/", "t": "1 nk màu vàng"}]};
const isLink=u=>/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(u);
const vkey=(sp,u)=>sp+"|"+u;                         // cat.vids: "sản phẩm|link" -> {t,at} là link tự thêm, {del:1,at} là link có sẵn đã xóa
function vids(sp){
  const own=cat.vids||{},base=Object.prototype.hasOwnProperty.call(VLINK,sp)?VLINK[sp]:[],p=sp+"|";
  const l=base.filter(v=>isLink(v.u)&&!(own[vkey(sp,v.u)]||{}).del);
  const add=Object.keys(own).filter(k=>k.startsWith(p)&&!own[k].del&&isLink(k.slice(p.length))).map(k=>({u:k.slice(p.length),t:own[k].t||"",at:N(own[k].at),own:true})).filter(v=>!l.some(x=>x.u===v.u)).sort((a,b)=>a.at-b.at);
  return [...l,...add];
}
// so link trùng: bỏ www/m., dấu / cuối và phần theo dõi phía sau
function vnorm(u){try{const x=new URL(u),q=["v","id","story_fbid","fbid"].map(k=>x.searchParams.get(k)?k+"="+x.searchParams.get(k):"").join("");return x.hostname.replace(/^(www|m|web|mbasic)\./,"")+x.pathname.replace(/\/+$/,"")+"?"+q}catch(e){return u}}
function vdup(sp,u){const n=vnorm(u),out=[];for(const o of new Set([...Object.keys(VLINK),...Object.keys(cat.vids||{}).map(k=>k.slice(0,k.lastIndexOf("|https://")))]))if(o!==sp&&vids(o).some(v=>vnorm(v.u)===n))out.push(o);return out}
const VSITE=[[/tiktok\.com$/,"TikTok"],[/(youtube\.com|youtu\.be)$/,"YouTube"],[/(facebook\.com|fb\.watch)$/,"Facebook"],[/(drive|photos|docs)\.google\.com$|photos\.app\.goo\.gl$/,"Google"],[/zalo\.me$/,"Zalo"]];
const vsite=u=>{try{const h=new URL(u).hostname;return (VSITE.find(x=>x[0].test(h))||[0,h.replace(/^www\./,"")])[1]}catch(e){return "Link"}};
function vidBtn(sp){const n=vids(sp).length;return `<button class="vb${n?"":" no"}" data-act="vid" data-sp="${esc(sp)}" aria-label="Video thực tế ${esc(sp)}${n?", "+n+" link":", chưa có link"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>${n||""}</button>`}
let vidSp="",vidEdit=false;
function openVid(sp){vidSp=sp;setVidEdit(false);$("#vid").hidden=false}
function setVidEdit(on){vidEdit=on;$("#vid").classList.toggle("top",on);$("#vid-form").hidden=!on;$("#vid-add").textContent=on?"Xong":"+ Thêm link";$("#vid-u").value=$("#vid-t").value="";vidMsg("");vidArm="";renderVid()}
function vidMsg(t,ok){const m=$("#vid-msg");m.textContent=t;m.style.color=ok?"var(--good)":"var(--bad)"}
function renderVid(){
  const l=vids(vidSp);$("#vid-title").textContent=vidSp;
  $("#vid-list").innerHTML=l.length?l.map((v,i)=>{const d=vdup(vidSp,v.u);return `<div class="vrow"><a href="${esc(v.u)}" target="_blank" rel="noopener noreferrer"><b>${esc(v.t||"Video "+(i+1))}</b><span>${esc(vsite(v.u))} · ${esc(v.u.replace(/^https:\/\/(www\.)?/,""))}</span>${d.length?`<em>Trùng với: ${esc(d.join(", "))}</em>`:""}</a>${vidEdit?`<button class="btn danger" data-act="vid-del" data-u="${esc(v.u)}">Xóa</button>`:`<button class="btn primary" data-act="vid-copy" data-u="${esc(v.u)}">Sao chép</button>`}</div>`}).join(""):`<div class="empty">Chưa có link video cho sản phẩm này. Bấm “+ Thêm link” để thêm.</div>`;
}
function saveVids(o){cat.vids=o;cat.updatedAt=Date.now();persist("catalog");renderVid();renderPlist()}
let vidArm="";
function addVid(){
  const raw=$("#vid-u").value.trim(),m=raw.match(/https?:\/\/[^\s|"'<>]+/);
  if(!m)return vidMsg("Hãy dán link bắt đầu bằng https://");
  const u=m[0].replace(/^http:/,"https:"),t=($("#vid-t").value.trim()||raw.slice(0,m.index).replace(/[\s:|–-]+$/,"").trim()).slice(0,80);
  if(!isLink(u))return vidMsg("Link chưa đúng, hãy sao chép lại.");
  if(vids(vidSp).some(v=>vnorm(v.u)===vnorm(u)))return vidMsg("Link này đã có trong sản phẩm này rồi.");
  const d=vdup(vidSp,u);if(d.length&&vidArm!==u){vidArm=u;return vidMsg("Link này đang có ở: "+d.join(", ")+". Bấm Thêm lần nữa nếu vẫn muốn dùng.")}
  vidArm="";$("#vid-u").value=$("#vid-t").value="";
  saveVids({...(cat.vids||{}),[vkey(vidSp,u)]:{t,at:Date.now()}});vidMsg("✓ Đã thêm",true);
}
function delVid(b){
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Chắc chưa?";setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent="Xóa"}},3000);return}
  const k=vkey(vidSp,b.dataset.u),o={...(cat.vids||{})};
  if((Object.prototype.hasOwnProperty.call(VLINK,vidSp)?VLINK[vidSp]:[]).some(v=>v.u===b.dataset.u))o[k]={del:1,at:Date.now()};else delete o[k];
  saveVids(o);vidMsg("✓ Đã xóa",true);
}
function closeVid(){$("#vid").hidden=true}
async function copyVid(b){
  const u=b.dataset.u;let ok=false;
  try{await window.sbhChep(u);ok=true}catch(e){const t=document.createElement("textarea");t.value=u;t.readOnly=true;t.style.cssText="position:fixed;opacity:0";$("#vid").append(t);t.select();try{ok=document.execCommand("copy")}catch(x){}t.remove()}
  b.textContent=ok?"✓ Đã chép":"Chưa chép được";clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent="Sao chép"},2000);
}
$("#vid").addEventListener("click",e=>{if(e.target.id==="vid"&&!vidEdit)closeVid()});
$("#vid-form").addEventListener("submit",e=>{e.preventDefault();addVid()});
function renderPlist(){
  const q=norm($("#q").value.trim());
  const build=cat=>{
    let html="",n=0;const one=!!cat&&!q&&(catCounts().get(cat)||0)===1;
    for(const [sp,list] of groups()){
      if(cat&&catOf(sp)!==cat)continue;
      let specs=list,open=openSp===sp||one;
      if(q){const spHit=norm(sp).includes(q);specs=spHit?list:list.filter(it=>norm(it.qc).includes(q)||norm(sp+" "+it.qc).includes(q));if(!specs.length)continue;open=open||!spHit||specs.length<=4}
      n++;
      html+=`<div class="prod${open?" open":""}"><div class="ph"><button class="pt" data-act="toggle-sp" data-sp="${esc(sp)}" aria-expanded="${open}"><span class="n"><span class="pi">${ico(catOf(sp))}</span><span>${sttHtml(sp)}${esc(sp)}</span></span></button>${vidBtn(sp)}<button class="pc" data-act="toggle-sp" data-sp="${esc(sp)}" tabindex="-1" aria-hidden="true">${list.length} quy cách ${open?"▴":"▾"}</button></div>${open?`<div class="specs">${specs.map(specRow).join("")}</div>`:""}</div>`;
    }
    return {html,n};
  };
  let r=build(curCat),note="";
  if(q&&curCat&&!r.n){r=build(null);if(r.n)note=`<div class="small muted" style="padding:10px 14px">Không có trong nhóm ${esc(CATLABEL.get(curCat))} – đang hiện kết quả ở mọi nhóm.</div>`}
  $("#plist").innerHTML=r.n?note+r.html:q?`<div class="empty">Không tìm thấy “${esc($("#q").value)}”. Thêm sản phẩm mới ở mục Xuất & giá.</div>`:`<div class="empty">Nhóm này chưa có sản phẩm.</div>`;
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
    $("#f-sl").value=s.sl;$("#f-gb").value=s.gbtt!=null?s.gbtt:s.gb;$("#f-gt").value=s.gt||"";$("#f-note").value=s.note||"";setKh(s.kh||"");setKho(s.kho);
    $("#f-save").textContent="Lưu thay đổi";$("#f-del").hidden=false;
  }else{
    const it=findItem(sp,opts.qc);const p=priceAt(it,opts.date);
    $("#f-sl").value=1;$("#f-gb").value=p.gb;$("#f-gt").value="";$("#f-note").value="";setKh("moi");setKho("Nhi");
    $("#f-save").textContent="Thêm vào ngày";$("#f-del").hidden=true;
  }
  $("#f-del").textContent="Xóa món này";$("#f-err").textContent="";
  $("#sheet").hidden=false;updatePreview();
}
function closeSheet(){$("#sheet").hidden=true;edit=null}
function sheetBase(){
  // catalog prices to use for this sale (kept from the original entry when editing the same spec)
  const qc=$("#f-qc").value,date=$("#f-date").value||curDate;
  if(edit.mode==="edit"){const s=(days[edit.date].sales||[]).find(x=>x.id===edit.id);if(s&&s.qc===qc&&edit.date===date)return {gn:s.gn,gb:s.gb}}
  const it=findItem(edit.sp,qc);return it?priceAt(it,date):{gn:0,gb:0};
}
function updatePreview(){
  if(!edit)return;setShImg();const b=sheetBase();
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
  const sale={id:edit.mode==="edit"?edit.id:uid(),sp:edit.sp,qc,sl,gn:b.gn,gb:b.gb,gbtt:gb!==b.gb?gb:null,gt,note:$("#f-note").value.trim(),kh:curKh||null,kho:$("#f-kho").value,t:Date.now()};
  const touched=new Set([date]);
  if(edit.mode==="edit"){const old=days[edit.date];old.sales=old.sales.filter(x=>x.id!==edit.id);old.updatedAt=Date.now();touched.add(edit.date)}
  if(!days[date])days[date]={sales:[],note:"",updatedAt:0};
  days[date].sales=[...days[date].sales,sale];days[date].updatedAt=Date.now();
  for(const d of touched)persist(d);
  const msg=(edit.mode==="edit"?"Đã lưu: ":"Đã thêm: ")+edit.sp+" ×"+fmtN(sl);
  closeSheet();toast(msg);renderAll();
}
function deleteSale(){const date=edit.date,id=edit.id;closeSheet();askDelete(date,id)}

/* ---------- xóa món: mật khẩu 123456, mở khóa 30 phút ---------- */
const DEL_PASS="123456",UNLOCK_MS=30*60*1000;
let unlockUntil=0;try{unlockUntil=Number(localStorage.getItem("sbh.unlockUntil"))||0}catch(e){}
const unlocked=()=>Date.now()<unlockUntil;
let pinTarget=null,lastDeleted=null,lockTimer=null;
function askDelete(date,id){
  if(unlocked()){removeSale(date,id);return}
  pinTarget={date,id};
  const s=((days[date]||{}).sales||[]).find(x=>x.id===id);
  $("#pin-title").textContent=s?`Xóa ${s.sp} – ${s.qc}?`:"Nhập mật khẩu để xóa";
  $("#pin-in").value="";$("#pin-err").textContent="";
  $("#pin").hidden=false;setTimeout(()=>$("#pin-in").focus(),50);
}
function closePin(){$("#pin").hidden=true;pinTarget=null}
function confirmPin(){
  if($("#pin-in").value.replace(/\D/g,"")!==DEL_PASS){$("#pin-err").textContent="Sai mật khẩu, thử lại.";$("#pin-in").value="";$("#pin-in").focus();return}
  unlockUntil=Date.now()+UNLOCK_MS;try{localStorage.setItem("sbh.unlockUntil",String(unlockUntil))}catch(e){}
  const t=pinTarget;closePin();if(t)removeSale(t.date,t.id);
}
function lockNow(){unlockUntil=0;try{localStorage.removeItem("sbh.unlockUntil")}catch(e){}renderLock(true);toast("Đã khóa xóa")}
function removeSale(date,id){
  let d=days[date],idx=d?d.sales.findIndex(x=>x.id===id):-1;
  if(idx<0){for(const k of Object.keys(days)){const j=(days[k].sales||[]).findIndex(x=>x.id===id);if(j>=0){date=k;d=days[k];idx=j;break}}}
  if(idx<0){toast("Không tìm thấy món này – đóng app mở lại rồi thử xóa lần nữa");renderAll();return}
  const _old=N(d.updatedAt);
  const [s]=d.sales.splice(idx,1);d.sales=[...d.sales];d.updatedAt=Math.max(Date.now(),_old+1);persist(date);renderAll();
  const t=$("#toast");t.innerHTML=`<span class="undo"><span>Đã xóa ${esc(s.sp)} ×${fmtN(s.sl)}</span><button data-act="undo-del">Hoàn tác</button></span>`;
  lastDeleted={date,sale:s,idx};t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true;lastDeleted=null},5000);
}
function undoDelete(){
  const u=lastDeleted;if(!u)return;lastDeleted=null;
  if(!days[u.date])days[u.date]={sales:[],note:"",updatedAt:0};
  const arr=[...days[u.date].sales];arr.splice(Math.min(u.idx,arr.length),0,u.sale);days[u.date].sales=arr;days[u.date].updatedAt=Date.now();persist(u.date);
  toast("Đã khôi phục món vừa xóa");renderAll();
}
function renderLock(show){
  const el=$("#lockline");if(!el)return;clearTimeout(lockTimer);
  if(!show){el.hidden=true;return}
  el.hidden=false;
  if(unlocked()){const m=Math.ceil((unlockUntil-Date.now())/60000);
    el.innerHTML=`<span>🔓 Đang mở khóa xóa · còn ${m} phút</span><button data-act="lock-now">Khóa ngay</button>`;
    lockTimer=setTimeout(()=>renderLock(true),Math.min(60000,unlockUntil-Date.now()+50));}
  else el.innerHTML=`<span>🔒 Chạm biểu tượng thùng rác để xóa món nhập nhầm (cần mật khẩu)</span>`;
}

/* ---------- TỔNG KẾT NGÀY ---------- */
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
  renderLock(list.length>0);
  renderVon(list);
  $("#sales").innerHTML=list.length?list.slice().reverse().map(s=>{const c=calc(s);return `<div class="sale"><button class="sale-main" data-act="edit-sale" data-id="${esc(s.id)}"><div class="main"><div class="t">${esc(s.sp)}</div><div class="s">${esc(s.qc)} · ${fmtN(s.sl)} cái × ${fmtK(c.price)}${s.gbtt!=null?' <span class="tag">giá khác</span>':""}${s.kh==="cu"?' <span class="tag">Khách cũ</span>':s.kh==="moi"?' <span class="tag kh-moi">Khách mới</span>':""}</div><div class="s">${s.kho?`Kho ${esc(s.kho)} · `:""}vốn ${vnd(c.von)}${c.gt?" · giảm "+vnd(c.gt):""}${s.note?" · "+esc(s.note):""}</div></div><div class="amt num"><b>${vnd(c.dt)}</b><span class="small" style="color:${c.lai<0?"var(--bad)":"var(--good)"}">lãi ${vnd(c.lai)}</span></div></button><button class="sale-del" data-act="del-sale" data-id="${esc(s.id)}" aria-label="Xóa ${esc(s.sp)} ${esc(s.qc)}"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button></div>`}).join("")
    :`<div class="empty">Chưa có món nào ngày này.<br><a href="#ban">Bấm Bán hàng để thêm</a></div>`;
}
let noteTimer=null,noteDirty=false,noteDate=null;
function saveNote(){
  clearTimeout(noteTimer);noteTimer=null;
  if(!noteDirty||!noteDate)return;
  noteDirty=false;
  const v=$("#day-note").value,dt=noteDate;const d=days[dt];
  if((d?d.note||"":"")===v)return;
  if(!days[dt])days[dt]={sales:[],note:"",updatedAt:0};
  days[dt].note=v;days[dt].updatedAt=Date.now();persist(dt);$("#note-st").textContent="Đã lưu ghi chú";
}

/* ---------- GHI ĐƠN GIAO: soạn đơn gửi shiper, lưu theo ngày trong days[ngày].ship ---------- */
const KHO=["Nhi","Lê Thạch","Đoàn Hữu Trưng","Hoàng Văn Thái","Trần Cao Vân","Bắc Sơn","Tú Quỳ","Phan Thị Nể","Nhà Con"];
const donNew=()=>({id:"",date:"",n:"",items:[{sl:1,ten:"",ps:[]}],kh:"moi",kho:"",dc:"",map:"",sdt:"",thu:"",note:"",done:0,doneDay:""});
let donAsk="",lastDone=null,donOpen=-1,don=donNew(),donCat="",donDel="",donDelT=null;
try{const o=JSON.parse(lsGet("sbh.don")||"null");if(o&&Array.isArray(o.items))don={...donNew(),...o,items:donLines(o.items,o.picks)};delete don.picks}catch(e){}
/* gõ "2 ghế đen" vào ô tên thì tách số 2 sang ô số lượng */
function tach(x){const m=String(x.ten||"").match(/^\s*(\d{1,3})\s+(\D[\s\S]*)$/);return m&&+m[1]>0?{sl:+m[1],ten:m[2]}:{sl:x.sl,ten:x.ten}}
/* mỗi dòng: sl = số lượng, ten = chữ gửi shiper, ps = sản phẩm trong danh mục của dòng đó để ghi doanh thu */
function donLines(l,more){
  const r=(l||[]).map(x=>{const p=tach({sl:x.sl,ten:x.auto?"":x.ten||""});return {sl:p.sl||1,ten:p.ten,ps:x.ps||[]}});if(!r.length)r.push({sl:1,ten:"",ps:[]});
  (more||[]).forEach((p,i)=>r[Math.min(i,r.length-1)].ps.push(p));return r;
}
function saleAt(id){for(const d of Object.keys(days)){const s=(days[d].sales||[]).find(x=>x.id===id);if(s)return {d,s}}return null}
const alive=l=>(l||[]).filter(p=>!p.sid||saleAt(p.sid));        // món đã ghi doanh thu mà bị xóa ở Tổng kết thì bỏ qua
const donPicks=()=>don.items.flatMap(x=>alive(x.ps));
const pickTen=p=>one(p.sp+(/^\(không ghi/.test(p.qc)?"":" "+p.qc));
const donItemsOut=()=>don.items.map(x=>{const v=tach(x),t=one(v.ten),l=alive(x.ps);return t?{sl:N(v.sl),ten:t,ps:l}:l.length?{ten:l.map((p,i)=>(i?fmtK(N(p.sl)||1)+" ":"")+pickTen(p)).join(" + "),sl:N(l[0].sl)||1,auto:1,ps:l}:null}).filter(Boolean);
const donDraft=()=>lsSet("sbh.don",JSON.stringify(don));
/* đơn đã lưu: done=0 là đang giao; done>0 là đã thu tiền, sản phẩm (ps) lúc đó mới thành món bán (sid) ở ngày doneDay */
function donNorm(o){
  const P=p=>{if(!p.sid)return p;const x=saleAt(p.sid);return x&&{sid:p.sid,sp:x.s.sp,qc:x.s.qc,sl:x.s.sl,gia:x.s.gbtt!=null?x.s.gbtt:x.s.gb}};
  const its=(o.items||[]).map(x=>({...x,ps:(x.ps||(x.sids||[]).map(s=>({sid:s}))).map(P).filter(Boolean)})),had=new Set((o.items||[]).flatMap(x=>x.sids||(x.ps||[]).map(p=>p.sid)));
  const more=(o.sids||[]).filter(s=>!had.has(s)).map(s=>P({sid:s})).filter(Boolean);if(more.length&&its.length)its[its.length-1].ps.push(...more);
  const {sids,...r}=o;return {...r,items:its.map(({sids,...x})=>x),done:o.done||((sids||[]).length?o.t:0)};
}
const shipOf=d=>((days[d]||{}).ship||[]).map(donNorm).sort((a,b)=>N(a.n)-N(b.n)||N(a.t)-N(b.t));
function shipAt(id){for(const d of Object.keys(days)){if(((days[d]||{}).ship||[]).some(x=>x.id===id))return {d,o:shipOf(d).find(x=>x.id===id)}}return null}
const shipWait=()=>Object.keys(days).filter(d=>d<curDate&&(days[d].ship||[]).length).sort().flatMap(d=>shipOf(d).filter(o=>!o.done).map(o=>({d,o})));
function shipPut(d,o){if(!days[d])days[d]={sales:[],note:"",updatedAt:0};days[d].ship=[...(days[d].ship||[]).filter(x=>x.id!==o.id),o]}
function dayPut(list){const now=Date.now();for(const x of new Set(list)){days[x].updatedAt=Math.max(now,N(days[x].updatedAt)+1);persist(x)}}
function saleNew(p,kh,d,kho){const it=findItem(p.sp,p.qc),gia=N(p.gia),pr=it?priceAt(it,d):{gn:0,gb:gia};return {id:p.sid,sp:p.sp,qc:p.qc,sl:N(p.sl),gn:pr.gn,gb:pr.gb,gbtt:gia!==N(pr.gb)?gia:null,gt:0,note:"",kh:kh||null,...(kho?{kho}:{}),t:Date.now()}}
const donDate=()=>don.id?don.date:curDate;
const one=s=>String(s??"").replace(/\s+/g," ").trim();
function donThu(v){                                      // 500 → 500k; 500000 → 500k; có chữ thì giữ nguyên
  const s=one(v);if(!s)return "";if(!/^[\d.,\s]+$/.test(s))return s;
  let n=Number(s.replace(/[.,\s](?=\d{3}(?!\d))/g,"").replace(",","."));if(!Number.isFinite(n))return s;
  if(n===0)return "0đ (không thu)";if(n>=50000)n/=1000;return fmtK(n)+"k";
}
function donText(o){
  const it=(o.items||[]).filter(x=>one(x.ten)).map(x=>(x.sl?fmtK(x.sl)+" ":"")+one(x.ten)).join(" + "),L=[`Thông tin đơn ${one(o.n)}: ${it}`];
  if(o.kho)L.push("- Nhận tại kho "+o.kho);
  if(one(o.dc)||one(o.map))L.push("- Giao cho khách tại: "+(one(o.dc)||"theo định vị"));
  if(one(o.map))L.push("- Định vị: "+one(o.map));
  if(one(o.sdt))L.push("- Sđt: "+one(o.sdt));
  if(donThu(o.thu))L.push("- Thu tiền: "+donThu(o.thu));
  if(String(o.note||"").trim())L.push("- "+String(o.note).trim());
  return L.join("\n");
}
function donFill(){                                      // đưa đơn đang soạn lên ô nhập
  if(!don.n&&!don.id){don.n=String(Math.max(0,...shipOf(curDate).map(x=>N(x.n)))+1);don.auto=1}
  for(const i of document.querySelectorAll("#v-don [data-df]"))i.value=don[i.dataset.df]||"";
  donItems();donKho();donPrev();
}
function donItems(){
  const w=$("#don-pickw"),f=$("#v-don .dform");w.hidden=true;f.append(w);
  $("#don-items").innerHTML=don.items.map((x,i)=>{const n=alive(x.ps).length;return `<div class="ditem"><input class="field num dsl" data-ds="${i}" type="number" inputmode="numeric" min="1" step="1" value="${esc(x.sl)}" aria-label="Số lượng món ${i+1}"><div class="dtx"><textarea class="field" rows="1" data-di="${i}" enterkeyhint="next" aria-label="Món ${i+1}" placeholder="${i?"Món tiếp theo…":"Ví dụ: bàn chữ K trắng"}">${esc(x.ten)}</textarea>${don.items.length>1?`<button class="dx" data-act="don-rm" data-i="${i}" aria-label="Bỏ món ${i+1}">✕</button>`:""}</div><button class="drv${n?" on":""}" type="button" data-act="don-rev" data-i="${i}" aria-expanded="${donOpen===i}" aria-label="Chọn sản phẩm ghi doanh thu cho món ${i+1}"><b>${n?"✓":"+"}</b>Doanh thu</button></div><div class="dps" data-ps="${i}"></div>`}).join("");
  for(const t of document.querySelectorAll("#don-items textarea"))donGrow(t);
  donPicksView();
  if(donOpen>=0&&don.items[donOpen]){w.hidden=false;$(`#don-items [data-ps="${donOpen}"]`).after(w)}
}
function donSl(i,v){                                     // đổi số lượng món thì số lượng ghi doanh thu đổi theo
  const x=don.items[i],old=N(x.sl);x.sl=v;
  x.ps.forEach((p,j)=>{if(x.ps.length===1||N(p.sl)===old){p.sl=v;const e=$(`#don-items [data-dp="${i}"][data-j="${j}"][data-k="sl"]`);if(e)e.value=v}});donSum();
}
function donGrow(t){t.style.height="auto";if(t.scrollHeight)t.style.height=t.scrollHeight+2+"px"}
function donPicksView(){
  don.items.forEach((x,i)=>{$(`#don-items [data-ps="${i}"]`).innerHTML=(x.ps||[]).map((p,j)=>p.sid&&!saleAt(p.sid)?"":`<div class="dpick"><div class="row between"><span><b>${esc(p.sp)}</b><br><span class="small muted">${esc(p.qc)}</span></span><button class="icon-btn" data-act="don-prm" data-i="${i}" data-j="${j}" aria-label="Bỏ ${esc(p.sp)} khỏi doanh thu">✕</button></div><div class="grid2"><label class="lab">Số lượng<input class="field num" data-dp="${i}" data-j="${j}" data-k="sl" type="number" inputmode="numeric" min="1" step="1" value="${esc(p.sl)}"></label><label class="lab">Giá bán (nghìn đồng)<input class="field num" data-dp="${i}" data-j="${j}" data-k="gia" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.gia)}"></label></div></div>`).join("")});
  $("#don-kh").hidden=!donPicks().length;
  for(const b of document.querySelectorAll("#don-kh button"))b.setAttribute("aria-pressed",String(b.dataset.v===don.kh));
  donSum();
}
function donSum(){const l=donPicks(),e=$("#don-sum");e.hidden=!l.length;e.innerHTML=l.length?`${don.done?"Doanh thu của đơn":"Khi giao xong sẽ ghi vào doanh thu"}: <b class="num">${vnd(l.reduce((t,p)=>t+N(p.sl)*N(p.gia),0))}</b>`:""}
function donKho(){$("#don-kho").innerHTML=KHO.map(k=>`<button type="button" data-act="don-kho" data-v="${esc(k)}" aria-pressed="${don.kho===k}">${esc(k)}</button>`).join("")}
function donPick(){
  const q=norm($("#don-q").value.trim());
  $("#don-cats").innerHTML=CATS.map(([k,l])=>`<button type="button" data-act="don-cat" data-c="${k}" aria-pressed="${donCat===k}">${esc(l)}</button>`).join("");
  const el=$("#don-list");if(!q&&!donCat){el.innerHTML="";el.hidden=true;return}
  const w=q.split(/\s+/),l=items().filter(it=>(!donCat||catOf(it.sp)===donCat)&&(!q||w.every(x=>norm(it.sp+" "+it.qc).includes(x))));
  el.hidden=false;let last="";
  el.innerHTML=l.length?l.map(it=>{const h=it.sp!==last?`<div class="dsp">${sttHtml(it.sp)}${esc(it.sp)}</div>`:"";last=it.sp;return h+`<button type="button" data-act="don-add" data-sp="${esc(it.sp)}" data-qc="${esc(it.qc)}">${esc(it.qc)}<span>+ Chọn</span></button>`}).join(""):`<div class="small muted" style="padding:12px">Không tìm thấy trong danh mục. Bạn cứ gửi shiper trước, chọn sản phẩm sau cũng được.</div>`;
}
function donPrev(){
  const out=donItemsOut(),has=!!out.length;$("#don-prev").textContent=donText({...don,items:out});$("#don-prev-w").hidden=!has;
  const m=[],d=String(don.sdt).replace(/\D/g,"");
  if(d&&!(d.length===10&&d[0]==="0")&&!/^84\d{9}$/.test(d))m.push(`Số điện thoại đang có ${d.length} chữ số, xem lại giúp.`);
  if(one(don.map)&&!/^https?:\/\/\S+$/.test(one(don.map)))m.push("Ô định vị chưa phải là một link, shiper sẽ không bấm được.");
  if(shipOf(donDate()).some(x=>one(x.n)===one(don.n)&&x.id!==don.id))m.push(`Ngày này đã có đơn số ${one(don.n)}.`);
  $("#don-warn").textContent=m.join(" ");$("#don-warn").hidden=!m.length;
  $("#don-ok").textContent=don.id?"Lưu thay đổi":"Lưu đơn";
  $("#don-h").textContent=don.id?`Đang sửa đơn ${one(don.n)} (${viDate(don.date)})`:"Đơn mới";
  $("#don-clear").textContent=don.id?"Hủy sửa":"Xóa trắng";
}
function renderDon(){
  $("#don-date").textContent=viDate(curDate);$("#don-date-in").value=curDate;
  $("#don-date-sub").textContent=curDate===today()?"hôm nay":"không phải hôm nay";
  if(don.auto&&!don.id&&don.day!==curDate+shipOf(curDate).length){don.n="";don.day=curDate+shipOf(curDate).length}
  if(!$("#v-don").contains(document.activeElement)||!/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))donFill();else donPrev();
  if(don.items.some(x=>(x.ps||[]).some(p=>p.sid&&!saleAt(p.sid))))donItems();
  donPick();
  const l=shipOf(curDate),w=shipWait();$("#don-lh").textContent=l.length?`Đơn đã lưu (${l.length})`:"Đơn đã lưu";
  $("#don-saved").innerHTML=l.length?l.map(o=>donCard(o)).join(""):`<div class="empty">Chưa có đơn nào ngày này.</div>`;
  $("#don-wh").hidden=$("#don-wait").hidden=!w.length;$("#don-wh").textContent=`Đơn ngày trước chưa hoàn thành (${w.length})`;
  $("#don-wait").innerHTML=w.map(({d,o})=>donCard(o,d)).join("");
}
function donCard(o,d){
  const id=esc(o.id),ps=o.items.flatMap(x=>x.ps),miss=o.items.filter(x=>!x.ps.length),sum=vnd(ps.reduce((t,p)=>t+N(p.sl)*N(p.gia),0));
  const list=ps.length?`<br><span class="muted">${ps.map(p=>esc(fmtN(p.sl)+" "+p.sp+" – "+p.qc)).join("<br>")}</span>`:"";
  const st=o.done?`<div class="small"><b class="up">✓ Đã hoàn thành${ps.length?" · doanh thu "+sum:""}</b>${o.doneDay&&o.doneDay!==(d||curDate)?` <span class="muted">(ngày ${esc(viDate(o.doneDay))})</span>`:""}${list}</div>`+(ps.length?"":`<button class="btn block" data-act="don-add-rev" data-id="${id}">Chưa vào doanh thu. Chọn sản phẩm</button>`)
    :`<div class="small"><b class="dwait">Đang giao</b> · ${ps.length?"sẽ ghi doanh thu "+sum:"chưa chọn sản phẩm để ghi doanh thu"}${list}</div>`
    +(donAsk===o.id?`<div class="dask"><div>Món <b>${miss.map(x=>esc(one(x.ten))).join(", ")}</b> chưa chọn sản phẩm nên sẽ không được tính doanh thu.</div><button class="btn primary block" data-act="don-add-rev" data-id="${id}">Chọn sản phẩm</button><div class="row"><button class="btn" data-act="don-ask-no" data-id="${id}">Quay lại</button><button class="btn" data-act="don-done" data-force="1" data-id="${id}">Vẫn hoàn thành</button></div></div>`
      :`<button class="btn primary block" data-act="don-done" data-id="${id}">Hoàn thành (đã giao, đã thu tiền)</button>`);
  return `<div class="card dcard">${d?`<div class="small muted">${esc(viDate(d))}</div>`:""}<div class="dtext">${esc(donText(o))}</div>${st}<div class="row"><button class="btn" data-act="don-copy" data-id="${id}">Sao chép</button><button class="btn" data-act="don-edit" data-id="${id}">Sửa</button><button class="btn danger${donDel===o.id?" armed":""}" data-act="don-del" data-id="${id}">${donDel===o.id?"Bấm lần nữa":"Xóa"}</button></div></div>`;
}
function donCopy(t,ok){
  const bad=()=>{const b=$("#don-box");b.value=t;b.hidden=false;b.focus();b.select();toast("Bấm giữ vào ô chữ, chọn Sao chép")};
  $("#don-box").hidden=true;
  try{window.sbhChep(t).then(()=>toast(ok),bad)}catch(e){bad()}
}
function donReset(){don=donNew();donOpen=-1;donCat="";$("#don-q").value="";donDraft();donFill();donPick()}
function donSave(){
  const lines=donItemsOut(),picks=donPicks();
  if(!lines.length){toast("Gõ tên món cần giao");const t=$("#don-items textarea");if(t)t.focus();return}
  if(!one(don.n)){toast("Nhập số thứ tự đơn");$("#don-n").focus();return}
  if(lines.some(x=>!(N(x.sl)>0))||picks.some(p=>!(N(p.sl)>0))){toast("Số lượng phải lớn hơn 0");return}
  if(picks.some(p=>String(p.gia)===""||!(N(p.gia)>=0))){toast("Nhập giá bán của sản phẩm");return}
  const d=donDate(),now=Date.now(),touch=new Set([d]),old=don.id&&shipOf(d).find(x=>x.id===don.id);
  if(!days[d])days[d]={sales:[],note:"",updatedAt:0};
  const done=don.id?N(old?old.done:don.done):0,dd=(old&&old.doneDay)||d;
  for(const p of picks){const sl=N(p.sl),gia=N(p.gia);
    if(p.sid){const x=saleAt(p.sid),s=x.s,cur=s.gbtt!=null?s.gbtt:s.gb,kho=!s.kho||don.kho!==((old&&old.kho)||"")?don.kho||"":s.kho;   // đổi kho của đơn thì món đã ghi doanh thu đổi theo
      if(N(s.sl)===sl&&N(cur)===gia&&(!don.khSet||s.kh===don.kh)&&kho===(s.kho||""))continue;
      const nx={...s,sl,gbtt:gia!==N(s.gb)?gia:null,kh:don.khSet?don.kh:s.kh,kho,t:now};days[x.d].sales=days[x.d].sales.map(y=>y.id===s.id?nx:y);touch.add(x.d)}
    else if(done){p.sid=uid();if(!days[dd])days[dd]={sales:[],note:"",updatedAt:0};days[dd].sales=[...(days[dd].sales||[]),saleNew(p,don.kh,dd,don.kho)];touch.add(dd)}}   // đơn đã hoàn thành, bổ sung sản phẩm sau
  const items=lines.map(x=>({sl:x.sl,ten:x.ten,...(x.auto?{auto:1}:{}),ps:x.ps.map(p=>({...(p.sid?{sid:p.sid}:{}),sp:p.sp,qc:p.qc,sl:N(p.sl),gia:N(p.gia)}))}));
  const o={id:don.id||uid(),n:one(don.n),items,kh:don.kh,kho:don.kho,dc:one(don.dc),map:one(don.map),sdt:one(don.sdt),thu:one(don.thu),note:String(don.note||"").trim(),done,doneDay:done?dd:"",at:(old&&old.at)||now,t:now};
  shipPut(d,o);dayPut(touch);
  if(document.activeElement)document.activeElement.blur();
  $("#don-box").hidden=true;toast(don.id?`Đã lưu thay đổi đơn ${o.n}`:`Đã lưu đơn ${o.n} vào danh sách`);donReset();renderDon();
  (d<curDate&&!done?$("#don-wh"):$("#don-lh")).scrollIntoView({block:"start"});window.scrollBy(0,-76);
}
/* shiper giao xong, thu tiền xong: lúc này mới ghi doanh thu, vào ngày bấm */
function donDone(d,o,force){
  if(o.done)return;
  if(!force&&o.items.some(x=>!x.ps.length)){donAsk=o.id;renderDon();return}
  donAsk="";const day=today(),sids=[];if(!days[day])days[day]={sales:[],note:"",updatedAt:0};
  const items=o.items.map((x,i)=>({...x,ps:x.ps.map((p,j)=>{const q={...p,sid:o.id+"-"+i+"-"+j};if(!saleAt(q.sid)){days[day].sales=[...(days[day].sales||[]),saleNew(q,o.kh,day,o.kho)];sids.push(q.sid)}return q})}));
  shipPut(d,{...o,items,done:Date.now(),doneDay:day,t:Date.now()});dayPut([d,day]);if(don.id===o.id)donReset();renderDon();
  const sum=o.items.flatMap(x=>x.ps).reduce((t,p)=>t+N(p.sl)*N(p.gia),0);
  toast("");const t=$("#toast");t.innerHTML=`<span class="undo"><span>Đơn ${esc(o.n)} hoàn thành${sum?", doanh thu +"+vnd(sum):""}</span><button data-act="don-undo">Hoàn tác</button></span>`;
  lastDone={d,o,day,sids};clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true;lastDone=null},6000);
}
function donUndo(){
  const u=lastDone;if(!u)return;lastDone=null;
  days[u.day].sales=(days[u.day].sales||[]).filter(s=>!u.sids.includes(s.id));shipPut(u.d,{...u.o,t:Date.now()});dayPut([u.d,u.day]);
  toast(`Đơn ${u.o.n} trở lại Đang giao`);renderDon();
}
function donEdit(o,d){
  const k=o.items.flatMap(x=>x.ps).map(p=>p.sid&&saleAt(p.sid)).find(Boolean);
  don={...donNew(),...JSON.parse(JSON.stringify(o)),date:d,items:donLines(JSON.parse(JSON.stringify(o.items))),kh:(k&&k.s.kh)||o.kh||"moi"};
  donOpen=-1;donAsk="";donDraft();donFill();
}
/* mở danh mục cho dòng i, đoán sẵn nhóm theo chữ đã gõ: "1 bàn chữ K" -> nhóm Bàn */
function donOpenAt(i){
  donOpen=i;$("#don-q").value="";const w=norm(don.items[i].ten).split(/[^a-z0-9]+/);donCat=(CATS.find(c=>c[0]!=="khac"&&w.includes(c[0]))||[""])[0];
  donItems();donPick();$("#don-list").scrollTop=0;
}
function donAct(a,el){
  const id=el.dataset.id,f=id&&shipAt(id),o=f&&f.o;
  if(a==="don-kho"){don.kho=don.kho===el.dataset.v?"":el.dataset.v;donKho()}
  else if(a==="don-cat"){donCat=donCat===el.dataset.c?"":el.dataset.c;$("#don-list").scrollTop=0;donPick();return}
  else if(a==="don-rev"){const i=+el.dataset.i;if(donOpen===i){donOpen=-1;donItems()}else donOpenAt(i);return}
  else if(a==="don-add"){const {sp,qc}=el.dataset,it=findItem(sp,qc),x=don.items[donOpen];if(!x)return;
    x.ps=[...alive(x.ps),{sp,qc,sl:N(tach(x).sl)||1,gia:it?priceAt(it,donDate()).gb:0}];
    donOpen=-1;donCat="";$("#don-q").value="";donItems()}
  else if(a==="don-free"){don.items.push({sl:1,ten:"",ps:[]});donOpen=-1;donItems();const t=document.querySelectorAll("#don-items textarea");t[t.length-1].focus()}
  else if(a==="don-rm"){const x=don.items[+el.dataset.i];if(!x)return;if(alive(x.ps).some(p=>p.sid)){toast("Món này đã vào doanh thu. Bỏ sản phẩm bên dưới trước");return}don.items.splice(+el.dataset.i,1);donOpen=-1;donItems()}
  else if(a==="don-prm"){const x=don.items[+el.dataset.i],p=x&&x.ps[+el.dataset.j];if(!p)return;if(p.sid){const q=saleAt(p.sid);if(q)askDelete(q.d,p.sid);return}x.ps.splice(+el.dataset.j,1);donItems()}
  else if(a==="don-kh"){don.kh=el.dataset.v;don.khSet=1;donPicksView()}
  else if(a==="don-ok"){donSave();return}
  else if(a==="don-cp"){donCopy(donText({...don,items:donItemsOut()}),"Đã sao chép, dán vào Zalo cho shiper");return}
  else if(a==="don-done"&&o){donDone(f.d,o,!!el.dataset.force);return}
  else if(a==="don-ask-no"){donAsk="";renderDon();return}
  else if(a==="don-undo"){donUndo();return}
  else if(a==="don-clear"){donReset();return}
  else if(a==="don-copy"&&o){donCopy(donText(o),`Đã sao chép đơn ${o.n}`);return}
  else if(a==="don-edit"&&o){donEdit(o,f.d);window.scrollTo(0,0);return}
  else if(a==="don-add-rev"&&o){donEdit(o,f.d);const i=don.items.findIndex(x=>!alive(x.ps).length);if(i>=0)donOpenAt(i);$("#don-h").scrollIntoView({block:"center"});return}
  else if(a==="don-del"&&o){clearTimeout(donDelT);
    if(donDel!==id){donDel=id;donDelT=setTimeout(()=>{donDel="";if(view()==="don")renderDon()},4000);renderDon();return}
    donDel="";const d=days[f.d];d.ship=(d.ship||[]).filter(x=>x.id!==id);d.updatedAt=Math.max(Date.now(),N(d.updatedAt)+1);persist(f.d);if(don.id===id)donReset();toast(`Đã xóa đơn ${o.n}`+(o.items.some(x=>x.ps.some(p=>p.sid))?". Doanh thu vẫn giữ ở Tổng kết":""));renderDon();return}
  donDraft();donPrev();
}
$("#v-don").addEventListener("input",e=>{const i=e.target,f=i.dataset.df;
  if(i.id==="don-q"){donPick();return}
  if(f){don[f]=i.value;if(f==="n")delete don.auto}
  else if(i.dataset.ds!=null&&don.items[+i.dataset.ds])donSl(+i.dataset.ds,i.value);
  else if(i.dataset.di!=null&&don.items[+i.dataset.di]){don.items[+i.dataset.di].ten=i.value;donGrow(i)}
  else if(i.dataset.dp!=null&&don.items[+i.dataset.dp]&&don.items[+i.dataset.dp].ps[+i.dataset.j]){don.items[+i.dataset.dp].ps[+i.dataset.j][i.dataset.k]=i.value;donSum()}
  else return;
  donDraft();donPrev()});
$("#v-don").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset.ds!=null){e.preventDefault();$(`#don-items [data-di="${e.target.dataset.ds}"]`).focus();return}
  if(e.key==="Enter"&&!e.isComposing&&e.target.dataset.di!=null){e.preventDefault();const t=document.querySelectorAll("#don-items textarea"),n=t[+e.target.dataset.di+1];if(n)n.focus();else if(e.target.value.trim())donAct("don-free",e.target)}});
$("#v-don").addEventListener("focusin",e=>{if(e.target.dataset.ds!=null)try{e.target.select()}catch(x){}});
$("#v-don").addEventListener("change",e=>{const i=e.target.dataset.di;if(i==null||!don.items[+i])return;
  const x=don.items[+i],v=tach(x);if(v.ten===x.ten)return;x.ten=v.ten;donSl(+i,v.sl);e.target.value=v.ten;donGrow(e.target);$(`#don-items [data-ds="${i}"]`).value=v.sl;donDraft();donPrev()});

/* ---------- HỒ SƠ: báo giá (và các mẫu sau), lưu theo ngày tạo trong days[ngày].hs ----------
   hsLayout() xếp trang A4 thành các nét vẽ; cùng một kết quả dùng cho xem trước (SVG) và file PDF. File Word dựng riêng bằng bảng thật để sửa được. */
const HS_ME={nv:"",nvdt:"",nvmail:""};

const hsVat=ngay=>ngay>"2026-12-31"?10:8;                 // mức giảm 8% hết hiệu lực sau 31/12/2026
const hsItem=()=>({ten:"",dvt:"Cái",sl:1,gia:"",anh:null,gc:""});
const hsAll=(loai="bg")=>Object.keys(days).flatMap(d=>(days[d].hs||[]).filter(o=>loai==="*"||(o.loai||"bg")===loai).map(o=>({d,o}))).sort((a,b)=>N(b.o.at)-N(a.o.at));
function hsNew(){
  const l=hsAll(),me=l.length?l[0].o:HS_ME,so=String(Math.max(0,...l.map(x=>parseInt(x.o.so,10)||0))+1).padStart(2,"0"),ngay=today();
  return {id:"",loai:"bg",tieu:"BẢNG BÁO GIÁ NỘI THẤT",kh:"",dc:"",dt:"",fax:"",mail:"",nv:me.nv||"",nvdt:me.nvdt||"",nvmail:me.nvmail||"",so,ngay,items:[hsItem(),hsItem(),hsItem()],vat:hsVat(ngay),gchu:"Nhận hàng kiểm tra",noi:"",tg:"",han:"15",tt:""};
}
let hs=null,hsTab="bg",hsDel="",hsDelT=null,hsT=null,hsPages=null;
const hsDraft=()=>lsSet("sbh.hs",JSON.stringify(hs));
const hsKey=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const hsSrc=a=>!a?"":a.d&&hsKey.test(a.d)?a.d:a.p&&/^(img\/)?[\w-]+\.jpg$/.test(a.p)?a.p:"";
function hsGia(v){let n=Number(String(v??"").trim().replace(/[.,\s](?=\d{3}(?!\d))/g,"").replace(",","."));if(!Number.isFinite(n))return 0;return Math.round(n>=100000?n:n*1000)}   // 1150 hay 1150000 đều ra 1.150.000đ
const hsTien=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,".");   // dấu chấm ngăn hàng nghìn
const hsDmy=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?s.slice(8)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"";
function hsTinh(o){const l=o.items.filter(x=>String(x.ten).trim()).map(x=>({...x,ten:String(x.ten).trim(),sl:N(x.sl),dg:hsGia(x.gia),tt:Math.round(N(x.sl)*hsGia(x.gia))})),cong=l.reduce((t,x)=>t+x.tt,0),vat=Math.round(cong*N(o.vat)/100);return {l,cong,vat,tong:cong+vat}}
function hsGhi(o){return [["Ghi chú: ",o.gchu],["Địa điểm giao hàng: ",o.noi],["Thời gian giao hàng dự kiến: ",o.tg],["Bảng báo giá có giá trị trong vòng: ",one(o.han)&&(/^\d+$/.test(one(o.han))?one(o.han)+" ngày kể từ ngày báo giá":one(o.han))],["Phương thức thanh toán: ",o.tt]].filter(x=>one(x[1])).map(x=>x[0]+one(x[1])).concat("Xin trân trọng cảm ơn và mong sớm nhận được thông tin trả lời từ Quý công ty.")}
const hsDau=o=>[["Kính gửi: "+one(o.kh),"NV báo giá: "+one(o.nv),1],["Địa chỉ: "+one(o.dc),"Số điện thoại: "+one(o.nvdt)],["","Số báo giá: "+one(o.so)],["Điện thoại: "+one(o.dt)+(one(o.fax)?"      Fax: "+one(o.fax):""),"Ngày báo giá: "+hsDmy(o.ngay)],["Email: "+one(o.mail),"Email: "+one(o.nvmail)]];
const HS_CHAO="Theo đề nghị của quý công ty, chúng tôi hân hạnh gửi bảng báo giá như sau:",HS_COT=["STT","Tên vật tư hàng hóa, qui cách","ĐVT","Số lượng","Đơn giá","Thành tiền","Ghi chú"],HS_W=[35,150,36,42,68,74,62],HS_C1=268;
/* cỡ chữ theo thông lệ văn bản: Times New Roman, tiêu đề 16 đậm, nội dung 13, trong bảng 12; lề trên dưới 20 mm, trái 30 mm, phải 15 mm */
const HZ={tieu:16,nd:13,bang:12};

/* phông chữ: đọc bảng cmap, hmtx để đo chữ và nhúng vào PDF */
const HSF={};
function hsParse(buf){
  const v=new DataView(buf),T={};for(let i=0;i<v.getUint16(4);i++){const p=12+i*16;T[String.fromCharCode(v.getUint8(p),v.getUint8(p+1),v.getUint8(p+2),v.getUint8(p+3))]=v.getUint32(p+8)}
  const upm=v.getUint16(T.head+18),nh=v.getUint16(T.hhea+34),ng=v.getUint16(T.maxp+4),w=[];
  for(let i=0;i<ng;i++)w.push(v.getUint16(T.hmtx+4*Math.min(i,nh-1))*1000/upm);
  let s=0;for(let i=0;i<v.getUint16(T.cmap+2);i++){const o=T.cmap+v.getUint32(T.cmap+4+i*8+4);if(v.getUint16(o)===4)s=o}
  const seg=v.getUint16(s+6)/2,map=new Map();
  for(let i=0;i<seg;i++){const end=v.getUint16(s+14+i*2),st=v.getUint16(s+16+seg*2+i*2),dl=v.getUint16(s+16+seg*4+i*2),roP=s+16+seg*6+i*2,ro=v.getUint16(roP);
    for(let c=st;c<=end&&c!==65535;c++){let g=ro?v.getUint16(roP+ro+(c-st)*2):c;if(g||!ro)g=(g+dl)&65535;if(g)map.set(c,g)}}
  const k=1000/upm;return {buf:new Uint8Array(buf),w,map,asc:v.getInt16(T.hhea+4)*k,desc:v.getInt16(T.hhea+6)*k,bbox:[36,38,40,42].map(x=>Math.round(v.getInt16(T.head+x)*k))};
}
let hsFP=null;
function hsFonts(){return hsFP||(hsFP=Promise.all([["r","hs-400.ttf",400],["b","hs-700.ttf",700],["i","hs-400i.ttf",400]].map(async([k,u,w])=>{const r=await fetch(u);if(!r.ok)throw new Error("font");const b=await r.arrayBuffer();HSF[k]=hsParse(b);try{const f=new FontFace("HoSo",b.slice(0),{weight:String(w),style:k==="i"?"italic":"normal"});await f.load();document.fonts.add(f)}catch(e){}})).catch(e=>{hsFP=null;throw e}))}
const hsClean=s=>[...String(s??"").normalize("NFC").replace(/\t/g," ")].map(c=>c==="\n"||HSF.r.map.has(c.codePointAt(0))?c:"").join("");
const hsLen=(s,f,z)=>{let t=0;for(const c of s)t+=HSF[f].w[HSF[f].map.get(c.codePointAt(0))||0]||0;return t*z/1000};
function hsWrap(s,f,z,max){
  const out=[];
  for(const para of hsClean(s).split("\n")){let cur="";
    for(let w of para.trim().split(/\s+/)){
      if(cur&&hsLen(cur+" "+w,f,z)<=max){cur+=" "+w;continue}
      if(cur)out.push(cur);
      while(hsLen(w,f,z)>max&&w.length>1){let n=w.length-1;while(n>1&&hsLen(w.slice(0,n),f,z)>max)n--;out.push(w.slice(0,n));w=w.slice(n)}
      cur=w}
    out.push(cur)}
  return out;
}
/* ảnh: vẽ lại thành JPEG gọn */
const hsImgs=new Map();
function hsShrink(src,max,q){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);ok({url:c.toDataURL("image/jpeg",q),w:c.width,h:c.height})};im.onerror=()=>no(new Error("ảnh"));im.src=src})}
const hsB64=u=>{const s=atob(u.slice(u.indexOf(",")+1)),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b};
async function hsLoadImgs(o){for(const x of o.items){const s=hsSrc(x.anh);if(s&&!hsImgs.has(s))try{const r=await hsShrink(s,480,.82);hsImgs.set(s,{...r,bytes:hsB64(r.url),n:hsImgs.size+1})}catch(e){}}}

const HSP={w:595.28,h:841.89,l:85.04,t:56.69,b:56.69};
function hsLayout(o){
  const W=HS_W.reduce((a,b)=>a+b,0),X=HSP.l,pages=[],q=hsTinh(o),B=HZ.bang,ND=HZ.nd,LB=14.5,LN=18;let ops,y;
  const page=()=>{ops=[];pages.push(ops);y=HSP.t},room=h=>{if(y+h>HSP.h-HSP.b){page();return true}return false};
  const tx=(s,x,yy,z,f="r",a="l",mw=0)=>{s=hsClean(s);if(!s)return;let l=hsLen(s,f,z);if(mw&&l>mw){z=Math.floor(z*mw/l*10)/10;l=hsLen(s,f,z)}ops.push({t:"x",s,x:a==="c"?x+(mw-l)/2:a==="r"?x+mw-l:x,y:yy,z,f,w:l})};
  const ln=(x1,y1,x2,y2,d)=>ops.push({t:"l",x1,y1,x2,y2,d});
  const cell=(L,x,w,y0,h,z,f,a)=>{const b=y0+h/2+z*.33-(L.length-1)*LB/2;L.forEach((s,k)=>tx(s,x+4,b+k*LB,z,f,a,w-8))};   // chữ canh giữa theo chiều cao ô
  page();
  for(const l of hsWrap(o.tieu,"b",HZ.tieu,W)){tx(l,X,y+HZ.tieu*.8,HZ.tieu,"b","c",W);y+=21}y+=9;
  const c1=HS_C1,c2=W-c1,D=hsDau(o),dc=hsWrap(D[1][0],"r",B,c1-8);if(dc.length>1){D[1][0]=dc[0];D[2][0]=dc.slice(1).join(" ")}
  const top=y;ln(X,y,X+W,y);
  D.forEach((r,i)=>{const f=r[2]?"b":"r",a=hsWrap(r[0],f,B,c1-8),b=hsWrap(r[1],f,B,c2-8),h=Math.max(a.length,b.length)*LB+6;cell(a,X,c1,y,h,B,f,"l");cell(b,X+c1,c2,y,h,B,f,"l");y+=h;ln(X,y,X+W,y,i<D.length-1)});
  for(const x of [X,X+c1,X+W])ln(x,top,x,y);
  y+=9;for(const l of hsWrap(HS_CHAO,"r",ND,W)){y+=LN;tx(l,X,y-4.5,ND)}y+=6;
  const xs=[X];HS_W.forEach(w=>xs.push(xs[xs.length-1]+w));
  const HL=HS_COT.map((s,i)=>hsWrap(s,"b",B,HS_W[i]-6)),hh=Math.max(...HL.map(l=>l.length))*LB+8;
  const head=()=>{ops.push({t:"r",x:X,y,w:W,h:hh});ln(X,y,X+W,y);HL.forEach((l,i)=>cell(l,xs[i]-1,HS_W[i]+2,y,hh,B,"b","c"));xs.forEach(x=>ln(x,y,x,y+hh));y+=hh;ln(X,y,X+W,y)};
  room(100);head();
  q.l.forEach((r,i)=>{
    const t=hsWrap(r.ten,"r",B,HS_W[1]-8),dv=hsWrap(one(r.dvt),"r",B,HS_W[2]-6),im=hsImgs.get(hsSrc(r.anh)),gc=one(r.gc)?hsWrap(r.gc,"r",B,HS_W[6]-8):[],iw=HS_W[6]-8;let w=0,h0=0;
    if(im){const k=Math.min(iw/im.w,80/im.h);w=im.w*k;h0=im.h*k}
    const h=Math.max(28,t.length*LB+10,(im?h0+8:0)+gc.length*LB+(gc.length?6:0));
    if(room(h))head();
    cell([String(i+1)],xs[0],HS_W[0],y,h,B,"r","c");cell(t,xs[1],HS_W[1],y,h,B,"r","l");cell(dv,xs[2]-1,HS_W[2]+2,y,h,B,"r","c");
    [[hsTien(r.sl),"c"],[hsTien(r.dg),"r"],[hsTien(r.tt),"r"]].forEach(([s,a],k)=>cell([s],xs[3+k],HS_W[3+k],y,h,B,"r",a));
    let yy=y+(h-h0-gc.length*LB)/2;if(im){ops.push({t:"i",x:xs[6]+(HS_W[6]-w)/2,y:yy,w,h:h0,im});yy+=h0}gc.forEach((s,k)=>tx(s,xs[6]+4,yy+11+k*LB,B,"r","c",HS_W[6]-8));
    xs.forEach(x=>ln(x,y,x,y+h));y+=h;ln(X,y,X+W,y)});
  const T=N(o.vat)>0?[["Cộng tiền hàng",q.cong],[`Thuế VAT (${N(o.vat)}%)`,q.vat],["Tổng cộng",q.tong]]:[["Tổng cộng",q.tong]];
  room(T.length*21);T.forEach(([a,b])=>{cell([a],X,xs[5]-X,y,21,B,"b","c");cell([hsTien(b)],xs[5],HS_W[5],y,21,B,"b","r");for(const x of [X,xs[5],xs[6],X+W])ln(x,y,x,y+21);y+=21;ln(X,y,X+W,y)});
  y+=8;const G=hsGhi(o).flatMap(g=>hsWrap(g,"r",ND,W).map((l,k,a)=>[l,k===a.length-1?3:0]));G.forEach(([l,sp],i)=>{room(i===G.length-1?130:LN);y+=LN;tx(l,X,y-4.5,ND);y+=sp});
  y+=26;tx("XÁC NHẬN ĐẶT HÀNG",X,y,ND,"b","c",200);
  pages.forEach((p,i)=>{if(i){ops=p;tx(String(i+1),X,38,ND,"r","c",W)}});            // số trang ở giữa lề trên, không ghi trang đầu
  return pages;
}
const F2=n=>(Math.round(n*100)/100).toString();
function hsSvg(ops){return `<svg class="hs-page" viewBox="0 0 ${HSP.w} ${HSP.h}" role="img" aria-label="Trang A4 xem trước"><rect width="100%" height="100%" fill="#fff"/>${ops.map(p=>p.t==="r"?`<rect x="${F2(p.x)}" y="${F2(p.y)}" width="${F2(p.w)}" height="${F2(p.h)}" fill="#f0f0f0"/>`:p.t==="l"?`<path d="M${F2(p.x1)} ${F2(p.y1)}L${F2(p.x2)} ${F2(p.y2)}" stroke="#000" stroke-width=".6"${p.d?' stroke-dasharray="3 2"':""}/>`:p.t==="i"?`<image x="${F2(p.x)}" y="${F2(p.y)}" width="${F2(p.w)}" height="${F2(p.h)}" href="${esc(p.im.url)}"/>`:`<text x="${F2(p.x)}" y="${F2(p.y)}" font-size="${p.z}" font-weight="${p.f==="b"?700:400}"${p.f==="i"?' font-style="italic"':""}>${esc(p.s)}</text>`).join("")}</svg>`}

/* file ảnh PNG: vẽ các trang A4 nối tiếp từ trên xuống thành một ảnh */
async function hsPng(pages){
  const k=Math.min(2.5,Math.sqrt(16e6/(HSP.w*HSP.h*pages.length))),c=document.createElement("canvas"),W=c.width=Math.floor(HSP.w*k),H=Math.floor(HSP.h*k);c.height=H*pages.length;   // iPhone giới hạn khoảng 16 triệu điểm ảnh
  const g=c.getContext("2d");if(!g)throw new Error("canvas");g.fillStyle="#fff";g.fillRect(0,0,W,c.height);
  const im=new Map();for(const p of pages.flat())if(p.t==="i"&&!im.has(p.im)){const x=new Image();x.src=p.im.url;await x.decode();im.set(p.im,x)}
  pages.forEach((ops,i)=>{g.setTransform(k,0,0,k,0,i*H);if(i){g.fillStyle="#c9d3d9";g.fillRect(0,-.5,HSP.w,1)}
    for(const p of ops){if(p.t==="r"){g.fillStyle="#f0f0f0";g.fillRect(p.x,p.y,p.w,p.h)}
      else if(p.t==="l"){g.strokeStyle="#000";g.lineWidth=.6;g.setLineDash(p.d?[3,2]:[]);g.beginPath();g.moveTo(p.x1,p.y1);g.lineTo(p.x2,p.y2);g.stroke()}
      else if(p.t==="i")g.drawImage(im.get(p.im),p.x,p.y,p.w,p.h);
      else{g.fillStyle="#000";g.font=`${p.f==="i"?"italic ":""}${p.f==="b"?700:400} ${p.z}px HoSo,"Times New Roman",serif`;g.fillText(p.s,p.x,p.y)}}});
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("png")),"image/png"));
}
function hsPdf(pages,title){
  const enc=s=>{const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255;return b},parts=[],off=[];let len=0;
  const put=b=>{if(typeof b==="string")b=enc(b);parts.push(b);len+=b.length},obj=(n,d,st)=>{off[n]=len;put(`${n} 0 obj\n`);if(st){if(typeof st==="string")st=enc(st);put(`<<${d}/Length ${st.length}>>\nstream\n`);put(st);put("\nendstream\nendobj\n")}else put(d+"\nendobj\n")};
  const hx=n=>n.toString(16).padStart(4,"0"),u16=s=>{let r="";for(let i=0;i<s.length;i++)r+=hx(s.charCodeAt(i));return r};
  const ims=[...new Set(pages.flat().filter(p=>p.t==="i").map(p=>p.im))];let n=3;const FK=["r","b","i"].filter(k=>pages.some(p=>p.some(x=>x.f===k))),fo={};for(const k of FK){fo[k]=n;n+=5}const io=new Map(ims.map(im=>[im,n++])),pg=pages.map(()=>{const a=n;n+=2;return a});
  put("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n");
  obj(1,"<</Type/Catalog/Pages 2 0 R/Lang(vi-VN)/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>>>");
  obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pg.map(a=>a+" 0 R").join(" ")}]>>`);
  for(const k of FK){const f=HSF[k],a=fo[k],nm="HSUBST+HoSo"+({b:"-Bold",i:"-Italic"}[k]||""),m=[...f.map];
    obj(a,`<</Type/Font/Subtype/Type0/BaseFont/${nm}/Encoding/Identity-H/DescendantFonts[${a+1} 0 R]/ToUnicode ${a+4} 0 R>>`);
    obj(a+1,`<</Type/Font/Subtype/CIDFontType2/BaseFont/${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${a+2} 0 R/DW 500/CIDToGIDMap/Identity/W[0[${f.w.map(w=>Math.round(w)).join(" ")}]]>>`);
    obj(a+2,`<</Type/FontDescriptor/FontName/${nm}/Flags 6/FontBBox[${f.bbox.join(" ")}]/ItalicAngle ${k==="i"?-15:0}/Ascent ${Math.round(f.asc)}/Descent ${Math.round(f.desc)}/CapHeight 662/StemV ${k==="b"?130:80}/FontFile2 ${a+3} 0 R>>`);
    obj(a+3,`/Length1 ${f.buf.length}`,f.buf);
    const seen=new Map();for(const [c,g] of m)if(!seen.has(g))seen.set(g,c);const l=[...seen];let cm="/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /HS def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n";
    for(let i=0;i<l.length;i+=100){const s=l.slice(i,i+100);cm+=s.length+" beginbfchar\n"+s.map(([g,c])=>`<${hx(g)}> <${hx(c)}>`).join("\n")+"\nendbfchar\n"}
    obj(a+4,"",cm+"endcmap CMapName currentdict /CMap defineresource pop end end")}
  for(const [im,a] of io)obj(a,`/Type/XObject/Subtype/Image/Width ${im.w}/Height ${im.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`,im.bytes);
  const Y=y=>F2(HSP.h-y);
  pages.forEach((ops,i)=>{const a=pg[i],c=ops.map(p=>p.t==="r"?`.94 g ${F2(p.x)} ${Y(p.y+p.h)} ${F2(p.w)} ${F2(p.h)} re f 0 g`:p.t==="l"?`${p.d?"[3 2] 0 d ":"[] 0 d "}.6 w ${F2(p.x1)} ${Y(p.y1)} m ${F2(p.x2)} ${Y(p.y2)} l S`:p.t==="i"?`q ${F2(p.w)} 0 0 ${F2(p.h)} ${F2(p.x)} ${Y(p.y+p.h)} cm /I${io.get(p.im)} Do Q`:`BT /F${p.f} ${p.z} Tf ${F2(p.x)} ${Y(p.y)} Td <${[...p.s].map(ch=>hx(HSF[p.f].map.get(ch.codePointAt(0))||0)).join("")}> Tj ET`).join("\n");
    obj(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${HSP.w} ${HSP.h}]/Contents ${a+1} 0 R/Resources<</Font<<${FK.map(k=>`/F${k} ${fo[k]} 0 R`).join("")}>>${ims.length?`/XObject<<${ims.map(im=>`/I${io.get(im)} ${io.get(im)} 0 R`).join("")}>>`:""}>>>>`);obj(a+1,"",c)});
  obj(n,`<</Title<feff${u16(title)}>/Producer(So Ban Hang)>>`);
  const x=len;put(`xref\n0 ${n+1}\n0000000000 65535 f \n`+Array.from({length:n},(_,i)=>String(off[i+1]).padStart(10,"0")+" 00000 n \n").join("")+`trailer\n<</Size ${n+1}/Root 1 0 R/Info ${n} 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}

/* file Word: đóng gói zip không nén + bảng OOXML */
function hsZip(files){
  const T=hsZip.t||(hsZip.t=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return ~c>>>0},te=new TextEncoder(),out=[],cd=[];let pos=0;
  for(const [name,data] of files){const nb=te.encode(name),b=typeof data==="string"?te.encode(data):data,c=crc(b),h=(sig,cen)=>{const a=new DataView(new ArrayBuffer(cen?46:30));let p=0;const w2=v=>{a.setUint16(p,v,true);p+=2},w4=v=>{a.setUint32(p,v,true);p+=4};w4(sig);if(cen)w2(20);w2(20);w2(0x800);w2(0);w2(0);w2(0x5c21);w4(c);w4(b.length);w4(b.length);w2(nb.length);w2(0);if(cen){w2(0);w2(0);w2(0);w4(0);w4(pos)}return new Uint8Array(a.buffer)};
    cd.push(h(0x02014b50,1),nb);const l=h(0x04034b50);out.push(l,nb,b);pos+=l.length+nb.length+b.length}
  const cs=cd.reduce((t,x)=>t+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,pos,true);
  return new Blob([...out,...cd,new Uint8Array(e.buffer)],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
function hsWord(){
  const X=s=>esc(String(s??"").normalize("NFC").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"")),media=[];
  const run=(s,z,b)=>String(s??"").split("\n").map((l,i)=>`<w:r><w:rPr>${b?"<w:b/>":""}<w:sz w:val="${z*2}"/><w:szCs w:val="${z*2}"/></w:rPr>${i?"<w:br/>":""}<w:t xml:space="preserve">${X(l.trim())}</w:t></w:r>`).join("");
  const p=(c,a="left",sp="")=>`<w:p><w:pPr>${sp}<w:jc w:val="${a}"/></w:pPr>${c}</w:p>`;
  const bd=(n,v)=>`<w:${n} w:val="${v}" w:sz="4" w:space="0" w:color="000000"/>`;
  const tc=(w,c,{span=0,fill="",bs="",top=0}={})=>`<w:tc><w:tcPr><w:tcW w:w="${Math.round(w*20)}" w:type="dxa"/>${span?`<w:gridSpan w:val="${span}"/>`:""}${bs?`<w:tcBorders>${bs}</w:tcBorders>`:""}${fill?`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`:""}<w:vAlign w:val="${top?"top":"center"}"/></w:tcPr>${c}</w:tc>`;
  const tr=(c,h,x="")=>`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${h*20}" w:hRule="atLeast"/>${x}</w:trPr>${c}</w:tr>`;
  const tbl=(ws,rows,inH="single",kk=0)=>`<w:tbl><w:tblPr><w:tblW w:w="${ws.reduce((a,b)=>a+b,0)*20}" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders>${["top","left","bottom","right","insideH","insideV"].map(n=>bd(n,kk?"nil":n==="insideH"?inH:"single")).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w=>`<w:gridCol w:w="${w*20}"/>`).join("")}</w:tblGrid>${rows}</w:tbl>`;
  const pic=im=>{let i=media.indexOf(im);if(i<0)i=media.push(im)-1;const k=Math.min(53/im.w,80/im.h),cx=Math.round(im.w*k*12700),cy=Math.round(im.h*k*12700),id=pic.n=(pic.n||0)+1;return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Anh ${id}" descr="Ảnh sản phẩm"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Anh ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIm${i+1}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`};
  const pack=body=>{
  const R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",K="http://schemas.openxmlformats.org/package/2006",V='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',WN='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const doc=`${V}<w:document ${WN} xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="510" w:footer="510" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`;
  return hsZip([["[Content_Types].xml",`${V}<Types xmlns="${K}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`],
    ["_rels/.rels",`${V}<Relationships xmlns="${K}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`],["word/document.xml",doc],
    ["word/header1.xml",`${V}<w:hdr ${WN}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>`],
    ["word/styles.xml",`${V}<w:styles ${WN}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`],
    ["word/_rels/document.xml.rels",`${V}<Relationships xmlns="${K}/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rIdH" Type="${R}/header" Target="header1.xml"/>${media.map((m,i)=>`<Relationship Id="rIm${i+1}" Type="${R}/image" Target="media/a${i+1}.jpg"/>`).join("")}</Relationships>`],...media.map((m,i)=>[`word/media/a${i+1}.jpg`,m.bytes])]);
  };
  return {X,run,p,tc,tr,tbl,pic,media,pack};
}
function hsDocx(o){
  const {run,p,tc,tr,tbl,pic,pack}=hsWord(),q=hsTinh(o);
  const cw=HS_W.slice();
  const C2=HS_W.reduce((a,b)=>a+b,0)-HS_C1,B=HZ.bang,ND=HZ.nd;
  const dau=tbl([HS_C1,C2],hsDau(o).map(r=>tr(tc(HS_C1,p(run(r[0],B,r[2])))+tc(C2,p(run(r[1],B,r[2]))),20)).join(""),"dashed");
  const rows=tr(HS_COT.map((s,i)=>tc(cw[i],p(run(s,B,1),"center"),{fill:"F0F0F0"})).join(""),22,"<w:tblHeader/>")
    +q.l.map((r,i)=>{const im=hsImgs.get(hsSrc(r.anh)),g=(im?p(pic(im),"center"):"")+(one(r.gc)||!im?p(run(one(r.gc),B),"center"):"");return tr(tc(cw[0],p(run(i+1,B),"center"))+tc(cw[1],p(run(r.ten,B)))+tc(cw[2],p(run(one(r.dvt),B),"center"))+tc(cw[3],p(run(hsTien(r.sl),B),"center"))+tc(cw[4],p(run(hsTien(r.dg),B),"right"))+tc(cw[5],p(run(hsTien(r.tt),B),"right"))+tc(cw[6],g),28)}).join("")
    +(N(o.vat)>0?[["Cộng tiền hàng",q.cong],[`Thuế VAT (${N(o.vat)}%)`,q.vat],["Tổng cộng",q.tong]]:[["Tổng cộng",q.tong]]).map(([a,b])=>tr(tc(cw.slice(0,5).reduce((x,y)=>x+y,0),p(run(a,B,1),"center"),{span:5})+tc(cw[5],p(run(hsTien(b),B,1),"right"))+tc(cw[6],p("")),21)).join("");
  const kn="<w:keepNext/>",sp=(b,a)=>`<w:spacing w:before="${b*20}" w:after="${a*20}" w:line="276" w:lineRule="auto"/>`;
  const G=hsGhi(o),body=p(run(o.tieu,HZ.tieu,1),"center",sp(0,8))+dau+p(run(HS_CHAO,ND),"left",sp(8,6))+tbl(cw,rows)+G.map((g,i)=>p(run(g,ND),"left",(i>=G.length-2?kn:"")+sp(i?0:8,3))).join("")+`<w:p><w:pPr><w:spacing w:before="240"/><w:ind w:right="5340"/><w:jc w:val="center"/></w:pPr>${run("XÁC NHẬN ĐẶT HÀNG",ND,1)}</w:p>`;
  return pack(body);
}

/* màn hình */
function hsFill(){for(const i of document.querySelectorAll("#v-ho-so [data-hf]")){i.value=hs[i.dataset.hf]??"";if(i.dataset.g!=null)donGrow(i)}hsVatUi();hsItems();hsPrev(0);$("#hs-h").textContent=hs.id?"Đang sửa báo giá "+one(hs.so):"Báo giá mới";$("#hs-clear").textContent=hs.id?"Tạo báo giá mới":"Xóa trắng"}
function hsVatUi(){$("#hs-vat-n").hidden=!(N(hs.vat)===8&&hs.ngay>"2026-12-31")}
function hsItems(){
  $("#hs-rows").innerHTML=hs.items.map((x,i)=>{const s=hsSrc(x.anh),n=i+1;return `<tr><td class="c">${n}</td><td><textarea class="hc" rows="1" data-hi="${i}" data-k="ten" aria-label="Tên hàng, qui cách dòng ${n}" placeholder="Gõ tên, qui cách">${esc(x.ten)}</textarea></td><td><input class="hc c" data-hi="${i}" data-k="dvt" value="${esc(x.dvt)}" autocomplete="off" aria-label="Đơn vị tính dòng ${n}"></td><td><input class="hc c num" data-hi="${i}" data-k="sl" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.sl)}" aria-label="Số lượng dòng ${n}"></td><td><input class="hc r num" data-hi="${i}" data-k="gia" inputmode="decimal" value="${esc(x.gia)}" autocomplete="off" aria-label="Đơn giá nghìn đồng dòng ${n}" placeholder="1150"></td><td class="r num" data-tt="${i}"></td><td class="c"><div class="hanh"><label class="${s?"co":""}">${s?`<img src="${esc(s)}" alt="Đổi ảnh dòng ${n}">`:"+ Ảnh"}<input type="file" accept="image/*" data-hp="${i}" aria-label="Chèn ảnh dòng ${n}"></label>${s?`<button type="button" data-act="hs-noimg" data-i="${i}" aria-label="Bỏ ảnh dòng ${n}">✕</button>`:""}</div></td><td class="c"><button type="button" class="hxoa" data-act="hs-rm" data-i="${i}" aria-label="Xóa dòng ${n}">✕</button></td></tr>`}).join("");
  for(const t of document.querySelectorAll("#hs-rows textarea"))donGrow(t);hsSums();
}
function hsSums(){                                       // thành tiền từng dòng và tổng, tính ngay khi gõ
  hs.items.forEach((x,i)=>{const e=$(`#hs-rows [data-tt="${i}"]`),v=Math.round(N(x.sl)*hsGia(x.gia));if(e)e.textContent=v?hsTien(v):""});
  const q=hsTinh(hs);$("#hs-cong").textContent=hsTien(q.cong);$("#hs-tv").textContent=N(hs.vat)?hsTien(q.vat):"";$("#hs-tong").textContent=hsTien(q.tong);
}
function hsPrev(ms=300){clearTimeout(hsT);hsT=setTimeout(async()=>{
  const el=$("#hs-prev");try{await hsFonts();await hsLoadImgs(hs);hsPages=hsLayout(hs);el.innerHTML=hsPages.map(hsSvg).join("")}catch(e){el.innerHTML=`<div class="empty">Chưa tải được phông chữ. Mở app khi có mạng rồi thử lại.</div>`}},ms)}
function hsList(){
  const {l,q,cuoi}=hsLoc("hs","bg");
  $("#hs-saved").innerHTML=l.length?l.map(({d,o})=>{const id=esc(o.id);return `<div class="card dcard"><div class="row between"><div><b>Số ${esc(o.so)} · ${esc(one(o.kh)||"Chưa ghi tên khách")}</b><div class="small muted">${esc([hsNgay(d,o),one(o.tieu)].filter(Boolean).join(" · "))}</div></div><b class="num">${hsTien(hsTinh(o).tong)}đ</b></div><div class="row"><button class="btn" data-act="hs-open" data-id="${id}">Mở</button><button class="btn" data-act="hs-copy" data-id="${id}">Tạo bản sao</button><button class="btn danger${hsDel===o.id?" armed":""}" data-act="hs-del" data-id="${id}">${hsDel===o.id?"Bấm lần nữa":"Xóa"}</button></div></div>`}).join("")+cuoi:hsKhong(q,"báo giá");
}
function renderHs(){
  if(!hs){try{const o=JSON.parse(lsGet("sbh.hs")||"null");if(o&&Array.isArray(o.items))hs={...hsNew(),...o,auto:o.auto}}catch(e){}if(!hs)hs={...hsNew(),auto:1};hsFill()}
  else if(hs.auto&&!$("#hs-form").contains(document.activeElement)){const n=hsNew();if(n.so!==hs.so||n.nv!==hs.nv||n.ngay!==hs.ngay){hs={...n,auto:1};hsFill()}}
  for(const b of document.querySelectorAll("#hs-tabs button"))b.setAttribute("aria-pressed",String(b.dataset.v===hsTab));
  $("#hs-bg").hidden=hsTab!=="bg";$("#hs-dx").hidden=hsTab==="bg";
  if(hsTab!=="bg")renderHx();
  const f=$(hsTab==="bg"?"#hs-form":"#hx-form");if(!f.contains(document.activeElement)&&hsNoi(hsTab)){if(hsTab==="bg")hsFill();else{hx=HXS[hsTab];hxFill()}}
  hsVang();if(hsTab==="bg")hsList();else hxList();
}
function hsCheck(){if(!hsTinh(hs).l.length){toast("Nhập ít nhất một món hàng");return false}if(!one(hs.so)){toast("Nhập số báo giá");return false}return true}
function hsPut(h){                                        // lưu một hồ sơ, trả về id
  const now=Date.now(),old=h.id&&hsAll("*").find(x=>x.o.id===h.id),d=old?old.d:today(),{auto,g,tay,ed,...r}=h,o={...JSON.parse(JSON.stringify(r)),id:h.id||uid(),at:(old&&old.o.at)||now,t:now};
  if(!days[d])days[d]={sales:[],note:"",updatedAt:0};hsQ[o.loai||"bg"]="";days[d].hs=[...(days[d].hs||[]).filter(x=>x.id!==o.id),o];dayPut([d]);return o.id;
}
function hsSave(){hs={...hs,id:hsPut(hs)};delete hs.auto;delete hs.g;hsVang();hsDraft();$("#hs-h").textContent="Đang sửa báo giá "+one(hs.so);$("#hs-clear").textContent="Tạo báo giá mới";hsList()}
const hsTen=o=>(({dn:"De nghi thanh toan",hd:"Hop dong",bb:"Bien ban ban giao"}[o.loai]||"Bao gia")+" "+one(o.so)+" "+one(o.kh)).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").replace(/[^\w\s-]/g," ").replace(/\s+/g," ").trim().slice(0,80);
async function hsOut(o,kind,save,lay,word){
  const dl=store.downloads;if(!dl){toast("Thiết bị này không tải file được");return}
  try{await hsFonts();await hsLoadImgs(o);const name=hsTen(o)+"."+kind,data=kind==="pdf"?hsPdf(lay(),hsTen(o)):kind==="png"?await hsPng(lay()):word();
    save();await dl.save({filename:name,data});toast("Đã tạo file "+name)}
  catch(e){const c=e&&e.code;toast(c==="declined"?"Đã hủy tải file":c==="rate_limited"?"Đang có một lần tải khác, thử lại sau":"Không tạo được file, thử lại khi có mạng")}
}
const hsExport=kind=>{if(hsCheck())hsOut(hs,kind,hsSave,()=>hsLayout(hs),()=>hsDocx(hs))};
function hsAct(a,el){
  const i=+el.dataset.i,f=el.dataset.id&&hsAll().find(x=>x.o.id===el.dataset.id);
  if(a==="hs-tab"){hsTab=el.dataset.v;renderHs();return}
  if(a==="hs-word"||a==="hs-pdf"||a==="hs-png"){hsExport({"hs-word":"docx","hs-pdf":"pdf","hs-png":"png"}[a]);return}
  if(a==="hs-save"){if(hsCheck()){hsSave();toast("Đã lưu báo giá "+one(hs.so))}return}
  if(a==="hs-theo"){hsTheo();return}
  if(a==="hs-clear"){hs={...hsNew(),auto:1,job:uid()};hsJob(hs.job);hsDraft();hsFill();$("#hs-h").scrollIntoView({block:"center"});return}
  if((a==="hs-open"||a==="hs-copy")&&f){const n=hsNew();hs={...n,...JSON.parse(JSON.stringify(f.o))};if(a==="hs-copy"){hs={...hs,id:"",so:n.so,ngay:n.ngay,vat:N(hs.vat)?n.vat:0};delete hs.at;delete hs.t;delete hs.job}delete hs.auto;hsMo(hs);hsDraft();hsFill();$("#hs-h").scrollIntoView({block:"center"});return}
  if(a==="hs-del"&&f){clearTimeout(hsDelT);if(hsDel!==f.o.id){hsDel=f.o.id;hsDelT=setTimeout(()=>{hsDel="";hsList()},4000);hsList();return}
    hsDel="";days[f.d].hs=days[f.d].hs.filter(x=>x.id!==f.o.id);dayPut([f.d]);if(hs.id===f.o.id)hs.id="";hsDraft();hsList();toast("Đã xóa báo giá "+f.o.so);return}
  if(a==="hs-more"){hs.items.push(hsItem())}
  else if(a==="hs-rm"){if(hs.items.length>1)hs.items.splice(i,1);else hs.items=[hsItem()]}
  else if(a==="hs-noimg"){hs.items[i].anh=null}
  hsTay(hs,["items"]);hsDraft();hsItems();hsPrev(0);
  if(a==="hs-more"){const t=document.querySelectorAll("#hs-rows textarea");t[t.length-1].focus()}
}
$("#hs-bg").addEventListener("input",e=>{const t=e.target;
  if(t.dataset.g!=null)donGrow(t);
  if(t.dataset.hf){hs[t.dataset.hf]=t.value;if(t.dataset.hf==="vat"){hs.vat=N(t.value);hs.vatSet=1}if(t.dataset.hf==="ngay"&&t.value&&!hs.vatSet&&N(hs.vat)){hs.vat=hsVat(t.value);$("#hs-vat").value=String(hs.vat)}hsVatUi();hsSums();hsTay(hs,[t.dataset.hf],t)}
  else if(t.dataset.hi!=null&&hs.items[+t.dataset.hi]){hs.items[+t.dataset.hi][t.dataset.k]=t.value;if(t.dataset.k==="ten")donGrow(t);hsSums();hsTay(hs,["items"])}else return;
  hsDraft();hsPrev()});
$("#hs-bg").addEventListener("change",async e=>{const t=e.target;if(t.dataset.hp==null||!t.files[0])return;const x=hs.items[+t.dataset.hp],u=URL.createObjectURL(t.files[0]);
  try{x.anh={d:(await hsShrink(u,360,.75)).url};hsTay(hs,["items"]);hsDraft();hsItems();hsPrev(0)}catch(err){toast("Không đọc được ảnh này, chọn ảnh JPG hoặc PNG")}finally{URL.revokeObjectURL(u)}});

/* ---------- ĐỀ NGHỊ THANH TOÁN, HỢP ĐỒNG, BIÊN BẢN: khai báo một lần bằng khối, dùng chung cho tờ nhập, bản in A4, PDF và Word ----------
   khối: cols (hai cột không khung), p (đoạn), r (nhãn + ô dài), t (đoạn nhiều dòng sửa được), b (bảng hàng)
   mẩu chữ: "chữ" | {s,b,i,u} | {k: ô nhập, d: ngày, m: tiền} | {r: nhắc lại ô k} | {v: giá trị tự tính} */
const HX_ME={bshort:"",bten:"",bmst:"",bdc:"",bdd:"",bcv:"",bstk:"",bnh:"",noiky:"Đà Nẵng"},HX_SELL=Object.keys(HX_ME);
const HX_TEN={bg:"Báo giá",dn:"Đề nghị thanh toán",hd:"Hợp đồng",bb:"Biên bản bàn giao"};
const xF=(k,ph="",x={})=>({k,ph,...x}),xB=s=>({s,b:1}),xI=s=>({s,i:1}),QH=[[{s:"CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",b:1,z:12}],[{s:"Độc lập - Tự do - Hạnh phúc",b:1,u:1}]];
const xH=s=>({t:"p",x:[xB(s)],keep:1,tr:5}),xNg=[xF("noiky","Nơi ký",{i:1}),xI(", "),xF("ngay","",{d:1,i:1})];
const HXD={
dn:{vv:"nội thất",han:"2",kt:"Kính mong Quý công ty xem xét và giải quyết.\nTrân trọng!",hs1:"yêu cầu thanh toán, biên bản thanh lý hợp đồng, biên bản nghiệm thu và bàn giao hàng hóa"},
hd:{tg:"7",bh:"12",dbh:"tại kho bên bán",
 cc:"Căn cứ Bộ luật Dân sự số 91/2015/QH13 được Quốc hội nước Cộng hòa xã hội chủ nghĩa Việt Nam thông qua ngày 24/11/2015, có hiệu lực thi hành từ ngày 01/01/2017, và các văn bản sửa đổi, bổ sung đang có hiệu lực.\nCăn cứ Luật Thương mại số 36/2005/QH11 được Quốc hội nước Cộng hòa xã hội chủ nghĩa Việt Nam thông qua ngày 14/06/2005, có hiệu lực thi hành từ ngày 01/01/2006, và các văn bản sửa đổi, bổ sung đang có hiệu lực.\nCăn cứ nhu cầu, khả năng và sự thỏa thuận của các bên.",
 d1:"- Mẫu thiết kế, kích thước và bảng kê chi tiết đơn giá được gửi mẫu và đã được thống nhất từ hai bên.\n- Đơn giá đã bao gồm phí vận chuyển và lắp đặt hoàn thiện tại địa chỉ bên mua yêu cầu.\n- Những sản phẩm chưa có tên trong bảng báo giá này sẽ được báo giá thực tế theo từng sản phẩm.\n- Trong trường hợp tăng, giảm số lượng, thay đổi mẫu mã và kích thước, phát sinh các chi phí khác, tổng giá trị hợp đồng sẽ được tính dựa trên kích thước nghiệm thu thực tế tại công trình.",
 d12:"- Các thiết bị nêu trên mới 100%, chưa qua sử dụng, chất lượng, quy cách được đảm bảo theo mẫu đã thống nhất giữa các bên.",
 d2:"- Nếu bên A chưa thống nhất và yêu cầu bổ sung hoặc chỉnh sửa, thời gian sẽ tăng thêm số ngày để bên B cung cấp lại những sản phẩm thay đổi, số ngày bên B sẽ thông báo.\n- Trong trường hợp xảy ra các trường hợp bất khả kháng như: động đất, bão lụt, lốc, sóng thần, hỏa hoạn và các thảm họa khác chưa lường hết được thì thời gian thực hiện sẽ thay đổi tùy theo mức độ nặng nhẹ do thảm họa gây ra.",
 d22:"- Bên B chỉ bảo hành sản phẩm mà do lỗi kỹ thuật gây ra trong quá trình sử dụng.\n- Bên B không bảo hành sản phẩm do lỗi của người sử dụng như: sử dụng không đúng mục đích và đúng cách, bị tác dụng ngoại cảnh như do va đập các vật nặng lên sản phẩm, do thiên tai, hỏa hoạn, tháo dỡ di chuyển, lắp đặt không đúng kỹ thuật.",
 d3:"Bên A thanh toán cho Bên B giá trị hợp đồng sau khi hai bên ký nghiệm thu, bàn giao hàng hóa, đồng thời Bên B cung cấp đủ hồ sơ thanh toán hợp lệ cho Bên A, bao gồm:\n- Hóa đơn VAT\n- Hợp đồng\n- Biên bản bàn giao, biên bản nghiệm thu\n- Đề nghị thanh toán",
 d41:"- Kiểm tra, nghiệm thu sản phẩm ngay khi nhận hàng.\n- Thanh toán tiền cho bên B đúng theo điều khoản 3.1 trong Hợp đồng này.",
 d42:"- Tiến hành thực hiện đúng chủ ý, tư vấn và bàn giao đúng tiến độ sản phẩm nội thất cho bên A.\n- Bên B phải giao hàng theo địa điểm đã nêu trong hợp đồng và đảm bảo không hư hỏng, đạt yêu cầu về kỹ thuật, chất lượng.\n- Sử dụng đúng hãng ván và phụ kiện kèm theo đúng chi tiết cụ thể trên hợp đồng.\n- Xử lý sự cố trong vòng 3 ngày nếu có phát sinh lỗi sản phẩm.",
 d5:"- Trong trường hợp có vướng mắc trong quá trình thực hiện hợp đồng, các bên nỗ lực tối đa, chủ yếu trong bàn bạc để tháo gỡ và thương lượng giải quyết.\n- Trong quá trình hòa giải không đi đến thống nhất thì việc xử lý tranh chấp sẽ được đưa ra tòa án nhân dân thành phố Đà Nẵng giải quyết. Quyết định của tòa án là quyết định cuối cùng và ràng buộc các bên, lệ phí về tòa án do bên thua kiện chịu.",
 d6:"- Hai bên cam kết thực hiện đầy đủ các điều khoản đã ghi trong hợp đồng. Trong quá trình thực hiện nếu có khó khăn trở ngại phải thông báo và cùng nhau bàn bạc giải quyết. Trường hợp điều chỉnh phải có phụ lục hợp đồng hai bên ký kết, bản phụ lục được coi như một bộ phận của bản hợp đồng. Bên nào tự ý gây thiệt hại, bên đó phải chịu trách nhiệm trước pháp luật và bồi thường thiệt hại do mình gây nên.\n- Hợp đồng có giá trị kể từ ngày bên mua ký, được lập thành 02 (hai) bản có giá trị pháp lý như nhau. Mỗi bên giữ 01 (một) bản.\n- Sau khi hoàn thành việc bàn giao, nhận hàng, chứng từ đầy đủ và thanh toán, các bên không có ý kiến gì bằng văn bản, thì hợp đồng tự động hết hiệu lực và đương nhiên được thanh lý."},
bb:{dt:"Theo các hạng mục công việc được quy định trong bảng báo giá.",dg:"- Thực hiện đúng quy trình và yêu cầu của Chủ đầu tư đưa ra.",cc:"- Dựa theo bảng báo giá.\n- Các tài liệu khác có liên quan.\n- Bảng kê các hạng mục dưới đây:",
 soban:"02"}};
const CHUC=["Giám Đốc","P. Giám Đốc","Kế Toán","Nhân Viên"];
const xChon=(g,v)=>g.chon?g.chon.find(x=>x.toLowerCase()===one(v).toLowerCase())||v:v;   // hồ sơ cũ ghi "Giám đốc" vẫn khớp "Giám Đốc"
const DOTS="......................................",xNguoi=(a,b)=>({t:"p",h:1,x:["- Ông/Bà: ",xF(a,"Họ tên",{dots:DOTS,w:22}),"\u00a0\u00a0 Chức vụ: ",xF(b,"Chức vụ",{dots:"......................",chon:CHUC})]}),xGio=(n,k)=>({t:"p",x:[n,xF(k+"g","8 giờ 00",{dots:"......",w:9})," ",xF(k+"n","",{d:1})]});
const HXM={
dn:[{t:"cols",l:[[xF("bshort","Tên công ty viết gọn",{b:1,w:27})],["Số: ",xF("so","",{w:4}),"/ĐNTT/",{v:"nam"}]],r:[...QH,xNg]},
 {t:"p",a:"center",x:[{s:"GIẤY ĐỀ NGHỊ THANH TOÁN",b:1,z:16}],tr:16},{t:"p",a:"center",x:[xI("(V/v: Cung cấp "),xF("vv","ghế văn phòng",{i:1,w:16}),xI(")")],sau:10},
 {t:"r",l:[xB("Kính gửi: ")],k:"kh",ph:"Tên công ty khách",b:1},
 {t:"p",h:1,x:["- Căn cứ Biên bản nghiệm thu và bàn giao hàng hóa ",xF("ngbg","",{d:1}),";"]},{t:"p",h:1,x:["- Căn cứ công nợ thực tế giữa hai bên tính đến thời điểm hiện tại."]},
 {t:"r",l:["Theo khối lượng hàng: "],k:"khoi",ph:"4 ghế văn phòng",x:[", được bàn giao ",{r:"ngbg",d:1},"."]},
 {t:"p",x:[xB("Nội dung thanh toán:")],keep:1},
 {t:"p",h:1,x:["- Tổng giá trị đơn hàng",{k:"vat",sel:1}," là ",xF("tong","5184000",{m:1,b:1,w:10}),xB(" VNĐ "),xI("(Bằng chữ: "),{v:"tongchu",i:1},xI(").")]},
 {t:"p",h:1,neu:o=>hsGia(xV(o,"datra"))>0,x:["- Số tiền đã thanh toán trước: ",xF("datra","0",{m:1,b:1,w:10}),xB(" VNĐ.")]},
 {t:"p",h:1,x:["- Số tiền còn lại đề nghị thanh toán là: ",{v:"conlai",b:1},xB(" VNĐ "),xI("(Bằng chữ: "),{v:"conchu",i:1},xI(").")]},
 {t:"p",h:1,x:["- Vì vậy, Công ty chúng tôi kính đề nghị Quý Công ty thanh toán cho công ty chúng tôi với số tiền nêu trên."]},
 {t:"p",h:1,x:["- Thời hạn thanh toán: trong vòng ",xF("han","",{w:3})," ngày kể từ ngày nhận được hồ sơ đầy đủ gồm ",{r:"hs1"},"."]},
 {t:"p",x:["Công nợ xin được gửi về:"],keep:1},{t:"r",l:["Số TK: "],k:"bstk",ph:"Số tài khoản",b:1},{t:"r",l:["Tại: "],k:"bnh",ph:"Tên ngân hàng, chi nhánh",b:1},{t:"r",l:["Người thụ hưởng: "],k:"bten",ph:"Tên công ty bên bán",b:1},
 ...HXD.dn.kt.split("\n").map(s=>({t:"p",x:[s]})),{t:"cols",tr:8,can:115,w:[150,317],la:"left",l:[[],[xI("Nơi nhận:")],[xI("- Như trên;")],[xI("- Lưu.")]],r:[[{r:"bten",b:1}]]}],
hd:[{t:"cols",l:[[xF("bshort","Tên công ty viết gọn",{b:1,w:27})],["Số: ",xF("so","",{w:4}),"/HĐKT/",{v:"nam"}]],r:[...QH,xNg]},
 {t:"p",a:"center",x:[{s:"HỢP ĐỒNG KINH TẾ",b:1,z:16}],tr:16,sau:8},...HXD.hd.cc.split("\n").map(s=>({t:"p",x:[xI(s)]})),
 {t:"p",x:["Hôm nay, ",{r:"ngay",d:1},", chúng tôi gồm có:"]},
 {t:"r",l:[xB("BÊN MUA (BÊN A): ")],k:"kh",ph:"Tên công ty khách",b:1,tr:4},{t:"r",l:["Mã số thuế: "],k:"amst"},{t:"r",l:["Địa chỉ: "],k:"adc"},{t:"p",x:["Đại diện (Ông/Bà): ",xF("add","Họ tên",{b:1,w:24}),"\u00a0\u00a0\u00a0\u00a0 Chức vụ: ",xF("acv","Chức vụ bên A",{dots:"......................",chon:CHUC})]},
 {t:"r",l:[xB("BÊN BÁN (BÊN B): ")],k:"bten",ph:"Tên công ty bên bán",b:1,tr:4},{t:"r",l:["Mã số thuế: "],k:"bmst"},{t:"r",l:["Địa chỉ: "],k:"bdc"},{t:"p",x:["Đại diện (Ông/Bà): ",xF("bdd","Họ tên",{b:1,w:24}),"\u00a0\u00a0\u00a0\u00a0 Chức vụ: ",xF("bcv","Chức vụ bên B",{dots:"......................",chon:CHUC})]},{t:"r",l:["Tài khoản số: "],k:"bstk"},{t:"r",l:["Tại: "],k:"bnh"},
 {t:"p",x:["Sau khi thảo luận và thống nhất, hai bên đồng ý ký hợp đồng mua bán với nội dung như sau:"],tr:4},
 xH("ĐIỀU 1: NỘI DUNG HÀNG HÓA, GIÁ CẢ VÀ QUY CÁCH PHẨM CHẤT SẢN PHẨM"),xH("1.1 Nội dung hàng hóa và giá cả"),{t:"b",gia:1},{t:"p",a:"center",x:[xI("(Bằng chữ: "),{v:"hchu",i:1},xI(")")],tr:4},{t:"t",k:"d1"},xH("1.2 Quy cách phẩm chất hàng hóa"),{t:"t",k:"d12"},
 xH("ĐIỀU 2: PHƯƠNG THỨC GIAO NHẬN VÀ BẢO HÀNH"),{t:"p",h:1,x:["- Thời hạn giao hàng: ",xF("tg","",{w:4})," ngày kể từ khi hai bên ký hợp đồng."]},{t:"t",k:"d2"},{t:"r",h:1,l:["- Địa điểm giao hàng: "],k:"dd",ph:"Nơi giao hàng"},{t:"r",h:1,l:["- Địa điểm bảo hành: "],k:"dbh"},
 {t:"p",h:1,x:["- Bên B có trách nhiệm bảo hành ",xF("bh","",{w:4})," tháng các sản phẩm đã bán cho bên A kể từ ngày ký biên bản nghiệm thu bàn giao hàng hóa."]},{t:"t",k:"d22"},
 xH("ĐIỀU 3: THỜI HẠN VÀ PHƯƠNG THỨC THANH TOÁN"),xH("3.1 Thời hạn thanh toán"),{t:"t",k:"d3"},{t:"p",x:[xB("3.2 Phương thức thanh toán: "),"Chuyển khoản, theo thông tin dưới đây:"],keep:1,tr:5},
 {t:"p",x:["Chủ tài khoản: ",{r:"bten",b:1}]},{t:"p",x:["Số tài khoản: ",{r:"bstk",b:1}]},{t:"p",x:["Ngân hàng: ",{r:"bnh"}]},
 xH("ĐIỀU 4: TRÁCH NHIỆM VÀ CAM KẾT CỦA CÁC BÊN KÝ HỢP ĐỒNG"),xH("4.1 Trách nhiệm của bên A"),{t:"t",k:"d41"},xH("4.2 Trách nhiệm của bên B"),{t:"t",k:"d42"},xH("ĐIỀU 5: XỬ LÝ KHI CÓ TRANH CHẤP"),{t:"t",k:"d5"},xH("ĐIỀU 6: ĐIỀU KHOẢN CHUNG"),{t:"t",k:"d6"},
 {t:"cols",tr:14,can:115,w:[233,234],l:[[xB("ĐẠI DIỆN BÊN A")]],r:[[xB("ĐẠI DIỆN BÊN B")]]}],
bb:[...QH.map(x=>({t:"p",a:"center",x,sau:0})),{t:"p",a:"center",x:[{s:"BIÊN BẢN NGHIỆM THU VÀ BÀN GIAO",b:1,z:16}],tr:18,sau:10},
 xH("I. Đối tượng nghiệm thu"),{t:"p",x:[HXD.bb.dt]},xH("II. Địa điểm nghiệm thu"),{t:"r",h:1,l:["- "],k:"dd",ph:"Nơi bàn giao"},
 xH("III. Thành phần tham gia"),{t:"r",l:["1. Đại diện Chủ đầu tư: "],k:"kh",ph:"Tên công ty khách",b:1},xNguoi("a1","a1c"),xNguoi("a2","a2c"),{t:"r",l:["2. Đại diện nhà thầu: "],k:"bten",ph:"Tên công ty bên bán",b:1},xNguoi("b1","b1c"),xNguoi("b2","b2c"),
 xH("IV. Thời gian nghiệm thu"),xGio("Bắt đầu: ","bd"),xGio("Kết thúc: ","kt"),{t:"r",l:["Tại: "],k:"tai",or:"dd",ph:"Địa điểm (để trống thì lấy theo mục II)"},
 xH("V. Đánh giá quá trình cung cấp, lắp đặt"),{t:"p",h:1,x:[HXD.bb.dg]},xH("1. Tài liệu làm căn cứ nghiệm thu"),...HXD.bb.cc.split("\n").map(s=>({t:"p",h:1,x:[s]})),{t:"b"},xH("2. Kết luận"),{t:"p",h:1,x:["- Chấp nhận nghiệm thu, bàn giao hàng hóa đưa vào sử dụng."]},
 {t:"p",h:1,x:["- Biên bản được lập thành ",xF("soban","Số bản",{w:7,n:1})," bản có giá trị pháp lý như nhau, chủ đầu tư giữ ",{v:"banA"}," bản, nhà thầu giữ ",{v:"banB"}," bản."]},
 {t:"cols",tr:14,can:115,w:[233,234],l:[[xB("ĐẠI DIỆN CHỦ ĐẦU TƯ")]],r:[[xB("ĐẠI DIỆN NHÀ THẦU")]]}]};
const xV=(o,k)=>o[k]??HXD[o.loai][k]??"";
/* đọc số tiền thành chữ */
function docSo(n){
  n=Math.round(n);if(!(n>0))return "";const C="không một hai ba bốn năm sáu bảy tám chín".split(" ");
  const ba=(x,full)=>{const t=Math.floor(x/100),c=Math.floor(x/10)%10,d=x%10,r=[];if(t||full)r.push(C[t]+" trăm");if(c===1)r.push("mười");else if(c>1)r.push(C[c]+" mươi");else if(d&&(t||full))r.push("lẻ");if(d)r.push(d===1&&c>1?"mốt":d===5&&c>0?"lăm":C[d]);return r.join(" ")};
  const duoiTy=(x,full)=>{const r=[];[[Math.floor(x/1e6),"triệu"],[Math.floor(x/1e3)%1000,"nghìn"],[x%1000,""]].forEach(([v,u])=>{if(v)r.push(ba(v,full||r.length>0)+(u?" "+u:""))});return r.join(" ")};
  const ty=Math.floor(n/1e9),du=n%1e9;return ((ty?duoiTy(ty,false)+" tỷ":"")+(du?(ty?" ":"")+duoiTy(du,!!ty):"")).trim()+" đồng";
}
const hoaDau=s=>s?s[0].toUpperCase()+s.slice(1):s;
const xBan=(o,f)=>{const s=one(xV(o,"soban")),n=parseInt(s,10);return n>1?(s[0]==="0"?pad(f(n/2)):String(f(n/2))):"......"};   // chia số bản cho hai bên, lẻ thì chủ đầu tư giữ nhiều hơn
const HXV={banA:o=>xBan(o,Math.ceil),banB:o=>xBan(o,Math.floor),nam:o=>(/^\d{4}/.test(xV(o,"ngay"))?o.ngay:today()).slice(0,4),tongchu:o=>docSo(hsGia(xV(o,"tong"))),con:o=>Math.max(0,hsGia(xV(o,"tong"))-hsGia(xV(o,"datra"))),conlai:o=>hsTien(HXV.con(o)),conchu:o=>docSo(HXV.con(o)),hchu:o=>hoaDau(docSo(hsTinh(o).tong))};
const xNgay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?`ngày ${s.slice(8)} tháng ${+s.slice(5,7)<3?s.slice(5,7):+s.slice(5,7)} năm ${s.slice(0,4)}`:"ngày ...... tháng ...... năm ..........";
function xRun(g,o){                                       // một mẩu chữ -> chữ in ra
  if(typeof g==="string")return {s:g};if(g.s!=null)return g;const k=g.k||g.r,st={b:g.b,i:g.i};
  if(g.v)return {...st,s:HXV[g.v](o)};if(g.sel)return {s:N(xV(o,k))?` đã bao gồm VAT (${N(xV(o,k))}%)`:""};
  const v=xChon(g,one(xV(o,k)))||(g.or?one(xV(o,g.or)):"");if(g.d)return {...st,s:xNgay(v)};if(g.m)return {...st,s:v?hsTien(hsGia(v)):"......"};return {...st,s:v||g.dots||"............"};
}
function xOut(o){                                         // khối nhập -> khối in
  const R=l=>l.map(g=>xRun(g,o)),out=[];
  for(const b of HXM[o.loai]){if(b.neu&&!b.neu(o))continue;
    if(b.t==="cols")out.push({...b,l:b.l.map(R),r:b.r.map(R)});
    else if(b.t==="b")out.push(b);
    else if(b.t==="t")String(xV(o,b.k)).split("\n").map(s=>s.trim()).filter(Boolean).forEach((s,i)=>out.push({t:"p",a:"both",h:/^- /.test(s),tr:i?0:b.tr,x:[{s,i:b.i}]}));
    else if(b.t==="r")out.push({...b,t:"p",a:"both",x:R([...b.l,{k:b.k,b:b.b,or:b.or},...(b.x||[])])});
    else out.push({...b,a:b.a||(b.keep?"left":"both"),x:R(b.x)})}
  return out;
}
const xBang=(o,b)=>{const q=hsTinh(o),v=N(o.vat);return b.gia?{q,w:[35,172,40,38,84,98],c:["STT","Tên hàng hóa","ĐVT","SL","Đơn giá","Thành tiền"],a:["center","left","center","center","right","right"],d:q.l.map((r,i)=>[String(i+1),r.ten,one(r.dvt),hsTien(r.sl),hsTien(r.dg),hsTien(r.tt)]),f:v?[["Tổng (chưa bao gồm VAT)",q.cong],[`VAT (${v}%)`,q.vat],["Thành tiền (đã bao gồm VAT)",q.tong]]:[["Tổng cộng",q.tong]]}
  :{q,w:[45,262,70,90],c:["STT","Tên sản phẩm","ĐVT","Số lượng"],a:["center","left","center","center"],d:q.l.map((r,i)=>[String(i+1),r.ten,one(r.dvt),hsTien(r.sl)]),f:[]}};

function hxLayout(o){
  const X=HSP.l,W=467,pages=[],B=HZ.bang,ND=HZ.nd,LB=14.5;let ops,y;
  const page=()=>{ops=[];pages.push(ops);y=HSP.t},room=h=>{if(y+h>HSP.h-HSP.b&&y>HSP.t){page();return true}return false},ln=(a,b,c,d)=>ops.push({t:"l",x1:a,y1:b,x2:c,y2:d});
  const words=runs=>{const L=[];let gap=true;for(const r of runs)for(const s of hsClean(r.s).replace(/\n/g," ").split(/( +)/)){if(!s)continue;if(s[0]===" "){gap=true;continue}const p={s,f:r.b?"b":r.i?"i":"r",u:r.u,z:r.z||ND};if(gap||!L.length)L.push([p]);else L[L.length-1].push(p);gap=false}return L};
  const len=w=>w.reduce((t,p)=>t+hsLen(p.s,p.f,p.z),0);
  const lines=(runs,w)=>{const out=[];let cur=[],l=0;for(const x of words(runs)){const n=len(x),g=hsLen(" ",x[0].f,x[0].z);if(cur.length&&l+g+n>w){out.push({x:cur,l});cur=[];l=0}l+=(cur.length?g:0)+n;cur.push(x)}if(cur.length)out.push({x:cur,l,cuoi:1});return out};
  const draw=(L,x,w,yy,a)=>{const n=L.x.length,g0=hsLen(" ",L.x[0][0].f,L.x[0][0].z),g=a==="both"&&!L.cuoi&&n>1&&L.l>w*.6?g0+(w-L.l)/(n-1):g0;let c=a==="center"?x+(w-L.l)/2:a==="right"?x+w-L.l:x;const s0=c;
    L.x.forEach((wd,i)=>{for(const p of wd){const l=hsLen(p.s,p.f,p.z);ops.push({t:"x",s:p.s+(p===wd[wd.length-1]&&i<n-1?" ":""),x:c,y:yy,z:p.z,f:p.f,w:l});c+=l}if(i<n-1)c+=g});if(L.x.every(wd=>wd[0].u))ln(s0,yy+2.6,c,yy+2.6)};
  const lh=L=>Math.max(...L.x.flat().map(p=>p.z))*1.29;
  page();
  const BL=xOut(o);
  for(const [bi,b] of BL.entries()){
    y+=b.tr||0;
    if(b.t==="cols"){const w=b.w||[193,274];room(b.can||60);const side=(ls,x,ww,a)=>{let yy=y;for(const r of ls){const L=lines(r,ww);if(!L.length){yy+=ND*1.32;continue}for(const l of L){yy+=lh(l);draw(l,x,ww,yy-4.5,a)}yy+=1.5}return yy};
      y=Math.max(side(b.l,X,w[0]-6,b.la||"center"),side(b.r,X+w[0],w[1],"center"));continue}
    if(b.t==="p"){let runs=b.x,hang=0;const f=runs[0]&&runs[0].s;if(b.h&&/^- /.test(f)){runs=[{...runs[0],s:f.slice(2)},...runs.slice(1)];hang=12}
      const L=lines(runs,W-hang);if(!L.length)continue;if(b.keep)room(lh(L[0])*L.length+40);const nx=BL[bi+1];if(nx&&nx.t==="cols")room(lh(L[0])*L.length+3+(nx.tr||0)+(nx.can||0));   // đoạn cuối đi cùng chữ ký
      L.forEach((l,i)=>{const h=lh(l);room(!i&&L.length>1?h*2:h);y+=h;if(!i&&hang)ops.push({t:"x",s:"-",x:X+2,y:y-4.5,z:ND,f:"r",w:4});draw(l,X+hang,W-hang,y-4.5,b.a)});y+=b.sau??3;continue}
    const T=xBang(o,b),xs=[X];T.w.forEach(w=>xs.push(xs[xs.length-1]+w));
    const cell=(L,x,w,h,f,a)=>{const y0=y+h/2+B*.33-(L.length-1)*LB/2;L.forEach((s,k)=>{let z=B,l=hsLen(s,f,z);if(l>w-6){z=z*(w-6)/l;l=w-6}ops.push({t:"x",s,x:a==="center"?x+(w-l)/2:a==="right"?x+w-4-l:x+4,y:y0+k*LB,z:Math.round(z*10)/10,f,w:l})})};
    const row=(L,h,f,al)=>{L.forEach((l,i)=>cell(l,xs[i],T.w[i],h,f,al[i]));xs.forEach(x=>ln(x,y,x,y+h));y+=h;ln(X,y,X+W,y)},head=()=>{ops.push({t:"r",x:X,y,w:W,h:22});ln(X,y,X+W,y);row(T.c.map(s=>[s]),22,"b",T.c.map(()=>"center"))};
    y+=3;room(80);head();
    for(const r of T.d){const L=r.map((s,i)=>i===1?hsWrap(s,"r",B,T.w[1]-8):[hsClean(s)]),h=Math.max(22,L[1].length*LB+8);if(room(h))head();row(L,h,"r",T.a)}
    if(T.f.length){room(T.f.length*21);for(const [a,v] of T.f){cell([a],X,xs[5]-X,21,"b","center");cell([hsTien(v)],xs[5],T.w[5],21,"b","right");for(const x of [X,xs[5],X+W])ln(x,y,x,y+21);y+=21;ln(X,y,X+W,y)}}
    y+=6;
  }
  pages.forEach((p,i)=>{if(i){const s=String(i+1),l=hsLen(s,"r",ND);p.push({t:"x",s,x:X+(W-l)/2,y:38,z:ND,f:"r",w:l})}});
  return pages;
}
function hxDocx(o){
  const K=hsWord(),ND=HZ.nd,B=HZ.bang,rr=(r,z=ND)=>r.s?`<w:r><w:rPr>${r.b?"<w:b/>":""}${r.i?"<w:i/>":""}<w:sz w:val="${(r.z||z)*2}"/><w:szCs w:val="${(r.z||z)*2}"/>${r.u?'<w:u w:val="single"/>':""}</w:rPr><w:t xml:space="preserve">${K.X(r.s.replace(/\n/g," "))}</w:t></w:r>`:"";
  const para=(b,a)=>{let x=b.x,pre="",ind="";const f=x[0]&&x[0].s;if(b.h&&/^- /.test(f)){x=[{...x[0],s:f.slice(2)},...x.slice(1)];pre='<w:r><w:t>-</w:t></w:r><w:r><w:tab/></w:r>';ind='<w:ind w:left="240" w:hanging="240"/>'}
    return `<w:p><w:pPr>${b.keep||b.noi?"<w:keepNext/>":""}<w:spacing w:before="${(b.tr||0)*20}" w:after="${(b.sau??3)*20}" w:line="276" w:lineRule="auto"/>${ind}<w:jc w:val="${a||b.a}"/></w:pPr>${pre}${x.map(r=>rr(r)).join("")}</w:p>`};
  const L=xOut(o);let body="";
  L.forEach((b,i)=>{
    if(b.t==="cols"){const w=b.w||[193,274],col=(ls,a)=>ls.map(x=>para({x,sau:1},a)).join("");body+=(b.tr?K.p("",undefined,`<w:keepNext/><w:spacing w:before="0" w:after="0" w:line="${b.tr*20}" w:lineRule="exact"/>`):"")+K.tbl(w,K.tr(K.tc(w[0],col(b.l,b.la||"center"),{top:1})+K.tc(w[1],col(b.r,"center"),{top:1}),b.can||20),"single",1)}
    else if(b.t==="p")body+=para({...b,noi:L[i+1]&&L[i+1].t==="cols"});
    else{const T=xBang(o,b),row=(r,f,al,h,x="",fill="")=>K.tr(r.map((s,i)=>K.tc(T.w[i],K.p(K.run(s,B,f),al[i]),{fill})).join(""),h,x);
      body+=K.tbl(T.w,row(T.c,1,T.c.map(()=>"center"),22,"<w:tblHeader/>","F0F0F0")+T.d.map(r=>row(r,0,T.a,22)).join("")+T.f.map(([a,v])=>K.tr(K.tc(369,K.p(K.run(a,B,1),"center"),{span:5})+K.tc(98,K.p(K.run(hsTien(v),B,1),"right")),21)).join(""))+K.p("",undefined,'<w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/>')}
  });
  return K.pack(body+(L[L.length-1].t==="cols"?K.p("",undefined,'<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'):""));
}

/* màn hình nhập: cũng là một tờ giấy, dựng từ cùng các khối */
const HXS={};let hx=null,hxDelId="",hxDelT=null,hxT=null;
function hxNew(t){const l=hsAll("*").find(x=>x.o.loai&&x.o.loai!=="bg"),o={id:"",loai:t,ngay:today(),items:[hsItem()],vat:hsVat(today()),kh:"",amst:"",adc:"",add:"",acv:"Giám Đốc",dd:""};for(const k of HX_SELL)o[k]=(l&&l.o[k])||HX_ME[k];o.g={acv:2};for(const k of HX_SELL)if(o[k])o.g[k]=2;o.so=String(Math.max(0,...hsAll(t).map(x=>parseInt(x.o.so,10)||0))+1).padStart(2,"0");return o}
const hxDraft=()=>lsSet("sbh.hx."+hx.loai,JSON.stringify(hx));
function xHtml(g){
  if(typeof g==="string")return esc(g);const c=(g.b?"vxb ":"")+(g.i?"vxi ":"")+(g.u?"vxu":"");
  if(g.s!=null)return `<span class="${c}">${esc(g.s)}</span>`;if(g.v)return `<span class="vxt ${c}" data-xv="${g.v}"></span>`;if(g.r)return `<span class="vxt ${c}" data-xr="${g.r}"${g.d?' data-d="1"':""}></span>`;
  const v=xChon(g,xV(hx,g.k));if(g.sel)return ` đã bao gồm VAT <select class="gi gx" data-xf="vat" aria-label="Thuế VAT">${[[8,"8%"],[10,"10%"],[0,"không ghi"]].map(([a,b])=>`<option value="${a}"${N(v)===a?" selected":""}>${b}</option>`).join("")}</select>`;
  if(g.chon)return `<select class="gi gx ${c}" data-xf="${g.k}" aria-label="${esc(g.ph)}"><option value="">Chọn chức vụ</option>${[...g.chon,...(v&&!g.chon.includes(v)?[v]:[])].map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("")}</select>`;
  if(g.d)return `<input class="gi gx ${c}" type="date" data-xf="${g.k}" value="${esc(v)}" aria-label="Ngày">`;
  return `<input class="gi gx ${c}" data-xf="${g.k}" value="${esc(v)}" placeholder="${esc(g.ph)}" autocomplete="off" aria-label="${esc(g.ph||g.k)}" style="width:${Math.max(g.w||10,2)}ch"${g.m?' inputmode="decimal"':g.n?' inputmode="numeric"':""}>${g.m?`<span class="vxm" data-xm="${g.k}"></span>`:""}`;
}
function hxFill(){
  const P=(x,c)=>`<div class="${c}">${x.map(xHtml).join("")}</div>`;
  $("#hx-form").innerHTML=HXM[hx.loai].map(b=>{
    if(b.t==="cols"){const w=b.w||[193,274];return `<div class="vxcols" style="grid-template-columns:${w[0]}fr ${w[1]}fr"><div class="${b.la==="left"?"":"vxc"}">${b.l.map(x=>P(x,"vxl")).join("")}</div><div class="vxc">${b.r.map(x=>P(x,"vxl")).join("")}</div></div>`}
    if(b.t==="r")return `<label class="vxr">${b.l.map(xHtml).join("")}<textarea class="gi ${b.b?"vxb":""}" rows="1" data-g data-xf="${b.k}" placeholder="${esc(b.ph||"")}">${esc(xV(hx,b.k))}</textarea>${b.x?"":""}</label>`+(b.x?P(["Được bàn giao ",...b.x.slice(1)],"vxp"):"");
    if(b.t==="t")return `<textarea class="gi vxk ${b.i?"vxi":""}" rows="1" data-g data-xf="${b.k}" aria-label="Nội dung điều khoản">${esc(xV(hx,b.k))}</textarea>`;
    if(b.t==="b")return `<div class="hbang"><table class="hstb ${b.gia?"vxg":"vxk4"}"><thead><tr>${(b.gia?["STT","Tên hàng hóa","ĐVT","SL","Đơn giá","Thành tiền"]:["STT","Tên sản phẩm","ĐVT","Số lượng"]).map(s=>`<th>${s}</th>`).join("")}<th aria-label="Xóa"></th></tr></thead><tbody id="hx-rows" data-gia="${b.gia?1:""}"></tbody>${b.gia?`<tfoot><tr><td colspan="5" class="c">Tổng (chưa bao gồm VAT)</td><td class="r num" id="hx-cong"></td><td></td></tr><tr><td colspan="5" class="c">VAT <select class="gi" data-xf="vat" aria-label="Thuế VAT">${[[8,"8%"],[10,"10%"],[0,"không ghi"]].map(([a,s])=>`<option value="${a}"${N(hx.vat)===a?" selected":""}>${s}</option>`).join("")}</select></td><td class="r num" id="hx-tv"></td><td></td></tr><tr><td colspan="5" class="c">Thành tiền (đã bao gồm VAT)</td><td class="r num" id="hx-tong"></td><td></td></tr></tfoot>`:""}</table></div><button class="gthem" type="button" data-act="hx-more">+ Thêm dòng</button>`;
    return P(b.x,"vxp"+(b.a==="center"?" vxc":"")+(b.keep?" vxh":"")+(b.x[0].z===16?" vxtd":""))}).join("");
  const n=HX_TEN[hx.loai];$("#hx-h").textContent=hx.id?`Đang sửa: ${n} số ${one(hx.so)}`:n+" mới";$("#hx-clear").textContent=hx.id?"Tạo mới":"Xóa trắng";$("#hx-luu").textContent="Lưu "+n.toLowerCase();
  const l=hsAll("*").filter(x=>x.o.id!==hx.id).slice(0,60);$("#hx-src").innerHTML=`<option value="">${l.length?"Chọn hồ sơ để lấy khách hàng, hàng hóa…":"Chưa có hồ sơ nào đã lưu"}</option>`+l.map(({o})=>`<option value="${esc(o.id)}">${esc(HX_TEN[o.loai||"bg"]+" "+one(o.so)+" · "+one(o.kh)+" · "+hsDmy(o.ngay))}</option>`).join("");
  hxRows();for(const t of document.querySelectorAll("#hx-form [data-g]"))donGrow(t);hxSums();hxPrev(0);
}
function hxRows(){
  const e=$("#hx-rows");if(!e)return;const gia=!!e.dataset.gia;
  e.innerHTML=hx.items.map((x,i)=>`<tr><td class="c">${i+1}</td><td><textarea class="hc" rows="1" data-xi="${i}" data-k="ten" aria-label="Tên hàng dòng ${i+1}" placeholder="Gõ tên, qui cách">${esc(x.ten)}</textarea></td><td><input class="hc c" data-xi="${i}" data-k="dvt" value="${esc(x.dvt)}" autocomplete="off" aria-label="Đơn vị tính dòng ${i+1}"></td><td><input class="hc c num" data-xi="${i}" data-k="sl" type="number" inputmode="decimal" min="0" step="any" value="${esc(x.sl)}" aria-label="Số lượng dòng ${i+1}"></td>${gia?`<td><input class="hc r num" data-xi="${i}" data-k="gia" inputmode="decimal" value="${esc(x.gia)}" autocomplete="off" placeholder="1150" aria-label="Đơn giá dòng ${i+1}"></td><td class="r num" data-xt="${i}"></td>`:""}<td class="c"><button type="button" class="hxoa" data-act="hx-rm" data-i="${i}" aria-label="Xóa dòng ${i+1}">✕</button></td></tr>`).join("");
  for(const t of e.querySelectorAll("textarea"))donGrow(t);
}
function hxSums(){
  const q=hsTinh(hx),S=(i,v)=>{const e=$(i);if(e)e.textContent=v};S("#hx-cong",hsTien(q.cong));S("#hx-tv",N(hx.vat)?hsTien(q.vat):"");S("#hx-tong",hsTien(q.tong));
  for(const e of document.querySelectorAll("#hx-rows [data-xt]")){const x=hx.items[+e.dataset.xt],v=Math.round(N(x.sl)*hsGia(x.gia));e.textContent=v?hsTien(v):""}
  for(const e of document.querySelectorAll("#hx-form [data-xv]"))e.textContent=HXV[e.dataset.xv](hx)||"......";
  for(const e of document.querySelectorAll("#hx-form [data-xr]")){const v=one(xV(hx,e.dataset.xr));e.textContent=e.dataset.d?xNgay(v):v||"......"}
  for(const e of document.querySelectorAll("#hx-form [data-xm]")){const v=hsGia(xV(hx,e.dataset.xm));e.textContent=v?" = "+hsTien(v):""}
}
function hxPrev(ms=350){clearTimeout(hxT);hxT=setTimeout(async()=>{const el=$("#hx-prev");try{await hsFonts();el.innerHTML=hxLayout(hx).map(hsSvg).join("")}catch(e){el.innerHTML=`<div class="empty">Chưa tải được phông chữ. Mở app khi có mạng rồi thử lại.</div>`}},ms)}
/* ---------- TÌM HỒ SƠ ĐÃ LƯU ---------- */
const hsQ={};                                               // chữ đang tìm, riêng từng mục
function hsKhop(q){                                         // trả về hàm kiểm tra một hồ sơ
  const ng=[];let s=" "+norm(q).replace(/\s+/g," ").trim()+" ";
  const nam=y=>y&&(y.length===2?"20"+y:y),them=(d,m,y)=>{ng.push({d:d&&+d,m:m&&+m,y:y&&+nam(y)});return " "};
  s=s.replace(/ (\d{4})-(\d{1,2})-(\d{1,2})(?= )/g,(_,y,m,d)=>them(d,m,y))
     .replace(/ (?:ngay )?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})(?= )/g,(_,d,m,y)=>them(d,m,y))
     .replace(/ (?:thang )?(\d{1,2})[\/.-](\d{4})(?= )/g,(_,m,y)=>them(0,m,y))
     .replace(/ (?:ngay )?(\d{1,2})[\/.-](\d{1,2})(?= )/g,(_,d,m)=>them(d,m))
     .replace(/ (?:ngay (\d{1,2}) )?thang (\d{1,2})(?: nam (\d{4}))?(?= )/g,(_,d,m,y)=>them(d,m,y))
     .replace(/ ngay (\d{1,2})(?= )/g,(_,d)=>them(d)).replace(/ nam (\d{4})(?= )/g,(_,y)=>them(0,0,y));
  const tu=s.split(" ").filter(Boolean);
  return ({d,o})=>{
    const ngay=[d,o.ngay].filter(x=>/^\d{4}-/.test(x||"")).map(x=>x.split("-").map(Number));
    if(!ng.every(n=>ngay.some(([y,m,dd])=>(!n.d||n.d===dd)&&(!n.m||n.m===m)&&(!n.y||n.y===y))))return false;
    const chu=norm([o.loai==="bb"?"":"số "+one(o.so),one(o.kh),one(o.tieu),HX_TEN[o.loai||"bg"],one(o.nv),one(o.dc),one(o.adc),one(o.add),one(o.vv),...(o.items||[]).map(x=>one(x.ten))].join(" | "));
    return tu.every(t=>chu.includes(t)||/^\d{4}$/.test(t)&&ngay.some(x=>x[0]===+t))}}
function hsLoc(p,loai){                                     // p: "hs" hoặc "hx"; trả về danh sách đã lọc + dòng nhắc
  const l=hsAll(loai),q=(hsQ[loai]||"").trim(),r=q?l.filter(hsKhop(q)):l,i=$(`#${p}-q`);
  $(`#${p}-qw`).hidden=!l.length;if(i.value!==(hsQ[loai]||""))i.value=hsQ[loai]||"";
  $(`#${p}-lh`).textContent=`${HX_TEN[loai]} đã lưu${l.length?` (${q?r.length+"/":""}${l.length})`:""}`;
  return {l:r.slice(0,50),q,cuoi:r.length>50?`<div class="small muted">Đang hiện 50 hồ sơ mới nhất. Gõ vào ô tìm để thấy hồ sơ cũ hơn.</div>`:""}}
const hsNgay=(d,o)=>hsDmy(o.ngay)+(d!==o.ngay&&hsDmy(d)?` (lưu ${hsDmy(d)})`:"");
const hsKhong=(q,n)=>q?`<div class="empty">Không thấy hồ sơ nào khớp “${esc(q)}”.</div>`:`<div class="empty">Chưa có ${n} nào.</div>`;
for(const p of ["hs","hx"])$(`#${p}-q`).addEventListener("input",e=>{hsQ[hsTab]=e.target.value;p==="hs"?hsList():hxList()});
function hxList(){
  const {l,q,cuoi}=hsLoc("hx",hsTab),n=HX_TEN[hsTab];
  $("#hx-saved").innerHTML=l.length?l.map(({d,o})=>{const id=esc(o.id),t=o.loai==="dn"?HXV.con(o):o.loai==="hd"?hsTinh(o).tong:0;return `<div class="card dcard"><div class="row between"><div><b>${o.loai==="bb"?"":"Số "+esc(o.so)+" · "}${esc(one(o.kh)||"Chưa ghi tên khách")}</b><div class="small muted">${esc([hsNgay(d,o),n].filter(Boolean).join(" · "))}</div></div>${t?`<b class="num">${hsTien(t)}đ</b>`:""}</div><div class="row"><button class="btn" data-act="hx-open" data-id="${id}">Mở</button><button class="btn" data-act="hx-copy" data-id="${id}">Tạo bản sao</button><button class="btn danger${hxDelId===o.id?" armed":""}" data-act="hx-del" data-id="${id}">${hxDelId===o.id?"Bấm lần nữa":"Xóa"}</button></div></div>`}).join("")+cuoi:hsKhong(q,"hồ sơ");
}
function hxLoad(t){if(!HXS[t]){let o=null;try{o=JSON.parse(lsGet("sbh.hx."+t)||"null")}catch(e){}HXS[t]=o&&o.loai===t&&Array.isArray(o.items)?o:{...hxNew(t),auto:1}}return HXS[t]}
function renderHx(){
  hxLoad(hsTab);
  if(hx!==HXS[hsTab]){hx=HXS[hsTab];hxFill()}
  else if(hx.auto&&!$("#hx-form").contains(document.activeElement)){const n=hxNew(hsTab);if(n.so!==hx.so||n.ngay!==hx.ngay||n.bten!==hx.bten){hx=HXS[hsTab]={...n,auto:1};hxFill()}}
}
function hxCheck(){if(hx.loai==="dn"?!hsGia(xV(hx,"tong")):!hsTinh(hx).l.length){toast(hx.loai==="dn"?"Nhập tổng giá trị đơn hàng":"Nhập ít nhất một món hàng");return false}if(!one(hx.kh)){toast("Nhập tên khách hàng");return false}return true}
function hxSave(){hx.id=hsPut(hx);delete hx.auto;delete hx.g;hsVang();hxDraft();$("#hx-h").textContent=`Đang sửa: ${HX_TEN[hx.loai]} số ${one(hx.so)}`;$("#hx-clear").textContent="Tạo mới";hxList()}
function hxSet(o){delete o.auto;HXS[hsTab]=hx=o;hxDraft();hxFill();hxList();$("#hx-h").scrollIntoView({block:"center"})}
function hxFrom(s){                                       // lấy khách, hàng, tiền từ hồ sơ khác
  const o=hx,c=JSON.parse(JSON.stringify(s)),q=hsTinh(c),bg=(c.loai||"bg")==="bg",ten=x=>one(x.ten);
  o.kh=c.kh||"";if(bg?c.dc:c.adc)o.adc=bg?c.dc:c.adc;for(const k of ["amst","add","acv",...(bg?[]:HX_SELL)])if(c[k])o[k]=c[k];
  const dd=one(bg?c.noi:c.dd).replace(/^đến\s+/i,"");if(dd){o.dd=dd;if(o.loai==="bb")o.tai=one(c.tai)||dd}
  if(q.l.length){o.items=c.items.filter(x=>ten(x)).map(x=>({ten:x.ten,dvt:x.dvt,sl:x.sl,gia:x.gia}));const l=o.items;if(o.loai==="dn"){o.khoi=l.map(x=>{const t=ten(x);return hsTien(N(x.sl))+" "+t[0].toLowerCase()+t.slice(1)}).join(", ");const t=String(l[0].ten).split("\n")[0].trim();o.vv=l.length===1?t[0].toLowerCase()+t.slice(1):"nội thất"}}
  if(o.loai==="dn"){const t=q.tong||hsGia(c.tong);if(t)o.tong=String(t);if(c.loai==="bb"&&c.ngay)o.ngbg=c.bdn||c.ngay}
  if(c.vat!=null){o.vat=N(c.vat);o.vatSet=1}
}
function hxAct(a,el){
  const f=el.dataset.id&&hsAll(hsTab).find(x=>x.o.id===el.dataset.id);
  if(a==="hx-word"||a==="hx-pdf"){if(hxCheck())hsOut(hx,a==="hx-word"?"docx":"pdf",hxSave,()=>hxLayout(hx),()=>hxDocx(hx));return}
  if(a==="hx-save"){if(hxCheck()){hxSave();toast("Đã lưu "+HX_TEN[hx.loai].toLowerCase())}return}
  if(a==="hx-clear"){hxSet({...hxNew(hsTab),job:uid()});hx.auto=1;hsJob(hx.job);hxDraft();return}
  if(a==="hx-open"&&f){const o=JSON.parse(JSON.stringify(f.o));hsMo(o);hxSet(o);return}
  if(a==="hx-copy"&&f){const n=hxNew(hsTab),o={...JSON.parse(JSON.stringify(f.o)),id:"",so:n.so,ngay:n.ngay};delete o.at;delete o.t;delete o.job;hsMo(o);hxSet(o);return}
  if(a==="hx-del"&&f){clearTimeout(hxDelT);if(hxDelId!==f.o.id){hxDelId=f.o.id;hxDelT=setTimeout(()=>{hxDelId="";hxList()},4000);hxList();return}
    hxDelId="";days[f.d].hs=days[f.d].hs.filter(x=>x.id!==f.o.id);dayPut([f.d]);if(hx.id===f.o.id){hx.id="";hxDraft()}hxList();toast("Đã xóa");return}
  if(a==="hx-more"){hx.items.push(hsItem())}else if(a==="hx-rm"){const i=+el.dataset.i;if(hx.items.length>1)hx.items.splice(i,1);else hx.items=[hsItem()]}
  hsTay(hx,["items"]);hxDraft();hxRows();hxSums();hxPrev(0);if(a==="hx-more"){const t=document.querySelectorAll("#hx-rows textarea");t[t.length-1].focus()}
}
$("#hs-dx").addEventListener("input",e=>{const t=e.target,k=t.dataset.xf;if(t.id==="hx-src")return;
  if(k){hx[k]=t.value;if(t.dataset.g!=null)donGrow(t);if(k==="vat"){hx.vat=N(t.value);hx.vatSet=1}if(k==="ngay"&&t.value&&!hx.vatSet&&N(hx.vat)){hx.vat=hsVat(t.value);const s=$('#hx-form select[data-xf="vat"]');if(s)s.value=String(hx.vat)}
    for(const o of document.querySelectorAll(`#hx-form [data-xf="${k}"]`))if(o!==t)o.value=t.value;hsTay(hx,[k],t)}
  else if(t.dataset.xi!=null&&hx.items[+t.dataset.xi]){hx.items[+t.dataset.xi][t.dataset.k]=t.value;if(t.dataset.k==="ten")donGrow(t);hsTay(hx,["items"])}else return;
  hxDraft();hxSums();hxPrev()});
$("#hx-src").addEventListener("change",e=>{const f=hsAll("*").find(x=>x.o.id===e.target.value);if(!f)return;hxFrom(f.o);hx.job=f.o.job||f.o.id;hsMo(hx);delete hx.auto;hxDraft();hxFill();toast("Đã lấy thông tin từ "+HX_TEN[f.o.loai||"bg"].toLowerCase()+" "+one(f.o.so))});

/* ---------- NỐI BỐN HỒ SƠ: điền ở tab này thì các tab kia được gợi ý sẵn ----------
   job = mã bộ hồ sơ của một khách; g[ô]=1 là gợi ý (nền vàng), 2 là mặc định; tay=1 là đã có ô tự gõ. Ô tự gõ và hồ sơ đã lưu không bao giờ bị thay. */
const HSN={bg:{kh:"kh",dc:"adc",noi:"dd"},dn:{kh:"kh",ngbg:"ngbg"},hd:{kh:"kh",amst:"amst",adc:"adc",add:"add",acv:"acv",dd:"dd"},bb:{kh:"kh",dd:"dd",tai:"dd",a1:"add",a1c:"acv",b1:"bdd",b1c:"bcv",bdn:"ngbg"}};
for(const t of ["dn","hd","bb"])for(const k of HX_SELL)HSN[t][k]=k;
const hsJobNow=()=>lsGet("sbh.hsjob")||"",hsJob=j=>lsSet("sbh.hsjob",j),hsDr=t=>t==="bg"?hs:hxLoad(t),hsGhiNhap=o=>lsSet(o.loai==="bg"?"sbh.hs":"sbh.hx."+o.loai,JSON.stringify(o));
function hsTay(o,ks,el){                                 // người dùng vừa gõ vào các ô ks
  o.tay=1;o.ed=Date.now();delete o.auto;if(!o.job)o.job=o.id||uid();hsJob(o.job);if(o.g)for(const k of ks)delete o.g[k];
  if(el)el.classList.remove("goiy");if(ks[0]==="items")for(const e of document.querySelectorAll("#hs-rows,#hx-rows"))e.classList.remove("goiy");
}
function hsMo(o){delete o.g;o.job=o.job||o.id||uid();o.tay=1;o.ed=Date.now();hsJob(o.job)}   // mở, sao chép hoặc lấy từ hồ sơ có sẵn
const coHang=o=>o.items.some(x=>one(x.ten));
function hsLay(ds){                                      // gom thông tin đã gõ, tab sửa gần nhất được ưu tiên
  const F={};for(const o of ds){const g=o.g||{},M=HSN[o.loai];
    for(const k in M){const v=one(o[k]).replace(k==="noi"?/^đến\s+/i:/^$/,"");if(v&&!g[k]&&F[M[k]]==null)F[M[k]]=v}
    if(o.loai==="hd"&&one(o.add)&&!g.add&&F.acv==null&&one(o.acv))F.acv=one(o.acv);        // đã gõ tên người đại diện thì chức vụ mặc định cũng dùng được
    if(!g.items&&coHang(o)&&(!F.items||(!F.items.some(x=>hsGia(x.gia))&&o.items.some(x=>hsGia(x.gia)))))F.items=o.items.filter(x=>one(x.ten)).map(x=>({ten:x.ten,dvt:x.dvt,sl:x.sl,gia:x.gia}));
    if(o.vatSet&&F.vat==null)F.vat=N(o.vat)}
  return F;
}
function hsGoi(o,F){                                     // đặt gợi ý vào ô trống hoặc ô đang là gợi ý
  const g=o.g||(o.g={});let ch=false;const dat=(k,v)=>{if(v==null||v===""||(one(o[k])&&!g[k])||o[k]===v)return;o[k]=v;g[k]=1;ch=true};
  for(const k in HSN[o.loai])dat(k,F[HSN[o.loai][k]]);
  if(o.loai==="bb"){dat("b1",F.bdd||one(o.bdd));if(one(o.b1)&&one(o.b1)===one(F.bdd||o.bdd))dat("b1c",F.bcv||one(o.bcv))}
  if(F.vat!=null&&!o.vatSet&&N(o.vat)!==F.vat){o.vat=F.vat;g.vat=1;ch=true}
  if(F.items){
    if(o.loai==="dn"){const d=hxHang(F.items),q=hsTinh({items:F.items,vat:o.vat});dat("khoi",d.khoi);dat("vv",d.vv);if(q.tong)dat("tong",String(q.tong))}
    else if(!coHang(o)||g.items){const n=F.items.map(x=>({...hsItem(),...x}));if(JSON.stringify(n)!==JSON.stringify(o.items)){o.items=n;g.items=1;ch=true}}}
  return ch;
}
const hxHang=l=>{const t=String(l[0].ten).split("\n")[0].trim(),th=s=>s?s[0].toLowerCase()+s.slice(1):s;return {khoi:l.map(x=>hsTien(N(x.sl))+" "+th(one(x.ten))).join(", "),vv:l.length===1?th(t):"nội thất"}};
let hsLech="";                                            // tên khách của bộ hồ sơ đang làm, khi tab này là của khách khác
function hsNoi(t){
  hsLech="";let o=hsDr(t),j=hsJobNow();if(!o)return false;
  if(!j){const b=hs;if(!b||b.auto||!one(b.kh))return false;b.job=b.job||b.id||uid();b.ed=b.ed||1;hsGhiNhap(b);hsJob(j=b.job)}
  const F=hsLay(["bg","dn","hd","bb"].filter(x=>x!==t).map(hsDr).filter(x=>x&&x.job===j).sort((a,b)=>N(b.ed)-N(a.ed))),co=Object.keys(F).length>0,rieng=o.id||o.tay||(!o.auto&&!o.job);
  if(o.job!==j){
    if(rieng){if(!co||!F.kh)return false;if(norm(one(o.kh))!==norm(F.kh)){hsLech=F.kh;return false}o.job=j}
    else{if(!co&&!Object.values(o.g||{}).includes(1))return false;o={...(t==="bg"?hsNew():hxNew(t)),job:j};if(!co){o.auto=1;delete o.job}if(t==="bg")hs=o;else HXS[t]=o;if(co)hsGoi(o,F);hsGhiNhap(o);return true}
  }
  if(o.id||!co)return false;
  if(!hsGoi(o,F))return false;delete o.auto;hsGhiNhap(o);return true;
}
function hsTheo(){                                       // đổi tab này sang khách đang làm, bản cũ được cất vào danh sách
  const o=hsDr(hsTab);let m="";if(!o.id&&(one(o.kh)||coHang(o))){hsPut(o);m="Đã cất bản cũ vào danh sách"}
  const n={...(hsTab==="bg"?hsNew():hxNew(hsTab)),job:hsJobNow()};if(hsTab==="bg")hs=n;else HXS[hsTab]=n;hsNoi(hsTab);hsGhiNhap(hsDr(hsTab));if(hsTab==="bg")hsFill();else{hx=HXS[hsTab];hxFill()}renderHs();toast(m||"Đã điền theo khách đang làm");
}
function hsVang(){
  const o=hsDr(hsTab),g=(o&&o.g)||{},bg=hsTab==="bg";for(const e of document.querySelectorAll(bg?"#hs-form [data-hf]":"#hx-form [data-xf]"))e.classList.toggle("goiy",g[bg?e.dataset.hf:e.dataset.xf]===1);
  const r=$(bg?"#hs-rows":"#hx-rows");if(r)r.classList.toggle("goiy",g.items===1);
  const b=$("#hs-goi"),co=Object.values(g).includes(1);b.hidden=!hsLech&&!co;b.classList.toggle("lech",!!hsLech);
  b.innerHTML=hsLech?`<div>Bạn đang làm hồ sơ cho <b>${esc(hsLech)}</b>, còn tờ này là của <b>${esc(one(o.kh)||"khách khác")}</b>.</div><button class="btn primary" type="button" data-act="hs-theo">Làm tờ mới cho ${esc(hsLech)}</button>`:co?`<span class="goiy mau"></span> Ô nền vàng là gợi ý lấy từ hồ sơ khác. Sửa lại được, app không tự thay ô bạn đã gõ.`:"";
}

/* ---------- THỐNG KÊ ---------- */
const val=(r)=>metric==="sl"?r.sl:metric==="dt"?r.dt:r.lai;
const fmtMetric=v=>metric==="sl"?fmtN(v):vndShort(v);
function monthAgg(y){const out=[];for(let m=1;m<=12;m++){const f=y+"-"+pad(m)+"-01",t=y+"-"+pad(m)+"-31";out.push(sumSales(salesBetween(f,t)))}return out}
function cutoffMonth(y){const t=today();return y===+t.slice(0,4)?+t.slice(5,7):12}
function barChart(cur,prev,sel,clickable){
  const W=340,H=170,L=30,B=20,T=14,R=4,cw=(W-L-R)/12;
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
/* ---------- DASHBOARD ---------- */
const DPAL=["#4450B5","#F2A900","#1C9A8B","#E0592A","#7A3F9D","#0B6C93","#C94F7F","#7C93A3"];
const IC={money:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
  rec:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  box:'<path d="M3 7.5l9-4.5 9 4.5-9 4.5z"/><path d="M3 7.5v9l9 4.5 9-4.5v-9"/><path d="M12 12v9"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>'};
/* khách cũ / mới */
let curKh="moi";
function setKho(v){v=v||"";$("#f-kho").innerHTML=`<option value="">Chưa chọn kho</option>`+(v&&!KHO.includes(v)?[...KHO,v]:KHO).map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join("");$("#f-kho").value=v}
function setKh(v){curKh=v;for(const b of document.querySelectorAll("#f-kh button"))b.setAttribute("aria-pressed",String(b.dataset.kh===v))}
function khStat(list){const r={cu:{n:0,dt:0,sl:0},moi:{n:0,dt:0,sl:0},na:{n:0,dt:0,sl:0}};for(const s of list){const o=r[s.kh==="cu"?"cu":s.kh==="moi"?"moi":"na"];o.n++;o.dt+=calc(s).dt;o.sl+=N(s.sl)}return r}
const pc1=(a,b)=>b?(Math.round(a/b*1000)/10).toLocaleString("vi-VN")+"%":"–";
function khLine(k){const t=k.cu.n+k.moi.n;return t?`Khách cũ ${pc1(k.cu.n,t)} · mới ${pc1(k.moi.n,t)}${k.na.n?` · ${k.na.n} lượt chưa ghi`:""}`:(k.na.n?`${k.na.n} lượt chưa ghi khách cũ/mới`:"")}
function khPanel(list){
  const k=khStat(list),tn=k.cu.n+k.moi.n+k.na.n;if(!tn)return "";
  const bar=(f)=>{const t=f(k.cu)+f(k.moi)+f(k.na)||1;return `<div class="kbar"><span style="width:${f(k.cu)/t*100}%;background:var(--dred)" title="Khách cũ"></span><span style="width:${f(k.moi)/t*100}%;background:var(--dpink)" title="Khách mới"></span><span style="width:${f(k.na)/t*100}%;background:var(--dline)" title="Chưa ghi"></span></div>`};
  const tk=k.cu.n+k.moi.n,td=k.cu.dt+k.moi.dt;
  return `<div class="krow"><span>Theo lượt bán</span><span><b>${pc1(k.cu.n,tk)}</b> cũ · <b>${pc1(k.moi.n,tk)}</b> mới</span></div>${bar(o=>o.n)}
    <div class="krow"><span>Theo doanh thu</span><span><b>${pc1(k.cu.dt,td)}</b> cũ · <b>${pc1(k.moi.dt,td)}</b> mới</span></div>${bar(o=>o.dt)}
    <div class="dleg"><span><i style="background:var(--dred)"></i>Khách cũ: ${fmtN(k.cu.n)} lượt · ${esc(vndShort(k.cu.dt))}</span><span><i style="background:var(--dpink)"></i>Khách mới: ${fmtN(k.moi.n)} lượt · ${esc(vndShort(k.moi.dt))}</span>${k.na.n?`<span><i style="background:var(--dline)"></i>Chưa ghi: ${fmtN(k.na.n)} lượt (bán trước khi có mục này)</span>`:""}</div>`;
}
/* đoạn tổng kết tiền vốn theo ngày */
const kfmt=v=>(Math.round(N(v)*100)/100).toLocaleString("vi-VN")+"k";
function vonText(list,prev){
  if(!list.length)return {text:"",tot:0};
  const parts=list.map(s=>{const q=N(s.sl),g=N(s.gn),nm=(s.sp+" "+s.qc).replace(/\s+/g," ").trim();return `${fmtN(q)} ${nm} (${q>1?fmtN(q)+"*":""}${kfmt(g)})`});
  const tot=list.reduce((a,s)=>a+N(s.sl)*N(s.gn),0),dd=curDate.slice(8)+"/"+curDate.slice(5,7);
  let t="+ Ngày nay: "+parts.join("+ ")+"= "+kfmt(tot);
  if(prev>0)t+=" +"+kfmt(prev)+"= "+kfmt(tot+prev);
  return {text:t+" ("+dd+")",tot};
}
/* mỗi kho một đoạn riêng để tính tiền với kho đó */
const vonCu={};                                             // số cũ gõ thêm, theo ngày + kho
let vonNhom=[],vonSig="";
function vonChia(list){
  const m=new Map();for(const s of list){const k=s.kho||"";if(!m.has(k))m.set(k,[]);m.get(k).push(s)}
  const tt=k=>k===""?999:KHO.includes(k)?KHO.indexOf(k):500;
  return [...m].sort((a,b)=>tt(a[0])-tt(b[0])).map(([k,l])=>({k,l,ck:curDate+"|"+k}));
}
const vonTen=k=>k?"Kho "+k:"Chưa chọn kho";
function renderVon(list){
  const card=$("#von-card");if(!card)return;
  vonNhom=vonChia(list);$("#von-text").hidden=true;
  const sig=curDate+"|"+vonNhom.map(g=>g.k).join("|");
  if(sig!==vonSig||!vonNhom.length){vonSig=sig;                // chỉ dựng lại khung khi đổi ngày hoặc đổi nhóm kho, để không mất chỗ đang gõ
    $("#von-list").innerHTML=vonNhom.length?vonNhom.map((g,i)=>`<div class="vkho"><div class="row between"><b>${esc(vonTen(g.k))}</b><span class="small muted num" id="von-n${i}"></span></div>
      ${g.k?"":`<div class="small muted">Bấm vào món ở phần Đã bán phía trên để chọn kho, app sẽ xếp vào đúng kho.</div>`}
      <div class="vtext num von-view" id="von-v${i}" role="group" aria-label="Tiền vốn ${esc(vonTen(g.k))}"></div>
      <div><label class="lab" for="von-p${i}">Cộng thêm số cũ (nghìn đ, nếu có)</label><input class="field num" id="von-p${i}" data-von="${i}" type="number" inputmode="decimal" min="0" step="any" placeholder="Ví dụ: 19930" value="${esc(vonCu[g.ck]||"")}"></div>
      <div class="small" id="von-s${i}"></div>
      <button class="btn primary block" type="button" data-act="von-copy" data-i="${i}">Sao chép ${g.k?"đoạn kho "+esc(g.k):"đoạn chưa chọn kho"}</button></div>`).join("")
      :`<div class="vtext num von-view"><span class="muted">Chưa có món nào bán trong ngày này.</span></div>`}
  vonNhom.forEach((g,i)=>vonDien(g,i));
  const n=vonNhom.length;$("#von-all").hidden=n<2;
  $("#von-tong").innerHTML=n>1?`Tiền vốn cả ngày (${n} nhóm): <span class="vtot num">${esc(kfmt(vonNhom.reduce((a,g)=>a+vonText(g.l,0).tot,0)))}</span>`:"";
}
function vonDien(g,i){
  const prev=N(vonCu[g.ck]),r=vonText(g.l,prev),fin=kfmt(prev>0?r.tot+prev:r.tot),j=r.text.lastIndexOf(fin);
  $("#von-n"+i).textContent=fmtN(g.l.reduce((a,s)=>a+N(s.sl),0))+" cái";
  $("#von-v"+i).innerHTML=j<0?esc(r.text):esc(r.text.slice(0,j))+`<b class="vtot">${esc(fin)}</b>`+esc(r.text.slice(j+fin.length));
  $("#von-s"+i).innerHTML=`Tiền vốn ngày: <span class="vtot num">${esc(kfmt(r.tot))}</span>${prev>0?` · cộng dồn: <span class="vtot num">${esc(kfmt(r.tot+prev))}</span>`:""}`;
}
async function copyVon(i){
  const doan=g=>vonText(g.l,N(vonCu[g.ck])).text,g=vonNhom[i];
  const t=i==null?vonNhom.map(g=>vonTen(g.k).toUpperCase()+"\n"+doan(g)).join("\n\n"):g?doan(g):"";
  if(!t)return toast("Chưa có món nào để sao chép");
  try{await window.sbhChep(t);toast(i==null?"Đã sao chép tất cả các kho":`Đã sao chép ${g.k?"đoạn kho "+g.k:"đoạn chưa chọn kho"}`)}
  catch(e){const el=$("#von-text");el.value=t;el.hidden=false;el.focus();el.select();toast("Bấm giữ vào ô chữ → Sao chép")}
}
let dashP=(()=>{const p=lsGet("sbh.dashP");return ["month","prev","year","all"].includes(p)?p:"month"})();
function niceMax(v){const st=Math.max(1,v)/4,p=10**Math.floor(Math.log10(st));for(const k of [1,2,2.5,5,10])if(k*p>=st)return k*p*4;return 40*p}
function axisK(v){const x=N(v)*1000;if(x>=1e9)return (Math.round(x/1e8)/10).toLocaleString("vi-VN")+"tỷ";if(x>=1e6)return (Math.round(x/1e5)/10).toLocaleString("vi-VN")+"tr";if(x>=1e3)return Math.round(x/1e3)+"k";return "0"}
function dashRange(p){
  const t=today(),y=+t.slice(0,4),m=+t.slice(5,7);
  if(p==="month"){const d=+t.slice(8),pl=new Date(y,m-1,0).getDate();return {f:t.slice(0,8)+"01",t,lab:"Tháng "+m+"/"+y+" (đến hôm nay)",pf:ds(new Date(y,m-2,1)),pt:ds(new Date(y,m-2,Math.min(d,pl))),plab:"cùng kỳ T"+(m===1?12:m-1),gran:"day"}}
  if(p==="prev"){const f=ds(new Date(y,m-2,1)),to=ds(new Date(y,m-1,0));return {f,t:to,lab:"Tháng "+(+f.slice(5,7))+"/"+f.slice(0,4),pf:ds(new Date(y,m-3,1)),pt:ds(new Date(y,m-2,0)),plab:"tháng trước đó",gran:"day"}}
  if(p==="year")return {f:y+"-01-01",t,lab:"Năm "+y+" (đến "+t.slice(8)+"/"+t.slice(5,7)+")",pf:(y-1)+"-01-01",pt:(y-1)+t.slice(4),plab:"cùng kỳ "+(y-1),gran:"month"};
  const ks=Object.keys(days).filter(d=>(days[d].sales||[]).length).sort();
  return {f:ks[0]||t,t:ks.length&&ks[ks.length-1]>t?ks[ks.length-1]:t,lab:"Toàn bộ dữ liệu",pf:null,plab:"",gran:"month"};
}
function dashSeries(r,list){
  if(r.gran==="day"){const y=+r.f.slice(0,4),m=+r.f.slice(5,7),n=new Date(y,m,0).getDate();
    const last=r.t.slice(0,7)===r.f.slice(0,7)?+r.t.slice(8):n;
    const out=Array.from({length:n},(_,i)=>({lab:String(i+1),dt:0,lai:0,n:0,fut:i+1>last}));
    for(const s of list){const o=out[+s.date.slice(8)-1];if(!o)continue;const c=calc(s);o.dt+=c.dt;o.lai+=c.lai;o.n++}return out}
  const out=[];let y=+r.f.slice(0,4),m=dashP==="year"?1:+r.f.slice(5,7);const ey=+r.t.slice(0,4),em=+r.t.slice(5,7);
  while(y<ey||(y===ey&&m<=em)){out.push({k:y+"-"+pad(m),lab:"T"+m+(dashP==="all"&&r.f.slice(0,4)!==r.t.slice(0,4)?"/"+String(y).slice(2):""),dt:0,lai:0,n:0});m++;if(m>12){m=1;y++}}
  const idx=new Map(out.map((o,i)=>[o.k,i]));
  for(const s of list){const i=idx.get(s.date.slice(0,7));if(i==null)continue;const c=calc(s);out[i].dt+=c.dt;out[i].lai+=c.lai;out[i].n++}
  return out.slice(-24);
}
function svgAxes(W,H,L,R,T,B,max,fmt){const y=v=>T+(H-T-B)*(1-Math.max(0,v)/max);let s="";
  for(let i=0;i<=4;i++){const v=max*i/4;s+=`<line class="g" x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${L-4}" y="${(y(v)+3).toFixed(1)}" text-anchor="end">${esc(fmt(v))}</text>`}return {s,y}}
function svgCombo(se){
  const W=340,H=190,L=40,R=6,T=10,B=20,n=se.length,cw=(W-L-R)/n,step=Math.ceil(n/12);
  const max=niceMax(Math.max(...se.map(o=>Math.max(o.dt,o.lai))));const a=svgAxes(W,H,L,R,T,B,max,axisK);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Doanh thu và lãi gộp theo thời gian">`+a.s;
  se.forEach((o,i)=>{const x=L+i*cw,bw=Math.max(2,cw*.62);
    if(o.dt>0)s+=`<rect class="b1" x="${(x+(cw-bw)/2).toFixed(1)}" y="${a.y(o.dt).toFixed(1)}" width="${bw.toFixed(1)}" height="${(a.y(0)-a.y(o.dt)).toFixed(1)}" rx="1.5"><title>${esc(o.lab)}: ${esc(vnd(o.dt))} · lãi ${esc(vnd(o.lai))}</title></rect>`;
    if(i%step===0)s+=`<text x="${(x+cw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(o.lab)}</text>`});
  s+=`<polyline class="l2" points="${se.map((o,i)=>o.fut?"":(L+i*cw+cw/2).toFixed(1)+","+a.y(o.lai).toFixed(1)).filter(Boolean).join(" ")}"/>`;
  return s+"</svg>";
}
function svgLine(se){
  const W=340,H=170,L=30,R=8,T=12,B=20,n=se.length,cw=(W-L-R)/Math.max(1,n-1),step=Math.ceil(n/12);
  const mx=Math.max(...se.map(o=>o.n));const max=mx<=40?Math.max(4,Math.ceil(mx/4)*4):niceMax(mx);const a=svgAxes(W,H,L,R,T,B,max,v=>String(Math.round(v)));
  const px=i=>L+(n>1?i*cw:(W-L-R)/2);const cnt=se.filter(o=>!o.fut).length||1;const pts=se.slice(0,cnt).map((o,i)=>px(i).toFixed(1)+","+a.y(o.n).toFixed(1));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Số lượt bán theo thời gian">`+a.s;
  s+=`<polygon class="ar" points="${px(0).toFixed(1)},${a.y(0).toFixed(1)} ${pts.join(" ")} ${px(cnt-1).toFixed(1)},${a.y(0).toFixed(1)}"/><polyline class="l2" style="stroke:var(--dred)" points="${pts.join(" ")}"/>`;
  se.forEach((o,i)=>{if(o.n>0)s+=`<circle class="dot" cx="${px(i).toFixed(1)}" cy="${a.y(o.n).toFixed(1)}" r="${n>16?2.2:3}"><title>${esc(o.lab)}: ${o.n} lượt</title></circle>`;
    if(i%step===0)s+=`<text x="${px(i).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(o.lab)}</text>`});
  return s+"</svg>";
}
function svgDonut(parts,total){
  const r=50,C=2*Math.PI*r;let acc=0,arcs="";
  for(const p of parts){const len=p.dt/total*C;arcs+=`<circle cx="66" cy="66" r="${r}" fill="none" stroke="${p.c}" stroke-width="22" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 66 66)"><title>${esc(p.l)}: ${esc(vnd(p.dt))}</title></circle>`;acc+=len}
  return `<div class="donut"><svg viewBox="0 0 132 132" role="img" aria-label="Cơ cấu doanh thu theo nhóm">${arcs}<text class="ctr1" x="66" y="62" text-anchor="middle">Tổng</text><text class="ctr2" x="66" y="78" text-anchor="middle">${esc(vndShort(total))}</text></svg>
    <ul>${parts.map(p=>`<li><span><i style="background:${p.c}"></i>${esc(p.l)}</span><b class="num">${(Math.round(p.dt/total*1000)/10).toLocaleString("vi-VN")}%</b></li>`).join("")}</ul></div>`;
}
function svgCats(cats){
  const W=340,H=190,L=40,R=4,T=10,B=20,n=cats.length,cw=(W-L-R)/n;
  const max=niceMax(Math.max(...cats.map(c=>Math.max(c.dt,c.lai))));const a=svgAxes(W,H,L,R,T,B,max,axisK);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Doanh thu và lãi theo nhóm">`+a.s;
  cats.forEach((c,i)=>{const x=L+i*cw,bw=cw*.32;
    if(c.dt>0)s+=`<rect class="b1" x="${(x+cw*.16).toFixed(1)}" y="${a.y(c.dt).toFixed(1)}" width="${bw.toFixed(1)}" height="${(a.y(0)-a.y(c.dt)).toFixed(1)}" rx="1.5"><title>${esc(c.l)}: doanh thu ${esc(vnd(c.dt))}</title></rect>`;
    if(c.lai>0)s+=`<rect class="b2" x="${(x+cw*.16+bw).toFixed(1)}" y="${a.y(c.lai).toFixed(1)}" width="${bw.toFixed(1)}" height="${(a.y(0)-a.y(c.lai)).toFixed(1)}" rx="1.5"><title>${esc(c.l)}: lãi ${esc(vnd(c.lai))}</title></rect>`;
    s+=`<text x="${(x+cw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(c.l)}</text>`});
  return s+"</svg>";
}
function renderDash(){
  for(const b of document.querySelectorAll('[data-act="dper"]'))b.setAttribute("aria-pressed",String(b.dataset.p===dashP));
  const r=dashRange(dashP),list=salesBetween(r.f,r.t),tot=sumSales(list),prev=r.pf?sumSales(salesBetween(r.pf,r.pt)):null;
  $("#d-sub").textContent=r.lab+" · "+fmtN(tot.n)+" lượt bán";
  const ch=(a,b)=>{if(!prev)return "";if(!b)return a?"Mới so với "+esc(r.plab):"Chưa bán – "+esc(r.plab)+" cũng không";const p=a/b-1;return `<span class="${p>=0?"up":"down"}">${pct(p)}</span> so với ${esc(r.plab)}`};
  const aov=tot.n?tot.dt/tot.n:0,paov=prev&&prev.n?prev.dt/prev.n:0;
  const K=[["Doanh thu",vndShort(tot.dt),ch(tot.dt,prev&&prev.dt),IC.money],["Lượt bán",fmtN(tot.n),ch(tot.n,prev&&prev.n),IC.rec],
    ["Số lượng bán",fmtN(tot.sl)+" cái",ch(tot.sl,prev&&prev.sl),IC.box],["Giá trị TB / lượt",vndShort(aov),ch(aov,paov),IC.tag]];
  $("#d-kpi").innerHTML=K.map(([l,v,s,ic])=>`<div class="dkc"><span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="l">${l}</span><span class="v num">${esc(v)}</span><span class="s">${s||"&nbsp;"}</span></div>`).join("");
  const empty=`<div class="dempty">Chưa có số liệu trong kỳ này.</div>`,unit=r.gran==="day"?"ngày":"tháng";
  $("#d-t1").textContent="Doanh thu & lãi theo "+unit;$("#d-t2").textContent="Lượt bán theo "+unit;
  const se=list.length?dashSeries(r,list):[];
  $("#d-c1").innerHTML=se.length?svgCombo(se):empty;$("#d-c2").innerHTML=se.length?svgLine(se):empty;
  const cats=CATS.map(([k,l],i)=>({k,l,dt:0,lai:0,c:DPAL[i]})),ci=new Map(cats.map(c=>[c.k,c])),bySp=new Map();
  for(const s of list){const c=calc(s),g=ci.get(catOf(s.sp));g.dt+=c.dt;g.lai+=c.lai;
    const p=bySp.get(s.sp)||{sp:s.sp,dt:0,lai:0,sl:0,cu:0,moi:0};p.dt+=c.dt;p.lai+=c.lai;p.sl+=N(s.sl);if(s.kh==="cu")p.cu++;else if(s.kh==="moi")p.moi++;bySp.set(s.sp,p)}
  $("#d-c7").innerHTML=khPanel(list)||empty;
  const pos=cats.filter(c=>c.dt>0),pt=pos.reduce((a,c)=>a+c.dt,0);
  $("#d-c3").innerHTML=pt>0?svgDonut(pos,pt):empty;
  const all=[...bySp.values()],tq=all.slice().sort((a,b)=>b.sl-a.sl).slice(0,5),mq=tq.length?Math.max(1,tq[0].sl):1;
  $("#d-c4").innerHTML=tq.length?`<div class="hb">${tq.map(p=>`<div class="r"><span class="n">${esc(p.sp)}</span><b class="num">${fmtN(p.sl)} cái</b>${p.cu+p.moi?`<span class="khs">Khách cũ ${pc1(p.cu,p.cu+p.moi)} · mới ${pc1(p.moi,p.cu+p.moi)}</span>`:""}<div class="tr"><span style="width:${Math.max(3,p.sl/mq*100)}%"></span></div></div>`).join("")}</div>`:empty;
  $("#d-c5").innerHTML=pt>0?svgCats(cats):empty;
  const td=all.slice().sort((a,b)=>b.dt-a.dt).slice(0,5);
  $("#d-c6").innerHTML=td.length?`<table class="dtb num"><thead><tr><th>Sản phẩm</th><th>Doanh thu</th><th>Lãi</th><th>Khách cũ</th></tr></thead><tbody>${td.map(p=>`<tr><td>${esc(p.sp)}</td><td>${esc(vndShort(p.dt))}</td><td>${esc(vndShort(p.lai))}</td><td>${p.cu+p.moi?pc1(p.cu,p.cu+p.moi):"–"}</td></tr>`).join("")}</tbody></table>`:empty;
  const days_=new Set(list.map(s=>s.date)).size,mg=tot.dt?tot.lai/tot.dt:null;
  const S=[["Lãi gộp",vndShort(tot.lai)],["Biên lãi",mg==null?"–":(Math.round(mg*1000)/10).toLocaleString("vi-VN")+"%"],["Giảm trừ",vndShort(tot.gt)],
    ["TB mỗi ngày có bán",days_?vndShort(tot.dt/days_):"–"],["Cập nhật",viDate(today()).replace(/^[^,]+, /,"")]];
  $("#d-strip").innerHTML=S.map(([l,v])=>`<div><div class="l">${l}</div><div class="v num">${esc(v)}</div></div>`).join("");
}
function renderThongKe(){renderDash();
  $("#yr").textContent=year;$("#lg-y").textContent=year;$("#lg-p").textContent=year-1;
  for(const b of $("#metric").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.m===metric));
  const cur=monthAgg(year),prev=monthAgg(year-1),cut=cutoffMonth(year);
  const tot=sumSales(salesBetween(year+"-01-01",year+"-12-31"));
  const prevYtd=prev.slice(0,cut).reduce((a,r)=>a+val(r),0);
  const ch=prevYtd>0?val(tot)/prevYtd-1:null;
  $("#yr-kpis").innerHTML=`<div class="kpi hero"><div class="l">${metric==="sl"?"Số lượng bán":metric==="dt"?"Doanh thu":"Lãi gộp"} năm ${year}</div><div class="v num">${metric==="sl"?fmtN(val(tot))+" cái":vnd(val(tot))}</div><div class="small">${ch==null?"Năm trước chưa có số liệu để so":"So với cùng kỳ năm trước (đến T"+cut+"): "+pct(ch)}</div></div>
    <div class="kpi"><div class="l">Doanh thu</div><div class="v num">${vndShort(tot.dt)}</div></div><div class="kpi"><div class="l">Lãi gộp · biên</div><div class="v num">${vndShort(tot.lai)}</div><div class="small muted">${tot.dt?Math.round(tot.lai/tot.dt*1000)/10+"%":"–"}</div></div>`;
  $("#chart-t").textContent=(metric==="sl"?"Số lượng":metric==="dt"?"Doanh thu":"Lãi gộp")+" theo tháng";
  $("#chart").innerHTML=barChart(cur.map(val),prev.map(val),selMonth,true);
  let rows=`<thead><tr><th>Tháng</th><th>SL</th><th>Doanh thu</th><th>Lãi gộp</th><th>± cùng kỳ</th></tr></thead><tbody>`;
  for(let m=1;m<=12;m++){const c=cur[m-1],p=prev[m-1];let cmp="";
    if(m<=cut){if(p.sl>0)cmp=`<span class="${c.sl>=p.sl?"up":"down"}">${pct(c.sl/p.sl-1)}</span>`;else if(c.sl>0)cmp=`<span class="up" title="Năm trước tháng này chưa bán">mới</span>`}
    rows+=`<tr${selMonth===m?' class="sel"':""}><td>T${m}</td><td>${c.sl?fmtN(c.sl):"-"}</td><td>${c.dt?vndShort(c.dt):"-"}</td><td>${c.lai?vndShort(c.lai):"-"}</td><td>${cmp}</td></tr>`}
  rows+=`<tr class="tot"><td>Cả năm</td><td>${fmtN(tot.sl)}</td><td>${vndShort(tot.dt)}</td><td>${vndShort(tot.lai)}</td><td>${ch==null?"":`<span class="${ch>=0?"up":"down"}">${pct(ch)}</span>`}</td></tr></tbody>`;
  $("#mtable").innerHTML=rows;
  // top 10
  const f=selMonth?year+"-"+pad(selMonth)+"-01":year+"-01-01",t=selMonth?year+"-"+pad(selMonth)+"-31":year+"-12-31";
  const by=new Map();for(const s of salesBetween(f,t)){const c=calc(s);const r=by.get(s.sp)||{sl:0,dt:0,lai:0};r.sl+=N(s.sl);r.dt+=c.dt;r.lai+=c.lai;by.set(s.sp,r)}
  const top=[...by.entries()].sort((a,b)=>val(b[1])-val(a[1])).slice(0,10);const mx=top.length?Math.max(1,val(top[0][1])):1;
  $("#top-h").textContent="Top 10 "+(metric==="sl"?"bán chạy":metric==="dt"?"theo doanh thu":"theo lãi gộp")+" · "+(selMonth?"tháng "+selMonth+"/"+year:"cả năm "+year);
  $("#top").innerHTML=top.length?top.map(([sp,r],i)=>`<div class="it"><span class="i">${i+1}</span><div class="nm"><div>${esc(sp)}</div><div class="bar"><span style="width:${Math.max(2,val(r)/mx*100)}%"></span></div></div><span class="q num">${metric==="sl"?fmtN(r.sl):vndShort(val(r))}</span></div>`).join(""):`<div class="muted small">Chưa có số liệu trong kỳ này.</div>`;
  renderProdStat();renderSlow();
}
function renderProdStat(){
  const spSel=$("#ps-sp"),qcSel=$("#ps-qc");
  const names=[...groups().keys()];
  if(spSel.options.length!==names.length){const keep=spSel.value;spSel.innerHTML=CATS.map(([k,l])=>{const ns=names.filter(n=>catOf(n)===k);return ns.length?`<optgroup label="${esc(l)}">${ns.map(n=>`<option>${esc(n)}</option>`).join("")}</optgroup>`:""}).join("");if(names.includes(keep))spSel.value=keep}
  const sp=spSel.value;const specs=(groups().get(sp)||[]).map(it=>it.qc);
  const keepQ=qcSel.value;qcSel.innerHTML=`<option value="">Tất cả quy cách</option>`+specs.map(q=>`<option>${esc(q)}</option>`).join("");if(specs.includes(keepQ))qcSel.value=keepQ;
  const qc=qcSel.value;
  const agg=y=>{const out=Array(12).fill(0).map(()=>({sl:0,dt:0,lai:0,von:0,gt:0,n:0}));for(const s of salesBetween(y+"-01-01",y+"-12-31")){if(s.sp!==sp||(qc&&s.qc!==qc))continue;const c=calc(s);const r=out[+s.date.slice(5,7)-1];r.sl+=N(s.sl);r.dt+=c.dt;r.lai+=c.lai}return out};
  const cur=agg(year),prev=agg(year-1);
  $("#ps-chart").innerHTML=barChart(cur.map(val),prev.map(val),0,false);
  const t=cur.reduce((a,r)=>({sl:a.sl+r.sl,dt:a.dt+r.dt,lai:a.lai+r.lai}),{sl:0,dt:0,lai:0});
  const tp=prev.reduce((a,r)=>a+r.sl,0);
  $("#ps-sum").textContent=`Năm ${year}: ${fmtN(t.sl)} cái · doanh thu ${vnd(t.dt)} · lãi ${vnd(t.lai)}. Năm ${year-1}: ${fmtN(tp)} cái.`+(()=>{const l=khLine(khStat(salesBetween(year+"-01-01",year+"-12-31").filter(s=>s.sp===sp&&(!qc||s.qc===qc))));return l?" "+l+".":""})();
}
function renderSlow(){
  const last=new Map();for(const d of Object.keys(days))for(const s of days[d].sales||[]){if(!last.has(s.sp)||last.get(s.sp)<d)last.set(s.sp,d)}
  const t=today();const slow=[];
  for(const [sp,d] of last){const n=Math.round((parseDs(t)-parseDs(d))/864e5);if(n>60)slow.push([sp,d,n])}
  slow.sort((a,b)=>b[2]-a[2]);
  $("#slow").innerHTML=slow.length?slow.slice(0,15).map(([sp,d,n])=>`<div class="li"><span>${esc(sp)}</span><span class="small muted num">${n} ngày · lần cuối ${d.slice(8)}/${d.slice(5,7)}/${d.slice(0,4)}</span></div>`).join("")
    :`<div class="small muted">Không có sản phẩm chậm bán.${last.size?"":" (Chưa có số liệu bán.)"}</div>`;
}

/* ---------- XUẤT & GIÁ ---------- */
function exportRange(){let f=$("#ex-from").value,t=$("#ex-to").value;if(!f)f="2000-01-01";if(!t)t="2999-12-31";if(f>t)[f,t]=[t,f];return [f,t]}
function exportRows(f,t){
  if(!f){[f,t]=exportRange()}
  return salesBetween(f,t).map(s=>{const base=BASEKEY.get(key(s.sp,s.qc));const c=calc(s);
    const priceCol=s.gbtt!=null?s.gbtt:(base&&N(base.gb0)!==N(s.gb)?s.gb:(!base?s.gb:null));
    return {s,c,priceCol}});
}
function priceChangeRows(){const out=[];for(const k of Object.keys(cat.prices)){const i=k.indexOf("|");const sp=k.slice(0,i),qc=k.slice(i+1);for(const e of cat.prices[k])out.push([e.from,sp,qc,e.gn??"",e.gb??""])}return out.sort((a,b)=>a[0]<b[0]?-1:1)}
function renderExport(){
  const rows=exportRows();const r=sumSales(rows.map(x=>x.s));
  $("#ex-count").textContent=rows.length?`${rows.length} dòng · ${fmtN(r.sl)} cái · doanh thu ${vnd(r.dt)}`:"Không có dòng bán nào trong khoảng ngày này.";
  const b=$("#ex-xlsx-btn");
  if(store.downloads===null){b.textContent="Tải file: không hỗ trợ ở đây – dùng nút Sao chép";b.disabled=true}else{b.textContent="Tải file Excel (.xlsx)";b.disabled=!rows.length}
}
const FULL_NAME="SoBanHang_DuLieu.xlsx";
async function doXlsx(full){
  const rows=full?exportRows("2000-01-01","2999-12-31"):exportRows();if(!rows.length){toast("Không có dữ liệu trong khoảng ngày này");return}
  if(!window.XLSX){toast("Chưa tải xong thư viện Excel, thử lại sau vài giây");return}
  const d=x=>{const [y,m,k]=x.split("-").map(Number);return {t:"n",v:Math.round(Date.UTC(y,m-1,k)/864e5)+25569,z:"dd/mm/yyyy"}};   // ngày chẵn, không lệch giờ
  const main=[["Ngày bán","Sản phẩm","Quy cách","SL (cái)","Giá bán thực tế/cái","Giảm trừ DT","Ghi chú / Khách hàng"]];
  for(const {s,priceCol} of rows)main.push([d(s.date),s.sp,s.qc,N(s.sl),priceCol==null?null:N(priceCol),N(s.gt)||null,s.note||null]);
  const det=[["Ngày bán","Sản phẩm","Quy cách","SL","Giá nhập/cái","Giá bán/cái","Giảm trừ","Tổng giá vốn","Doanh thu","Lãi gộp","Ghi chú","Khách","Kho lấy hàng"]];
  for(const {s,c} of rows)det.push([d(s.date),s.sp,s.qc,N(s.sl),N(s.gn),N(c.price),c.gt,c.von,c.dt,c.lai,s.note||"",s.kh==="cu"?"Khách cũ":s.kh==="moi"?"Khách mới":"",s.kho||""]);
  const pc=[["Ngày áp dụng","Sản phẩm","Quy cách","Giá nhập mới","Giá bán mới"]];
  for(const r of priceChangeRows())pc.push([d(r[0]),r[1],r[2],r[3]===""?null:N(r[3]),r[4]===""?null:N(r[4])]);
  const wb=XLSX.utils.book_new();
  const mk=(aoa,w)=>{const ws=XLSX.utils.aoa_to_sheet(aoa,{cellDates:true,dateNF:"dd/mm/yyyy"});ws["!cols"]=w.map(x=>({wch:x}));return ws};
  XLSX.utils.book_append_sheet(wb,mk(main,[12,30,30,8,18,12,28]),"Dán vào v5");
  XLSX.utils.book_append_sheet(wb,mk(det,[12,30,30,6,12,12,10,14,14,12,24,11,18]),"Chi tiết");
  XLSX.utils.book_append_sheet(wb,mk(pc,[14,30,30,14,14]),"Đổi giá");
  const sumRows=[["Tháng","Số lượt bán","SL (cái)","Tổng giá vốn","Doanh thu","Giảm trừ","Lãi gộp","Biên lãi"]];
  const byM=new Map();for(const {s} of rows){const k=s.date.slice(0,7);if(!byM.has(k))byM.set(k,[]);byM.get(k).push(s)}
  for(const k of [...byM.keys()].sort()){const r=sumSales(byM.get(k));sumRows.push([k.slice(5)+"/"+k.slice(0,4),r.n,r.sl,r.von,r.dt,r.gt,r.lai,r.dt?Math.round(r.lai/r.dt*1000)/1000:null])}
  const sws=mk(sumRows,[10,12,10,14,14,12,14,10]);
  for(let i=2;i<=sumRows.length;i++){const c=sws["H"+i];if(c)c.z="0.0%";for(const col of "DEFG"){const x=sws[col+i];if(x)x.z="#,##0"}}
  XLSX.utils.book_append_sheet(wb,sws,"Tổng hợp tháng");
  const [f,t]=exportRange();const all=full||(!$("#ex-from").value&&!$("#ex-to").value);const name=full?FULL_NAME:all?"BanHang_tat_ca.xlsx":`BanHang_${f===t?f:f+"_den_"+t}.xlsx`;
  const buf=XLSX.write(wb,{bookType:"xlsx",type:"array"});
  const dl=store.downloads;if(!dl){toast("Thiết bị này không tải file được – dùng nút Sao chép");return}
  try{await dl.save({filename:name,data:new Blob([buf])});if(full&&window.sbhBackedUp)window.sbhBackedUp();toast(full?"Đã tạo file mới":"Đã tạo file "+name)}
  catch(e){const c=e&&e.code;toast(c==="declined"?"Đã hủy tải file":c==="rate_limited"?"Đang có một lần tải khác, thử lại sau":c==="host_unavailable"?"App này không lưu file được – mở link bằng Safari":"Không tải được file – dùng nút Sao chép")}
}
/* ---------- file chuyển / sao lưu toàn bộ (.json) ---------- */
function backupObj(){return {app:"SoBanHang",v:2,at:new Date().toISOString(),base:{rows:withStt(BASE.map(it=>({s:it.sp,q:it.qc,n:it.gn0,b:it.gb0}))),file:base.file||"danh mục trong app"},cat:{extra:cat.extra,prices:cat.prices,vids:cat.vids||{}},days}}
async function saveBackup(){
  const ns=Object.values(days).reduce((a,d)=>a+(d.sales||[]).length,0);const dl=store.downloads;
  if(!dl){toast("Ở đây không lưu được file – mở bằng Safari");return}
  try{await dl.save({filename:"SoBanHang_ChuyenApp.json",data:new Blob([JSON.stringify(backupObj())],{type:"application/json"})});toast(`Đã tạo file: ${ns} món đã bán`);if(window.sbhBackedUp)window.sbhBackedUp()}
  catch(e){toast(e&&e.code==="declined"?"Đã hủy":"Chưa lưu được file, thử lại")}
}
let rsData=null;
async function pickBackup(e){
  const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  try{const o=JSON.parse(await f.text());
    if(!o||o.app!=="SoBanHang"||!o.days||typeof o.days!=="object")throw 0;
    rsData=o;const cur=Object.values(days).reduce((a,d)=>a+(d.sales||[]).length,0);
    if(!cur){applyBackup();return}
    const n=Object.values(o.days).reduce((a,d)=>a+(d.sales||[]).length,0);
    location.hash="them";const el=$("#rs-ask");el.hidden=false;
    el.innerHTML=`File có <b>${fmtN(n)}</b> món đã bán, app đang có <b>${fmtN(cur)}</b> món. Tiếp tục sẽ <b>thay toàn bộ</b> dữ liệu trong app${sync.cfg?" và trên Google Sheet":""}.<div class="row" style="margin-top:8px"><button class="btn" data-act="rs-no">Hủy</button><button class="btn danger armed block" data-act="rs-yes">Thay toàn bộ</button></div>`;
    setTimeout(()=>el.scrollIntoView({block:"center"}),60);
  }catch(err){toast("File này không phải file dữ liệu của Sổ Bán Hàng")}
}
function applyBackup(){
  const o=rsData;rsData=null;$("#rs-ask").hidden=true;if(!o)return;const now=Date.now();
  const b=Array.isArray(o.base)?o.base.map(r=>({s:r.sp,q:r.qc,n:r.gn0,b:r.gb0})):((o.base&&o.base.rows)||[]);
  const c=o.cat||{};const nd={};
  for(const k of Object.keys(o.days)){if(!/^\d{4}-\d{2}-\d{2}$/.test(k))continue;const d=o.days[k]||{};nd[k]={sales:Array.isArray(d.sales)?d.sales:[],ship:Array.isArray(d.ship)?d.ship:[],hs:Array.isArray(d.hs)?d.hs:[],note:String(d.note||""),updatedAt:N(d.updatedAt)||now}}
  if(b.length){base={rows:b,file:String((o.base&&o.base.file)||"file chuyển"),updatedAt:now};setBase(b)}
  cat={extra:Array.isArray(c.extra)?c.extra:[],prices:c.prices&&typeof c.prices==="object"?c.prices:{},vids:c.vids&&typeof c.vids==="object"?c.vids:cat.vids||{},updatedAt:now};
  for(const k of Object.keys(days))if(!nd[k])nd[k]={sales:[],note:"",updatedAt:now};
  days=nd;invalidate();saveLocal();
  const n=Object.values(nd).reduce((a,d)=>a+d.sales.length,0);
  renderAll();setStatus();toast(`Đã nhập ${fmtN(BASE.length)} quy cách, ${fmtN(n)} món đã bán`);
}
/* ---------- đồng bộ với Google Sheet của người dùng ----------
   Mỗi ngày bán là một phần. "sh" giữ bản đã khớp với Sheet lần cuối, nhờ đó gộp được từng đơn khi hai máy cùng ghi. */
const sync={cfg:null,sid:"",rev:0,sh:{},busy:false,again:false,err:null,last:0,timer:null,applying:false,gen:0};
const canonJ=o=>o===undefined?"":JSON.stringify(o,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>{a[x]=v[x];return a},{}):v);
const isDay=n=>/^\d{4}-\d{2}-\d{2}$/.test(n);
const emptyBody=n=>isDay(n)?{sales:[],note:""}:n==="catalog"?{extra:[],prices:{},vids:{}}:{rows:[],file:"",at:0};
const byId=l=>{const o={};for(const s of l||[])o[s.id]=s;return o};
const byKey=l=>{const o={};for(const e of l||[])o[key(e.sp,e.qc)]=e;return o};
function canonBody(n,d){d=d||emptyBody(n);return isDay(n)?canonJ([byId(d.sales),d.note||"",...((d.ship||[]).length?[byId(d.ship)]:[]),...((d.hs||[]).length?[{hs:byId(d.hs)}]:[])]):n==="catalog"?canonJ([byKey(d.extra),d.prices||{},d.vids||{}]):canonJ([d.rows||[],d.at||0])}
function localBody(n){
  if(isDay(n))return days[n]?{sales:days[n].sales||[],ship:days[n].ship||[],hs:days[n].hs||[],note:days[n].note||""}:null;
  if(n==="catalog")return cat.extra.length||Object.keys(cat.prices).length||cat.updatedAt?{extra:cat.extra,prices:cat.prices,vids:cat.vids||{}}:null;
  return base.rows&&base.rows.length?{rows:base.rows,file:base.file,at:base.updatedAt}:null;
}
const syncDirty=()=>[...Object.keys(days).filter(isDay),"catalog","catbase"].filter(n=>{const b=localBody(n);return b&&canonBody(n,b)!==canonBody(n,(sync.sh[n]||{}).d)});
function mergeMap(S,L,R,pick){
  const o={};
  for(const k of new Set([...Object.keys(R),...Object.keys(L)])){
    const s=canonJ(S[k]),l=canonJ(L[k]),r=canonJ(R[k]);
    const v=l===s?R[k]:r===s||l===r?L[k]:L[k]===undefined?R[k]:R[k]===undefined?L[k]:pick(L[k],R[k]);
    if(v!==undefined)o[k]=v;
  }
  return o;
}
function mergeBody(n,S,L,R){
  S=S||emptyBody(n);
  if(isDay(n)){
    const sn=S.note||"",ln=L.note||"",rn=R.note||"";
    const note=ln===sn?rn:rn===sn||ln===rn?ln:!ln?rn:!rn?ln:rn+"\n"+ln;
    return {sales:Object.values(mergeMap(byId(S.sales),byId(L.sales),byId(R.sales),(a,b)=>N(a.t)>N(b.t)?a:b)),ship:Object.values(mergeMap(byId(S.ship),byId(L.ship),byId(R.ship),(a,b)=>N(a.t)>N(b.t)?a:b)),hs:Object.values(mergeMap(byId(S.hs),byId(L.hs),byId(R.hs),(a,b)=>N(a.t)>N(b.t)?a:b)),note};
  }
  if(n==="catalog")return {vids:mergeMap(S.vids||{},L.vids||{},R.vids||{},(a,b)=>N(a.at)>N(b.at)?a:b),extra:Object.values(mergeMap(byKey(S.extra),byKey(L.extra),byKey(R.extra),a=>a)),
    prices:mergeMap(S.prices||{},L.prices||{},R.prices||{},(a,b)=>{const m=new Map();for(const e of [...b,...a])m.set(e.from,e);return [...m.values()].sort((x,y)=>x.from<y.from?-1:1)})};
  const l=canonBody(n,L),r=canonBody(n,R),s=canonBody(n,S);
  return l===s?R:r===s?L:N(R.at)>=N(L.at)?R:L;
}
function takeRemote(n,R){
  const S=(sync.sh[n]||{}).d;if(n==="catalog"&&!R.vids&&S&&S.vids)R={...R,vids:S.vids};   // máy còn bản app cũ không biết mục video: giữ link lại
  if(isDay(n)&&!R.ship&&S&&S.ship)R={...R,ship:S.ship};if(isDay(n)&&!R.hs&&S&&S.hs)R={...R,hs:S.hs};               // như trên, cho đơn giao
  const L=localBody(n)||S||emptyBody(n);const M=mergeBody(n,S,L,R);
  if(localBody(n)&&canonBody(n,M)===canonBody(n,L))return false;
  if(isDay(n))days[n]={sales:M.sales,ship:M.ship,hs:M.hs,note:M.note,updatedAt:Date.now()};
  else if(n==="catalog")cat={extra:M.extra,prices:M.prices,vids:M.vids,updatedAt:Date.now()};
  else if(M.rows&&M.rows.length){base={rows:M.rows,file:String(M.file||""),updatedAt:N(M.at)};setBase(base.rows)}
  invalidate();return true;
}
const saveSync=()=>lsSet("sbh.sync",JSON.stringify({cfg:sync.cfg,sid:sync.sid,rev:sync.rev,sh:sync.sh,last:sync.last}));
function loadSync(){try{const o=JSON.parse(lsGet("sbh.sync")||"null");if(o&&o.cfg)Object.assign(sync,{cfg:o.cfg,sid:o.sid||"",rev:N(o.rev),sh:o.sh||{},last:N(o.last)})}catch(e){}}
async function syncCall(cfg,body){
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),45000);let txt;
  try{const r=await fetch(cfg.url,{method:"POST",body:JSON.stringify({k:cfg.k,...body}),headers:{"Content-Type":"text/plain;charset=utf-8"},redirect:"follow",credentials:"omit",cache:"no-store",signal:ac.signal});txt=await r.text()}
  catch(e){throw navigator.onLine===false?"offline":"net"}finally{clearTimeout(t)}
  let o;try{o=JSON.parse(txt)}catch(e){throw "html"}
  if(!o||!o.ok)throw o&&o.err==="key"?"key":"server";
  return o;
}
const SYNCERR={offline:"Đang mất mạng. Đơn vẫn lưu trong máy và sẽ tự gửi khi có mạng.",net:"Chưa gọi được Google Sheet. App sẽ tự thử lại. Nếu lần đầu kết nối đã báo lỗi này, kiểm tra lại link và mục “Ai có quyền truy cập: Bất kỳ ai”.",html:"Link chưa đúng quyền. Khi triển khai, chọn “Ai có quyền truy cập: Bất kỳ ai” và dùng link kết thúc bằng /exec.",key:"Mã bí mật không đúng. Xem lại ở sheet “Kết nối”.",server:"Google Sheet đang bận hoặc báo lỗi. App sẽ tự thử lại."};
async function syncNow(){
  if(!sync.cfg)return;if(sync.busy){sync.again=true;return}
  const cfg=sync.cfg,gen=sync.gen;sync.busy=true;sync.again=false;clearTimeout(sync.timer);setStatus();let changed=false;
  try{
    for(let i=0;i<8;i++){
      const push=syncDirty().map(n=>({n,b:N((sync.sh[n]||{}).r),d:JSON.parse(JSON.stringify(localBody(n)))}));
      const o=await syncCall(cfg,{since:sync.rev,push});
      if(gen!==sync.gen)return;
      if((sync.sid&&sync.sid!==o.sid)||N(o.rev)<sync.rev||(o.acc||[]).some(a=>a.r<0)){sync.sid=o.sid;sync.rev=0;sync.sh={};continue}  // Sheet khác hoặc đã khôi phục bản cũ: gộp lại từ đầu, không xóa gì
      sync.sid=o.sid;
      for(const a of o.acc||[]){const p=push.find(x=>x.n===a.n);if(p)sync.sh[a.n]={r:a.r,d:p.d}}
      let ch=false;for(const x of o.docs||[]){if(takeRemote(x.n,x.d))ch=true;sync.sh[x.n]={r:x.r,d:x.d}}
      sync.rev=N(o.rev);
      if(ch){changed=true;sync.applying=true;saveLocal();sync.applying=false}
      sync.last=Date.now();saveSync();                       // luôn ghi sau dữ liệu bán hàng
      if(!syncDirty().length)break;
    }
    sync.err=null;
  }catch(e){if(gen===sync.gen)sync.err=typeof e==="string"?e:"server";if(typeof e!=="string")console.error(e)}
  finally{sync.busy=false;if(changed)renderAll();setStatus();renderSync();if(sync.cfg&&sync.again){sync.again=false;syncKick(300)}}
}
function syncKick(ms=1200){if(!sync.cfg||sync.applying)return;clearTimeout(sync.timer);sync.timer=setTimeout(syncNow,ms)}
const syncB64={enc:s=>btoa(unescape(encodeURIComponent(s))),dec:s=>decodeURIComponent(escape(atob(s)))};
const syncCode=()=>"SBH1."+syncB64.enc(JSON.stringify([sync.cfg.url,sync.cfg.k]));
async function syncConnect(){
  let url=$("#sy-url").value.trim(),k=$("#sy-key").value.trim();const st=$("#sy-msg");
  const m=(url+" "+k).match(/SBH1\.([A-Za-z0-9+/=]+)/);if(m){try{[url,k]=JSON.parse(syncB64.dec(m[1]))}catch(e){st.textContent="Mã kết nối bị thiếu ký tự, hãy sao chép lại.";return}}
  if(!/^https:\/\/script\.google\.com\/(a\/)?macros\/.+\/exec$/.test(url)){st.textContent="Link phải bắt đầu bằng https://script.google.com/macros/ và kết thúc bằng /exec.";return}
  if(!k){st.textContent="Bạn chưa dán mã bí mật.";return}
  const b=$("#sy-go");b.disabled=true;st.textContent="Đang kết nối, có thể mất vài giây…";
  try{const o=await syncCall({url,k},{since:Number.MAX_SAFE_INTEGER,push:[]});
    sync.gen++;Object.assign(sync,{cfg:{url,k},sid:o.sid,rev:0,sh:{},err:null,last:0});saveSync();$("#sy-url").value=$("#sy-key").value="";st.textContent="";
    renderSync();await syncNow();if(!sync.err)toast("Đã kết nối và đồng bộ")}
  catch(e){st.textContent=SYNCERR[e]||SYNCERR.server}finally{b.disabled=false}
}
function syncOff(){sync.gen++;Object.assign(sync,{cfg:null,sid:"",rev:0,sh:{},err:null,last:0});clearTimeout(sync.timer);lsSet("sbh.sync","");setStatus();renderSync();toast("Đã ngắt kết nối. Dữ liệu vẫn còn trong máy và trên Sheet")}
function renderSync(){
  const on=!!sync.cfg;$("#sy-off").hidden=on;$("#sy-on").hidden=!on;if(!on)return;
  const n=syncDirty().length;
  $("#sy-st").innerHTML=sync.busy?"Đang đồng bộ…":sync.err?`<b style="color:var(--bad)">${esc(SYNCERR[sync.err]||SYNCERR.server)}</b>`:`<b style="color:var(--good)">✓ Đang đồng bộ tự động.</b>`;
  $("#sy-last").textContent=(sync.last?"Lần cuối: "+new Date(sync.last).toLocaleString("vi-VN"):"Chưa đồng bộ lần nào")+(n?` · ${n} phần chờ gửi`:"");
}
function syncStart(){
  loadSync();for(const d of Object.keys(sync.sh)){const x=(sync.sh[d]||{}).d;if(isDay(d)&&x&&x.ship&&days[d]&&!days[d].ship)days[d].ship=x.ship;if(isDay(d)&&x&&x.hs&&days[d]&&!days[d].hs)days[d].hs=x.hs}
  if(view()==="ho-so")renderHs();
  if(view()==="don")renderDon();if(!cat.vids){cat.vids=((sync.sh.catalog||{}).d||{}).vids||{};if(Object.keys(cat.vids).length){saveLocal();renderAll()}}renderSync();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncKick(200)});
  window.addEventListener("online",()=>syncKick(500));window.addEventListener("pageshow",()=>syncKick(400));
  setInterval(()=>{if(!document.hidden)syncKick(0)},60000);
  $("#sy-go").addEventListener("click",syncConnect);
  $("#sy-now").addEventListener("click",()=>syncNow());
  $("#sy-copy").addEventListener("click",async()=>{const c=syncCode();try{await window.sbhChep(c);toast("Đã sao chép. Dán vào app trên máy kia")}catch(e){const t=$("#sy-code");t.hidden=false;t.value=c;t.select()}});
  $("#sy-dis").addEventListener("click",e=>{const b=e.currentTarget;if(b.dataset.sure){delete b.dataset.sure;b.textContent="Ngắt kết nối";syncOff()}else{b.dataset.sure=1;b.textContent="Bấm lần nữa để ngắt";setTimeout(()=>{delete b.dataset.sure;b.textContent="Ngắt kết nối"},4000)}});
  syncKick(100);
}

async function doCopy(){
  const rows=exportRows();if(!rows.length){toast("Không có dữ liệu trong khoảng ngày này");return}
  const dmy=x=>x.slice(8)+"/"+x.slice(5,7)+"/"+x.slice(0,4);
  const clean=v=>String(v??"").replace(/[\t\r\n]+/g," ");
  const text=rows.map(({s,priceCol})=>[dmy(s.date),clean(s.sp),clean(s.qc),N(s.sl),priceCol==null?"":N(priceCol),N(s.gt)||"",clean(s.note)].join("\t")).join("\n");
  const box=$("#ex-box");box.value=text;
  try{await window.sbhChep(text);box.hidden=true;toast(`Đã sao chép ${rows.length} dòng`)}
  catch(e){box.hidden=false;box.focus();box.select();toast("Bấm giữ vào ô bên dưới → Sao chép")}
}
function renderCatalog(){
  const q=norm($("#cq").value.trim());
  const list=q?items().filter(it=>norm(it.sp+" "+it.qc).includes(q)).slice(0,30):items().filter(it=>it.changed||it.extra).slice(0,30);
  $("#clist").innerHTML=list.length?list.map(it=>{const k=key(it.sp,it.qc);const open=catOpen===k;
    const h=(cat.prices[k]||[]);const last=h[h.length-1];
    return `<div class="li" style="flex-direction:column;align-items:stretch"><button class="row between" style="background:none;border:0;padding:0;text-align:left;width:100%;min-height:40px" data-act="cat-open" data-k="${esc(k)}"><span><b>${esc(it.sp)}</b><br><span class="small muted">${esc(it.qc)}${it.extra?' <span class="tag">mới thêm</span>':""}${last?` <span class="tag">đổi từ ${esc(last.from.slice(8))}/${esc(last.from.slice(5,7))}</span>`:""}</span></span><span class="small num" style="text-align:right">nhập ${fmtK(it.gn)}<br><b>bán ${fmtK(it.gb)}</b></span></button>${open?`
      <div class="grid2" style="margin-top:8px"><div><label class="lab" for="cp-gn">Giá nhập mới</label><input class="field num" id="cp-gn" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.gn)}"></div><div><label class="lab" for="cp-gb">Giá bán mới</label><input class="field num" id="cp-gb" type="number" inputmode="decimal" min="0" step="any" value="${esc(it.gb)}"></div></div>
      <div><label class="lab" for="cp-from" style="margin-top:8px">Áp dụng từ ngày</label><input class="field" id="cp-from" type="date" value="${today()}"></div>
      <div class="small muted" style="margin-top:6px">Các món đã bán trước ngày áp dụng giữ nguyên giá cũ.</div>
      <div class="row" style="margin-top:8px">${h.length?`<button class="btn" data-act="cat-reset" data-k="${esc(k)}">Về giá gốc</button>`:""}<button class="btn primary block" data-act="cat-save" data-k="${esc(k)}">Lưu giá mới</button></div>`:""}</div>`}).join("")
    :`<div class="small muted">${q?"Không tìm thấy.":"Gõ tên để tìm. Sản phẩm đã đổi giá hoặc mới thêm sẽ hiện ở đây."}</div>`;
}
let catOpen=null;
function saveCatPrice(k){
  const it=items().find(x=>key(x.sp,x.qc)===k);if(!it)return;
  const gn=N($("#cp-gn").value),gb=N($("#cp-gb").value),from=$("#cp-from").value||today();
  if(!(gb>0)||gn<0){toast("Nhập giá hợp lệ (nghìn đồng)");return}
  const h=(cat.prices[k]||[]).filter(e=>e.from!==from);h.push({from,gn,gb});h.sort((a,b)=>a.from<b.from?-1:1);
  cat.prices={...cat.prices,[k]:h};cat.updatedAt=Date.now();invalidate();persist("catalog");catOpen=null;toast("Đã lưu giá mới");renderAll();
}
function resetCatPrice(k){const p={...cat.prices};delete p[k];cat.prices=p;cat.updatedAt=Date.now();invalidate();persist("catalog");catOpen=null;toast("Đã về giá gốc");renderAll()}
function addProduct(){
  const sp=$("#np-sp").value.trim(),qc=$("#np-qc").value.trim(),gn=N($("#np-gn").value),gb=N($("#np-gb").value);const msg=$("#np-msg");
  if(!sp||!qc){msg.textContent="Nhập tên sản phẩm và quy cách.";return}
  if(!(gb>0)||gn<0){msg.textContent="Nhập giá nhập và giá bán (nghìn đồng).";return}
  if(findItem(sp,qc)){msg.textContent="Sản phẩm + quy cách này đã có trong danh mục.";return}
  cat.extra=[...cat.extra,{sp,qc,gn,gb}];cat.updatedAt=Date.now();invalidate();persist("catalog");
  for(const id of ["np-sp","np-qc","np-gn","np-gb"])$("#"+id).value="";
  msg.textContent=`Đã thêm “${sp} – ${qc}”. Nhớ thêm dòng này vào sheet Danh Mục của file v5 trên máy tính.`;renderAll();
}
/* ---------- nhập danh mục từ file v5 ---------- */
let imp=null;
const shName=(wb,n)=>wb.SheetNames.find(s=>norm(s).replace(/\s+/g," ").trim()===n);
const cellStr=v=>v==null?"":String(v).replace(/\s+/g," ").trim();      // chỉ dùng để dò tiêu đề / ngày
const cellVal=v=>v==null?"":String(v).trim();                          // tên & quy cách: giữ nguyên như trong file
function cellDate(v){
  if(typeof v==="number"&&v>20000&&v<80000){const p=XLSX.SSF.parse_date_code(v);return p?p.y+"-"+pad(p.m)+"-"+pad(p.d):null}
  const m=cellStr(v).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)return m[3]+"-"+pad(+m[2])+"-"+pad(+m[1]);
  const m2=cellStr(v).match(/^(\d{4})-(\d{2})-(\d{2})/);return m2?m2[1]+"-"+m2[2]+"-"+m2[3]:null;
}
function headerOf(aoa,must){const h=aoa.findIndex(r=>Array.isArray(r)&&r.some(c=>norm(cellStr(c)).includes(must)));return h<0?null:{h,cols:aoa[h].map(c=>norm(cellStr(c)))}}
function withStt(rows){const seen=new Set();return rows.map(r=>{if(seen.has(r.s)||r.c)return seen.add(r.s),r;seen.add(r.s);const g=STT.get(r.s);return g?{...r,i:g.i,c:g.c}:r})}
function sttCell(v){const m=String(v??"").trim().match(/^(\D*?)\s*([\d.]*)$/);if(!m)return null;const c=CATS.find(x=>norm(x[1])===norm(m[1]));return c?{i:m[2],c:c[0]}:null}   // "Bàn 12" -> nhóm Bàn, số 12
async function readV5(file){
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array"});
  const dm=shName(wb,"danh muc");if(!dm)throw new Error("Không thấy sheet “Danh Mục” trong file này.");
  const aoa=XLSX.utils.sheet_to_json(wb.Sheets[dm],{header:1,raw:true,defval:null});
  const hd=headerOf(aoa,"ten san pham");if(!hd)throw new Error("Không thấy dòng tiêu đề “Tên sản phẩm” trong sheet Danh Mục.");
  const f=t=>hd.cols.findIndex(x=>t.every(w=>x.includes(w)));
  const cSp=f(["ten san pham"]),cQc=f(["quy cach"]);let cGn=f(["gia nhap","goc"]),cGb=f(["gia ban","goc"]);
  if(cGn<0)cGn=f(["gia nhap"]);if(cGb<0)cGb=f(["gia ban"]);
  if(cQc<0||cGn<0||cGb<0)throw new Error("Sheet Danh Mục thiếu cột Quy cách / Giá nhập / Giá bán.");
  const rows=[],seen=new Set(),bad=[],dup=[],cSt=hd.cols.indexOf("stt"),spSeen=new Set();
  for(let i=hd.h+1;i<aoa.length;i++){const r=aoa[i]||[];const sp=cellVal(r[cSp]);if(!sp)continue;
    const qc=cellVal(r[cQc])||"(không ghi quy cách)",gn=Number(r[cGn]),gb=Number(r[cGb]);
    if(!Number.isFinite(gn)||!Number.isFinite(gb)||gb<=0||gn<0){bad.push(i+1);continue}
    const k=key(sp,qc);if(seen.has(k)){dup.push(i+1);continue}seen.add(k);const o={s:sp,q:qc,n:gn,b:gb};if(!spSeen.has(sp)){spSeen.add(sp);const g=cSt>=0?sttCell(r[cSt]):null;if(g)Object.assign(o,g)}rows.push(o)}
  if(!rows.length)throw new Error("Sheet Danh Mục không có dòng sản phẩm nào hợp lệ.");
  const pcs=[];const dg=shName(wb,"doi gia");
  if(dg){const a=XLSX.utils.sheet_to_json(wb.Sheets[dg],{header:1,raw:true,defval:null});const h=headerOf(a,"ngay ap dung");
    if(h)for(let i=h.h+1;i<a.length;i++){const r=a[i]||[];const from=cellDate(r[0]),sp=cellVal(r[1]),qc=cellVal(r[2]);if(!from||!sp||!qc)continue;
      const gn=r[3]===null||r[3]===""?null:Number(r[3]),gb=r[4]===null||r[4]===""?null:Number(r[4]);
      if((gn!=null&&!Number.isFinite(gn))||(gb!=null&&!Number.isFinite(gb))||(gn==null&&gb==null))continue;pcs.push({from,sp,qc,gn,gb})}}
  return {rows:withStt(rows),pcs,bad,dup,file:file.name};
}
function diffImport(d){
  const nk=new Map(d.rows.map(r=>[key(r.s,r.q),r]));
  const added=[],price=[],removed=[],ren=new Map();
  for(const [k,r] of nk){const o=BASEKEY.get(k);if(!o)added.push(r);else if(N(o.gn0)!==N(r.n)||N(o.gb0)!==N(r.b))price.push({r,o})}
  const byQc=new Map();for(const r of added){if(!byQc.has(r.q))byQc.set(r.q,[]);byQc.get(r.q).push(r)}
  for(const o of BASE){const k=key(o.sp,o.qc);if(nk.has(k))continue;const c=byQc.get(o.qc);if(c&&c.length===1)ren.set(k,c[0].s);else removed.push(o)}
  const renTo=new Set([...ren.entries()].map(([k,s])=>key(s,k.slice(k.indexOf("|")+1))));
  const added2=added.filter(r=>!renTo.has(key(r.s,r.q)));
  const pcsNew=d.pcs.filter(p=>nk.has(key(p.sp,p.qc))&&!(cat.prices[key(p.sp,p.qc)]||[]).some(e=>e.from===p.from&&e.gn==p.gn&&e.gb==p.gb));
  const stt=d.rows.filter(r=>r.c&&((STT.get(r.s)||{}).i||"")+"|"+((STT.get(r.s)||{}).c||"")!==(r.i||"")+"|"+r.c);
  return {added:added2,price,removed,ren,pcsNew,stt};
}
function renderImport(){
  const info=$("#imp-info");if(!info)return;
  info.innerHTML=base.rows?`Danh mục đang dùng: <b>${esc(base.file||"file v5")}</b> · ${fmtN(BASE.length)} dòng · nhập lúc ${esc(new Date(base.updatedAt).toLocaleString("vi-VN"))}.`
    :`Danh mục đang dùng: chưa nhập. Sửa giá hoặc thêm sản phẩm trong file v5, lưu file lên Google Drive, rồi chọn file ở đây.`;
  const el=$("#imp-prev");
  if(!imp){el.innerHTML="";return}
  if(imp.err){el.innerHTML=`<div class="banner"><b>Không đọc được file.</b> ${esc(imp.err)}</div>`;return}
  const {d,x}=imp;const li=(arr,f)=>arr.slice(0,12).map(f).join("")+(arr.length>12?`<div class="li small muted">… và ${arr.length-12} dòng nữa</div>`:"");
  const sec=(t,arr,f)=>arr.length?`<details class="small"><summary><b>${t} (${arr.length})</b></summary><div class="list-plain">${li(arr,f)}</div></details>`:"";
  const renArr=[...x.ren.entries()];const nothing=!x.added.length&&!x.price.length&&!x.removed.length&&!renArr.length&&!x.pcsNew.length&&!x.stt.length;
  el.innerHTML=`<div class="banner"><b>${esc(d.file)}</b>: ${fmtN(d.rows.length)} dòng danh mục.${d.bad.length?` Bỏ qua ${d.bad.length} dòng thiếu giá (dòng ${esc(d.bad.slice(0,8).join(", "))}${d.bad.length>8?"…":""}).`:""}${d.dup.length?` Bỏ qua ${d.dup.length} dòng trùng.`:""}</div>`
    +(nothing?`<div class="small muted">Danh mục trong file giống hệt app – không có gì để cập nhật.</div>`:
    sec("Sản phẩm / quy cách mới",x.added,r=>`<div class="li"><span>${esc(r.s)}<br><span class="small muted">${esc(r.q)}</span></span><span class="small num">${fmtK(r.n)} / <b>${fmtK(r.b)}</b></span></div>`)
    +sec("Đổi giá gốc",x.price,({r,o})=>`<div class="li"><span>${esc(r.s)}<br><span class="small muted">${esc(r.q)}</span></span><span class="small num">${fmtK(o.gn0)}/${fmtK(o.gb0)} → <b>${fmtK(r.n)}/${fmtK(r.b)}</b></span></div>`)
    +sec("Đổi tên sản phẩm (đơn đã bán chuyển theo)",renArr,([k,s])=>`<div class="li"><span>${esc(k.slice(0,k.indexOf("|")))} → <b>${esc(s)}</b><br><span class="small muted">${esc(k.slice(k.indexOf("|")+1))}</span></span></div>`)
    +sec("Không còn trong file (đơn cũ vẫn giữ)",x.removed,o=>`<div class="li"><span>${esc(o.sp)}<br><span class="small muted">${esc(o.qc)}</span></span></div>`)
    +sec("Số thứ tự thay đổi",x.stt,r=>`<div class="li"><span>${esc(r.s)}</span><span class="small num">${esc(CATLABEL.get(r.c))} ${esc(r.i||"–")}</span></div>`)
    +sec("Dòng Đổi Giá mới",x.pcsNew,p=>`<div class="li"><span>${esc(p.sp)}<br><span class="small muted">${esc(p.qc)} · từ ${esc(p.from.slice(8))}/${esc(p.from.slice(5,7))}/${esc(p.from.slice(0,4))}</span></span><span class="small num">${p.gn==null?"–":fmtK(p.gn)} / <b>${p.gb==null?"–":fmtK(p.gb)}</b></span></div>`))
    +`<div class="row"><button class="btn" data-act="imp-cancel">Hủy</button>${nothing?"":`<button class="btn primary block" data-act="imp-apply">Áp dụng vào app</button>`}</div>`;
}
async function onImpFile(e){
  const file=e.target.files&&e.target.files[0];e.target.value="";if(!file)return;
  if(!window.XLSX){imp={err:"Chưa tải xong thư viện Excel, thử lại sau vài giây."};renderImport();return}
  imp={err:"Đang đọc…"};renderImport();
  try{const d=await readV5(file);imp={d,x:diffImport(d)}}catch(err){imp={err:(err&&err.message)||"File không đúng định dạng .xlsx."}}
  renderImport();
}
function applyImport(){
  if(!imp||!imp.d)return;const {d,x}=imp;const now=Date.now();
  base={rows:d.rows,file:d.file,updatedAt:now};setBase(base.rows);persist("catbase");
  let catCh=false;
  if(x.ren.size){for(const dt of Object.keys(days)){if(days[dt]&&migSales(days[dt].sales,x.ren)){days[dt].updatedAt=now;persist(dt)}}if(migCat(x.ren))catCh=true}
  if(x.pcsNew.length){const p={...cat.prices};for(const c of x.pcsNew){const k=key(c.sp,c.qc);const h=(p[k]||[]).filter(e=>e.from!==c.from);h.push({from:c.from,gn:c.gn,gb:c.gb});h.sort((a,b)=>a.from<b.from?-1:1);p[k]=h}cat.prices=p;catCh=true}
  const ex=cat.extra.filter(e=>!BASEKEY.has(key(e.sp,e.qc)));if(ex.length!==cat.extra.length){cat.extra=ex;catCh=true}
  if(catCh){cat.updatedAt=now;persist("catalog")}
  invalidate();imp=null;toast("Đã cập nhật danh mục từ "+d.file);renderAll();
}
function renderStoreInfo(){
  const el=$("#store-info");if(!el)return;
  const nd=Object.keys(days).filter(d=>(days[d].sales||[]).length).length,ns=Object.values(days).reduce((a,d)=>a+(d.sales||[]).length,0);
  el.innerHTML=`${sync.cfg?"<b>Dữ liệu nằm trong máy này và trên Google Sheet của bạn.</b> Mất máy hay gỡ app vẫn lấy lại được bằng cách kết nối lại.":"<b>Dữ liệu chỉ nằm trong máy này.</b> Gỡ app là mất phần chưa sao lưu. Kết nối Google Sheet ở trên để tự đồng bộ, hoặc mỗi tuần sao lưu một lần."}<br><span class="muted">${ns} món đã bán trong ${nd} ngày · ${BASE.length} quy cách.</span>`;
  const dl=$("#sp-list");if(dl&&dl.options.length!==groups().size)dl.innerHTML=[...groups().keys()].map(n=>`<option value="${esc(n)}"></option>`).join("");
}

/* ---------- routing & events ---------- */
const VIEWS=["don","ban","ngay","thong-ke","xu-huong","ho-so","them"];
function view(){const h=location.hash.slice(1);return VIEWS.includes(h)?h:"ban"}
function renderAll(){const v=view();document.body.dataset.v=v;document.body.classList.toggle("wide",v==="thong-ke");
  for(const x of VIEWS)$("#v-"+x).hidden=x!==v;
  for(const a of document.querySelectorAll("nav.tabs a"))a.toggleAttribute("aria-current",a.dataset.v===v),a.dataset.v===v&&a.setAttribute("aria-current","page");
  if(v==="don")renderDon();if(v==="ho-so")renderHs();if(v==="ban")renderBan();if(v==="ngay")renderNgay();if(v==="thong-ke")renderThongKe();if(v==="xu-huong"&&window.sbhXuHuong)window.sbhXuHuong();if(v==="them"){renderSync();renderExport();renderCatalog();renderImport();renderStoreInfo()}
}
window.addEventListener("hashchange",()=>{renderAll();window.scrollTo(0,0)});
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-act]");if(!el)return;const a=el.dataset.act;
  if(a.startsWith("don-"))donAct(a,el);
  else if(a.startsWith("hs-"))hsAct(a,el);
  else if(a.startsWith("hx-"))hxAct(a,el);
  else if(a==="go"){location.hash=el.dataset.to}
  else if(a==="day-prev"){saveNote();curDate=addDays(curDate,-1);renderAll()}
  else if(a==="day-next"){saveNote();curDate=addDays(curDate,1);renderAll()}
  else if(a==="cat"){const c=el.dataset.c;setCat(curCat===c?null:c);openSp=null;renderBan()}
  else if(a==="vid"){openVid(el.dataset.sp)}
  else if(a==="vid-close"){closeVid()}
  else if(a==="vid-copy"){copyVid(el)}
  else if(a==="vid-edit"){setVidEdit(!vidEdit)}
  else if(a==="vid-del"){delVid(el)}
  else if(a==="toggle-sp"||a==="open-sp"){const sp=el.dataset.sp;openSp=(a==="toggle-sp"&&openSp===sp)?null:sp;if(a==="open-sp"){$("#q").value="";setCat(catOf(sp))}renderBan();if(a==="open-sp"){const t=[...document.querySelectorAll(".prod.open")][0];t&&t.scrollIntoView({block:"start",behavior:"smooth"})}}
  else if(a==="pick"){openSheet({mode:"add",sp:el.dataset.sp,qc:el.dataset.qc,date:curDate})}
  else if(a==="edit-sale"){const s=(days[curDate].sales||[]).find(x=>x.id===el.dataset.id);if(s)openSheet({mode:"edit",sp:s.sp,qc:s.qc,date:curDate,id:s.id})}
  else if(a==="sh-close"){closeSheet()}
  else if(a==="sh-save"){saveSheet()}
  else if(a==="sh-del"){deleteSale()}
  else if(a==="del-sale"){askDelete(curDate,el.dataset.id)}
  else if(a==="pin-ok"){confirmPin()}
  else if(a==="pin-cancel"){closePin()}
  else if(a==="undo-del"){undoDelete()}
  else if(a==="lock-now"){lockNow()}
  else if(a==="sl-dec"){$("#f-sl").value=Math.max(1,N($("#f-sl").value)-1);updatePreview()}
  else if(a==="sl-inc"){$("#f-sl").value=N($("#f-sl").value)+1;updatePreview()}
  else if(a==="yr-prev"){year--;selMonth=0;renderThongKe()}
  else if(a==="yr-next"){year++;selMonth=0;renderThongKe()}
  else if(a==="sel-month"){const m=+el.dataset.m;selMonth=selMonth===m?0:m;renderThongKe()}
  else if(a==="ex-range"){const t=today(),r=el.dataset.r;let f=t,to=t;
    if(r==="week")f=addDays(t,-6);else if(r==="month")f=t.slice(0,8)+"01";else if(r==="prev"){const d=parseDs(t.slice(0,8)+"01");d.setDate(0);to=ds(d);f=to.slice(0,8)+"01"}else if(r==="all"){f="";to=""}
    $("#ex-from").value=f;$("#ex-to").value=to;$("#ex-box").hidden=true;renderExport()}
  else if(a==="ex-xlsx"){doXlsx(false)}
  else if(a==="ex-copy"){doCopy()}
  else if(a==="cat-open"){catOpen=catOpen===el.dataset.k?null:el.dataset.k;renderCatalog()}
  else if(a==="cat-save"){saveCatPrice(el.dataset.k)}
  else if(a==="cat-reset"){resetCatPrice(el.dataset.k)}
  else if(a==="np-add"){addProduct()}
  else if(a==="von-copy"){copyVon(el.dataset.i==null?null:+el.dataset.i)}
  else if(a==="kh"){setKh(el.dataset.kh)}
  else if(a==="dper"){dashP=el.dataset.p;lsSet("sbh.dashP",dashP);renderDash()}
  else if(a==="imp-apply"){applyImport()}
  else if(a==="imp-cancel"){imp=null;renderImport()}
  else if(a==="backup"){saveBackup()}
  else if(a==="rs-yes"){applyBackup()}
  else if(a==="rs-no"){rsData=null;$("#rs-ask").hidden=true}
  else if(a==="resync"){if(store.mode==="db"){for(const d of Object.keys(days))store.pending.add(d);if(cat.updatedAt)store.pending.add("catalog");saveLocal();flushAll();setStatus()}doXlsx(true)}
});
$("#metric").addEventListener("click",e=>{const b=e.target.closest("button[data-m]");if(!b)return;metric=b.dataset.m;renderThongKe()});
$("#q").addEventListener("input",()=>{renderPlist();$("#fav-wrap").hidden=!!$("#q").value.trim()||!!curCat});
$("#cq").addEventListener("input",()=>{catOpen=null;renderCatalog()});
$("#imp-file").addEventListener("change",onImpFile);
for(const id of ["don-date-in","ban-date-in","ngay-date-in"])$("#"+id).addEventListener("change",e=>{if(e.target.value){saveNote();curDate=e.target.value;renderAll()}});
for(const id of ["f-sl","f-gb","f-gt","f-qc","f-date"])$("#"+id).addEventListener("input",updatePreview);
$("#f-qc").addEventListener("change",()=>{const it=findItem(edit.sp,$("#f-qc").value);if(it)$("#f-gb").value=priceAt(it,$("#f-date").value||curDate).gb;updatePreview()});
$("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet")closeSheet()});
$("#von-list").addEventListener("input",e=>{const i=e.target.dataset.von;if(i==null||!vonNhom[i])return;vonCu[vonNhom[i].ck]=e.target.value;vonDien(vonNhom[i],i)});
$("#pin").addEventListener("click",e=>{if(e.target.id==="pin")closePin()});
$("#pin-in").addEventListener("keydown",e=>{if(e.key==="Enter")confirmPin()});
$("#pin-in").addEventListener("input",e=>{const v=e.target.value.replace(/\D/g,"");$("#pin-err").textContent="";if(v.length>=6)confirmPin()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("#vid").hidden)return closeVid();if(!$("#pin").hidden)closePin();else if(!$("#sheet").hidden)closeSheet()}});
$("#day-note").addEventListener("input",()=>{noteDirty=true;noteDate=noteDate||curDate;$("#note-st").textContent="Đang gõ…";clearTimeout(noteTimer);noteTimer=setTimeout(saveNote,900)});
$("#day-note").addEventListener("blur",saveNote);
for(const id of ["ex-from","ex-to"])$("#"+id).addEventListener("change",()=>{$("#ex-box").hidden=true;renderExport()});
$("#ps-sp").addEventListener("change",()=>{$("#ps-qc").value="";renderProdStat()});
$("#ps-qc").addEventListener("change",renderProdStat);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveNote();else{const t=today();if(t!==renderAll._day){if(curDate===renderAll._day)curDate=t;renderAll._day=t;renderAll()}}});

window.sbhStatus=setStatus;
for(const id of ["rs-file1","rs-file2"])$("#"+id).addEventListener("change",pickBackup);

/* ---------- start ---------- */
loadLocal();
{const t=today();$("#ex-from").value=t.slice(0,8)+"01";$("#ex-to").value=t;renderAll._day=t}
if(!location.hash){try{history.replaceState(null,"","#ban")}catch(e){}}
renderAll();setStatus();
connect();
syncStart();
};
