'use strict';
window.registerCourseLabs=function(A){
const {initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges}=A,X=CourseCore;
window.registerFoundationsLabs(A);
const scale=a=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return Float64Array.from(a,v=>255*v/(m||1));};
const signed=a=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return Float64Array.from(a,v=>128+127*v/(m||1));};
const binary=a=>Float64Array.from(a,v=>v?255:0);
const finish=(root,a)=>{root.dataset.ready='true';root.dataset.signature=String(Array.from(a).reduce((s,v,i)=>s+v*(i%17+1),0));};
const labelRgb=(a,labels)=>{const out=new Uint8ClampedArray(a.length*4);for(let i=0;i<a.length;i++){const l=labels[i],p=l?X.hsvToRgb((l*.61803398875)%1,.65,.95):[a[i]*.4,a[i]*.4,a[i]*.4];for(let c=0;c<3;c++)out[i*4+c]=p[c];out[i*4+3]=255;}return out;};

initializers['sampling-lab']=async section=>{
 const colFig=(id,title,foot)=>`<figure class="figure-stage"><span class="figure-label">${title}</span><canvas id="${id}" aria-label="${title}" role="img"></canvas>${foot}</figure>`;
 const r=mount(section,`<div class="image-triple">${colFig('sample-in','花束输入原图','<div class="col-baseline"><strong>原始参考基准</strong><span id="sample-base-note"></span></div>')}${colFig('sample-out','只减少空间采样',`<div class="col-control">${range('sample-size','空间采样长边（像素）',16,320,16,80)}<div class="col-subnote" id="sample-size-note"></div></div>`)}${colFig('sample-quant','只减少灰度级',`<div class="col-control">${range('sample-bits','灰度量化位数（bit）',1,8,1,3)}<div class="col-subnote" id="sample-bits-note"></div></div>`)}</div><div class="source-credit" id="sample-credit"></div><div class="result-strip" id="sample-info"></div>`),im=await imageData('C2-030-03',320);
 function update(){const long=num(r,'sample-size'),bits=num(r,'sample-bits'),L=2**bits,w=Math.round(im.w*long/Math.max(im.w,im.h)),h=Math.round(im.h*long/Math.max(im.w,im.h)),out=new Float64Array(im.gray.length),quant=Float64Array.from(im.gray,v=>Math.round(v*(L-1)/255)*255/(L-1));for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const sx=Math.min(im.w-1,Math.floor((Math.floor(x*w/im.w)+.5)*im.w/w)),sy=Math.min(im.h-1,Math.floor((Math.floor(y*h/im.h)+.5)*im.h/h));out[y*im.w+x]=im.gray[sy*im.w+sx];}paint(g(r,'sample-in'),im.gray,im.w,im.h);paint(g(r,'sample-out'),out,im.w,im.h);paint(g(r,'sample-quant'),quant,im.w,im.h);g(r,'sample-base-note').textContent=`固定 ${im.w}×${im.h} 网格 · 8 位（256 级）灰度`;g(r,'sample-size-note').textContent=`当前网格：${w}×${h}（保留 256 级原灰度）`;g(r,'sample-bits-note').textContent=`当前量化：${L} 个灰度级（保留 ${im.w}×${im.h} 网格）`;g(r,'sample-credit').textContent=credit(im);g(r,'sample-info').textContent=`中间图：空间网格降至 ${w}×${h}，取网格中心最近像素并以最近邻方式放大显示。右侧图：保留 ${im.w}×${im.h} 空间网格不变，将强度等距量化为 ${bits} 位（共 ${L} 个离散灰度级）。`;finish(r,[...out,...quant]);}onControls(r,update);update();};

initializers['connectivity-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('cc-threshold','亮前景阈值',30,220,1,130)}${select('cc-conn','连通约定',[['4','4 连通'],['8','8 连通']],'8')}</div><div class="image-triple">${figure('cc-in','米粒灰度原图')}${figure('cc-mask','阈值前景')}${figure('cc-labels','连通分量着色')}</div><div class="source-credit" id="cc-credit"></div><div class="result-strip" id="cc-info"></div>`),im=await imageData('C2-069-00',260);
 function update(){const a=Uint8Array.from(im.gray,v=>v>num(r,'cc-threshold')),res=X.components(a,im.w,im.h,num(r,'cc-conn'));paint(g(r,'cc-in'),im.gray,im.w,im.h);paint(g(r,'cc-mask'),binary(a),im.w,im.h);paint(g(r,'cc-labels'),labelRgb(im.gray,res.labels),im.w,im.h,null,true);g(r,'cc-credit').textContent=credit(im);g(r,'cc-info').textContent=`前景连通分量 ${res.count} 个；前景像素共 ${a.reduce((s,v)=>s+v,0)} 个。由于背景细碎噪点与颗粒接触粘连尚未处理，单纯阈值连通分量数与真实米粒颗数存在偏差。`;finish(r,res.labels);}onControls(r,update);update();};

initializers['rice-workflow-lab']=section=>initializers['connectivity-lab'](section);

initializers['dft-lab']=async section=>{
 const r=mount(section,H`<div class="question-box"><p><strong>手算练习：</strong>对四点离散序列 $x = [1, 2, 4, 4]$ 计算一维 DFT 系数：</p><div class="formula-inline">\[X[k] = \sum_{n=0}^{N-1} x[n]\,e^{-j2\pi kn/N},\qquad k = 0, 1, 2, 3\]</div><p>不妨先心算写出四个复数系数（提示：$k=1$ 时旋转因子依次为 $1, -j, -1, j$），再点击按钮展开核对。</p><button id="dft-show-answer" class="primary">查看完整解答</button></div><div id="dft-answer" class="dft-answer" hidden></div>`);
 function update(){const res=X.dft([1,2,4,4]),rows=Array.from(res.re,(v,k)=>[k,fmt(v)+(res.im[k]>=0?'+':'')+fmt(res.im[k])+'j',fmt(Math.hypot(res.re[k],res.im[k]))]);g(r,'dft-answer').innerHTML='<p>令 $N=4$，逐项代入正变换公式可得：</p>'+table('dynamic-course-labs-1',['频率下标 k','复系数 X[k]','幅值 |X[k]|'],rows)+'<p class="calc">X = ['+rows.map(row=>row[1]).join(', ')+']；经 IDFT 逆变换恢复原序列的最大数值误差为 '+Math.max(...Array.from(X.dft(res.re,res.im,true).re,(v,i)=>Math.abs(v-[1,2,4,4][i]))).toExponential(2)+'。</p>';if(window.renderMathInElement)window.renderMathInElement(g(r,'dft-answer'),{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});finish(r,res.re);}
 g(r,'dft-show-answer').onclick=()=>{g(r,'dft-answer').hidden=false;g(r,'dft-show-answer').disabled=true;update();};update();};

