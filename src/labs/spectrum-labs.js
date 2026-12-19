window.registerSpectrumLabs=function(A){
'use strict';
	const S=SpectrumCore,X=CourseCore,figure=(id,label)=>'<figure><canvas id="'+id+'"></canvas><figcaption>'+label+'</figcaption></figure>',phaseFigure=(id,label,hidden=false)=>'<figure data-phase-figure'+(hidden?' hidden':'')+'><canvas id="'+id+'"></canvas><figcaption>'+label+'</figcaption></figure>';
const options='<option value="sp-building-gray">现代建筑灰度图</option><option value="sp-aurora-gray">极光灰度图</option><option value="sp-noise">粗糙柏油路图像</option><option value="sp-dance">舞者灰度图</option>';
const field=(id,label,min,max,value,step=1)=>'<label for="'+id+'">'+label+' <input id="'+id+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'"><output for="'+id+'">'+value+'</output></label>';
const controls=html=>'<div class="sp-controls">'+html+'</div>',row=(html,cls='sp-pair')=>'<div class="'+cls+'">'+html+'</div>';
const button=(id,text)=>'<button id="'+id+'" type="button">'+text+'</button>';
const text=(root,id,value)=>root.querySelector('#'+id).textContent=value;
function setup(root,html){root._spectrumCleanup?.();root._spectrumCleanup=null;root.classList.add('spectrum-lab');root.querySelector('.lab-mount').innerHTML=html;return id=>root.querySelector('#'+id);}
 function values(root){root.querySelectorAll('input[type=range]').forEach(e=>{const out=root.querySelector('output[for="'+e.id+'"]');if(out){out.value=e.value;out.textContent=e.value;}});}
function draw(canvas,a,w,h,zero=false,scale=255){canvas.width=w;canvas.height=h;const c=canvas.getContext('2d'),im=c.createImageData(w,h);a.forEach((v,i)=>{const q=Math.max(0,Math.min(255,Math.round(zero?127.5+127.5*v/(scale||1):v)));im.data.set([q,q,q,255],4*i);});c.putImageData(im,0,0);}
 function view(canvas,s,maximum=null){const d=S.logView(s,maximum);draw(canvas,d.values,s.n,s.n);return d.maximum;}
 function hslRgb(h,s,l){
  const c=(1-Math.abs(2*l-1))*s,hp=((h%1)+1)%1*6,x=c*(1-Math.abs(hp%2-1)),m=l-c/2;
  const [r,g,b]=hp<1?[c,x,0]:hp<2?[x,c,0]:hp<3?[0,c,x]:hp<4?[0,x,c]:hp<5?[x,0,c]:[c,0,x];
  return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
 }
 function phase(canvas,s){
  const n=s.n;canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(n,n);
  for(let i=0;i<s.re.length;i++){
   const mag=Math.hypot(s.re[i],s.im[i]),dst=S.shiftIndex(i,n)*4;
   if(mag<1e-9){im.data.set([46,52,50,255],dst);}
   else{
    const ang=Math.atan2(s.im[i],s.re[i]),hue=(ang+Math.PI)/(2*Math.PI);
    const [r,g,b]=hslRgb((hue+0.55)%1,0.78,0.55);
    im.data.set([r,g,b,255],dst);
   }
  }
  ctx.putImageData(im,0,0);
 }
 const phaseLegendHtml='<div data-phase-legend style="max-width:640px;margin:-6px auto 14px;display:flex;align-items:center;gap:10px;font-size:11.5px;color:#52645c"><span>相位环形色标：</span><span>−π</span><span style="flex:1;height:10px;border-radius:5px;border:1px solid #cfd9d3;background:linear-gradient(90deg,hsl(198,78%,55%),hsl(288,78%,55%),hsl(18,78%,55%),hsl(108,78%,55%),hsl(198,78%,55%))"></span><span>+π（首尾同色无缝循环，0 位于中央暖橙区）</span></div>';

 A.initializers['padding-overlap-lab']=function(root){
  const n=128,padN=256,red=[236,55,65],green=[55,210,105],$=setup(root,controls('<label for="padding-overlap-position">矩形位置 <input id="padding-overlap-position" type="range" min="0" max="100" value="0" step="1"><output for="padding-overlap-position">0</output></label><span class="sp-drag-help">0：靠近左右边界；100：向中央靠近</span>'+button('padding-overlap-toggle','显示补零结果'))+row(figure('padding-overlap-original','原图：红、绿色矩形')+figure('padding-overlap-filtered','未补零的频率域高斯滤波结果（循环卷积）'),'sp-pair')+'<p id="padding-overlap-info" class="result-strip"></p><p class="note">滤波器固定为频域高斯低通。默认直接在 128×128 周期数组上相乘和反变换，没有补零；点击按钮后改用 256×256 零填充，再裁剪回原图大小。比较两种结果，可以观察补零如何减轻边界回绕。</p>');
  function gaussianMask(size){const mask=new Float64Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const fy=y<size/2?y:y-size,fx=x<size/2?x:x-size,d=Math.hypot(fx,fy)/size;mask[y*size+x]=Math.exp(-d*d/(2*.018*.018));}return mask;}
  const gaussian=gaussianMask(n),paddedGaussian=gaussianMask(padN);
  function source(position){const a=new Float64Array(n*n*3),redX=Math.round(6+position*34),greenX=Math.round(104-position*34),y0=43,y1=85,w=18;for(let y=y0;y<y1;y++)for(let x=0;x<w;x++){const xr=(redX+x)%n,xg=(greenX+x)%n,ir=(y*n+xr)*3,ig=(y*n+xg)*3;a[ir]=red[0];a[ir+1]=red[1];a[ir+2]=red[2];a[ig]=green[0];a[ig+1]=green[1];a[ig+2]=green[2];}return {a,redX,greenX};}
  function filter(a,size,mask){const out=new Float64Array(a.length);for(let ch=0;ch<3;ch++){const re=new Float64Array(size*size),im=new Float64Array(size*size);for(let i=0;i<re.length;i++)re[i]=a[i*3+ch];X.fft2(re,im,size);for(let i=0;i<re.length;i++){re[i]*=mask[i];im[i]*=mask[i];}X.fft2(re,im,size,true);for(let i=0;i<re.length;i++)out[i*3+ch]=Math.max(0,Math.min(255,re[i]));}return out;}
  function pad(a){const out=new Float64Array(padN*padN*3);for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let ch=0;ch<3;ch++)out[(y*padN+x)*3+ch]=a[(y*n+x)*3+ch];return out;}
  function crop(a){const out=new Float64Array(n*n*3);for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let ch=0;ch<3;ch++)out[(y*n+x)*3+ch]=a[(y*padN+x)*3+ch];return out;}
  function paint(canvas,a){canvas.width=canvas.height=n;const c=canvas.getContext('2d'),im=c.createImageData(n,n);for(let i=0;i<n*n;i++)im.data.set([Math.round(a[i*3]),Math.round(a[i*3+1]),Math.round(a[i*3+2]),255],i*4);c.putImageData(im,0,0);}
  function mix(a,x0,x1){let total=0,count=0;for(let y=43;y<85;y++)for(let x=x0;x<x1;x++){const i=(y*n+x)*3;total+=Math.min(a[i],a[i+1])/255;count++;}return total/count;}
  let showPadded=false;
  function render(){values(root);const position=Number($('padding-overlap-position').value)/100,src=source(position),circular=filter(src.a,n,gaussian),out=showPadded?crop(filter(pad(src.a),padN,paddedGaussian)):circular;paint($('padding-overlap-original'),src.a);paint($('padding-overlap-filtered'),out);$('padding-overlap-filtered').parentElement.querySelector('figcaption').textContent=showPadded?'补零后的频率域高斯滤波结果（近似线性卷积）':'未补零的频率域高斯滤波结果（循环卷积）';const edge=(mix(circular,0,8)+mix(circular,120,128))/2,center=mix(circular,56,72);$('padding-overlap-info').textContent='位置 '+Math.round(position*100)+'%；红色矩形 x='+src.redX+'，绿色矩形 x='+src.greenX+'；当前显示：'+(showPadded?'补零结果':'循环结果')+'；循环结果的边界混色指标 '+edge.toFixed(3)+'，中央区域 '+center.toFixed(3)+'。';root.dataset.result=JSON.stringify({position,redX:src.redX,greenX:src.greenX,edgeMix:edge,centerMix:center,showPadded});ready(root);}
  $('padding-overlap-position').oninput=render;$('padding-overlap-toggle').onclick=()=>{showPadded=!showPadded;$('padding-overlap-toggle').textContent=showPadded?'显示循环结果':'显示补零结果';$('padding-overlap-toggle').setAttribute('aria-pressed',String(showPadded));render();};render();
 };

 A.initializers['fourier-series-lab']=function(root){
  const $=setup(root,
   controls(field('series-harmonics','保留的奇次谐波数',1,15,5,1)+'<span class="sp-drag-help">按住下方三维图左右拖拽旋转 90°，可直观切换“频域谱线视角”与“时域正弦叠加视角”</span>')+
   row(figure('series-wave','时域：理想方波与部分傅里叶级数合成')+figure('series-stems','频域：参与叠加的奇次谐波谱线（1, 3, …, 29）'),'sp-pair')+
   '<figure style="margin:14px 0 10px"><canvas id="series-3d" aria-label="三维可旋转谐波分解与方波合成视图" style="max-width:740px;margin:0 auto;border:1px solid #dce4de;border-radius:8px;cursor:grab;touch-action:none"></canvas><figcaption style="text-align:center">三维时频联合视图（支持鼠标拖拽自由旋转）：每一根频域竖线沿时间轴展开都是一条正弦波，全部正弦波叠加逼近前端方波</figcaption></figure>'+
   '<p id="series-info" class="result-strip"></p>'
  );
  let view={az:-36,el:23};
  const palette=['#176d67','#2b7a9b','#3d85c6','#5b6fb8','#7c5ea8','#a1558e','#c0546a','#cf6349','#d9782f','#c98c26','#8ea02b','#589e4b','#2f9668','#238788','#386fa4'];
  function drawPlot(canvas,vals,reference=null){
   canvas.width=520;canvas.height=230;const c=canvas.getContext('2d'),l=34,t=18,w=470,h=175;
   c.fillStyle='#fbfcfa';c.fillRect(0,0,520,230);c.strokeStyle='#d8e2da';c.beginPath();c.moveTo(l,t+h/2);c.lineTo(l+w,t+h/2);c.moveTo(l,t);c.lineTo(l,t+h);c.stroke();
   if(reference){c.strokeStyle='#d48b63';c.lineWidth=1.3;c.setLineDash([5,3]);c.beginPath();reference.forEach((v,i)=>{const x=l+w*i/(reference.length-1),y=t+h*(1-(v+1.25)/2.5);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();c.setLineDash([]);}
   c.strokeStyle='#176d67';c.lineWidth=2.2;c.beginPath();vals.forEach((v,i)=>{const x=l+w*i/(vals.length-1),y=t+h*(1-(v+1.25)/2.5);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
  }
  function stems(canvas,harmonics){
   canvas.width=520;canvas.height=230;const c=canvas.getContext('2d'),l=34,t=18,w=470,h=175;
   c.fillStyle='#fbfcfa';c.fillRect(0,0,520,230);c.strokeStyle='#d8e2da';c.beginPath();c.moveTo(l,t+h);c.lineTo(l+w,t+h);c.stroke();
   for(let k=1;k<=15;k++){
    const x=l+w*(k-1)/14,used=k<=harmonics,amp=4/(Math.PI*(2*k-1));
    c.strokeStyle=used?palette[k-1]:'#d3dcd6';c.lineWidth=used?3.2:1.3;
    const barH=used?Math.max(4,amp/(4/Math.PI)*148):22;
    c.beginPath();c.moveTo(x,t+h);c.lineTo(x,t+h-barH);c.stroke();
    if(used){c.fillStyle=palette[k-1];c.beginPath();c.arc(x,t+h-barH,3.3,0,2*Math.PI);c.fill();}
    c.fillStyle=used?'#1c3039':'#93a19a';c.font=(used?'600 ':'')+'11px sans-serif';c.textAlign='center';c.fillText(String(2*k-1),x,t+h+17);
   }
  }
  function draw3D(canvas,harmonics,ts,target,out){
   const W=740,H=356;canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
   const azR=view.az*Math.PI/180,elR=view.el*Math.PI/180,cosA=Math.cos(azR),sinA=Math.sin(azR),cosE=Math.cos(elR),sinE=Math.sin(elR);
   const scaleXY=235,scaleZ=92,cyScreen=H*0.54;
   // nx in [-0.66, 0.66]: frequency axis (nx = -0.66 is front-left summed wave plane; q=1..15 mapped from -0.46 to +0.62)
   // ny in [-0.62, 0.62]: time axis t (ny = -0.62 is back frequency stem plane t=0; ny = +0.62 is t=2T)
   // nz: amplitude y in [-1.3, 1.3]
   function proj(nx,ny,nz){
    const rx=nx*cosA-ny*sinA,ry=nx*sinA+ny*cosA;
    return [W*0.5+rx*scaleXY, cyScreen+ry*sinE*scaleXY-nz*cosE*scaleZ, ry*cosE+nz*sinE*0.15];
   }
   const fPos=q=>-0.44+(q-1)/14*1.06, fSum=-0.66, tMin=-0.60, tMax=0.60;
   const tMap=idx=>tMin+(tMax-tMin)*idx/(ts.length-1);

   // Reference floor grid & axes
   ctx.strokeStyle='#e1e8e3';ctx.lineWidth=1;
   const floor=[[fSum,tMin],[0.64,tMin],[0.64,tMax],[fSum,tMax]].map(([x,y])=>proj(x,y,0));
   ctx.beginPath();floor.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.stroke();

   // Frequency axis baseline at ny = tMin (t = 0) and Time axis baseline at nx = fSum
   const pF0=proj(fPos(1),tMin,0),pF1=proj(0.65,tMin,0);
   ctx.strokeStyle='#8fa39a';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(pF0[0],pF0[1]);ctx.lineTo(pF1[0],pF1[1]);ctx.stroke();
   const pT0=proj(fSum,tMin,0),pT1=proj(fSum,tMax,0);
   ctx.beginPath();ctx.moveTo(pT0[0],pT0[1]);ctx.lineTo(pT1[0],pT1[1]);ctx.stroke();

   // Build renderable slices sorted back-to-front by average depth so 3D occlusion is clean from any angle
   const slices=[];
   for(let q=1;q<=15;q++){
    const fx=fPos(q),midDepth=proj(fx,0,0)[2];
    slices.push({kind:'harm',q,fx,depth:midDepth});
   }
   slices.push({kind:'sum',fx:fSum,depth:proj(fSum,0,0)[2]});
   slices.sort((a,b)=>a.depth-b.depth);

   for(const sl of slices){
    if(sl.kind==='harm'){
     const q=sl.q,fx=sl.fx,ord=2*q-1,amp=4/(Math.PI*ord),used=q<=harmonics,col=palette[q-1];
     // Subtle zero-line along time for active harmonics
     const z0=proj(fx,tMin,0),z1=proj(fx,tMax,0);
     ctx.strokeStyle=used?'rgba(160,180,170,0.34)':'rgba(200,210,205,0.22)';
     ctx.lineWidth=0.8;ctx.beginPath();ctx.moveTo(z0[0],z0[1]);ctx.lineTo(z1[0],z1[1]);ctx.stroke();
     if(used){
      // Sinusoidal waveform along time axis ny
      ctx.strokeStyle=col;ctx.lineWidth=1.75;ctx.beginPath();
      for(let i=0;i<ts.length;i++){
       const yv=amp*Math.sin(ord*ts[i]),p=proj(fx,tMap(i),yv);
       i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
      }
      ctx.stroke();
      // Frequency-domain vertical stem at ny = tMin
      const sb=proj(fx,tMin,0),st=proj(fx,tMin,amp);
      ctx.strokeStyle=col;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(sb[0],sb[1]);ctx.lineTo(st[0],st[1]);ctx.stroke();
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(st[0],st[1],3.3,0,2*Math.PI);ctx.fill();
     }else{
      const sb=proj(fx,tMin,0),st=proj(fx,tMin,0.06);
      ctx.strokeStyle='#cbd5cf';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(sb[0],sb[1]);ctx.lineTo(st[0],st[1]);ctx.stroke();
     }
     if(q===1||q===3||q===5||q===9||q===15){
      const lb=proj(fx,tMin,-0.16);
      ctx.fillStyle=used?'#2b3f38':'#95a39c';ctx.font='10.5px "Segoe UI","Microsoft YaHei",sans-serif';ctx.textAlign='center';
      ctx.fillText(ord+'ω₀',lb[0],lb[1]);
     }
    }else{
     // Summed square-wave plane at nx = fSum
     const fx=sl.fx;
     // Translucent backdrop panel for the time-domain sum plane
     const corners=[[fx,tMin,-1.18],[fx,tMax,-1.18],[fx,tMax,1.18],[fx,tMin,1.18]].map(c=>proj(...c));
     ctx.fillStyle='rgba(233, 243, 239, 0.36)';ctx.strokeStyle='rgba(23, 109, 103, 0.28)';ctx.lineWidth=1;
     ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.stroke();
     // Ideal square wave (dashed orange)
     ctx.strokeStyle='#c97848';ctx.lineWidth=1.3;ctx.setLineDash([4,3]);ctx.beginPath();
     for(let i=0;i<ts.length;i++){const p=proj(fx,tMap(i),target[i]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
     ctx.stroke();ctx.setLineDash([]);
     // Partial sum wave (bold teal)
     ctx.strokeStyle='#145e58';ctx.lineWidth=2.5;ctx.beginPath();
     for(let i=0;i<ts.length;i++){const p=proj(fx,tMap(i),out[i]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
     ctx.stroke();
     const lblSum=proj(fx,0,1.32);
     ctx.fillStyle='#145e58';ctx.font='600 11.5px "Segoe UI","Microsoft YaHei",sans-serif';ctx.textAlign='center';
     ctx.fillText('时域叠加合成波形',lblSum[0],lblSum[1]);
    }
   }
   const lblFreq=proj(0.14,tMin,1.18),lblTime=proj(fSum,tMax*0.65,-1.35);
   ctx.fillStyle='#344943';ctx.font='600 11.5px "Segoe UI","Microsoft YaHei",sans-serif';ctx.textAlign='center';
   ctx.fillText('频域奇次谐波谱线（幅度 4 / [(2k−1)π]）',lblFreq[0],lblFreq[1]);
   ctx.fillStyle='#4f625a';ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif';
   ctx.fillText('时间轴 t →',lblTime[0],lblTime[1]);
   ctx.textAlign='left';ctx.fillStyle='#5c6e66';ctx.font='11px "Segoe UI","Microsoft YaHei",sans-serif';
   ctx.fillText('提示：按住鼠标左右旋转视角——正对频域面看到一排谱线（stem），转过 90° 即看到每根谱线都是一条正弦波',14,H-11);
  }
  let cached={h:5,ts:[],target:[],out:[]};
  function render(){
   values(root);const h=Number($('series-harmonics').value),ts=[],target=[],out=[];
   for(let i=0;i<180;i++){
    const t=i/179*2*Math.PI*2;ts.push(t);
    target.push(Math.sin(t)>=0?1:-1);
    let s=0;for(let q=1;q<=h;q++)s+=4/Math.PI*Math.sin((2*q-1)*t)/(2*q-1);
    out.push(s);
   }
   cached={h,ts,target,out};
   drawPlot($('series-wave'),out,target);stems($('series-stems'),h);draw3D($('series-3d'),h,ts,target,out);
   $('series-info').textContent='当前叠加前 '+h+' 个奇次谐波（最高至 '+(2*h-1)+' 倍频）；绿色曲线为正弦谐波累加结果，橙色虚线为理想方波。在三维图中拖拽旋转 90° 可直接印证“频域每根谱线对应时域一条正弦波”。';
   ready(root);
  }
  const cv3d=$('series-3d');
  let dragging=false,sx=0,sy=0,saz=0,sel=0;
  cv3d.addEventListener('pointerdown',e=>{dragging=true;sx=e.clientX;sy=e.clientY;saz=view.az;sel=view.el;cv3d.setPointerCapture(e.pointerId);cv3d.style.cursor='grabbing';});
  cv3d.addEventListener('pointermove',e=>{
   if(!dragging)return;
   view={az:saz-(e.clientX-sx)*0.55, el:Math.max(0,Math.min(72,sel+(e.clientY-sy)*0.42))};
   draw3D(cv3d,cached.h,cached.ts,cached.target,cached.out);
  });
  const stopDrag=()=>{dragging=false;cv3d.style.cursor='grab';};
  cv3d.addEventListener('pointerup',stopDrag);cv3d.addEventListener('pointercancel',stopDrag);
  $('series-harmonics').oninput=render;render();
 };

 A.initializers['dft-epicycle-lab']=function(root){
  const N=128,W=720,H=380;
  const $=setup(root,
   controls(
    field('epi-count','参与叠加的旋转圆圈数',1,N,28,1)+
    button('epi-reset','恢复示例闭合多边形')+
    '<span class="sp-drag-help">在下方画布按住鼠标一笔画出任意形状，松手自动首尾闭合，由 DFT 拆解为嵌套圆周运动</span>'
   )+
   '<figure style="margin:12px 0"><canvas id="epicycle-canvas" aria-label="DFT 旋转圆圈嵌套画闭合曲线交互画布" style="max-width:720px;margin:0 auto;border:1px solid #d5ded8;border-radius:8px;background:#fbfcfa;cursor:crosshair;touch-action:none"></canvas><figcaption style="text-align:center">灰色虚线：一笔闭合目标轮廓 ｜ 青色圆圈与半径：各频率复指数旋转分量 ｜ 橙色轨迹：圆心层层嵌套的末端笔尖实时描绘出的逼近曲线</figcaption></figure>'+
   '<p id="epi-info" class="result-strip"></p>'
  );
  const cv=$('epicycle-canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');

  // Default closed polygon: a crisp 5-pointed star polygon (10 vertices) centered in canvas
  function makeStarPolygon(){
   const pts=[],cx=W*0.5,cy=H*0.52,R1=136,R2=58;
   for(let i=0;i<10;i++){
    const ang=-Math.PI/2+i*Math.PI/5,r=i%2===0?R1:R2;
    pts.push([cx+r*Math.cos(ang),cy+r*Math.sin(ang)]);
   }
   return pts;
  }

  // Uniformly resample a closed polyline to N equidistant points along perimeter
  function resampleClosed(poly,count){
   const closed=poly.slice();
   closed.push(poly[0]);
   const segLen=[],cum=[0];
   let total=0;
   for(let i=0;i<closed.length-1;i++){
    const d=Math.hypot(closed[i+1][0]-closed[i][0],closed[i+1][1]-closed[i][1]);
    segLen.push(d);total+=d;cum.push(total);
   }
   if(total<1e-3)return Array.from({length:count},()=>[W/2,H/2]);
   const out=[];let j=0;
   for(let k=0;k<count;k++){
    const target=total*k/count;
    while(j<segLen.length-1&&cum[j+1]<target)j++;
    const span=segLen[j]||1,t=(target-cum[j])/span;
    out.push([
     closed[j][0]+(closed[j+1][0]-closed[j][0])*t,
     closed[j][1]+(closed[j+1][1]-closed[j][1])*t
    ]);
   }
   return out;
  }

  // Compute exact 1D complex DFT of z[n] = (x_n - W/2) + j*(y_n - H/2)
  function computeEpicycles(samples){
   const terms=[];
   const half=Math.floor(N/2);
   for(let freq=-half;freq<N-half;freq++){
    let re=0,im=0;
    for(let n=0;n<N;n++){
     const zx=samples[n][0]-W/2,zy=samples[n][1]-H/2;
     const ang=-2*Math.PI*freq*n/N,c=Math.cos(ang),s=Math.sin(ang);
     re+=zx*c-zy*s;
     im+=zx*s+zy*c;
    }
    re/=N;im/=N;
    terms.push({freq,re,im,amp:Math.hypot(re,im),phase:Math.atan2(im,re)});
   }
   const dc=terms.find(t=>t.freq===0);
   const rest=terms.filter(t=>t.freq!==0).sort((a,b)=>b.amp-a.amp);
   return [dc,...rest];
  }

  let targetSamples=[],epicycles=[],approxLoop=[],trail=[],theta=0,raf=0,drawing=false,rawStroke=[],isCustom=false;

  function rebuildApproxLoop(M){
   const K=240;approxLoop=[];
   for(let i=0;i<=K;i++){
    const th=2*Math.PI*i/K;
    let x=W/2,y=H/2;
    for(let m=0;m<M;m++){
     const c=epicycles[m],ang=c.freq*th+c.phase;
     x+=c.amp*Math.cos(ang);y+=c.amp*Math.sin(ang);
    }
    approxLoop.push([x,y]);
   }
  }

  function loadShape(poly,customFlag){
   isCustom=customFlag;
   targetSamples=resampleClosed(poly,N);
   epicycles=computeEpicycles(targetSamples);
   theta=0;trail=[];
   rebuildApproxLoop(Number($('epi-count').value));
   updateInfo();
  }

  function updateInfo(){
   values(root);
   const M=Number($('epi-count').value);
   $('epi-info').textContent=(isCustom?'当前轮廓：手绘一笔闭合曲线':'当前轮廓：示例闭合五角星多边形')+'（离散采样 N = '+N+' 个复平面点 z[n] = xₙ + j yₙ）｜当前启用前 '+M+' / '+N+' 个 DFT 频率分量（含圆心平移直流项 + '+Math.max(0,M-1)+' 个嵌套旋转圆圈）。拖动滑块增减圆圈数，观察棱角如何由圆滑逐渐逼近锐利折角。';
  }

  function drawFrame(){
   ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,W,H);
   // Subtle complex-plane crosshairs
   ctx.strokeStyle='#edf2ee';ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();

   if(drawing){
    if(rawStroke.length>1){
     ctx.strokeStyle='#176d67';ctx.lineWidth=2.2;ctx.beginPath();
     rawStroke.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
     ctx.stroke();
     // Dashed auto-closing preview segment back to start point
     const first=rawStroke[0],last=rawStroke[rawStroke.length-1];
     ctx.strokeStyle='rgba(23,109,103,0.45)';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
     ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(first[0],first[1]);ctx.stroke();ctx.setLineDash([]);
     ctx.fillStyle='#176d67';ctx.beginPath();ctx.arc(first[0],first[1],4,0,2*Math.PI);ctx.fill();
    }
    return;
   }

   // 1. Target closed polygon / user contour (dashed gray)
   if(targetSamples.length){
    ctx.strokeStyle='#b4c2ba';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
    ctx.beginPath();
    targetSamples.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.closePath();ctx.stroke();ctx.setLineDash([]);
   }

   // 2. Full M-circle reconstructed closed curve preview (faint warm orange)
   if(approxLoop.length){
    ctx.strokeStyle='rgba(217, 107, 39, 0.25)';ctx.lineWidth=1.6;
    ctx.beginPath();
    approxLoop.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.stroke();
   }

   // 3. Nested rotating circles & radius arms
   const M=Number($('epi-count').value);
   let x=W/2+epicycles[0].re, y=H/2+epicycles[0].im;
   for(let m=1;m<M;m++){
    const c=epicycles[m];
    const px=x,py=y,ang=c.freq*theta+c.phase;
    x+=c.amp*Math.cos(ang);y+=c.amp*Math.sin(ang);
    if(c.amp>=0.75){
     ctx.strokeStyle='rgba(23, 109, 103, 0.26)';ctx.lineWidth=1.1;
     ctx.beginPath();ctx.arc(px,py,c.amp,0,2*Math.PI);ctx.stroke();
    }
    ctx.strokeStyle='rgba(23, 109, 103, 0.68)';ctx.lineWidth=1.25;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke();
   }

   // 4. Traced orange ink trail & pen tip
   trail.push([x,y]);
   if(trail.length>260)trail.shift();
   if(trail.length>1){
    ctx.strokeStyle='#d96b27';ctx.lineWidth=2.5;
    ctx.beginPath();
    trail.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.stroke();
   }
   ctx.fillStyle='#d96b27';ctx.beginPath();ctx.arc(x,y,4.3,0,2*Math.PI);ctx.fill();
   ctx.strokeStyle='#ffffff';ctx.lineWidth=1.3;ctx.stroke();
  }

  let lastTime=0,alive=true;
  function tick(ts){
   if(!alive||!root.isConnected){alive=false;return;}
   if(!lastTime)lastTime=ts;
   const dt=Math.min(0.05,(ts-lastTime)/1000);lastTime=ts;
   if(!drawing){
    theta+=dt*(2*Math.PI/7.5); // 7.5 seconds per smooth revolution
    if(theta>=2*Math.PI){theta-=2*Math.PI;}
    drawFrame();
   }
   raf=requestAnimationFrame(tick);
  }
  root._spectrumCleanup=()=>{alive=false;cancelAnimationFrame(raf);};

  function canvasPt(e){
   const r=cv.getBoundingClientRect();
   return [(e.clientX-r.left)*W/r.width, (e.clientY-r.top)*H/r.height];
  }
  cv.addEventListener('pointerdown',e=>{
   e.preventDefault();drawing=true;rawStroke=[canvasPt(e)];
   cv.setPointerCapture(e.pointerId);drawFrame();
  });
  cv.addEventListener('pointermove',e=>{
   if(!drawing)return;
   const pt=canvasPt(e),prev=rawStroke[rawStroke.length-1];
   if(Math.hypot(pt[0]-prev[0],pt[1]-prev[1])>=2.5){rawStroke.push(pt);drawFrame();}
  });
  function finishStroke(e){
   if(!drawing)return;
   if(cv.hasPointerCapture(e.pointerId))cv.releasePointerCapture(e.pointerId);
   drawing=false;
   let perim=0;
   for(let i=1;i<rawStroke.length;i++)perim+=Math.hypot(rawStroke[i][0]-rawStroke[i-1][0],rawStroke[i][1]-rawStroke[i-1][1]);
   if(rawStroke.length>=5&&perim>=28){loadShape(rawStroke,true);}
   drawFrame();
  }
  cv.addEventListener('pointerup',finishStroke);
  cv.addEventListener('pointercancel',finishStroke);

  $('epi-count').oninput=()=>{trail=[];rebuildApproxLoop(Number($('epi-count').value));updateInfo();drawFrame();};
  $('epi-reset').onclick=()=>{loadShape(makeStarPolygon(),false);drawFrame();};

  loadShape(makeStarPolygon(),false);
  drawFrame();
  ready(root);
  raf=requestAnimationFrame(tick);
 };

A.initializers['fourier-transform-lab']=function(root){
  const $=setup(root,controls(field('ft-period','相邻周期之间的补零长度',0,320,40,4))+row(figure('ft-wave','周期信号与周期之间的补零')+figure('ft-spectrum','傅里叶级数系数'),'sp-pair')+row(figure('ft-angular-spectrum','以角频率 ω 为横轴的系数与傅里叶变换曲线'),'sp-pair')+'<p id="ft-info" class="result-strip"></p>');
  const sinc=x=>Math.abs(x)<1e-10?1:Math.sin(Math.PI*x)/(Math.PI*x);
  function render(){values(root);const gap=Number($('ft-period').value),pulse=16,T=80+gap,wave=[];for(let p=0;p<2;p++)for(let n=0;n<T;n++)wave.push(n<pulse?1:0);
   const ks=Array.from({length:121},(_,i)=>i-60),coeff=ks.map(k=>pulse/T*sinc(k*pulse/T));
   const l=34,t=18,w=470,h=175,drawBase=(canvas)=>{canvas.width=520;canvas.height=230;const c=canvas.getContext('2d');c.fillStyle='#fbfcfa';c.fillRect(0,0,520,230);return c;};
   const c=drawBase($('ft-wave'));c.strokeStyle='#d8e2da';c.setLineDash([4,4]);for(let p=0;p<=2;p++){const x=l+w*p/2;c.beginPath();c.moveTo(x,t);c.lineTo(x,t+h);c.stroke();}c.setLineDash([]);c.strokeStyle='#267b70';c.lineWidth=2;c.beginPath();wave.forEach((v,i)=>{const x=l+w*i/(wave.length-1),y=t+h*(1-v);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
   const d=drawBase($('ft-spectrum')),maxC=Math.max(...coeff.map(Math.abs),1e-9),zero=t+h/2;d.strokeStyle='#d8e2da';d.beginPath();d.moveTo(l,zero);d.lineTo(l+w,zero);d.stroke();ks.forEach((k,i)=>{const x=l+w*i/(ks.length-1),y=zero-h*.42*coeff[i]/maxC;d.strokeStyle='#bb754c';d.lineWidth=3;d.beginPath();d.moveTo(x,zero);d.lineTo(x,y);d.stroke();if(k%10===0){d.fillStyle='#536b5e';d.font='11px sans-serif';d.fillText(String(k),x-5,t+h+18);}});d.fillStyle='#536b5e';d.font='11px sans-serif';d.fillText('k',l+w-8,t+h+18);
   const a=drawBase($('ft-angular-spectrum')),xmin=-15,xmax=15,ymin=-.8,ymax=18,mapx=x=>l+(x-xmin)/(xmax-xmin)*w,mapy=y=>t+h*(ymax-y)/(ymax-ymin);a.strokeStyle='#d8e2da';a.beginPath();a.moveTo(l,mapy(0));a.lineTo(l+w,mapy(0));a.stroke();a.setLineDash([5,4]);a.strokeStyle='#8a9690';a.beginPath();for(let i=0;i<=300;i++){const om=xmin+(xmax-xmin)*i/300,y=pulse*sinc(om*pulse/(2*Math.PI));i?a.lineTo(mapx(om),mapy(y)):a.moveTo(mapx(om),mapy(y));}a.stroke();a.setLineDash([]);ks.forEach((k,i)=>{const om=2*Math.PI*k/T,y=pulse*sinc(om*pulse/(2*Math.PI));if(om<xmin||om>xmax)return;a.fillStyle='#267b70';a.beginPath();a.arc(mapx(om),mapy(y),4,0,2*Math.PI);a.fill();});a.fillStyle='#536b5e';a.font='11px sans-serif';a.fillText('ω',l+w-8,t+h+18);a.fillText('傅里叶变换曲线',l+8,t+15);
   $('ft-info').textContent='每个周期是宽度为 '+pulse+' 的矩形脉冲，周期 T='+T+'；补零长度为 '+gap+'。角频率图中的灰色曲线是固定的矩形脉冲傅里叶变换，绿色点位于 ωₖ=2πk/T 上；周期变长时点间距变小，但始终落在曲线上。';ready(root);}
  $('ft-period').oninput=render;render();
 };

A.initializers['dtft-sampling-lab']=function(root){
  const $=setup(root,controls(field('dtft-rate','采样率 fₛ',4,12,8,.5))+row(figure('dtft-samples','原始频谱 F(ν)：三角波')+figure('dtft-spectrum','采样后的周期副本与混叠'),'sp-pair')+'<p id="dtft-info" class="result-strip"></p>');
  const triangle=(x,width)=>Math.max(0,1-Math.abs(x)/width);
  function render(){const fs=Number($('dtft-rate').value),width=3,min=-2*fs,max=2*fs,l=34,t=18,w=470,h=175,map=x=>l+(x-min)/(max-min)*w,y=v=>t+h*(1-v);
   const c=$('dtft-samples');c.width=520;c.height=230;let g=c.getContext('2d');g.fillStyle='#fbfcfa';g.fillRect(0,0,520,230);g.strokeStyle='#d8e2da';g.beginPath();g.moveTo(l,t+h);g.lineTo(l+w,t+h);g.stroke();g.strokeStyle='#267b70';g.fillStyle='#267b7040';g.beginPath();for(let i=0;i<=w;i++){const x=min+(max-min)*i/w,yy=y(triangle(x,width));i?g.lineTo(l+i,yy):g.moveTo(l+i,yy);}g.lineTo(l+w,t+h);g.lineTo(l,t+h);g.closePath();g.fill();g.stroke();g.fillStyle='#536b5e';g.font='11px sans-serif';g.fillText('ν',l+w-8,t+h+18);g.fillText('F(ν)',l+8,t+25);
   const s=$('dtft-spectrum');s.width=520;s.height=230;g=s.getContext('2d');g.fillStyle='#fbfcfa';g.fillRect(0,0,520,230);const totalAt=x=>[-2,-1,0,1,2].reduce((sum,m)=>sum+triangle(x-m*fs,width),0),maxTotal=Math.max(1,totalAt(0),totalAt(fs/2));const sumY=v=>t+h*(1-v/maxTotal);g.strokeStyle='#d8e2da';g.beginPath();g.moveTo(l,sumY(0));g.lineTo(l+w,sumY(0));g.stroke();g.fillStyle='#c96a5830';for(let i=0;i<=w;i++){const x=min+(max-min)*i/w,total=totalAt(x);if(total>1.001)g.fillRect(l+i,t,1,h);}g.fillStyle='#267b7040';g.beginPath();for(let i=0;i<=w;i++){const x=min+(max-min)*i/w,yy=sumY(totalAt(x));i?g.lineTo(l+i,yy):g.moveTo(l+i,yy);}g.lineTo(l+w,sumY(0));g.lineTo(l,sumY(0));g.closePath();g.fill();g.strokeStyle='#267b70';g.lineWidth=2;g.beginPath();for(let i=0;i<=w;i++){const x=min+(max-min)*i/w,yy=sumY(totalAt(x));i?g.lineTo(l+i,yy):g.moveTo(l+i,yy);}g.stroke();g.fillStyle='#536b5e';g.font='11px sans-serif';g.fillText('−fₛ',map(-fs)-10,t+h+18);g.fillText('0',map(0)-3,t+h+18);g.fillText('fₛ',map(fs)-7,t+h+18);g.fillText('Σ F(ν−m fₛ)',l+8,t+15);g.fillText('ν',l+w-8,t+h+18);$('dtft-info').textContent='这里把 F(ν) 示意为三角波。右图显示所有周期副本的叠加值，而不是分别显示每个三角形；采样率改变后副本间距改变，重叠区域的数值会相加并形成混叠。当前 fₛ='+fs+'，三角波半宽为 '+width+'。';ready(root);}
  $('dtft-rate').oninput=render;render();
 };
 function ready(root){root.dataset.ready='true';}
const fmt=v=>Math.abs(v)<1e-7?'0':Math.abs(v)>=10000?v.toExponential(3):v.toFixed(4);
function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('图片无法解码，请选择 PNG、JPEG、WebP、GIF 或 BMP 文件。'));im.src=src;});}
async function frame(key,n=128,fit=128){
 const im=await loadImage(BOOK_ASSETS[key].src);return imageFrame(im,n,fit);
}
function imageFrame(im,n,fit){
 const cv=document.createElement('canvas');cv.width=cv.height=n;const c=cv.getContext('2d',{willReadFrequently:true}),ratio=Math.min(fit/im.naturalWidth,fit/im.naturalHeight,1),w=Math.max(1,Math.round(im.naturalWidth*ratio)),h=Math.max(1,Math.round(im.naturalHeight*ratio));
 c.fillStyle='black';c.fillRect(0,0,n,n);c.drawImage(im,Math.floor((n-w)/2),Math.floor((n-h)/2),w,h);
 const rgba=c.getImageData(0,0,n,n).data,a=Float64Array.from({length:n*n},(_,i)=>.299*rgba[4*i]+.587*rgba[4*i+1]+.114*rgba[4*i+2]);
 return {a,n,w,h,native:[im.naturalWidth,im.naturalHeight]};
}

// The first two controls retain the reviewed first-batch prototype.
A.initializers['basis2d-lab']=function(root){const $=setup(root,SPECTRUM_TEMPLATES.basis);let u=4,v=3,timer=null,phase=0,mode='manual';const grid={left:42,top:20,width:414,height:318};
 function stop(){clearInterval(timer);timer=null;}root._spectrumCleanup=stop;
 function render(){
  const g=$('frequency-point').getContext('2d');g.clearRect(0,0,480,390);g.fillStyle='#f5f7f3';g.fillRect(grid.left,grid.top,grid.width,grid.height);g.strokeStyle='#d4dfd5';g.font='15px sans-serif';g.fillStyle='#5f7066';
  for(let a=0;a<80;a+=10){const x=grid.left+a/79*grid.width;g.beginPath();g.moveTo(x,grid.top);g.lineTo(x,grid.top+grid.height);g.stroke();g.fillText(a,x-5,grid.top+grid.height+22);}
  for(let b=0;b<60;b+=10){const y=grid.top+(59-b)/59*grid.height;g.beginPath();g.moveTo(grid.left,y);g.lineTo(grid.left+grid.width,y);g.stroke();g.fillText(b,14,y+5);}g.fillText('u',460,367);g.fillText('v',21,15);
  g.strokeStyle='#b8cbbb';g.setLineDash([4,4]);g.beginPath();if(mode==='circle')g.ellipse(grid.left+40/79*grid.width,grid.top+29/59*grid.height,20/79*grid.width,20/59*grid.height,0,0,2*Math.PI);else{g.moveTo(grid.left,grid.top+grid.height);g.lineTo(grid.left+grid.width,grid.top);}g.stroke();g.setLineDash([]);
  const px=grid.left+u/79*grid.width,py=grid.top+(59-v)/59*grid.height;g.beginPath();g.arc(px,py,7,0,2*Math.PI);g.fillStyle='#b46537';g.fill();g.fillStyle='#293e34';g.fillText('('+u+', '+v+')',Math.min(px+10,395),Math.max(py-10,18));
  draw($('basis-image'),S.basis(u,v),80,60,true,1);$('basis-u').value=u;$('basis-v').value=v;$('basis-u-value').value=u;$('basis-v-value').value=v;
  $('basis-readout').textContent='u='+u+'，v='+v+'；B[x,y] = cos[2π('+u+'x/80 + '+v+'y/60)]。固定显示：−1 为黑色，0 为灰色，1 为白色。';root.dataset.position=JSON.stringify({u,v});ready(root);
 }
 function set(a,b){u=Math.max(0,Math.min(79,Math.round(a)));v=Math.max(0,Math.min(59,Math.round(b)));render();}
 function drag(e){const r=$('frequency-point').getBoundingClientRect(),x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*390/r.height;set((x-grid.left)/grid.width*79,(1-(y-grid.top)/grid.height)*59);}
 $('frequency-point').onpointerdown=e=>{e.preventDefault();stop();mode='manual';e.currentTarget.setPointerCapture(e.pointerId);drag(e);};$('frequency-point').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e);};
 $('frequency-point').onpointerup=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);};
 $('frequency-point').onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(d){e.preventDefault();stop();set(u+d[0],v+d[1]);}};
 for(const id of ['basis-u','basis-v'])$(id).oninput=()=>{stop();set(Number($('basis-u').value),Number($('basis-v').value));};
 root.querySelectorAll('[data-basis]').forEach(e=>e.onclick=()=>{stop();set(...e.dataset.basis.split(',').map(Number));});
 function play(kind){stop();mode=kind;phase=0;const step=()=>{if(!root.isConnected){stop();return;}if(kind==='diagonal'){const t=(phase%160)/159;set(t*79,t*59);}else{const a=(phase%180)/180*2*Math.PI;set(40+20*Math.cos(a),30+20*Math.sin(a));}phase++;};step();timer=setInterval(step,100);}
 $('basis-diagonal').onclick=()=>play('diagonal');$('basis-circle').onclick=()=>play('circle');$('basis-stop').onclick=stop;render();
};
A.initializers['magnitude2d-lab']=function(root){const $=setup(root,SPECTRUM_TEMPLATES.magnitude),d=SPECTRUM_EXAMPLE;let logarithmic=false,version=0;$('source-image').src=BOOK_ASSETS['sp-dance'].src;
 function render(){const own=++version,series=logarithmic?d.log:d.linear,im=new Image();im.onload=()=>{if(own!==version)return;const c=$('magnitude-image');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);};im.src=series.src;
  const cv=$('magnitude-histogram');cv.width=500;cv.height=360;const c=cv.getContext('2d'),bins=series.counts,max=Math.max(...bins),left=65,top=25,width=420,height=270;c.fillStyle='#fff';c.fillRect(0,0,500,360);c.font='18px sans-serif';c.fillStyle='#526d5e';c.fillText('频点数',2,20);
  for(let t=0;t<=4;t++){const y=top+height*(1-t/4);c.fillText(Math.round(max*t/4).toLocaleString(),2,y+4);c.strokeStyle='#e5ece6';c.beginPath();c.moveTo(left,y);c.lineTo(left+width,y);c.stroke();}c.fillStyle='#487963';bins.forEach((n,i)=>{const h=n/max*height;c.fillRect(left+i*width/bins.length,top+height-h,width/bins.length-.6,h);});c.fillStyle='#405b4b';c.fillText('0',left,318);c.fillText(fmt(series.max/2),left+width/2-40,318);c.fillText(fmt(series.max),left+width-95,318);
  const label=logarithmic?'ln(1 + |F|)':'|F|';c.fillText(label,200,347);$('magnitude-mode').textContent=logarithmic?'取对数：点击切回线性':'不取对数：点击切换';$('magnitude-mode').setAttribute('aria-pressed',String(logarithmic));$('mode-label').textContent='显示量：'+label;
  $('magnitude-caption').textContent=label+'，未移位，直流在左上角。';$('histogram-caption').textContent=label+' 的直方图；横轴为数值，纵轴为频点数。';$('magnitude-readout').textContent='原图 '+d.height+' 行 × '+d.width+' 列；F[0,0] = '+fmt(d.dc)+'，平均灰度 = '+fmt(d.mean)+'；显示量最大值 = '+fmt(series.max)+'。';root.dataset.log=String(logarithmic);ready(root);
 }$('magnitude-mode').onclick=()=>{logarithmic=!logarithmic;render();};render();
};

