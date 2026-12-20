(() => {
'use strict';
const T=TransformCompressionCore,C=BookCore;

function drawMatrixGrid(values,cols,{precision=0,highlightZero=false,selected=-1}={}){
 return `<div class="matrix" style="grid-template-columns:repeat(${cols},1fr)">${Array.from(values,(v,i)=>{
  const z=Math.abs(v)<1e-9;
  const cls=`${i===selected?'sel ':''}${highlightZero&&!z?(v<0?'negative':'nonzero'):''}`;
  const txt=precision===0?String(Math.round(v)):Number(v).toFixed(precision).replace(/\.0+$/,'');
  return `<span class="${cls}" title="(${Math.floor(i/cols)}, ${i%cols}) = ${Number(v).toFixed(3)}" style="${highlightZero&&z?'opacity:.42':''}">${txt}</span>`;
 }).join('')}</div>`;
}

function paintBinaryLogo(canvas,bits32,tint=[23,109,103]){
 const S=160,scale=5;canvas.width=S;canvas.height=S;
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(S,S);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const on=bits32[y*32+x]>0;
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
   const p=((y*scale+dy)*S+(x*scale+dx))*4;
   im.data[p]=on?tint[0]:246;
   im.data[p+1]=on?tint[1]:248;
   im.data[p+2]=on?tint[2]:245;
   im.data[p+3]=255;
  }
 }
 ctx.putImageData(im,0,0);
}