const frequencyLab=async(section,fixedPass=null)=>{
 const passControl=fixedPass?'':select('freq-pass','频带',[['low','低通'],['high','高通']],'low');
 const r=mount(section,`<div class="controls">${select('freq-source','测试图像',[['C4-2-061-01','字符频率测试图'],['C4-2-026-01','现代建筑灰度图'],['C4-2-025-01','极光灰度图']],'C4-2-061-01')}${select('freq-kind','传递函数',[['ideal','理想'],['butterworth','巴特沃斯'],['gaussian','高斯']],'ideal')}${passControl}${range('freq-cut','D₀（周期/像素）',.01,.45,.01,.08)}${range('freq-order','巴特沃斯阶数',1,8,1,2)}</div><div class="image-pair">${figure('freq-in','输入原图')}${figure('freq-out',fixedPass==='high'?'高通反变换结果':'低通反变换结果')}</div><div class="image-triple">${figure('freq-spectrum','输入幅度谱（移位 / 对数）')}${figure('freq-h','传递函数 H（黑0，白1）')}${figure('freq-filtered','滤波后幅度谱（对数）')}</div><div class="source-credit" id="freq-credit"></div><div class="result-strip" id="freq-info"></div>`);let serial=0,im,s;
 async function update(){const run=++serial,loaded=await imageData(value(r,'freq-source'),128);if(run!==serial)return;if(im!==loaded){im=loaded;s=X.spectrum(im.gray,im.w,im.h,true);}const high=fixedPass?fixedPass==='high':value(r,'freq-pass')==='high',res=X.frequency(s,{kind:value(r,'freq-kind'),cut:num(r,'freq-cut'),order:num(r,'freq-order'),high});paint(g(r,'freq-in'),im.gray,im.w,im.h);paint(g(r,'freq-out'),high?signed(res.values):res.values,im.w,im.h);paint(g(r,'freq-spectrum'),X.spectrumView(s),s.n,s.n);paint(g(r,'freq-h'),res.transfer,s.n,s.n);paint(g(r,'freq-filtered'),X.spectrumView(res.filtered),s.n,s.n);g(r,'freq-credit').textContent=credit(im);g(r,'freq-info').textContent=`补零至 ${s.n}×${s.n} 后计算 FFT，输出裁剪回 ${im.w}×${im.h}。D₀=${num(r,'freq-cut')} 周期/像素；最大虚部残差 ${res.residue.toExponential(1)}。${high?'高通图按零中心显示，128 为零响应。':'低通图按 0–255 显示。'} 两幅频谱分别对数拉伸，亮度不可直接作绝对幅值比较。`;r.querySelector('[data-control="freq-order"]').hidden=value(r,'freq-kind')!=='butterworth';finish(r,res.values);}onControls(r,update);await update();};
 initializers['frequency-lab']=section=>frequencyLab(section,null);
 initializers['frequency-lowpass-lab']=section=>frequencyLab(section,'low');
 initializers['frequency-highpass-lab']=section=>frequencyLab(section,'high');

 initializers['lowpass-transfer-3d-lab']=section=>{
  const cell=(id,lbl,extra='')=>`<figure class="figure-stage"><span class="figure-label">${lbl}</span><canvas id="${id}" aria-label="${lbl}" role="img"${extra}></canvas></figure>`;
  const r=mount(section,
   `<div class="controls">${range('tf3d-d0','截止频率 D₀',.08,.34,.01,.16)}${range('tf3d-n','巴特沃斯阶数 n',1,8,1,2)}<button id="tf3d-reset" type="button">重置三维视角</button></div>`+
   `<p class="note" style="margin:-8px 0 12px;color:#4f685e">提示：按住第一行任意一幅三维地形图拖拽即可自由旋转视角（三图同步联动，右上角嵌有对应的二维俯视传递函数图）。</p>`+
   `<div class="image-triple">${cell('tf3d-ilpf-3d','理想低通 ILPF · 三维地形 H(u,v)',' style="cursor:grab;touch-action:none"')}${cell('tf3d-blpf-3d','巴特沃斯低通 BLPF · 三维地形 H(u,v)',' style="cursor:grab;touch-action:none"')}${cell('tf3d-glpf-3d','高斯低通 GLPF · 三维地形 H(u,v)',' style="cursor:grab;touch-action:none"')}</div>`+
   `<div class="image-triple" style="margin-top:14px">${cell('tf3d-ilpf-1d','理想低通 ILPF · 一维径向剖面 H(D)')}${cell('tf3d-blpf-1d','巴特沃斯低通 BLPF · 一维径向剖面 H(D)')}${cell('tf3d-glpf-1d','高斯低通 GLPF · 一维径向剖面 H(D)')}</div>`+
   `<div class="result-strip" id="tf3d-info"></div>`
  );
  let view={az:-34,el:28};
  const G=39,HALF=.5;
  const evalFn=(kind,d,d0,n)=>kind==='ilpf'?(d<=d0?1:0):kind==='blpf'?1/(1+(d/d0)**(2*n)):Math.exp(-(d*d)/(2*d0*d0));

  function makeProjector(W,H){
   const azR=view.az*Math.PI/180,elR=view.el*Math.PI/180;
   const cosA=Math.cos(azR),sinA=Math.sin(azR),cosE=Math.cos(elR),sinE=Math.sin(elR);
   const scaleXY=Math.min(W,H)*.66,scaleZ=Math.min(W,H)*.38,cy=H*.64;
   return {cosA,sinA,cosE,sinE,proj(u,v,z){
    const rx=u*cosA-v*sinA,ry=u*sinA+v*cosA;
    return [W*.48+rx*scaleXY, cy+ry*sinE*scaleXY-z*cosE*scaleZ, ry];
   }};
  }

  function drawAxesAndInset(ctx,P,W,H,kind,d0,n){
   // u, v, H(u,v) axis arrows matching PPT style
   ctx.strokeStyle='#5d7269';ctx.fillStyle='#3b5249';ctx.lineWidth=1.2;ctx.font='italic 12px Georgia, serif';
   const drawArrow=(x0,y0,x1,y1,lbl,dx,dy)=>{
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
    const ang=Math.atan2(y1-y0,x1-x0),hl=6;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-hl*Math.cos(ang-.45),y1-hl*Math.sin(ang-.45));ctx.lineTo(x1-hl*Math.cos(ang+.45),y1-hl*Math.sin(ang+.45));ctx.closePath();ctx.fill();
    ctx.fillText(lbl,x1+dx,y1+dy);
   };
   const oTop=P.proj(0,0,1.0),aTop=P.proj(0,0,1.18);
   drawArrow(oTop[0],oTop[1],aTop[0],aTop[1],'H(u,v)',-18,-5);
   const u0=P.proj(HALF,0,0),u1=P.proj(HALF+.11,0,0);
   drawArrow(u0[0],u0[1],u1[0],u1[1],'u',4,4);
   const v0=P.proj(0,HALF,0),v1=P.proj(0,HALF+.11,0);
   drawArrow(v0[0],v0[1],v1[0],v1[1],'v',4,4);

   // Top-right 2D top-down grayscale disc inset (matching Slide 61 middle column)
   const S=56,ix=W-S-10,iy=10,im=ctx.createImageData(S,S);
   for(let py=0;py<S;py++)for(let px=0;px<S;px++){
    const uu=(px/(S-1)-.5),vv=(py/(S-1)-.5),dd=Math.hypot(uu,vv);
    const val=Math.round(255*evalFn(kind,dd,d0,n)),k=(py*S+px)*4;
    im.data[k]=im.data[k+1]=im.data[k+2]=val;im.data[k+3]=255;
   }
   const tmp=document.createElement('canvas');tmp.width=tmp.height=S;
   tmp.getContext('2d').putImageData(im,0,0);
   ctx.drawImage(tmp,ix,iy);
   ctx.strokeStyle='#aebdb5';ctx.lineWidth=1;ctx.strokeRect(ix-.5,iy-.5,S+1,S+1);
   ctx.font='10px "Microsoft YaHei", sans-serif';ctx.fillStyle='#5c7067';
   ctx.fillText('二维俯视',ix+7,iy+S+12);
  }

  function drawSmooth3D(canvas,kind,d0,n){
   const W=380,H=270;canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#f9fbf9';ctx.fillRect(0,0,W,H);
   const P=makeProjector(W,H);
   const pts=new Array(G*G),zs=new Float64Array(G*G);
   for(let j=0;j<G;j++)for(let i=0;i<G;i++){
    const u=(i/(G-1)-.5),v=(j/(G-1)-.5),z=evalFn(kind,Math.hypot(u,v),d0,n);
    zs[j*G+i]=z;pts[j*G+i]=P.proj(u,v,z);
   }
   const iStart=P.sinA>=0?0:G-2,iEnd=P.sinA>=0?G-1:-1,iStep=P.sinA>=0?1:-1;
   const jStart=P.cosA>=0?0:G-2,jEnd=P.cosA>=0?G-1:-1,jStep=P.cosA>=0?1:-1;
   ctx.lineWidth=.65;
   for(let j=jStart;j!==jEnd;j+=jStep){
    for(let i=iStart;i!==iEnd;i+=iStep){
     const i00=j*G+i,i10=i00+1,i11=i00+G+1,i01=i00+G;
     const zm=(zs[i00]+zs[i10]+zs[i11]+zs[i01])*.25;
     const rCol=Math.round(186+66*zm),gCol=Math.round(216+36*zm),bCol=Math.round(234+19*zm);
     ctx.fillStyle=`rgb(${rCol},${gCol},${bCol})`;
     ctx.strokeStyle=`rgba(33,108,158,${(.42+.35*zm).toFixed(2)})`;
     ctx.beginPath();
     ctx.moveTo(pts[i00][0],pts[i00][1]);ctx.lineTo(pts[i10][0],pts[i10][1]);
     ctx.lineTo(pts[i11][0],pts[i11][1]);ctx.lineTo(pts[i01][0],pts[i01][1]);
     ctx.closePath();ctx.fill();ctx.stroke();
    }
   }
   // Highlight D = D0 cutoff ring on surface
   const zCut=evalFn(kind,d0,d0,n);
   ctx.strokeStyle='#d96b27';ctx.lineWidth=1.8;ctx.setLineDash([4,3]);
   ctx.beginPath();
   for(let k=0;k<=72;k++){
    const th=2*Math.PI*k/72,p=P.proj(d0*Math.cos(th),d0*Math.sin(th),zCut);
    k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
   }
   ctx.stroke();ctx.setLineDash([]);
   drawAxesAndInset(ctx,P,W,H,kind,d0,n);
  }

  function drawCylinder3D(canvas,d0,n){
   const W=380,H=270;canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#f9fbf9';ctx.fillRect(0,0,W,H);
   const P=makeProjector(W,H);
   // 1. Flat z = 0 Cartesian base mesh
   const pts=new Array(G*G);
   for(let j=0;j<G;j++)for(let i=0;i<G;i++){
    const u=(i/(G-1)-.5),v=(j/(G-1)-.5);pts[j*G+i]=P.proj(u,v,0);
   }
   ctx.fillStyle='rgb(186,216,234)';ctx.strokeStyle='rgba(33,108,158,0.42)';ctx.lineWidth=.65;
   for(let j=0;j<G-1;j++)for(let i=0;i<G-1;i++){
    const i00=j*G+i,i10=i00+1,i11=i00+G+1,i01=i00+G;
    ctx.beginPath();
    ctx.moveTo(pts[i00][0],pts[i00][1]);ctx.lineTo(pts[i10][0],pts[i10][1]);
    ctx.lineTo(pts[i11][0],pts[i11][1]);ctx.lineTo(pts[i01][0],pts[i01][1]);
    ctx.closePath();ctx.fill();ctx.stroke();
   }
   // 2. Crisp geometric cylinder wall (72 facets sorted back-to-front)
   const SEG=72,facets=[];
   for(let k=0;k<SEG;k++){
    const t0=2*Math.PI*k/SEG,t1=2*Math.PI*(k+1)/SEG,tm=(t0+t1)*.5;
    const u0=d0*Math.cos(t0),v0=d0*Math.sin(t0),u1=d0*Math.cos(t1),v1=d0*Math.sin(t1);
    const b0=P.proj(u0,v0,0),b1=P.proj(u1,v1,0),c0=P.proj(u0,v0,1),c1=P.proj(u1,v1,1);
    const depth=d0*(Math.cos(tm)*P.sinA+Math.sin(tm)*P.cosA);
    const light=.5+.5*Math.cos(tm-Math.atan2(P.cosA,P.sinA)+.6);
    facets.push({depth,b0,b1,c0,c1,light});
   }
   facets.sort((a,b)=>a.depth-b.depth);
   ctx.lineWidth=.75;
   for(const f of facets){
    const rc=Math.round(205+45*f.light),gc=Math.round(228+24*f.light),bc=Math.round(240+13*f.light);
    ctx.fillStyle=`rgb(${rc},${gc},${bc})`;
    ctx.strokeStyle='rgba(33,108,158,0.62)';
    ctx.beginPath();
    ctx.moveTo(f.b0[0],f.b0[1]);ctx.lineTo(f.b1[0],f.b1[1]);
    ctx.lineTo(f.c1[0],f.c1[1]);ctx.lineTo(f.c0[0],f.c0[1]);
    ctx.closePath();ctx.fill();ctx.stroke();
   }
   // 3. Flat z = 1 circular top cap + orange cutoff rim
   ctx.fillStyle='rgb(245,250,253)';
   ctx.beginPath();
   for(let k=0;k<=SEG;k++){
    const th=2*Math.PI*k/SEG,p=P.proj(d0*Math.cos(th),d0*Math.sin(th),1);
    k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
   }
   ctx.closePath();ctx.fill();
   // Subtle inner rings/spokes on top cap
   ctx.strokeStyle='rgba(33,108,158,0.35)';ctx.lineWidth=.65;
   for(const rFrac of [.35,.7]){
    ctx.beginPath();
    for(let k=0;k<=48;k++){
     const th=2*Math.PI*k/48,p=P.proj(d0*rFrac*Math.cos(th),d0*rFrac*Math.sin(th),1);
     k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
    }
    ctx.stroke();
   }
   ctx.strokeStyle='#d96b27';ctx.lineWidth=1.8;
   ctx.beginPath();
   for(let k=0;k<=SEG;k++){
    const th=2*Math.PI*k/SEG,p=P.proj(d0*Math.cos(th),d0*Math.sin(th),1);
    k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
   }
   ctx.stroke();
   drawAxesAndInset(ctx,P,W,H,'ilpf',d0,n);
  }

  function drawProfile1D(canvas,kind,d0,n){
   const W=380,H=225,L=44,R=26,T=22,B=32,aw=W-L-R,ah=H-T-B;
   canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
   const DMAX=.5,xOf=d=>L+aw*(d/DMAX),yOf=h=>T+ah*(1-h);

   // Axes
   ctx.strokeStyle='#5a6f66';ctx.fillStyle='#455a51';ctx.lineWidth=1.2;
   ctx.beginPath();ctx.moveTo(L,T-6);ctx.lineTo(L,T+ah);ctx.lineTo(L+aw+6,T+ah);ctx.stroke();
   ctx.font='italic 11.5px Georgia, serif';
   ctx.fillText('H(D)',L-14,T-9);
   ctx.fillText('D(u,v)',L+aw-24,H-6);
   ctx.font='10.5px "Segoe UI", sans-serif';
   ctx.fillText('1.0',L-24,yOf(1)+4);
   ctx.fillText('0',L-14,yOf(0)+4);

   // Reference family curves matching Slide 61
   if(kind==='blpf'){
    for(const refN of [1,2,3,4]){
     if(refN===n)continue;
     ctx.strokeStyle='rgba(38,123,112,0.24)';ctx.lineWidth=1.2;ctx.beginPath();
     for(let s=0;s<=140;s++){const d=DMAX*s/140,x=xOf(d),y=yOf(evalFn('blpf',d,d0,refN));s?ctx.lineTo(x,y):ctx.moveTo(x,y);}
     ctx.stroke();
    }
    ctx.fillStyle='#60736b';ctx.font='10px "Segoe UI", sans-serif';
    ctx.fillText('浅线: n=1..4',L+aw-68,T+12);
   }else if(kind==='glpf'){
    for(const refD of [.09,.16,.24,.32]){
     if(Math.abs(refD-d0)<.015)continue;
     ctx.strokeStyle='rgba(38,123,112,0.22)';ctx.lineWidth=1.2;ctx.beginPath();
     for(let s=0;s<=140;s++){const d=DMAX*s/140,x=xOf(d),y=yOf(evalFn('glpf',d,refD,n));s?ctx.lineTo(x,y):ctx.moveTo(x,y);}
     ctx.stroke();
    }
    ctx.fillStyle='#60736b';ctx.font='10px "Segoe UI", sans-serif';
    ctx.fillText('浅线: 不同 D₀',L+aw-72,T+12);
   }

   // Cutoff dashed guide & special value at D = D0
   const xCut=xOf(d0),hCut=kind==='ilpf'?1:evalFn(kind,d0,d0,n),yCut=yOf(hCut);
   ctx.strokeStyle='#d96b27';ctx.lineWidth=1.1;ctx.setLineDash([4,3]);
   ctx.beginPath();
   ctx.moveTo(xCut,yOf(0));ctx.lineTo(xCut,yCut);
   if(kind!=='ilpf'){ctx.moveTo(L,yCut);ctx.lineTo(xCut,yCut);}
   ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#c45719';ctx.font='10.5px "Segoe UI", sans-serif';
   ctx.fillText('D₀',xCut-6,T+ah+14);
   if(kind==='blpf'){
    ctx.fillText('0.5',L-24,yCut+4);
   }else if(kind==='glpf'){
    ctx.fillText('0.607',L-36,yCut+4);
   }

   // Main active profile curve
   ctx.strokeStyle='#186a8c';ctx.lineWidth=2.3;ctx.beginPath();
   if(kind==='ilpf'){
    ctx.moveTo(xOf(0),yOf(1));ctx.lineTo(xCut,yOf(1));ctx.lineTo(xCut,yOf(0));ctx.lineTo(xOf(DMAX),yOf(0));
   }else{
    for(let s=0;s<=160;s++){const d=DMAX*s/160,x=xOf(d),y=yOf(evalFn(kind,d,d0,n));s?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   }
   ctx.stroke();
   if(kind!=='ilpf'){
    ctx.fillStyle='#d96b27';ctx.beginPath();ctx.arc(xCut,yCut,3.5,0,2*Math.PI);ctx.fill();
   }
  }

  function render3DOnly(){
   const d0=num(r,'tf3d-d0'),n=num(r,'tf3d-n');
   drawCylinder3D(g(r,'tf3d-ilpf-3d'),d0,n);
   drawSmooth3D(g(r,'tf3d-blpf-3d'),'blpf',d0,n);
   drawSmooth3D(g(r,'tf3d-glpf-3d'),'glpf',d0,n);
  }

  function update(){
   const d0=num(r,'tf3d-d0'),n=num(r,'tf3d-n');
   render3DOnly();
   drawProfile1D(g(r,'tf3d-ilpf-1d'),'ilpf',d0,n);
   drawProfile1D(g(r,'tf3d-blpf-1d'),'blpf',d0,n);
   drawProfile1D(g(r,'tf3d-glpf-1d'),'glpf',d0,n);
   g(r,'tf3d-info').textContent=`当前截止频率 D₀ = ${d0.toFixed(2)}，巴特沃斯阶数 n = ${n}，三维视角（方位角 ${Math.round(view.az)}°，仰角 ${Math.round(view.el)}°）｜在 D = D₀ 处：理想低通从 1 垂直跳变到 0；巴特沃斯低通恒过半功率点 H(D₀) = 0.5（n 越大过渡越陡峭，逼近理想圆柱台）；高斯低通平滑衰减至 H(D₀) = e⁻⁰·⁵ ≈ 0.607。`;
   finish(r,[d0,n,view.az,view.el]);
  }

  for(const id of ['tf3d-ilpf-3d','tf3d-blpf-3d','tf3d-glpf-3d']){
   const cv=g(r,id);let drag=false,sx=0,sy=0,saz=0,sel=0;
   cv.addEventListener('pointerdown',e=>{drag=true;sx=e.clientX;sy=e.clientY;saz=view.az;sel=view.el;cv.style.cursor='grabbing';try{cv.setPointerCapture(e.pointerId);}catch{}});
   cv.addEventListener('pointermove',e=>{if(!drag)return;view={az:saz-(e.clientX-sx)*.55,el:Math.max(8,Math.min(82,sel+(e.clientY-sy)*.45))};render3DOnly();g(r,'tf3d-info').textContent=g(r,'tf3d-info').textContent.replace(/三维视角（[^）]+）/,`三维视角（方位角 ${Math.round(view.az)}°，仰角 ${Math.round(view.el)}°）`);});
   const stop=()=>{drag=false;cv.style.cursor='grab';};
   cv.addEventListener('pointerup',stop);cv.addEventListener('pointercancel',stop);
  }
  g(r,'tf3d-reset').onclick=()=>{view={az:-34,el:28};update();};
  onControls(r,update);update();
 };

 initializers['ringing-kernel-lab']=section=>{
  const qCell=(id,lbl)=>`<figure class="figure-stage"><span class="figure-label">${lbl}</span><canvas id="${id}" aria-label="${lbl}" role="img"></canvas></figure>`;
  const r=mount(section,
   `<div class="controls">${range('ring-cut','截止频率 D₀',.03,.35,.01,.12)}</div>`+
   `<div class="image-quad">${qCell('ring-ilpf-1df','理想低通：一维频域 H(u)')}${qCell('ring-ilpf-2df','理想低通：二维频域 H(u,v)')}${qCell('ring-ilpf-1ds','理想低通：一维空间核 h(x)')}${qCell('ring-ilpf-2ds','理想低通：二维空间核 h(x,y)')}</div>`+
   `<div class="image-quad" style="margin-top:14px">${qCell('ring-glpf-1df','高斯低通：一维频域 H(u)')}${qCell('ring-glpf-2df','高斯低通：二维频域 H(u,v)')}${qCell('ring-glpf-1ds','高斯低通：一维空间核 h(x)')}${qCell('ring-glpf-2ds','高斯低通：二维空间核 h(x,y)')}</div>`+
   `<div class="result-strip" id="ring-info"></div>`
  );
  const N=128,freq=(i,n)=>i<n/2?i/n:(i-n)/n;
  function draw1D(canvas,a,xLabel,isFreq){
   const w=320,h=240,l=36,rgt=12,t=16,b=26,aw=w-l-rgt,ah=h-t-b,ctx=canvas.getContext('2d');
   canvas.width=w;canvas.height=h;ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,w,h);
   let m=0;for(const v of a)m=Math.max(m,Math.abs(v));m=m||1;
   const y=isFreq?v=>t+ah*(.94-.86*v):v=>t+ah*(.76-.68*(v/m));
   const x=i=>l+aw*i/(a.length-1),y0=y(0),yPeak=y(isFreq?1:m);
   // Fill positive/negative lobes on spatial kernel to make negative sinc sidelobes obvious
   if(!isFreq){
    for(let i=0;i<a.length-1;i++){
     const v=(a[i]+a[i+1])*.5;
     ctx.fillStyle=v>=0?'rgba(38,123,112,0.16)':'rgba(217,107,39,0.28)';
     ctx.beginPath();ctx.moveTo(x(i),y0);ctx.lineTo(x(i),y(a[i]));ctx.lineTo(x(i+1),y(a[i+1]));ctx.lineTo(x(i+1),y0);ctx.closePath();ctx.fill();
    }
   }
   ctx.strokeStyle='#c5d3ca';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(l,y0);ctx.lineTo(w-rgt,y0);ctx.stroke();
   ctx.strokeStyle='#267b70';ctx.lineWidth=2;ctx.beginPath();a.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)));ctx.stroke();
   ctx.fillStyle='#65756d';ctx.font='10.5px "Segoe UI", sans-serif';
   ctx.fillText(xLabel,w/2-20,h-7);
   ctx.fillText(isFreq?'1.0':m.toPrecision(2),3,yPeak+4);
   ctx.fillText('0',14,y0+4);
  }
  function renderRow(kind,prefix,cut){
   const h1=new Float64Array(N);
   for(let k=0;k<N;k++){const d=Math.abs(freq(k,N));h1[k]=kind==='ideal'?Number(d<=cut):Math.exp(-d*d/(2*cut*cut));}
   const cFreq1=Float64Array.from({length:N},(_,i)=>h1[(i+N/2)%N]);
   const k1=X.dft(h1,null,true).re,cSpace1=Float64Array.from({length:N},(_,i)=>k1[(i+N/2)%N]);
   draw1D(g(r,`${prefix}-1df`),cFreq1,'频率 u',true);
   draw1D(g(r,`${prefix}-1ds`),cSpace1,'空间 x',false);
   const re=new Float64Array(N*N),im=new Float64Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const d=Math.hypot(freq(x,N),freq(y,N));re[y*N+x]=kind==='ideal'?Number(d<=cut):Math.exp(-d*d/(2*cut*cut));}
   const h2=Float64Array.from(re),cFreq2=new Float64Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++)cFreq2[y*N+x]=h2[((y+N/2)%N)*N+(x+N/2)%N]*255;
   paint(g(r,`${prefix}-2df`),cFreq2,N,N);
   X.fft2(re,im,N,true);
   const cSpace2=new Float64Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++)cSpace2[y*N+x]=re[((y+N/2)%N)*N+(x+N/2)%N];
   paint(g(r,`${prefix}-2ds`),signed(cSpace2),N,N);
   const minVal=Math.min(...cSpace1);
   return {cSpace2,minVal,peak:cSpace1[N/2]};
  }
  function update(){
   const cut=num(r,'ring-cut');
   const ilpf=renderRow('ideal','ring-ilpf',cut);
   const glpf=renderRow('gaussian','ring-glpf',cut);
   g(r,'ring-info').textContent=`截止频率 D₀ = ${cut.toFixed(2)}｜上行理想低通：一维空间核出现显著负旁瓣（橙色区域最低达 ${ilpf.minVal.toPrecision(3)}），二维空间核呈明暗交替的同心波纹环（以中灰 128 表示 0）；下行高斯低通：空间核全程非负（最低值 ≥ 0），二维空间核为干净平滑的单峰亮斑，因此不产生振铃。`;
   finish(r,ilpf.cSpace2);
  }
  onControls(r,update);update();
 };

 initializers['noise-lab']=async section=>{
  const im=await imageData('sp-building-gray',256);
  const W=im.w,H=im.h,N=W*H;
  // Pre-generate reproducible standard uniform & normal random arrays so slider dragging is smooth & deterministic
  let seed=20261220;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return ((seed>>>0)+0.5)/4294967296;};
  const u1=new Float64Array(N),u2=new Float64Array(N),zNorm=new Float64Array(N);
  for(let i=0;i<N;i++){
   const a=rnd(),b=rnd();
   u1[i]=a;u2[i]=b;
   zNorm[i]=Math.sqrt(-2*Math.log(a))*Math.cos(2*Math.PI*b);
  }

  const r=mount(section,
   `<div class="controls" style="align-items:flex-end;gap:12px">${
    select('noise-kind','叠加噪声类型',[
     ['gaussian','高斯噪声（对称钟形）'],
     ['uniform','均匀噪声（平顶矩形）'],
     ['rayleigh','瑞利噪声（右偏单峰、均值右移）'],
     ['exponential','指数噪声（单侧指数衰减）'],
     ['salt','单极盐噪声（255 端单尖刺）'],
     ['pepper','单极椒噪声（0 端单尖刺）'],
     ['saltpepper','双极椒盐噪声（0 与 255 双端尖刺）']
    ],'gaussian')
   }${
    range('noise-level','噪声强度档位',4,32,2,16)
   }<div style="display:flex;flex-direction:row;gap:6px;align-items:center;flex-wrap:nowrap">`+
    `<button type="button" id="nl-roi-sky" class="primary" style="white-space:nowrap">平坦天空区</button>`+
    `<button type="button" id="nl-roi-edge" style="white-space:nowrap">跨边缘阳台区</button>`+
   `</div></div>`+
   `<div class="image-pair">${
    figure('noise-image','含噪真实建筑照片（在图上按住鼠标拖拽可框选任意小矩形）','右上天空原本灰度平坦（均值约 114），下方阳台含剧烈明暗边缘。')
   }${
    figure('noise-hist-cv','所选矩形区域的灰度直方图（0–255，右上角附选区放大图）','平坦选区的直方图直接反映噪声概率分布 p(z)，跨边缘选区则混入景物跳变。')
   }</div><div class="result-strip" id="noise-info" aria-live="polite"></div>`
  );

  // Default ROI: clean flat mid-gray sky in upper-right of sp-building-gray
  const skyBox={x:Math.round(W*0.66),y:Math.round(H*0.05),w:Math.round(W*0.28),h:Math.round(H*0.22)};
  const edgeBox={x:Math.round(W*0.26),y:Math.round(H*0.34),w:Math.round(W*0.32),h:Math.round(H*0.26)};
  let roi={...skyBox};

  const imgCv=g(r,'noise-image'),histCv=g(r,'noise-hist-cv');
  imgCv.classList.add('clickable');

  function synthesizeNoisy(kind,lvl){
   const out=new Float64Array(N),eta=new Float64Array(N);
   for(let i=0;i<N;i++){
    const f=im.gray[i];
    let v=f,e=0;
    if(kind==='gaussian'){
     e=lvl*zNorm[i];v=f+e;
    }else if(kind==='uniform'){
     const half=Math.sqrt(3)*lvl; // matching std ≈ lvl
     e=(u1[i]*2-1)*half;v=f+e;
    }else if(kind==='rayleigh'){
     // Rayleigh with scale sqrt(b), std = sqrt(b*(4-pi)/4) ≈ lvl => sqrt(b) = lvl / sqrt(1 - pi/4)
     const sb=lvl/Math.sqrt(1-Math.PI/4);
     e=sb*Math.sqrt(-Math.log(u1[i]));v=f+e;
    }else if(kind==='exponential'){
     // Exponential with mean = std = lvl
     e=-lvl*Math.log(u1[i]);v=f+e;
    }else if(kind==='salt'){
     const p=lvl*0.008; // 4..32 -> 3.2%..25.6%
     if(u1[i]<p){v=255;e=255-f;}
    }else if(kind==='pepper'){
     const p=lvl*0.008;
     if(u1[i]<p){v=0;e=-f;}
    }else{
     const p=lvl*0.008;
     if(u1[i]<p*0.5){v=0;e=-f;}
     else if(u1[i]<p){v=255;e=255-f;}
    }
    out[i]=C.clamp(v,0,255);
    eta[i]=out[i]-f;
   }
   return {out,eta};
  }

  function update(){
   const kind=value(r,'noise-kind'),lvl=num(r,'noise-level');
   const lblNode=r.querySelector('label[for="noise-level"]');
   if(lblNode){
    const isImp=(kind==='salt'||kind==='pepper'||kind==='saltpepper');
    const txt=isImp?`脉冲污染比例 (${Math.round(lvl*0.8)}%)`:`噪声尺度 / 标准差 σ`;
    lblNode.childNodes[0].nodeValue=txt;
   }
   const {out,eta}=synthesizeNoisy(kind,lvl);

   // 1. Paint noisy image + amber sampling rectangle
   paint(imgCv,out,W,H);
   const ic=imgCv.getContext('2d');
   ic.save();
   ic.strokeStyle='#ffb703';ic.lineWidth=2.2;
   ic.strokeRect(roi.x+0.5,roi.y+0.5,roi.w,roi.h);
   ic.fillStyle='rgba(255, 183, 3, 0.14)';
   ic.fillRect(roi.x,roi.y,roi.w,roi.h);
   // Corner handles
   ic.fillStyle='#ffb703';
   for(const [cx,cy] of [[roi.x,roi.y],[roi.x+roi.w,roi.y],[roi.x,roi.y+roi.h],[roi.x+roi.w,roi.y+roi.h]]){
    ic.fillRect(cx-2.5,cy-2.5,5,5);
   }
   ic.restore();

   // 2. Collect ROI statistics on observed patch, clean patch, and injected noise
   const bins=new Uint32Array(256);
   let cnt=0,sObs=0,sObs2=0,sClean=0,sClean2=0,sEta=0,sEta2=0;
   const patchBuf=new Uint8ClampedArray(roi.w*roi.h*4);
   for(let dy=0;dy<roi.h;dy++){
    const yy=roi.y+dy;
    for(let dx=0;dx<roi.w;dx++){
     const xx=roi.x+dx,idx=yy*W+xx;
     const gv=out[idx],fv=im.gray[idx],ev=eta[idx];
     const b=C.clamp(Math.round(gv),0,255);
     bins[b]++;cnt++;
     sObs+=gv;sObs2+=gv*gv;
     sClean+=fv;sClean2+=fv*fv;
     sEta+=ev;sEta2+=ev*ev;
     const p=(dy*roi.w+dx)*4;
     patchBuf[p]=patchBuf[p+1]=patchBuf[p+2]=b;patchBuf[p+3]=255;
    }
   }
   const muObs=sObs/cnt,varObs=Math.max(0,sObs2/cnt-muObs*muObs),stdObs=Math.sqrt(varObs);
   const muClean=sClean/cnt,varClean=Math.max(0,sClean2/cnt-muClean*muClean);
   const muEta=sEta/cnt,varEta=Math.max(0,sEta2/cnt-muEta*muEta),stdEta=Math.sqrt(varEta);

   // 3. Render clean Histogram + ROI zoomed inset on histCv
   const CW=340,CH=Math.max(240,Math.round(340*H/W));
   histCv.width=CW;histCv.height=CH;
   const hc=histCv.getContext('2d');
   hc.fillStyle='#fbfcfa';hc.fillRect(0,0,CW,CH);
   const padL=36,padR=14,padT=24,padB=32;
   const pw=CW-padL-padR,ph=CH-padT-padB;

   let maxBin=1;
   for(let b=0;b<256;b++)if(bins[b]>maxBin)maxBin=bins[b];

   // Grid lines
   hc.strokeStyle='#e6eeea';hc.lineWidth=1;
   for(let k=1;k<=3;k++){
    const gy=padT+ph*(1-k/4);
    hc.beginPath();hc.moveTo(padL,gy);hc.lineTo(padL+pw,gy);hc.stroke();
   }

   // Mean ± 1 std shaded band
   const xLo=padL+C.clamp((muObs-stdObs)/255,0,1)*pw;
   const xHi=padL+C.clamp((muObs+stdObs)/255,0,1)*pw;
   hc.fillStyle='rgba(23, 109, 103, 0.08)';
   hc.fillRect(xLo,padT,Math.max(1,xHi-xLo),ph);

   // Histogram bars (0..255)
   const barW=Math.max(1.15,pw/256);
   for(let b=0;b<256;b++){
    if(!bins[b])continue;
    const bh=(bins[b]/maxBin)*(ph-8);
    const bx=padL+(b/255)*pw;
    hc.fillStyle=(b===0||b===255)?'#c95b2b':'#176d67';
    hc.fillRect(bx-barW*0.5,padT+ph-bh,barW,bh);
   }

   // Sample mean dashed line
   const xMu=padL+C.clamp(muObs/255,0,1)*pw;
   hc.strokeStyle='#d95f30';hc.lineWidth=1.6;hc.setLineDash([4,3]);
   hc.beginPath();hc.moveTo(xMu,padT+4);hc.lineTo(xMu,padT+ph);hc.stroke();
   hc.setLineDash([]);

   // Axes & ticks
   hc.strokeStyle='#526861';hc.lineWidth=1.3;
   hc.beginPath();hc.moveTo(padL,padT);hc.lineTo(padL,padT+ph);hc.lineTo(padL+pw,padT+ph);hc.stroke();
   hc.fillStyle='#4e625b';hc.font='10px Segoe UI, Microsoft YaHei, sans-serif';hc.textAlign='center';
   for(const tk of [0,64,128,192,255]){
    const tx=padL+(tk/255)*pw;
    hc.beginPath();hc.moveTo(tx,padT+ph);hc.lineTo(tx,padT+ph+4);hc.stroke();
    hc.fillText(String(tk),tx,padT+ph+15);
   }
   hc.fillText('像素灰度值 z (0–255)',padL+pw/2,CH-4);
   hc.textAlign='left';hc.font='600 10.5px Microsoft YaHei, Segoe UI, sans-serif';hc.fillStyle='#1c3039';
   hc.fillText(`选区样本数 N = ${cnt} ｜ 橙虚线 μ̂ = ${muObs.toFixed(1)}`,padL,15);

   // Top-right zoomed ROI patch thumbnail inset
   const iw=58,ih=Math.max(36,Math.min(64,Math.round(58*roi.h/roi.w)));
   const ix=CW-padR-iw-4,iy=padT+4;
   const tmp=document.createElement('canvas');tmp.width=roi.w;tmp.height=roi.h;
   tmp.getContext('2d').putImageData(new ImageData(patchBuf,roi.w,roi.h),0,0);
   hc.save();
   hc.imageSmoothingEnabled=false;
   hc.fillStyle='#fff';hc.fillRect(ix-2,iy-2,iw+4,ih+16);
   hc.strokeStyle='#ffb703';hc.lineWidth=1.6;hc.strokeRect(ix-2,iy-2,iw+4,ih+16);
   hc.drawImage(tmp,ix,iy,iw,ih);
   hc.fillStyle='#5c4710';hc.font='600 9.5px Microsoft YaHei, sans-serif';hc.textAlign='center';
   hc.fillText('选区放大',ix+iw/2,iy+ih+11);
   hc.restore();

   const isFlat=varClean<45;
   const verdict=isFlat
    ?`✓ <strong>平坦区估计可靠</strong>：该选区原图背景方差仅 <code>${varClean.toFixed(1)}</code>，直方图清晰显露噪声本身的分布轮廓，估计方差 <strong>${varObs.toFixed(1)}</strong> 与真实噪声方差 <strong>${varEta.toFixed(1)}</strong> 高度接近！`
    :`⚠ <strong>选区混入景物结构</strong>：该选区原图自身方差高达 <code>${varClean.toFixed(1)}</code>，阳台明暗边界掩盖了噪声分布形状，并使估计方差虚高至 <strong>${varObs.toFixed(1)}</strong>（真实噪声方差仅 <strong>${varEta.toFixed(1)}</strong>）。`;
   g(r,'noise-info').innerHTML=
    `选区 <code>[${roi.x}, ${roi.y}, ${roi.w}×${roi.h}]</code>：观测均值 $\\hat{\\mu}_S=$<strong>${muObs.toFixed(1)}</strong>，`+
    `估计标准差 $\\hat{\\sigma}_S=$<strong>${stdObs.toFixed(1)}</strong>（方差 <strong>${varObs.toFixed(1)}</strong>）｜`+
    `真实噪声标准差 $\\sigma_\\eta=$<code>${stdEta.toFixed(1)}</code>。<br>${verdict}`;
   if(window.renderMathInElement)window.renderMathInElement(g(r,'noise-info'),{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
   finish(r,out);
  }

  // Interactive mouse drag to draw or move a rectangular ROI on imgCv
  let dragging=false,sx=0,sy=0;
  function toImgCoords(e){
   const b=imgCv.getBoundingClientRect();
   const scale=Math.min(b.width/W,b.height/H);
   const ox=(b.width-scale*W)/2,oy=(b.height-scale*H)/2;
   return [
    C.clamp(Math.round((e.clientX-b.left-ox)/scale),0,W-1),
    C.clamp(Math.round((e.clientY-b.top-oy)/scale),0,H-1)
   ];
  }
  imgCv.onpointerdown=e=>{
   dragging=true;imgCv.setPointerCapture(e.pointerId);
   [sx,sy]=toImgCoords(e);
  };
  imgCv.onpointermove=e=>{
   if(!dragging)return;
   const [cx,cy]=toImgCoords(e);
   const x0=Math.min(sx,cx),y0=Math.min(sy,cy);
   const w=Math.max(16,Math.abs(cx-sx)),h=Math.max(16,Math.abs(cy-sy));
   roi={x:C.clamp(x0,0,W-w),y:C.clamp(y0,0,H-h),w:Math.min(w,W),h:Math.min(h,H)};
   update();
  };
  imgCv.onpointerup=e=>{
   if(!dragging)return;
   dragging=false;
   const [cx,cy]=toImgCoords(e);
   // If simple click without drag, center a 56x48 box at click position
   if(Math.hypot(cx-sx,cy-sy)<6){
    const bw=56,bh=48;
    roi={x:C.clamp(cx-Math.floor(bw/2),0,W-bw),y:C.clamp(cy-Math.floor(bh/2),0,H-bh),w:bw,h:bh};
    update();
   }
  };
  imgCv.onpointercancel=()=>{dragging=false;};

  g(r,'nl-roi-sky').onclick=()=>{roi={...skyBox};g(r,'nl-roi-sky').classList.add('primary');g(r,'nl-roi-edge').classList.remove('primary');update();};
  g(r,'nl-roi-edge').onclick=()=>{roi={...edgeBox};g(r,'nl-roi-edge').classList.add('primary');g(r,'nl-roi-sky').classList.remove('primary');update();};
  onControls(r,update);ranges(r);update();
 };

initializers['degradation-lab']=async section=>{
  const r=mount(section,`<div class="controls">${range('degrade-length','位移长度（像素）',0,20,1,0)}${range('degrade-angle','位移方向（度）',-90,90,5,0)}</div><div class="image-triple">${figure('degrade-in','清晰原图')}${figure('degrade-kernel','21×21 退化核')}${figure('degrade-out','卷积后的退化图像')}</div><div class="source-credit" id="degrade-credit"></div><div class="result-strip" id="degrade-info"></div>`),im=await imageData('C5-049-05',320);
  function update(){const length=num(r,'degrade-length'),angle=num(r,'degrade-angle'),kernel=X.motionKernel(21,length,angle),out=X.motionBlur(im.gray,im.w,im.h,length,angle,21),view=Float64Array.from(kernel,v=>v*255/(Math.max(...kernel)||1));paint(g(r,'degrade-in'),im.gray,im.w,im.h);paint(g(r,'degrade-kernel'),view,21,21);paint(g(r,'degrade-out'),out,im.w,im.h);g(r,'degrade-credit').textContent=credit(im);g(r,'degrade-info').textContent=length===0?`位移长度为 0：21×21 核的中心系数为 1，其余系数为 0，因此输出与原图相同。`:`21×21 核包含 ${kernel.filter(v=>v>0).length} 个非零采样点；长度 ${length}，方向 ${angle}°。核系数和为 1，使用对称边界完成空间域卷积。`;finish(r,out);}onControls(r,update);update();
 };

 initializers['noise-filter-lab']=async section=>{
  const r=mount(section,
   `<div class="controls" style="margin-bottom:14px">${
    select('noise-filter-source','含噪测试图',[
     ['C5-023-01','含高斯随机噪声的人像'],
     ['board','含椒盐噪声的电路板'],
     ['ch3-2-circuit-salt','含盐噪声的电路板'],
     ['ch3-2-circuit-pepper','含椒噪声的电路板'],
     ['cat','含混合随机噪声的猫咪照片']
    ],'C5-023-01')
   }${
    select('noise-filter-size','窗口大小',[['3','3×3'],['5','5×5'],['7','7×7']],'3')
   }</div>`+
   `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end;margin-bottom:14px">`+
    figure('nf-in','含噪输入原图（点击选取窗口）')+
    figure('nf-box','① 盒式滤波（算术均值）')+
    figure('nf-gauss','② 高斯滤波')+
    figure('nf-median','③ 中值滤波')+
    `<div aria-hidden="true"></div>`+
    figure('nf-min','④ 最小值滤波')+
    figure('nf-max','⑤ 最大值滤波')+
    `<div style="display:flex;flex-direction:column;gap:6px;min-width:0">`+
     `<div style="background:#f4f7f3;border:1px solid #d5e0da;border-radius:5px;padding:5px 9px">`+
      `<label for="nf-trim-d" style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:600;color:#1d4e49;margin-bottom:2px">`+
       `<span>剪除极值总数 d</span><output id="nf-trim-d-val">2</output>`+
      `</label>`+
      `<input id="nf-trim-d" type="range" min="0" max="8" step="2" value="2" style="width:100%;margin:0">`+
     `</div>`+
     figure('nf-alpha','⑥ 修正阿尔法均值滤波')+
    `</div>`+
   `</div>`+
   `<div class="source-credit" id="noise-filter-credit"></div>`+
   `<div class="calc" id="noise-filter-calc"></div>`+
   `<div class="result-strip" id="noise-filter-info"></div>`
  );
  const panelIds=['nf-in','nf-box','nf-gauss','nf-median','nf-min','nf-max','nf-alpha'];
  let curKey='',curSize=0,im=null,point=null,cache=null,sortedWins=null,serial=0;

  function computeAlpha(d,m){
   const half=d>>1,keep=m-d,N=im.w*im.h,out=new Float64Array(N);
   for(let idx=0;idx<N;idx++){
    let sum=0;const base=idx*m;
    for(let k=half;k<m-half;k++)sum+=sortedWins[base+k];
    out[idx]=sum/keep;
   }
   return out;
  }

  function precomputeAll(n){
   const {gray,w,h}=im,N=w*h,m=n*n,rr=(n-1)/2,sigma=n/3;
   const box=C.smooth(gray,w,h,'mean',n);
   const gauss=C.smooth(gray,w,h,'gaussian',n,sigma);
   const median=new Float64Array(N),minArr=new Float64Array(N),maxArr=new Float64Array(N);
   sortedWins=new Float32Array(N*m);
   const win=new Float64Array(m);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let t=0;
    for(let j=-rr;j<=rr;j++)for(let i=-rr;i<=rr;i++)win[t++]=C.sample(gray,w,h,x+i,y+j);
    win.sort((a,b)=>a-b);
    const idx=y*w+x,base=idx*m;
    for(let k=0;k<m;k++)sortedWins[base+k]=win[k];
    minArr[idx]=win[0];
    maxArr[idx]=win[m-1];
    median[idx]=win[(m-1)>>1];
   }
   cache={box,gauss,median,min:minArr,max:maxArr,sigma};
  }

  function syncTrimSlider(n,resetDefault){
   const slider=g(r,'nf-trim-d'),maxD=n*n-1,defD=n<=3?2:n<=5?6:12;
   slider.max=String(maxD);
   let d=resetDefault?defD:Number(slider.value);
   if(d>maxD)d=maxD;
   if(d%2!==0)d-=1;
   slider.value=String(Math.max(0,d));
  }

  async function update(){
   const run=++serial,key=value(r,'noise-filter-source'),n=num(r,'noise-filter-size');
   const loaded=await imageData(key,260);
   if(run!==serial)return;
   const sizeChanged=n!==curSize,imgChanged=key!==curKey||loaded!==im;
   if(imgChanged){
    curKey=key;im=loaded;
    point={x:Math.floor(im.w*.5),y:Math.floor(im.h*.5)};
    panelIds.forEach(id=>{
     const cv=g(r,id);cv.classList.add('clickable');
     pixelClick(cv,im,(x,y)=>{point={x,y};renderCurrent();});
    });
   }
   if(sizeChanged)syncTrimSlider(n,true);
   if(imgChanged||sizeChanged){curSize=n;precomputeAll(n);}
   renderCurrent();
  }

  function renderCurrent(){
   if(!im||!cache)return;
   const n=curSize,m=n*n,d=Number(g(r,'nf-trim-d').value),half=d>>1,keep=m-d;
   g(r,'nf-trim-d-val').textContent=`${d}（首尾各去 ${half} 个）`;
   const alpha=computeAlpha(d,m),idx=point.y*im.w+point.x;
   paint(g(r,'nf-in'),im.gray,im.w,im.h,point);
   paint(g(r,'nf-box'),cache.box,im.w,im.h,point);
   paint(g(r,'nf-gauss'),cache.gauss,im.w,im.h,point);
   paint(g(r,'nf-median'),cache.median,im.w,im.h,point);
   paint(g(r,'nf-min'),cache.min,im.w,im.h,point);
   paint(g(r,'nf-max'),cache.max,im.w,im.h,point);
   paint(g(r,'nf-alpha'),alpha,im.w,im.h,point);
   g(r,'noise-filter-credit').textContent=credit(im);
   const base=idx*m,win=Array.from({length:m},(_,k)=>sortedWins[base+k]);
   const trimmedL=win.slice(0,half).map(v=>Math.round(v)).join('、');
   const keptM=win.slice(half,m-half).map(v=>Math.round(v)).join('、');
   const trimmedR=win.slice(m-half).map(v=>Math.round(v)).join('、');
   g(r,'noise-filter-calc').textContent=
    `选中像素（列 ${point.x}，行 ${point.y}）的 ${n}×${n} 窗口排序结果（共 ${m} 个样本）：`+
    (half>0?`[剪除低端 ${trimmedL}] ｜ 保留中间 ${keep} 个：${keptM} ｜ [剪除高端 ${trimmedR}]`:`全部保留：${keptM}`)+
    `  ⇒  修正阿尔法均值 (d=${d}) = ${alpha[idx].toFixed(1)}（当 d=0 时退化为盒式均值，当 d=${m-1} 时退化为中值）。`;
   g(r,'noise-filter-info').textContent=
    `当前位置各方法输出对比 —— 输入原值：${im.gray[idx].toFixed(1)} ｜ ① 盒式：${cache.box[idx].toFixed(1)} ｜ ② 高斯 (σ=${cache.sigma.toFixed(2)})：${cache.gauss[idx].toFixed(1)} ｜ ③ 中值：${cache.median[idx].toFixed(1)} ｜ ④ 最小值：${cache.min[idx].toFixed(1)} ｜ ⑤ 最大值：${cache.max[idx].toFixed(1)} ｜ ⑥ 修正阿尔法均值：${alpha[idx].toFixed(1)}。`;
   finish(r,alpha);
  }

  g(r,'noise-filter-source').onchange=update;
  g(r,'noise-filter-size').onchange=update;
  g(r,'nf-trim-d').oninput=renderCurrent;
  await update();
 };