A.initializers['spectrum-upload-lab']=async function(root){
 const $=setup(root,controls('<label for="sp-upload-example">示例图像 <select id="sp-upload-example">'+options+'</select></label><label for="sp-upload-file">本机图片 <input id="sp-upload-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"></label>')+row(figure('sp-upload-image','灰度图（含黑色补齐区域）')+figure('sp-upload-spectrum','中心化对数幅度谱'))+'<p class="result-strip" id="sp-upload-info"></p><p id="sp-upload-error" role="alert"></p><p class="note">图片等比例缩至最长边不超过 256 像素，再居中补零到能容纳它的 2 的幂正方形。透明区域按黑色处理；GIF 使用首帧。文件不会发送给本地服务。</p>');
 let serial=0;
 function show(im,name){const max=Math.min(256,Math.max(im.naturalWidth,im.naturalHeight)),n=2**Math.ceil(Math.log2(Math.max(2,max))),f=imageFrame(im,n,max),s=S.transform(f.a,n);draw($('sp-upload-image'),f.a,n,n);view($('sp-upload-spectrum'),s);$('sp-upload-info').textContent=name+'；原尺寸 '+f.native[0]+'×'+f.native[1]+' → 有效图像 '+f.w+'×'+f.h+'，计算尺寸 '+n+'×'+n+'。';root.dataset.signature=JSON.stringify({name,n,w:f.w,h:f.h,dc:s.re[0]});ready(root);}
 async function example(){const own=++serial;$('sp-upload-error').textContent='';try{const key=$('sp-upload-example').value,im=await loadImage(BOOK_ASSETS[key].src);if(own===serial)show(im,$('sp-upload-example').selectedOptions[0].textContent);}catch(e){if(own===serial)$('sp-upload-error').textContent=e.message;}}
 $('sp-upload-example').onchange=example;
 $('sp-upload-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;const own=++serial,url=URL.createObjectURL(file);$('sp-upload-error').textContent='';try{const im=await loadImage(url);if(own===serial){show(im,file.name);const select=$('sp-upload-example');let option=select.querySelector('[value="local"]');if(!option){option=document.createElement('option');option.value='local';option.disabled=true;select.append(option);}option.textContent='当前：本机图片';select.value='local';}}catch(error){if(own===serial)$('sp-upload-error').textContent=error.message;}finally{URL.revokeObjectURL(url);e.target.value='';}};
 await example();
};

async function movement(root,rotation){
 const prefix=rotation?'sp-rotate':'sp-shift',n=rotation?256:128,fit=rotation?160:96;
	 const control=controls('<label for="'+prefix+'-source">图像 <select id="'+prefix+'-source">'+options+'</select></label>')+controls(rotation?field(prefix+'-angle','旋转角度（度）',-180,180,0):'<span class="sp-drag-help">在“处理用原图”上按住并拖动，设置水平和垂直循环位移</span>'+button('sp-shift-show-phase','显示相位谱'));
	 const spectra=row(figure(prefix+'-original',rotation?'处理用原图':'处理用原图（可拖动）')+figure(prefix+'-changed',rotation?'旋转后图像':'循环位移后图像')+figure(prefix+'-before','原图的中心化对数幅度谱')+figure(prefix+'-after','变换后的中心化对数幅度谱')+phaseFigure(prefix+'-phase-before','原图的中心化彩色相位谱（−π～π）',!rotation)+phaseFigure(prefix+'-phase-after','变换后的中心化彩色相位谱（−π～π）',!rotation),rotation?'sp-six':'sp-four');
 const note=rotation?'原图等比例缩至最长边 160 像素，居中放在 256×256 黑底上，以画布中心旋转。正角度在屏幕上顺时针，使用双线性插值。黑色边界为旋转留出空间；插值会改变部分频率幅度。':'处理用原图等比例缩至最长边 96 像素，居中放在 128×128 黑底上。直接拖动原图设置位移；位移超出边界的像素从另一侧回到画布，像素值与数量保持不变。循环平移理论上保持幅度谱，只改变相位谱。';
	 const $=setup(root,control+spectra+(rotation?phaseLegendHtml:phaseLegendHtml.replace('data-phase-legend','data-phase-legend hidden'))+'<p id="'+prefix+'-info" class="result-strip"></p><p class="note">'+note+'三行两列依次上下对照空间图像、对数幅度谱与环形彩色相位谱（两个幅度谱使用同一显示标尺；相位 −π 与 +π 首尾同色无缝循环，零幅度频点呈深灰）。</p>');
	 if(!rotation){const phaseButton=$('sp-shift-show-phase'),phaseFigures=[...root.querySelectorAll('[data-phase-figure]')],legend=root.querySelector('[data-phase-legend]'),grid=phaseButton.closest('.lab-mount').querySelector('.sp-four');phaseButton.onclick=()=>{const show=phaseFigures[0].hidden;phaseFigures.forEach(figure=>figure.hidden=!show);if(legend)legend.hidden=!show;grid.classList.toggle('sp-six',show);phaseButton.textContent=show?'隐藏相位谱':'显示相位谱';phaseButton.setAttribute('aria-expanded',String(show));};}
 let f,base,maximum,serial=0,dx=0,dy=0,raf=0,dragStart=null;
 root._spectrumCleanup=()=>cancelAnimationFrame(raf);
 function update(){if(!f)return;values(root);const angle=rotation?Number($(prefix+'-angle').value):0,a=rotation?S.rotate(f.a,n,angle):S.translate(f.a,n,dx,dy),s=S.transform(a,n);draw($(prefix+'-changed'),a,n,n);view($(prefix+'-after'),s,maximum);phase($(prefix+'-phase-before'),base);phase($(prefix+'-phase-after'),s);
  let diff=0;for(let i=0;i<a.length;i++)diff=Math.max(diff,Math.abs(Math.hypot(base.re[i],base.im[i])-Math.hypot(s.re[i],s.im[i])));const relative=diff/(Math.abs(base.re[0])||1);
  $(prefix+'-info').textContent=rotation?'角度 '+angle+'°。比较两幅频谱中的主要方向；离散插值后细节不必逐点一致。':'Δx = '+dx+'，Δy = '+dy+'；幅度最大差 / 直流幅度 = '+relative.toExponential(2)+'。幅度谱基本不变，变化主要体现在相位谱。';
  root.dataset.result=JSON.stringify({relative,angle,dx,dy});root.dataset.signature=a[0]+'|'+s.re[1]+'|'+s.im[1];ready(root);
 }
 function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{raf=0;update();});}
 async function change(){const own=++serial,loaded=await frame($(prefix+'-source').value,n,fit);if(own!==serial)return;f=loaded;base=S.transform(f.a,n);if(!rotation){dx=0;dy=0;}draw($(prefix+'-original'),f.a,n,n);maximum=view($(prefix+'-before'),base);phase($(prefix+'-phase-before'),base);update();}
 $(prefix+'-source').onchange=()=>change().catch(e=>$(prefix+'-info').textContent=e.message);
 if(rotation)$(prefix+'-angle').oninput=update;else{const cv=$(prefix+'-original');cv.classList.add('sp-shift-drag');cv.setAttribute('aria-label','循环位移实验原图，按住并拖动设置水平和垂直位移');cv.onpointerdown=e=>{e.preventDefault();const r=cv.getBoundingClientRect();dragStart={x:e.clientX,y:e.clientY,dx,dy,w:r.width,h:r.height};cv.setPointerCapture(e.pointerId);cv.classList.add('is-dragging');};cv.onpointermove=e=>{if(!dragStart)return;dx=Math.max(-64,Math.min(64,dragStart.dx+Math.round((e.clientX-dragStart.x)*n/dragStart.w)));dy=Math.max(-64,Math.min(64,dragStart.dy+Math.round((e.clientY-dragStart.y)*n/dragStart.h)));schedule();};const end=e=>{if(!dragStart)return;if(cv.hasPointerCapture(e.pointerId))cv.releasePointerCapture(e.pointerId);dragStart=null;cv.classList.remove('is-dragging');update();};cv.onpointerup=end;cv.onpointercancel=end;}
 await change();
}
A.initializers['spectrum-shift-lab']=root=>movement(root,false);
A.initializers['spectrum-rotate-lab']=root=>movement(root,true);

