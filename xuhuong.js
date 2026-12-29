/* XU HƯỚNG TỪ KHÓA: đứng riêng, không đụng tới số liệu bán hàng */
(function(){
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const D=JSON.parse($("#xh-data").textContent);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length,sg=v=>(v>0?"+":v<0?"−":"")+Math.abs(v)+"%";
const names=Object.keys(D.w);
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
/* mùa vụ: trung vị 5 năm của (tháng / trung bình năm đó) */
let SS={},SN={},RK=[];
const dv=s=>s.split("-").reverse().map(Number).join("/");
function prep(){
SS={};SN={};const m0=+D.m0.slice(5,7)-1;
for(const k of names){SS[k]=[];SN[k]=[];const y=[0,1,2,3,4].map(i=>D.m[k].slice(i*12,i*12+12)),a=y.map(avg);
  for(let i=0;i<12;i++){const m=(m0+i)%12,v=y.map((r,j)=>r[i]/a[j]*100).sort((p,q)=>p-q);SS[k][m]=Math.round(v[2]);SN[k][m]=v.filter(x=>x>100).length}}
RK=names.map(k=>{const w=D.w[k],m=D.m[k],n=avg(w.slice(-4));return {k,n:Math.round(n),c:Math.round((n/avg(w.slice(-8,-4))-1)*100),y:Math.round((m[59]/m[47]-1)*100)}}).sort((a,b)=>b.n-a.n);
const end=new Date(Date.parse(D.w0+"T00:00:00Z")+(52*7-1)*864e5).toISOString().slice(0,10),old=Math.floor((Date.now()+7*3600e3-Date.parse(D.at+"T00:00:00Z"))/864e5);
$("#xh-end").textContent=dv(end);$("#xh-at").textContent=dv(D.at);
$("#xh-fresh").innerHTML=`Số liệu lấy ngày <b>${esc(dv(D.at))}</b>`+(old>=30?` · <span class="down">đã ${old} ngày, nên cập nhật</span>`:"");
}
prep();
const bai={
  'bàn ăn':[['Kích thước bàn ăn: nhà mấy người thì chọn bàn cỡ nào','kích thước bàn ăn, bàn ăn 6 ghế'],['Bộ bàn ăn gỗ cao su tự nhiên đón Tết, có sẵn tại kho','bộ bàn ăn, bàn ăn gỗ, bộ bàn ăn gỗ'],['Các mẫu bàn ăn gỗ đẹp đang có tại kho','mẫu bàn ăn, bàn ăn đẹp, bàn ghế ăn gỗ']],
  'tủ quần áo':[['Phòng nhỏ nên chọn tủ quần áo nào','tủ quần áo nhỏ'],['Tủ cửa lùa hay cửa mở: chọn loại nào cho phòng bạn','tủ quần áo cửa lùa'],['Dọn nhà, sắp lại quần áo: mẫu tủ có sẵn tại kho','tủ quần áo, tủ gỗ công nghiệp']],
  'bàn làm việc':[['Kích thước bàn làm việc phù hợp cho phòng nhỏ','kích thước bàn làm việc, bàn làm việc nhỏ'],['Bàn làm việc gỗ chân sắt: các kiểu chân và cách chọn','bàn làm việc gỗ, bàn chân sắt'],['Góc làm việc tại nhà gọn đẹp với combo bàn và ghế','bàn ghế làm việc, bàn làm việc tại nhà']],
  'ghế văn phòng':[['Ngồi làm cả ngày: chọn ghế văn phòng thế nào','ghế văn phòng, ghế tựa lưng văn phòng'],['Trang bị ghế cho văn phòng mới, có sẵn tại kho','bàn ghế văn phòng, ghế làm việc văn phòng'],['So sánh các mẫu ghế văn phòng theo tầm giá','ghế văn phòng, ghế xoay văn phòng']],
  'tủ nhựa':[['Tủ nhựa cho bé: xếp đồ gọn, dễ lau chùi','tủ nhựa quần áo trẻ em'],['Tủ nhựa 3 cánh: nhà nào nên dùng','tủ nhựa 3 cánh'],['Các mẫu tủ nhựa có sẵn tại Đà Nẵng','tủ nhựa đài loan đà nẵng']],
  'ghế xoay':[['Ghế xoay văn phòng có sẵn, giao lắp tại Đà Nẵng','ghế xoay văn phòng, ghế xoay'],['Cách chỉnh ghế xoay để ngồi thoải mái hơn','ghế xoay, ghế làm việc văn phòng'],['Combo bàn và ghế xoay cho góc làm việc','ghế xoay, bàn ghế làm việc']],
  'nệm cao su':[['Chọn độ dày nệm cao su theo giường nhà bạn','nệm cao su'],['Combo giường và nệm cho phòng ngủ mới','nệm cao su, giường gỗ'],['Cách vệ sinh và giữ nệm cao su bền','nệm cao su']],
  'sofa giường':[['Nhà có khách ở lại: sofa giường gấp gọn','sofa giường, sofa bed'],['Sofa giường da, nỉ hay nhung: chọn loại nào','ghế sofa da, sofa giường'],['Phòng khách nhỏ vẫn đủ chỗ ngủ với sofa giường','ghế sofa giường thông minh']],
  'giường gỗ':[['Chọn kích thước giường theo diện tích phòng','giường gỗ'],['Các mẫu giường gỗ có sẵn tại kho','giường gỗ, giường gỗ đà nẵng'],['Combo giường và tủ quần áo cho phòng ngủ','giường gỗ, tủ quần áo']],
  'ghế giám đốc':[['Ghế giám đốc theo 3 tầm giá: hơn 1, 2 và 3 triệu','ghế giám đốc'],['Bộ bàn ghế cho phòng giám đốc','bàn làm việc giám đốc, ghế giám đốc'],['Nên chọn ghế giám đốc thế nào cho phòng nhỏ','ghế giám đốc']],
  'ghế gaming':[['Combo bàn ghế gaming cho góc chơi game','ghế gaming, bàn gaming'],['Ghế gaming hay ghế văn phòng: nên chọn loại nào','ghế gaming, ghế văn phòng'],['Mẫu ghế gaming có sẵn tại kho','ghế gaming']]};
const TH=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"],LU=[1,0,1,0,2,0,3];
function plan(i){
  const n=Math.floor((Date.now()+7*3600e3)/864e5)+i,d=new Date(n*864e5),m=d.getUTCMonth();
  const all=RK.map(r=>({k:r.k,t:SS[r.k][m],c:SN[r.k][m],s:SS[r.k][m]*r.n})).sort((a,b)=>b.s-a.s),ok=all.filter(r=>r.t>=100&&r.c>=3),ds=ok.length>=3?ok:all;
  const c=ds[LU[d.getUTCDay()]%ds.length],b=bai[c.k][n%3];
  return {d:TH[d.getUTCDay()]+", "+d.getUTCDate()+"/"+(m+1),k:c.k,t:b[0],w:b[1]};
}
function rHom(){
  const p=plan(0);
  $("#xh-today").innerHTML=`<div class="l">${esc(p.d)} nên đăng</div><div class="v">${esc(p.k)}</div><div class="c">${esc(p.t)}</div><div class="k">Từ khóa: ${esc(p.w)}</div>`;
  $("#xh-plan").innerHTML=[1,2,3,4,5,6].map(i=>{const q=plan(i);return `<div class="li"><span><span class="small muted">${esc(q.d)}</span><br><b>${esc(q.k)}</b><br><span class="small">${esc(q.t)}</span></span></div>`}).join("");
}
const bars=(rows,f)=>{const mx=Math.max(...rows.map(r=>r[1]));return rows.map(r=>`<div class="xb"><div><span>${esc(r[0])}</span><b class="num">${esc(f(r[1]))}</b></div><i style="width:${Math.max(2,r[1]/mx*100).toFixed(1)}%"></i></div>`).join("")};
function rKw(){
  const s=$("#xh-sp");if(!s.options.length){s.innerHTML=Object.keys(D.kw).map(k=>`<option>${esc(k)}</option>`).join("")}
  const k=s.value,[a,c,t]=D.kw[k],n=D.nc[k],T="Tổng số cụm từ",rows=Object.entries(n).filter(([x,v])=>x!==T&&v>0).sort((p,q)=>q[1]-p[1]).slice(0,5);
  $("#xh-kw").innerHTML=`<b>${esc(a)}</b><div class="xtags">${c.map(x=>`<span>${esc(x)}</span>`).join("")}</div><div class="small muted">Tiêu đề gợi ý</div><div>“${esc(t)}”</div><div class="small muted" style="margin-top:12px">Khách kèm điều gì, trong ${n[T]} cụm từ</div>${bars(rows,v=>v+" cụm")}`;
  $("#xh-more").innerHTML=[["Kệ tivi","Kệ, tủ tivi"],["Bàn trang điểm","Bàn trang điểm"],["Tủ giày","Tủ giày"]].map(([l,x])=>`<div class="li"><span>${l}</span><b class="num">${D.nc[x][T]} cụm từ</b></div>`).join("");
  $("#xh-rise").innerHTML=Object.entries(D.q).map(([g,l])=>`<b>${esc(g)}</b><div class="xtags" style="margin:6px 0 12px">${l.map(x=>`<span>${esc(x[0])} <span style="border:0;padding:0" class="muted">${esc(x[1])}</span></span>`).join("")}</div>`).join("")+`<div class="muted">“Đột phá” là tăng rất mạnh từ mức gần như chưa có ai tìm.</div>`;
}
let range="w",pick=["bàn ăn","tủ quần áo","bàn làm việc","tủ nhựa"];
function rBieu(){
  for(const b of $$("[data-xr]"))b.setAttribute("aria-pressed",String(b.dataset.xr===range));
  const full=pick.filter(Boolean).length>=4;
  $("#xh-pick").innerHTML=RK.map(r=>{const i=pick.indexOf(r.k);return `<button data-xk="${esc(r.k)}" aria-pressed="${i>=0}"${i<0&&full?" disabled":""}><span class="xsw"${i>=0?` style="background:var(--x${i})"`:""}></span>${esc(r.k)}</button>`}).join("");
  const cl=v=>v>=5?"up":v<=-5?"down":"";
  $("#xh-rank").innerHTML=`<thead><tr><th>Từ khóa</th><th>Điểm</th><th>4 tuần</th><th>Năm ngoái</th></tr></thead><tbody>${RK.map(r=>`<tr><td>${esc(r.k)}</td><td>${r.n}</td><td class="${cl(r.c)}">${sg(r.c)}</td><td class="${cl(r.y)}">${sg(r.y)}</td></tr>`).join("")}</tbody>`;
  chart();
}
function chart(){
  const el=$("#xh-chart"),W=el.clientWidth;if(!W)return;
  const H=230,L=34,R=8,T=20,B=22,src=D[range],se=pick.map((k,i)=>k&&{k,i,v:src[k]}).filter(Boolean),n=se[0].v.length;
  const date=i=>{if(range==="w")return new Date(Date.parse(D.w0+"T00:00:00Z")+i*7*864e5);const y=+D.m0.slice(0,4);return new Date(Date.UTC(y+Math.floor(i/12),i%12,1))};
  let mx=Math.max(...se.flatMap(s=>s.v));const st=mx>300?100:mx>120?50:mx>40?20:10;mx=Math.ceil(mx/st)*st;
  const x=i=>L+(W-L-R)*i/(n-1),y=v=>T+(H-T-B)*(1-v/mx);let g="";
  for(let v=0;v<=mx;v+=st)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`;
  let lm=-1,ln=0;for(let i=0;i<n;i++){const d=date(i),m=d.getUTCMonth(),yr=d.getUTCFullYear();
    if(range==="m"?m===0:(m!==lm&&i>0&&i<n-1&&m%2===0))g+=`<text x="${x(i)}" y="${H-5}" text-anchor="${range==="m"&&i===0?"start":"middle"}">${range==="m"?yr:"T"+(m+1)}</text>`;lm=m}
  const t0=date(0).getTime(),t1=date(n-1).getTime();
  for(const s of ["2022-02-01","2023-01-22","2024-02-10","2025-01-29","2026-02-17","2027-02-06","2028-01-26"]){const t=Date.parse(s+"T00:00:00Z");if(t<=t0||t>=t1)continue;const p=L+(W-L-R)*(t-t0)/(t1-t0);g+=`<line x1="${p}" x2="${p}" y1="${T-4}" y2="${H-B}" stroke="var(--ghost)" stroke-dasharray="3 4"/><text x="${p}" y="11" text-anchor="middle">Tết</text>`}
  for(const s of se)g+=`<polyline fill="none" stroke="var(--x${s.i})" stroke-width="2" stroke-linejoin="round" points="${s.v.map((v,i)=>x(i).toFixed(1)+","+y(v).toFixed(1)).join(" ")}"/>`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Biểu đồ đường mức quan tâm: ${esc(se.map(s=>s.k).join(", "))}">${g}<line class="cur" y1="${T}" y2="${H-B}" stroke="var(--muted)" visibility="hidden"/></svg><div class="xtip num" hidden></div>`;
  const svg=el.querySelector("svg"),cu=el.querySelector(".cur"),tip=el.querySelector(".xtip");
  const mv=e=>{const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left-L)/(W-L-R)*(n-1)))),d=date(i),X=x(i);
    cu.setAttribute("x1",X);cu.setAttribute("x2",X);cu.setAttribute("visibility","visible");tip.hidden=false;
    tip.innerHTML=`<strong>${range==="w"?"Tuần "+d.getUTCDate()+"/"+(d.getUTCMonth()+1)+"/"+d.getUTCFullYear():"Tháng "+(d.getUTCMonth()+1)+"/"+d.getUTCFullYear()}</strong>`+[...se].sort((a,b)=>b.v[i]-a.v[i]).map(s=>`<div><span class="xsw" style="background:var(--x${s.i})"></span>${esc(s.k)}<b>${Math.round(s.v[i])}</b></div>`).join("");
    const w=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(W-w,X+12+w>W?X-12-w:X+12))+"px"};
  svg.addEventListener("pointermove",mv);svg.addEventListener("pointerdown",mv);svg.addEventListener("pointerleave",()=>{tip.hidden=true;cu.setAttribute("visibility","hidden")});
}
function rMua(){
  for(const e of $$("[data-xz]")){const [k,m]=e.dataset.xz.split("|");e.textContent=SS[k][m-1]}
  $("#xh-heat").innerHTML=`<thead><tr><th>Món</th>${SS[names[0]].map((_,i)=>`<th>T${i+1}</th>`).join("")}</tr></thead><tbody>${RK.map(r=>`<tr><td>${esc(r.k)}</td>${SS[r.k].map(v=>`<td style="${v>100?`background:color-mix(in srgb,var(--accent) ${Math.min(55,(v-100)*3)}%,transparent);`:""}${v>=105?"font-weight:700":v<95?"color:var(--muted)":""}">${v}</td>`).join("")}</tr>`).join("")}</tbody>`;
}
function rDn(){
  $("#xh-tn").innerHTML=bars(D.tn,v=>v.toFixed(1).replace(".",","));
  $("#xh-sm").innerHTML=D.sm.map(r=>`<div class="li"><span>${esc(r[0])}<br><span class="small muted">${esc(r[2])} · <a href="${/^https:\/\//.test(r[4])?esc(r[4]):"#"}" target="_blank" rel="noopener">${esc(r[3])}</a></span></span><b class="num" style="white-space:nowrap">${esc(r[1])}</b></div>`).join("");
}
const R={"hom-nay":rHom,"tu-khoa":rKw,"bieu-do":rBieu,"mua-vu":rMua,"da-nang":rDn};
let tab=R[get("sbh.xhTab")]?get("sbh.xhTab"):"hom-nay";
function render(){
  if($("#v-xu-huong").hidden)return;
  for(const b of $$("[data-xh]"))b.setAttribute("aria-pressed",String(b.dataset.xh===tab));
  for(const p of $$("[data-xp]"))p.hidden=p.dataset.xp!==tab;
  R[tab]();
}
window.sbhXuHuong=render;
$("#v-xu-huong").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(b.id==="xh-upd"){const h=$("#xh-how");h.hidden=!h.hidden;b.setAttribute("aria-expanded",String(!h.hidden));return}
  if("xmsg" in d){Promise.resolve().then(()=>navigator.clipboard.writeText(D.msg)).then(()=>{b.textContent="Đã sao chép, dán vào Claude";setTimeout(()=>{b.textContent="Sao chép lời nhắn"},2500)},()=>{const t=$("#xh-msg");t.hidden=false;t.focus();t.select()});return}
  if(d.xh){tab=d.xh;put("sbh.xhTab",tab);render()}
  else if(d.xr){range=d.xr;rBieu()}
  else if(d.xk){const i=pick.indexOf(d.xk);if(i>=0){if(pick.filter(Boolean).length>1)pick[i]=null}else{const f=pick.findIndex(x=>!x);if(f>=0)pick[f]=d.xk;else if(pick.length<4)pick.push(d.xk)}rBieu()}
  else if("xcopy" in d){const p=plan(0),t=p.t+"\nTừ khóa: "+p.w,done=m=>{b.textContent=m;setTimeout(()=>{b.textContent="Sao chép chủ đề và từ khóa"},2000)};
    Promise.resolve().then(()=>navigator.clipboard.writeText(t)).then(()=>done("Đã sao chép"),()=>done("Chưa sao chép được, bấm giữ vào chữ ở trên"))}
});
$("#xh-sp").addEventListener("change",rKw);
$("#xh-msg").value=D.msg;$("#xh-go").href="https://claude.ai/new?q="+encodeURIComponent(D.msg);
$("#xh-how").style.display="";
/* số liệu mới do Claude ghi vào xuhuong.json: chỉ nhận khi đủ và đúng dạng */
const good=b=>{const ok=(o,n)=>o&&names.every(k=>Array.isArray(o[k])&&o[k].length===n&&o[k].every(v=>typeof v==="number"&&isFinite(v)&&v>=0)&&o[k].some(v=>v>0));
  return b&&/^\d{4}-\d\d-\d\d$/.test(b.at)&&/^\d{4}-\d\d-\d\d$/.test(b.w0)&&/^\d{4}-\d\d$/.test(b.m0)&&ok(b.w,52)&&ok(b.m,60)};
function take(b){if(!good(b)||b.at<D.at)return;D.at=b.at;D.w0=b.w0;D.m0=b.m0;D.w=b.w;D.m=b.m;prep();render()}
/* số mới nằm ở xuhuong.json cạnh app; giữ bản đã tải để xem khi mất mạng */
try{const c=JSON.parse(get("sbh.xh")||"null");if(c)take(c)}catch(e){}
let last=0;
async function pull(){if(Date.now()-last<36e5)return;last=Date.now();
  try{const r=await fetch("xuhuong.json?t="+last,{cache:"no-store"});if(!r.ok)return;const b=await r.json();if(good(b)&&b.at>=D.at){put("sbh.xh",JSON.stringify(b));take(b)}}catch(e){last=0}}
pull();document.addEventListener("visibilitychange",()=>{if(!document.hidden)pull()});
let rz;window.addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(tab==="bieu-do"&&!$("#v-xu-huong").hidden)chart()},150)});
render();
})();