initializers['restoration-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('restore-length','假定运动长度 L（像素）',1,25,1,8)}${range('restore-angle','运动方向 θ（度）',-90,90,5,35)}${range('restore-logk','维纳参数 log₁₀ K',-5,0,.25,-2)}</div><div class="image-pair">${figure('restore-in','运动模糊原图')}${figure('restore-out','维纳滤波复原结果')}</div><div class="source-credit" id="restore-credit"></div><div class="result-strip" id="restore-info"></div>`),im=await imageData('C5-076-00',256),s=X.spectrum(im.gray,im.w,im.h,true);
 function update(){const logK=num(r,'restore-logk'),K=10**logK,L=num(r,'restore-length'),ang=num(r,'restore-angle'),out=X.restore(s,L,ang,K,'wiener');paint(g(r,'restore-in'),im.gray,im.w,im.h);paint(g(r,'restore-out'),out,im.w,im.h);g(r,'restore-credit').textContent=credit(im);g(r,'restore-info').textContent=`维纳滤波：假定运动长度 L = ${L} 像素，方向 θ = ${ang}°，K = 10^(${logK}) = ${K.toPrecision(3)}。运动核采用居中的离散线段近似（系数和为 1，正角向右下），补零至 ${s.n}×${s.n} 计算，显示时截断 ${out.reduce((n,v)=>n+(v<0||v>255),0)} 个越界像素。`;finish(r,out);}onControls(r,update);update();};

 initializers['color-mix-lab']=section=>{
  const r=mount(section,`<div class="controls">${select('mix-model','模型',[['rgb','RGB 加色'],['cmy','CMY 减色']],'rgb')}${range('mix-1','R / C',0,1,.01,.8)}${range('mix-2','G / M',0,1,.01,.2)}${range('mix-3','B / Y',0,1,.01,.1)}</div><div class="image-pair"><figure class="figure-stage"><span class="figure-label">当前混合色</span><div id="mix-swatch" style="height:220px;border-radius:12px;border:1px solid #d4ded6"></div><figcaption id="mix-caption"></figcaption></figure><figure class="figure-stage"><span class="figure-label">RGB 颜色立方体</span><img id="mix-reference" alt="RGB 颜色立方体与顶点"><figcaption>RGB 立方体顶点：原点为黑，(1,1,1) 为白，其余顶点对应红、绿、蓝与青、品红、黄。</figcaption></figure></div><div class="result-strip" id="mix-info"></div>`);g(r,'mix-reference').src=BOOK_ASSETS['C6-026-00'].src;
  function update(){const model=value(r,'mix-model'),a=num(r,'mix-1'),b=num(r,'mix-2'),c=num(r,'mix-3'),rgb=model==='rgb'?[a,b,c]:[1-a,1-b,1-c],hex='#'+rgb.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');g(r,'mix-swatch').style.background=hex;g(r,'mix-caption').textContent=`RGB=(${rgb.map(v=>Math.round(v*255)).join(', ')}) · ${hex}`;g(r,'mix-info').textContent=model==='rgb'?`无光为黑；三个发光分量叠加，数值越大通常越亮。当前 R/G/B = ${a.toFixed(2)}、${b.toFixed(2)}、${c.toFixed(2)}。`:`CMY 表示吸收量，C/M/Y = ${a.toFixed(2)}、${b.toFixed(2)}、${c.toFixed(2)}；理想互补关系为 RGB=(1−C,1−M,1−Y)。`;finish(r,rgb);}onControls(r,update);update();
 };

 initializers['hsv-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('hsv-source','输入图像',[['C6-055-00','彩色金鱼图'],['ch6-hsv-macaws','柯达标准图：双鹦鹉（kodim23）'],['ch6-hsv-balloon','彩虹热气球与蓝天雪景']],'C6-055-00')}${range('hsv-h','色相偏移（度）',-180,180,5,0)}${range('hsv-s','饱和度倍数',0,2,.05,1)}${range('hsv-v','明度 V 倍数',0,2,.05,1)}</div><div class="image-pair">${figure('hsv-in','输入彩色原图（点击读取像素颜色）')}${figure('hsv-out','HSV 调整后结果')}</div><div class="source-credit" id="hsv-credit"></div><div class="result-strip" id="hsv-info"></div>`);
 let im=null,p={x:0,y:0},serial=0;
 function update(){
  if(!im)return;
  p={x:Math.min(im.w-1,Math.max(0,p.x)),y:Math.min(im.h-1,Math.max(0,p.y))};
  const out=X.color(im.rgb,num(r,'hsv-h')/360,num(r,'hsv-s'),num(r,'hsv-v'));
  paint(g(r,'hsv-in'),im.rgb,im.w,im.h,p,true);
  paint(g(r,'hsv-out'),out,im.w,im.h,p,true);
  const i=(p.y*im.w+p.x)*4,[h,s,v]=X.rgbToHsv(...im.rgb.slice(i,i+3));
  const key=value(r,'hsv-source'),meta=window.BOOK_ASSETS&&window.BOOK_ASSETS[key];
  const creditEl=g(r,'hsv-credit');
  if(meta&&meta.source_url)creditEl.innerHTML=`图像来源：<a href="${meta.source_url}" target="_blank" rel="noopener">${meta.source_name||'Wikimedia Commons'}</a>`;
  else creditEl.textContent=credit(im);
  g(r,'hsv-info').textContent=`选中列 ${p.x}，行 ${p.y}：原图 RGB=(${Array.from(im.rgb.slice(i,i+3)).join(', ')})；H=${s?fmt(h*360,1)+'°':'无定义（显示约定为 0）'}，S=${fmt(s)}，V=${fmt(v)}。S、V 调整后截断到 [0, 1]，H 按圆周循环取值。`;
  finish(r,out);
 }
 async function loadImg(){
  const run=++serial,key=value(r,'hsv-source'),loaded=await imageData(key,420);
  if(run!==serial)return;
  im=loaded;
  p={x:Math.floor(im.w*.5),y:Math.floor(im.h*.5)};
  update();
 }
 g(r,'hsv-in').classList.add('clickable');
 pixelClick(g(r,'hsv-in'),{get w(){return im?im.w:1;},get h(){return im?im.h:1;}},(x,y)=>{p={x,y};update();});
 onControls(r,update);
 g(r,'hsv-source').addEventListener('change',loadImg);
 await loadImg();
 };

 initializers['color-processing-lab']=async section=>{
  const r=mount(section,`<div class="controls">${select('color-process-op','实验项目',[['blur','均值模糊（5×5 平滑）'],['sharpen','拉普拉斯锐化（8-邻域核）'],['scale13','线性提亮（数值 × 1.3）'],['histeq','直方图均衡化']],'histeq')}</div><div class="image-triple">${figure('color-process-in','原始彩色图像')}${figure('color-process-rgb','RGB 三通道分别处理')}${figure('color-process-hsv','仅对 HSV 的 V 通道处理')}</div><div class="source-credit" id="color-process-credit"></div><div class="result-strip" id="color-process-info"></div>`),im=await imageData('C6-100-00',360);
  const {w,h}=im,N=w*h;
  const chs=[0,1,2].map(c=>Float64Array.from({length:N},(_,i)=>im.rgb[i*4+c]));
  const H0=new Float64Array(N),S0=new Float64Array(N),V255=new Float64Array(N);
  for(let i=0;i<N;i++){const [hh,ss,vv]=X.rgbToHsv(im.rgb[i*4],im.rgb[i*4+1],im.rgb[i*4+2]);H0[i]=hh;S0[i]=ss;V255[i]=vv*255;}
  const packRgb=(rA,gA,bA)=>{const out=new Uint8ClampedArray(N*4);for(let i=0;i<N;i++){out[i*4]=Math.round(C.clamp(rA[i],0,255));out[i*4+1]=Math.round(C.clamp(gA[i],0,255));out[i*4+2]=Math.round(C.clamp(bA[i],0,255));out[i*4+3]=255;}return out;};
  const packV=vArr=>{const out=new Uint8ClampedArray(N*4);for(let i=0;i<N;i++){const nv=C.clamp(vArr[i]/255,0,1),p=X.hsvToRgb(H0[i],S0[i],nv);out[i*4]=Math.round(p[0]);out[i*4+1]=Math.round(p[1]);out[i*4+2]=Math.round(p[2]);out[i*4+3]=255;}return out;};
  const cache={};
  function getPair(op){
   if(cache[op])return cache[op];
   let outRgb,outHsv,desc;
   if(op==='blur'){
    outRgb=packRgb(...chs.map(a=>C.smooth(a,w,h,'mean',5)));
    outHsv=packV(C.smooth(V255,w,h,'mean',5));
    desc='5×5 均值平滑：线性局部加权基本维持了各处的 R:G:B 比例，逐通道与仅平滑 V 通道视觉上几乎难以区分。';
   }else if(op==='sharpen'){
    outRgb=packRgb(...chs.map(a=>C.sharpen(a,w,h,true,1).values));
    outHsv=packV(C.sharpen(V255,w,h,true,1).values);
    desc='8-邻域拉普拉斯锐化（f − ∇²f）：三通道套用同一线性差分算子，除极少数高光/暗部截断边缘外，两幅结果高度接近。';
   }else if(op==='scale13'){
    outRgb=packRgb(...chs.map(a=>Float64Array.from(a,v=>v*1.3)));
    outHsv=packV(Float64Array.from(V255,v=>v*1.3));
    desc='数值整体乘以 1.3：在未超出 255 的 95% 像素上两者严格相等，仅在高光云层截断处有极其轻微的饱和度差异。';
   }else{
    outRgb=packRgb(...chs.map(a=>C.equalize(a).values));
    outHsv=packV(C.equalize(V255).values);
    desc='直方图均衡化（唯一显著偏色项）：R、G、B 各自的灰度分布迥异，逐通道生成三条完全不同的非线性映射曲线扭曲了通道比例（云层泛黄、草地阴影发紫蓝），而仅均衡 V 通道则自然保留了原画色相！';
   }
   let diffSum=0;
   for(let i=0;i<N;i++)diffSum+=Math.hypot(outRgb[i*4]-outHsv[i*4],outRgb[i*4+1]-outHsv[i*4+1],outRgb[i*4+2]-outHsv[i*4+2]);
   return (cache[op]={outRgb,outHsv,mad:diffSum/N,desc});
  }
  function update(){
   const op=value(r,'color-process-op'),res=getPair(op);
   paint(g(r,'color-process-in'),im.rgb,w,h,null,true);
   paint(g(r,'color-process-rgb'),res.outRgb,w,h,null,true);
   paint(g(r,'color-process-hsv'),res.outHsv,w,h,null,true);
   g(r,'color-process-credit').textContent=credit(im);
   g(r,'color-process-info').textContent=`两种方式结果的全图平均像素差 ΔRGB = ${res.mad.toFixed(2)}（8 位欧氏距离）｜${res.desc}`;
   finish(r,res.outHsv);
  }
  onControls(r,update);update();
 };

 initializers['pseudocolor-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('pseudo-source','灰度原图',[['C9-136-01','头部医学断层图像'],['C2-069-00','米粒灰度图像']],'C9-136-01')}${select('pseudo-mode','色彩编码',[['continuous','连续色表'],['sliced','灰度切片 / 离散标签']],'continuous')}${range('pseudo-alpha','彩色叠加权重 α',0,1,.05,1)}</div><div class="image-pair">${figure('pseudo-in','原灰度')}${figure('pseudo-out','伪彩色 / 叠加')}</div><div class="colorbar"></div><div class="scale-labels"><span>0</span><span>128</span><span>255</span></div><div class="source-credit" id="pseudo-credit"></div><div class="result-strip" id="pseudo-info"></div>`);let serial=0;
 async function update(){const run=++serial,im=await imageData(value(r,'pseudo-source'),360);if(run!==serial)return;const alpha=num(r,'pseudo-alpha'),mode=value(r,'pseudo-mode'),out=new Uint8ClampedArray(im.gray.length*4);for(let i=0;i<im.gray.length;i++){const v=im.gray[i]/255,q=mode==='sliced'?Math.min(3,Math.floor(v*4))/3:v,p=mode==='sliced'?[[30,70,160],[30,160,90],[235,190,30],[190,40,50]][Math.min(3,Math.floor(v*4))]:q<.5?[20+60*q,30+260*q,70+220*q]:[50+410*(q-.5),160+170*(q-.5),180-320*(q-.5)];for(let c=0;c<3;c++)out[i*4+c]=(1-alpha)*im.gray[i]+alpha*p[c];out[i*4+3]=255;}paint(g(r,'pseudo-in'),im.gray,im.w,im.h);paint(g(r,'pseudo-out'),out,im.w,im.h,null,true);g(r,'pseudo-credit').textContent=credit(im);g(r,'pseudo-info').textContent=`${mode==='continuous'?'连续色表：颜色随灰度连续变化。':'离散色表：四个灰度区间各使用一种颜色，颜色编号不表示大小。'} 叠加权重 α=${alpha}；色条只对应未叠加的灰度值。`;finish(r,out);}onControls(r,update);await update();};

initializers['morphology-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('morph-mode','基本运算',[['erode','腐蚀 A ⊖ B'],['dilate','膨胀 A ⊕ B']],'erode')}${select('morph-shape','结构元形状',[['square','方形'],['disk','圆盘'],['cross','十字']],'square')}${range('morph-radius','半径（像素）',1,8,1,2)}</div><div class="image-pair">${figure('morph-in','二值前景原图')}${figure('morph-out','计算结果')}</div><div class="source-credit" id="morph-credit"></div><div class="result-strip" id="morph-info"></div>`),im=await imageData('chip',259),a=Float64Array.from(im.gray,v=>v>128?255:0);
 function update(){const radius=num(r,'morph-radius'),shape=value(r,'morph-shape'),mode=value(r,'morph-mode'),out=X.morph(a,im.w,im.h,radius,shape,mode);paint(g(r,'morph-in'),a,im.w,im.h);paint(g(r,'morph-out'),out,im.w,im.h);g(r,'morph-credit').textContent=credit(im);g(r,'morph-info').textContent=`前景以灰度 >128 提取；结构元含原点，支撑点 ${X.offsets(radius,shape).length} 个。${mode==='erode'?'腐蚀要求结构元完全落在前景内，细引线因装不下结构元而消失，大焊盘外圈也随之缩窄':'膨胀将结构元与前景做平移并集，细引线与大焊盘同步向外变粗扩张'}。前景像素 ${a.reduce((s,v)=>s+(v>0),0)} → ${out.reduce((s,v)=>s+(v>0),0)}。`;finish(r,out);}onControls(r,update);update();};

initializers['reconstruction-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('recon-th','亮前景阈值',50,210,1,120)}${range('recon-steps','传播步数',0,100,1,10)}${select('recon-conn','邻接',[['4','4 邻接'],['8','8 邻接']],'8')}</div><div class="image-pair">${figure('recon-in','掩膜与种子','点击白色前景选择种子。')}${figure('recon-out','当前重建集合')}</div><div class="source-credit" id="recon-credit"></div><div class="result-strip" id="recon-info"></div>`),im=await imageData('C2-069-00',220);let p={x:Math.floor(im.w*.45),y:Math.floor(im.h*.5)};let best=Infinity;for(let i=0;i<im.gray.length;i++){const x=i%im.w,y=Math.floor(i/im.w),d=(x-im.w*.45)**2+(y-im.h*.5)**2;if(im.gray[i]>120&&d<best){best=d;p={x,y};}}
 function update(){const mask=Uint8Array.from(im.gray,v=>v>num(r,'recon-th')),seed=p.y*im.w+p.x,res=mask[seed]?X.region(mask,im.w,im.h,seed,0,num(r,'recon-conn'),num(r,'recon-steps')):{values:new Uint8Array(mask.length),count:0};paint(g(r,'recon-in'),binary(mask),im.w,im.h,p);paint(g(r,'recon-out'),binary(res.values),im.w,im.h);g(r,'recon-credit').textContent=credit(im);g(r,'recon-info').textContent=mask[seed]?`种子（列${p.x}，行${p.y}）；已纳入 ${res.count} 个像素。步数 0 仅包含种子；达到分量边界后再增加步数不改变结果。`:'当前种子位于背景，请点击白色前景。';finish(r,res.values);}pixelClick(g(r,'recon-in'),im,(x,y)=>{p={x,y};update();});g(r,'recon-in').classList.add('clickable');onControls(r,update);update();};

initializers['gray-morphology-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('gm-radius','圆盘结构元半径 r（像素）',1,16,1,10)}</div><div class="image-triple">${figure('gm-in','照明不均米粒原图 f')}${figure('gm-bg','开运算估计慢变背景 f ∘ Bᵣ')}${figure('gm-out','白顶帽背景校正结果 f − (f ∘ Bᵣ)')}</div><div class="source-credit" id="gm-credit"></div><div class="result-strip" id="gm-info"></div>`),im=await imageData('C9-139-04',214);
 function update(){const radius=num(r,'gm-radius'),bg=X.morph(im.gray,im.w,im.h,radius,'disk','open'),out=X.morph(im.gray,im.w,im.h,radius,'disk','top');paint(g(r,'gm-in'),im.gray,im.w,im.h);paint(g(r,'gm-bg'),bg,im.w,im.h);paint(g(r,'gm-out'),out,im.w,im.h);g(r,'gm-credit').textContent=credit(im);g(r,'gm-info').textContent=`圆盘半径 r = ${radius} 像素｜${radius<8?'当前半径小于单粒米短轴宽度，圆盘钻入米粒内部导致开运算背景图仍残留米粒亮影，相减后米粒中心发暗被掏空':'当前半径已大于单粒米宽度，开运算将亮米粒彻底削去、仅保留平滑倾斜的背景照明，白顶帽相减后全图米粒落在均匀暗背景上'}（三个面板均固定 0–255 显示）。`;finish(r,out);}onControls(r,update);update();};

initializers['canny-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('canny-sigma','高斯平滑尺度 σ（像素）',.5,3,.25,1)}${range('canny-low','低阈值比例 T_L',.02,.4,.02,.1)}${range('canny-high','高阈值比例 T_H',.1,.8,.02,.3)}</div><div class="image-pair">${figure('canny-in','① 输入灰度原图')}${figure('canny-mag','② 高斯平滑后的 Sobel 梯度幅值')}</div><div class="image-pair">${figure('canny-thin','③ 非极大值抑制（NMS）单像素细化脊线')}${figure('canny-out','④ 双阈值滞后连接最终边缘')}</div><div class="source-credit" id="canny-credit"></div><div class="result-strip" id="canny-info"></div>`),im=await imageData('C10-1-061-00',240);
 function update(){const low=num(r,'canny-low'),high=Math.max(low,num(r,'canny-high'));if(high!==num(r,'canny-high')){g(r,'canny-high').value=high;ranges(r);}const res=X.canny(im.gray,im.w,im.h,num(r,'canny-sigma'),low,high);paint(g(r,'canny-in'),im.gray,im.w,im.h);paint(g(r,'canny-mag'),scale(res.mag),im.w,im.h);paint(g(r,'canny-thin'),scale(res.thin),im.w,im.h);paint(g(r,'canny-out'),binary(res.values),im.w,im.h);g(r,'canny-credit').textContent=credit(im);g(r,'canny-info').textContent=`四步同屏对照：② 梯度幅值边缘呈多像素粗带；③ NMS 沿梯度方向削成单像素脊线；④ 双阈值（T_L=${fmt(low*res.maximum,1)}，T_H=${fmt(high*res.maximum,1)}）从强边缘出发沿 8-邻接救回连通弱边缘并剔除孤立噪点，最终保留边缘像素 ${res.values.reduce((s,v)=>s+v,0)} 个。`;finish(r,res.values);}onControls(r,update);update();};

initializers['threshold-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('th-source','测试图像',[['C9-139-04','照明不均米粒图像'],['C10-2-028-00','非均匀光照文档图像']],'C10-2-028-00')}${select('th-mode','方法',[['manual','手动全局'],['otsu','Otsu'],['local','局部均值']],'otsu')}${select('th-polarity','前景',[['dark','暗前景'],['bright','亮前景']],'dark')}${range('th-value','手动阈值',0,255,1,128)}${range('th-radius','局部窗口半径',2,30,1,10)}${range('th-gamma','局部均值系数 γ',.5,1.5,.05,.85)}</div><div class="image-pair">${figure('th-in','输入原图')}${figure('th-out','分割前景（白色）')}</div><div class="plots">${plot('th-hist','灰度频数')}${plot('th-score','Otsu 类间方差')}</div><div class="source-credit" id="th-credit"></div><div class="result-strip" id="th-info"></div>`);let serial=0;
 async function update(){const run=++serial,im=await imageData(value(r,'th-source'),420);if(run!==serial)return;const mode=value(r,'th-mode'),dark=value(r,'th-polarity')==='dark',o=X.otsu(im.gray),t=mode==='manual'?num(r,'th-value'):o.threshold,mean=mode==='local'?X.localMean(im.gray,im.w,im.h,num(r,'th-radius')):null,out=Uint8Array.from(im.gray,(v,i)=>mean?(dark?v<mean[i]*num(r,'th-gamma'):v>mean[i]*num(r,'th-gamma')):(dark?v<=t:v>t));paint(g(r,'th-in'),im.gray,im.w,im.h);paint(g(r,'th-out'),binary(out),im.w,im.h);chart(g(r,'th-hist'),[{values:C.histogram(im.gray),label:'灰度频数'}],{bars:true,selected:mode==='local'?-1:t});chart(g(r,'th-score'),[{values:o.scores,label:'类间方差'}],{selected:o.threshold});g(r,'th-credit').textContent=credit(im);g(r,'th-info').textContent=`${mode==='local'?'局部阈值随位置变化。':'全局阈值 T='+t+'。'} Otsu 并列最大值取最低阈值；空类不参与候选。前景占比 ${(100*out.reduce((s,v)=>s+v,0)/out.length).toFixed(1)}%。`;for(const [id,on] of [['th-value',mode==='manual'],['th-radius',mode==='local'],['th-gamma',mode==='local']])r.querySelector('[data-control="'+id+'"]').hidden=!on;finish(r,out);}onControls(r,update);await update();};

initializers['region-lab']=async section=>{
 const im=await imageData('C10-2-064-00',224),N=im.w*im.h;
 const r=mount(section,
  `<div class="controls">${range('region-tol','灰度差阈值 T',2,60,1,18)}<button id="region-run" type="button" class="primary">▶ 运行动态生长</button>${range('region-prog','生长推进进度（%）',0,100,1,100)}</div>`+
  `<div class="image-quad">`+
   `${figure('region-in','① 摄影师原图（点击选取起始点）')}`+
   `${figure('region-c1','② 准则一：相对固定种子 |f(p)−f(p₀)| ≤ T')}`+
   `${figure('region-c2','③ 准则二：相对动态均值 |f(p)−f̄_R| ≤ T')}`+
   `${figure('region-c3','④ 准则三：相对相邻像素 |f(p)−f(q)| ≤ T')}`+
  `</div><div class="source-credit" id="region-credit"></div><div class="result-strip" id="region-info"></div>`
 );
 g(r,'region-credit').textContent=credit(im);
 let p={x:Math.floor(im.w*.38),y:Math.floor(im.h*.58)},timer=null,cached=null;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function computeGrowth(){
  const seed=p.y*im.w+p.x,tol=num(r,'region-tol'),sVal=im.gray[seed];
  function runBFS(mode){
   const layer=new Int32Array(N).fill(-1),q=new Int32Array(N);
   let head=0,tail=1,sum=sVal,cnt=1,maxL=0;
   q[0]=seed;layer[seed]=0;
   while(head<tail){
    const cur=q[head++],cx=cur%im.w,cy=(cur/im.w)|0,nextL=layer[cur]+1;
    for(const [dx,dy] of dirs){
     const nx=cx+dx,ny=cy+dy;
     if(nx<0||nx>=im.w||ny<0||ny>=im.h)continue;
     const j=ny*im.w+nx;
     if(layer[j]>=0)continue;
     const v=im.gray[j];
     const ok=mode===1?(Math.abs(v-sVal)<=tol):mode===2?(Math.abs(v-(sum/cnt))<=tol):(Math.abs(v-im.gray[cur])<=tol);
     if(ok){
      layer[j]=nextL;if(nextL>maxL)maxL=nextL;
      q[tail++]=j;sum+=v;cnt++;
     }
    }
   }
   return {layer,count:cnt,maxL,finalMean:sum/cnt};
  }
  const c1=runBFS(1),c2=runBFS(2),c3=runBFS(3);
  cached={seed,sVal,tol,c1,c2,c3,maxL:Math.max(1,c1.maxL,c2.maxL,c3.maxL)};
 }
 function paintCriterion(canvasId,res,curStep,isAnim){
  const out=new Uint8ClampedArray(N*4);
  for(let i=0;i<N;i++){
   const gVal=im.gray[i],L=res.layer[i];
   if(L>=0&&L<=curStep){
    const isFront=isAnim&&curStep>0&&(curStep-L<=3);
    if(isFront){out[i*4]=249;out[i*4+1]=115;out[i*4+2]=22;}
    else{out[i*4]=Math.round(gVal*0.28+20);out[i*4+1]=Math.round(gVal*0.32+158);out[i*4+2]=Math.round(gVal*0.30+138);}
   }else{
    const d=Math.round(gVal*0.58+16);
    out[i*4]=d;out[i*4+1]=d;out[i*4+2]=d;
   }
   out[i*4+3]=255;
  }
  paint(g(r,canvasId),out,im.w,im.h,p,true);
 }
 function stopAnim(){if(timer){clearInterval(timer);timer=null;}g(r,'region-run').textContent='▶ 运行动态生长';}
 function renderFrame(){
  if(!cached)computeGrowth();
  const prog=num(r,'region-prog'),curStep=Math.round((prog/100)*cached.maxL),isAnim=prog<100;
  paint(g(r,'region-in'),im.gray,im.w,im.h,p);
  paintCriterion('region-c1',cached.c1,curStep,isAnim);
  paintCriterion('region-c2',cached.c2,curStep,isAnim);
  paintCriterion('region-c3',cached.c3,curStep,isAnim);
  g(r,'region-info').textContent=`4-邻接生长｜种子 (${p.x}, ${p.y}) 灰度 ${Math.round(cached.sVal)}，容差 T = ${cached.tol}｜最终吸纳像素数 —— 准则一（固定种子）：${cached.c1.count} 个；准则二（动态均值，终态均值 ${cached.c2.finalMean.toFixed(1)}）：${cached.c2.count} 个；准则三（相邻像素差）：${cached.c3.count} 个${cached.c3.count>cached.c1.count*1.5?'（沿平缓灰度过渡区发生明显渐变泄漏！）':''}。`;
  finish(r,[cached.c1.count,cached.c2.count,cached.c3.count,prog]);
 }
 function startAnim(){
  stopAnim();computeGrowth();
  const progEl=g(r,'region-prog');progEl.value='0';ranges(r);renderFrame();
  g(r,'region-run').textContent='⏸ 暂停生长';
  let curP=0;
  timer=setInterval(()=>{
   curP=Math.min(100,curP+3);
   progEl.value=String(curP);ranges(r);renderFrame();
   if(curP>=100)stopAnim();
  },35);
 }
 g(r,'region-run').onclick=()=>{if(timer)stopAnim();else startAnim();};
 g(r,'region-tol').addEventListener('input',()=>{stopAnim();cached=null;g(r,'region-prog').value='100';ranges(r);renderFrame();});
 g(r,'region-prog').addEventListener('input',()=>{stopAnim();ranges(r);renderFrame();});
 pixelClick(g(r,'region-in'),im,(x,y)=>{p={x,y};startAnim();});
 g(r,'region-in').classList.add('clickable');
 computeGrowth();renderFrame();
};

initializers['chain-lab']=async section=>{
 const custom=section.dataset.inquiryCodes,codes=Array.from(custom||'00056664442131',Number),r=mount(section,`<div class="controls">${range('chain-start','起点偏移',0,codes.length-1,1,0)}${range('chain-rotation','方向码偏移（每步45°）',0,7,1,0)}<button id="chain-course" type="button">恢复默认链码</button></div><div class="data-wrap" id="chain-table"></div><div class="calc" id="chain-info"></div>`);
 function update(){const res=X.chain(codes,num(r,'chain-rotation'),num(r,'chain-start'));g(r,'chain-table').innerHTML=table('dynamic-course-labs-2',['表示','结果'],[['当前链码',res.codes.join(' ')],['循环首差',res.diff.join(' ')],['规范化链码',res.normal],['差分再规范化（形状数）',res.shape]]);g(r,'chain-info').textContent=(custom?'输入来自上方 Moore 追踪，共 '+codes.length+' 步。':'输入为默认闭合链码 00056664442131。')+'旋转按方向码的整数偏移实现，未对栅格图像旋转重采样。首差包含最后一个方向到第一个方向的变化。';finish(r,res.codes);}g(r,'chain-course').onclick=()=>{delete section.dataset.inquiryCodes;initializers['chain-lab'](section);};onControls(r,update);update();};

initializers['harris-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('harris-radius','统计窗口半径',1,5,1,2)}${range('harris-th','正响应阈值比例',.005,.2,.005,.02)}${range('harris-k','Harris k',.04,.08,.005,.04)}</div><div class="image-pair">${figure('harris-in','建筑灰度原图','点击查看局部统计。')}${figure('harris-out','角点检测（橙色圆点）')}</div><div class="source-credit" id="harris-credit"></div><div class="result-strip" id="harris-info"></div>`),im=await imageData('C10-1-046-00',280);let p={x:Math.floor(im.w*.5),y:Math.floor(im.h*.45)};
 function update(){const res=X.harris(im.gray,im.w,im.h,num(r,'harris-radius'),num(r,'harris-k'),num(r,'harris-th'));paint(g(r,'harris-in'),im.gray,im.w,im.h,p);paint(g(r,'harris-out'),im.gray,im.w,im.h);const ctx=g(r,'harris-out').getContext('2d');ctx.strokeStyle='#ef9c4b';ctx.lineWidth=1;for(const q of res.points){ctx.beginPath();ctx.arc(q.x,q.y,2.5,0,2*Math.PI);ctx.stroke();}const i=p.y*im.w+p.x,tr=res.xx[i]+res.yy[i],disc=Math.sqrt((res.xx[i]-res.yy[i])**2+4*res.xy[i]**2),l1=(tr+disc)/2,l2=(tr-disc)/2;g(r,'harris-credit').textContent=credit(im);g(r,'harris-info').textContent=`检测 ${res.points.length} 个角点。选中点 λ₁=${fmt(l1,1)}，λ₂=${fmt(l2,1)}，R=${res.response[i].toExponential(2)}。Sobel 梯度，盒式局部平均，5×5 非极大值抑制；响应阈值按全图最大正响应的比例设置。`;finish(r,res.response);}pixelClick(g(r,'harris-in'),im,(x,y)=>{p={x,y};update();});g(r,'harris-in').classList.add('clickable');onControls(r,update);update();};

// Shared 3D centered frequency-domain surface renderer (M×M grid, painter's algorithm + drag-to-orbit)
function downsampleSpectrum3D(re,im,n,M){
 const grid=new Float64Array(M*M),half=n>>1,scale=(M-1)/(n-1);
 for(let y=0;y<n;y++){
  const sy=(y+half)&(n-1),gy=Math.min(M-1,Math.round(sy*scale)),row=y*n,grow=gy*M;
  for(let x=0;x<n;x++){
   const sx=(x+half)&(n-1),gx=Math.min(M-1,Math.round(sx*scale));
   const mag=im?Math.hypot(re[row+x],im[row+x]):Math.abs(re[row+x]);
   if(mag>grid[grow+gx])grid[grow+gx]=mag;
  }
 }
 return grid;
}

function drawSpectrumSurface3D(canvas,grid,M,view,opts={}){
 const W=360,H=240;canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
 let peak=0;for(let i=0;i<grid.length;i++)if(grid[i]>peak)peak=grid[i];
 const zScale=opts.fixedMax||peak||1;
 const azR=view.az*Math.PI/180,elR=view.el*Math.PI/180;
 const cosA=Math.cos(azR),sinA=Math.sin(azR),cosE=Math.cos(elR),sinE=Math.sin(elR);
 const sXY=Math.min(W,H)*.62,sZ=Math.min(W,H)*.42,cy=H*.68;
 const proj=(u,v,z)=>{
  const rx=u*cosA-v*sinA,ry=u*sinA+v*cosA;
  return [W*.49+rx*sXY,cy+ry*sinE*sXY-z*cosE*sZ,ry];
 };
 // Base grid box
 ctx.strokeStyle='#dce5df';ctx.lineWidth=1;
 const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
 ctx.beginPath();
 corners.forEach(([u,v],k)=>{const p=proj(u,v,0);k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});
 ctx.closePath();ctx.stroke();
 for(const [u,v] of corners){
  const p0=proj(u,v,0),p1=proj(u,v,1);
  ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();
 }
 // Quads sorted back-to-front
 const pts=new Array(M*M);
 for(let r=0;r<M;r++){
  const v=r/(M-1)-.5;
  for(let c=0;c<M;c++){
   const u=c/(M-1)-.5,zn=Math.min(1.05,Math.max(0,grid[r*M+c]/zScale));
   pts[r*M+c]=[...proj(u,v,zn),zn];
  }
 }
 const quads=[];
 for(let r=0;r<M-1;r++)for(let c=0;c<M-1;c++){
  const p00=pts[r*M+c],p10=pts[r*M+c+1],p11=pts[(r+1)*M+c+1],p01=pts[(r+1)*M+c];
  quads.push({d:(p00[2]+p10[2]+p11[2]+p01[2])*.25,z:Math.max(p00[3],p10[3],p11[3],p01[3]),p00,p10,p11,p01});
 }
 quads.sort((a,b)=>a.d-b.d);
 for(const q of quads){
  const t=Math.min(1,q.z);
  let rr,gg,bb;
  if(opts.warnSpikes&&t>.55){
   const k=(t-.55)/.45;
   rr=Math.round(52+185*k);gg=Math.round(165-65*k);bb=Math.round(145-115*k);
  }else{
   rr=Math.round(62-24*t+155*t*t);
   gg=Math.round(48+142*t-20*t*t);
   bb=Math.round(118+36*t-95*t*t);
  }
  ctx.fillStyle=`rgb(${rr},${gg},${bb})`;
  ctx.strokeStyle='rgba(255,255,255,0.16)';ctx.lineWidth=.45;
  ctx.beginPath();
  ctx.moveTo(q.p00[0],q.p00[1]);ctx.lineTo(q.p10[0],q.p10[1]);ctx.lineTo(q.p11[0],q.p11[1]);ctx.lineTo(q.p01[0],q.p01[1]);
  ctx.closePath();ctx.fill();ctx.stroke();
 }
 // Highlight vertical stems at exact center DC and/or 4 corners when sharp single-bin spikes exist
 const mid=M>>1,dcN=Math.min(1.05,grid[mid*M+mid]/zScale);
 if(dcN>.08){
  const b0=proj(0,0,0),b1=proj(0,0,dcN);
  ctx.strokeStyle='#1d7874';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b0[0],b0[1]);ctx.lineTo(b1[0],b1[1]);ctx.stroke();
  ctx.fillStyle='#e05a2b';ctx.beginPath();ctx.arc(b1[0],b1[1],3,0,Math.PI*2);ctx.fill();
 }
 for(const [cr,cc,cu,cv] of [[0,0,-.5,-.5],[0,M-1,.5,-.5],[M-1,0,-.5,.5],[M-1,M-1,.5,.5]]){
  const cn=Math.min(1.05,grid[cr*M+cc]/zScale);
  if(cn>.12){
   const b0=proj(cu,cv,0),b1=proj(cu,cv,cn);
   ctx.strokeStyle='#d9480f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b0[0],b0[1]);ctx.lineTo(b1[0],b1[1]);ctx.stroke();
  }
 }
 // Axis labels & numeric badges
 ctx.fillStyle='#4a5e56';ctx.font='10.5px "Microsoft YaHei", sans-serif';
 const pu=proj(.54,0,0),pv=proj(0,.54,0);
 ctx.fillText('u',pu[0]-3,pu[1]+4);ctx.fillText('v',pv[0]-3,pv[1]+4);
 ctx.fillStyle='rgba(255,254,249,0.92)';ctx.strokeStyle='#cfdcd5';ctx.lineWidth=1;
 const b1Txt=opts.badge1||`峰值 Z_max = ${peak>=1e4||peak<1e-2?peak.toExponential(2):peak.toFixed(2)}`;
 const b2Txt=opts.badge2||'';
 const boxH=b2Txt?34:20,boxW=Math.min(W-16,Math.max(b1Txt.length,b2Txt.length)*6.8+16);
 ctx.fillRect(8,7,boxW,boxH);ctx.strokeRect(8,7,boxW,boxH);
 ctx.fillStyle=opts.warnSpikes?'#9c2f06':'#1d4e49';ctx.font='600 10.5px "Microsoft YaHei", sans-serif';
 ctx.fillText(b1Txt,14,20);
 if(b2Txt){ctx.fillStyle='#4d635b';ctx.font='10px "Microsoft YaHei", sans-serif';ctx.fillText(b2Txt,14,34);}
}