A.initializers['spectrum-reconstruct-lab']=async function(root){
 const $=setup(root,controls(button('sp-recon-prev','上一组')+button('sp-recon-next','下一组')+button('sp-recon-zero','清零')+button('sp-recon-all','加入全部'))+controls(field('sp-recon-count','已加入的频点组数',0,1,0))+
 row(figure('sp-recon-residual','剩余图像：原图 − 累计结果')+figure('sp-recon-remaining','剩余频点的对数幅度谱')+figure('sp-recon-component','当前一组频点的空间贡献')+figure('sp-recon-result','累计恢复图像')+figure('sp-recon-selected','已选频点的对数幅度谱'),'sp-five')+
 '<p id="sp-recon-info" class="result-strip"></p><p id="sp-recon-coefficient" class="note"></p><p class="note">原图等比例缩放后居中置于 128×128 黑底。每步选取一组共轭频点，按原幅度降序排列。累计图固定按 0～255 显示；剩余图以灰色表示零、黑白分别表示 −255 和 +255；当前贡献单独按 ±峰值显示，零为灰色。两幅频谱使用原频谱的同一对数标尺。</p>');
 const f=await frame('sp-dance-original',128,128),s=S.transform(f.a,128),groups=S.rankedPairs(s),maximum=S.logView(s).maximum;let count=0;root._spectrumData={original:f.a,s,groups};$('sp-recon-count').max=groups.length;
 function update(){const r=S.reconstruct(s,groups,count),residual=Float64Array.from(f.a,(v,i)=>v-r.values[i]),remaining={n:s.n,re:Float64Array.from(s.re,(v,i)=>v-r.spectrum.re[i]),im:Float64Array.from(s.im,(v,i)=>v-r.spectrum.im[i])},group=count?groups[count-1]:null,contribution=S.contribution(s,group);let peak=0;for(const v of contribution)peak=Math.max(peak,Math.abs(v));
  draw($('sp-recon-residual'),residual,128,128,true,255);view($('sp-recon-remaining'),remaining,maximum);draw($('sp-recon-component'),contribution,128,128,true,peak);draw($('sp-recon-result'),r.values,128,128);view($('sp-recon-selected'),r.spectrum,maximum);
  $('sp-recon-count').value=count;values(root);$('sp-recon-prev').disabled=count===0;$('sp-recon-next').disabled=count===groups.length;
  const error=S.errors(f.a,r.values);$('sp-recon-info').textContent='已加入 '+count+' / '+groups.length+' 组，包含 '+r.selected+' / '+s.re.length+' 个频点。均方根误差 RMSE = '+fmt(error.rmse)+'；最大虚部残差 '+r.residue.toExponential(2)+'。';
  if(group){const {i,j}=group,u=i%128,v=Math.floor(i/128);$('sp-recon-coefficient').textContent='当前组：('+u+','+v+')'+(i===j?'（自身共轭）':' 与 ('+(j%128)+','+Math.floor(j/128)+')')+'；F = '+fmt(s.re[i])+' '+(s.im[i]<0?'−':'+')+' j'+fmt(Math.abs(s.im[i]))+'；|F| = '+fmt(group.magnitude)+'；当前空间贡献峰值 = '+fmt(peak)+'。';}else $('sp-recon-coefficient').textContent='尚未加入频点。下一组通常为直流分量，其空间贡献为常量。';
  root.dataset.result=JSON.stringify({count,total:groups.length,selected:r.selected,rmse:error.rmse,residue:r.residue});ready(root);
 }
 $('sp-recon-count').oninput=e=>{count=Number(e.target.value);update();};$('sp-recon-next').onclick=()=>{count=Math.min(groups.length,count+1);update();};$('sp-recon-prev').onclick=()=>{count=Math.max(0,count-1);update();};$('sp-recon-zero').onclick=()=>{count=0;update();};$('sp-recon-all').onclick=()=>{count=groups.length;update();};update();
};

