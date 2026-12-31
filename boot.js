/* Nạp / lưu dữ liệu trong iPhone (IndexedDB), chia sẻ file, chạy khi mất mạng. */
(function(){
"use strict";
let db=null;const mem=new Map();
const KV=window.sbhKV={bad:false,get:k=>mem.has(k)?mem.get(k):null,set(k,v){
  mem.set(k,v);
  if(!db){try{localStorage.setItem("kv."+k,v)}catch(e){KV.bad=true}return}
  try{const tx=db.transaction("kv","readwrite");tx.objectStore("kv").put(v,k);
    const fail=()=>{KV.bad=true;const el=document.getElementById("status");if(el){el.className="chip bad";el.textContent="Lỗi lưu – hãy sao lưu ngay"}};
    tx.onerror=fail;tx.onabort=fail;tx.oncomplete=()=>{KV.bad=false}}catch(e){KV.bad=true}
}};
window.sbhBackedUp=()=>{KV.set("sbh.lastBackup",String(Date.now()));window.sbhStatus&&window.sbhStatus()};
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open("sobanhang",2);
  r.onupgradeneeded=()=>{const d=r.result;for(const s of ["days","meta","kv"])if(!d.objectStoreNames.contains(s))d.createObjectStore(s)};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error("blocked"))});
const all=s=>new Promise((ok,no)=>{const out={},r=db.transaction(s).objectStore(s).openCursor();r.onsuccess=()=>{const c=r.result;if(c){out[c.key]=c.value;c.continue()}else ok(out)};r.onerror=()=>no(r.error)});
function save({filename,data}){
  const type=data&&data.type||(/json$/.test(filename)?"application/json":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  const file=new File([data],filename,{type});
  const link=()=>{const u=URL.createObjectURL(file),a=document.createElement("a");a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
  if(navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file]}).catch(e=>{if(e&&e.name==="AbortError")throw {code:"declined"};link()});
  link();return Promise.resolve();
}
window.claude={use:n=>Promise.resolve(n==="downloads"?{save}:null)};
(async()=>{
  try{
    db=await open();const kv=await all("kv");for(const k in kv)mem.set(k,kv[k]);
    if(!mem.has("sbh.days")){ // bản app cũ trên cùng trang: chuyển sang
      const d=await all("days"),m=await all("meta");
      if(Object.keys(d).length)KV.set("sbh.days",JSON.stringify(d));
      if(m.cat)KV.set("sbh.cat",JSON.stringify(m.cat));
      if(m.base&&m.base.length)KV.set("sbh.base",JSON.stringify({rows:m.base.map(r=>({s:r.sp,q:r.qc,n:r.gn0,b:r.gb0})),file:"app cũ",updatedAt:Date.now()}));
    }
  }catch(e){db=null;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("kv."))mem.set(k.slice(3),localStorage.getItem(k))}}catch(_){}}
  window.sbhStart();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
})();