function bindSyncSurfaceOrbit(canvases,view,onRotate){
 let drag=null;
 canvases.forEach(cv=>{
  cv.style.cursor='grab';cv.style.touchAction='none';
  cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,az:view.az,el:view.el};cv.style.cursor='grabbing';cv.setPointerCapture(e.pointerId);};
  cv.onpointermove=e=>{
   if(!drag)return;
   view.az=((drag.az-(e.clientX-drag.x)*.6+540)%360)-180;
   view.el=Math.max(10,Math.min(72,drag.el+(e.clientY-drag.y)*.45));
   onRotate();
  };
  cv.onpointerup=cv.onpointercancel=()=>{drag=null;cv.style.cursor='grab';};
 });
}

const loadSquare512=key=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const n=512,cv=document.createElement('canvas');cv.width=cv.height=n;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='white';ctx.fillRect(0,0,n,n);ctx.drawImage(img,0,0,n,n);const rgb=ctx.getImageData(0,0,n,n).data,gray=new Float64Array(n*n);for(let i=0;i<gray.length;i++)gray[i]=C.byte(.299*rgb[i*4]+.587*rgb[i*4+1]+.114*rgb[i*4+2]);resolve({w:n,h:n,gray});};img.onerror=()=>reject(Error('原图未能载入：'+key));img.src=BOOK_ASSETS[key].src;});
initializers['known-restoration-lab']=async section=>{
 const D0_STOPS=[15,20,25,30,35,40,50,60,75,90,115,150,200,300,400,512];
 const r=mount(section,
  `<div class="controls">${range('known-kturb','湍流退化系数 k',.0005,.0025,.0005,.0025)}${range('known-noise','加性高斯噪声 σ（灰度级）',0,10,.5,0)}${range('known-d0','巴特沃斯截止半径 D₀',0,D0_STOPS.length-1,1,5)}</div>`+
  `<div class="image-triple">${figure('known-g','退化观测图 g')}${figure('known-out','全频带直接逆滤波 G / H')}${figure('known-cut','10 阶巴特沃斯带截止逆滤波')}</div>`+
  `<div class="image-triple" style="margin-top:12px">${figure('known-surf-g','滤波前频谱 |G(u,v)| 曲面')}${figure('known-surf-inv','直接逆滤波频谱 |G / H| 曲面')}${figure('known-surf-cut','带截止逆滤波频谱 |(G / H)·H_BLPF| 曲面')}</div>`+
  `<div id="known-info" class="result-strip"></div>`
 );
 const im=await loadSquare512('aerial-reference'),n=512,N=n*n,M=33,F0=X.spectrum(im.gray,n,n,false);
 const d2=new Float64Array(N),d56=new Float64Array(N),unitNoise=new Float64Array(N);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x<n/2?x:x-n,v=y<n/2?y:y-n,sq=u*u+v*v,i=y*n+x;d2[i]=sq;d56[i]=sq**(5/6);}
 {let s=17;const next=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};for(let i=0;i<N;i++){const u=Math.max(1e-9,next()),v=next();unitNoise[i]=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}}
 let cachedK=-1,H=new Float64Array(N),gClean=new Float64Array(N),hMin=1;
 let view={az:-42,el:28},surfG=null,surfInv=null,surfCut=null,lastMeta={};
 const surfCanvases=['known-surf-g','known-surf-inv','known-surf-cut'].map(id=>g(r,id));

 function ensureBlur(k){
  if(k===cachedK)return;cachedK=k;hMin=1;
  const re=Float64Array.from(F0.re),ii=Float64Array.from(F0.im);
  for(let i=0;i<N;i++){const h=Math.exp(-k*d56[i]);H[i]=h;if(h<hMin)hMin=h;re[i]*=h;ii[i]*=h;}
  X.fft2(re,ii,n,true);gClean=re;
 }

 function drawSurfaces(){
  if(!surfG)return;
  drawSpectrumSurface3D(surfCanvases[0],surfG,M,view,{
   badge1:`中心直流 |G(0,0)| = ${lastMeta.dcG.toExponential(2)}`,
   badge2:`四角 |G| ≈ ${lastMeta.cornerG.toExponential(1)} ｜ H_min = ${hMin.toExponential(1)}`
  });
  drawSpectrumSurface3D(surfCanvases[1],surfInv,M,view,{
   warnSpikes:lastMeta.peak>lastMeta.dcG*2,
   badge1:`全谱最大幅值 = ${lastMeta.peak.toExponential(2)}`,
   badge2:lastMeta.peak>lastMeta.dcG*2?'四角极小 H 反除放大残差/噪声，淹没中心峰':'分母尚未下溢失控，中心直流峰主导'
  });
  drawSpectrumSurface3D(surfCanvases[2],surfCut,M,view,{
   warnSpikes:lastMeta.cutPeak>lastMeta.dcG*1.8,
   badge1:`截止后最大幅值 = ${lastMeta.cutPeak.toExponential(2)}`,
   badge2:`10 阶 BLPF (D₀ = ${lastMeta.D0}) 削平外围病态尖刺`
  });
 }

 bindSyncSurfaceOrbit(surfCanvases,view,drawSurfaces);

 function update(){
  const k=num(r,'known-kturb'),sigma=num(r,'known-noise'),D0=D0_STOPS[num(r,'known-d0')]||40;
  const d0Out=g(r,'known-d0-value');if(d0Out)d0Out.textContent=String(D0);
  ensureBlur(k);
  const obs=new Float64Array(N),gr=new Float64Array(N),gi=new Float64Array(N);
  for(let i=0;i<N;i++){const v=gClean[i]+sigma*unitNoise[i];obs[i]=v;gr[i]=v;}
  X.fft2(gr,gi,n,false);
  surfG=downsampleSpectrum3D(gr,gi,n,M);
  const dcG=Math.hypot(gr[0],gi[0]),cornerIdx=(n>>1)*n+(n>>1),cornerG=Math.hypot(gr[cornerIdx],gi[cornerIdx]);
  const ir=new Float64Array(N),ii=new Float64Array(N),cr=new Float64Array(N),ci=new Float64Array(N),d02=D0*D0;
  let peak=0,cutPeak=0;
  for(let i=0;i<N;i++){
   const qr=gr[i]/H[i],qi=gi[i]/H[i],mag=Math.hypot(qr,qi);
   if(mag>peak)peak=mag;
   ir[i]=qr;ii[i]=qi;
   const blpf=1/(1+(d2[i]/d02)**10);
   cr[i]=qr*blpf;ci[i]=qi*blpf;
   const cmag=mag*blpf;if(cmag>cutPeak)cutPeak=cmag;
  }
  surfInv=downsampleSpectrum3D(ir,ii,n,M);
  surfCut=downsampleSpectrum3D(cr,ci,n,M);
  lastMeta={dcG,cornerG,peak,cutPeak,D0};
  drawSurfaces();
  X.fft2(ir,ii,n,true);X.fft2(cr,ci,n,true);
  let mseFull=0,mseCut=0;
  for(let i=0;i<N;i++){mseFull+=(ir[i]-im.gray[i])**2;mseCut+=(cr[i]-im.gray[i])**2;}
  mseFull/=N;mseCut/=N;
  const psnrCut=mseCut<1e-12?'∞':(10*Math.log10(255*255/mseCut)).toFixed(2);
  paint(g(r,'known-g'),obs,n,n);paint(g(r,'known-out'),ir,n,n);paint(g(r,'known-cut'),cr,n,n);
  g(r,'known-info').textContent=`512×512 双精度（64 位浮点）湍流实验：H(u,v) = exp[−${k.toFixed(4)}·(u²+v²)^(5/6)]，四角最小传递函数 H_min = ${hMin.toExponential(2)}。${sigma===0?'当前外加噪声 σ = 0（纯浮点往返）：':'当前叠加噪声 σ = '+sigma+'：'}全频带直接逆滤波最大频谱幅值达 ${peak.toExponential(2)}，MSE = ${mseFull>1e5?mseFull.toExponential(2):mseFull.toFixed(2)}；右侧 10 阶巴特沃斯截止（D₀ = ${D0}）后 MSE = ${mseCut.toFixed(1)}，PSNR = ${psnrCut} dB。`;
  finish(r,cr.slice(0,256));
 }
 onControls(r,update);update();
};