A.initializers['spectrum-paint-lab']=async function(root){
 const $=setup(root,controls('<label for="sp-paint-tool">工具 <select id="sp-paint-tool"><option value="draw">画笔</option><option value="erase">橡皮擦</option></select></label>'+field('sp-paint-radius','笔半径（频点）',1,8,2)+field('sp-paint-strength','对数幅度增量',0,3,1.2,.1)+button('sp-paint-undo','撤销一笔')+button('sp-paint-clear','清空'))+
 row(figure('sp-paint-original','处理用原图')+figure('sp-paint-spectrum','在此绘制：中心化对数幅度谱')+figure('sp-paint-result','反变换结果（固定 0～255）')+figure('sp-paint-difference','差值 ×10：灰色为零'),'sp-four')+
 '<p id="sp-paint-info" class="result-strip"></p><p class="note">图像等比例缩放后居中置于 128×128 黑底。每笔自动写入共轭位置，直流保持不变；保留原相位。修改规则：<span class="formula-inline">L=ln(1+A)，L′=L+αm，A′=e<sup>L′</sup>−1，F′=A′e<sup>jφ</sup></span>。反变换数值参与误差计算后再截断显示。灰色差值图中，亮于灰色表示增加，暗于灰色表示减少。</p>');
 const f=await frame('sp-watermark-original',128,128),s=S.transform(f.a,128),maximum=S.logView(s).maximum,history=[];let mask=new Uint8Array(128*128),previous=null,raf=0,alive=true;
 root._spectrumCleanup=()=>{alive=false;cancelAnimationFrame(raf);};draw($('sp-paint-original'),f.a,128,128);const cv=$('sp-paint-spectrum');cv.classList.add('sp-drawable');cv.tabIndex=0;cv.setAttribute('aria-label','频域画笔画布，按住鼠标或触摸拖动绘制');
 function update(){if(!alive)return;values(root);const changed=S.editMagnitude(s,mask,Number($('sp-paint-strength').value)),result=S.inverse(changed),diff=Float64Array.from(result.values,(v,i)=>v-f.a[i]),error=S.errors(f.a,result.values);view(cv,changed,maximum);draw($('sp-paint-result'),result.values,128,128);draw($('sp-paint-difference'),diff,128,128,true,12.75);
  const marked=mask.reduce((a,b)=>a+b,0);$('sp-paint-info').textContent='已修改 '+marked+' 个频点；平均绝对差 '+fmt(error.mae)+'，最大差 '+fmt(error.max)+'；超出 0～255 的像素 '+error.clipped+' 个；最大虚部残差 '+result.residue.toExponential(2)+'。';
  $('sp-paint-undo').disabled=!history.length;root.dataset.result=JSON.stringify({marked,mae:error.mae,maximum:error.max,residue:result.residue,clipped:error.clipped});root._spectrumData={mask,s,result};ready(root);
 }
 function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(update);}
 function point(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*128,y:(e.clientY-r.top)/r.height*128};}
 function paint(p){const r=Number($('sp-paint-radius').value),erase=$('sp-paint-tool').value==='erase',from=previous||p,steps=Math.max(1,Math.ceil(Math.hypot(p.x-from.x,p.y-from.y)));for(let k=0;k<=steps;k++)S.brush(mask,128,from.x+(p.x-from.x)*k/steps,from.y+(p.y-from.y)*k/steps,r,erase);previous=p;schedule();}
 function remember(){history.push(new Uint8Array(mask));if(history.length>30)history.shift();}
 cv.onpointerdown=e=>{e.preventDefault();remember();cv.setPointerCapture(e.pointerId);previous=null;paint(point(e));};cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))paint(point(e));};cv.onpointerup=e=>{if(cv.hasPointerCapture(e.pointerId)){paint(point(e));cv.releasePointerCapture(e.pointerId);}previous=null;};cv.onpointercancel=()=>{previous=null;};
 $('sp-paint-strength').oninput=update;$('sp-paint-radius').oninput=()=>values(root);$('sp-paint-undo').onclick=()=>{if(history.length){mask=history.pop();update();}};$('sp-paint-clear').onclick=()=>{remember();mask.fill(0);update();};update();
};
};
