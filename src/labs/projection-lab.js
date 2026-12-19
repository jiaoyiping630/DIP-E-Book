'use strict';
window.registerProjectionLab=function(A){
const {initializers,mount,select,plot,chart,g,value}=A,P=DFTProjection;
const f=(v,d=4)=>Math.abs(v)<.5*10**(-d)?'0':Number(v.toFixed(d)).toString();
const complex=(re,im)=>f(re)+(im<-.00005?' − ':' + ')+f(Math.abs(im))+'j';
function phasePretty(rad){
 if(rad===null)return '无定义（该频点幅值为 0）';
 const deg=Math.round(rad*180/Math.PI);
 const map={'60':'+π/3 rad (+60°)','-60':'−π/3 rad (−60°)','-90':'−π/2 rad (−90°)','90':'+π/2 rad (+90°)','0':'0 rad (0°)','180':'π rad (180°)'};
 return map[String(deg)]||(f(rad,3)+' rad ('+deg+'°)');
}
function drawDiscreteBars(canvas,values,min,max,posCol='#176d67',negCol='#d96b27'){
 const w=600,h=190,left=44,right=18,top=18,bottom=28,W=w-left-right,H=h-top-bottom;
 const Y=v=>top+H*(max-v)/(max-min),ctx=canvas.getContext('2d');
 canvas.width=w;canvas.height=h;
 ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#dce4dc';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(left,Y(0));ctx.lineTo(w-right,Y(0));ctx.stroke();
 const n=values.length,stepX=W/Math.max(1,n-1),bw=Math.max(6,Math.min(14,stepX*0.52));
 for(let i=0;i<n;i++){
  const x=left+stepX*i,v=values[i],y0=Y(0),yv=Y(v);
  ctx.fillStyle=v>=0?posCol+'b8':negCol+'b8';
  ctx.fillRect(x-bw/2,Math.min(y0,yv),bw,Math.max(1.2,Math.abs(yv-y0)));
  ctx.fillStyle=v>=0?posCol:negCol;
  ctx.beginPath();ctx.arc(x,yv,2.8,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle='#6c7c74';ctx.font='11px Segoe UI, sans-serif';ctx.textAlign='center';
 for(let i=0;i<n;i+=4)ctx.fillText(String(i),left+stepX*i,h-8);
 ctx.fillText(String(n-1),left+W,h-8);
}

initializers['projection-lab']=async section=>{
 const kOpts=Array.from({length:P.N},(_,k)=>{
  const tag=k===0?' · 直流项':k===2?' · 分量 1 (cos, 初相 π/3)':k===4?' · 分量 2 (2sin)':k===5?' · 分量 3 (0.5cos)':k===22?' · k=2 的共轭对称项':k===20?' · k=4 的共轭对称项':k===19?' · k=5 的共轭对称项':'';
  return [String(k),'k = '+k+tag];
 });
 const root=mount(section,
  `<div class="plots">${plot('proj-components','三个独立分量（N = 24，横轴 n = 0 ~ 23）')}${plot('proj-signal','混合后的 24 点信号 x[n]')}</div>`+
  `<div class="projection-shortcuts no-print" aria-label="常用探测频率" style="margin:12px 0 8px">快捷探测频率：`+
   `<button type="button" data-pk="2">k = 2（分量 1）</button>`+
   `<button type="button" data-pk="4">k = 4（分量 2）</button>`+
   `<button type="button" data-pk="5">k = 5（分量 3）</button>`+
   `<button type="button" data-pk="3">k = 3（无此分量）</button>`+
   `<button type="button" data-pk="22">k = 22（共轭对称）</button>`+
  `</div>`+
  `<div class="controls">`+
   `${select('proj-k','探测频率下标 k（24 点内震荡 k 周）',kOpts,'2')}`+
   `${select('proj-branch','当前观察的投影分支',[['cos','余弦基 cos(2πkn/24) → 实部 Re X[k]'],['sin','负正弦基 −sin(2πkn/24) → 虚部 Im X[k]']],'cos')}`+
  `</div>`+
  `<div class="plots">${plot('proj-basis','当前探测基函数（横轴 n = 0 ~ 23）')}${plot('proj-products','逐点乘积 x[n] × 基函数（正绿负橙，总和即投影值）')}</div>`+
  `<div id="proj-result" class="result-strip" aria-live="polite"></div>`+
  `<div class="plots">${plot('proj-real-spectrum','全频段余弦投影 Re X[k]（点击谱柱可切换 k）')}${plot('proj-imag-spectrum','全频段负正弦投影 Im X[k]（点击谱柱可切换 k）')}</div>`+
  `<details class="projection-ledger"><summary>展开查看当前频率 k 下全部 24 个采样点的逐点乘积明细</summary><div class="data-wrap projection-scroll"><table class="data-table"><thead><tr><th>n</th><th>x[n]</th><th id="proj-basis-head">基函数</th><th>逐点乘积</th><th>前 n+1 项累计和</th></tr></thead><tbody id="proj-rows"></tbody></table></div></details>`
 );

 let k=2,branch='cos';
 function choose(nextK){
  k=Math.max(0,Math.min(P.N-1,Number(nextK)));
  g(root,'proj-k').value=String(k);
  update();
 }
 function update(){
  const data=P.projection(k,branch),sp=P.spectrum[k];
  const basisName=branch==='cos'?'cos':'−sin',part=branch==='cos'?'实部 Re X['+k+']':'虚部 Im X['+k+']';
  chart(g(root,'proj-components'),P.components.map((c,i)=>({values:c,label:['分量1 (k=2)','分量2 (k=4)','分量3 (k=5)'][i]})),{min:-2.2,max:2.2});
  chart(g(root,'proj-signal'),[{values:P.signal,label:'混合信号 x[n]'}],{min:-3.5,max:3.5});
  chart(g(root,'proj-basis'),[{values:data.basis,label:basisName+'(2π·'+k+'n/24)'}],{min:-1.15,max:1.15});
  drawDiscreteBars(g(root,'proj-products'),data.products,-3.4,3.4);
  chart(g(root,'proj-real-spectrum'),[{values:P.spectrum.map(s=>s.re),label:'Re X[k]'}],{bars:true,selected:k,min:-26,max:26});
  chart(g(root,'proj-imag-spectrum'),[{values:P.spectrum.map(s=>s.im),label:'Im X[k]'}],{bars:true,selected:k,min:-26,max:26});

  const isEdge=k===0||k===P.N/2;
  const amp=(isEdge?1:2)*sp.mag/P.N;
  const conjNote=k>P.N/2?`（与正频率 k = ${P.N-k} 互为共轭对称伙伴 X[${k}] = X*[${P.N-k}]）`:'';
  g(root,'proj-result').textContent=
   `当前 k = ${k}：${part} = ${f(data.total)} ｜ 合成为复数 X[${k}] = ${complex(sp.re,sp.im)}${conjNote} ｜ `+
   `模长 |X[${k}]| = ${f(sp.mag)}（对应单边振幅 ${isEdge?'|X|/24':'|X|/12'} = ${f(amp)}），相角 φ = ${phasePretty(sp.phase)}。`;

  g(root,'proj-basis-head').textContent=`${basisName}(2π·${k}n/24)`;
  g(root,'proj-rows').innerHTML=Array.from({length:P.N},(_,i)=>
   `<tr><td>${i}</td><td>${f(P.signal[i])}</td><td>${f(data.basis[i])}</td><td>${f(data.products[i])}</td><td><strong>${f(data.prefix[i+1])}</strong></td></tr>`
  ).join('');

  root.querySelectorAll('[data-pk]').forEach(btn=>btn.classList.toggle('primary',Number(btn.dataset.pk)===k));
  root.dataset.ready='true';
  root.dataset.result=JSON.stringify({k,branch,total:data.total,re:sp.re,im:sp.im,mag:sp.mag});
 }

 g(root,'proj-k').onchange=()=>choose(value(root,'proj-k'));
 g(root,'proj-branch').onchange=()=>{branch=value(root,'proj-branch');update();};
 root.querySelectorAll('[data-pk]').forEach(el=>el.onclick=()=>choose(el.dataset.pk));
 for(const id of ['proj-real-spectrum','proj-imag-spectrum']){
  g(root,id).style.cursor='pointer';
  g(root,id).onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width;
   if(x>=44&&x<=582)choose(Math.round((x-44)*(P.N-1)/538));
  };
 }
 update();
};
};