initializers['wiener-k-lab']=async section=>{
 const r=mount(section,
  `<div class="controls">${range('wk-kturb','湍流退化系数 k',.0005,.0025,.0005,.0025)}${range('wk-noise','加性高斯噪声 σ（灰度级）',0,10,.5,2)}${range('wk-logk','维纳参数 log₁₀ K',-8,1,.25,-3)}</div>`+
  `<div class="image-triple">${figure('wk-orig','清晰参考原图 f')}${figure('wk-obs','含噪湍流观测图 g')}${figure('wk-out','维纳滤波复原结果 f̂')}</div>`+
  `<div class="image-triple" style="margin-top:12px">${figure('wk-surf-h','退化传递函数 H(u,v) 曲面（可拖拽旋转）')}${figure('wk-surf-w','维纳复原增益 W(u,v) = H* / (|H|² + K) 曲面')}${figure('wk-surf-f','维纳复原后频谱 |F̂(u,v)| 曲面')}</div>`+
  `<div id="wk-info" class="result-strip"></div>`
 );
 const im=await imageData('aerial-reference',256),n=256,N=n*n,M=33,F0=X.spectrum(im.gray,n,n,false);
 // Scale frequency u,v by 2 so n=256 spans the exact [-256, 254] turbulence frequency domain as 512×512 (matching Slide 71 kturb=0.0025)
 const d56=new Float64Array(N),unitNoise=new Float64Array(N);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x<n/2?x:x-n)*2,v=(y<n/2?y:y-n)*2;d56[y*n+x]=(u*u+v*v)**(5/6);}
 {let s=29;const next=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};for(let i=0;i<N;i++){const u=Math.max(1e-9,next()),v=next();unitNoise[i]=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}}

 let cachedKey='',H=new Float64Array(N),obs=new Float64Array(N),Gr=new Float64Array(N),Gi=new Float64Array(N),hMin=1;
 let view={az:-42,el:28},surfH=null,surfW=null,surfF=null,meta={};
 const surfCanvases=['wk-surf-h','wk-surf-w','wk-surf-f'].map(id=>g(r,id));

 function ensureObservation(k,sigma){
  const key=`${k}_${sigma}`;
  if(key===cachedKey)return;
  cachedKey=key;hMin=1;
  const br=Float64Array.from(F0.re),bi=Float64Array.from(F0.im);
  for(let i=0;i<N;i++){const h=Math.exp(-k*d56[i]);H[i]=h;if(h<hMin)hMin=h;br[i]*=h;bi[i]*=h;}
  X.fft2(br,bi,n,true);
  for(let i=0;i<N;i++){obs[i]=br[i]+sigma*unitNoise[i];Gr[i]=obs[i];Gi[i]=0;}
  X.fft2(Gr,Gi,n,false);
  surfH=downsampleSpectrum3D(H,null,n,M);
 }

 function drawSurfaces(){
  if(!surfH)return;
  drawSpectrumSurface3D(surfCanvases[0],surfH,M,view,{
   fixedMax:1,
   badge1:`中心 H(0,0) = 1.00`,
   badge2:`四角 H_min = ${hMin.toExponential(2)}`
  });
  drawSpectrumSurface3D(surfCanvases[1],surfW,M,view,{
   badge1:`最大补偿增益 W_max = ${meta.wMax>=100?meta.wMax.toExponential(2):meta.wMax.toFixed(2)}`,
   badge2:`直流增益 W(0,0) = 1/(1+K) = ${meta.dcGain.toFixed(3)} ｜ 外围 → 0`
  });
  drawSpectrumSurface3D(surfCanvases[2],surfF,M,view,{
   warnSpikes:meta.fPeak>meta.dcF*2.2,
   badge1:`复原谱峰值 |F̂|_max = ${meta.fPeak.toExponential(2)}`,
   badge2:meta.K<1e-6?'K 过小逼近直接逆滤波，高频噪声环突起':meta.K>=1?'K 过大同时压低直流与全谱，画面整体变暗':'中频适度抬升去模糊，外围高频平滑归零'
  });
 }

 bindSyncSurfaceOrbit(surfCanvases,view,drawSurfaces);

 function update(){
  const k=num(r,'wk-kturb'),sigma=num(r,'wk-noise'),logK=num(r,'wk-logk'),K=10**logK;
  ensureObservation(k,sigma);
  const Wg=new Float64Array(N),fr=new Float64Array(N),fi=new Float64Array(N);
  let wMax=0,fPeak=0;
  for(let i=0;i<N;i++){
   const h=H[i],w=h/(h*h+K);
   Wg[i]=w;if(w>wMax)wMax=w;
   fr[i]=Gr[i]*w;fi[i]=Gi[i]*w;
   const fm=Math.hypot(fr[i],fi[i]);if(fm>fPeak)fPeak=fm;
  }
  const dcF=Math.hypot(fr[0],fi[0]),dcGain=1/(1+K);
  surfW=downsampleSpectrum3D(Wg,null,n,M);
  surfF=downsampleSpectrum3D(fr,fi,n,M);
  meta={wMax,fPeak,dcF,dcGain,K};
  drawSurfaces();

  X.fft2(fr,fi,n,true);
  let mse=0;
  for(let i=0;i<N;i++)mse+=(fr[i]-im.gray[i])**2;
  mse/=N;
  const psnr=mse<1e-12?'∞':(10*Math.log10(255*255/mse)).toFixed(2);
  paint(g(r,'wk-orig'),im.gray,n,n);
  paint(g(r,'wk-obs'),obs,n,n);
  paint(g(r,'wk-out'),fr,n,n);
  g(r,'wk-info').textContent=`当前参数：k = ${k.toFixed(4)}，噪声 σ = ${sigma}，K = 10^(${logK}) = ${K.toExponential(2)}；零频直流增益 1/(1+K) = ${dcGain.toFixed(3)}，中频最大放大倍数 W_max = ${wMax>=100?wMax.toExponential(2):wMax.toFixed(2)}；复原均方误差 MSE = ${mse>1e5?mse.toExponential(2):mse.toFixed(1)}，PSNR = ${psnr} dB。`;
  finish(r,fr.slice(0,256));
 }
 onControls(r,update);update();
};
initializers['clsf-gamma-lab']=async section=>{
 const r=mount(section,
  `<div class="controls">${range('cg-kturb','湍流退化系数 k',.0005,.0025,.0005,.0025)}${range('cg-noise','加性高斯噪声 σ（灰度级）',0,10,.5,2)}${range('cg-logg','正则化参数 log₁₀ γ',-7,2,.25,-2.5)}</div>`+
  `<div class="image-triple">${figure('cg-orig','清晰参考原图 f')}${figure('cg-obs','含噪湍流观测图 g')}${figure('cg-out','约束最小二乘方复原结果 f̂')}</div>`+
  `<div class="image-triple" style="margin-top:12px">${figure('cg-surf-p','拉普拉斯惩罚项 |P(u,v)|² 曲面（可拖拽旋转）')}${figure('cg-surf-c','CLSF 复原增益 C(u,v) = H* / (|H|² + γ|P|²) 曲面')}${figure('cg-surf-f','CLSF 复原后频谱 |F̂(u,v)| 曲面')}</div>`+
  `<div id="cg-info" class="result-strip"></div>`
 );
 const im=await imageData('aerial-reference',256),n=256,N=n*n,M=33,F0=X.spectrum(im.gray,n,n,false);
 const d56=new Float64Array(N),P2=new Float64Array(N),unitNoise=new Float64Array(N);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x<n/2?x:x-n)*2,v=(y<n/2?y:y-n)*2;
  const idx=y*n+x;
  d56[idx]=(u*u+v*v)**(5/6);
  const pm=4-2*Math.cos(2*Math.PI*x/n)-2*Math.cos(2*Math.PI*y/n);
  P2[idx]=pm*pm;
 }
 {let s=29;const next=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};for(let i=0;i<N;i++){const u=Math.max(1e-9,next()),v=next();unitNoise[i]=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}}

 const surfP=downsampleSpectrum3D(P2,null,n,M);
 let cachedKey='',H=new Float64Array(N),obs=new Float64Array(N),Gr=new Float64Array(N),Gi=new Float64Array(N),hMin=1;
 let view={az:-42,el:28},surfC=null,surfF=null,meta={};
 const surfCanvases=['cg-surf-p','cg-surf-c','cg-surf-f'].map(id=>g(r,id));

 function ensureObservation(k,sigma){
  const key=`${k}_${sigma}`;
  if(key===cachedKey)return;
  cachedKey=key;hMin=1;
  const br=Float64Array.from(F0.re),bi=Float64Array.from(F0.im);
  for(let i=0;i<N;i++){const h=Math.exp(-k*d56[i]);H[i]=h;if(h<hMin)hMin=h;br[i]*=h;bi[i]*=h;}
  X.fft2(br,bi,n,true);
  for(let i=0;i<N;i++){obs[i]=br[i]+sigma*unitNoise[i];Gr[i]=obs[i];Gi[i]=0;}
  X.fft2(Gr,Gi,n,false);
 }

 function drawSurfaces(){
  if(!surfC)return;
  drawSpectrumSurface3D(surfCanvases[0],surfP,M,view,{
   fixedMax:64,
   badge1:`中心零频 |P(0,0)|² = 0（零惩罚）`,
   badge2:`四角最高频 |P|²_max = 64（强抑噪）`
  });
  drawSpectrumSurface3D(surfCanvases[1],surfC,M,view,{
   badge1:`最大补偿增益 C_max = ${meta.cMax>=100?meta.cMax.toExponential(2):meta.cMax.toFixed(2)}`,
   badge2:`直流增益 C(0,0) ≡ 1.000 ｜ 外围高频 → 0`
  });
  drawSpectrumSurface3D(surfCanvases[2],surfF,M,view,{
   warnSpikes:meta.fPeak>meta.dcF*2.2,
   badge1:`复原谱峰值 |F̂|_max = ${meta.fPeak.toExponential(2)}`,
   badge2:meta.gamma<1e-5?'γ 过小失去高频平滑约束，外围噪声尖峰突起':meta.gamma>=0.5?'γ 很大强力压平中高频（画面变模糊但平均亮度不变）':'中频适度抬升去模糊，高频随 |P|² 陡升平滑抑制'
  });
 }

 bindSyncSurfaceOrbit(surfCanvases,view,drawSurfaces);

 function update(){
  const k=num(r,'cg-kturb'),sigma=num(r,'cg-noise'),logG=num(r,'cg-logg'),gamma=10**logG;
  ensureObservation(k,sigma);
  const Cg=new Float64Array(N),fr=new Float64Array(N),fi=new Float64Array(N);
  let cMax=0,fPeak=0;
  for(let i=0;i<N;i++){
   const h=H[i],cGain=h/(h*h+gamma*P2[i]);
   Cg[i]=cGain;if(cGain>cMax)cMax=cGain;
   fr[i]=Gr[i]*cGain;fi[i]=Gi[i]*cGain;
   const fm=Math.hypot(fr[i],fi[i]);if(fm>fPeak)fPeak=fm;
  }
  const dcF=Math.hypot(fr[0],fi[0]);
  surfC=downsampleSpectrum3D(Cg,null,n,M);
  surfF=downsampleSpectrum3D(fr,fi,n,M);
  meta={cMax,fPeak,dcF,gamma};
  drawSurfaces();

  X.fft2(fr,fi,n,true);
  let mse=0;
  for(let i=0;i<N;i++)mse+=(fr[i]-im.gray[i])**2;
  mse/=N;
  const psnr=mse<1e-12?'∞':(10*Math.log10(255*255/mse)).toFixed(2);
  paint(g(r,'cg-orig'),im.gray,n,n);
  paint(g(r,'cg-obs'),obs,n,n);
  paint(g(r,'cg-out'),fr,n,n);
  g(r,'cg-info').textContent=`当前参数：k = ${k.toFixed(4)}，噪声 σ = ${sigma}，γ = 10^(${logG}) = ${gamma.toExponential(2)}；因 P(0,0) = 0，零频直流增益恒为 1.000（大 γ 不会压暗整体亮度），中频最大补偿增益 C_max = ${cMax>=100?cMax.toExponential(2):cMax.toFixed(2)}；复原均方误差 MSE = ${mse>1e5?mse.toExponential(2):mse.toFixed(1)}，PSNR = ${psnr} dB。`;
  finish(r,fr.slice(0,256));
 }
 onControls(r,update);update();
};
const knownModel=async()=>{const im=await imageData('C5-049-05',128),s=X.spectrum(im.gray,im.w,im.h,false);return {im,s};};
function knownResult(model,noise,K,method){
 const {im,s}=model,n=s.n,H=new Float64Array(n*n),re=Float64Array.from(s.re),ii=Float64Array.from(s.im);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x<n/2?x:x-n)/n,v=(y<n/2?y:y-n)/n,i=y*n+x;H[i]=Math.exp(-10*(u*u+v*v));re[i]*=H[i];ii[i]*=H[i];}
 X.fft2(re,ii,n,true);const observed=X.noise(re,'gaussian',noise,17),gr=Float64Array.from(observed),gi=new Float64Array(n*n);X.fft2(gr,gi,n);
 for(let i=0;i<gr.length;i++){const gain=method==='inverse'?1/H[i]:H[i]/(H[i]*H[i]+K);gr[i]*=gain;gi[i]*=gain;}X.fft2(gr,gi,n,true);
 const out=new Float64Array(im.w*im.h),gout=new Float64Array(out.length);let mse=0;
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const i=y*im.w+x;out[i]=gr[y*n+x];gout[i]=observed[y*n+x];mse+=(out[i]-im.gray[i])**2;}
 mse/=out.length;return {out,observed:gout,mse,psnr:mse<1e-20?Infinity:10*Math.log10(255*255/mse)};
}
initializers['restore-metrics-lab']=async section=>{
 const r=mount(section,
  `<div class="controls">${range('metric-k','维纳参数 log₁₀ K',-5,0,.25,-2.75)}</div>`+
  `<div class="image-triple">${figure('metric-in','参考原图 f（点击查看单点误差）')}${figure('metric-obs','含噪模糊观测图 g')}${figure('metric-out','当前参数维纳复原 f̂')}</div>`+
  `<figure class="figure-stage" style="margin-top:14px"><span class="figure-label">不同参数 log₁₀ K 下的全图 MSE（左轴）与 PSNR（右轴）变化曲线（可点击折线图切换参数）</span><canvas id="metric-dual-chart" aria-label="MSE 与 PSNR 双纵轴折线图" role="img" style="width:100%;height:auto;cursor:pointer;display:block"></canvas></figure>`+
  `<div id="metric-info" class="result-strip"></div>`
 );
 const model=await knownModel(),im=model.im,n=model.s.n,N=n*n;
 // Build fixed degraded observation & its FFT once, then precompute all 21 (log10 K -> out, MSE, PSNR) stops
 const H=new Float64Array(N),re0=Float64Array.from(model.s.re),im0=Float64Array.from(model.s.im);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x<n/2?x:x-n)/n,v=(y<n/2?y:y-n)/n,i=y*n+x;H[i]=Math.exp(-10*(u*u+v*v));re0[i]*=H[i];im0[i]*=H[i];}
 X.fft2(re0,im0,n,true);
 const observedFull=X.noise(re0,'gaussian',.008,17),Gr0=Float64Array.from(observedFull),Gi0=new Float64Array(N);
 X.fft2(Gr0,Gi0,n);
 const obsCrop=new Float64Array(im.w*im.h);
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)obsCrop[y*im.w+x]=observedFull[y*n+x];

 const stops=[];
 for(let lk=-5;lk<=0.001;lk+=.25){
  const logK=Math.round(lk*100)/100,K=10**logK;
  const gr=new Float64Array(N),gi=new Float64Array(N);
  for(let i=0;i<N;i++){const gain=H[i]/(H[i]*H[i]+K);gr[i]=Gr0[i]*gain;gi[i]=Gi0[i]*gain;}
  X.fft2(gr,gi,n,true);
  const out=new Float64Array(im.w*im.h);let mse=0;
  for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const idx=y*im.w+x,val=gr[y*n+x];out[idx]=val;mse+=(val-im.gray[idx])**2;}
  mse/=out.length;
  const psnr=10*Math.log10(255*255/Math.max(mse,1e-12));
  stops.push({logK,K,out,mse,psnr});
 }
 let bestIdx=0;
 for(let i=1;i<stops.length;i++)if(stops[i].psnr>stops[bestIdx].psnr)bestIdx=i;

 const mseMaxRaw=Math.max(...stops.map(d=>d.mse)),mseMax=Math.ceil(mseMaxRaw/200)*200||100;
 const psnrMin=Math.floor(Math.min(...stops.map(d=>d.psnr))-1),psnrMax=Math.ceil(Math.max(...stops.map(d=>d.psnr))+1.5);
 let point={x:42,y:42};
 const chartCv=g(r,'metric-dual-chart');
 const PAD={l:62,r:62,t:36,b:38},CW=760,CH=262;

 function drawDualChart(activeIdx){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  if(chartCv.width!==CW*dpr||chartCv.height!==CH*dpr){chartCv.width=CW*dpr;chartCv.height=CH*dpr;}
  const ctx=chartCv.getContext('2d');
  ctx.save();ctx.scale(dpr,dpr);
  ctx.fillStyle='#fcfdfb';ctx.fillRect(0,0,CW,CH);
  const pw=CW-PAD.l-PAD.r,ph=CH-PAD.t-PAD.b;
  const xOf=i=>PAD.l+(i/(stops.length-1))*pw;
  const yMse=v=>PAD.t+ph*(1-Math.min(1,Math.max(0,v/mseMax)));
  const yPsnr=v=>PAD.t+ph*(1-Math.min(1,Math.max(0,(v-psnrMin)/Math.max(1e-6,psnrMax-psnrMin))));

  // Horizontal grid & dual Y-axis ticks
  ctx.font='11px system-ui, -apple-system, "Microsoft YaHei", sans-serif';
  for(let t=0;t<=4;t++){
   const frac=t/4,yy=PAD.t+ph*(1-frac);
   ctx.strokeStyle=t===0?'#b9c7bf':'#e6ece8';ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(PAD.l,yy);ctx.lineTo(PAD.l+pw,yy);ctx.stroke();
   const mVal=Math.round(mseMax*frac);
   ctx.fillStyle='#b84b24';ctx.textAlign='right';ctx.textBaseline='middle';
   ctx.fillText(String(mVal),PAD.l-8,yy);
   const pVal=(psnrMin+(psnrMax-psnrMin)*frac).toFixed(1);
   ctx.fillStyle='#186b5f';ctx.textAlign='left';
   ctx.fillText(pVal+' dB',PAD.l+pw+8,yy);
  }
  // Vertical axis lines & X ticks
  ctx.strokeStyle='#c47052';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(PAD.l,PAD.t);ctx.lineTo(PAD.l,PAD.t+ph);ctx.stroke();
  ctx.strokeStyle='#237a6d';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(PAD.l+pw,PAD.t);ctx.lineTo(PAD.l+pw,PAD.t+ph);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#43564e';
  for(let i=0;i<stops.length;i++){
   if(Math.abs(stops[i].logK%1)<1e-6||Math.abs(stops[i].logK%0.5)<1e-6){
    const xx=xOf(i);
    ctx.strokeStyle='#cbd6cf';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xx,PAD.t+ph);ctx.lineTo(xx,PAD.t+ph+4);ctx.stroke();
    if(Math.abs(stops[i].logK%0.5)<1e-6)ctx.fillText(stops[i].logK.toFixed(1),xx,PAD.t+ph+7);
   }
  }
  ctx.fillStyle='#3b4f47';ctx.font='600 11.5px system-ui, "Microsoft YaHei", sans-serif';
  ctx.fillText('维纳滤波参数 log₁₀ K（左端 K 过小噪声放大 ↔ 右端 K 过大模糊压暗）',PAD.l+pw/2,CH-15);

  // Axis headers & legend
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillStyle='#b84b24';ctx.fillText('▲ 左轴：均方误差 MSE（越低越好）',PAD.l-46,16);
  ctx.textAlign='right';
  ctx.fillStyle='#186b5f';ctx.fillText('右轴：峰值信噪比 PSNR / dB（越高越好）▲',CW-14,16);

  // Optimal K* subtle vertical guide
  const bx=xOf(bestIdx);
  ctx.save();ctx.setLineDash([3,3]);ctx.strokeStyle='#88a89d';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(bx,PAD.t);ctx.lineTo(bx,PAD.t+ph);ctx.stroke();ctx.restore();
  ctx.fillStyle='#4f6d63';ctx.font='10.5px system-ui, "Microsoft YaHei", sans-serif';ctx.textAlign='center';
  ctx.fillText(`峰值点 (${stops[bestIdx].logK.toFixed(2)})`,bx,PAD.t-10);

  // Current active vertical highlight bar
  const ax=xOf(activeIdx),cur=stops[activeIdx];
  ctx.fillStyle='rgba(38, 123, 112, 0.08)';ctx.fillRect(ax-9,PAD.t,18,ph);
  ctx.save();ctx.setLineDash([4,3]);ctx.strokeStyle='#2c3e37';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(ax,PAD.t);ctx.lineTo(ax,PAD.t+ph);ctx.stroke();ctx.restore();

  // Draw MSE polyline (left Y-axis)
  ctx.strokeStyle='#c8552d';ctx.lineWidth=2.2;ctx.beginPath();
  stops.forEach((d,i)=>{const x=xOf(i),y=yMse(d.mse);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.stroke();
  stops.forEach((d,i)=>{
   const x=xOf(i),y=yMse(d.mse);
   ctx.fillStyle=i===activeIdx?'#fff':'#c8552d';
   ctx.beginPath();ctx.arc(x,y,i===activeIdx?5.5:2.7,0,Math.PI*2);ctx.fill();
   if(i===activeIdx){ctx.lineWidth=2.6;ctx.strokeStyle='#c8552d';ctx.stroke();}
  });

  // Draw PSNR polyline (right Y-axis)
  ctx.strokeStyle='#1d7a6d';ctx.lineWidth=2.3;ctx.beginPath();
  stops.forEach((d,i)=>{const x=xOf(i),y=yPsnr(d.psnr);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.stroke();
  stops.forEach((d,i)=>{
   const x=xOf(i),y=yPsnr(d.psnr);
   ctx.fillStyle=i===activeIdx?'#fff':'#1d7a6d';
   ctx.beginPath();ctx.arc(x,y,i===activeIdx?5.5:2.7,0,Math.PI*2);ctx.fill();
   if(i===activeIdx){ctx.lineWidth=2.6;ctx.strokeStyle='#1d7a6d';ctx.stroke();}
  });

  // Callout badge for active point
  const badge=`当前 log₁₀ K = ${cur.logK.toFixed(2)}  |  MSE = ${cur.mse.toFixed(1)}  |  PSNR = ${cur.psnr.toFixed(2)} dB`;
  ctx.font='600 11.5px system-ui, "Microsoft YaHei", sans-serif';
  const bw=ctx.measureText(badge).width+18;
  const bx0=Math.min(PAD.l+pw-bw-4,Math.max(PAD.l+4,ax-bw/2)),by0=PAD.t+6;
  ctx.fillStyle='rgba(255,253,246,0.94)';ctx.strokeStyle='#9ab4aa';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect?ctx.roundRect(bx0,by0,bw,22,5):ctx.rect(bx0,by0,bw,22);ctx.fill();ctx.stroke();
  ctx.fillStyle='#1f3831';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(badge,bx0+bw/2,by0+11);
  ctx.restore();
 }

 function pickChartX(ev){
  const rect=chartCv.getBoundingClientRect();
  if(!rect.width)return;
  const x=(ev.clientX-rect.left)*(CW/rect.width);
  const ratio=Math.min(1,Math.max(0,(x-PAD.l)/(CW-PAD.l-PAD.r)));
  const idx=Math.round(ratio*(stops.length-1));
  const input=g(r,'metric-k');
  if(input){input.value=String(stops[idx].logK);input.dispatchEvent(new Event('input',{bubbles:true}));}
 }
 let dragging=false;
 chartCv.addEventListener('pointerdown',e=>{dragging=true;chartCv.setPointerCapture?.(e.pointerId);pickChartX(e);});
 chartCv.addEventListener('pointermove',e=>{if(dragging)pickChartX(e);});
 chartCv.addEventListener('pointerup',()=>{dragging=false;});
 chartCv.addEventListener('pointercancel',()=>{dragging=false;});

 function update(){
  const lk=num(r,'metric-k');
  let idx=0,bestD=Infinity;
  stops.forEach((d,i)=>{const dist=Math.abs(d.logK-lk);if(dist<bestD){bestD=dist;idx=i;}});
  const cur=stops[idx],px=point.y*im.w+point.x,e=cur.out[px]-im.gray[px];
  paint(g(r,'metric-in'),im.gray,im.w,im.h,point);
  paint(g(r,'metric-obs'),obsCrop,im.w,im.h,point);
  paint(g(r,'metric-out'),cur.out,im.w,im.h,point);
  drawDualChart(idx);
  g(r,'metric-info').textContent=`选中像素 (${point.x}, ${point.y})：原值 ${im.gray[px].toFixed(1)}，复原值 ${cur.out[px].toFixed(1)}，单点误差 ${e.toFixed(2)}（平方 ${(e*e).toFixed(2)}）。当前 log₁₀ K = ${cur.logK.toFixed(2)} 时全图 MSE = ${cur.mse.toFixed(2)}，PSNR = ${cur.psnr.toFixed(2)} dB（本例最优指标在 log₁₀ K = ${stops[bestIdx].logK.toFixed(2)} 处取得 PSNR = ${stops[bestIdx].psnr.toFixed(2)} dB）。`;
  finish(r,cur.out);
 }
 pixelClick(g(r,'metric-in'),im,(x,y)=>{point={x,y};update();});
 pixelClick(g(r,'metric-out'),im,(x,y)=>{point={x,y};update();});
 onControls(r,update);update();
};
initializers['noise-residual-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('residual-sigma','噪声标准差',0,30,1,10)}</div><div class="image-pair">${figure('residual-in','清晰原图：点击像素')}${figure('residual-out','加入高斯噪声后的观测')}</div><div class="plots">${plot('residual-hist','噪声值频数：横轴 −128 至 127（平移128显示）')}${plot('observed-hist','观测灰度频数：0–255')}</div><div id="residual-info" class="result-strip"></div>`),im=await imageData('C5-049-05',256);let p={x:20,y:20};
 function update(){const out=X.noise(im.gray,'gaussian',num(r,'residual-sigma')/255,17),res=Float64Array.from(out,(v,i)=>v-im.gray[i]),i=p.y*im.w+p.x;paint(g(r,'residual-in'),im.gray,im.w,im.h,p);paint(g(r,'residual-out'),out,im.w,im.h,p);chart(g(r,'residual-hist'),[{values:C.histogram(Float64Array.from(res,v=>v+128)),label:'噪声值 + 128'}],{bars:true});chart(g(r,'observed-hist'),[{values:C.histogram(out),label:'显示灰度'}],{bars:true});g(r,'residual-info').textContent=`原值 ${im.gray[i]} + 噪声 ${res[i].toFixed(2)} = 观测 ${out[i].toFixed(2)}。随机种子固定；观测图及其直方图在显示时截断到0–255，噪声读数由未截断数据计算。`;finish(r,out);}
 pixelClick(g(r,'residual-in'),im,(x,y)=>{p={x,y};update();});onControls(r,update);update();
};
initializers['restoration-window-lab']=async section=>{
 const r=mount(section,
  `<div class="controls" style="margin-bottom:14px">${
   select('rw-source','含噪输入图像',[
    ['ch3-2-circuit-pepper','受椒噪声污染的电路板（验证 Q > 0 去椒噪声，几何/谐波遇 0 塌成黑块）'],
    ['ch3-2-circuit-salt','受盐噪声污染的电路板（验证谐波与 Q < 0 去盐噪声，Q > 0 放大亮块）'],
    ['C5-023-01','受高斯随机噪声污染的人像（对比算术均值与几何均值）']
   ],'ch3-2-circuit-pepper')
  }</div>`+
  `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end;margin-bottom:14px">`+
   figure('rw-in','含噪输入原图 g（点击选取 3×3 窗口）')+
   figure('rw-arith','① 算术均值滤波（Q = 0）')+
   figure('rw-geom','② 几何均值滤波')+
   `<div aria-hidden="true"></div>`+
   figure('rw-harm','③ 谐波均值滤波（Q = −1）')+
   `<div style="display:flex;flex-direction:column;gap:6px;min-width:0">`+
    `<div style="background:#f4f7f3;border:1px solid #d5e0da;border-radius:5px;padding:6px 10px">`+
     `<label for="window-q" style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:600;color:#1d4e49;margin-bottom:2px">`+
      `<span>反谐波阶数 Q</span><output id="window-q-value">1.5</output>`+
     `</label>`+
     `<input id="window-q" type="range" min="-2" max="2" step="0.5" value="1.5" style="width:100%;margin:0">`+
    `</div>`+
    figure('rw-contra','④ 反谐波均值滤波（阶数 Q）')+
   `</div>`+
  `</div>`+
  `<div id="window-values" class="calc"></div><div id="window-results" class="result-strip"></div>`
 );

 let curKey='',im=null,arithImg=null,geomImg=null,harmImg=null,p={x:80,y:80},serial=0;

 function precomputeFixedMeans(gray,w,h){
  const N=w*h;
  const ar=new Float64Array(N),ge=new Float64Array(N),ha=new Float64Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let s=0,logS=0,invS=0,hasZero=false;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const v=C.sample(gray,w,h,x+dx,y+dy);
    s+=v;
    if(v<=0.5)hasZero=true;
    else{logS+=Math.log(v);invS+=1/v;}
   }
   const idx=y*w+x;
   ar[idx]=s/9;
   ge[idx]=hasZero?0:Math.exp(logS/9);
   ha[idx]=hasZero?0:9/invS;
  }
  return {ar,ge,ha};
 }

 function computeContraharmonic(gray,w,h,Q){
  if(Math.abs(Q)<1e-9)return Float64Array.from(arithImg);
  const N=w*h,out=new Float64Array(N);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let numS=0,denS=0,hasZero=false;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const v=C.sample(gray,w,h,x+dx,y+dy);
    if(v<=0.5){
     hasZero=true;
     if(Q>0){/* 0^Q = 0, contributes 0 */}
    }else{
     const vq=Math.pow(v,Q);
     denS+=vq;numS+=vq*v;
    }
   }
   const idx=y*w+x;
   out[idx]=(hasZero&&Q<0)?0:(denS>1e-12?C.clamp(numS/denS,0,255):0);
  }
  return out;
 }

 function bindClick(cv){
  cv.classList.add('clickable');
  cv.onclick=e=>{
   if(!im)return;
   const b=cv.getBoundingClientRect();
   const scale=Math.min(b.width/im.w,b.height/im.h);
   const ox=(b.width-scale*im.w)/2,oy=(b.height-scale*im.h)/2;
   p={
    x:C.clamp(Math.floor((e.clientX-b.left-ox)/scale),0,im.w-1),
    y:C.clamp(Math.floor((e.clientY-b.top-oy)/scale),0,im.h-1)
   };
   renderCurrent();
  };
 }
 for(const id of ['rw-in','rw-arith','rw-geom','rw-harm','rw-contra'])bindClick(g(r,id));

 function renderCurrent(){
  if(!im)return;
  const Q=num(r,'window-q');
  const qOut=g(r,'window-q-value');
  if(qOut)qOut.textContent=(Q>0?'+':'')+Q.toFixed(1);
  const contraImg=computeContraharmonic(im.gray,im.w,im.h,Q);

  paint(g(r,'rw-in'),im.gray,im.w,im.h,p);
  paint(g(r,'rw-arith'),arithImg,im.w,im.h,p);
  paint(g(r,'rw-geom'),geomImg,im.w,im.h,p);
  paint(g(r,'rw-harm'),harmImg,im.w,im.h,p);
  paint(g(r,'rw-contra'),contraImg,im.w,im.h,p);

  const a=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)a.push(Math.round(C.sample(im.gray,im.w,im.h,p.x+dx,p.y+dy)));
  const idx=p.y*im.w+p.x;
  const mean=arithImg[idx],geo=geomImg[idx],harm=harmImg[idx],contra=contraImg[idx];
  const hasZero=a.some(v=>v<=0);
  const harmTxt=hasZero?'0.00（含 0 塌缩）':harm.toFixed(2);
  const contraTxt=(hasZero&&Q<0)?'0.00（Q<0 遇 0 塌缩）':contra.toFixed(2);

  g(r,'window-values').textContent=
   `选中位置 (列 ${p.x}, 行 ${p.y}) 的 3×3 邻域样本：[${a.join(', ')}]（中心像素 g = ${a[4]}）`;
  g(r,'window-results').textContent=
   `同窗四类均值输出 → ① 算术均值：${mean.toFixed(2)} ｜ ② 几何均值：${geo.toFixed(2)}${hasZero?'（含 0 归零）':''} ｜ ③ 谐波均值：${harmTxt} ｜ ④ 反谐波均值 (Q = ${(Q>0?'+':'')+Q.toFixed(1)})：${contraTxt}。`;
  finish(r,[mean,geo,harm,contra]);
 }

 async function updateSource(){
  const run=++serial,srcKey=value(r,'rw-source');
  if(srcKey!==curKey){
   const loaded=await imageData(srcKey,200);
   if(run!==serial)return;
   curKey=srcKey;im=loaded;
   const fixed=precomputeFixedMeans(im.gray,im.w,im.h);
   arithImg=fixed.ar;geomImg=fixed.ge;harmImg=fixed.ha;
   // Pick a default point right on a pepper/salt dot if available so 3x3 difference is vivid immediately!
   let best={x:Math.floor(im.w*0.5),y:Math.floor(im.h*0.5)};
   if(srcKey==='ch3-2-circuit-pepper'){
    for(let y=20;y<im.h-20;y++)for(let x=20;x<im.w-20;x++){
     if(im.gray[y*im.w+x]===0&&im.gray[y*im.w+x+1]>120){best={x,y};y=im.h;break;}
    }
    g(r,'window-q').value='1.5';
   }else if(srcKey==='ch3-2-circuit-salt'){
    for(let y=20;y<im.h-20;y++)for(let x=20;x<im.w-20;x++){
     if(im.gray[y*im.w+x]>=250&&im.gray[y*im.w+x+1]<140){best={x,y};y=im.h;break;}
    }
    g(r,'window-q').value='-1.5';
   }else{
    g(r,'window-q').value='0';
   }
   p=best;
  }
  renderCurrent();
 }

 g(r,'rw-source').addEventListener('change',updateSource);
 g(r,'window-q').addEventListener('input',renderCurrent);
 await updateSource();
};
initializers['adaptive-local-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('adap-var','估计噪声方差 σ²_η',0,1500,25,350)}${select('adap-size','窗口大小',[['5','5×5'],['7','7×7']],'7')}</div><div class="image-triple">${figure('adap-in','含噪输入图 g（点击像素）')}${figure('adap-mean','固定算术均值 m_L（边缘变糊）')}${figure('adap-out','自适应局部降噪 f̂（平滑且保边）')}</div><div class="source-credit" id="adap-credit"></div><div id="adap-calc" class="calc"></div><div id="adap-info" class="result-strip"></div>`),im=await imageData('C5-023-01',256);let p={x:Math.floor(im.w*0.52),y:Math.floor(im.h*0.42)};
 function update(){
  const n=num(r,'adap-size'),rad=(n-1)/2,m=n*n,noiseVar=num(r,'adap-var'),N=im.w*im.h;
  const meanImg=new Float64Array(N),varImg=new Float64Array(N),out=new Float64Array(N);
  for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
   let s1=0,s2=0;
   for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const v=C.sample(im.gray,im.w,im.h,x+dx,y+dy);s1+=v;s2+=v*v;}
   const mu=s1/m,vL=Math.max(0,s2/m-mu*mu),idx=y*im.w+x,gv=im.gray[idx],w=noiseVar===0?0:(vL>0?Math.min(1,noiseVar/vL):1);
   meanImg[idx]=mu;varImg[idx]=vL;out[idx]=gv-w*(gv-mu);
  }
  const idx=p.y*im.w+p.x,gv=im.gray[idx],mu=meanImg[idx],vL=varImg[idx],w=noiseVar===0?0:(vL>0?Math.min(1,noiseVar/vL):1),fv=out[idx];
  paint(g(r,'adap-in'),im.gray,im.w,im.h,p);paint(g(r,'adap-mean'),meanImg,im.w,im.h,p);paint(g(r,'adap-out'),out,im.w,im.h,p);
  g(r,'adap-credit').textContent=credit(im);
  g(r,'adap-calc').textContent=`选中点（列 ${p.x}，行 ${p.y}）：观测 g = ${gv.toFixed(1)}，${n}×${n} 局部均值 m_L = ${mu.toFixed(2)}，局部方差 σ²_L = ${vL.toFixed(1)}｜权重 w = min(1, ${noiseVar} / ${vL.toFixed(1)}) = ${w.toFixed(3)}｜输出 f̂ = ${gv.toFixed(1)} − ${w.toFixed(3)} × (${gv.toFixed(1)} − ${mu.toFixed(2)}) = ${fv.toFixed(2)}。`;
  g(r,'adap-info').textContent=noiseVar===0?'当前 σ²_η = 0（情形①）：全图权重 w = 0，原样输出观测值 g。':w>0.75?`当前点处于平滑背景区（情形③，σ²_L ≈ σ²_η）：权重 w = ${w.toFixed(2)} 接近 1，输出贴近局部均值 m_L 以强力抹平噪声。`:w<0.25?`当前点跨越高反差边缘/五官细节（情形②，σ²_L ≫ σ²_η）：权重 w = ${w.toFixed(2)} 接近 0，自动切断模糊、保护真实边缘！`:`当前点处于过渡纹理区：权重 w = ${w.toFixed(2)} 在原值 g 与局部均值 m_L 之间折中加权。`;
  finish(r,out);
 }
 pixelClick(g(r,'adap-in'),im,(x,y)=>{p={x,y};update();});g(r,'adap-in').classList.add('clickable');onControls(r,update);update();
};
initializers['rgb-inspect-lab']=async section=>{
 const r=mount(section,`<div class="image-pair">${figure('rgb-original','彩色金鱼原图：点击像素')}${figure('rgb-red','R 通道')}</div><div class="image-pair">${figure('rgb-green','G 通道')}${figure('rgb-blue','B 通道')}</div><div id="rgb-readout" class="result-strip"></div>`),im=await imageData('C6-055-00',320);let p={x:Math.floor(im.w/2),y:Math.floor(im.h/2)};
 function update(){paint(g(r,'rgb-original'),im.rgb,im.w,im.h,p,true);['red','green','blue'].forEach((name,c)=>paint(g(r,'rgb-'+name),Float64Array.from(im.gray,(_,i)=>im.rgb[i*4+c]),im.w,im.h,p));const i=(p.y*im.w+p.x)*4,a=Array.from(im.rgb.slice(i,i+3));g(r,'rgb-readout').textContent=`列 ${p.x}，行 ${p.y}；RGB=(${a.join(', ')})；立方体坐标=(${a.map(v=>(v/255).toFixed(3)).join(', ')})；理想 CMY=(${a.map(v=>(1-v/255).toFixed(3)).join(', ')})。`;finish(r,a);}
 pixelClick(g(r,'rgb-original'),im,(x,y)=>{p={x,y};update();});update();
};


