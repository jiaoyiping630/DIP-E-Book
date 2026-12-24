(() => {
'use strict';
const X=CourseCore,S=SpectrumCore;

// Orthonormal basis aligned with the RGB cube's Black(0,0,0)->White(1,1,1) gray axis:
// u  = [1, 1, 1]/sqrt(3)  (axial: Black -> White)
// e1 = [2,-1,-1]/sqrt(6)  (radial 0 deg: toward Red)
// e2 = [0, 1,-1]/sqrt(2)  (radial 90 deg: toward Yellow-Green)
const INV_SQRT3=1/Math.sqrt(3),INV_SQRT6=1/Math.sqrt(6),INV_SQRT2=1/Math.sqrt(2);
const U_AXIS=[INV_SQRT3,INV_SQRT3,INV_SQRT3];
const E1_AXIS=[2*INV_SQRT6,-INV_SQRT6,-INV_SQRT6];
const E2_AXIS=[0,INV_SQRT2,-INV_SQRT2];
const CENTER=[0.5,0.5,0.5];
const H_CONE=0.64,R_CONE=0.48;

// 8 vertices: 0=Black, 1=R, 2=Y, 3=G, 4=C, 5=B, 6=M, 7=White
const COL8=[
 [0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,1,1],[0,0,1],[1,0,1],[1,1,1]
];
const NAMES8=['Black','R','Y','G','C','B','M','White'];
const NAMES6=['红 R','黄 Y','绿 G','青 C','蓝 B','品红 M'];
const V0=COL8.map(p=>p.slice());
const V1=(() => {
 const out=Array.from({length:8},()=>[0,0,0]);
 out[0]=CENTER.map((c,i)=>c-H_CONE*U_AXIS[i]);
 out[7]=CENTER.map((c,i)=>c+H_CONE*U_AXIS[i]);
 for(let k=0;k<6;k++){
  const ang=k*Math.PI/3,ca=Math.cos(ang),sa=Math.sin(ang);
  out[k+1]=CENTER.map((c,i)=>c+R_CONE*(ca*E1_AXIS[i]+sa*E2_AXIS[i]));
 }
 return out;
})();

// 12 triangles: at t=0 pairs of triangles are coplanar and form the exact 6 square faces of the RGB cube;
// as t->1 they fold smoothly into the 12 lateral faces of the Double Hex-Cone!
const FACES12=[];
for(let k=0;k<6;k++){
 const a=k+1,b=((k+1)%6)+1;
 FACES12.push([7,a,b]); // Upper cone (White apex)
 FACES12.push([0,b,a]); // Lower cone (Black apex)
}
const CUBE_EDGES=[
 [0,1],[0,3],[0,5],[1,2],[1,6],[3,2],[3,4],[5,4],[5,6],[2,7],[4,7],[6,7]
];
const CONE_EXTRA_EDGES=[
 [0,2],[0,4],[0,6],[7,1],[7,3],[7,5],[2,3],[4,5],[6,1]
];

function lerpVec(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function dot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function sub3(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function cross3(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function norm3(a){const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}

// Clip triangle mesh by plane n·(X - P0) <= 0 (faithful port of clipMeshByPlane_fixed in MATLAB)
function clipMeshByPlane(V,F,C,P0,n){
 const eps=1e-9,outTris=[];
 const segHit=(A,B,CA,CB,da,db)=>{const t=da/(da-db);return [lerpVec(A,B,t),lerpVec(CA,CB,t)];};
 for(const [i0,i1,i2] of F){
  const tv=[V[i0],V[i1],V[i2]],tc=[C[i0],C[i1],C[i2]];
  const d=tv.map(p=>dot3(sub3(p,P0),n));
  const below=[0,1,2].filter(k=>d[k]<=eps),above=[0,1,2].filter(k=>d[k]>eps);
  if(below.length===3){
   outTris.push({v:tv,c:tc});
  }else if(below.length===1){
   const ib=below[0],[p1,c1]=segHit(tv[ib],tv[above[0]],tc[ib],tc[above[0]],d[ib],d[above[0]]);
   const [p2,c2]=segHit(tv[ib],tv[above[1]],tc[ib],tc[above[1]],d[ib],d[above[1]]);
   outTris.push({v:[tv[ib],p1,p2],c:[tc[ib],c1,c2]});
  }else if(below.length===2){
   const [b0,b1]=below,u0=above[0];
   const [p1,c1]=segHit(tv[b0],tv[u0],tc[b0],tc[u0],d[b0],d[u0]);
   const [p2,c2]=segHit(tv[b1],tv[u0],tc[b1],tc[u0],d[b1],d[u0]);
   outTris.push({v:[tv[b0],tv[b1],p2],c:[tc[b0],tc[b1],c2]});
   outTris.push({v:[tv[b0],p2,p1],c:[tc[b0],c2,c1]});
  }
 }
 return outTris;
}

// Camera projection (turntable around CENTER; Option B: gray-axis upright or standard R-G-B Z-up)
function makeCamera(azDeg,elDeg,W,H,scale=265,grayUp=false){
 const az=azDeg*Math.PI/180,el=elDeg*Math.PI/180;
 let right,upVec,fwd;
 if(grayUp){
  // Orient gray axis u vertically upward on screen so Double Hex-Cone stands upright!
  const horiz=[Math.cos(az)*E1_AXIS[0]+Math.sin(az)*E2_AXIS[0],Math.cos(az)*E1_AXIS[1]+Math.sin(az)*E2_AXIS[1],Math.cos(az)*E1_AXIS[2]+Math.sin(az)*E2_AXIS[2]];
  right=[-Math.sin(az)*E1_AXIS[0]+Math.cos(az)*E2_AXIS[0],-Math.sin(az)*E1_AXIS[1]+Math.cos(az)*E2_AXIS[1],-Math.sin(az)*E1_AXIS[2]+Math.cos(az)*E2_AXIS[2]];
  fwd=norm3(horiz.map((h,i)=>Math.cos(el)*h+Math.sin(el)*U_AXIS[i]));
  upVec=norm3(cross3(fwd,right));
 }else{
  // MATLAB view(az, el) with B=[0,0,1] vertical
  fwd=[Math.sin(az)*Math.cos(el),-Math.cos(az)*Math.cos(el),Math.sin(el)];
  right=norm3([Math.cos(az),Math.sin(az),0]);
  upVec=norm3(cross3(right,fwd));
  // Flip fwd so larger depth means closer to viewer
 }
 return p=>{
  const q=sub3(p,CENTER);
  const x=dot3(q,right),y=dot3(q,upVec),z=dot3(q,fwd);
  return [W*0.5+x*scale,H*0.5-y*scale,z];
 };
}

// Fast Z-buffered per-pixel barycentric Gouraud triangle rasterizer
function createZCanvas(W,H,bg=[247,249,247]){
 const buf=new Uint8ClampedArray(W*H*4),zbuf=new Float32Array(W*H);
 for(let i=0;i<W*H;i++){buf[i*4]=bg[0];buf[i*4+1]=bg[1];buf[i*4+2]=bg[2];buf[i*4+3]=255;zbuf[i]=-1e9;}
 function tri(p0,p1,p2,c0,c1,c2,alpha=1,depthBias=0){
  const minX=Math.max(0,Math.floor(Math.min(p0[0],p1[0],p2[0]))),maxX=Math.min(W-1,Math.ceil(Math.max(p0[0],p1[0],p2[0])));
  const minY=Math.max(0,Math.floor(Math.min(p0[1],p1[1],p2[1]))),maxY=Math.min(H-1,Math.ceil(Math.max(p0[1],p1[1],p2[1])));
  const area=(p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0]);
  if(Math.abs(area)<1e-5)return;
  const inv=1/area;
  for(let y=minY;y<=maxY;y++){
   const py=y+0.5;
   for(let x=minX;x<=maxX;x++){
    const px=x+0.5;
    const w0=((p1[0]-px)*(p2[1]-py)-(p1[1]-py)*(p2[0]-px))*inv;
    const w1=((p2[0]-px)*(p0[1]-py)-(p2[1]-py)*(p0[0]-px))*inv;
    const w2=1-w0-w1;
    if(w0>=-1e-4&&w1>=-1e-4&&w2>=-1e-4){
     const z=w0*p0[2]+w1*p1[2]+w2*p2[2]+depthBias,idx=y*W+x;
     if(alpha>=0.999){
      if(z>=zbuf[idx]){
       zbuf[idx]=z;
       buf[idx*4]=Math.round((w0*c0[0]+w1*c1[0]+w2*c2[0])*255);
       buf[idx*4+1]=Math.round((w0*c0[1]+w1*c1[1]+w2*c2[1])*255);
       buf[idx*4+2]=Math.round((w0*c0[2]+w1*c1[2]+w2*c2[2])*255);
      }
     }else if(z>=zbuf[idx]-1e-4){
      const r=Math.round((w0*c0[0]+w1*c1[0]+w2*c2[0])*255);
      const g=Math.round((w0*c0[1]+w1*c1[1]+w2*c2[1])*255);
      const b=Math.round((w0*c0[2]+w1*c1[2]+w2*c2[2])*255);
      buf[idx*4]=Math.round(buf[idx*4]*(1-alpha)+r*alpha);
      buf[idx*4+1]=Math.round(buf[idx*4+1]*(1-alpha)+g*alpha);
      buf[idx*4+2]=Math.round(buf[idx*4+2]*(1-alpha)+b*alpha);
     }
    }
   }
  }
 }
 return {buf,zbuf,tri,line(p0,p1,c0,c1,rad=2.2,bias=0.004,ghostAlpha=0.14,dash=0){
  const len2d=p0&&p1?Math.hypot(p1[0]-p0[0],p1[1]-p0[1]):1,steps=Math.max(2,Math.ceil(len2d*2.2)),rInt=Math.ceil(rad);
  for(let s=0;s<=steps;s++){
   const t=s/steps;
   if(dash>0&&(t*len2d)%(dash*1.9)>dash)continue;
   const cx=p0[0]+(p1[0]-p0[0])*t,cy=p0[1]+(p1[1]-p0[1])*t,cz=p0[2]+(p1[2]-p0[2])*t+bias;
   const cr=Math.round((c0[0]+(c1[0]-c0[0])*t)*255),cg=Math.round((c0[1]+(c1[1]-c0[1])*t)*255),cb=Math.round((c0[2]+(c1[2]-c0[2])*t)*255);
   const y0=Math.max(0,Math.floor(cy-rInt)),y1=Math.min(H-1,Math.ceil(cy+rInt));
   const x0=Math.max(0,Math.floor(cx-rInt)),x1=Math.min(W-1,Math.ceil(cx+rInt));
   for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
    if(Math.hypot(xx+0.5-cx,yy+0.5-cy)<=rad){
     const idx=yy*W+xx;
     if(cz>=zbuf[idx]){
      buf[idx*4]=cr;buf[idx*4+1]=cg;buf[idx*4+2]=cb;
     }else if(ghostAlpha>0){
      buf[idx*4]=Math.round(buf[idx*4]*(1-ghostAlpha)+cr*ghostAlpha);
      buf[idx*4+1]=Math.round(buf[idx*4+1]*(1-ghostAlpha)+cg*ghostAlpha);
      buf[idx*4+2]=Math.round(buf[idx*4+2]*(1-ghostAlpha)+cb*ghostAlpha);
     }
    }
   }
  }
 }};
}

function bindOrbitDrag(canvas,state,onMove){
 let drag=null;
 canvas.style.touchAction='none';
 canvas.style.cursor='grab';
 canvas.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY,az:state.az,el:state.el};
  canvas.style.cursor='grabbing';
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  state.az=((drag.az-(e.clientX-drag.x)*0.6+540)%360)-180;
  state.el=Math.max(-85,Math.min(85,drag.el+(e.clientY-drag.y)*0.5));
  onMove();
 };
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;canvas.style.cursor='grab';};
}

function multiply(s,H){return {...s,re:Float64Array.from(s.re,(v,i)=>v*H[i]),im:Float64Array.from(s.im,(v,i)=>v*H[i])};}
function restoreTurb(s,H,method,param){const gain=Float64Array.from(H,(h,i)=>{const x=i%s.n,y=Math.floor(i/s.n),u=x<s.n/2?x:x-s.n,v=y<s.n/2?y:y-s.n,D=Math.hypot(u,v),P=4-2*Math.cos(2*Math.PI*u/s.n)-2*Math.cos(2*Math.PI*v/s.n);if(method==='inverse')return h>1e-12?1/h:0;if(method==='cutoff')return h>1e-12?1/h/(1+(D/param)**20):0;return h/(h*h+param*(method==='cls'?P*P:1));});return S.inverse(multiply(s,gain)).values;}

window.RevisionCore={multiply,restoreTurb,clipMeshByPlane};

