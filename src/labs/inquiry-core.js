/* Pure calculations for the eight guided investigations. Values remain floating point. */
(function(root){
'use strict';
const C=typeof BookCore!=='undefined'?BookCore:require('./core.js');
const X=typeof CourseCore!=='undefined'?CourseCore:require('./course-core.js');
const S=typeof SpectrumCore!=='undefined'?SpectrumCore:require('./spectrum-core.js');
const Q={};
Q.stats=a=>{const mean=a.reduce((s,v)=>s+v,0)/a.length;return {mean,variance:a.reduce((s,v)=>s+(v-mean)**2,0)/a.length,min:Math.min(...a),max:Math.max(...a)};};
Q.random=(seed=20261108)=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return ((seed>>>0)+.5)/4294967296;};
Q.noisy=(a,sigma,seed=37)=>{const next=Q.random(seed);return Float64Array.from(a,v=>v+sigma*Math.sqrt(-2*Math.log(next()))*Math.cos(2*Math.PI*next()));};
Q.iterateMean=(a,w,h,sum=1,iterations=1,pad='circular')=>{
 let values=Float64Array.from(a);const k=Array(9).fill(sum/9),means=[Q.stats(values).mean];
 for(let i=0;i<iterations;i++){values=C.correlate(values,w,h,k,3,pad);means.push(Q.stats(values).mean);}
 return {values,means,...Q.stats(values)};
};
Q.phasePerturb=(s,strength,seed=71)=>{
 const re=new Float64Array(s.re),im=new Float64Array(s.im),next=Q.random(seed);
 for(let i=0;i<re.length;i++){const j=S.partner(i,s.n);if(i>=j)continue;const t=(2*next()-1)*Math.PI*strength,c=Math.cos(t),d=Math.sin(t);re[i]=s.re[i]*c-s.im[i]*d;im[i]=s.re[i]*d+s.im[i]*c;re[j]=re[i];im[j]=-im[i];}
 const spectrum={re,im,n:s.n},inverse=S.inverse(spectrum);let magnitudeError=0;
 for(let i=0;i<re.length;i++)magnitudeError=Math.max(magnitudeError,Math.abs(Math.hypot(re[i],im[i])-Math.hypot(s.re[i],s.im[i])));
 return {...inverse,spectrum,magnitudeError};
};
Q.roiScene=()=>{const w=96,h=64,values=Float64Array.from({length:w*h},(_,i)=>{const x=i%w,y=Math.floor(i/w);return x<32?80:x<64?170:125+35*((Math.floor(x/3)+Math.floor(y/3))%2?1:-1);});return {w,h,values};};
Q.roi=(a,w,h,cx,cy,size)=>{const x=Math.max(0,Math.min(w-size,Math.round(cx-size/2))),y=Math.max(0,Math.min(h-size,Math.round(cy-size/2))),values=[];for(let j=y;j<y+size;j++)for(let i=x;i<x+size;i++)values.push(a[j*w+i]);return {x,y,size,values,...Q.stats(values)};};
Q.adaptiveAt=(a,w,h,x,y,maxSize=7)=>{
 const center=a[y*w+x],trace=[];let output=center;
 for(let size=3;size<=maxSize;size+=2){const r=(size-1)/2,sorted=[];for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)sorted.push(C.sample(a,w,h,x+dx,y+dy,'replicate'));sorted.sort((a,b)=>a-b);
  const min=sorted[0],max=sorted[sorted.length-1],median=sorted[(sorted.length-1)/2],aPass=min<median&&median<max,bPass=min<center&&center<max;
  trace.push({stage:'A',size,min,max,median,center,pass:aPass,sorted,output:null});
  if(aPass){output=bPass?center:median;trace.push({stage:'B',size,min,max,median,center,pass:bPass,sorted,output});break;}
  if(size===maxSize){output=median;trace[trace.length-1].output=output;}
 }
 return {output,trace};
};
Q.adaptiveMedian=(a,w,h,maxSize=7)=>Float64Array.from(a,(_,i)=>Q.adaptiveAt(a,w,h,i%w,Math.floor(i/w),maxSize).output);
Q.medianPreset=kind=>{const a=new Float64Array(81).fill(120);for(let y=0;y<9;y++)for(let x=0;x<9;x++)a[y*9+x]=[80,120,160][(x+y)%3];if(kind==='limit')a.fill(0);if(kind==='grow')for(let y=3;y<=5;y++)for(let x=3;x<=5;x++)a[y*9+x]=0;a[40]=kind==='keep'?120:kind==='limit'?0:255;return a;};
Q.hueDistance=(a,b)=>Math.min(Math.abs(a-b)%1,1-Math.abs(a-b)%1);
Q.smoothstep=(lo,hi,x)=>{const t=C.clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
Q.selectiveColor=(rgba,{target=.58,width=.12,minS=.1,hue=0,saturation=1.4,brightness=1}={})=>{
 const values=new Float64Array(rgba.length),global=new Float64Array(rgba.length),mask=new Float64Array(rgba.length/4);let limited=0;
 for(let i=0;i<mask.length;i++){const p=i*4,[h,s,v]=X.rgbToHsv(rgba[p],rgba[p+1],rgba[p+2]),d=Q.hueDistance(h,target),weight=(1-Q.smoothstep(width/2,width,d))*Q.smoothstep(minS,minS+.12,s)*Q.smoothstep(.02,.1,v);mask[i]=weight;
  const ns=s*saturation,nv=v*brightness;if(ns>1||nv>1)limited++;const adjusted=X.hsvToRgb(h+hue,C.clamp(ns,0,1),C.clamp(nv,0,1));
  for(let c=0;c<3;c++){global[p+c]=adjusted[c];values[p+c]=rgba[p+c]*(1-weight)+adjusted[c]*weight;}values[p+3]=global[p+3]=255;
 }
 return {values,global,mask,limited};
};
Q.kernel1d=sigma=>{const r=Math.ceil(4*sigma),g=Array.from({length:2*r+1},(_,i)=>Math.exp(-((i-r)**2)/(2*sigma*sigma))),sum=g.reduce((s,v)=>s+v,0);return g.map(v=>v/sum);};
Q.filter1d=(a,w,h,k,horizontal)=>{const r=(k.length-1)/2,out=new Float64Array(a.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let sum=0;for(let i=-r;i<=r;i++)sum+=k[i+r]*C.sample(a,w,h,x+(horizontal?i:0),y+(horizontal?0:i),'replicate');out[y*w+x]=sum;}return out;};
Q.separable=(a,w,h,kx,ky)=>Q.filter1d(Q.filter1d(a,w,h,kx,true),w,h,ky,false);
Q.logDog=(a,w,h,sigma=1.5,ratio=1.2)=>{
 const g=Q.kernel1d(sigma),r=(g.length-1)/2,d=g.map((v,i)=>v*(((i-r)**2)/sigma**4-1/sigma**2)),sum=d.reduce((s,v)=>s+v,0);for(let i=0;i<d.length;i++)d[i]-=sum*g[i];
 const blur=Q.separable(a,w,h,g,g),xx=Q.separable(a,w,h,d,g),yy=Q.separable(a,w,h,g,d),log=Float64Array.from(xx,(v,i)=>v+yy[i]),g2=Q.kernel1d(sigma*ratio),blur2=Q.separable(a,w,h,g2,g2),dog=Float64Array.from(a,(_,i)=>(blur2[i]-blur[i])/((ratio-1)*sigma*sigma));
 return {blur,log,dog,divisor:(ratio-1)*sigma*sigma};
};
Q.crossings=(a,w,h,threshold=0)=>{
 a=Float64Array.from(a,v=>Math.abs(v)<1e-10?0:v); // Ignore floating-point residue on constant regions.
 const all=new Uint8Array(a.length),strong=new Uint8Array(a.length);
 const mark=(i,j)=>{if(a[i]*a[j]>=0)return;const p=Math.abs(a[i])<=Math.abs(a[j])?i:j;all[p]=1;if(Math.abs(a[i]-a[j])>=threshold)strong[p]=1;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x+1<w)mark(i,i+1);if(y+1<h)mark(i,i+w);if(Math.abs(a[i])<1e-12){for(const [dx,dy] of [[1,0],[0,1]]){if(x-dx<0||x+dx>=w||y-dy<0||y+dy>=h)continue;const u=a[(y-dy)*w+x-dx],v=a[(y+dy)*w+x+dx];if(u*v<0){all[i]=1;if(Math.abs(u-v)>=threshold)strong[i]=1;}}}}
 return {all,strong};
};
// Clockwise Moore neighbourhood in screen coordinates; the output codes retain the book's Freeman convention.
Q.neighbours=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
Q.traceBoundary=(a,w,h)=>{
 const first=a.findIndex(Boolean);if(first<0)return {points:[],codes:[],events:[],status:'empty'};
 const firstPoint=[first%w,Math.floor(first/w)],points=[firstPoint],codes=[],events=[],states=new Set();let p=firstPoint,back=[p[0]-1,p[1]],firstNext=null,status='limit';
 for(let step=0;step<8*w*h;step++){
  const key=[...p,...back].join(',');if(states.has(key)){status='repeated-state';break;}states.add(key);
  const start=Q.neighbours.findIndex(([dx,dy])=>p[0]+dx===back[0]&&p[1]+dy===back[1]);if(start<0)throw Error('Invalid Moore backtrack state');
  let found=false;
  for(let k=1;k<=8;k++){const dir=(start+k)%8,[dx,dy]=Q.neighbours[dir],q=[p[0]+dx,p[1]+dy],inside=q[0]>=0&&q[0]<w&&q[1]>=0&&q[1]<h,hit=inside&&!!a[q[1]*w+q[0]],closing=hit&&firstNext&&p[0]===firstPoint[0]&&p[1]===firstPoint[1]&&q[0]===firstNext[0]&&q[1]===firstNext[1];
   events.push({point:[...p],back:[...back],candidate:q,inside,hit,closing:!!closing,codes:codes.slice(),points:points.map(v=>v.slice()),direction:(8-dir)%8});
   if(hit){if(closing)return {points,codes,events,status:'closed'};if(!firstNext)firstNext=q.slice();const prev=Q.neighbours[(dir+7)%8];back=[p[0]+prev[0],p[1]+prev[1]];p=q;points.push(q);codes.push((8-dir)%8);found=true;break;}
  }
  if(!found){status='isolated';break;}
  // Re-entering an identical state means the same next edge; closure still needs the first oriented edge.
  if(p[0]===firstPoint[0]&&p[1]===firstPoint[1])states.delete([...p,...back].join(','));
 }
 return {points,codes,events,status};
};
Q.boundaryPreset=kind=>{const n=12,a=new Uint8Array(n*n);if(kind==='single'){a[5*n+5]=1;return a;}for(let y=2;y<9;y++)for(let x=2;x<9;x++){if(kind==='concave'&&x>=5&&y<6)continue;if(kind==='diagonal'&&!((x<=4&&y<=4)||(x>=5&&y>=5&&x<=7&&y<=7)))continue;a[y*n+x]=1;}if(kind==='edge')for(let y=2;y<9;y++)for(let x=0;x<5;x++)a[y*n+x]=1;return a;};
Q.bilinear=(a,w,h,x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),tx=x-x0,ty=y-y0;return (1-tx)*(1-ty)*C.sample(a,w,h,x0,y0,'replicate')+tx*(1-ty)*C.sample(a,w,h,x0+1,y0,'replicate')+(1-tx)*ty*C.sample(a,w,h,x0,y0+1,'replicate')+tx*ty*C.sample(a,w,h,x0+1,y0+1,'replicate');};
Q.harrisPatch=(a,w,h,cx,cy,r,dx,dy)=>{
 let xx=0,xy=0,yy=0,error=0;const before=[],after=[],N=(2*r+1)**2;
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const x=cx+i,y=cy+j,v=Q.bilinear(a,w,h,x,y),v2=Q.bilinear(a,w,h,x+dx,y+dy),gx=(Q.bilinear(a,w,h,x+1,y)-Q.bilinear(a,w,h,x-1,y))/2,gy=(Q.bilinear(a,w,h,x,y+1)-Q.bilinear(a,w,h,x,y-1))/2;xx+=gx*gx/N;xy+=gx*gy/N;yy+=gy*gy/N;error+=(v2-v)**2/N;before.push(v);after.push(v2);}
 const disc=Math.hypot(xx-yy,2*xy);return {xx,xy,yy,error,approx:xx*dx*dx+2*xy*dx*dy+yy*dy*dy,lambda1:(xx+yy+disc)/2,lambda2:Math.max(0,(xx+yy-disc)/2),before,after};
};
root.InquiryCore=Q;if(typeof module!=='undefined')module.exports=Q;
})(typeof window!=='undefined'?window:globalThis);