const originalPseudo=initializers['pseudocolor-lab'];
initializers['pseudocolor-lab']=async section=>{await originalPseudo(section);const r=section.querySelector('.lab-mount'),readout=document.createElement('div');readout.className='calc';r.append(readout);const canvas=g(r,'pseudo-in');canvas.onclick=e=>{const box=canvas.getBoundingClientRect(),scale=Math.min(box.width/canvas.width,box.height/canvas.height),ox=(box.width-canvas.width*scale)/2,oy=(box.height-canvas.height*scale)/2,x=C.clamp(Math.floor((e.clientX-box.left-ox)/scale),0,canvas.width-1),y=C.clamp(Math.floor((e.clientY-box.top-oy)/scale),0,canvas.height-1),v=canvas.getContext('2d').getImageData(x,y,1,1).data[0],rgb=g(r,'pseudo-out').getContext('2d').getImageData(x,y,1,1).data;readout.textContent=`列 ${x}，行 ${y}：灰度 ${v}；当前叠加后 RGB=(${rgb[0]},${rgb[1]},${rgb[2]})。将 α 调为1可读取纯色表映射，改变参数后重新点击读取。`;};};
const stageButton=(r,label,fn)=>{const b=document.createElement('button');b.textContent=label;r.querySelector('.controls').append(b);b.onclick=fn;return b;};
const bwImage=async(key='chip',size=96)=>{const im=await imageData(key,size);return {...im,a:Uint8Array.from(im.gray,v=>v>128)};};
const paintMask=(r,id,a,im,p=null)=>paint(g(r,id),binary(a),im.w,im.h,p);
const numericGrid=(a,width)=>'<table class="data-table"><tbody>'+Array.from({length:Math.ceil(a.length/width)},(_,y)=>'<tr>'+a.slice(y*width,y*width+width).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
initializers['morph-step-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('mstep-op','逐点判定',[['erode','腐蚀'],['dilate','膨胀']],'erode')}</div><div class="image-pair">${figure('mstep-in','芯片二值掩膜：点击内部、边缘或背景位置')}${figure('mstep-out','整图结果')}</div><div id="mstep-info" class="result-strip"></div>`),im=await bwImage();let p={x:Math.floor(im.w/2),y:Math.floor(im.h/2)};
 function update(){const op=value(r,'mstep-op'),k=X.offsets(1,'cross'),v=k.map(([dx,dy])=>{let x=p.x+dx,y=p.y+dy;return x<0||y<0||x>=im.w||y>=im.h?0:im.a[y*im.w+x];}),out=X.morph(im.a,im.w,im.h,1,'cross',op);paintMask(r,'mstep-in',im.a,im,p);paintMask(r,'mstep-out',out,im,p);g(r,'mstep-info').textContent=`十字结构元原点位于列 ${p.x}、行 ${p.y}，覆盖上、左、中、右、下 5 个像素值依次为 [${v.join(', ')}]｜${op==='erode'?'腐蚀要求 5 个位置全部为 1 才保留前景':'膨胀只要 5 个位置中至少有 1 个为 1 就输出前景'}，因此该点输出为 ${out[p.y*im.w+p.x]}。`;finish(r,out);}
 pixelClick(g(r,'mstep-in'),im,(x,y)=>{p={x,y};update();});onControls(r,update);update();
};
initializers['opening-steps-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('ostep-op','操作',[['open','开运算'],['close','闭运算']],'open')}${range('ostep-radius','十字结构元半径',1,4,1,1)}${range('ostep-stage','展示步骤',0,2,1,0)}</div><div class="image-triple">${figure('ostep-in','输入二值图')}<div id="ostep-one" hidden>${figure('ostep-mid','第一步')}</div><div id="ostep-two" hidden>${figure('ostep-out','第二步')}</div></div><div id="ostep-info" class="result-strip"></div>`),im=await bwImage();
 function update(){const op=value(r,'ostep-op'),rad=num(r,'ostep-radius'),mid=X.morph(im.a,im.w,im.h,rad,'cross',op==='open'?'erode':'dilate'),out=X.morph(im.a,im.w,im.h,rad,'cross',op),step=num(r,'ostep-stage');paintMask(r,'ostep-in',im.a,im);paintMask(r,'ostep-mid',mid,im);paintMask(r,'ostep-out',out,im);g(r,'ostep-one').hidden=step<1;g(r,'ostep-two').hidden=step<2;g(r,'ostep-info').textContent=`${op==='open'?'先腐蚀，再膨胀':'先膨胀，再腐蚀'}。前景像素：${im.a.reduce((a,b)=>a+b,0)} → ${mid.reduce((a,b)=>a+b,0)} → ${out.reduce((a,b)=>a+b,0)}。在扩大的零背景上完成两步，再裁回原尺寸。`;finish(r,out);}onControls(r,update);update();
};
initializers['hitmiss-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('hit-mode','模板',[['isolated','孤立点：中心前景，周围背景'],['end','向上端点：中心和下方前景，上方三点背景']],'end')}</div>${figure('hit-in','输入二值图：点击检查模板')}<div id="hit-grid"></div><div id="hit-info" class="result-strip"></div>`),im=await bwImage();let p={x:Math.floor(im.w/2),y:Math.floor(im.h/2)};
 function update(){const pattern=value(r,'hit-mode')==='isolated'?[0,0,0,0,1,0,0,0,0]:[0,0,0,-1,1,-1,-1,1,-1],cells=[],vals=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){let xx=p.x+x,yy=p.y+y;vals.push(xx<0||yy<0||xx>=im.w||yy>=im.h?0:im.a[yy*im.w+xx]);}let pass=true;pattern.forEach((v,i)=>{if(v>=0&&v!==vals[i])pass=false;cells.push(`${vals[i]} / ${v<0?'无关':v?'前景':'背景'}`);});paintMask(r,'hit-in',im.a,im,p);g(r,'hit-grid').innerHTML=numericGrid(cells,3);g(r,'hit-info').textContent=`每格为“当前值 / 模板要求”；${pass?'所有要求满足，输出1':'有要求不满足，输出0'}。无关位置不参与判定。`;finish(r,[...vals,Number(pass)]);}pixelClick(g(r,'hit-in'),im,(x,y)=>{p={x,y};update();});onControls(r,update);update();
};
initializers['fill-process-lab']=async section=>{
 const r=mount(section,`<div class="controls">${range('fill-step','背景传播轮数',0,200,1,0)}</div><div class="image-triple">${figure('fill-in','原前景')}${figure('fill-seen','边框可到达的背景')}${figure('fill-out','当前未到达区域（含前景）')}</div><div id="fill-info" class="result-strip"></div>`),im=await bwImage(),complete=X.fillSteps(im.a,im.w,im.h);stageButton(r,'传播至稳定',()=>{g(r,'fill-step').value=200;ranges(r);update();});function update(){const q=X.fillSteps(im.a,im.w,im.h,num(r,'fill-step'));paintMask(r,'fill-in',im.a,im);paintMask(r,'fill-seen',q.seen,im);paintMask(r,'fill-out',q.filled,im);let stable=q.seen.every((v,i)=>v===complete.seen[i]);g(r,'fill-info').textContent=`背景使用4邻接，标记为边框背景，掩膜为原图背景。${stable?'已稳定：右图为填孔结果。':'传播尚未结束，右图还含未访问的外部背景，不能作为最终填孔结果。'}`;finish(r,q.seen);}onControls(r,update);update();
};
initializers['skeleton-layer-lab']=async section=>{
 const im=await bwImage('chip',64),res=X.skeletonLayers(im.a,im.w,im.h),r=mount(section,`<div class="controls">${range('sk-layer','腐蚀层 k',0,Math.max(0,res.layers.length-1),1,0)}</div><div class="image-triple">${figure('sk-in','原图')}${figure('sk-layer-view','本层骨架 Sₖ')}${figure('sk-rebuild','前 k 层重建的并集')}</div><div id="sk-info" class="result-strip"></div>`);function update(){const k=num(r,'sk-layer'),combined=new Uint8Array(im.a.length);for(let j=0;j<=k;j++){let a=res.layers[j];for(let n=0;n<j;n++)a=X.morph(a,im.w,im.h,1,'cross','dilate');a.forEach((v,i)=>{if(v)combined[i]=1;});}paintMask(r,'sk-in',im.a,im);paintMask(r,'sk-layer-view',res.layers[k],im);paintMask(r,'sk-rebuild',combined,im);g(r,'sk-info').textContent=`本层先腐蚀${k}次，再减去其开运算。重建时将 Sₖ 膨胀 k 次；全部${res.layers.length}层合并后，与原图不同的像素数为 ${res.reconstructed.reduce((n,v,i)=>n+(v!==im.a[i]),0)}。使用十字结构元，保留每层尺度。`;finish(r,combined);}onControls(r,update);update();
};
initializers['hough-voting-lab']=async section=>{
 const im=await imageData('C10-1-093-00',216);
 const rawEdge=X.canny(im.gray,im.w,im.h,1.05,.09,.26).values;
 const edge=new Uint8Array(rawEdge.length),points=[];
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){
  const i=y*im.w+x;
  if(x>=4&&x<im.w-4&&y>=4&&y<im.h-4&&rawEdge[i]){edge[i]=1;points.push({x,y});}
 }
 const q=X.houghVotes(points,im.w,im.h,points.length);
 let maxVote=1;
 for(let i=0;i<q.votes.length;i++)if(q.votes[i]>maxVote)maxVote=q.votes[i];
 // Greedy 2D NMS (houghpeaks style) to extract up to Top 100 distinct accumulator peaks
 const work=Int32Array.from(q.votes),peaks=[];
 const supT=4,supR=6;
 for(let k=0;k<100;k++){
  let bestIdx=-1,bestV=0;
  for(let i=0;i<work.length;i++)if(work[i]>bestV){bestV=work[i];bestIdx=i;}
  if(bestIdx<0||bestV<4)break;
  const bt=bestIdx%q.W,br=Math.floor(bestIdx/q.W);
  peaks.push({idx:bestIdx,t:bt,r:br,thetaDeg:bt-90,rho:br-q.R,votes:bestV});
  for(let dr=-supR;dr<=supR;dr++){
   const rr=br+dr;if(rr<0||rr>=q.H)continue;
   for(let dt=-supT;dt<=supT;dt++){
    let tt=bt+dt;
    if(tt<0){tt+=q.W;const mr=2*q.R-rr;if(mr>=0&&mr<q.H)work[mr*q.W+tt]=0;}
    else if(tt>=q.W){tt-=q.W;const mr=2*q.R-rr;if(mr>=0&&mr<q.H)work[mr*q.W+tt]=0;}
    else work[rr*q.W+tt]=0;
   }
  }
 }
 const maxK=Math.max(1,peaks.length);
 // Prebuild hot colormap RGBA buffer for accumulator H(theta, rho)
 const accRgba=new Uint8ClampedArray(q.W*q.H*4);
 for(let i=0;i<q.votes.length;i++){
  const u=Math.pow(q.votes[i]/maxVote,0.62);
  accRgba[i*4]=Math.min(255,Math.round(255*Math.min(1,u*2.5)));
  accRgba[i*4+1]=Math.min(255,Math.round(255*Math.max(0,Math.min(1,(u-0.36)*2.4))));
  accRgba[i*4+2]=Math.min(255,Math.round(255*Math.max(0,(u-0.74)*3.8)));
  accRgba[i*4+3]=255;
 }
 const edgeBg=Float64Array.from(edge,v=>v?232:16);
 const r=mount(section,
  `<div class="controls">${range('hv-topk','累加器最强峰值数 Top-K（从最强峰向较强峰扩展）',1,maxK,1,Math.min(10,maxK))}</div>`+
  `<div class="image-triple">`+
   `${figure('hv-orig','① 输入建筑灰度原图')}`+
   `${figure('hv-in','② Canny 边缘与前 K 条对应直线')}`+
   `${figure('hv-acc','③ Hough 累加器 H(θ, ρ) 与前 K 个峰值点（可点击选峰）')}`+
  `</div><div id="hv-info" class="result-strip"></div>`
 );
 let selectedRank=0;
 function drawInfiniteLine(ctx,thetaDeg,rho,w,h,color,lw){
  const th=thetaDeg*Math.PI/180,ct=Math.cos(th),st=Math.sin(th);
  ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();
  if(Math.abs(st)>0.02){
   ctx.moveTo(0,rho/st);
   ctx.lineTo(w,(rho-w*ct)/st);
  }else{
   ctx.moveTo(rho/ct,0);
   ctx.lineTo(rho/ct,h);
  }
  ctx.stroke();
 }
 function update(){
  const topK=Math.min(maxK,Math.max(1,num(r,'hv-topk')));
  if(selectedRank>=topK)selectedRank=topK-1;
  paint(g(r,'hv-orig'),im.gray,im.w,im.h);
  paint(g(r,'hv-in'),edgeBg,im.w,im.h);
  paint(g(r,'hv-acc'),accRgba,q.W,q.H,null,true);
  const cEdge=g(r,'hv-in').getContext('2d'),cAcc=g(r,'hv-acc').getContext('2d');
  for(let k=topK-1;k>=0;k--){
   if(k===selectedRank)continue;
   const pk=peaks[k];
   drawInfiniteLine(cEdge,pk.thetaDeg,pk.rho,im.w,im.h,'rgba(34,197,94,0.78)',1.35);
   cAcc.strokeStyle='#38bdf8';cAcc.lineWidth=1.3;
   cAcc.beginPath();cAcc.arc(pk.t+0.5,pk.r+0.5,3.2,0,Math.PI*2);cAcc.stroke();
  }
  const sel=peaks[selectedRank];
  if(sel){
   drawInfiniteLine(cEdge,sel.thetaDeg,sel.rho,im.w,im.h,'#38bdf8',2.2);
   cAcc.strokeStyle='#ffffff';cAcc.fillStyle='#22d3ee';cAcc.lineWidth=1.8;
   cAcc.beginPath();cAcc.arc(sel.t+0.5,sel.r+0.5,4.6,0,Math.PI*2);cAcc.fill();cAcc.stroke();
   const pFirst=peaks[0],pLast=peaks[topK-1];
   g(r,'hv-info').textContent=`当前展示最强前 ${topK} 个累加器峰值（票数范围：第 1 峰 ${pFirst.votes} 票 → 第 ${topK} 峰 ${pLast.votes} 票）。青色高亮为第 ${selectedRank+1} 峰：θ = ${sel.thetaDeg}°，ρ = ${sel.rho} 像素，共获 ${sel.votes} 票（点击右图任意青色峰值圆圈可单独高亮对应直线）。`;
  }
  finish(r,q.votes.slice(0,180));
 }
 pixelClick(g(r,'hv-acc'),{w:q.W,h:q.H},(x,y)=>{
  const topK=Math.min(maxK,Math.max(1,num(r,'hv-topk')));
  let best=0,bestD=1e9;
  for(let k=0;k<topK;k++){
   const d=Math.hypot(peaks[k].t-x,peaks[k].r-y);
   if(d<bestD){bestD=d;best=k;}
  }
  selectedRank=best;update();
 });
 onControls(r,()=>{selectedRank=Math.min(maxK-1,Math.max(0,num(r,'hv-topk')-1));update();});
 update();
};
initializers['otsu-calculation-lab']=async section=>{
 const im=await imageData('C2-069-00',220),hist=C.histogram(im.gray),N=im.gray.length,best=X.otsu(im.gray);
 const meanG=hist.reduce((s,v,i)=>s+v*i,0)/N;
 const varG=hist.reduce((s,v,i)=>s+v*(i-meanG)**2,0)/N;
 const withinCurve=new Float64Array(256),betweenCurve=new Float64Array(256),totalCurve=new Float64Array(256).fill(varG);
 for(let k=0;k<256;k++){
  const n0=hist.slice(0,k+1).reduce((a,b)=>a+b,0),n1=N-n0;
  if(!n0||!n1){withinCurve[k]=varG;betweenCurve[k]=0;continue;}
  const mu0=hist.slice(0,k+1).reduce((s,v,i)=>s+v*i,0)/n0;
  const mu1=hist.slice(k+1).reduce((s,v,i)=>s+v*(i+k+1),0)/n1;
  const sb=(n0/N)*(n1/N)*(mu0-mu1)**2;
  betweenCurve[k]=sb;withinCurve[k]=Math.max(0,varG-sb);
 }
 const r=mount(section,`<div class="controls">${range('oc-th','滑动候选阈值 T',1,254,1,best.threshold)}<button id="oc-jump-best" type="button" class="primary">定位最优阈值 T* = ${best.threshold}</button></div><div class="image-pair">${figure('oc-in','米粒灰度原图')}${figure('oc-out','当前阈值 T 二值分割结果')}</div><div class="plots">${plot('oc-hist','灰度直方图（橙线为当前阈值 T，两侧圆点标示类均值 μ₀, μ₁）')}${plot('oc-vars','类间方差 σ²_B(T) 与加权类内方差 σ²_W(T) 联动曲线')}</div><div id="oc-info" class="calc"></div>`);
 function drawOtsuHist(canvas,t,mu0,mu1){
  chart(canvas,[{values:hist,label:'像素频数'}],{bars:true,selected:t,xEnd:255});
  const ctx=canvas.getContext('2d'),left=44,right=18,top=18,W=canvas.width-left-right,H=canvas.height-top-29;
  const tx=left+W*t/255,bx=left+W*best.threshold/255;
  ctx.strokeStyle='#267b70';ctx.setLineDash([4,3]);ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(bx,top);ctx.lineTo(bx,top+H);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#d95f30';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(tx,top);ctx.lineTo(tx,top+H);ctx.stroke();
  if(Number.isFinite(mu0)&&Number.isFinite(mu1)){
   for(const [m,col,lbl] of [[mu0,'#526b84','μ₀'],[mu1,'#bb5a2a','μ₁']]){
    const mx=left+W*m/255;
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(mx,top+H-6,4,0,2*Math.PI);ctx.fill();
    ctx.font='bold 10px Segoe UI';ctx.fillText(lbl,mx-6,top+H-13);
   }
  }
 }
 function update(){
  const t=num(r,'oc-th'),n0=hist.slice(0,t+1).reduce((a,b)=>a+b,0),n1=N-n0;
  const s0=hist.slice(0,t+1).reduce((s,v,i)=>s+v*i,0),s1=hist.reduce((s,v,i)=>s+v*i,0)-s0;
  const mu0=n0?s0/n0:NaN,mu1=n1?s1/n1:NaN,out=Uint8Array.from(im.gray,v=>v>t);
  paint(g(r,'oc-in'),im.gray,im.w,im.h);paintMask(r,'oc-out',out,im);
  drawOtsuHist(g(r,'oc-hist'),t,mu0,mu1);
  chart(g(r,'oc-vars'),[
   {values:betweenCurve,label:'类间方差 σ²_B(T)',color:'#267b70'},
   {values:withinCurve,label:'加权类内方差 σ²_W(T)',color:'#c26738'},
   {values:totalCurve,label:'总方差 σ²_G（恒定和）',color:'#9aa8a0'}
  ],{min:0,max:varG*1.08,selected:t,xEnd:255});
  g(r,'oc-info').textContent=n0&&n1
   ?`候选阈值 T = ${t}（Otsu 最优 T* = ${best.threshold}）｜ω₀ = ${(n0/N).toFixed(3)}，ω₁ = ${(n1/N).toFixed(3)}；μ₀ = ${mu0.toFixed(1)}，μ₁ = ${mu1.toFixed(1)}｜类间方差 σ²_B(T) = ${betweenCurve[t].toFixed(1)}，加权类内方差 σ²_W(T) = ${withinCurve[t].toFixed(1)}，二者之和恒等于全图总方差 σ²_G = ${varG.toFixed(1)}。`
   :'当前阈值使某一类为空集，请将阈值移入有效灰度范围。';
  finish(r,out);
 }
 g(r,'oc-jump-best').onclick=()=>{g(r,'oc-th').value=best.threshold;ranges(r);update();};
 onControls(r,update);update();
};
initializers['watershed-process-lab']=async section=>{
 const im=await bwImage('C10-2-049-01',96),d=X.euclideanInside(im.a,im.w,im.h),r=mount(section,`<div class="controls">${range('ws-level','从最低点升水位（%）',0,100,1,0)}</div><div class="image-triple">${figure('ws-mask','二值前景掩膜：点击前景添加/移除标记')}${figure('ws-distance','到最近背景的欧氏距离：亮处更厚')}${figure('ws-flood','负距离地形上的标记传播')}</div><div id="ws-info" class="result-strip"></div>`);let seeds=[];const comp=X.components(im.a,im.w,im.h,4);for(let c=1;c<=comp.count;c++){let best=-1;for(let i=0;i<d.length;i++)if(comp.labels[i]===c&&(best<0||d[i]>d[best]))best=i;if(best>=0)seeds.push(best);}let q;function calculate(){q=X.floodMarkers(im.a,im.w,im.h,d,seeds);}function update(){const max=Math.max(...d),level=-max*(1-num(r,'ws-level')/100),labels=Int32Array.from(q.labels,(v,i)=>q.cost[i]<=level?v:0);paintMask(r,'ws-mask',im.a,im);let ctx=g(r,'ws-mask').getContext('2d');ctx.fillStyle='#f55';seeds.forEach(i=>ctx.fillRect(i%im.w-1,Math.floor(i/im.w)-1,3,3));paint(g(r,'ws-distance'),scale(d),im.w,im.h);const rgb=labelRgb(im.gray,labels);for(let i=0;i<labels.length;i++)if(labels[i]&&q.lines[i]&&num(r,'ws-level')===100){rgb[i*4]=255;rgb[i*4+1]=255;rgb[i*4+2]=255;}paint(g(r,'ws-flood'),rgb,im.w,im.h,null,true);g(r,'ws-info').textContent=`当前共 ${seeds.length} 个内部标记，水位高度 ${level.toFixed(2)}。计算网格 ${im.w}×${im.h}（白色为前景）；点击粘连目标的不同内部位置可增删标记，再将水位升至 100%，观察 4-邻接漫水相遇处筑起的白色分水坝。`;finish(r,labels);}stageButton(r,'清空标记',()=>{seeds=[];calculate();update();});pixelClick(g(r,'ws-mask'),im,(x,y)=>{let i=y*im.w+x;if(!im.a[i])return;let near=seeds.findIndex(j=>Math.hypot(j%im.w-x,Math.floor(j/im.w)-y)<4);if(near>=0)seeds.splice(near,1);else seeds.push(i);calculate();update();});calculate();onControls(r,update);update();
};
initializers['split-merge-lab']=async section=>{
 const im=await imageData('C10-2-064-00',256),r=mount(section,`<div class="controls">${range('sm-depth','最大分裂层数',0,6,1,4)}${range('sm-sigma','允许区域标准差',0,60,2,18)}</div><div class="image-triple">${figure('sm-in','① 摄影师灰度原图')}${figure('sm-split','② 四叉树分裂区域（红线边框叠加）')}${figure('sm-merged','③ 相邻同质块合并后（红线边框叠加）')}</div><div id="sm-info" class="result-strip"></div>`);
 function overlayRedBorders(gray,labels,w,h){
  const out=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,L=labels[i];
   const isBorder=(x+1<w&&labels[i+1]!==L)||(y+1<h&&labels[i+w]!==L)||(x>0&&labels[i-1]!==L&&false);
   if(isBorder){out[i*4]=228;out[i*4+1]=38;out[i*4+2]=38;}
   else{const v=Math.round(gray[i]);out[i*4]=v;out[i*4+1]=v;out[i*4+2]=v;}
   out[i*4+3]=255;
  }
  return out;
 }
 function update(){const q=X.splitMerge(im.gray,im.w,im.h,num(r,'sm-sigma'),num(r,'sm-depth'));paint(g(r,'sm-in'),im.gray,im.w,im.h);paint(g(r,'sm-split'),overlayRedBorders(im.gray,q.raw,im.w,im.h),im.w,im.h,null,true);paint(g(r,'sm-merged'),overlayRedBorders(im.gray,q.merged,im.w,im.h),im.w,im.h,null,true);g(r,'sm-info').textContent=`四叉树递归分裂共得到 ${q.regions.length} 个方形叶区域；对 4-邻接相邻区域检验并集标准差 ≤ ${num(r,'sm-sigma')} 并迭代合并后，平坦背景与大衣内部的人工方形网格缝隙消退，最终合并为 ${new Set(q.merged).size} 个连通区域。`;finish(r,q.merged);}onControls(r,update);update();
};
const courseContour=()=>{let x=0,y=0;const dx=[1,1,0,-1,-1,-1,0,1],dy=[0,-1,-1,-1,0,1,1,1],codes=Array.from('00056664442131',Number),p=[];for(const c of codes){p.push([x,y]);x+=dx[c];y+=dy[c];}return {points:p,codes};};
function drawContour(canvas,points,highlight=-1,other=null){canvas.width=420;canvas.height=300;const ctx=canvas.getContext('2d');ctx.fillStyle='#fafcf9';ctx.fillRect(0,0,420,300);const all=other?points.concat(other):points,xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),xmin=Math.min(...xs)-1,xmax=Math.max(...xs)+1,ymin=Math.min(...ys)-1,ymax=Math.max(...ys)+1,scale=Math.min(360/(xmax-xmin),240/(ymax-ymin)),xy=p=>[30+(p[0]-xmin)*scale,30+(p[1]-ymin)*scale];function line(p,color){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();p.forEach((v,i)=>{const [x,y]=xy(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.stroke();}line(points,'#7c8a83');if(other)line(other,'#c26932');if(highlight>=0){const [x,y]=xy(points[highlight%points.length]);ctx.fillStyle='#d54031';ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();}}
initializers['chain-walk-lab']=section=>{
 const data=courseContour(),r=mount(section,`<div class="controls">${range('cw-step','已走步数',0,14,1,0)}</div>${figure('cw-view','沿 8 方向链码逐步跟踪闭合边界')}<div id="cw-info" class="calc"></div>`);
 function update(){const n=num(r,'cw-step'),p=data.points[n%14],prev=data.points[(n+13)%14];drawContour(g(r,'cw-view'),data.points,n);g(r,'cw-info').textContent=`链码：${data.codes.slice(0,n).join('')||'尚未出发'}。${n?`第${n}步方向码${data.codes[n-1]}：从(${prev})加上位移(${p[0]-prev[0]},${p[1]-prev[1]})，到达(${p})。`:'起点(0,0)。'}坐标x向右、y向下，方向0向右，方向2向上；14步后回到起点。`;finish(r,[n,...p]);}onControls(r,update);update();
};
initializers['contour-process-lab']=section=>{
 const data=courseContour(),r=mount(section,`<div class="controls">${range('ct-point','当前边界点',0,13,1,0)}${range('ct-keep','保留每侧频率项数',0,7,1,1)}</div><div class="image-pair">${figure('ct-original','链码还原的闭合边界')}${figure('ct-reconstructed','原边界与傅里叶重建（橙）')}</div><div id="ct-info" class="calc"></div>`),re=data.points.map(p=>p[0]),ii=data.points.map(p=>p[1]),F=X.dft(re,ii);function update(){const keep=num(r,'ct-keep'),index=num(r,'ct-point'),fr=Float64Array.from(F.re,(v,k)=>Math.min(k,14-k)<=keep?v:0),fi=Float64Array.from(F.im,(v,k)=>Math.min(k,14-k)<=keep?v:0),out=X.dft(fr,fi,true),p=Array.from(out.re,(x,i)=>[x,out.im[i]]);drawContour(g(r,'ct-original'),data.points,index);drawContour(g(r,'ct-reconstructed'),data.points,index,p);const [x,y]=data.points[index];g(r,'ct-info').textContent=`采用 14 步闭合链码 00056664442131，起点设为 (0,0)，y 轴向下。点${index}=(${x},${y})，复数输入 s[${index}]=${x}+j(${y})；下一步方向码${data.codes[index]}。保留直流与两侧低频；当前重建点=(${p[index][0].toFixed(3)},${p[index][1].toFixed(3)})。这是复数坐标序列，不要求频谱共轭对称。`;finish(r,out.re);}onControls(r,update);update();
};
initializers['region-moments-lab']=async section=>{
 const im=await imageData('C2-069-00',128),a=Uint8Array.from(im.gray,v=>v>128),cc=X.components(a,im.w,im.h,8),r=mount(section,`<div class="controls">${range('rm-shift','坐标平移 Δx',-20,20,1,0)}</div>${figure('rm-in','米粒二值连通域：点击前景选择目标')}<div id="rm-info" class="calc"></div>`);const edgeLabels=new Set();for(let x=0;x<im.w;x++){edgeLabels.add(cc.labels[x]);edgeLabels.add(cc.labels[(im.h-1)*im.w+x]);}for(let y=0;y<im.h;y++){edgeLabels.add(cc.labels[y*im.w]);edgeLabels.add(cc.labels[y*im.w+im.w-1]);}const candidates=cc.areas.map((area,i)=>({label:i+1,area})).filter(o=>o.area>=15&&!edgeLabels.has(o.label));for(const o of candidates){let xx=0,yy=0;cc.labels.forEach((v,i)=>{if(v===o.label){xx+=i%im.w;yy+=Math.floor(i/im.w);}});o.distance=(xx/o.area-im.w/2)**2+(yy/o.area-im.h/2)**2;}candidates.sort((a,b)=>a.distance-b.distance);let selected=candidates[0]?.label||cc.areas.indexOf(Math.max(...cc.areas))+1,point=0;function update(){const points=[];cc.labels.forEach((v,i)=>{if(v===selected)points.push(i);});r.dataset.selected=selected;r.dataset.touchesBorder=edgeLabels.has(selected);const dx=num(r,'rm-shift'),A=points.length,m10=points.reduce((s,i)=>s+i%im.w+dx,0),m01=points.reduce((s,i)=>s+Math.floor(i/im.w),0),cx=m10/A,cy=m01/A,mu20=points.reduce((s,i)=>s+(i%im.w+dx-cx)**2,0),mask=Uint8Array.from(cc.labels,v=>v===selected);let perimeter=0;points.forEach(i=>{let x=i%im.w,y=Math.floor(i/im.w);for(const [sx,sy] of [[1,0],[-1,0],[0,1],[0,-1]]){let xx=x+sx,yy=y+sy;if(xx<0||yy<0||xx>=im.w||yy>=im.h||!mask[yy*im.w+xx])perimeter++;}});paint(g(r,'rm-in'),labelRgb(im.gray,Int32Array.from(mask)),im.w,im.h,null,true);g(r,'rm-info').textContent=`面积 m00=${A}；m10=${m10}，m01=${m01}；质心=(${cx.toFixed(3)},${cy.toFixed(3)})；μ20=${mu20.toFixed(3)}。选中像素(${point%im.w+dx},${Math.floor(point/im.w)})对m10贡献${point%im.w+dx}、对μ20贡献${((point%im.w+dx-cx)**2).toFixed(3)}。像素方格暴露边长之和 P=${perimeter}，圆度4πA/P²=${(4*Math.PI*A/perimeter**2).toFixed(3)}；此周长约定不同于链码估计。给所有点的横坐标加 Δx，原点矩随之变化，中心矩保持不变。`;finish(r,[A,m10,m01,mu20]);}pixelClick(g(r,'rm-in'),im,(x,y)=>{const i=y*im.w+x;if(cc.labels[i]){selected=cc.labels[i];point=i;update();}});point=cc.labels.findIndex(v=>v===selected);onControls(r,update);update();
};
initializers['fast-ring-lab']=async section=>{
 const im=await imageData('C10-1-046-00',192),r=mount(section,`<div class="controls">${range('fr-th','灰度差阈值',1,80,1,20)}</div>${figure('fr-in','建筑灰度图：点击检查 FAST 圆周')}<div id="fr-table"></div><div id="fr-info" class="result-strip"></div>`);let p={x:40,y:40};outer:for(let y=3;y<im.h-3;y++)for(let x=3;x<im.w-3;x++){if(X.fastRing(im.gray,im.w,im.h,x,y,20).pass&&!X.fastRing(im.gray,im.w,im.h,x,y,70).pass){p={x,y};break outer;}}function update(){const q=X.fastRing(im.gray,im.w,im.h,p.x,p.y,num(r,'fr-th'));paint(g(r,'fr-in'),im.gray,im.w,im.h,p);g(r,'fr-table').innerHTML=numericGrid(q.values.map((v,i)=>`${i+1}: ${v} (${q.signs[i]===1?'亮':q.signs[i]===-1?'暗':'相近'})`),4);g(r,'fr-info').textContent=`中心灰度${q.center}，从正上方开始顺时针编号。连续同为亮或同为暗的最长环段=${q.longest}，${q.pass?'通过':'未通过'} FAST-9 候选判定；连续段允许跨越16与1，尚未执行非极大值抑制。`;finish(r,q.signs);}pixelClick(g(r,'fr-in'),im,(x,y)=>{p={x:C.clamp(x,3,im.w-4),y:C.clamp(y,3,im.h-4)};update();});onControls(r,update);update();
};
initializers['descriptor-compare-lab']=async section=>{
 const im=await imageData('C10-1-046-00',192),dx=12,dy=8,r=mount(section,`<div class="controls">${select("dc-candidate","候选位置",[["true","已知平移对应"],["offset","对应位置再向右移18像素"],["manual","手动点击右图"]],"true")}</div><div class="image-pair">${figure("dc-in","建筑参考图：点击选择参考点 A")}${figure("dc-pair","同源平移图：点击指定候选 B")}</div><p class="note">右图由左图向右平移 12 像素、向下平移 8 像素生成（边界外补零并裁剪回原尺寸）。</p><div id="dc-info" class="calc"></div>`),shifted=new Float64Array(im.gray.length);for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(x>=dx&&y>=dy)shifted[y*im.w+x]=im.gray[(y-dy)*im.w+x-dx];let a={x:80,y:110},b={x:92,y:118};const pairs=[[[-2,-2],[2,2]],[[-2,2],[2,-2]],[[-3,0],[3,0]],[[0,-3],[0,3]],[[-1,-2],[1,-2]],[[-2,-1],[-2,1]],[[2,-1],[2,1]],[[-1,2],[1,2]]],desc=(arr,p)=>pairs.map(([u,v])=>Number(C.sample(arr,im.w,im.h,p.x+u[0],p.y+u[1])<C.sample(arr,im.w,im.h,p.x+v[0],p.y+v[1])));
 function update(){const mode=value(r,'dc-candidate');if(mode!=='manual')b={x:Math.min(im.w-4,a.x+dx+(mode==='offset'?18:0)),y:a.y+dy};const av=desc(im.gray,a),bv=desc(shifted,b),distance=av.reduce((n,v,i)=>n+(v!==bv[i]),0),error=Math.hypot(b.x-a.x-dx,b.y-a.y-dy);paint(g(r,'dc-in'),im.gray,im.w,im.h,a);paint(g(r,'dc-pair'),shifted,im.w,im.h,b);g(r,'dc-info').textContent='A('+a.x+','+a.y+')='+av.join('')+'；B('+b.x+','+b.y+')='+bv.join('')+'；汉明距离='+distance+'；相对已知对应的位置误差='+error.toFixed(2)+' 像素。固定8对灰度比较演示二值描述；重复纹理可能给出相同位串。距离与几何位置需要一起检查。';r.dataset.hamming=distance;r.dataset.positionError=error;finish(r,[...av,...bv,b.x,b.y]);}
 pixelClick(g(r,'dc-in'),im,(x,y)=>{a={x:C.clamp(x,3,im.w-dx-22),y:C.clamp(y,3,im.h-dy-4)};update();});pixelClick(g(r,'dc-pair'),im,(x,y)=>{g(r,'dc-candidate').value='manual';b={x:C.clamp(x,3,im.w-4),y:C.clamp(y,3,im.h-4)};update();});onControls(r,update);update();
};

// ==================== 4-2.4 CT 断层投影（Radon 变换）与多角度逐步叠加重建实验 ====================
initializers['radon-fbp-lab']=async section=>{
 const M=120,N=136,c=(N-1)/2;
 const r=mount(section,
  `<div class="controls">`+
  select('ct-src','断层测试目标',[
   ['phantom','Shepp-Logan 头部组织标准模型'],
   ['abdomen','真实腹部增强 CT 切面（脊柱、肋骨、双肾、肝脏与腹主动脉）']
  ],'phantom')+
  range('ct-k','均匀分布在 0°~180° 内的投影角度数 K',1,M,1,10)+
  `</div>`+
  `<div class="image-quad">`+
  figure('ct-orig','① 断层原图与 K 个投射方向','青色细线标示当前均匀分布在 0°~180° 内的投射方向。')+
  figure('ct-sino','② Radon 正弦图 g(ρ, θ)','高亮列为当前已采集的 K 个角度的一维投影。')+
  figure('ct-bp','③ 直接反投影（未滤波）','全非负条带层层累加，背景笼罩在低频白雾中。')+
  figure('ct-fbp','④ 高通滤波反投影（FBP）','斜坡高通产生负旁瓣抵消白雾，还原精细结构。')+
  `</div>`+
  `<div id="ct-info" class="result-strip" aria-live="polite"></div>`
 );

 function makeSheppLogan(sz){
  const E=[
   [1.0,  .69,   .92,    0,      0,     0],
   [-.8,  .6624, .874,   0,   -.0184,   0],
   [-.2,  .11,   .31,   .22,    0,    -18],
   [-.2,  .16,   .41,  -.22,    0,     18],
   [.1,   .21,   .25,    0,    .35,     0],
   [.1,   .046,  .046,   0,    .1,      0],
   [.1,   .046,  .046,   0,   -.1,      0],
   [.1,   .046,  .023, -.08, -.605,     0],
   [.1,   .023,  .023,   0,  -.606,     0],
   [.1,   .023,  .046,  .06, -.605,     0]
  ];
  const out=new Float64Array(sz*sz);
  for(let py=0;py<sz;py++){
   const y=1-2*(py+.5)/sz;
   for(let px=0;px<sz;px++){
    const x=2*(px+.5)/sz-1;
    let v=0;
    for(const [A,a,b,x0,y0,deg] of E){
     const th=deg*Math.PI/180,ct=Math.cos(th),st=Math.sin(th);
     const dx=x-x0,dy=y-y0;
     const xr=dx*ct+dy*st,yr=-dx*st+dy*ct;
     if((xr*xr)/(a*a)+(yr*yr)/(b*b)<=1)v+=A;
    }
    out[py*sz+px]=C.clamp(v,0,1)*255;
   }
  }
  return out;
 }

 const hRamp=new Float64Array(2*N-1);
 for(let k=-(N-1);k<=N-1;k++){
  hRamp[k+N-1]=k===0?0.25:(k%2!==0?-1/(Math.PI*Math.PI*k*k):0);
 }

 const cache={};
 let serial=0;

 async function getDataset(key){
  if(cache[key])return cache[key];
  let slice;
  if(key==='phantom'){
   slice=makeSheppLogan(N);
  }else{
   const im=await imageData('ch5-abdomen-ct',N);
   slice=new Float64Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const sx=x*(im.w-1)/(N-1),sy=y*(im.h-1)/(N-1);
    const x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(im.w-1,x0+1),y1=Math.min(im.h-1,y0+1);
    const ux=sx-x0,uy=sy-y0;
    slice[y*N+x]=(1-uy)*((1-ux)*im.gray[y0*im.w+x0]+ux*im.gray[y0*im.w+x1])+uy*((1-ux)*im.gray[y1*im.w+x0]+ux*im.gray[y1*im.w+x1]);
   }
  }
  const rMax2=(c-1)*(c-1);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   if((x-c)*(x-c)+(y-c)*(y-c)>rMax2)slice[y*N+x]=0;
  }

  const sinoRaw=new Float64Array(M*N),sinoFilt=new Float64Array(M*N);
  const cosA=new Float64Array(M),sinA=new Float64Array(M);
  for(let m=0;m<M;m++){
   const th=m*Math.PI/M,ct=Math.cos(th),st=Math.sin(th);
   cosA[m]=ct;sinA[m]=st;
   for(let rho=0;rho<N;rho++){
    const t=rho-c;
    if(t*t>rMax2)continue;
    const sLim=Math.sqrt(Math.max(0,rMax2-t*t));
    let sum=0;
    for(let s=-sLim;s<=sLim;s+=1){
     const fx=c+t*ct-s*st,fy=c+t*st+s*ct;
     const x0=Math.floor(fx),y0=Math.floor(fy);
     if(x0>=0&&y0>=0&&x0<N-1&&y0<N-1){
      const ux=fx-x0,uy=fy-y0,row=y0*N;
      sum+=(1-uy)*((1-ux)*slice[row+x0]+ux*slice[row+x0+1])+uy*((1-ux)*slice[row+N+x0]+ux*slice[row+N+x0+1]);
     }
    }
    sinoRaw[m*N+rho]=sum;
   }
   for(let rho=0;rho<N;rho++){
    let acc=0;
    for(let j=0;j<N;j++)acc+=sinoRaw[m*N+j]*hRamp[rho-j+N-1];
    sinoFilt[m*N+rho]=acc;
   }
  }
  let maxSino=1e-6;for(const v of sinoRaw)maxSino=Math.max(maxSino,v);
  cache[key]={slice,sinoRaw,sinoFilt,cosA,sinA,maxSino};
  return cache[key];
 }

 async function update(){
  const run=++serial,src=value(r,'ct-src'),K=num(r,'ct-k');
  const ds=await getDataset(src);if(run!==serial)return;
  const chosen=[];
  const activeMask=new Uint8Array(M);
  for(let i=0;i<K;i++){
   const idx=Math.min(M-1,Math.floor(i*M/K));
   if(!activeMask[idx]){activeMask[idx]=1;chosen.push(idx);}
  }
  const Kact=chosen.length;

  const cvOrig=g(r,'ct-orig');
  paint(cvOrig,ds.slice,N,N);
  const octx=cvOrig.getContext('2d');
  const stepShow=Math.max(1,Math.ceil(Kact/24));
  for(let i=0;i<Kact;i+=stepShow){
   const m=chosen[i],ct=ds.cosA[m],st=ds.sinA[m];
   octx.strokeStyle=i===Kact-1?'rgba(224,90,43,0.8)':'rgba(38,123,112,0.34)';
   octx.lineWidth=i===Kact-1?1.5:0.85;
   octx.beginPath();
   octx.moveTo(c-st*(c-2),c+ct*(c-2));
   octx.lineTo(c+st*(c-2),c-ct*(c-2));
   octx.stroke();
  }

  const cvSino=g(r,'ct-sino');
  cvSino.width=M;cvSino.height=N;
  const sctx=cvSino.getContext('2d'),sim=sctx.createImageData(M,N);
  for(let m=0;m<M;m++){
   const on=activeMask[m];
   for(let rho=0;rho<N;rho++){
    const norm=ds.sinoRaw[m*N+rho]/ds.maxSino;
    const p=(rho*M+m)*4;
    if(on){
     const lum=Math.round(norm*255);
     sim.data[p]=lum;sim.data[p+1]=Math.min(255,Math.round(lum*1.03));sim.data[p+2]=lum;sim.data[p+3]=255;
    }else{
     const dim=Math.round(18+norm*58);
     sim.data[p]=dim;sim.data[p+1]=dim+3;sim.data[p+2]=dim+2;sim.data[p+3]=255;
    }
   }
  }
  sctx.putImageData(sim,0,0);

  const recBp=new Float64Array(N*N),recFbp=new Float64Array(N*N);
  const rawP=ds.sinoRaw,fltP=ds.sinoFilt;
  const rMax2=(c-1)*(c-1);
  for(let y=0;y<N;y++){
   const dy=y-c,row=y*N;
   for(let x=0;x<N;x++){
    const dx=x-c;
    if(dx*dx+dy*dy>rMax2)continue;
    let accBp=0,accFbp=0;
    for(let i=0;i<Kact;i++){
     const m=chosen[i],t=c+dx*ds.cosA[m]+dy*ds.sinA[m];
     const t0=Math.floor(t);
     if(t0>=0&&t0<N-1){
      const u=t-t0,base=m*N+t0;
      accBp+=(1-u)*rawP[base]+u*rawP[base+1];
      accFbp+=(1-u)*fltP[base]+u*fltP[base+1];
     }
    }
    recBp[row+x]=accBp;
    recFbp[row+x]=accFbp;
   }
  }

  const visBp=new Float64Array(N*N),visFbp=new Float64Array(N*N);
  let hiBp=1e-6;
  for(let i=0;i<N*N;i++)if(recBp[i]>hiBp)hiBp=recBp[i];
  for(let i=0;i<N*N;i++)visBp[i]=C.clamp(recBp[i]/hiBp*255,0,255);

  const scaleFbp=Math.PI/Kact;
  if(Kact<12){
   let hi=-Infinity,lo=Infinity;
   for(let i=0;i<N*N;i++){if(recFbp[i]<lo)lo=recFbp[i];if(recFbp[i]>hi)hi=recFbp[i];}
   const span=(hi-lo)||1;
   for(let i=0;i<N*N;i++)visFbp[i]=C.clamp((recFbp[i]-lo)/span*255,0,255);
  }else{
   for(let i=0;i<N*N;i++)visFbp[i]=C.clamp(recFbp[i]*scaleFbp,0,255);
  }

  paint(g(r,'ct-bp'),visBp,N,N);
  paint(g(r,'ct-fbp'),visFbp,N,N);

  let mseBp=0,mseFbp=0,cnt=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   if((x-c)*(x-c)+(y-c)*(y-c)<=rMax2){
    const idx=y*N+x,gt=ds.slice[idx];
    mseBp+=(gt-visBp[idx])**2;
    mseFbp+=(gt-visFbp[idx])**2;
    cnt++;
   }
  }
  mseBp/=Math.max(1,cnt);mseFbp/=Math.max(1,cnt);
  const psnrBp=10*Math.log10(255*255/Math.max(mseBp,1e-9));
  const psnrFbp=10*Math.log10(255*255/Math.max(mseFbp,1e-9));
  const stepDeg=(180/Kact).toFixed(1);
  g(r,'ct-info').textContent=`当前采集 ${Kact} 个投影角度（间隔约 ${stepDeg}°）｜③ 直接反投影 PSNR = ${psnrBp.toFixed(1)} dB（低频重复累加形成白雾）｜④ 高通滤波反投影 (FBP) PSNR = ${psnrFbp.toFixed(1)} dB（${Kact<=4?'极少角度下可见正负交替条带在空间交叉定位高密度轮廓':Kact<35?'随着角度加密，星芒条纹逐步正负抵消，内部结构渐次浮现':'多角度高频切片充分拼合，细微层次清晰还原'}）。`;
  finish(r,visFbp);
 }

 onControls(r,update);await update();
};

};