window.registerTransformsCompressionLabs=function(A){
 const {initializers,imageData,paint,pixelClick,chart,select,range,figure,plot,mount,onControls,g,value,num,fmt,ranges}=A;

 // ==================== 7.1 四类 8×8 正交变换基图像图谱 ====================
 initializers['basis-images-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('bi-kind','正交变换基类型',[['standard','标准单位脉冲基（A = I，逐像素表示）'],['dct','余弦波正交基（7.2 节 DCT 预览）'],['wht','正负方波正交基（7.2 节 WHT 预览）'],['haar','多尺度局部阶跃基（7.3 节 Haar 预览）']],'dct')}</div><div class="image-pair">${figure('bi-atlas','全套 64 幅 8×8 基图像 S_{u,v}（点击任意子块）','行号 u 向下递增（0→7），列号 v 向右递增（0→7）；中灰表示 0，白正黑负。')}${figure('bi-zoom','选中基图像的外积分解 S_{u,v} = aᵤ · aᵥᵀ','上方为列方向基向量 aᵥᵀ，左侧为行方向基向量 aᵤ。')}</div><div class="result-strip" id="bi-info" aria-live="polite"></div>`);
  let selU=1,selV=2;
  const atlasCv=g(root,'bi-atlas'),zoomCv=g(root,'bi-zoom');
  atlasCv.classList.add('clickable');

  function update(){
   const kind=value(root,'bi-kind'),N=8,A8=T.basisMatrix(kind,N);
   // Paint 8x8 atlas: each tile 36x36 with 5px gap -> 8*36 + 9*5 = 333
   const cell=36,gap=5,S=N*cell+(N+1)*gap;
   atlasCv.width=S;atlasCv.height=S;
   const ctx=atlasCv.getContext('2d');
   ctx.fillStyle='#e6ece8';ctx.fillRect(0,0,S,S);
   let maxAbs=0;
   for(let i=0;i<N*N;i++)maxAbs=Math.max(maxAbs,Math.abs(A8[i]));
   const peak=kind==='standard'?1:maxAbs*maxAbs;
   for(let u=0;u<N;u++)for(let v=0;v<N;v++){
    const tile=T.basisImage(A8,N,u,v),ox=gap+v*(cell+gap),oy=gap+u*(cell+gap),sub=cell/N;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const val=tile[y*N+x];
     const lum=kind==='standard'?Math.round(val*255):Math.round(128+122*(val/(peak||1)));
     ctx.fillStyle=`rgb(${lum},${lum},${lum})`;
     ctx.fillRect(ox+x*sub,oy+y*sub,Math.ceil(sub),Math.ceil(sub));
    }
    ctx.strokeStyle=(u===selU&&v===selV)?'#bb653e':'#b8c5be';
    ctx.lineWidth=(u===selU&&v===selV)?2.6:1;
    ctx.strokeRect(ox-0.5,oy-0.5,cell+1,cell+1);
   }

   // Paint zoomed outer product view
   const ZW=333,ZH=333;zoomCv.width=ZW;zoomCv.height=ZH;
   const zc=zoomCv.getContext('2d');
   zc.fillStyle='#fbfcfa';zc.fillRect(0,0,ZW,ZH);
   const gx=82,gy=82,gs=224,step=gs/N;
   const au=A8.subarray(selU*N,(selU+1)*N),av=A8.subarray(selV*N,(selV+1)*N);
   const tile=T.basisImage(A8,N,selU,selV);
   // Top 1D bar for a_v^T
   zc.font='600 11px Segoe UI, sans-serif';zc.fillStyle='#176d67';
   zc.fillText(`列基向量 a_${selV}ᵀ（横向频率/尺度 ${selV}）`,gx,20);
   for(let x=0;x<N;x++){
    const v=av[x],bh=Math.round((v/(maxAbs||1))*20);
    zc.fillStyle='#edf2ee';zc.fillRect(gx+x*step+2,28,step-4,42);
    zc.lineWidth=1;zc.strokeStyle='#cbd6cf';zc.beginPath();zc.moveTo(gx+x*step+2,49);zc.lineTo(gx+(x+1)*step-2,49);zc.stroke();
    zc.fillStyle=v>=0?'#176d67':'#bb653e';
    zc.fillRect(gx+x*step+5,bh>=0?49-bh:49,step-10,Math.max(2,Math.abs(bh)));
   }
   // Left 1D bar for a_u
   zc.save();zc.translate(18,gy+gs/2);zc.rotate(-Math.PI/2);zc.textAlign='center';zc.fillStyle='#176d67';
   zc.fillText(`行基向量 a_${selU}（纵向 ${selU}）`,0,0);zc.restore();
   for(let y=0;y<N;y++){
    const v=au[y],bw=Math.round((v/(maxAbs||1))*20);
    zc.fillStyle='#edf2ee';zc.fillRect(28,gy+y*step+2,42,step-4);
    zc.strokeStyle='#cbd6cf';zc.beginPath();zc.moveTo(49,gy+y*step+2);zc.lineTo(49,gy+(y+1)*step-2);zc.stroke();
    zc.fillStyle=v>=0?'#176d67':'#bb653e';
    zc.fillRect(bw>=0?49:49+bw,gy+y*step+5,Math.max(2,Math.abs(bw)),step-10);
   }
   // Main 8x8 tile
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const val=tile[y*N+x];
    const lum=kind==='standard'?Math.round(val*255):Math.round(128+122*(val/(peak||1)));
    zc.fillStyle=`rgb(${lum},${lum},${lum})`;
    zc.fillRect(gx+x*step,gy+y*step,step,step);
    zc.strokeStyle='#d4ddd8';zc.lineWidth=1;zc.strokeRect(gx+x*step,gy+y*step,step,step);
   }
   zc.strokeStyle='#1c3039';zc.lineWidth=1.6;zc.strokeRect(gx,gy,gs,gs);

   let energy=0,sumVal=0;
   for(const v of tile){energy+=v*v;sumVal+=v;}
   g(root,'bi-info').textContent=`当前选中 S_{${selU},${selV}}｜64 个像素平方和（单位范数检验）∑S² = ${energy.toFixed(4)}；元素代数和 ∑S = ${kind==='standard'?'1.0000（仅单像素非零的标准脉冲基）':Math.abs(sumVal)<1e-10?'0（正负严格抵消，仅响应变化细节）':sumVal.toFixed(4)+'（全正直流均值基）'}。`;
   root.dataset.ready='true';
  }

  atlasCv.onclick=e=>{
   const r=atlasCv.getBoundingClientRect(),sx=atlasCv.width/r.width,sy=atlasCv.height/r.height;
   const px=(e.clientX-r.left)*sx,py=(e.clientY-r.top)*sy,cell=36,gap=5;
   const v=C.clamp(Math.floor((px-gap)/(cell+gap)),0,7),u=C.clamp(Math.floor((py-gap)/(cell+gap)),0,7);
   selU=u;selV=v;update();
  };
  onControls(root,update);update();
 };

 // ==================== 7.1 真实照片 8×8 局部取块与“基图像瓷砖”逐步拼图实验 ====================
 initializers['patch-tile-puzzle-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('ptp-img','真实照片（点击画面任选 8×8 局部）',[['C10-2-064-00','摄影师与三脚架'],['C10-1-046-00','屋顶与砖墙建筑'],['building','古典穹顶与廊柱']],'C10-2-064-00')}${select('ptp-kind','选用的 64 块标准瓷砖（正交基）',[['dct','DCT 平滑余弦瓷砖'],['wht','WHT 正负方波瓷砖'],['haar','Haar 多尺度局部阶跃瓷砖'],['standard','逐像素单点脉冲（A = I）']],'dct')}${range('ptp-k','只拿权重最大的前 K 块瓷砖拼图',1,64,1,6)}</div><div class="image-pair">${figure('ptp-photo','点击照片任意边缘或纹理处抓取 8×8 小块','橙色方框标出当前抓取的 8×8 像素区域。')}${figure('ptp-detail','原始 8×8 像素块 vs. 前 K 块瓷砖拼合结果','下方列出权重最大的前 6 块基图像瓷砖及其系数。')}</div><div class="result-strip" id="ptp-info" aria-live="polite"></div>`);
  let bx=13,by=8,curSrc='',im=null,serial=0;
  const photoCv=g(root,'ptp-photo'),detailCv=g(root,'ptp-detail');
  photoCv.classList.add('clickable');

  async function update(){
   const id=++serial,src=value(root,'ptp-img'),kind=value(root,'ptp-kind'),K=num(root,'ptp-k');
   if(curSrc!==src||!im){
    const loaded=await imageData(src,256);if(id!==serial)return;
    curSrc=src;im=loaded;
    bx=src==='C10-2-064-00'?13:Math.floor(im.w/16);
    by=src==='C10-2-064-00'?8:Math.floor(im.h/16);
   }
   const ox=C.clamp(bx*8,0,Math.max(0,im.w-8)),oy=C.clamp(by*8,0,Math.max(0,im.h-8));
   paint(photoCv,im.gray,im.w,im.h);
   const pctx=photoCv.getContext('2d');
   pctx.strokeStyle='#bb653e';pctx.lineWidth=2.2;
   pctx.strokeRect(ox-0.5,oy-0.5,9,9);
   pctx.strokeStyle='rgba(255,255,255,0.85)';pctx.lineWidth=1;
   pctx.strokeRect(ox-2,oy-2,12,12);

   const N=8,A8=T.basisMatrix(kind,N),patch=new Float64Array(64);
   for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch[y*8+x]=im.gray[(oy+y)*im.w+ox+x];
   // Compute T = A * F * A^T via inner products with outer-product tiles
   const items=[];
   let totalE=0;
   for(let u=0;u<N;u++)for(let v=0;v<N;v++){
    const tile=T.basisImage(A8,N,u,v);
    let coef=0;for(let i=0;i<64;i++)coef+=patch[i]*tile[i];
    totalE+=coef*coef;
    items.push({u,v,coef,e:coef*coef,tile});
   }
   items.sort((a,b)=>b.e-a.e);
   const rec=new Float64Array(64);
   let keptE=0;
   for(let i=0;i<K;i++){
    keptE+=items[i].e;
    const c=items[i].coef,tl=items[i].tile;
    for(let p=0;p<64;p++)rec[p]+=c*tl[p];
   }
   let mse=0;for(let p=0;p<64;p++){const d=patch[p]-rec[p];mse+=d*d;}
   mse/=64;

   const W=340,H=300;detailCv.width=W;detailCv.height=H;
   const dc=detailCv.getContext('2d');
   dc.fillStyle='#fbfcfa';dc.fillRect(0,0,W,H);
   const drawPatch=(vals,px,py,cell,title)=>{
    dc.font='600 11px Segoe UI, sans-serif';dc.fillStyle='#1c3039';dc.textAlign='center';
    dc.fillText(title,px+cell*4,py-7);
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
     const lum=C.clamp(Math.round(vals[y*8+x]),0,255);
     dc.fillStyle=`rgb(${lum},${lum},${lum})`;
     dc.fillRect(px+x*cell,py+y*cell,cell,cell);
     dc.strokeStyle='rgba(180,192,186,0.35)';dc.lineWidth=0.6;
     dc.strokeRect(px+x*cell,py+y*cell,cell,cell);
    }
    dc.strokeStyle='#1c3039';dc.lineWidth=1.4;dc.strokeRect(px,py,cell*8,cell*8);
   };
   drawPatch(patch,20,24,16,'真实 8×8 原块');
   drawPatch(rec,192,24,16,`前 ${K} 块瓷砖拼合`);
   dc.fillStyle='#176d67';dc.font='700 14px Segoe UI, sans-serif';
   dc.fillText('≈',170,92);

   // Bottom strip: top 6 basis tiles sorted by |T(u,v)|
   dc.font='600 10.5px Segoe UI, sans-serif';dc.fillStyle='#4e625b';dc.textAlign='left';
   dc.fillText('贡献最大的前 6 块瓷砖（绿框表示已纳入当前前 K 块）：',14,176);
   for(let i=0;i<6;i++){
    const it=items[i],tx=14+i*53,ty=188,cs=5.5;
    let pk=1e-6;for(const v of it.tile)pk=Math.max(pk,Math.abs(v));
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
     const val=it.tile[y*8+x];
     const lum=kind==='standard'?Math.round(val*255):Math.round(128+120*(val/pk));
     dc.fillStyle=`rgb(${lum},${lum},${lum})`;
     dc.fillRect(tx+x*cs,ty+y*cs,Math.ceil(cs),Math.ceil(cs));
    }
    dc.strokeStyle=i<K?'#176d67':'#cbd5cf';
    dc.lineWidth=i<K?2:1;
    dc.strokeRect(tx-0.5,ty-0.5,8*cs+1,8*cs+1);
    dc.font='10px Consolas, monospace';dc.fillStyle=i<K?'#176d67':'#7b8b84';dc.textAlign='center';
    dc.fillText(`(${it.u},${it.v})`,tx+4*cs,ty+8*cs+13);
    dc.fillText(`${it.coef>=0?'+':''}${Math.round(it.coef)}`,tx+4*cs,ty+8*cs+25);
   }
   dc.textAlign='start';
   const pctE=(100*keptE/(totalE||1)).toFixed(2);
   g(root,'ptp-info').textContent=`已抓块左上坐标 (${ox}, ${oy})｜仅用前 ${K}/64 块瓷砖就收拢了该块 ${pctE}% 的总平方能量，拼图均方误差 MSE = ${mse.toFixed(1)}（均方根误差 ${Math.sqrt(mse).toFixed(1)} 灰阶）。`;
   root.dataset.ready='true';
  }
  photoCv.onclick=e=>{
   if(!im)return;
   const r=photoCv.getBoundingClientRect();
   const px=(e.clientX-r.left)/r.width*im.w,py=(e.clientY-r.top)/r.height*im.h;
   bx=Math.floor(px/8);by=Math.floor(py/8);update();
  };
  onControls(root,update);await update();
 };

 // ==================== 7.2 DFT / WHT / DCT 能量紧致化对比 ====================
 initializers['transform-compaction-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('tc-img','测试图像',[['building','现代建筑立面'],['moon','月球北极环形山'],['dance','低对比度舞者'],['spine','脊柱 MRI 影像']],'building')}${range('tc-keep','每块保留最大系数比例 (%)',3,50,1,10)}</div><div class="image-triple">${figure('tc-dft','8×8 分块 DFT 截断重建')}${figure('tc-wht','8×8 分块 WHT 截断重建')}${figure('tc-dct','8×8 分块 DCT 截断重建')}</div><div class="result-strip" id="tc-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'tc-img'),320);if(id!==serial)return;
   const pct=num(root,'tc-keep'),ratio=pct/100;
   const rDft=T.transformCompaction(im.gray,im.w,im.h,'dft',ratio,8);
   const rWht=T.transformCompaction(im.gray,im.w,im.h,'wht',ratio,8);
   const rDct=T.transformCompaction(im.gray,im.w,im.h,'dct',ratio,8);
   paint(g(root,'tc-dft'),rDft.values,im.w,im.h);
   paint(g(root,'tc-wht'),rWht.values,im.w,im.h);
   paint(g(root,'tc-dct'),rDct.values,im.w,im.h);
   g(root,'tc-info').textContent=`每个 8×8 子块（64 系数）仅保留幅值最大的 ${rDct.keepK} 项（约 ${pct}%）｜均方误差 MSE 对比：DFT = ${rDft.mse.toFixed(1)}（PSNR ${rDft.psnr.toFixed(1)} dB），WHT = ${rWht.mse.toFixed(1)}（${rWht.psnr.toFixed(1)} dB），DCT = ${rDct.mse.toFixed(1)}（${rDct.psnr.toFixed(1)} dB，失真最低、块接缝最轻）。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 7.3 一维 8 点序列 Haar 三级分解与重构 ====================
 const haarPresets={
  spike:[10,10,10,10,30,30,70,30],
  ex720:[1,4,-3,0,2,2,6,2],
  ramp:[10,20,30,40,50,60,70,80]
 };
 initializers['haar-1d-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('h1-preset','典型 8 点序列',[['spike','平坦台阶 + 单点尖峰：[10,10,10,10, 30,30,70,30]'],['ex720','冈萨雷斯扩展双跳变：[1, 4, −3, 0, 2, 2, 6, 2]'],['ramp','均匀递增斜坡：[10, 20, 30, 40, 50, 60, 70, 80]']],'spike')}<div class="control" style="flex:1.8"><label for="h1-input">自定义 8 个实数（修改后实时重算）</label><input id="h1-input" type="text" value="${haarPresets.spike.join(', ')}" style="min-height:35px;border:1px solid #d4ddd8;border-radius:4px;padding:5px 9px;font-size:12px"></div></div><div class="status-error" id="h1-err" role="alert"></div><div class="data-wrap"><table class="data-table" id="h1-table"></table></div><canvas class="plot" id="h1-canvas" role="img" aria-label="8点序列三级Haar分解塔式系数图"></canvas><div class="result-strip" id="h1-info" aria-live="polite"></div>`);
  let seq=haarPresets.spike.slice();

  function render(){
   const dec=T.fwt1d(seq,'haar',3),rec=T.ifwt1d(dec);
   const c1=dec.approxs[1],d1=dec.details[0],c2=dec.approxs[2],d2=dec.details[1],c3=dec.approxs[3],d3=dec.details[2];
   const f=v=>Math.abs(v)<1e-9?'0':fmt(v,3);
   g(root,'h1-table').innerHTML=`<thead><tr><th>分解层级</th><th>近似均值序列 cⱼ（低频概貌）</th><th>局部差值序列 dⱼ（高频细节，0 代表局部平坦）</th><th>该层平方能量和</th></tr></thead><tbody>
    <tr><td>原始序列 f (8 点)</td><td colspan="2">[ ${seq.map(f).join(',  ')} ]</td><td>${fmt(seq.reduce((s,x)=>s+x*x,0),3)}</td></tr>
    <tr><td>第 1 级 (细尺度，4+4)</td><td>c₁ = [ ${Array.from(c1,f).join(',  ')} ]</td><td class="current">d₁ = [ ${Array.from(d1,f).join(',  ')} ]</td><td>${fmt([...c1,...d1].reduce((s,x)=>s+x*x,0),3)}</td></tr>
    <tr><td>第 2 级 (中尺度，2+2)</td><td>c₂ = [ ${Array.from(c2,f).join(',  ')} ]</td><td class="current">d₂ = [ ${Array.from(d2,f).join(',  ')} ]</td><td>${fmt([...c2,...d2,...d1].reduce((s,x)=>s+x*x,0),3)}</td></tr>
    <tr><td>第 3 级最终小波表示</td><td><strong>c₃ = [ ${f(c3[0])} ]</strong>（全段总概貌）</td><td class="current"><strong>d₃ = [ ${f(d3[0])} ]</strong>，连同 d₂, d₁ 共 8 个系数</td><td>${fmt([c3[0],d3[0],...d2,...d1].reduce((s,x)=>s+x*x,0),3)}</td></tr>
   </tbody>`;

   const full=[c3[0],d3[0],...d2,...d1];
   const cv=g(root,'h1-canvas');cv.width=680;cv.height=165;
   const ctx=cv.getContext('2d');ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,680,165);
   const labels=['c₃[0]','d₃[0]','d₂[0]','d₂[1]','d₁[0]','d₁[1]','d₁[2]','d₁[3]'];
   const colors=['#176d67','#8c734b','#2d867e','#2d867e','#bb653e','#bb653e','#bb653e','#bb653e'];
   const maxA=Math.max(1,...full.map(Math.abs)),zeroY=92,W=600,ox=52,bw=W/8;
   ctx.strokeStyle='#cfd9d3';ctx.beginPath();ctx.moveTo(ox,zeroY);ctx.lineTo(ox+W,zeroY);ctx.stroke();
   // Group dividers
   for(const split of [1,2,4]){
    ctx.strokeStyle='#dce3dd';ctx.setLineDash([3,3]);
    ctx.beginPath();ctx.moveTo(ox+split*bw,18);ctx.lineTo(ox+split*bw,145);ctx.stroke();ctx.setLineDash([]);
   }
   ctx.font='11px Segoe UI, sans-serif';
   full.forEach((v,i)=>{
    const h=Math.round((v/maxA)*58),x=ox+i*bw+14;
    ctx.fillStyle=Math.abs(v)<1e-9?'#cbd5cf':colors[i];
    ctx.fillRect(x,h>=0?zeroY-h:zeroY,bw-28,Math.max(2,Math.abs(h)));
    ctx.fillStyle='#3d514b';ctx.textAlign='center';
    ctx.fillText(f(v),ox+i*bw+bw/2,h>=0?zeroY-h-6:zeroY-h+13);
    ctx.fillStyle='#6c777b';ctx.fillText(labels[i],ox+i*bw+bw/2,155);
   });
   const maxErr=Math.max(...seq.map((v,i)=>Math.abs(v-rec[i])));
   const zeroDetails=[d3[0],...d2,...d1].filter(v=>Math.abs(v)<1e-9).length;
   g(root,'h1-info').textContent=`最终 8 元 Haar 小波系数中共有 ${zeroDetails} 个细节系数严格为 0；逆变换重构最大误差 max|f − f_rec| = ${maxErr.toExponential(1)}（精确无损还原，且总平方能量恒定不变）。`;
   root.dataset.ready='true';
  }

  g(root,'h1-preset').onchange=()=>{
   seq=haarPresets[value(root,'h1-preset')].slice();
   g(root,'h1-input').value=seq.join(', ');g(root,'h1-err').textContent='';render();
  };
  g(root,'h1-input').oninput=()=>{
   const parts=g(root,'h1-input').value.trim().split(/[\s,，;；]+/).filter(Boolean).map(Number);
   if(parts.length!==8||parts.some(x=>!Number.isFinite(x)||Math.abs(x)>1e5)){
    g(root,'h1-err').textContent='请输入恰好 8 个有限实数（以逗号或空格分隔）。';return;
   }
   g(root,'h1-err').textContent='';seq=parts;render();
  };
  render();
 };

 // ==================== 7.4 嵌入式动图：小波探针沿复合信号平移伸缩扫描 ====================
 let waveletRaf=0;
 function mountWaveletSweepFigure(){
  if(waveletRaf){cancelAnimationFrame(waveletRaf);waveletRaf=0;}
  const cv=document.getElementById('wavelet-sweep-canvas');
  if(!cv)return;
  const W=680,H=230,N=240;
  // Synthesize composite 1D signal: smooth ramp/wave + step at 105 + narrow spike at 178
  const sig=new Float64Array(N),resp=new Float64Array(N);
  for(let i=0;i<N;i++){
   let v=0.22*Math.sin(i*0.045)+(i>=105?0.62:-0.25);
   if(Math.abs(i-178)<=3)v+=0.85*Math.exp(-((i-178)**2)/2.2);
   sig[i]=v;
  }
  // Mexican-hat / db-like localized zero-mean wavelet probe of half-width 10
  const probeFn=u=>Math.exp(-u*u/18)*(1-u*u/9)*Math.sin(u*0.85+0.4);
  for(let c=0;c<N;c++){
   let s=0;for(let k=-14;k<=14;k++){const idx=C.clamp(c+k,0,N-1);s+=sig[idx]*probeFn(k);}
   resp[c]=s;
  }
  let rMax=1e-6;for(const v of resp)rMax=Math.max(rMax,Math.abs(v));
  const t0=performance.now();

  function tick(now){
   if(!cv.isConnected){waveletRaf=0;return;}
   const prog=((now-t0)%6200)/6200; // smooth loop
   const center=16+prog*(N-32),ci=Math.round(center);
   const ctx=cv.getContext('2d');
   ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
   const ox=52,pw=W-72,X=i=>ox+i/(N-1)*pw;

   // Top track: Signal + sliding localized wavelet probe
   const yTop=66;
   ctx.font='600 11px Segoe UI, sans-serif';ctx.fillStyle='#1c3039';
   ctx.fillText('复合一维信号 f(x)（平滑缓变段 + 阶跃跳变 + 窄脉冲）与局部滑动小波探针 ψ_{j,k}',ox,19);
   ctx.strokeStyle='#dfe6e1';ctx.beginPath();ctx.moveTo(ox,yTop+12);ctx.lineTo(ox+pw,yTop+12);ctx.stroke();
   // Highlight active probe window
   const wx0=X(Math.max(0,center-14)),wx1=X(Math.min(N-1,center+14));
   ctx.fillStyle='rgba(187,101,62,0.11)';ctx.fillRect(wx0,26,wx1-wx0,82);
   // Signal curve
   ctx.strokeStyle='#176d67';ctx.lineWidth=2.3;ctx.beginPath();
   for(let i=0;i<N;i++){const x=X(i),y=yTop-sig[i]*32;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.stroke();
   // Wavelet probe curve at current position
   ctx.strokeStyle='#bb653e';ctx.lineWidth=2;ctx.beginPath();
   for(let s=-14;s<=14;s+=0.5){
    const idx=center+s;if(idx<0||idx>N-1)continue;
    const x=X(idx),y=yTop+12-probeFn(s)*26;
    s===-14?ctx.moveTo(x,y):ctx.lineTo(x,y);
   }
   ctx.stroke();

   // Bottom track: Inner product detail response d_j[k] = <f, psi_{j,k}>
   const yBot=176;
   ctx.fillStyle='#5e7069';ctx.fillText('实时局部内积响应 d_j[k] = ⟨f, ψ_{j,k}⟩（平坦缓变区自动抵消归零，准确定位突变位置）',ox,132);
   ctx.strokeStyle='#cfd9d3';ctx.beginPath();ctx.moveTo(ox,yBot);ctx.lineTo(ox+pw,yBot);ctx.stroke();
   // Ghost full response
   ctx.strokeStyle='rgba(23,109,103,0.22)';ctx.lineWidth=1.5;ctx.beginPath();
   for(let i=0;i<N;i++){const x=X(i),y=yBot-(resp[i]/rMax)*36;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.stroke();
   // Swept response up to ci
   ctx.strokeStyle='#bb653e';ctx.lineWidth=2.4;ctx.beginPath();
   for(let i=0;i<=ci;i++){const x=X(i),y=yBot-(resp[i]/rMax)*36;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.stroke();
   const curX=X(ci),curY=yBot-(resp[ci]/rMax)*36;
   ctx.strokeStyle='rgba(187,101,62,0.45)';ctx.setLineDash([3,3]);
   ctx.beginPath();ctx.moveTo(curX,30);ctx.lineTo(curX,yBot);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#bb653e';ctx.beginPath();ctx.arc(curX,curY,4.5,0,Math.PI*2);ctx.fill();

   waveletRaf=requestAnimationFrame(tick);
  }
  waveletRaf=requestAnimationFrame(tick);
 }
 window.addEventListener('book:rendered',mountWaveletSweepFigure);
 setTimeout(mountWaveletSweepFigure,0);

 // ==================== 7.4 真实照片扫描行与合成信号在 Haar / db2 / db4 下的多级快速小波分解 ====================
 initializers['fwt-1d-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('fw1-src','一维信号来源',[['C10-2-064-00','真实照片扫描行：摄影师与三脚架（点击左图任选一行）'],['C10-1-046-00','真实照片扫描行：屋顶与砖墙建筑（点击左图任选一行）'],['synth','理想合成测试波（线性斜坡 + 台阶 + 单点尖峰，检验消失矩）']],'C10-2-064-00')}${select('fw1-wave','小波滤波器组',[['haar','Haar（2 抽头方波，平缓斜坡仍有残差）'],['db2','Daubechies db2（4 抽头平滑，线性斜坡归零）'],['db4','Daubechies db4（8 抽头更光滑）']],'db2')}${range('fw1-lvl','分解层数 J',1,3,1,3)}</div><div id="fw1-photo-wrap" style="display:grid;grid-template-columns:minmax(180px,224px) 1fr;gap:14px;align-items:start">${figure('fw1-photo','点击照片上下移动橙色扫描线','扫描线穿过天空、大衣与三脚架边缘时的亮度起伏即为右侧输入信号 f[n]。')}<div><canvas class="plot" id="fw1-canvas" role="img" aria-label="一维多级快速小波分解子带波形"></canvas></div></div><div class="result-strip" id="fw1-info" aria-live="polite"></div>`);
  const N=128,synthSig=new Float64Array(N);
  for(let n=0;n<N;n++){
   if(n<48)synthSig[n]=20+2.5*n;
   else if(n<88)synthSig[n]=45;
   else synthSig[n]=75+30*Math.cos((n-88)*0.16);
   if(n===106)synthSig[n]+=95;
  }
  let scanRow=56,curSrc='',im=null,serial=0;
  const photoCv=g(root,'fw1-photo'),photoFig=photoCv.closest('figure'),wrap=g(root,'fw1-photo-wrap');
  photoCv.classList.add('clickable');

  async function update(){
   const id=++serial,src=value(root,'fw1-src'),wave=value(root,'fw1-wave'),J=num(root,'fw1-lvl');
   let sig=synthSig,sigTitle='合成信号 f[n]（0–47 线性斜坡｜48 阶跃｜106 尖峰）';
   if(src==='synth'){
    photoFig.hidden=true;
    wrap.style.gridTemplateColumns='1fr';
   }else{
    photoFig.hidden=false;
    wrap.style.gridTemplateColumns='minmax(175px,220px) 1fr';
    if(curSrc!==src||!im){
     const loaded=await imageData(src,N);if(id!==serial)return;
     curSrc=src;im=loaded;scanRow=Math.floor(im.h*0.44);
    }
    const y=C.clamp(scanRow,0,im.h-1);
    sig=new Float64Array(N);
    for(let x=0;x<N;x++){
     const sx=C.clamp(Math.round(x*(im.w-1)/(N-1)),0,im.w-1);
     sig[x]=im.gray[y*im.w+sx];
    }
    paint(photoCv,im.gray,im.w,im.h);
    const pctx=photoCv.getContext('2d');
    pctx.strokeStyle='#bb653e';pctx.lineWidth=2.2;
    pctx.beginPath();pctx.moveTo(0,y+0.5);pctx.lineTo(im.w,y+0.5);pctx.stroke();
    sigTitle=`照片第 y = ${y} 行真实灰度曲线 f[n]（共 ${N} 点，与左图橙线逐列对应）`;
   }

   const dec=T.fwt1d(sig,wave,J),rec=T.ifwt1d(dec);
   const tracks=[
    {title:sigTitle,vals:sig,color:'#1c3039',zeroCenter:false},
    {title:`第 ${J} 级粗略轮廓 cA_${J}（浓缩为 ${dec.approx.length} 个点，留住背景明暗大走势）`,vals:dec.approx,color:'#176d67',zeroCenter:false}
   ];
   for(let j=1;j<=J;j++){
    const d=dec.details[j-1];
    tracks.push({title:`第 ${j} 级边缘细节 cD_${j}（${d.length} 点：平坦区归零，仅在物体边界立起尖峰）`,vals:d,color:'#bb653e',zeroCenter:true});
   }
   const rowH=64,H=tracks.length*rowH+14,W=560,ox=40,pw=W-56;
   const cv=g(root,'fw1-canvas');cv.width=W;cv.height=H;
   const ctx=cv.getContext('2d');ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
   tracks.forEach((tr,idx)=>{
    const top=idx*rowH+8,h=rowH-20,vals=tr.vals,M=vals.length;
    ctx.font='600 10.5px Segoe UI, sans-serif';ctx.fillStyle='#4e625b';
    ctx.fillText(tr.title,ox,top+11);
    const plotTop=top+16,plotH=h-11;
    ctx.fillStyle='#f4f7f4';ctx.fillRect(ox,plotTop,pw,plotH);
    let lo=Infinity,hi=-Infinity;for(const v of vals){lo=Math.min(lo,v);hi=Math.max(hi,v);}
    if(tr.zeroCenter){const m=Math.max(1,Math.abs(lo),Math.abs(hi));lo=-m;hi=m;}
    else if(hi===lo)hi=lo+1;
    const Y=v=>plotTop+plotH*(hi-v)/(hi-lo);
    if(tr.zeroCenter){
     ctx.strokeStyle='#cbd6cf';ctx.beginPath();ctx.moveTo(ox,Y(0));ctx.lineTo(ox+pw,Y(0));ctx.stroke();
     const bw=pw/M;ctx.fillStyle=tr.color;
     for(let i=0;i<M;i++){
      const x=ox+(i+0.5)*bw,y=Y(vals[i]),y0=Y(0);
      ctx.fillRect(x-Math.max(1,bw*0.28),Math.min(y,y0),Math.max(2,bw*0.56),Math.max(1.2,Math.abs(y-y0)));
     }
    }else{
     ctx.strokeStyle=tr.color;ctx.lineWidth=1.9;ctx.beginPath();
     for(let i=0;i<M;i++){const x=ox+(M===1?pw/2:i/(M-1)*pw),y=Y(vals[i]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
     ctx.stroke();
    }
   });
   const allD=[];for(const d of dec.details)for(const v of d)allD.push(Math.abs(v));
   const nearZero=allD.filter(v=>v<3.0).length;
   const maxRecErr=Math.max(...sig.map((v,i)=>Math.abs(v-rec[i])));
   if(src==='synth'){
    let rampAbs=0;for(let k=4;k<=18;k++)rampAbs+=Math.abs(dec.details[0][k]);
    g(root,'fw1-info').textContent=`${g(root,'fw1-wave').selectedOptions[0].textContent} · ${J} 级分解｜斜坡段内部（cD₁ 第 4–18 项）平均残差 = ${(rampAbs/15).toFixed(4)}${wave==='haar'?'（方波 Haar 在斜坡上仍有台阶差）':'（平滑小波让线性斜坡细节直接归零！）'}；逆变换还原误差 ${maxRecErr.toExponential(1)}。`;
   }else{
    g(root,'fw1-info').textContent=`当前扫描照片第 y = ${C.clamp(scanRow,0,im.h-1)} 行 · ${J} 级 ${wave} 分解｜全部 ${allD.length} 个高频细节系数中有 ${nearZero} 个幅值不足 3（占比 ${(100*nearZero/allD.length).toFixed(1)}%，对应平缓天空与衣物内部），逆变换还原误差 ${maxRecErr.toExponential(1)}。`;
   }
   root.dataset.ready='true';
  }
  photoCv.onclick=e=>{
   if(!im)return;
   const r=photoCv.getBoundingClientRect();
   scanRow=Math.round((e.clientY-r.top)/r.height*(im.h-1));
   update();
  };
  onControls(root,update);await update();
 };

 // ==================== 7.5 二维多级小波塔式分解与方向子带重构 ====================
 initializers['dwt2-subband-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('dw2-img','测试图像',[['building','现代建筑立面（丰富横竖边缘）'],['moon','月球北极环形山'],['test','综合分辨率测试图'],['dance','舞者图像']],'building')}${select('dw2-wave','小波基',[['haar','Haar'],['db2','Daubechies db2'],['db4','Daubechies db4']],'haar')}${range('dw2-lvl','分解层数',1,3,1,2)}${select('dw2-mode','子带重构方式',[['all','完整无损重构（保留全部子带）'],['noLL','屏蔽低频近似 LL（提取多尺度边缘）'],['onlyLH','仅保留水平细节 LH（凸显横边）'],['onlyHL','仅保留垂直细节 HL（凸显竖边）']],'all')}</div><div class="image-pair">${figure('dw2-pyr','多级二维小波塔式图谱','左上为低频缩略图 LL，其余细节子带以中灰 128 代表 0。')}${figure('dw2-rec','逆小波重构输出','屏蔽 LL 时对负值响应采用零中心绝对值对比增强以便观察边缘。')}</div><div class="result-strip" id="dw2-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'dw2-img'),320);if(id!==serial)return;
   const wave=value(root,'dw2-wave'),lvl=num(root,'dw2-lvl'),mode=value(root,'dw2-mode');
   const dec=T.dwt2(im.gray,im.w,im.h,wave,lvl);
   const pyrVis=T.renderDwtPyramid(dec,3.0);
   const pyrCv=g(root,'dw2-pyr');
   paint(pyrCv,pyrVis,dec.W,dec.H);
   // Overlay crisp subband borders & labels on pyramid canvas
   const ctx=pyrCv.getContext('2d');
   ctx.strokeStyle='#176d67';ctx.lineWidth=1.4;
   for(let l=0;l<lvl;l++){
    const sb=dec.subbands[l],w2=sb.w*2,h2=sb.h*2;
    ctx.strokeRect(0.5,0.5,w2-1,h2-1);
    ctx.beginPath();ctx.moveTo(sb.w+0.5,0);ctx.lineTo(sb.w+0.5,h2);ctx.moveTo(0,sb.h+0.5);ctx.lineTo(w2,sb.h+0.5);ctx.stroke();
   }
   ctx.font='600 11px Segoe UI, sans-serif';
   const drawTag=(txt,x,y)=>{ctx.fillStyle='rgba(28,48,57,0.72)';ctx.fillRect(x,y,txt.length*7+10,17);ctx.fillStyle='#fff';ctx.fillText(txt,x+5,y+12.5);};
   drawTag(`LL${lvl}`,4,4);
   const sb0=dec.subbands[0];
   drawTag('LH1(横)',sb0.w+5,4);drawTag('HL1(竖)',4,sb0.h+5);drawTag('HH1(斜)',sb0.w+5,sb0.h+5);

   const mod=T.cloneDwt2(dec);
   if(mode!=='all')mod.LL.fill(0);
   if(mode==='onlyLH')for(const sb of mod.subbands){sb.HL.fill(0);sb.HH.fill(0);}
   if(mode==='onlyHL')for(const sb of mod.subbands){sb.LH.fill(0);sb.HH.fill(0);}
   const rawRec=T.idwt2(mod);
   let recVis=rawRec;
   if(mode!=='all'){
    let peak=1;for(const v of rawRec)peak=Math.max(peak,Math.abs(v));
    recVis=Float64Array.from(rawRec,v=>Math.min(255,Math.abs(v)/peak*255*2.2));
   }
   paint(g(root,'dw2-rec'),recVis,im.w,im.h);
   let eLL=0,eAll=0;
   for(const v of dec.LL)eLL+=v*v;
   eAll=eLL;for(const sb of dec.subbands)for(const k of ['LH','HL','HH'])for(const v of sb[k])eAll+=v*v;
   const err=mode==='all'?T.msePsnr(im.gray,rawRec).rmse:0;
   g(root,'dw2-info').textContent=`${lvl} 级 ${wave} 二维小波分解｜顶层 LL${lvl} 像素仅占全图的 ${(100/Math.pow(4,lvl)).toFixed(2)}%，却汇聚了 ${(100*eLL/(eAll||1)).toFixed(2)}% 的总平方能量！${mode==='all'?`完整逆变换 RMSE = ${err.toExponential(2)}（精确无损）。`:`当前已置零低频概貌 LL（${g(root,'dw2-mode').selectedOptions[0].textContent}），右侧以幅度高亮显示提取出的边缘结构。`}`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 7.5 小波软/硬阈值去噪实验 ====================
 initializers['wavelet-denoise-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('wd-img','测试图像',[['moon','月球北极环形山'],['spine','脊柱 MRI 影像'],['building','现代建筑立面']],'moon')}${select('wd-mode','阈值收缩规则',[['soft','软阈值收缩（连续平滑）'],['hard','硬阈值截断（一刀切）']],'soft')}${range('wd-sigma','高斯白噪声标准差 σ',5,40,5,20)}${range('wd-tau','细节子带门限 τ',0,90,2,34)}</div><div class="image-pair">${figure('wd-noisy','含噪观测图像')}${figure('wd-clean','3 级 db2 小波阈值去噪结果')}</div><div class="result-strip" id="wd-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'wd-img'),320);if(id!==serial)return;
   const sigma=num(root,'wd-sigma'),tau=num(root,'wd-tau'),mode=value(root,'wd-mode');
   const noisyRaw=CourseCore.noise(im.gray,'gaussian',sigma/255,42);
   const noisy=Float64Array.from(noisyRaw,v=>C.clamp(v,0,255));
   const dec=T.dwt2(noisy,im.w,im.h,'db2',3);
   const res=T.thresholdDwt2(dec,tau,mode);
   const clean=Float64Array.from(res.values,v=>C.clamp(v,0,255));
   paint(g(root,'wd-noisy'),noisy,im.w,im.h);
   paint(g(root,'wd-clean'),clean,im.w,im.h);
   const mNoisy=T.msePsnr(im.gray,noisy),mClean=T.msePsnr(im.gray,clean);
   const zeroedPct=100*(1-res.keptDetail/Math.max(1,res.totalDetail));
   const gain=mClean.psnr-mNoisy.psnr;
   g(root,'wd-info').textContent=`噪声 σ = ${sigma}，门限 τ = ${tau}（${mode==='soft'?'软阈值':'硬阈值'}）｜已将 ${zeroedPct.toFixed(1)}% 的微弱高频细节系数清零；PSNR 从含噪图的 ${mNoisy.psnr.toFixed(2)} dB 变为 ${mClean.psnr.toFixed(2)} dB（${gain>=0?'+'+gain.toFixed(2):gain.toFixed(2)} dB）。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 8.1 四级灰度编码冗余手算与真实图像熵对比 ====================
 const redTables={
  book4:{probs:[0.25,0.47,0.25,0.03],vlc:['10','0','110','111']},
  skew4:{probs:[0.85,0.08,0.05,0.02],vlc:['0','10','110','111']},
  flat4:{probs:[0.25,0.25,0.25,0.25],vlc:['00','01','10','11']}
 };
 initializers['redundancy-entropy-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('re-case','四灰度编码算例',[['book4','冈萨雷斯表 8.1 经典分布：p = [0.25, 0.47, 0.25, 0.03]'],['skew4','高偏斜扫描文档分布：p = [0.85, 0.08, 0.05, 0.02]'],['flat4','完全等概率均匀分布：p = [0.25, 0.25, 0.25, 0.25]']],'book4')}${select('re-img','真实 8 位图像熵对照',[['building','现代建筑立面'],['dance','低对比度舞者（窄灰度分布）'],['moon','月球北极环形山'],['board','电路板图像']],'dance')}</div><div class="data-wrap"><table class="data-table" id="re-table"></table></div><div class="plots">${plot('re-hist','右侧选中真实图像的归一化直方图 p(rₖ)')}${plot('re-bars','四灰度算例的平均码长对比（bit / 像素）')}</div><div class="result-strip" id="re-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'re-img'),320);if(id!==serial)return;
   const c=redTables[value(root,'re-case')];
   const lavg=c.probs.reduce((s,p,i)=>s+p*c.vlc[i].length,0);
   const H1=c.probs.reduce((s,p)=>s-(p>0?p*Math.log2(p):0),0);
   g(root,'re-table').innerHTML=`<thead><tr><th>灰度级 rₖ</th><th>概率 p(rₖ)</th><th>8 位存盘码长</th><th>2 位等长码</th><th>变长无前缀码</th><th>变长码位数 l(rₖ)</th></tr></thead><tbody>${c.probs.map((p,k)=>`<tr><td>r_${k}</td><td>${p.toFixed(2)}</td><td>8 bit</td><td>2 bit (${k.toString(2).padStart(2,'0')})</td><td class="current"><code>${c.vlc[k]}</code></td><td>${c.vlc[k].length} bit</td></tr>`).join('')}</tbody>`;
   const hist=C.histogram(im.gray),imgEnt=T.entropyFromCounts(hist);
   chart(g(root,'re-hist'),[{values:imgEnt.probs,label:'概率 p(rₖ)'}],{bars:true});
   chart(g(root,'re-bars'),[{values:[8,2,lavg,H1],label:'8位 / 2位 / 变长L_avg / 香农熵H̃'}],{bars:true,min:0,max:8.2});
   const C8=8/lavg,R8=1-1/C8,C2=2/lavg,R2=1-1/C2;
   g(root,'re-info').textContent=`四灰度算例：变长平均码长 L_avg = ${lavg.toFixed(2)} bit（香农熵下界 H̃ = ${H1.toFixed(3)} bit）；相比 8 位编码 C = ${C8.toFixed(2)}（冗余 R = ${(R8*100).toFixed(1)}%），相比 2 位等长码 C = ${C2.toFixed(2)}（冗余 R = ${(R2*100).toFixed(1)}%）。右侧真实图像「${im.label}」一阶熵 H̃ = ${imgEnt.entropy.toFixed(3)} bit/像素。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 8.2 霍夫曼二叉树构造与瞬时解码 ====================
 const huffPresets={
  gonzalez6:{weights:'a2:40, a6:30, a1:10, a4:10, a3:6, a5:4',sample:['a3','a1','a2','a2','a6']},
  skew5:{weights:'S0:70, S1:15, S2:8, S3:5, S4:2',sample:['S0','S0','S2','S0','S4']},
  equal4:{weights:'A:25, B:25, C:25, D:25',sample:['A','B','C','D','A']}
 };
 initializers['huffman-tree-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('hf-preset','信源预设',[['gonzalez6','冈萨雷斯图 8.7 六符号（40, 30, 10, 10, 6, 4）'],['skew5','高偏斜五符号（70, 15, 8, 5, 2）'],['equal4','等概率四符号（25, 25, 25, 25）']],'gonzalez6')}<div class="control" style="flex:1.8"><label for="hf-weights">符号:权重列表（可直接修改）</label><input id="hf-weights" type="text" value="${huffPresets.gonzalez6.weights}" style="min-height:35px;border:1px solid #d4ddd8;border-radius:4px;padding:5px 9px;font-size:12px"></div><div class="control" style="flex:1.4"><label for="hf-bits">测试解码 0/1 位串</label><input id="hf-bits" type="text" value="" style="min-height:35px;border:1px solid #d4ddd8;border-radius:4px;padding:5px 9px;font-size:12px;font-family:Consolas,monospace"></div></div><div class="status-error" id="hf-err" role="alert"></div><canvas class="plot" id="hf-canvas" role="img" aria-label="霍夫曼二叉树结构图"></canvas><div class="data-wrap"><table class="data-table" id="hf-table"></table></div><div class="calc" id="hf-decode" aria-live="polite"></div><div class="result-strip" id="hf-info"></div>`);
  let curItems=[];

  function parseWeights(str){
   const parts=str.split(/[,，;；]+/).map(s=>s.trim()).filter(Boolean);
   if(parts.length<2||parts.length>8)throw Error('请输入 2–8 个“符号:正权重”项（例如 a1:40, a2:30）。');
   return parts.map(p=>{
    const [sym,wStr]=p.split(/[:：=]/).map(x=>x?.trim());
    const w=Number(wStr);
    if(!sym||!Number.isFinite(w)||w<=0)throw Error(`格式有误：「${p}」，请写为 符号:正数。`);
    return {symbol:sym,weight:w};
   });
  }

  function drawTree(tree){
   const cv=g(root,'hf-canvas');cv.width=720;cv.height=245;
   const ctx=cv.getContext('2d');ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,720,245);
   // Assign x by leaf order, y by depth
   let leafIdx=0,maxDepth=0;
   function measure(n,d){maxDepth=Math.max(maxDepth,d);n._d=d;if(!n.left&&!n.right){n._x=leafIdx++;return;}if(n.left)measure(n.left,d+1);if(n.right)measure(n.right,d+1);n._x=(n.left._x+n.right._x)/2;}
   measure(tree,0);
   const X=n=>leafIdx<=1?360:64+n._x/(leafIdx-1)*592;
   const Y=n=>maxDepth===0?120:28+n._d/maxDepth*178;
   ctx.font='600 11px Segoe UI, sans-serif';
   function edges(n){
    if(n.left){
     ctx.strokeStyle='#267b70';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(X(n),Y(n));ctx.lineTo(X(n.left),Y(n.left));ctx.stroke();
     ctx.fillStyle='#176d67';ctx.fillText('0',(X(n)+X(n.left))/2-10,(Y(n)+Y(n.left))/2-3);edges(n.left);
    }
    if(n.right){
     ctx.strokeStyle='#bb653e';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(X(n),Y(n));ctx.lineTo(X(n.right),Y(n.right));ctx.stroke();
     ctx.fillStyle='#bb653e';ctx.fillText('1',(X(n)+X(n.right))/2+5,(Y(n)+Y(n.right))/2-3);edges(n.right);
    }
   }
   edges(tree);
   function nodes(n){
    const x=X(n),y=Y(n),leaf=!n.left&&!n.right;
    if(leaf){
     ctx.fillStyle='#e9f3ef';ctx.strokeStyle='#176d67';ctx.lineWidth=1.6;
     ctx.beginPath();ctx.roundRect?ctx.roundRect(x-30,y-14,60,34,5):ctx.rect(x-30,y-14,60,34);ctx.fill();ctx.stroke();
     ctx.fillStyle='#1c3039';ctx.textAlign='center';ctx.font='700 11px Segoe UI, sans-serif';
     ctx.fillText(`${n.symbol} (${n.prob.toFixed(2)})`,x,y-1);
     ctx.fillStyle='#bb653e';ctx.font='700 11px Consolas, monospace';ctx.fillText(n.code,x,y+14);
    }else{
     ctx.fillStyle='#fff';ctx.strokeStyle='#7a8d85';ctx.lineWidth=1.4;
     ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();ctx.stroke();
     ctx.fillStyle='#4a5b55';ctx.textAlign='center';ctx.font='600 10px Segoe UI, sans-serif';
     ctx.fillText(n.prob.toFixed(2),x,y+3.5);
     nodes(n.left);nodes(n.right);
    }
   }
   nodes(tree);ctx.textAlign='start';
  }

  function rebuild(resetSample=false){
   try{
    curItems=parseWeights(g(root,'hf-weights').value);
    g(root,'hf-err').textContent='';
   }catch(e){g(root,'hf-err').textContent=e.message;return;}
   const huf=T.buildHuffman(curItems);
   drawTree(huf.tree);
   g(root,'hf-table').innerHTML=`<thead><tr><th>信源符号</th><th>权重</th><th>归一化概率 pₖ</th><th>霍夫曼无前缀码</th><th>码长 lₖ (bit)</th><th>pₖ · lₖ 贡献</th></tr></thead><tbody>${huf.codes.map(c=>`<tr><td><strong>${c.symbol}</strong></td><td>${c.weight}</td><td>${c.prob.toFixed(4)}</td><td class="current"><code>${c.code}</code></td><td>${c.bits}</td><td>${(c.prob*c.bits).toFixed(4)}</td></tr>`).join('')}</tbody>`;
   const cmap=new Map(huf.codes.map(c=>[c.symbol,c.code]));
   if(resetSample||!g(root,'hf-bits').value.trim()){
    const preset=huffPresets[value(root,'hf-preset')];
    const syms=(preset&&preset.sample.every(s=>cmap.has(s)))?preset.sample:huf.codes.slice(0,Math.min(4,huf.codes.length)).map(c=>c.symbol);
    g(root,'hf-bits').value=syms.map(s=>cmap.get(s)).join('');
   }
   decodeUpdate(huf);
   const fixedBits=Math.ceil(Math.log2(huf.codes.length));
   g(root,'hf-info').textContent=`共 ${huf.codes.length} 个符号｜等长二进制需 ${fixedBits} bit/符号；霍夫曼平均码长 L_avg = ${huf.avgBits.toFixed(4)} bit/符号，香农熵下界 H̃ = ${huf.entropy.toFixed(4)} bit/符号（冗余仅 ${(huf.avgBits-huf.entropy).toFixed(4)} bit）。`;
   root.dataset.ready='true';
  }

  function decodeUpdate(huf){
   try{
    const d=T.huffmanDecode(huf.tree,g(root,'hf-bits').value);
    const segs=d.chunks.map(c=>`${c.bits}→${c.symbol}`).join(' ｜ ');
    g(root,'hf-decode').textContent=`瞬时无前缀切分解码：${segs||'（空）'}${d.remainder?` ｜ 未完待续前缀：${d.remainder}`:''}  ⇒  译出序列：[ ${d.decoded.join(' ')} ]`;
   }catch(e){g(root,'hf-decode').textContent='位串提示：'+e.message;}
  }

  g(root,'hf-preset').onchange=()=>{
   g(root,'hf-weights').value=huffPresets[value(root,'hf-preset')].weights;rebuild(true);
  };
  g(root,'hf-weights').oninput=()=>rebuild(true);
  g(root,'hf-bits').oninput=()=>{try{const huf=T.buildHuffman(parseWeights(g(root,'hf-weights').value));decodeUpdate(huf);}catch{}};
  rebuild(true);
 };

 // ==================== 8.2 算术编码 [0, 1) 区间逐级细分 ====================
 const arithCases={
  book:{model:[{symbol:'a1',prob:0.2},{symbol:'a2',prob:0.2},{symbol:'a3',prob:0.4},{symbol:'a4',prob:0.2}],seq:['a1','a2','a3','a3','a4']},
  high:{model:[{symbol:'a1',prob:0.05},{symbol:'a2',prob:0.05},{symbol:'a3',prob:0.85},{symbol:'a4',prob:0.05}],seq:['a3','a3','a3','a3','a4']},
  short:{model:[{symbol:'a1',prob:0.2},{symbol:'a2',prob:0.2},{symbol:'a3',prob:0.4},{symbol:'a4',prob:0.2}],seq:['a2','a3','a4']}
 };
 initializers['arithmetic-interval-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('ar-case','编码序列算例',[['book','冈萨雷斯图 8.12 经典五符号：a1 a2 a3 a3 a4（p = 0.2, 0.2, 0.4, 0.2）'],['high','超高概率连击：a3 a3 a3 a3 a4（p(a3) = 0.85，突破 1 bit 下限！）'],['short','三符号序列：a2 a3 a4']],'book')}${range('ar-step','展示递推步数',1,5,1,5)}</div><canvas class="plot" id="ar-canvas" role="img" aria-label="算术编码区间逐级放大示意图"></canvas><div class="result-strip" id="ar-info" aria-live="polite"></div>`);

  function update(){
   const c=arithCases[value(root,'ar-case')],N=c.seq.length;
   const stepEl=g(root,'ar-step');stepEl.max=N;
   if(Number(stepEl.value)>N)stepEl.value=N;
   ranges(root);
   const showSteps=num(root,'ar-step');
   const res=T.arithmeticEncode(c.model,c.seq.slice(0,showSteps));
   const cv=g(root,'ar-canvas');cv.width=720;cv.height=230;
   const ctx=cv.getContext('2d');ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,720,230);
   const cols=['#dcebe6','#e8f1df','#f7ead9','#e6e4ef'];
   const ox=54,colW=(720-ox-40)/Math.max(1,showSteps),top=32,barH=156;
   const Y=(frac)=>top+barH*(1-frac); // 0 at bottom, 1 at top like Gonzalez Fig 8.12!
   ctx.font='600 11px Segoe UI, sans-serif';
   for(let s=0;s<showSteps;s++){
    const prev=res.history[s],cur=res.history[s+1],sym=c.seq[s],x=ox+s*colW,bw=Math.min(64,colW*0.58);
    ctx.fillStyle='#1c3039';ctx.textAlign='center';
    ctx.fillText(`第${s+1}步: ${sym}`,x+bw/2,19);
    // Draw normalized current interval [prev.lo, prev.hi) subdivided by model ranges
    res.ranges.forEach((rg,ri)=>{
     const yHi=Y(rg.hi),yLo=Y(rg.lo);
     ctx.fillStyle=rg.symbol===sym?'#cbe3dc':cols[ri%cols.length];
     ctx.fillRect(x,yHi,bw,yLo-yHi);
     ctx.strokeStyle=rg.symbol===sym?'#176d67':'#b4c2bb';
     ctx.lineWidth=rg.symbol===sym?2:1;
     ctx.strokeRect(x,yHi,bw,yLo-yHi);
     ctx.fillStyle='#324640';ctx.font='10px Segoe UI, sans-serif';
     ctx.fillText(rg.symbol,x+bw/2,(yHi+yLo)/2+3.5);
    });
    // Endpoint numeric labels
    ctx.fillStyle='#52665e';ctx.textAlign='right';ctx.font='10px Consolas, monospace';
    ctx.fillText(fmt(prev.hi,5),x-4,top+4);
    ctx.fillText(fmt(prev.lo,5),x-4,top+barH);
    // Dashed zoom lines to next column
    const picked=res.ranges.find(r=>r.symbol===sym);
    if(s<showSteps-1){
     const nx=ox+(s+1)*colW;
     ctx.strokeStyle='#bb653e';ctx.lineWidth=1.2;ctx.setLineDash([4,3]);
     ctx.beginPath();ctx.moveTo(x+bw,Y(picked.hi));ctx.lineTo(nx,top);
     ctx.moveTo(x+bw,Y(picked.lo));ctx.lineTo(nx,top+barH);ctx.stroke();ctx.setLineDash([]);
    }else{
     // Final interval bracket on the right
     const rx=x+bw+10;
     ctx.fillStyle='#bb653e';ctx.textAlign='left';ctx.font='700 11px Consolas, monospace';
     ctx.fillText(`上界 ${fmt(cur.hi,6)}`,rx,Y(picked.hi)+4);
     ctx.fillText(`下界 ${fmt(cur.lo,6)}`,rx,Y(picked.lo)+4);
     ctx.fillStyle='#176d67';ctx.fillText(`代表值 = ${res.tag}`,rx,(Y(picked.hi)+Y(picked.lo))/2+4);
    }
   }
   ctx.textAlign='start';
   g(root,'ar-info').textContent=`已编码 ${showSteps} 个符号 [${c.seq.slice(0,showSteps).join(' ')}] → 锁定区间 [${fmt(res.lo,6)}, ${fmt(res.hi,6)})（宽度 ${res.width?res.width.toExponential(3):(res.hi-res.lo).toExponential(3)}）｜十进制最短代表码字 ${res.tag}；二进制仅需 ${res.minBits} bit（平均 ${res.bitsPerSymbol.toFixed(2)} bit/符号，信源熵 H̃ = ${res.entropy.toFixed(2)} bit/符号）。`;
   root.dataset.ready='true';
  }
  g(root,'ar-case').onchange=()=>{const N=arithCases[value(root,'ar-case')].seq.length;g(root,'ar-step').max=N;g(root,'ar-step').value=N;ranges(root);update();};
  g(root,'ar-step').oninput=()=>{ranges(root);update();};
  update();
 };

 // ==================== 8.2 8×8 图像块 LZW 动态建词与多像素打包可视化 ====================
 const lzwPatterns={
  edge:Array.from({length:64},(_,i)=>(i%8)<4?39:126),
  icon:(()=>{
   const a=new Array(64).fill(240);
   for(let x=1;x<=6;x++){a[1*8+x]=30;a[2*8+x]=30;}
   for(let y=3;y<=6;y++){a[y*8+3]=30;a[y*8+4]=30;}
   return a;
  })(),
  stripes:Array.from({length:64},(_,i)=>Math.floor(i/8)%2===0?50:210),
  unique:Array.from({length:64},(_,i)=>(i*37+19)%256)
 };
 initializers['lzw-image-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('lz-pat','8×8 图像图案（64 像素 = 512 bit）',[['edge','左暗右亮竖直边缘块（39 / 126，教材例 8.7 扩展）'],['icon','白底黑字 T 形图标块（大片重复背景 + 笔画）'],['stripes','明暗交替横条纹块（跨行长词组飞快合并）'],['unique','反例：杂乱无重复数值块（验证无重复时 9-bit 反而膨胀！）']],'edge')}${range('lz-pix','逐像素推进扫描位置',4,64,1,64)}</div><div class="image-pair">${figure('lz-canvas','LZW 多像素词组打包切分图','同色连通条带表示被单个 9-bit 字典码字一次性打包输出的连续像素串。')}<div class="data-wrap" style="max-height:275px;overflow:auto"><table class="data-table" id="lz-table"></table></div></div><div class="result-strip" id="lz-info" aria-live="polite"></div>`);

  function runLzw(arr,limit){
   const dict=new Map();
   for(let i=0;i<256;i++)dict.set(String(i),i);
   let nextCode=256,P=String(arr[0]),pStart=0;
   const tokens=[],learned=[];
   for(let i=1;i<limit;i++){
    const Csym=String(arr[i]),PC=P+'-'+Csym;
    if(dict.has(PC)){
     P=PC;
    }else{
     const code=dict.get(P);
     tokens.push({start:pStart,len:i-pStart,code,phrase:P});
     dict.set(PC,nextCode);
     learned.push({slot:nextCode,phrase:PC,at:i});
     nextCode++;
     P=Csym;pStart=i;
    }
   }
   tokens.push({start:pStart,len:limit-pStart,code:dict.get(P),phrase:P});
   return {tokens,learned};
  }

  function update(){
   const pat=lzwPatterns[value(root,'lz-pat')],limit=num(root,'lz-pix');
   const {tokens,learned}=runLzw(pat,limit);
   const cv=g(root,'lz-canvas'),S=272,pad=16,cell=(S-pad*2)/8;
   cv.width=S;cv.height=S;
   const ctx=cv.getContext('2d');
   ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,S,S);
   for(let i=0;i<64;i++){
    const x=i%8,y=Math.floor(i/8),gx=pad+x*cell,gy=pad+y*cell,v=pat[i];
    ctx.fillStyle=i<limit?`rgb(${v},${v},${v})`:'#eef2ef';
    ctx.fillRect(gx,gy,cell,cell);
    ctx.strokeStyle='#d4ddd8';ctx.lineWidth=0.8;ctx.strokeRect(gx,gy,cell,cell);
    if(i<limit){
     ctx.font='9.5px Consolas, monospace';
     ctx.fillStyle=v>135?'#1c3039':'#f7faf8';
     ctx.textAlign='center';ctx.fillText(String(v),gx+cell/2,gy+cell/2+3.5);
    }
   }
   const palette=['#176d67','#bb653e','#2f6f9f','#8c5a9c','#7a8b2e','#b84a62'];
   tokens.forEach((tk,ti)=>{
    if(tk.len<=1)return;
    const col=palette[ti%palette.length];
    for(let k=0;k<tk.len;k++){
     const idx=tk.start+k,x=idx%8,y=Math.floor(idx/8),gx=pad+x*cell,gy=pad+y*cell;
     ctx.strokeStyle=col;ctx.lineWidth=2.6;
     ctx.strokeRect(gx+2,gy+2,cell-4,cell-4);
    }
   });
   ctx.textAlign='start';
   const showRows=learned.slice(-10);
   g(root,'lz-table').innerHTML=`<thead><tr><th>新词槽位</th><th>刚学会的多像素词组</th><th>词长</th></tr></thead><tbody>${showRows.length?showRows.map(r=>`<tr><td><strong>#${r.slot}</strong></td><td>${r.phrase}</td><td>${r.phrase.split('-').length} 像素</td></tr>`).join(''):'<tr><td colspan="3">前几个像素尚在积累首条新词</td></tr>'}</tbody>`;
   const rawBits=limit*8,lzwBits=tokens.length*9,cr=rawBits/Math.max(1,lzwBits);
   const maxLen=Math.max(...tokens.map(t=>t.len));
   g(root,'lz-info').textContent=`已扫描 ${limit} 个像素（原始 ${rawBits} bit）→ 仅输出 ${tokens.length} 个 9-bit 码字（共 ${lzwBits} bit，压缩率 ${cr.toFixed(2)} : 1）｜字典已自动新学 ${learned.length} 条多像素词组，最长一码打包了连续 ${maxLen} 个像素${cr<1?'（注意：完全无重复时 9-bit 码字反而比原 8-bit 略长！）':''}。`;
   root.dataset.ready='true';
  }
  onControls(root,update);update();
 };

 // ==================== 8.3 格雷码位平面与 DPCM 空间预测降熵 ====================
 initializers['dpcm-bitplane-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('dp-img','测试图像',[['spine','脊柱 MRI 影像（丰富平滑过渡）'],['dance','舞者图像'],['moon','月球北极环形山'],['building','现代建筑立面']],'spine')}${range('dp-bit','观察位平面序号 k（7 最高位 → 0 最低位）',0,7,1,6)}${select('dp-pred','DPCM 空间预测器',[['left','左邻一维预测 f̂ = f(x, y−1)'],['avg2','左+上二维均值预测']],'left')}${range('dp-q','残差量化步长 q（1 = 严格无损）',1,16,1,1)}</div><div class="image-pair">${figure('dp-bin','自然二进制第 k 位平面')}${figure('dp-gray','格雷码第 k 位平面（减少相邻翻转）')}</div><div class="image-pair" style="margin-top:16px">${figure('dp-res','DPCM 预测残差图 e = f − f̂（中灰 128 代表 0 误差）')}${plot('dp-hist','原图直方图（绿，宽平）vs. 预测残差直方图（橙，零中心尖峰）')}</div><div class="result-strip" id="dp-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'dp-img'),300);if(id!==serial)return;
   const bit=num(root,'dp-bit'),pred=value(root,'dp-pred'),q=num(root,'dp-q');
   const bBin=T.bitPlane(im.gray,bit,false),bGray=T.bitPlane(im.gray,bit,true);
   paint(g(root,'dp-bin'),bBin.values,im.w,im.h);
   paint(g(root,'dp-gray'),bGray.values,im.w,im.h);
   const dp=T.dpcm(im.gray,im.w,im.h,pred,q);
   paint(g(root,'dp-res'),dp.residualVis,im.w,im.h);
   // Overlay 256-bin original histogram vs central [-128..127] of residual histogram
   const origH=C.histogram(im.gray).map(v=>v/im.gray.length);
   const resWindow=Array.from({length:256},(_,i)=>dp.resCounts[i+127]/im.gray.length);
   chart(g(root,'dp-hist'),[{values:origH,label:'原图灰度分布 (0..255)'},{values:resWindow,label:'预测残差分布 (−128..+127)',color:'#bb653e'}],{bars:false});
   g(root,'dp-info').textContent=`第 ${bit} 位平面平均游程长度：自然二进制 ${bBin.avgRun.toFixed(1)} 像素 → 格雷码 ${bGray.avgRun.toFixed(1)} 像素｜DPCM 预测（q = ${q}${q===1?' 无损':` 有损闭环 PSNR=${dp.psnr.toFixed(1)} dB`}）：原图一阶熵 H̃ = ${dp.origEntropy.toFixed(2)} bit/像素 → 预测残差熵骤降至 ${dp.resEntropy.toFixed(2)} bit/像素（立省 ${((1-dp.resEntropy/dp.origEntropy)*100).toFixed(1)}% 熵值！）。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 8.4 JPEG 8×8 子块显微镜与全图块效应实验室 ====================
 initializers['jpeg-block-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('jp-src','观察对象',[['ex817','冈萨雷斯例 8.17 标准 8×8 子块（精确核对教材算例）'],['moon','月球北极环形山（点击原图任选 8×8 子块）'],['dance','舞者图像（点击原图任选 8×8 子块）'],['building','现代建筑立面（点击原图任选 8×8 子块）']],'ex817')}${range('jp-scale','量化步长倍率 s（1.0 = 标准 JPEG 亮度表）',0.25,6,0.25,1)}</div><div class="image-pair" id="jp-photo-row" hidden>${figure('jp-full-in','原始图像（点击任意位置抓取 8×8 块）')}${figure('jp-full-out','全图 8×8 JPEG 压缩重建结果')}</div><div class="matrix-area"><div class="matrix-block"><div class="matrix-caption">输入 8×8 灰度块 f(x,y)</div><div id="jp-m-in"></div></div><span class="matrix-arrow">→</span><div class="matrix-block"><div class="matrix-caption">量化后稀疏阵 T̂ = round(T / sQ)</div><div id="jp-m-q"></div></div><span class="matrix-arrow">→</span><div class="matrix-block"><div class="matrix-caption">反量化 IDCT 重建块 f̂(x,y)</div><div id="jp-m-rec"></div></div></div><div class="result-strip" id="jp-info" aria-live="polite"></div>`);
  let bx=12,by=10,curKey='',im=null,serial=0;

  async function update(){
   const id=++serial,src=value(root,'jp-src'),scale=num(root,'jp-scale');
   const isEx=src==='ex817';
   g(root,'jp-photo-row').hidden=isEx;
   let patch64=T.GONZALEZ_8X8,fullStat='';
   if(!isEx){
    const loaded=await imageData(src,280);if(id!==serial)return;
    if(curKey!==src){curKey=src;im=loaded;bx=Math.floor(im.w/16);by=Math.floor(im.h/16);}
    const ox=C.clamp(bx*8,0,Math.max(0,im.w-8)),oy=C.clamp(by*8,0,Math.max(0,im.h-8));
    patch64=new Float64Array(64);
    for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch64[y*8+x]=im.gray[(oy+y)*im.w+ox+x];
    const full=T.jpegImage(im.gray,im.w,im.h,scale);
    paint(g(root,'jp-full-in'),im.gray,im.w,im.h,{x:ox+4,y:oy+4});
    paint(g(root,'jp-full-out'),full.values,im.w,im.h,{x:ox+4,y:oy+4});
    g(root,'jp-full-in').classList.add('clickable');
    pixelClick(g(root,'jp-full-in'),im,(px,py)=>{bx=Math.floor(px/8);by=Math.floor(py/8);update();});
    fullStat=`｜全图非零系数占比 ${(full.keepRatio*100).toFixed(1)}%，全图 PSNR = ${full.psnr.toFixed(2)} dB`;
   }
   const jb=T.jpegBlock(patch64,scale);
   g(root,'jp-m-in').innerHTML=drawMatrixGrid(jb.orig,8);
   g(root,'jp-m-q').innerHTML=drawMatrixGrid(jb.quantized,8,{highlightZero:true});
   g(root,'jp-m-rec').innerHTML=drawMatrixGrid(jb.reconstructed,8);
   const zeroTail=63-jb.lastNz;
   g(root,'jp-info').textContent=`量化倍率 s = ${scale.toFixed(2)}｜当前 8×8 子块：左上 DC 量化值 = ${jb.quantized[0]}，64 个系数中仅剩 ${jb.nonZeroCount} 个非零项，Zig-zag 序列末尾连续 ${zeroTail} 个高频 0 由单个 EOB 直接终结；子块重建 RMSE = ${jb.rmse.toFixed(2)} 灰阶${fullStat}。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 8.5 同稀疏度下 JPEG 分块 DCT vs. 全图小波压缩对决 ====================
 initializers['jpeg-vs-wavelet-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('jw-img','测试图像',[['dance','舞者图像（平滑渐变背景与人物边缘）'],['spine','脊柱 MRI 影像'],['moon','月球北极环形山'],['building','现代建筑立面']],'dance')}${range('jw-keep','全图保留非零变换系数占比 (%)',2,25,1,4)}</div><div class="image-pair">${figure('jw-dct','8×8 分块 DCT 压缩重建','低保留率下子块独立截断，平滑区易浮现 8×8 棋盘块边界。')}${figure('jw-dwt','全图 3 级 db2 小波压缩重建','免分块全局多尺度分解，高倍压缩下依然平滑连续无方格接缝。')}</div><div class="result-strip" id="jw-info" aria-live="polite"></div>`);
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'jw-img'),288);if(id!==serial)return;
   const pct=num(root,'jw-keep'),ratio=pct/100;
   const rDct=T.jpegFixedRatio(im.gray,im.w,im.h,ratio);
   const rDwt=T.waveletFixedRatio(im.gray,im.w,im.h,ratio,'db2',3);
   paint(g(root,'jw-dct'),rDct.values,im.w,im.h);
   paint(g(root,'jw-dwt'),rDwt.values,im.w,im.h);
   const diff=rDwt.psnr-rDct.psnr;
   g(root,'jw-info').textContent=`公平同稀疏度对决（两者均只保留全图 ${pct}% 非零系数，约 ${(100/pct).toFixed(0)}:1 系数压缩）｜8×8 分块 DCT：MSE = ${rDct.mse.toFixed(1)}，PSNR = ${rDct.psnr.toFixed(2)} dB；全图 3 级小波：MSE = ${rDwt.mse.toFixed(1)}，PSNR = ${rDwt.psnr.toFixed(2)} dB（小波领先 ${diff>=0?'+'+diff.toFixed(2):diff.toFixed(2)} dB 且彻底消除块效应）。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };

 // ==================== 8.6 LSB 空间脆弱水印 vs. DCT 变换域鲁棒水印攻防 ====================
 initializers['watermark-robustness-lab']=async section=>{
  const root=mount(section,`<div class="controls">${select('wm-img','宿主原图',[['moon','月球北极环形山'],['building','现代建筑立面'],['dance','舞者图像'],['spine','脊柱 MRI 影像']],'moon')}${select('wm-atk','模拟攻击类型',[['jpeg','JPEG 有损压缩攻击（强度 s 为量化表倍率）'],['noise','加性高斯白噪声攻击（强度为噪声标准差）']],'jpeg')}${range('wm-str','攻击强度（0 = 无损传输，向右增大攻击）',0,2.5,0.25,0)}</div><div class="image-pair">${figure('wm-lsb-img','空间域 LSB 含水印图像（受攻后）')}${figure('wm-dct-img','变换域 DCT 中频含水印图像（受攻后）')}</div><div class="image-pair" style="margin-top:14px">${figure('wm-lsb-ext','从 LSB 提取出的 32×32 徽标')}${figure('wm-dct-ext','从 DCT 中低频盲提取出的 32×32 徽标')}</div><div class="result-strip" id="wm-info" aria-live="polite"></div>`);
  const stamp=T.makeStamp32();
  let serial=0;
  async function update(){
   const id=++serial,im=await imageData(value(root,'wm-img'),280);if(id!==serial)return;
   const host=T.resample256(im.gray,im.w,im.h);
   const atk=value(root,'wm-atk'),rawStr=num(root,'wm-str');
   const strength=atk==='jpeg'?rawStr:rawStr*5; // noise sigma 0..12.5
   const res=T.watermarkCompare(host,stamp,{attack:atk,strength});
   paint(g(root,'wm-lsb-img'),res.lsbAttacked,256,256);
   paint(g(root,'wm-dct-img'),res.dctAttacked,256,256);
   paintBinaryLogo(g(root,'wm-lsb-ext'),res.lsbExtracted,[187,101,62]);
   paintBinaryLogo(g(root,'wm-dct-ext'),res.dctExtracted,[23,109,103]);
   const atkDesc=rawStr===0?'无攻击（无损传输）':atk==='jpeg'?`JPEG 量化压缩 (s = ${rawStr.toFixed(2)})`:`高斯噪声攻击 (σ = ${strength.toFixed(1)})`;
   g(root,'wm-info').textContent=`当前状态：${atkDesc}｜嵌入隐蔽性 PSNR：LSB = ${res.lsbEmbedPsnr.toFixed(1)} dB，DCT = ${res.dctEmbedPsnr.toFixed(1)} dB｜水印提取存活率：空间 LSB 准确率 ${(res.lsbMetrics.bitAcc*100).toFixed(1)}%（相关系数 NC = ${res.lsbMetrics.nc.toFixed(2)}），变换域 DCT 准确率 ${(res.dctMetrics.bitAcc*100).toFixed(1)}%（NC = ${res.dctMetrics.nc.toFixed(2)}）。`;
   root.dataset.ready='true';
  }
  onControls(root,update);await update();
 };
};
})();