window.registerRevisionLabs=A=>{
 const {initializers,imageData,paint,select,range,figure,mount,onControls,g,value,num}=A;
 const finish=(r,info)=>{r.dataset.ready='true';r.dataset.signature=JSON.stringify(info);};
 const crop=(a,n,w,h)=>Float64Array.from({length:w*h},(_,i)=>a[Math.floor(i/w)*n+i%w]);

 // 1. Notch Filter Lab (brush-only with soft/hard feathering, radius control & real Moire images)
 initializers['notch-lab']=async host=>{
  const r=mount(host,
   `<div class="controls">${
    select('notch-source','测试图像',[
     ['C5-038-00','月面周期正弦条纹（前文合成算例）'],
     ['ch5-newsprint-car-moire','报纸网点印刷汽车摩尔纹（实采）'],
     ['ch5-church-moire','砖墙建筑实拍摩尔纹（实采）'],
     ['ch5-bentham-moire','雕版印刷肖像扫描摩尔纹（实采）']
    ],'ch5-newsprint-car-moire')
   }${
    range('notch-radius','画笔粗细（半径）',2,22,1,7)
   }${
    range('notch-hardness','画笔硬度（0 软羽化 ↔ 1 硬截断）',0,1,.05,.25)
   }<div style="display:flex;flex-direction:row;gap:8px;align-items:center;flex-wrap:nowrap;align-self:end;padding-bottom:2px"><button id="notch-undo" type="button">撤销一笔</button><button id="notch-clear" type="button">清空重涂</button></div></div>`+
   `<div class="image-pair">${figure('notch-in','含周期条纹 / 摩尔纹输入图像')}${figure('notch-out','频谱画笔对称陷波结果')}</div>`+
   `<div class="image-pair">${figure('notch-spectrum','中心化对数幅度谱（直接按住鼠标涂抹亮星）')}${figure('notch-h','陷波后的对数幅度谱（自动同步共轭对称点）')}</div>`+
   `<div class="source-credit" id="notch-credit"></div>`+
   `<p id="notch-info" class="result-strip"></p>`
  );
  let im,s,mask,baseView,modView,history=[],run=0,last=null,hover=null,drawing=false,queued=false,nearDcTouched=false;

  function drawCursorRings(id,vals){
   const cv=g(r,id);
   paint(cv,vals,s.n,s.n);
   if(!hover)return;
   const ctx=cv.getContext('2d'),rad=num(r,'notch-radius'),hard=num(r,'notch-hardness');
   const [hx,hy]=hover,px=s.n-hx,py=s.n-hy;
   ctx.save();
   ctx.lineWidth=1.2;
   ctx.strokeStyle=hard>=0.85?'rgba(255,196,70,0.95)':'rgba(92,230,214,0.95)';
   if(hard<0.85)ctx.setLineDash([3,3]);
   ctx.beginPath();ctx.arc(hx,hy,rad,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='rgba(255,140,105,0.85)';
   ctx.setLineDash([2,3]);
   ctx.beginPath();ctx.arc(px,py,rad,0,Math.PI*2);ctx.stroke();
   ctx.restore();
  }

  function update(){
   if(!s)return;
   const z=multiply(s,mask),inv=S.inverse(z);
   baseView=S.logView(s);
   modView=S.logView(z,baseView.maximum);
   paint(g(r,'notch-in'),im.gray,im.w,im.h);
   paint(g(r,'notch-out'),crop(inv.values,s.n,im.w,im.h),im.w,im.h);
   drawCursorRings('notch-spectrum',baseView.values);
   drawCursorRings('notch-h',modView.values);
   const key=value(r,'notch-source'),meta=window.BOOK_ASSETS&&window.BOOK_ASSETS[key];
   const creditEl=g(r,'notch-credit');
   if(meta&&meta.source_url){
    creditEl.innerHTML=`图像来源：<a href="${meta.source_url}" target="_blank" rel="noopener">${meta.source_name||'Wikimedia Commons'}</a>`;
   }else{
    creditEl.textContent='';
   }
   let suppressed=0;
   for(let i=0;i<mask.length;i++)if(mask[i]<0.5)suppressed++;
   const hard=num(r,'notch-hardness'),rad=num(r,'notch-radius');
   const styleDesc=hard>=0.9?'硬边理想截断':hard<=0.35?'软边高斯羽化（平滑无振铃）':'半软羽化过渡';
   g(r,'notch-info').textContent=
    `当前画笔：半径 ${rad} 格 · 硬度 ${hard.toFixed(2)}（${styleDesc}）；计算网格补零至 ${s.n}×${s.n}，已显著衰减（H < 0.5）共 ${suppressed} 个对称频点，逆变换最大虚部残差 ${inv.residue.toExponential(2)}。`+
    (nearDcTouched?' 提示：刚才笔画靠近正中心低频区（直流原点已自动保护），若涂抹中心十字主轴会损失画面整体对比度与边缘清晰度。':' 正中心直流原点已自动保护，请专门瞄准远离中心的对称干扰亮星涂抹。');
   g(r,'notch-undo').disabled=!history.length;
   finish(r,[key,rad,hard,suppressed]);
  }

  async function load(){
   const serial=++run,key=value(r,'notch-source'),pic=await imageData(key,256);
   if(serial!==run)return;
   im={...pic,gray:Float64Array.from(pic.gray)};
   s=X.spectrum(im.gray,im.w,im.h,true);
   mask=new Float64Array(s.n*s.n).fill(1);
   history=[];nearDcTouched=false;
   update();
  }

  function pos(e){
   const c=e.currentTarget,b=c.getBoundingClientRect(),k=Math.min(b.width/c.width,b.height/c.height);
   const ox=(b.width-c.width*k)/2,oy=(b.height-c.height*k)/2;
   return [(e.clientX-b.left-ox)/k,(e.clientY-b.top-oy)/k];
  }

  function dab(cx,cy){
   const rad=num(r,'notch-radius'),hard=num(r,'notch-hardness'),n=s.n,half=n/2;
   if(Math.hypot(cx-half,cy-half)<=rad+4)nearDcTouched=true;
   const isHard=hard>=0.98;
   const r0=isHard?rad:hard*rad*0.75;
   const sigma=isHard?0.001:Math.max(0.6,(1-hard)*rad*0.55);
   const reach=isHard?rad:r0+sigma*3.1;
   const x0=Math.max(0,Math.floor(cx-reach)),x1=Math.min(n-1,Math.ceil(cx+reach));
   const y0=Math.max(0,Math.floor(cy-reach)),y1=Math.min(n-1,Math.ceil(cy+reach));
   for(let yy=y0;yy<=y1;yy++){
    for(let xx=x0;xx<=x1;xx++){
     const d=Math.hypot(xx-cx,yy-cy);
     if(d>reach)continue;
     let att=1;
     if(isHard){
      att=d<=rad?0:1;
     }else if(d<=r0){
      att=0;
     }else{
      const t=(d-r0)/sigma;
      att=1-Math.exp(-0.5*t*t);
     }
     if(att>=0.999)continue;
     const raw=S.shiftIndex(yy*n+xx,n),opp=S.partner(raw,n);
     if(raw===0||opp===0)continue;
     const next=Math.min(mask[raw],mask[opp],att);
     mask[raw]=mask[opp]=next;
    }
   }
  }

  for(const id of ['notch-spectrum','notch-h']){
   const c=g(r,id);
   c.style.touchAction='none';
   c.style.cursor='crosshair';
   c.onpointerdown=e=>{
    if(!s)return;
    history.push(mask.slice());
    if(history.length>25)history.shift();
    drawing=true;
    last=hover=pos(e);
    c.setPointerCapture(e.pointerId);
    dab(...last);
    update();
   };
   c.onpointermove=e=>{
    if(!s)return;
    const p=pos(e);
    hover=p;
    if(!drawing){
     if(baseView&&modView){drawCursorRings('notch-spectrum',baseView.values);drawCursorRings('notch-h',modView.values);}
     return;
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(p[0]-last[0],p[1]-last[1])*1.5));
    for(let i=1;i<=steps;i++)dab(last[0]+(p[0]-last[0])*i/steps,last[1]+(p[1]-last[1])*i/steps);
    last=p;
    if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;update();});}
   };
   c.onpointerup=c.onpointercancel=()=>{drawing=false;last=null;};
   c.onpointerleave=()=>{
    hover=null;
    if(!drawing&&baseView&&modView){paint(g(r,'notch-spectrum'),baseView.values,s.n,s.n);paint(g(r,'notch-h'),modView.values,s.n,s.n);}
   };
  }

  g(r,'notch-undo').onclick=()=>{if(history.length){mask=history.pop();update();}};
  g(r,'notch-clear').onclick=()=>{history.push(mask.slice());mask.fill(1);nearDcTouched=false;update();};
  onControls(r,update);
  g(r,'notch-source').onchange=load;
  await load();
 };

 // 2. Atmospheric Turbulence 4-Way Restoration Lab
 initializers['turbulence-lab']=async host=>{
  const r=mount(host,`<div class="controls">${range('turb-k','湍流强度系数 k',0,.004,.00025,.001)}${range('turb-noise','噪声标准差 / 255',0,.03,.001,.005)}${range('turb-cut','巴特沃斯截止半径 D₀',5,120,1,35)}${range('turb-wiener','维纳参数 log₁₀ K',-8,1,.25,-3)}${range('turb-cls','正则化参数 log₁₀ γ',-8,1,.25,-3)}</div><div class="image-triple">${figure('turb-original','清晰航拍参考原图')}${figure('turb-observed','大气湍流退化与加性噪声观测')}${figure('turb-inverse','直接逆滤波')}</div><div class="image-triple">${figure('turb-cutoff','径向受限（带截止）逆滤波')}${figure('turb-wiener-out','维纳滤波复原')}${figure('turb-cls-out','约束最小二乘方复原')}</div><p class="result-strip" id="turb-info"></p>`),im=await imageData('aerial-reference',256),n=256,truth=im.gray,s=X.spectrum(truth,n,n,false);
  function update(){const k=num(r,'turb-k'),H=Float64Array.from({length:n*n},(_,i)=>{const x=i%n,y=Math.floor(i/n),u=x<n/2?x:x-n,v=y<n/2?y:y-n;return Math.exp(-k*(u*u+v*v)**(5/6));}),blur=S.inverse(multiply(s,H)).values,observed=X.noise(blur,'gaussian',num(r,'turb-noise'),19),gs=S.transform(observed,n);paint(g(r,'turb-original'),truth,n,n);paint(g(r,'turb-observed'),observed,n,n);const metrics=[];for(const [method,id,param] of [['inverse','turb-inverse',0],['cutoff','turb-cutoff',num(r,'turb-cut')],['wiener','turb-wiener-out',10**num(r,'turb-wiener')],['cls','turb-cls-out',10**num(r,'turb-cls')]]){const out=restoreTurb(gs,H,method,param),mse=out.reduce((a,v,i)=>a+(v-truth[i])**2,0)/out.length;paint(g(r,id),out,n,n);metrics.push(`${g(r,id).getAttribute('aria-label')} MSE = ${mse.toFixed(1)}`);}g(r,'turb-info').textContent=`湍流传递函数 H(u,v) = exp[−k(u²+v²)^(5/6)]（256×256 网格）。带截止逆滤波使用 10 阶巴特沃斯低通抑制外围高频；约束最小二乘采用拉普拉斯平滑算子。当前误差对比：${metrics.join(' ｜ ')}。`;finish(r,metrics);}
  onControls(r,update);update();
 };

 // 3. Unified 3D Sweeping Constant-Hue Triangle & RGB Cube -> Double Hex-Cone Morph Lab (Section 6.2)
 const NAMES_FULL=['Black','Red','Yellow','Green','Cyan','Blue','Magenta','White'];
 const CUBE_BW_DASHED=[[0,1],[0,3],[0,5],[7,2],[7,4],[7,6]];
 const CONE_BW_EXTRA=[[0,2],[0,4],[0,6],[7,1],[7,3],[7,5]];
 const V_HEX=COL8.map((p,i)=>{
  if(i===0||i===7)return p.slice();
  const ax=dot3(sub3(p,CENTER),U_AXIS);
  return [p[0]-ax*U_AXIS[0],p[1]-ax*U_AXIS[1],p[2]-ax*U_AXIS[2]];
 });

 initializers['rgb-section-lab']=host=>{
  const r=mount(host,`<div class="controls">${range('morph-t','形变进度 t（0 立方体 → 1 双六棱锥）',0,1,.01,0)}<button id="morph-play" type="button" class="primary">播放形变动画</button></div><div style="max-width:440px;margin:0 auto">${figure('morph-3d','动点沿六个纯色顶点连续扫描同色相三角形（按住画面拖动可旋转三维视角）')}</div><p class="result-strip" id="morph-info"></p>`);
  const W=420,H=400,cam={az:-64,el:15};
  const cv=g(r,'morph-3d');
  cv.width=W;cv.height=H;
  const startTs=performance.now();
  let sweepId=0,morphAnimId=0,lastBucket=-1;

  function stopMorph(){
   if(morphAnimId){
    cancelAnimationFrame(morphAnimId);
    morphAnimId=0;
    if(r.isConnected)g(r,'morph-play').textContent=num(r,'morph-t')>=0.99?'重新播放形变':'播放形变动画';
   }
  }

  function updateInfo(t,u){
   const edgeIdx=Math.floor(u),iA=edgeIdx+1,iB=((edgeIdx+1)%6)+1;
   const hueDeg=Math.round((u/6)*360)%360;
   const stateText=t<0.02
    ?'原始 RGB 立方体：6 个纯色顶点高低交错排列，同色相三角形随动点上下起伏扫过全立方体。'
    :t>0.98
     ?'双六棱锥：6 个纯色顶点已拉平至同一水平赤道面围成正六边形，上下对称连接纯白与纯黑顶点。'
     :'连续形变中：保持纯黑与纯白不动，6 个纯色顶点正沿平行于灰度轴方向移向同一水平面。';
   g(r,'morph-info').textContent=`形变进度 t = ${t.toFixed(2)}｜当前扫描边：${NAMES_FULL[iA]} → ${NAMES_FULL[iB]}（色相角 H ≈ ${hueDeg}°）。${stateText}`;
  }

  function drawFrame(now){
   if(!cv.isConnected){sweepId=0;stopMorph();return;}
   const t=num(r,'morph-t');
   const Vt=COL8.map((p,i)=>lerpVec(p,V_HEX[i],t));
   const u=(3+(now-startTs)/1500)%6;
   const k=Math.floor(u),f=u-k,iA=k+1,iB=((k+1)%6)+1;
   const P3=lerpVec(Vt[iA],Vt[iB],f),CP=lerpVec(COL8[iA],COL8[iB],f);

   const proj=makeCamera(cam.az,cam.el,W,H,176,true);
   const zc=createZCanvas(W,H,[251,252,250]);
   const pW=proj(Vt[7]),pK=proj(Vt[0]),pP=proj(P3);

   // Fill constant-hue triangle (White, Black, P) by 3-point barycentric color interpolation
   zc.tri(pW,pK,pP,[1,1,1],[0,0,0],CP,1.0);

   const pts8=Vt.map(proj);
   const dashCol=[0.34,0.42,0.40];
   for(const [a,b] of CUBE_BW_DASHED){
    zc.line(pts8[a],pts8[b],dashCol,dashCol,0.95,0.002,0.22,5.5);
   }
   if(t>0.03){
    const extraCol=lerpVec([0.92,0.94,0.93],dashCol,t);
    for(const [a,b] of CONE_BW_EXTRA){
     zc.line(pts8[a],pts8[b],extraCol,extraCol,0.9,0.002,0.18*t,5.5);
    }
   }
   for(let e=0;e<6;e++){
    const a=e+1,b=((e+1)%6)+1;
    zc.line(pts8[a],pts8[b],COL8[a],COL8[b],2.15,0.004,0.18);
   }

   const ctx=cv.getContext('2d');
   ctx.putImageData(new ImageData(zc.buf,W,H),0,0);

   // Crisp border of sweeping triangle & vertical Black-White gray axis
   ctx.strokeStyle='rgba(36,54,48,0.72)';ctx.lineWidth=1.15;
   ctx.beginPath();ctx.moveTo(pW[0],pW[1]);ctx.lineTo(pP[0],pP[1]);ctx.lineTo(pK[0],pK[1]);ctx.stroke();
   ctx.strokeStyle='#37474f';ctx.lineWidth=1.85;
   ctx.beginPath();ctx.moveTo(pK[0],pK[1]);ctx.lineTo(pW[0],pW[1]);ctx.stroke();

   // 8 vertex dots & labels
   ctx.font='600 12px Segoe UI, sans-serif';
   for(let i=0;i<8;i++){
    const [x,y]=pts8[i],c=COL8[i];
    ctx.beginPath();ctx.arc(x,y,4.6,0,Math.PI*2);
    ctx.fillStyle=`rgb(${c.map(v=>Math.round(v*255)).join(',')})`;ctx.fill();
    ctx.strokeStyle='#1f2d28';ctx.lineWidth=1.25;ctx.stroke();
    const label=NAMES_FULL[i];
    ctx.fillStyle='#1d2e28';
    let lx=x+8,ly=y+4;
    if(i===7){lx=x-17;ly=y-10;}
    else if(i===0){lx=x-15;ly=y+17;}
    else if(x<W*0.46){ctx.textAlign='right';lx=x-8;}
    ctx.fillText(label,lx,ly);
    ctx.textAlign='start';
   }

   // Moving point P highlight ring
   ctx.beginPath();ctx.arc(pP[0],pP[1],6.2,0,Math.PI*2);
   ctx.fillStyle=`rgb(${CP.map(v=>Math.round(v*255)).join(',')})`;ctx.fill();
   ctx.strokeStyle='#ffffff';ctx.lineWidth=2.2;ctx.stroke();
   ctx.beginPath();ctx.arc(pP[0],pP[1],6.8,0,Math.PI*2);
   ctx.strokeStyle='#14201c';ctx.lineWidth=1.3;ctx.stroke();

   const bucket=Math.round(t*100)*100+Math.floor(u*12);
   if(bucket!==lastBucket){
    lastBucket=bucket;
    updateInfo(t,u);
   }
   sweepId=requestAnimationFrame(drawFrame);
  }

  bindOrbitDrag(cv,cam,()=>{finish(r,[num(r,'morph-t'),Math.round(cam.az),Math.round(cam.el)]);});
  g(r,'morph-play').onclick=()=>{
   if(morphAnimId){stopMorph();return;}
   let t0=num(r,'morph-t');if(t0>=0.99)t0=0;
   const mStart=performance.now()-t0*2400;
   g(r,'morph-play').textContent='暂停形变';
   function tickMorph(now){
    if(!r.isConnected){stopMorph();return;}
    const next=Math.min(1,(now-mStart)/2400);
    const eased=next<0.5?4*next*next*next:1-Math.pow(-2*next+2,3)/2;
    g(r,'morph-t').value=eased.toFixed(2);A.ranges(r);
    if(next<1)morphAnimId=requestAnimationFrame(tickMorph);
    else{morphAnimId=0;g(r,'morph-play').textContent='重新播放形变';finish(r,[1,Math.round(cam.az),Math.round(cam.el)]);}
   }
   morphAnimId=requestAnimationFrame(tickMorph);
  };
  g(r,'morph-t').addEventListener('input',()=>{
   stopMorph();
   lastBucket=-1;
   finish(r,[num(r,'morph-t'),Math.round(cam.az),Math.round(cam.el)]);
  });
  finish(r,[0,Math.round(cam.az),Math.round(cam.el)]);
  sweepId=requestAnimationFrame(drawFrame);
 };

 // 4. Section 6.2: HSI Double Hex-Cone Axial Slice & Front Cross-Section View
 initializers['hexcone-slice-lab']=host=>{
  const r=mount(host,`<div class="controls">${range('hc-s','轴向截面位置 s / h（−1 黑 → 0 中截面 → +1 白）',-.95,.95,.01,0)}</div><div class="image-pair">${figure('hc-3d','HSI 双六棱锥三维轴向切面（按住拖动可旋转视角）')}${figure('hc-2d','当前水平截面正视图')}</div><p class="result-strip" id="hc-info"></p>`);
  const W=400,H=400,cam={az:-64,el:22};

  function sliceGeometry(sNorm){
   const s=Math.max(-0.98,Math.min(0.98,sNorm))*H_CONE;
   const rad=Math.max(0,R_CONE*(1-Math.abs(s)/H_CONE));
   const ctr=CENTER.map((c,i)=>c+s*U_AXIS[i]);
   const t=Math.min(1,Math.abs(s)/H_CONE);
   const target=s>=0?[1,1,1]:[0,0,0];
   const ctrCol=lerpVec([0.5,0.5,0.5],target,t);
   const hex=[],edgeCol=[];
   for(let k=0;k<6;k++){
    const ang=k*Math.PI/3,ca=Math.cos(ang),sa=Math.sin(ang);
    hex.push(ctr.map((c,i)=>c+rad*(ca*E1_AXIS[i]+sa*E2_AXIS[i])));
    edgeCol.push(lerpVec(COL8[k+1],target,t));
   }
   return {s,t,rad,ctr,ctrCol,hex,edgeCol};
  }

  function render3D(sl){
   const cv=g(r,'hc-3d');cv.width=W;cv.height=H;
   const proj=makeCamera(cam.az,cam.el,W,H,240,true);
   const zc=createZCanvas(W,H,[247,249,247]);

   const pCtr=proj(sl.ctr),pHex=sl.hex.map(proj);
   for(let k=0;k<6;k++){
    const kn=(k+1)%6;
    zc.tri(pCtr,pHex[k],pHex[kn],sl.ctrCol,sl.edgeCol[k],sl.edgeCol[kn],1.0,0.002);
   }

   const tris=clipMeshByPlane(V1,FACES12,COL8,sl.ctr,U_AXIS);
   for(const item of tris){
    const pv=item.v.map(proj);
    zc.tri(pv[0],pv[1],pv[2],item.c[0],item.c[1],item.c[2],1.0);
   }

   const ctx=cv.getContext('2d');
   ctx.putImageData(new ImageData(zc.buf,W,H),0,0);

   const L=R_CONE*1.28;
   const rect3=[
    sl.ctr.map((c,i)=>c+L*(E1_AXIS[i]+E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(-E1_AXIS[i]+E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(-E1_AXIS[i]-E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(E1_AXIS[i]-E2_AXIS[i]))
   ].map(proj);
   ctx.strokeStyle='rgba(38,123,112,0.55)';ctx.lineWidth=1.2;ctx.setLineDash([4,3]);
   ctx.beginPath();rect3.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();ctx.setLineDash([]);

   const ptsAll=V1.map(proj);
   ctx.strokeStyle='rgba(90,108,100,0.26)';ctx.lineWidth=1;
   for(const [i0,i1,i2] of FACES12){
    for(const [a,b] of [[i0,i1],[i1,i2],[i2,i0]]){
     ctx.beginPath();ctx.moveTo(ptsAll[a][0],ptsAll[a][1]);ctx.lineTo(ptsAll[b][0],ptsAll[b][1]);ctx.stroke();
    }
   }

   ctx.strokeStyle='#1d2e28';ctx.lineWidth=1.8;
   ctx.beginPath();pHex.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();

   ctx.strokeStyle='#37474f';ctx.lineWidth=1.6;ctx.setLineDash([5,4]);
   ctx.beginPath();ctx.moveTo(ptsAll[0][0],ptsAll[0][1]);ctx.lineTo(ptsAll[7][0],ptsAll[7][1]);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#1d2e28';ctx.font='bold 12px Segoe UI, sans-serif';
   ctx.fillText('White (+h)',ptsAll[7][0]+8,ptsAll[7][1]+4);
   ctx.fillText('Black (−h)',ptsAll[0][0]+8,ptsAll[0][1]+4);
  }

  function render2D(sl){
   const cv=g(r,'hc-2d');cv.width=W;cv.height=H;
   const zc=createZCanvas(W,H,[247,249,247]);
   const maxR=148,scaleR=maxR/R_CONE,curR=sl.rad*scaleR;
   const c2=[W/2,H/2,0];
   const h2=Array.from({length:6},(_,k)=>{const a=k*Math.PI/3;return [W/2+curR*Math.cos(a),H/2-curR*Math.sin(a),0];});
   for(let k=0;k<6;k++){
    const kn=(k+1)%6;
    zc.tri(c2,h2[k],h2[kn],sl.ctrCol,sl.edgeCol[k],sl.edgeCol[kn],1.0);
   }
   const ctx=cv.getContext('2d');
   ctx.putImageData(new ImageData(zc.buf,W,H),0,0);

   // Outer equatorial reference hexagon (dashed)
   ctx.strokeStyle='#b8c4bc';ctx.lineWidth=1.2;ctx.setLineDash([4,4]);
   ctx.beginPath();
   for(let k=0;k<6;k++){const a=k*Math.PI/3,x=W/2+maxR*Math.cos(a),y=H/2-maxR*Math.sin(a);k?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.closePath();ctx.stroke();ctx.setLineDash([]);

   if(curR>2){
    ctx.strokeStyle='#243831';ctx.lineWidth=1.8;
    ctx.beginPath();h2.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();
    // Center gray-axis point marker
    ctx.beginPath();ctx.arc(c2[0],c2[1],3.5,0,Math.PI*2);
    const g255=Math.round(sl.ctrCol[0]*255);
    ctx.fillStyle=`rgb(${g255},${g255},${g255})`;ctx.fill();
    ctx.strokeStyle=g255>140?'#1f2e28':'#ffffff';ctx.lineWidth=1.3;ctx.stroke();
   }

   for(let k=0;k<6;k++){
    const a=k*Math.PI/3,lx=W/2+(maxR+24)*Math.cos(a),ly=H/2-(maxR+20)*Math.sin(a);
    ctx.fillStyle='#2a3f37';ctx.font='12px Segoe UI, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(NAMES6[k],lx,ly);
   }
   ctx.textAlign='start';ctx.textBaseline='alphabetic';
  }

  function update(){
   const sNorm=num(r,'hc-s'),sl=sliceGeometry(sNorm);
   render3D(sl);
   render2D(sl);
   const level=(sNorm+1)/2;
   const g255=Math.round(sl.ctrCol[0]*255);
   g(r,'hc-info').textContent=`截面位置 s/h = ${sNorm>=0?'+':''}${sNorm.toFixed(2)}｜强度高度 ${(level*100).toFixed(0)}%（中心灰度点 RGB = (${g255}, ${g255}, ${g255})），正六边形截面半径为中截面的 ${((1-Math.abs(sNorm))*100).toFixed(0)}%。越靠近黑白两端极点，可呈现的纯色范围越窄。`;
   finish(r,[sNorm]);
  }

  bindOrbitDrag(g(r,'hc-3d'),cam,update);
  onControls(r,update);
  update();
 };

 // 5. Section 6.1: Cone Spectral Response Curves & Metamerism (580 nm Yellow vs. R + G Yellow)
 initializers['cone-response-lab']=host=>{
  const r=mount(host,`<div class="controls">${select('cone-mode','观察模式',[['metamer','同色异谱对比：580 nm 物理黄光 vs. 红+绿合成黄光'],['mono','单色光波长连续扫描（400–700 nm）']],'metamer')}${range('cone-wl','单色光波长 λ (nm)',400,700,2,580)}</div><div class="image-pair">${figure('cone-curves','三类视锥细胞归一化光谱响应曲线与入射光采样')}${figure('cone-bars','视锥细胞总激活量 [蓝 S, 绿 M, 红 L] 与色彩感知结果')}</div><p class="result-strip" id="cone-info"></p>`);

  // Smooth cone response functions matching Gonzalez Fig. 6.3 (peaks at 445 nm Blue, 535 nm Green, 575 nm Red)
  function coneS(wl){if(wl>562)return 0;const s=wl<445?31:37,v=Math.exp(-0.5*((wl-445)/s)**2);return wl>530?v*Math.max(0,(562-wl)/32):v;}
  function coneM(wl){if(wl>685)return 0;const s=wl<535?45:51,v=Math.exp(-0.5*((wl-535)/s)**2);return wl>650?v*Math.max(0,(685-wl)/35):v;}
  function coneL(wl){const s=wl<575?48:53;return Math.exp(-0.5*((wl-575)/s)**2);}
  const conesAt=wl=>[coneS(wl),coneM(wl),coneL(wl)];

  // Approximate display sRGB for a monochromatic wavelength [400..700 nm]
  function wlToRgb(wl,gain=1){
   let R=0,G=0,B=0;
   if(wl>=380&&wl<440){R=-(wl-440)/60;B=1;}
   else if(wl>=440&&wl<490){G=(wl-440)/50;B=1;}
   else if(wl>=490&&wl<510){G=1;B=-(wl-510)/20;}
   else if(wl>=510&&wl<580){R=(wl-510)/70;G=1;}
   else if(wl>=580&&wl<645){R=1;G=-(wl-645)/65;}
   else if(wl>=645&&wl<=705){R=1;}
   const att=wl>650?0.35+0.65*(705-wl)/55:wl<420?0.35+0.65*(wl-380)/40:1;
   const f=v=>Math.round(255*Math.pow(Math.max(0,Math.min(1,v*att*gain)),0.8));
   return [f(R),f(G),f(B)];
  }
  // Map [S, M, L] cone excitations to perceptual display swatch (calibrated so 580nm @ 0.80 -> vivid warm yellow)
  function smlToDisplay([s,m,l]){
   // Invert cone matrix at primaries R(630), G(530), B(450) to find equivalent display RGB drive
   const cR=conesAt(630),cG=conesAt(530),cB=conesAt(450);
   // Solve 3x3 [cB, cG, cR] * [b, g, r]^T = [s, m, l]^T via Cramer's / Gauss
   const A=[[cB[0],cG[0],cR[0],s],[cB[1],cG[1],cR[1],m],[cB[2],cG[2],cR[2],l]];
   for(let k=0;k<3;k++){
    let piv=k;for(let i=k+1;i<3;i++)if(Math.abs(A[i][k])>Math.abs(A[piv][k]))piv=i;
    [A[k],A[piv]]=[A[piv],A[k]];
    const d=A[k][k]||1e-9;
    for(let j=k;j<4;j++)A[k][j]/=d;
    for(let i=0;i<3;i++)if(i!==k){const f=A[i][k];for(let j=k;j<4;j++)A[i][j]-=f*A[k][j];}
   }
   let bDrive=Math.max(0,A[0][3]),gDrive=Math.max(0,A[1][3]),rDrive=Math.max(0,A[2][3]);
   // Map drive weights to display sRGB (with R(630)=[1,0.12,0], G(530)=[0.25,1,0], B(450)=[0.06,0.12,1])
   const lin=[rDrive*1.0+gDrive*0.28+bDrive*0.06, rDrive*0.14+gDrive*0.98+bDrive*0.10, bDrive*1.02+gDrive*0.02];
   return lin.map(v=>Math.round(255*Math.pow(Math.max(0,Math.min(1,v)),0.72)));
  }

  // Exact metamer weights for 530nm + 630nm matching 580nm (intensity I0 = 0.80) on M & L cones
  const I0=0.80,ref580=conesAt(580).map(v=>v*I0);
  const g530=conesAt(530),r630=conesAt(630);
  const detML=g530[1]*r630[2]-r630[1]*g530[2];
  const W_G_MATCH=(ref580[1]*r630[2]-ref580[2]*r630[1])/detML;
  const W_R_MATCH=(g530[1]*ref580[2]-g530[2]*ref580[1])/detML;

  function update(){
   const mode=value(r,'cone-mode');
   r.querySelector('[data-control="cone-wl"]').hidden=mode!=='mono';

   const cv1=g(r,'cone-curves'),cv2=g(r,'cone-bars');
   const W=480,H=310;cv1.width=W;cv1.height=H;cv2.width=W;cv2.height=H;
   const ctx1=cv1.getContext('2d'),ctx2=cv2.getContext('2d');
   ctx1.fillStyle='#fbfcfa';ctx1.fillRect(0,0,W,H);
   ctx2.fillStyle='#fbfcfa';ctx2.fillRect(0,0,W,H);

   // Plot frame on cv1
   const L0=48,R0=W-18,T0=28,B0=H-44,PW=R0-L0,PH=B0-T0;
   const xOf=wl=>L0+(wl-400)/300*PW,yOf=v=>B0-Math.min(1.12,v)*PH*0.90;

   // Rainbow spectrum strip under x-axis
   for(let px=0;px<PW;px++){
    const wl=400+px/PW*300,[cr,cg,cb]=wlToRgb(wl,1);
    ctx1.fillStyle=`rgb(${cr},${cg},${cb})`;
    ctx1.fillRect(L0+px,B0+2,1.5,8);
   }
   ctx1.strokeStyle='#cfd8d2';ctx1.lineWidth=1;
   ctx1.beginPath();ctx1.moveTo(L0,T0);ctx1.lineTo(L0,B0);ctx1.lineTo(R0,B0);ctx1.stroke();
   ctx1.fillStyle='#5c6e66';ctx1.font='11px Segoe UI, sans-serif';ctx1.textAlign='center';
   for(let wl=400;wl<=700;wl+=50){
    const x=xOf(wl);
    ctx1.beginPath();ctx1.moveTo(x,B0);ctx1.lineTo(x,B0+4);ctx1.stroke();
    ctx1.fillText(wl===700?'700 nm':String(wl),x,B0+24);
   }
   ctx1.save();ctx1.translate(15,(T0+B0)/2);ctx1.rotate(-Math.PI/2);
   ctx1.fillText('相对光吸收率',0,0);ctx1.restore();

   // Draw 3 overlapping cone curves
   const CURVES=[
    {fn:coneS,col:'#2563eb',fill:'rgba(37,99,235,0.08)',peak:445,lbl:'蓝敏 S (445nm)'},
    {fn:coneM,col:'#16a34a',fill:'rgba(22,163,74,0.08)',peak:535,lbl:'绿敏 M (535nm)'},
    {fn:coneL,col:'#dc2626',fill:'rgba(220,38,38,0.08)',peak:575,lbl:'红敏 L (575nm)'},
   ];
   for(const c of CURVES){
    ctx1.beginPath();ctx1.moveTo(xOf(400),B0);
    for(let wl=400;wl<=700;wl+=2)ctx1.lineTo(xOf(wl),yOf(c.fn(wl)));
    ctx1.lineTo(xOf(700),B0);ctx1.closePath();ctx1.fillStyle=c.fill;ctx1.fill();
    ctx1.beginPath();
    for(let wl=400;wl<=700;wl+=2){const x=xOf(wl),y=yOf(c.fn(wl));wl===400?ctx1.moveTo(x,y):ctx1.lineTo(x,y);}
    ctx1.strokeStyle=c.col;ctx1.lineWidth=2.2;ctx1.stroke();
   }
   ctx1.font='bold 11px Segoe UI, sans-serif';
   ctx1.fillStyle='#2563eb';ctx1.fillText('Blue (445)',xOf(445),yOf(1)-6);
   ctx1.fillStyle='#16a34a';ctx1.fillText('Green (535)',xOf(526),yOf(1)-6);
   ctx1.fillStyle='#dc2626';ctx1.fillText('Red (575)',xOf(592),yOf(1)-6);

   // Compute excitations depending on mode
   let smlA,smlB=null,labelA='',labelB='',swA,swB=null;
   const drawBeam=(wl,weight,col,dash,tag)=>{
    const x=xOf(wl),topY=yOf(Math.min(1.08,weight));
    ctx1.save();ctx1.strokeStyle=col;ctx1.lineWidth=2.2;if(dash)ctx1.setLineDash([5,4]);
    ctx1.beginPath();ctx1.moveTo(x,B0);ctx1.lineTo(x,topY);ctx1.stroke();ctx1.setLineDash([]);
    for(const [ci,fn,cc] of [[0,coneS,'#2563eb'],[1,coneM,'#16a34a'],[2,coneL,'#dc2626']]){
     const v=fn(wl)*weight;
     if(v>0.01){
      ctx1.beginPath();ctx1.arc(x,yOf(fn(wl)),4.2,0,Math.PI*2);
      ctx1.fillStyle=cc;ctx1.fill();ctx1.strokeStyle='#fff';ctx1.lineWidth=1.3;ctx1.stroke();
     }
    }
    ctx1.fillStyle='#1f2d28';ctx1.font='bold 11px Segoe UI, sans-serif';
    ctx1.fillText(tag,x,Math.max(14,topY-6));
    ctx1.restore();
   };

   if(mode==='mono'){
    const wl=num(r,'cone-wl');
    smlA=conesAt(wl).map(v=>v*0.85);
    const [cr,cg,cb]=wlToRgb(wl,1);
    swA=[cr,cg,cb];
    drawBeam(wl,0.85,`rgb(${Math.min(210,cr)},${Math.min(190,cg)},${Math.min(210,cb)})`,false,`${wl}nm`);
    labelA=`单色光 ${wl} nm`;
   }else{
    const wR=W_R_MATCH,wG=W_G_MATCH;
    smlA=ref580.slice();
    smlB=[g530[0]*wG+r630[0]*wR, g530[1]*wG+r630[1]*wR, g530[2]*wG+r630[2]*wR];
    swA=smlToDisplay(smlA);
    swB=smlToDisplay(smlB);
    drawBeam(580,I0,'#ca8a04',false,'580nm 黄');
    drawBeam(530,wG,'#15803d',true,`530nm 绿(×${wG.toFixed(2)})`);
    drawBeam(630,wR,'#b91c1c',true,`630nm 红(×${wR.toFixed(2)})`);
    labelA='580 nm 物理单色黄光';
    labelB='630 nm 红 + 530 nm 绿叠加';
   }

   // Right canvas: Cone activation bar chart + Perceived color swatch(es)
   ctx2.textAlign='start';
   const swY=18,swH=52;
   if(!smlB){
    ctx2.fillStyle=`rgb(${swA.join(',')})`;
    ctx2.fillRect(46,swY,W-92,swH);
    ctx2.strokeStyle='#cbd5cf';ctx2.strokeRect(46,swY,W-92,swH);
    ctx2.fillStyle=swA[0]*0.3+swA[1]*0.6+swA[2]*0.1>145?'#1c2a25':'#ffffff';
    ctx2.font='bold 12px Segoe UI, sans-serif';ctx2.textAlign='center';
    ctx2.fillText(`${labelA} 的色彩感知示意`,W/2,swY+31);
   }else{
    const bw=(W-110)/2;
    for(const [idx,sw,lbl] of [[0,swA,'物理 580 nm 黄光感知色'],[1,swB,'红+绿双光叠加感知色']]){
     const x0=44+idx*(bw+22);
     ctx2.fillStyle=`rgb(${sw.join(',')})`;ctx2.fillRect(x0,swY,bw,swH);
     ctx2.strokeStyle='#cbd5cf';ctx2.strokeRect(x0,swY,bw,swH);
     ctx2.fillStyle=sw[0]*0.3+sw[1]*0.6+sw[2]*0.1>145?'#1c2a25':'#ffffff';
     ctx2.font='bold 11.5px Segoe UI, sans-serif';ctx2.textAlign='center';
     ctx2.fillText(lbl,x0+bw/2,swY+30);
    }
   }

   // Bar chart region
   const bTop=94,bBot=H-38,bH=bTop<bBot?bBot-bTop:150,maxVal=1.15;
   ctx2.strokeStyle='#cfd8d2';ctx2.lineWidth=1;
   ctx2.beginPath();ctx2.moveTo(46,bTop);ctx2.lineTo(46,bBot);ctx2.lineTo(W-22,bBot);ctx2.stroke();
   const CONE_NAMES=['蓝敏视锥 (S)','绿敏视锥 (M)','红敏视锥 (L)'];
   const CONE_COLS=['#2563eb','#16a34a','#dc2626'];
   for(let c=0;c<3;c++){
    const cx=115+c*122;
    if(!smlB){
     const hA=Math.min(1,smlA[c]/maxVal)*bH;
     ctx2.fillStyle=CONE_COLS[c];
     ctx2.fillRect(cx-24,bBot-hA,48,hA);
     ctx2.fillStyle='#1f2d28';ctx2.font='bold 11.5px Segoe UI, sans-serif';ctx2.textAlign='center';
     ctx2.fillText(smlA[c].toFixed(2),cx,bBot-hA-6);
    }else{
     const hA=Math.min(1,smlA[c]/maxVal)*bH,hB=Math.min(1,smlB[c]/maxVal)*bH;
     ctx2.fillStyle=CONE_COLS[c];ctx2.globalAlpha=0.88;
     ctx2.fillRect(cx-34,bBot-hA,29,hA);
     ctx2.globalAlpha=0.45;
     ctx2.fillRect(cx+5,bBot-hB,29,hB);
     ctx2.globalAlpha=1;
     ctx2.strokeStyle=CONE_COLS[c];ctx2.lineWidth=1.5;ctx2.setLineDash([3,2]);
     ctx2.strokeRect(cx+5,bBot-hB,29,hB);ctx2.setLineDash([]);
     ctx2.fillStyle='#1f2d28';ctx2.font='11px Segoe UI, sans-serif';ctx2.textAlign='center';
     ctx2.fillText(smlA[c].toFixed(2),cx-19.5,bBot-hA-5);
     ctx2.fillText(smlB[c].toFixed(2),cx+19.5,bBot-hB-5);
    }
    ctx2.fillStyle='#2c3e37';ctx2.font='bold 12px Segoe UI, sans-serif';ctx2.textAlign='center';
    ctx2.fillText(CONE_NAMES[c],cx,bBot+20);
   }
   if(smlB){
    ctx2.font='11px Segoe UI, sans-serif';ctx2.fillStyle='#4a5d55';ctx2.textAlign='right';
    ctx2.fillText('实心柱：580 nm 单色黄光 ｜ 虚框柱：630 nm 红 + 530 nm 绿叠加',W-22,bTop-4);
   }

   if(mode==='mono'){
    const wl=num(r,'cone-wl');
    g(r,'cone-info').textContent=`单色波长 λ = ${wl} nm｜三类视锥细胞激活量：S(蓝) = ${smlA[0].toFixed(2)}，M(绿) = ${smlA[1].toFixed(2)}，L(红) = ${smlA[2].toFixed(2)}。由于响应曲线宽阔且相互重叠，单一波长往往同时激活两到三类视锥细胞。`;
    finish(r,[mode,wl,...smlA.map(v=>v.toFixed(2))]);
   }else{
    g(r,'cone-info').textContent=`580 nm 物理黄光激活量 [S, M, L] = [${smlA.map(v=>v.toFixed(2)).join(', ')}]；630 nm 红光 + 530 nm 绿光叠加激活量 = [${smlB.map(v=>v.toFixed(2)).join(', ')}]。两组截然不同的物理光谱在三类视锥细胞上激发出了相同的响应比例，因此大脑感知到同一种黄色（同色异谱）。`;
    finish(r,[mode,...smlB.map(v=>v.toFixed(2))]);
   }
  }
  onControls(r,update);
  update();
 };

 // 5b. Section 6.1: Constrained 6-Axis Optical Filter Lab (Ambient White CMY / Green Leaf 6-Filter / White-Gold Dress 20% Residual Pass)
 initializers['color-filter-lab']=host=>{
  const r=mount(host,
   `<div class="controls">`+
    select('flt-scene','观察场景',[
     ['white','环境白光（仅展示 CMY 三种滤光片）'],
     ['leaf','绿叶（展示全部六种滤光片）'],
     ['dress','白金相间的连衣裙（六种滤光片，其他颜色透过 20%）']
    ],'white')+
    `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">`+
     `<button type="button" id="flt-preset-spread">退回外圈</button>`+
     `<button type="button" id="flt-preset-cmy">推入 青+品红+黄</button>`+
    `</div>`+
   `</div>`+
   `<figure class="figure-stage"><span class="figure-label">滤光片减色光学台（各滤光片仅沿虚线轴向滑移且圆心不到达中央；点击画面可移动探测十字）</span><canvas id="flt-stage" aria-label="彩色滤光片轴向拖动叠合实验" role="img" style="width:100%;max-width:680px;height:auto;display:block;margin:0 auto;cursor:grab;touch-action:none;border-radius:6px"></canvas></figure>`+
   `<p class="result-strip" id="flt-info"></p>`
  );

  const W=680,H=404,CX=340,CY=202,RF=54,D_MIN=26,D_MAX=128;
  const SPECS=[
   {id:'C',name:'青色 Cyan',short:'青 C',absorbNote:'吸收红光 (R)',ang:-150,isCMY:true,T:[0,1,1],rim:'#0891b2',pass0:'透 绿+蓝，其余 0%',pass20:'绿+蓝 100%，红透过 20%'},
   {id:'M',name:'品红 Magenta',short:'品红 M',absorbNote:'吸收绿光 (G)',ang:-30,isCMY:true,T:[1,0,1],rim:'#c026d3',pass0:'透 红+蓝，其余 0%',pass20:'红+蓝 100%，绿透过 20%'},
   {id:'Y',name:'黄色 Yellow',short:'黄 Y',absorbNote:'吸收蓝光 (B)',ang:90,isCMY:true,T:[1,1,0],rim:'#ca8a04',pass0:'透 红+绿，其余 0%',pass20:'红+绿 100%，蓝透过 20%'},
   {id:'R',name:'红色 Red',short:'红 R',absorbNote:'',ang:-90,isCMY:false,T:[1,0,0],rim:'#dc2626',pass0:'仅透 红，其余 0%',pass20:'红 100%，绿/蓝透过 20%'},
   {id:'G',name:'绿色 Green',short:'绿 G',absorbNote:'',ang:30,isCMY:false,T:[0,1,0],rim:'#16a34a',pass0:'仅透 绿，其余 0%',pass20:'绿 100%，红/蓝透过 20%'},
   {id:'B',name:'蓝色 Blue',short:'蓝 B',absorbNote:'',ang:150,isCMY:false,T:[0,0,1],rim:'#2563eb',pass0:'仅透 蓝，其余 0%',pass20:'蓝 100%，红/绿透过 20%'}
  ];
  const filters=SPECS.map((s,idx)=>{
   const rad=s.ang*Math.PI/180,ux=Math.cos(rad),uy=Math.sin(rad),d=112;
   return {...s,idx,ux,uy,d,x:CX+d*ux,y:CY+d*uy,tabX:0,tabY:0};
  });
  let drawOrder=[0,1,2,3,4,5];
  let probe={x:CX,y:CY};

  function syncPos(f){
   f.d=Math.max(D_MIN,Math.min(D_MAX,f.d));
   f.x=CX+f.d*f.ux;
   f.y=CY+f.d*f.uy;
  }

  function activeList(scene){
   return scene==='white'?filters.filter(f=>f.isCMY):filters;
  }

  const bgCache={};
  function getBg(scene){
   if(bgCache[scene])return bgCache[scene];
   const off=document.createElement('canvas');off.width=W;off.height=H;
   const octx=off.getContext('2d');
   octx.fillStyle='#fbfcfa';octx.fillRect(0,0,W,H);
   octx.strokeStyle='#eaefec';octx.lineWidth=1;
   for(let x=20;x<W;x+=26){octx.beginPath();octx.moveTo(x,0);octx.lineTo(x,H);octx.stroke();}
   for(let y=20;y<H;y+=26){octx.beginPath();octx.moveTo(0,y);octx.lineTo(W,y);octx.stroke();}

   if(scene==='leaf'){
    octx.save();octx.translate(CX,CY);octx.scale(0.65,0.65);octx.rotate(-0.28);
    octx.strokeStyle='#159922';octx.lineWidth=5.5;octx.lineCap='round';
    octx.beginPath();octx.moveTo(-118,4);octx.quadraticCurveTo(-98,4,-84,0);octx.stroke();
    octx.fillStyle='rgb(6, 208, 14)';
    octx.beginPath();
    octx.moveTo(-88,0);
    octx.bezierCurveTo(-48,-64,40,-62,104,0);
    octx.bezierCurveTo(40,62,-48,64,-88,0);
    octx.closePath();octx.fill();
    octx.strokeStyle='rgb(20, 242, 28)';octx.lineWidth=2.6;
    octx.beginPath();octx.moveTo(-84,0);octx.quadraticCurveTo(6,-2,98,0);octx.stroke();
    octx.lineWidth=1.7;
    for(const vx of [-50,-20,8,36,64]){
     const span=(1-Math.abs(vx-8)/102)*38;
     octx.beginPath();octx.moveTo(vx,0);octx.quadraticCurveTo(vx+13,-span*0.6,vx+24,-span);octx.stroke();
     octx.beginPath();octx.moveTo(vx,0);octx.quadraticCurveTo(vx+13,span*0.6,vx+24,span);octx.stroke();
    }
    octx.restore();
   }else if(scene==='dress'){
    const grad=octx.createRadialGradient(CX,CY,24,CX,CY,190);
    grad.addColorStop(0,'#eef1ee');grad.addColorStop(1,'#f8faf8');
    octx.fillStyle=grad;octx.fillRect(0,0,W,H);

    octx.save();
    octx.translate(CX,CY);
    octx.scale(0.66,0.66);
    const dressPath=new Path2D();
    dressPath.moveTo(-36,-106);
    dressPath.lineTo(-21,-106);
    dressPath.quadraticCurveTo(0,-88,21,-106);
    dressPath.lineTo(36,-106);
    dressPath.quadraticCurveTo(42,-72,38,-44);
    dressPath.lineTo(31,-14);
    dressPath.quadraticCurveTo(58,42,76,108);
    dressPath.quadraticCurveTo(0,118,-76,108);
    dressPath.quadraticCurveTo(-58,42,-31,-14);
    dressPath.lineTo(-38,-44);
    dressPath.quadraticCurveTo(-42,-72,-36,-106);
    dressPath.closePath();

    octx.save();
    octx.clip(dressPath);
    const bands=[
     [-110,-86,'gold'],[-86,-62,'white'],[-62,-44,'gold'],[-44,-22,'white'],
     [-22,-6,'gold'],[-6,20,'white'],[20,38,'gold'],[38,66,'white'],
     [66,84,'gold'],[84,122,'white']
    ];
    for(const [y0,y1,kind] of bands){
     if(kind==='white'){
      octx.fillStyle='rgb(244, 246, 252)';
      octx.fillRect(-90,y0,180,y1-y0);
      for(const px of [-46,-18,12,42]){
       octx.fillStyle='rgba(214, 220, 235, 0.55)';
       octx.fillRect(px,y0,7,y1-y0);
      }
     }else{
      octx.fillStyle='rgb(194, 152, 44)';
      octx.fillRect(-90,y0,180,y1-y0);
      octx.strokeStyle='rgb(156, 116, 24)';octx.lineWidth=1.2;
      for(let lx=-78;lx<=78;lx+=10){
       octx.beginPath();octx.arc(lx,y0+3,4,0,Math.PI);octx.stroke();
       octx.beginPath();octx.arc(lx+5,y1-3,4,Math.PI,Math.PI*2);octx.stroke();
      }
     }
    }
    const sideShade=octx.createLinearGradient(-76,0,76,0);
    sideShade.addColorStop(0,'rgba(0,0,0,0.12)');
    sideShade.addColorStop(0.22,'rgba(0,0,0,0)');
    sideShade.addColorStop(0.78,'rgba(0,0,0,0)');
    sideShade.addColorStop(1,'rgba(0,0,0,0.14)');
    octx.fillStyle=sideShade;octx.fillRect(-85,-112,170,235);
    octx.restore();

    octx.strokeStyle='#8c9690';octx.lineWidth=2.0;
    octx.stroke(dressPath);
    octx.restore();
   }

   const raw=octx.getImageData(0,0,W,H).data;
   bgCache[scene]=raw;
   return raw;
  }

  function applyPreset(kind){
   const scene=value(r,'flt-scene');
   for(const f of filters){
    if(kind==='spread')f.d=112;
    else if(kind==='cmy')f.d=f.isCMY?D_MIN:120;
    syncPos(f);
   }
   probe=scene==='dress'?{x:CX,y:CY+6}:{x:CX,y:CY};
   render();
  }

  const cv=g(r,'flt-stage');cv.width=W;cv.height=H;
  const ctx=cv.getContext('2d');
  const imgBuf=ctx.createImageData(W,H);

  function describeColor(r8,g8,b8){
   if(r8<28&&g8<28&&b8<28)return '全黑（光线被阻断，几乎无光入眼）';
   if(r8<62&&g8<55&&b8<68)return `深黑褐色 RGB(${r8}, ${g8}, ${b8})`;
   const hr=r8>140,hg=g8>140,hb=b8>140;
   if(hr&&hg&&hb)return '白光（红+绿+蓝均强）';
   if(r8>150&&g8>115&&b8<85)return `金黄色 RGB(${r8}, ${g8}, ${b8})`;
   if(hr&&hg&&!hb)return '黄色（红+绿透过）';
   if(!hr&&hg&&hb)return '青色（绿+蓝透过）';
   if(hr&&!hg&&hb)return '品红色（红+蓝透过）';
   if(hr&&!hg&&!hb)return '红色（红光主导）';
   if(!hr&&hg&&!hb)return '绿色（绿光主导）';
   if(!hr&&!hg&&hb)return `蓝色 RGB(${r8}, ${g8}, ${b8})`;
   return `RGB(${r8}, ${g8}, ${b8})`;
  }

  function render(){
   const scene=value(r,'flt-scene'),bg=getBg(scene),dst=imgBuf.data;
   const act=activeList(scene),actSet=new Set(act.map(f=>f.idx));
   const leak=scene==='dress'?0.20:0.0;
   const r2=RF*RF;

   dst.set(bg);
   for(const f of act){
    const x0=Math.max(0,Math.floor(f.x-RF)),x1=Math.min(W-1,Math.ceil(f.x+RF));
    const y0=Math.max(0,Math.floor(f.y-RF)),y1=Math.min(H-1,Math.ceil(f.y+RF));
    const tr=f.T[0]?1:leak,tg=f.T[1]?1:leak,tb=f.T[2]?1:leak;
    for(let y=y0;y<=y1;y++){
     const dy=y-f.y,dy2=dy*dy,row=y*W;
     for(let x=x0;x<=x1;x++){
      const dx=x-f.x;
      if(dx*dx+dy2<=r2){
       const p=(row+x)*4;
       dst[p]=Math.round(dst[p]*tr);
       dst[p+1]=Math.round(dst[p+1]*tg);
       dst[p+2]=Math.round(dst[p+2]*tb);
      }
     }
    }
   }
   ctx.putImageData(imgBuf,0,0);

   // Radial guide rails & central stop ring (r = D_MIN > 0 so filter centers never reach canvas center)
   ctx.save();
   ctx.strokeStyle='rgba(95, 118, 110, 0.28)';
   ctx.lineWidth=1.2;
   ctx.setLineDash([4,4]);
   ctx.beginPath();ctx.arc(CX,CY,D_MIN,0,Math.PI*2);ctx.stroke();
   for(const f of act){
    ctx.beginPath();
    ctx.moveTo(CX+D_MIN*f.ux,CY+D_MIN*f.uy);
    ctx.lineTo(CX+D_MAX*f.ux,CY+D_MAX*f.uy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle='rgba(95, 118, 110, 0.42)';
    ctx.beginPath();ctx.arc(CX+D_MIN*f.ux,CY+D_MIN*f.uy,2.6,0,Math.PI*2);ctx.fill();
    ctx.setLineDash([4,4]);
   }
   ctx.restore();

   for(const idx of drawOrder){
    if(!actSet.has(idx))continue;
    const f=filters[idx];
    ctx.save();
    ctx.beginPath();ctx.arc(f.x,f.y,RF,0,Math.PI*2);
    ctx.strokeStyle='rgba(255,255,255,0.78)';ctx.lineWidth=3.0;ctx.stroke();
    ctx.strokeStyle=f.rim;ctx.lineWidth=1.8;ctx.stroke();

    ctx.fillStyle=f.rim;
    ctx.beginPath();ctx.arc(f.x,f.y,2.8,0,Math.PI*2);ctx.fill();

    const showAbsorb=scene==='white'&&Boolean(f.absorbNote);
    const pillOff=showAbsorb?24:15;
    const tx=Math.max(52,Math.min(W-52,f.x+f.ux*(RF+pillOff)));
    const ty=Math.max(showAbsorb?22:14,Math.min(H-(showAbsorb?22:14),f.y+f.uy*(RF+pillOff-2)));
    f.tabX=tx;f.tabY=ty;
    ctx.font='bold 11.5px system-ui, "Microsoft YaHei", sans-serif';
    const wMain=ctx.measureText(f.short).width;
    let wSub=0;
    if(showAbsorb){
     ctx.font='10.5px system-ui, "Microsoft YaHei", sans-serif';
     wSub=ctx.measureText(f.absorbNote).width;
    }
    const tw=Math.max(wMain,wSub)+16,th=showAbsorb?35:20;
    ctx.fillStyle='rgba(255,255,255,0.96)';
    ctx.strokeStyle=f.rim;ctx.lineWidth=1.5;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(tx-tw/2,ty-th/2,tw,th,9);
    else ctx.rect(tx-tw/2,ty-th/2,tw,th);
    ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';
    if(showAbsorb){
     ctx.font='bold 11.5px system-ui, "Microsoft YaHei", sans-serif';
     ctx.fillStyle='#1c2e28';
     ctx.fillText(f.short,tx,ty-7);
     ctx.font='10.5px system-ui, "Microsoft YaHei", sans-serif';
     ctx.fillStyle='#485c54';
     ctx.fillText(f.absorbNote,tx,ty+8);
    }else{
     ctx.font='bold 11.5px system-ui, "Microsoft YaHei", sans-serif';
     ctx.fillStyle='#1c2e28';
     ctx.fillText(f.short,tx,ty+0.5);
    }
    ctx.restore();
   }

   const px=Math.max(0,Math.min(W-1,Math.round(probe.x))),py=Math.max(0,Math.min(H-1,Math.round(probe.y)));
   const pi=(py*W+px)*4,rOut=dst[pi],gOut=dst[pi+1],bOut=dst[pi+2];
   const rIn=bg[pi],gIn=bg[pi+1],bIn=bg[pi+2];
   const lum=rOut*0.3+gOut*0.59+bOut*0.11;
   ctx.save();
   ctx.strokeStyle=lum>130?'#162420':'#ffffff';ctx.lineWidth=1.8;
   ctx.beginPath();ctx.arc(px,py,6,0,Math.PI*2);ctx.stroke();
   ctx.beginPath();ctx.moveTo(px-10,py);ctx.lineTo(px+10,py);ctx.moveTo(px,py-10);ctx.lineTo(px,py+10);ctx.stroke();
   ctx.restore();

   const hit=act.filter(f=>Math.hypot(px-f.x,py-f.y)<=RF);
   let inDesc=describeColor(rIn,gIn,bIn);
   if(scene==='leaf')inDesc=gIn>180&&rIn<80?'绿叶反射的绿光':'背景反射的白光';
   else if(scene==='dress'){
    if(rIn>175&&gIn>130&&bIn<80)inDesc='连衣裙金色蕾丝条纹';
    else if(rIn>205&&gIn>205&&bIn>215)inDesc='连衣裙白色布料条纹';
    else inDesc='浅灰背景';
   }
   const hitDesc=hit.length?hit.map(f=>`${f.name}（${scene==='dress'?f.pass20:f.pass0}）`).join(' → '):'未覆盖滤光片';
   const extraTip=scene==='dress'?'（试把“蓝 B”滤光片推向裙身：白色条纹变亮蓝、金色条纹因缺蓝光且红绿仅透过 20% 而变深黑，白金裙呈现出“蓝黑裙”色貌！）':'';
   g(r,'flt-info').textContent=`探测点光学链路：入射【${inDesc}】 → 穿过【${hitDesc}】 → 呈现【${describeColor(rOut,gOut,bOut)}】。${extraTip}`;
   finish(r,[scene,rOut,gOut,bOut,hit.length]);
  }

  let dragF=null,dragOffX=0,dragOffY=0,moved=false;
  function toStage(e){
   const rect=cv.getBoundingClientRect();
   return {x:(e.clientX-rect.left)*(W/rect.width),y:(e.clientY-rect.top)*(H/rect.height)};
  }
  cv.addEventListener('pointerdown',e=>{
   const p=toStage(e);moved=false;
   const actSet=new Set(activeList(value(r,'flt-scene')).map(f=>f.idx));
   let picked=null;
   for(let i=drawOrder.length-1;i>=0;i--){
    const idx=drawOrder[i];
    if(!actSet.has(idx))continue;
    const f=filters[idx];
    if(Math.hypot(p.x-f.tabX,p.y-f.tabY)<=22||Math.hypot(p.x-f.x,p.y-f.y)<=RF){picked=f;break;}
   }
   if(picked){
    dragF=picked;dragOffX=p.x-picked.x;dragOffY=p.y-picked.y;
    drawOrder=drawOrder.filter(i=>i!==picked.idx);drawOrder.push(picked.idx);
    cv.style.cursor='grabbing';
    cv.setPointerCapture?.(e.pointerId);
   }else{
    probe=p;render();
   }
  });
  cv.addEventListener('pointermove',e=>{
   if(!dragF)return;
   const p=toStage(e);
   const nx=p.x-dragOffX,ny=p.y-dragOffY;
   if(Math.hypot(nx-dragF.x,ny-dragF.y)>2)moved=true;
   dragF.d=(nx-CX)*dragF.ux+(ny-CY)*dragF.uy;
   syncPos(dragF);
   render();
  });
  const endDrag=e=>{
   if(dragF&&!moved){const p=toStage(e);probe=p;}
   dragF=null;cv.style.cursor='grab';render();
  };
  cv.addEventListener('pointerup',endDrag);
  cv.addEventListener('pointercancel',()=>{dragF=null;cv.style.cursor='grab';});

  g(r,'flt-preset-spread').onclick=()=>applyPreset('spread');
  g(r,'flt-preset-cmy').onclick=()=>applyPreset('cmy');
  g(r,'flt-scene').addEventListener('change',()=>applyPreset('spread'));
  applyPreset('spread');
 };

 // 6. Section 6.2: CIELAB Perceptual Uniformity Color-Pair Distance Tester
 initializers['cielab-uniformity-lab']=host=>{
  const PRESETS={
   'same-rgb':{
    a1:'#4545d1',a2:'#1345d1',aNote:'深蓝区域：R 分量相差 50',
    b1:'#1c42ae',b2:'#1c6a90',bNote:'蓝–青交界：G+40、B−30（欧氏距离同为 50）',
   },
   'same-de':{
    a1:'#5546d2',a2:'#0f46d2',aNote:'深蓝区域：需移动 70 个 RGB 单位才产生明显微差',
    b1:'#78807d',b2:'#84797d',bNote:'中性灰绿–灰红附近：仅移动 13.9 个 RGB 单位就产生同等感知色差',
   },
   'green-vs-gray':{
    a1:'#14d228',a2:'#14d25a',aNote:'高饱和亮绿区：B 分量相差 50',
    b1:'#5f8778',b2:'#876978',bNote:'青灰与藕荷灰：R+40、G−30（欧氏距离同为 50）',
   },
  };
  const r=mount(host,`<div class="controls">${select('lab-preset','测试案例',[['same-rgb','案例一：RGB 欧氏距离完全相等（ΔRGB = 50.0），但视觉色差悬殊'],['same-de','案例二：人眼感知色差相近（ΔE*ab ≈ 9），但 RGB 距离相差 5 倍'],['green-vs-gray','案例三：高饱和亮绿区 vs. 低饱和青灰/红灰（ΔRGB = 50.0）']],'same-rgb')}</div><div class="image-pair"><div class="figure-stage" style="padding:14px"><span class="figure-label" id="pair-a-title">颜色对 A</span><div style="display:flex;height:112px;border-radius:10px;overflow:hidden;border:1px solid #cfd8d2;margin:8px 0"><div id="sw-a1" style="flex:1"></div><div id="sw-a2" style="flex:1"></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;margin-bottom:6px"><span style="display:inline-flex;align-items:center;gap:6px"><span id="dot-a1" style="width:14px;height:14px;border-radius:4px;border:1px solid #cbd5cf;display:inline-block"></span><span id="txt-a1"></span></span><span style="display:inline-flex;align-items:center;gap:6px"><span id="dot-a2" style="width:14px;height:14px;border-radius:4px;border:1px solid #cbd5cf;display:inline-block"></span><span id="txt-a2"></span></span></div><div id="metrics-a" class="calc" style="margin:0;font-size:12.5px"></div></div><div class="figure-stage" style="padding:14px"><span class="figure-label" id="pair-b-title">颜色对 B</span><div style="display:flex;height:112px;border-radius:10px;overflow:hidden;border:1px solid #cfd8d2;margin:8px 0"><div id="sw-b1" style="flex:1"></div><div id="sw-b2" style="flex:1"></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;margin-bottom:6px"><span style="display:inline-flex;align-items:center;gap:6px"><span id="dot-b1" style="width:14px;height:14px;border-radius:4px;border:1px solid #cbd5cf;display:inline-block"></span><span id="txt-b1"></span></span><span style="display:inline-flex;align-items:center;gap:6px"><span id="dot-b2" style="width:14px;height:14px;border-radius:4px;border:1px solid #cbd5cf;display:inline-block"></span><span id="txt-b2"></span></span></div><div id="metrics-b" class="calc" style="margin:0;font-size:12.5px"></div></div></div><p class="result-strip" id="lab-unif-info"></p>`);

  const hexToRgb=h=>{const n=parseInt(h.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];};
  function srgbToLab([R,G,B]){
   const lin=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);};
   const rl=lin(R),gl=lin(G),bl=lin(B);
   const x=(0.4124564*rl+0.3575761*gl+0.1804375*bl)/0.95047;
   const y=(0.2126729*rl+0.7151522*gl+0.0721750*bl)/1.00000;
   const z=(0.0193339*rl+0.1191920*gl+0.9503041*bl)/1.08883;
   const f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
   const fx=f(x),fy=f(y),fz=f(z);
   return [116*fy-16, 500*(fx-fy), 200*(fy-fz)];
  }
  const dist3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

  function renderPair(tag,h1,h2,note){
   const c1=hexToRgb(h1),c2=hexToRgb(h2),l1=srgbToLab(c1),l2=srgbToLab(c2);
   const dRgb=dist3(c1,c2),dLab=dist3(l1,l2);
   g(r,'sw-'+tag+'1').style.background=h1;
   g(r,'sw-'+tag+'2').style.background=h2;
   g(r,'dot-'+tag+'1').style.background=h1;
   g(r,'dot-'+tag+'2').style.background=h2;
   g(r,'txt-'+tag+'1').textContent=`RGB(${c1.join(',')})`;
   g(r,'txt-'+tag+'2').textContent=`RGB(${c2.join(',')})`;
   g(r,'pair-'+tag+'-title').textContent=`颜色对 ${tag.toUpperCase()}${note?' · '+note:''}`;
   const wRgb=Math.min(100,dRgb/1.2),wLab=Math.min(100,dLab*1.6);
   g(r,'metrics-'+tag).innerHTML=
    `<div>Lab₁ = (${l1.map(v=>v.toFixed(1)).join(', ')}) → Lab₂ = (${l2.map(v=>v.toFixed(1)).join(', ')})</div>`+
    `<div style="margin-top:5px"><strong>RGB 欧氏距离 ΔRGB = ${dRgb.toFixed(2)}</strong><div style="height:6px;background:#e5ece8;border-radius:3px;margin-top:2px"><div style="height:6px;width:${wRgb.toFixed(1)}%;background:#607d8b;border-radius:3px"></div></div></div>`+
    `<div style="margin-top:5px"><strong>CIELAB 色差 ΔE*ab = ${dLab.toFixed(2)}</strong><div style="height:6px;background:#e5ece8;border-radius:3px;margin-top:2px"><div style="height:6px;width:${wLab.toFixed(1)}%;background:#1e7a6d;border-radius:3px"></div></div></div>`;
   return {dRgb,dLab};
  }

  function update(){
   const key=value(r,'lab-preset'),p=PRESETS[key]||PRESETS['same-rgb'];
   const mA=renderPair('a',p.a1,p.a2,p.aNote);
   const mB=renderPair('b',p.b1,p.b2,p.bNote);
   g(r,'lab-unif-info').textContent=`对比结果：颜色对 A 的 ΔRGB = ${mA.dRgb.toFixed(2)}、ΔE*ab = ${mA.dLab.toFixed(2)}；颜色对 B 的 ΔRGB = ${mB.dRgb.toFixed(2)}、ΔE*ab = ${mB.dLab.toFixed(2)}。可以看到，RGB 欧氏距离并不能忠实反映人眼看到的颜色跨度，而经感知均匀化设计的 CIELAB 距离 ΔE*ab 与肉眼在两半色块交界处感受到的色差高度吻合（通常 ΔE*ab < 2 人眼极难察觉，ΔE*ab > 10 差异明显）。`;
   finish(r,[key,mA.dRgb.toFixed(1),mA.dLab.toFixed(1),mB.dRgb.toFixed(1),mB.dLab.toFixed(1)]);
  }

  g(r,'lab-preset').addEventListener('change',update);
  update();
 };

 // 7. Section 6.4: Grayscale Discrimination Limit vs. Fixed Random Color LUT Grid Test (4x4 / 6x6 / 8x8)
 initializers['gray-vs-lut-grid-lab']=host=>{
  const r=mount(host,
   `<div class="controls">`+
    select('glg-n','网格规格',[
     ['4','4 × 4 网格（16 格）'],
     ['6','6 × 6 网格（36 格）'],
     ['8','8 × 8 网格（64 格）']
    ],'6')+
    `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">`+
     `<button type="button" id="glg-reshuffle" class="primary">换一组灰度格子</button>`+
     `<button type="button" id="glg-toggle-lut">先遮住右图自测</button>`+
    `</div>`+
   `</div>`+
   `<div class="image-pair">`+
    figure('glg-gray','单通道灰度网格（部分格子相同、部分相差数个灰阶）')+
    figure('glg-color','经随机但固定的 256 色 LUT 映射结果')+
   `</div>`+
   `<p class="result-strip" id="glg-info"></p>`
  );

  // Build a deterministic, fixed 256-entry pseudo-random RGB Lookup Table (LUT[0..255])
  // Adjacent gray values jump across golden-angle hues & varied lightness/saturation so any gray difference != 0 maps to an unmistakably distinct color, while identical gray values always map to the exact same color!
  const FIXED_LUT=new Uint8Array(256*3);
  {
   let seed=20260604;
   const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
   for(let v=0;v<256;v++){
    const h=((v*0.38196601125)+0.17*rnd())%1;
    const s=0.62+0.33*((v*7)%11)/10;
    const val=0.52+0.44*((v*13+5)%17)/16;
    const [cr,cg,cb]=X.hsvToRgb(h,s,val);
    FIXED_LUT[v*3]=Math.round(cr);
    FIXED_LUT[v*3+1]=Math.round(cg);
    FIXED_LUT[v*3+2]=Math.round(cb);
   }
  }

  let patternSeed=1,cells=new Uint8Array(36),distinctCount=0,hideRight=false,pickedIdx=0;

  function buildPattern(){
   const N=num(r,'glg-n'),M=N*N;
   // Choose K distinct gray levels (< M so some tiles share the exact same gray while others differ subtly by 4~9 levels!)
   const K=N===4?9:N===6?18:28;
   let s=(patternSeed*2654435761)>>>0;
   const rnd=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};

   // Generate K distinct gray levels in [32..224] with minimum step 4 so differences are subtle in grayscale (4~12 levels)
   const palette=[];
   const span=192,stepBase=span/K;
   for(let k=0;k<K;k++){
    const jitter=(rnd()-0.5)*Math.min(3,stepBase*0.35);
    const gv=Math.max(24,Math.min(232,Math.round(32+(k+0.5)*stepBase+jitter)));
    if(!palette.includes(gv))palette.push(gv);
   }
   distinctCount=palette.length;

   // Ensure every palette gray appears at least once, and fill remaining M - distinctCount cells with duplicates from palette
   const arr=new Uint8Array(M);
   for(let i=0;i<M;i++){
    arr[i]=i<distinctCount?palette[i]:palette[Math.floor(rnd()*distinctCount)];
   }
   // Fisher-Yates shuffle across the N x N grid
   for(let i=M-1;i>0;i--){
    const j=Math.floor(rnd()*(i+1));
    const tmp=arr[i];arr[i]=arr[j];arr[j]=tmp;
   }
   cells=arr;
   pickedIdx=0;
  }

  function drawGrid(canvas,isColor){
   const N=num(r,'glg-n'),S=384,PAD=10,GAP=N>=8?3:4;
   canvas.width=S;canvas.height=S;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#eef2ef';
   ctx.fillRect(0,0,S,S);

   if(isColor&&hideRight){
    ctx.fillStyle='#f4f7f5';
    ctx.fillRect(PAD,PAD,S-PAD*2,S-PAD*2);
    ctx.strokeStyle='#cbd6cf';ctx.lineWidth=1.5;ctx.setLineDash([6,4]);
    ctx.strokeRect(PAD+4,PAD+4,S-PAD*2-8,S-PAD*2-8);ctx.setLineDash([]);
    ctx.fillStyle='#344b43';ctx.font='bold 15px system-ui, "Microsoft YaHei", sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('已遮盖右侧伪彩色视图',S/2,S/2-14);
    ctx.font='13px system-ui, "Microsoft YaHei", sans-serif';ctx.fillStyle='#5c7068';
    ctx.fillText('先数数左图共有几种灰，再点击上方“揭晓右图与答案”',S/2,S/2+14);
    return;
   }

   const cellW=(S-PAD*2-GAP*(N-1))/N;
   const targetVal=pickedIdx>=0&&pickedIdx<cells.length?cells[pickedIdx]:-1;

   for(let row=0;row<N;row++){
    for(let col=0;col<N;col++){
     const idx=row*N+col,gv=cells[idx];
     const x=PAD+col*(cellW+GAP),y=PAD+row*(cellW+GAP);
     if(isColor){
      ctx.fillStyle=`rgb(${FIXED_LUT[gv*3]},${FIXED_LUT[gv*3+1]},${FIXED_LUT[gv*3+2]})`;
     }else{
      ctx.fillStyle=`rgb(${gv},${gv},${gv})`;
     }
     ctx.fillRect(x,y,cellW,cellW);

     // If not in self-test hidden mode, highlight all tiles sharing the clicked tile's exact gray value!
     if(!hideRight&&gv===targetVal){
      ctx.strokeStyle=idx===pickedIdx?'#ff5722':'#ffffff';
      ctx.lineWidth=idx===pickedIdx?3.2:2.4;
      ctx.strokeRect(x+1.5,y+1.5,cellW-3,cellW-3);
      ctx.strokeStyle='#162420';
      ctx.lineWidth=1.1;
      ctx.strokeRect(x+3.2,y+3.2,cellW-6.4,cellW-6.4);
     }
    }
   }
  }

  function render(){
   const N=num(r,'glg-n'),M=N*N;
   drawGrid(g(r,'glg-gray'),false);
   drawGrid(g(r,'glg-color'),true);
   const gv=cells[pickedIdx]||0;
   const sameCnt=Array.from(cells).filter(v=>v===gv).length;
   const cr=FIXED_LUT[gv*3],cg=FIXED_LUT[gv*3+1],cb=FIXED_LUT[gv*3+2];
   if(hideRight){
    g(r,'glg-info').textContent=`自测进行中：当前 ${N}×${N} 共 ${M} 个方格中混合了相同与细微不同的灰度值——试着凭肉眼数一数共有多少种灰，再点击“揭晓右图与答案”核对！`;
   }else{
    g(r,'glg-info').textContent=`本组 ${N}×${N}（${M} 格）中实际包含 ${distinctCount} 种不同的灰度值！当前选中格（第 ${Math.floor(pickedIdx/N)+1} 行第 ${(pickedIdx%N)+1} 列）：灰度 = ${gv} → 固定 LUT[${gv}] = RGB(${cr}, ${cg}, ${cb})，全图共有 ${sameCnt} 个格子同为此灰度（已用双层框同步标出）。左图肉眼极难分辨的细微灰阶差，在右图彩色 LUT 下立刻泾渭分明。`;
   }
   finish(r,[N,patternSeed,distinctCount,pickedIdx,hideRight?1:0]);
  }

  function pickCell(e){
   const N=num(r,'glg-n'),S=384,PAD=10,GAP=N>=8?3:4,cellW=(S-PAD*2-GAP*(N-1))/N;
   const b=e.currentTarget.getBoundingClientRect();
   const mx=(e.clientX-b.left)*(S/b.width)-PAD,my=(e.clientY-b.top)*(S/b.height)-PAD;
   const col=Math.max(0,Math.min(N-1,Math.floor(mx/(cellW+GAP))));
   const row=Math.max(0,Math.min(N-1,Math.floor(my/(cellW+GAP))));
   pickedIdx=row*N+col;
   if(hideRight){hideRight=false;g(r,'glg-toggle-lut').textContent='先遮住右图自测';}
   render();
  }

  for(const cid of ['glg-gray','glg-color']){
   const cv=g(r,cid);
   cv.classList.add('clickable');
   cv.onclick=pickCell;
  }
  g(r,'glg-n').addEventListener('change',()=>{buildPattern();render();});
  g(r,'glg-reshuffle').onclick=()=>{patternSeed++;buildPattern();render();};
  g(r,'glg-toggle-lut').onclick=()=>{
   hideRight=!hideRight;
   g(r,'glg-toggle-lut').textContent=hideRight?'揭晓右图与答案':'先遮住右图自测';
   render();
  };
  buildPattern();
  render();
 };

 // 9. 6.5 暗通道先验单幅图像去雾与导向滤波去光晕对比（3×2 双路线同屏排布）
 initializers['dehaze-dcp-lab']=async host=>{
  const r=mount(host,
   `<div class="controls" style="flex-wrap:wrap;gap:10px;align-items:flex-end">${
    select('dcp-src','测试场景',[
     ['ch6-hazy-slopes','层叠山林景深浓雾影像（实拍）'],
     ['ch5-hazy-aerial','谢南多厄国家公园薄雾航拍影像（实拍）'],
     ['ch6-hazy-buildings-sky','晨雾中的城市建筑与明亮天空（实拍）']
    ],'ch6-hazy-slopes')
   }${
    range('dcp-win','暗通道窗口尺寸',3,31,2,15)
   }${
    range('dcp-omega','去雾强度 ω',0.50,1.00,0.05,0.95)
   }${
    range('dcp-t0','透射率下限 t₀',0.05,0.35,0.05,0.10)
   }</div>`+
   `<div class="image-pair">${
    figure('dcp-in','① 含雾输入图像 I(x)')
   }${
    figure('dcp-dark','② 含雾暗通道图 I_dark(x)')
   }${
    figure('dcp-trans-raw','③ 粗估透射率 t̃(x)（方形窗口块效应）')
   }${
    figure('dcp-trans-guided','④ 导向滤波细化透射率 t(x)（贴合景物边缘）')
   }${
    figure('dcp-out-raw','⑤ 粗透射率直接去雾（边缘出现白边光晕）')
   }${
    figure('dcp-out-guided','⑥ 导向滤波细化去雾（消除块状白边光晕）')
   }</div>`+
   `<div class="source-credit" id="dcp-credit"></div>`+
   `<div class="result-strip" id="dcp-info"></div>`
  );

  // Fast O(N) 1D Van Herk sliding minimum for exact 2D square erosion of radius rad
  function minLine1D(buf,len,stride,off0,rad){
   if(rad<=0||len<=1)return;
   const win=2*rad+1,f=new Float64Array(len),b=new Float64Array(len),out=new Float64Array(len);
   for(let i=0;i<len;i++){
    const v=buf[off0+i*stride];
    f[i]=(i%win===0)?v:Math.min(f[i-1],v);
   }
   for(let i=len-1;i>=0;i--){
    const v=buf[off0+i*stride];
    b[i]=(i===len-1||(i+1)%win===0)?v:Math.min(b[i+1],v);
   }
   for(let i=0;i<len;i++){
    const l=i-rad,rr=i+rad;
    if(l<0&&rr>=len)out[i]=b[0];
    else if(l<0)out[i]=f[rr];
    else if(rr>=len)out[i]=b[l];
    else out[i]=Math.min(b[l],f[rr]);
   }
   for(let i=0;i<len;i++)buf[off0+i*stride]=out[i];
  }
  function minFilter2D(src,w,h,win){
   const rad=Math.floor(win/2),out=Float64Array.from(src);
   if(rad<=0)return out;
   for(let y=0;y<h;y++)minLine1D(out,w,1,y*w,rad);
   for(let x=0;x<w;x++)minLine1D(out,h,w,x,rad);
   return out;
  }

  // Fast O(N) 2D box mean via integral image (with clamped border count) for real-time Guided Filter
  function boxMean2D(src,w,h,rad){
   const W1=w+1,sat=new Float64Array((w+1)*(h+1));
   for(let y=0;y<h;y++){
    let rowSum=0;
    for(let x=0;x<w;x++){
     rowSum+=src[y*w+x];
     sat[(y+1)*W1+(x+1)]=sat[y*W1+(x+1)]+rowSum;
    }
   }
   const out=new Float64Array(w*h);
   for(let y=0;y<h;y++){
    const y0=Math.max(0,y-rad),y1=Math.min(h-1,y+rad)+1;
    for(let x=0;x<w;x++){
     const x0=Math.max(0,x-rad),x1=Math.min(w-1,x+rad)+1;
     const sum=sat[y1*W1+x1]-sat[y0*W1+x1]-sat[y1*W1+x0]+sat[y0*W1+x0];
     out[y*w+x]=sum/((y1-y0)*(x1-x0));
    }
   }
   return out;
  }
  function guidedFilter2D(guide,p,w,h,rad,eps){
   const mI=boxMean2D(guide,w,h,rad),mp=boxMean2D(p,w,h,rad);
   const Ip=new Float64Array(w*h),II=new Float64Array(w*h);
   for(let i=0;i<w*h;i++){Ip[i]=guide[i]*p[i];II[i]=guide[i]*guide[i];}
   const covIp=boxMean2D(Ip,w,h,rad),mII=boxMean2D(II,w,h,rad);
   const a=new Float64Array(w*h),b=new Float64Array(w*h);
   for(let i=0;i<w*h;i++){
    const varI=Math.max(0,mII[i]-mI[i]*mI[i]);
    a[i]=(covIp[i]-mI[i]*mp[i])/(varI+eps);
    b[i]=mp[i]-a[i]*mI[i];
   }
   const ma=boxMean2D(a,w,h,rad),mb=boxMean2D(b,w,h,rad),q=new Float64Array(w*h);
   for(let i=0;i<w*h;i++)q[i]=Math.max(0,Math.min(1,ma[i]*guide[i]+mb[i]));
   return q;
  }

  let curKey='',hazyIm=null,serial=0;
  async function loadScene(){
   const run=++serial,key=value(r,'dcp-src');
   if(key==='ch6-hazy-slopes'){
    const loaded=await imageData('ch6-hazy-slopes',280);
    if(run!==serial)return false;
    curKey=key;hazyIm={w:loaded.w,h:loaded.h,rgb:Uint8ClampedArray.from(loaded.rgb)};
    g(r,'dcp-credit').innerHTML='图像来源：<a href="https://commons.wikimedia.org/wiki/File:Blue_haze_over_wooded_slopes_(Unsplash).jpg" target="_blank" rel="noopener">Wikimedia Commons / Unsplash CC0 公有领域层叠山林雾景实拍图</a>';
   }else if(key==='ch5-hazy-aerial'){
    const loaded=await imageData('ch5-hazy-aerial',280);
    if(run!==serial)return false;
    curKey=key;hazyIm={w:loaded.w,h:loaded.h,rgb:Uint8ClampedArray.from(loaded.rgb)};
    g(r,'dcp-credit').innerHTML='图像来源：<a href="https://commons.wikimedia.org/wiki/File:Shenandoah_National_Park_(3771).jpg" target="_blank" rel="noopener">Wikimedia Commons / NASA &amp; NPS 公有领域谢南多厄国家公园卫星影像</a>';
   }else{
    const loaded=await imageData('ch6-hazy-buildings-sky',280);
    if(run!==serial)return false;
    curKey=key;hazyIm={w:loaded.w,h:loaded.h,rgb:Uint8ClampedArray.from(loaded.rgb)};
    g(r,'dcp-credit').innerHTML='图像来源：<a href="https://commons.wikimedia.org/wiki/File:Foggy_morning,_Brisbane,_Treasury_Casino_100_0425.jpg" target="_blank" rel="noopener">Wikimedia Commons / Figaro (CC BY-SA 4.0) 布里斯班晨雾建筑与明亮天空实拍图</a>';
   }
   return true;
  }

  async function update(){
   if(value(r,'dcp-src')!==curKey||!hazyIm){
    const ok=await loadScene();
    if(!ok)return;
   }
   const w=hazyIm.w,h=hazyIm.h,N=w*h,src=hazyIm.rgb;
   const win=num(r,'dcp-win'),omega=num(r,'dcp-omega'),t0=num(r,'dcp-t0');

   // 1. Per-pixel min channel & luminance guide in [0, 1]
   const minCh=new Float64Array(N),guide=new Float64Array(N);
   for(let i=0;i<N;i++){
    const rr=src[i*4]/255,gg=src[i*4+1]/255,bb=src[i*4+2]/255;
    minCh[i]=Math.min(rr,gg,bb);
    guide[i]=0.299*rr+0.587*gg+0.114*bb;
   }
   const dark=minFilter2D(minCh,w,h,win);

   // 2. Top 0.1% brightest dark-channel pixels -> pick highest intensity in I as A = [Ar, Ag, Ab]
   const idxArr=Int32Array.from({length:N},(_,i)=>i);
   idxArr.sort((a,b)=>dark[b]-dark[a]);
   const topK=Math.max(1,Math.floor(N*0.001));
   let bestI=idxArr[0],bestSum=-1;
   for(let k=0;k<topK;k++){
    const id=idxArr[k],s=src[id*4]+src[id*4+1]+src[id*4+2];
    if(s>bestSum){bestSum=s;bestI=id;}
   }
   const Ar=Math.max(0.05,src[bestI*4]/255),Ag=Math.max(0.05,src[bestI*4+1]/255),Ab=Math.max(0.05,src[bestI*4+2]/255);

   // 3. Both coarse transmission t_raw and Guided Filter refined transmission t_guided
   const normMin=new Float64Array(N);
   for(let i=0;i<N;i++){
    normMin[i]=Math.min((src[i*4]/255)/Ar,(src[i*4+1]/255)/Ag,(src[i*4+2]/255)/Ab);
   }
   const erodedNorm=minFilter2D(normMin,w,h,win);
   const tRaw=new Float64Array(N);
   for(let i=0;i<N;i++)tRaw[i]=Math.max(0,Math.min(1,1-omega*erodedNorm[i]));
   const tGuided=guidedFilter2D(guide,tRaw,w,h,Math.max(win,18),1e-3);

   // 4. Recover scene radiance J(x) for both coarse and guided transmission maps
   const outRaw=new Uint8ClampedArray(N*4),outGuided=new Uint8ClampedArray(N*4);
   const darkVis=new Float64Array(N),tRawVis=new Float64Array(N),tGuidedVis=new Float64Array(N);
   let tSum=0;
   for(let i=0;i<N;i++){
    darkVis[i]=dark[i]*255;
    tRawVis[i]=tRaw[i]*255;
    tGuidedVis[i]=tGuided[i]*255;
    tSum+=tGuided[i];
    const r0=src[i*4]/255,g0=src[i*4+1]/255,b0=src[i*4+2]/255;

    const dRaw=Math.max(tRaw[i],t0);
    outRaw[i*4]=Math.max(0,Math.min(255,Math.round(((r0-Ar)/dRaw+Ar)*255)));
    outRaw[i*4+1]=Math.max(0,Math.min(255,Math.round(((g0-Ag)/dRaw+Ag)*255)));
    outRaw[i*4+2]=Math.max(0,Math.min(255,Math.round(((b0-Ab)/dRaw+Ab)*255)));
    outRaw[i*4+3]=255;

    const dGui=Math.max(tGuided[i],t0);
    outGuided[i*4]=Math.max(0,Math.min(255,Math.round(((r0-Ar)/dGui+Ar)*255)));
    outGuided[i*4+1]=Math.max(0,Math.min(255,Math.round(((g0-Ag)/dGui+Ag)*255)));
    outGuided[i*4+2]=Math.max(0,Math.min(255,Math.round(((b0-Ab)/dGui+Ab)*255)));
    outGuided[i*4+3]=255;
   }

   paint(g(r,'dcp-in'),src,w,h,null,true);
   paint(g(r,'dcp-dark'),darkVis,w,h);
   paint(g(r,'dcp-trans-raw'),tRawVis,w,h);
   paint(g(r,'dcp-trans-guided'),tGuidedVis,w,h);
   paint(g(r,'dcp-out-raw'),outRaw,w,h,null,true);
   paint(g(r,'dcp-out-guided'),outGuided,w,h,null,true);

   g(r,'dcp-info').textContent=
    `估计全局大气光 A = RGB(${Math.round(Ar*255)}, ${Math.round(Ag*255)}, ${Math.round(Ab*255)})｜细化后平均透射率 t̄ = ${(tSum/N).toFixed(2)}｜`+
    `当前窗口 ${win}×${win}，ω = ${omega.toFixed(2)}，t₀ = ${t0.toFixed(2)}：左列 ③⑤ 可见粗透射率的方形块效应与景深跳变边缘处的白边光晕，右列 ④⑥ 经导向滤波保边细化后透射率紧贴真实轮廓、光晕消失。`;
   finish(r,[curKey,win,Math.round(omega*100),Math.round(t0*100)]);
  }
  onControls(r,update);
  await update();
 };
};
})();