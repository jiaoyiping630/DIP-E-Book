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

 // 3. Demo 1 (Section 6.2): Morphing RGB Cube -> Double Hex-Cone (with surface transparency slider)
 initializers['rgb-section-lab']=host=>{
  const r=mount(host,`<div class="controls">${range('morph-t','形变进度 t（0 立方体 → 1 双六棱锥）',0,1,.01,0)}${range('morph-trans','表面透明度（0 不透明 → 0.75 半透明）',0,.75,.05,0)}<button id="morph-play" type="button" class="primary">播放形变动画</button></div><div style="max-width:460px;margin:0 auto">${figure('morph-3d','三维形变视图（按住鼠标拖动可自由旋转视角）')}</div><p class="result-strip" id="morph-info"></p>`);
  const W=440,H=420,cam={az:-64,el:18},grayUp=true;
  let animId=0;
  function stopAnim(){if(animId){cancelAnimationFrame(animId);animId=0;g(r,'morph-play').textContent='播放形变动画';}}

  function renderOne(canvas,proj,t,trans){
   canvas.width=W;canvas.height=H;
   const Vt=V0.map((p,i)=>lerpVec(p,V1[i],t));
   const pts=Vt.map(proj);
   const opacity=Math.max(0.15,Math.min(1,1-trans));
   const bg=[247,249,247];

   // Two-layer per-pixel depth buffer (nearest front shell & farthest back shell) so opaque mode has zero back-face bleed and translucent mode composites front over back cleanly
   const zNear=new Float32Array(W*H).fill(-1e9),zFar=new Float32Array(W*H).fill(1e9);
   const cNear=new Uint8ClampedArray(W*H*3),cFar=new Uint8ClampedArray(W*H*3);
   for(const [i0,i1,i2] of FACES12){
    const p0=pts[i0],p1=pts[i1],p2=pts[i2],c0=COL8[i0],c1=COL8[i1],c2=COL8[i2];
    const minX=Math.max(0,Math.floor(Math.min(p0[0],p1[0],p2[0]))),maxX=Math.min(W-1,Math.ceil(Math.max(p0[0],p1[0],p2[0])));
    const minY=Math.max(0,Math.floor(Math.min(p0[1],p1[1],p2[1]))),maxY=Math.min(H-1,Math.ceil(Math.max(p0[1],p1[1],p2[1])));
    const area=(p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0]);
    if(Math.abs(area)<1e-5)continue;
    const inv=1/area;
    for(let y=minY;y<=maxY;y++){
     const py=y+0.5;
     for(let x=minX;x<=maxX;x++){
      const px=x+0.5;
      const w0=((p1[0]-px)*(p2[1]-py)-(p1[1]-py)*(p2[0]-px))*inv;
      const w1=((p2[0]-px)*(p0[1]-py)-(p2[1]-py)*(p0[0]-px))*inv;
      const w2=1-w0-w1;
      if(w0>=-1e-4&&w1>=-1e-4&&w2>=-1e-4){
       const z=w0*p0[2]+w1*p1[2]+w2*p2[2],idx=y*W+x;
       const cr=Math.round((w0*c0[0]+w1*c1[0]+w2*c2[0])*255);
       const cg=Math.round((w0*c0[1]+w1*c1[1]+w2*c2[1])*255);
       const cb=Math.round((w0*c0[2]+w1*c1[2]+w2*c2[2])*255);
       if(z>=zNear[idx]){zNear[idx]=z;cNear[idx*3]=cr;cNear[idx*3+1]=cg;cNear[idx*3+2]=cb;}
       if(z<=zFar[idx]){zFar[idx]=z;cFar[idx*3]=cr;cFar[idx*3+1]=cg;cFar[idx*3+2]=cb;}
      }
     }
    }
   }

   const buf=new Uint8ClampedArray(W*H*4);
   for(let i=0;i<W*H;i++){
    buf[i*4+3]=255;
    if(zNear[i]<-1e8){
     buf[i*4]=bg[0];buf[i*4+1]=bg[1];buf[i*4+2]=bg[2];
    }else if(opacity>=0.999){
     buf[i*4]=cNear[i*3];buf[i*4+1]=cNear[i*3+1];buf[i*4+2]=cNear[i*3+2];
    }else{
     const backA=opacity*0.72;
     for(let c=0;c<3;c++){
      const afterBack=bg[c]*(1-backA)+cFar[i*3+c]*backA;
      buf[i*4+c]=Math.round(afterBack*(1-opacity)+cNear[i*3+c]*opacity);
     }
    }
   }
   const ctx=canvas.getContext('2d');
   ctx.putImageData(new ImageData(buf,W,H),0,0);

   // Internal Black-White gray axis (only visible through surface when trans > 0)
   const gBot=proj(CENTER.map((c,i)=>c-0.96*U_AXIS[i])),gTop=proj(CENTER.map((c,i)=>c+0.96*U_AXIS[i]));
   if(trans>0.01){
    ctx.strokeStyle=`rgba(42,58,64,${Math.min(0.9,0.25+trans*0.95).toFixed(3)})`;
    ctx.lineWidth=1.9;ctx.setLineDash([5,4]);
    ctx.beginPath();ctx.moveTo(gBot[0],gBot[1]);ctx.lineTo(gTop[0],gTop[1]);ctx.stroke();ctx.setLineDash([]);
   }else{
    // In fully opaque mode, draw only the short protruding axis tips past Black and White so surface colors remain completely unobstructed
    ctx.strokeStyle='#37474f';ctx.lineWidth=1.8;ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.moveTo(gBot[0],gBot[1]);ctx.lineTo(pts[0][0],pts[0][1]);
    ctx.moveTo(pts[7][0],pts[7][1]);ctx.lineTo(gTop[0],gTop[1]);ctx.stroke();ctx.setLineDash([]);
   }

   // Draw wireframe edges (front-facing edges crisp, back-facing edges hidden when opaque or faint when translucent)
   ctx.lineCap='round';
   const drawEdge=(a,b,w,baseA)=>{
    const mx=(pts[a][0]+pts[b][0])*0.5,my=(pts[a][1]+pts[b][1])*0.5,mz=(pts[a][2]+pts[b][2])*0.5;
    const xi=Math.max(0,Math.min(W-1,Math.floor(mx))),yi=Math.max(0,Math.min(H-1,Math.floor(my)));
    const occluded=mz<zNear[yi*W+xi]-0.015;
    if(occluded&&trans<=0.01)return;
    const alpha=occluded?baseA*trans*0.65:baseA;
    ctx.strokeStyle=`rgba(28,42,38,${alpha.toFixed(3)})`;ctx.lineWidth=w;
    ctx.beginPath();ctx.moveTo(pts[a][0],pts[a][1]);ctx.lineTo(pts[b][0],pts[b][1]);ctx.stroke();
   };
   for(const [a,b] of CUBE_EDGES)drawEdge(a,b,1.5,0.68);
   if(t>0.02){
    for(const [a,b] of CONE_EXTRA_EDGES)drawEdge(a,b,1.1,0.52*t);
   }

   // Vertex dots & labels (skip occluded back vertex dot in opaque mode unless near silhouette)
   for(let i=0;i<8;i++){
    const [x,y,z]=pts[i],c=COL8[i];
    const xi=Math.max(0,Math.min(W-1,Math.floor(x))),yi=Math.max(0,Math.min(H-1,Math.floor(y)));
    const occ=z<zNear[yi*W+xi]-0.025;
    if(occ&&trans<=0.01)continue;
    ctx.save();if(occ)ctx.globalAlpha=0.35+0.5*trans;
    ctx.beginPath();ctx.arc(x,y,5.2,0,Math.PI*2);
    ctx.fillStyle=`rgb(${c.map(v=>Math.round(v*255)).join(',')})`;ctx.fill();
    ctx.strokeStyle=i===7?'#2c3a35':'#ffffff';ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle='#1d2e28';ctx.font='bold 12px Segoe UI, sans-serif';
    const dx=x>=W/2?8:-8*(NAMES8[i].length*0.65+1),dy=y<H/2?-7:14;
    ctx.fillText(NAMES8[i],Math.max(6,Math.min(W-44,x+dx)),Math.max(15,Math.min(H-8,y+dy)));
    ctx.restore();
   }
  }

  function update(){
   const t=num(r,'morph-t'),trans=num(r,'morph-trans');
   const proj3d=makeCamera(cam.az,cam.el,W,H,242,grayUp);
   renderOne(g(r,'morph-3d'),proj3d,t,trans);
   g(r,'morph-info').textContent=`形变进度 t = ${t.toFixed(2)}｜表面透明度 = ${(trans*100).toFixed(0)}%。${t<0.02?'当前为原始 RGB 立方体：6 个纯色顶点高低交错排列。':t>0.98?'已形变为双六棱锥：6 个纯色顶点共面围成正六边形色环，上下对称汇聚于纯白与纯黑顶点。':'正在将高低交错的 6 个纯色顶点沿平行于灰度轴方向拉平至同一赤道平面。'}`;
   finish(r,[t,trans,Math.round(cam.az),Math.round(cam.el)]);
  }

  bindOrbitDrag(g(r,'morph-3d'),cam,()=>{stopAnim();update();});
  g(r,'morph-play').onclick=()=>{
   if(animId){stopAnim();return;}
   let t0=num(r,'morph-t');if(t0>=0.99)t0=0;
   const start=performance.now()-t0*2200;
   g(r,'morph-play').textContent='暂停动画';
   function tick(now){
    if(!r.isConnected){stopAnim();return;}
    const next=Math.min(1,(now-start)/2200);
    const eased=next<0.5?4*next*next*next:1-Math.pow(-2*next+2,3)/2;
    g(r,'morph-t').value=eased.toFixed(2);A.ranges(r);update();
    if(next<1)animId=requestAnimationFrame(tick);
    else{animId=0;g(r,'morph-play').textContent='重新播放形变';}
   }
   animId=requestAnimationFrame(tick);
  };
  g(r,'morph-t').addEventListener('input',()=>stopAnim());
  onControls(r,update);
  update();
 };

 // 4. Demo 2 (Section 6.2): Double Hex-Cone Axial Slice & 3-Point Barycentric Interpolation (fixed upper-cone clipping)
 initializers['hexcone-slice-lab']=host=>{
  const r=mount(host,`<div class="controls">${range('hc-s','轴向截面位置 s / h（−1 黑 → 0 中截面 → +1 白）',-.95,.95,.01,0)}</div><div class="image-pair">${figure('hc-3d','双六棱锥轴向切面（按住拖动可旋转三维视角）')}${figure('hc-2d','当前截面正视图：点击或拖动探针查看三点颜色插值')}</div><p class="result-strip" id="hc-info"></p>`);
  const W=400,H=400,cam={az:-64,el:22};
  let probe={sector:0,beta:0.45,gamma:0.30};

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

   // 1) Render opaque 6-triangle hexagonal slice first with slight positive depth bias
   const pCtr=proj(sl.ctr),pHex=sl.hex.map(proj);
   for(let k=0;k<6;k++){
    const kn=(k+1)%6;
    zc.tri(pCtr,pHex[k],pHex[kn],sl.ctrCol,sl.edgeCol[k],sl.edgeCol[kn],1.0,0.002);
   }

   // 2) Render lower cone body clipped below cutting plane (opaque Z-buffered)
   const tris=clipMeshByPlane(V1,FACES12,COL8,sl.ctr,U_AXIS);
   for(const item of tris){
    const pv=item.v.map(proj);
    zc.tri(pv[0],pv[1],pv[2],item.c[0],item.c[1],item.c[2],1.0);
   }

   const ctx=cv.getContext('2d');
   ctx.putImageData(new ImageData(zc.buf,W,H),0,0);

   // Translucent cutting plane frame
   const L=R_CONE*1.28;
   const rect3=[
    sl.ctr.map((c,i)=>c+L*(E1_AXIS[i]+E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(-E1_AXIS[i]+E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(-E1_AXIS[i]-E2_AXIS[i])),
    sl.ctr.map((c,i)=>c+L*(E1_AXIS[i]-E2_AXIS[i]))
   ].map(proj);
   ctx.strokeStyle='rgba(38,123,112,0.55)';ctx.lineWidth=1.2;ctx.setLineDash([4,3]);
   ctx.beginPath();rect3.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();ctx.setLineDash([]);

   // Ghost wireframe of clipped upper cone so student still perceives full double-cone envelope
   const ptsAll=V1.map(proj);
   ctx.strokeStyle='rgba(90,108,100,0.26)';ctx.lineWidth=1;
   for(const [i0,i1,i2] of FACES12){
    for(const [a,b] of [[i0,i1],[i1,i2],[i2,i0]]){
     ctx.beginPath();ctx.moveTo(ptsAll[a][0],ptsAll[a][1]);ctx.lineTo(ptsAll[b][0],ptsAll[b][1]);ctx.stroke();
    }
   }

   // Highlight slice hexagon rim & 6 sector spokes
   ctx.strokeStyle='#1d2e28';ctx.lineWidth=1.8;
   ctx.beginPath();pHex.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();
   ctx.strokeStyle='rgba(29,46,40,0.35)';ctx.lineWidth=1;
   for(let k=0;k<6;k++){ctx.beginPath();ctx.moveTo(pCtr[0],pCtr[1]);ctx.lineTo(pHex[k][0],pHex[k][1]);ctx.stroke();}

   // Gray axis dashed line + Black / White labels
   ctx.strokeStyle='#37474f';ctx.lineWidth=1.6;ctx.setLineDash([5,4]);
   ctx.beginPath();ctx.moveTo(ptsAll[0][0],ptsAll[0][1]);ctx.lineTo(ptsAll[7][0],ptsAll[7][1]);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='#1d2e28';ctx.font='bold 12px Segoe UI, sans-serif';
   ctx.fillText('White (+h)',ptsAll[7][0]+8,ptsAll[7][1]+4);
   ctx.fillText('Black (−h)',ptsAll[0][0]+8,ptsAll[0][1]+4);

   // Mark probe point in 3D on the slice
   const k0=probe.sector,k1=(k0+1)%6,alpha=1-probe.beta-probe.gamma;
   const p3=sl.ctr.map((c,i)=>alpha*c+probe.beta*sl.hex[k0][i]+probe.gamma*sl.hex[k1][i]);
   const [px,py]=proj(p3);
   ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();
   ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.stroke();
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

   // Draw outer max-equator dashed reference hexagon
   ctx.strokeStyle='#b8c4bc';ctx.lineWidth=1.2;ctx.setLineDash([4,4]);
   ctx.beginPath();
   for(let k=0;k<6;k++){const a=k*Math.PI/3,x=W/2+maxR*Math.cos(a),y=H/2-maxR*Math.sin(a);k?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.closePath();ctx.stroke();ctx.setLineDash([]);

   // Draw current slice hexagon & 6 triangles
   if(curR>2){
    ctx.strokeStyle='rgba(30,45,40,0.32)';ctx.lineWidth=1;
    for(let k=0;k<6;k++){ctx.beginPath();ctx.moveTo(c2[0],c2[1]);ctx.lineTo(h2[k][0],h2[k][1]);ctx.stroke();}
    ctx.strokeStyle='#243831';ctx.lineWidth=1.8;
    ctx.beginPath();h2.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();

    // Highlight active sector triangle (C, V_k0, V_k1)
    const k0=probe.sector,k1=(k0+1)%6,alpha=1-probe.beta-probe.gamma;
    ctx.strokeStyle='#ffffff';ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(c2[0],c2[1]);ctx.lineTo(h2[k0][0],h2[k0][1]);ctx.lineTo(h2[k1][0],h2[k1][1]);ctx.closePath();ctx.stroke();

    const px=alpha*c2[0]+probe.beta*h2[k0][0]+probe.gamma*h2[k1][0];
    const py=alpha*c2[1]+probe.beta*h2[k0][1]+probe.gamma*h2[k1][1];
    ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=1.2;ctx.setLineDash([3,3]);
    for(const [vx,vy] of [c2,h2[k0],h2[k1]]){ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(vx,vy);ctx.stroke();}
    ctx.setLineDash([]);

    ctx.beginPath();ctx.arc(px,py,6,0,Math.PI*2);
    const colP=sl.ctrCol.map((c,i)=>Math.round((alpha*c+probe.beta*sl.edgeCol[k0][i]+probe.gamma*sl.edgeCol[k1][i])*255));
    ctx.fillStyle=`rgb(${colP.join(',')})`;ctx.fill();
    ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.stroke();
   }

   // Outer vertex angle labels
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3,lx=W/2+(maxR+24)*Math.cos(a),ly=H/2-(maxR+20)*Math.sin(a);
    ctx.fillStyle='#2a3f37';ctx.font='12px Segoe UI, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(NAMES6[k],lx,ly);
   }
   ctx.textAlign='start';ctx.textBaseline='alphabetic';
  }

  function pick2D(e){
   const sl=sliceGeometry(num(r,'hc-s')),maxR=148,curR=Math.max(4,sl.rad*(maxR/R_CONE));
   const b=e.currentTarget.getBoundingClientRect();
   const dx=(e.clientX-b.left)*W/b.width-W/2,dy=H/2-(e.clientY-b.top)*H/b.height;
   let ang=Math.atan2(dy,dx);if(ang<0)ang+=Math.PI*2;
   const sector=Math.min(5,Math.floor(ang/(Math.PI/3)));
   const a0=sector*Math.PI/3,a1=(sector+1)*Math.PI/3;
   const v0=[curR*Math.cos(a0),curR*Math.sin(a0)],v1=[curR*Math.cos(a1),curR*Math.sin(a1)];
   const det=v0[0]*v1[1]-v0[1]*v1[0]||1;
   let beta=(dx*v1[1]-dy*v1[0])/det,gamma=(v0[0]*dy-v0[1]*dx)/det;
   beta=Math.max(0,beta);gamma=Math.max(0,gamma);
   if(beta+gamma>1){const sum=beta+gamma;beta/=sum;gamma/=sum;}
   probe={sector,beta,gamma};
   update();
  }

  function update(){
   const sNorm=num(r,'hc-s'),sl=sliceGeometry(sNorm);
   render3D(sl);
   render2D(sl);
   const k0=probe.sector,k1=(k0+1)%6,alpha=Math.max(0,1-probe.beta-probe.gamma);
   const rgb=sl.ctrCol.map((c,i)=>alpha*c+probe.beta*sl.edgeCol[k0][i]+probe.gamma*sl.edgeCol[k1][i]);
   const rgb255=rgb.map(v=>Math.round(v*255));
   const [hue,sat]=X.rgbToHsv(...rgb255);
   const level=((sNorm+1)/2);
   g(r,'hc-info').textContent=`截面位置 s/h = ${sNorm>=0?'+':''}${sNorm.toFixed(2)}（轴向高度 ${(level*100).toFixed(0)}%，截面半径比 ${(1-Math.abs(sNorm)).toFixed(2)}）｜扇区三顶点线性插值：P = ${alpha.toFixed(2)}·中心灰 + ${probe.beta.toFixed(2)}·(${NAMES6[k0]}边点) + ${probe.gamma.toFixed(2)}·(${NAMES6[k1]}边点) → RGB=(${rgb255.join(', ')})，色相 H=${sat<1e-4?'无定义（灰轴）':(hue*360).toFixed(1)+'°'}，局部饱和比例 ${(1-alpha).toFixed(2)}。`;
   finish(r,[sNorm,probe.sector,probe.beta.toFixed(2),probe.gamma.toFixed(2)]);
  }

  bindOrbitDrag(g(r,'hc-3d'),cam,update);
  let dragging2d=false;
  const cv2=g(r,'hc-2d');cv2.style.touchAction='none';cv2.style.cursor='crosshair';
  cv2.onpointerdown=e=>{dragging2d=true;cv2.setPointerCapture(e.pointerId);pick2D(e);};
  cv2.onpointermove=e=>{if(dragging2d)pick2D(e);};
  cv2.onpointerup=cv2.onpointercancel=()=>{dragging2d=false;};
  onControls(r,update);
  update();
 };

 // 5. Section 6.1: Cone Spectral Response Curves & Metamerism (580 nm Yellow vs. R + G Yellow)
 initializers['cone-response-lab']=host=>{
  const r=mount(host,`<div class="controls">${select('cone-mode','观察模式',[['metamer','同色异谱对比：580 nm 物理黄光 vs. 红+绿合成黄光'],['mono','单色光波长连续扫描（400–700 nm）'],['rgmix','手动调节红光（630 nm）+ 绿光（530 nm）配比']],'metamer')}${range('cone-wl','单色光波长 λ (nm)',400,700,2,580)}${range('cone-r','630 nm 红光强度',0,1.2,.02,.98)}${range('cone-g','530 nm 绿光强度',0,1.2,.02,.37)}</div><div class="image-pair">${figure('cone-curves','三类视锥细胞归一化光谱响应曲线与入射光采样')}${figure('cone-bars','视锥细胞总激活量 [蓝 S, 绿 M, 红 L] 与色彩感知结果')}</div><p class="result-strip" id="cone-info"></p>`);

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
   r.querySelector('[data-control="cone-r"]').hidden=mode!=='rgmix';
   r.querySelector('[data-control="cone-g"]').hidden=mode!=='rgmix';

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
    const wR=mode==='metamer'?W_R_MATCH:num(r,'cone-r');
    const wG=mode==='metamer'?W_G_MATCH:num(r,'cone-g');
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
    const diff=Math.hypot(smlA[0]-smlB[0],smlA[1]-smlB[1],smlA[2]-smlB[2]);
    g(r,'cone-info').textContent=`580 nm 物理黄光激活量 [S, M, L] = [${smlA.map(v=>v.toFixed(2)).join(', ')}]；630 nm 红光 + 530 nm 绿光叠加激活量 = [${smlB.map(v=>v.toFixed(2)).join(', ')}]（响应差 ${diff.toFixed(3)}）。${diff<0.05?'两组完全不同的物理光谱在三种视锥细胞上产生了相同的总响应比例，人眼感知到同一种黄色！':'调整红、绿光强度，观察绿敏 M 与红敏 L 激活比例偏离时色调如何向纯红或纯绿移动。'}`;
    finish(r,[mode,...smlB.map(v=>v.toFixed(2))]);
   }
  }
  onControls(r,update);
  update();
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
  const r=mount(host,`<div class="controls">${select('lab-preset','测试案例',[['same-rgb','案例一：RGB 欧氏距离完全相等（ΔRGB = 50.0），但视觉色差悬殊'],['same-de','案例二：人眼感知色差相近（ΔE*ab ≈ 9），但 RGB 距离相差 5 倍'],['green-vs-gray','案例三：高饱和亮绿区 vs. 低饱和青灰/红灰（ΔRGB = 50.0）'],['custom','自由选色模式（点击下方任意色块取色）']],'same-rgb')}</div><div class="image-pair"><div class="figure-stage" style="padding:14px"><span class="figure-label" id="pair-a-title">颜色对 A</span><div style="display:flex;height:112px;border-radius:10px;overflow:hidden;border:1px solid #cfd8d2;margin:8px 0"><div id="sw-a1" style="flex:1"></div><div id="sw-a2" style="flex:1"></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;margin-bottom:6px"><label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="color" id="pk-a1" value="#4545d1" style="border:none;width:24px;height:24px;padding:0;background:none;cursor:pointer"><span id="txt-a1"></span></label><label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="color" id="pk-a2" value="#1345d1" style="border:none;width:24px;height:24px;padding:0;background:none;cursor:pointer"><span id="txt-a2"></span></label></div><div id="metrics-a" class="calc" style="margin:0;font-size:12.5px"></div></div><div class="figure-stage" style="padding:14px"><span class="figure-label" id="pair-b-title">颜色对 B</span><div style="display:flex;height:112px;border-radius:10px;overflow:hidden;border:1px solid #cfd8d2;margin:8px 0"><div id="sw-b1" style="flex:1"></div><div id="sw-b2" style="flex:1"></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;margin-bottom:6px"><label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="color" id="pk-b1" value="#1c42ae" style="border:none;width:24px;height:24px;padding:0;background:none;cursor:pointer"><span id="txt-b1"></span></label><label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="color" id="pk-b2" value="#1c6a90" style="border:none;width:24px;height:24px;padding:0;background:none;cursor:pointer"><span id="txt-b2"></span></label></div><div id="metrics-b" class="calc" style="margin:0;font-size:12.5px"></div></div></div><p class="result-strip" id="lab-unif-info"></p>`);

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

  function applyPreset(){
   const key=value(r,'lab-preset');
   if(PRESETS[key]){
    const p=PRESETS[key];
    g(r,'pk-a1').value=p.a1;g(r,'pk-a2').value=p.a2;
    g(r,'pk-b1').value=p.b1;g(r,'pk-b2').value=p.b2;
   }
   update();
  }

  function renderPair(tag,h1,h2,note){
   const c1=hexToRgb(h1),c2=hexToRgb(h2),l1=srgbToLab(c1),l2=srgbToLab(c2);
   const dRgb=dist3(c1,c2),dLab=dist3(l1,l2);
   g(r,'sw-'+tag+'1').style.background=h1;
   g(r,'sw-'+tag+'2').style.background=h2;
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
   const key=value(r,'lab-preset'),p=PRESETS[key]||{aNote:'自定义选色',bNote:'自定义选色'};
   const mA=renderPair('a',g(r,'pk-a1').value,g(r,'pk-a2').value,p.aNote);
   const mB=renderPair('b',g(r,'pk-b1').value,g(r,'pk-b2').value,p.bNote);
   g(r,'lab-unif-info').textContent=`对比结果：颜色对 A 的 ΔRGB = ${mA.dRgb.toFixed(2)}、ΔE*ab = ${mA.dLab.toFixed(2)}；颜色对 B 的 ΔRGB = ${mB.dRgb.toFixed(2)}、ΔE*ab = ${mB.dLab.toFixed(2)}。可以看到，RGB 欧氏距离并不能忠实反映人眼看到的颜色跨度，而经感知均匀化设计的 CIELAB 距离 ΔE*ab 与肉眼在两半色块交界处感受到的色差高度吻合（通常 ΔE*ab < 2 人眼极难察觉，ΔE*ab > 10 差异明显）。`;
   finish(r,[key,mA.dRgb.toFixed(1),mA.dLab.toFixed(1),mB.dRgb.toFixed(1),mB.dLab.toFixed(1)]);
  }

  g(r,'lab-preset').addEventListener('change',applyPreset);
  for(const id of ['pk-a1','pk-a2','pk-b1','pk-b2']){
   g(r,id).addEventListener('input',()=>{g(r,'lab-preset').value='custom';update();});
  }
  applyPreset();
 };

 // 7. Inline Auto-Playing Animation Figure (Section 6.2): Moving point along the 6 colored edges + dashed remaining cube edges + filled (White, Black, P) triangle
 const NAMES_FULL=['Black','Red','Yellow','Green','Cyan','Blue','Magenta','White'];
 const BW_DASHED_EDGES=[[0,1],[0,3],[0,5],[7,2],[7,4],[7,6]];
 let sweepRaf=0;
 function mountHueSweepFigure(){
  cancelAnimationFrame(sweepRaf);sweepRaf=0;
  const cv=document.getElementById('hue-sweep-canvas');
  if(!cv)return;
  const W=400,H=380,cam={az:-64,el:14};
  cv.width=W;cv.height=H;
  const startTs=performance.now();
  function drawFrame(now){
   if(!cv.isConnected){sweepRaf=0;return;}
   // Start at u = 3.0 (Cyan, matching the textbook slide diagram) and complete 6 edges every 9 seconds
   const u=(3+(now-startTs)/1500)%6;
   const k=Math.floor(u),f=u-k,iA=k+1,iB=((k+1)%6)+1;
   const P3=lerpVec(COL8[iA],COL8[iB],f),CP=lerpVec(COL8[iA],COL8[iB],f);
   const proj=makeCamera(cam.az,cam.el,W,H,168,true);
   const zc=createZCanvas(W,H,[251,252,250]);
   const pW=proj(COL8[7]),pK=proj(COL8[0]),pP=proj(P3);

   // Fill constant-hue triangle (White, Black, P) by 3-point barycentric color interpolation
   zc.tri(pW,pK,pP,[1,1,1],[0,0,0],CP,1.0);

   const pts8=COL8.map(proj);
   // Draw the remaining 6 Black/White edges of the RGB cube as dashed lines (with Z-buffer depth awareness)
   const dashCol=[0.34,0.42,0.40];
   for(const [a,b] of BW_DASHED_EDGES){
    zc.line(pts8[a],pts8[b],dashCol,dashCol,0.95,0.002,0.22,5.5);
   }
   // Draw the 6 colored edges of the RGB cube as solid gradient lines
   for(let e=0;e<6;e++){
    const a=e+1,b=((e+1)%6)+1;
    zc.line(pts8[a],pts8[b],COL8[a],COL8[b],2.1,0.004,0.18);
   }

   const ctx=cv.getContext('2d');
   ctx.putImageData(new ImageData(zc.buf,W,H),0,0);

   // Crisp border of the sweeping triangle & vertical Black-White gray axis
   ctx.strokeStyle='rgba(36,54,48,0.72)';ctx.lineWidth=1.15;
   ctx.beginPath();ctx.moveTo(pW[0],pW[1]);ctx.lineTo(pP[0],pP[1]);ctx.lineTo(pK[0],pK[1]);ctx.stroke();
   ctx.strokeStyle='#37474f';ctx.lineWidth=1.8;
   ctx.beginPath();ctx.moveTo(pK[0],pK[1]);ctx.lineTo(pW[0],pW[1]);ctx.stroke();

   // 8 vertex dots & labels
   ctx.font='600 12px Segoe UI, sans-serif';
   for(let i=0;i<8;i++){
    const [x,y]=pts8[i],c=COL8[i];
    ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);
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

   sweepRaf=requestAnimationFrame(drawFrame);
  }
  bindOrbitDrag(cv,cam,()=>{});
  sweepRaf=requestAnimationFrame(drawFrame);
 }
 window.addEventListener('book:rendered',mountHueSweepFigure);
 setTimeout(mountHueSweepFigure,0);
};
})();
