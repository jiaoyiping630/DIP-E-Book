/* Frequency experiments use the unnormalised forward DFT. */
(function(root){
'use strict';
const X=typeof CourseCore!=='undefined'?CourseCore:require('./course-core.js'),S={};
S.transform=(values,n)=>{const re=new Float64Array(values),im=new Float64Array(n*n);X.fft2(re,im,n);return {re,im,n};};
S.inverse=s=>{const re=new Float64Array(s.re),im=new Float64Array(s.im);X.fft2(re,im,s.n,true);let residue=0;for(const v of im)residue=Math.max(residue,Math.abs(v));return {values:re,residue};};
S.partner=(i,n)=>((n-Math.floor(i/n))%n)*n+(n-i%n)%n;
S.shiftIndex=(i,n)=>((Math.floor(i/n)+n/2)%n)*n+(i%n+n/2)%n;
S.logView=(s,maximum=null)=>{const values=new Float64Array(s.re.length);let peak=0;for(let i=0;i<values.length;i++){const v=Math.log1p(Math.hypot(s.re[i],s.im[i]));values[S.shiftIndex(i,s.n)]=v;peak=Math.max(peak,v);}const scale=maximum===null?peak:maximum;return {values:Float64Array.from(values,v=>255*v/(scale||1)),maximum:scale};};
S.basis=(u,v,w=80,h=60)=>Float64Array.from({length:w*h},(_,i)=>Math.cos(2*Math.PI*(u*(i%w)/w+v*Math.floor(i/w)/h)));
S.translate=(a,n,dx,dy)=>{const out=new Float64Array(a.length);for(let y=0;y<n;y++)for(let x=0;x<n;x++)out[((y+dy)%n+n)%n*n+((x+dx)%n+n)%n]=a[y*n+x];return out;};
S.rotate=(a,n,degrees)=>{const out=new Float64Array(a.length),theta=degrees*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),mid=(n-1)/2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const xx=c*(x-mid)+s*(y-mid)+mid,yy=-s*(x-mid)+c*(y-mid)+mid,x0=Math.floor(xx),y0=Math.floor(yy),tx=xx-x0,ty=yy-y0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const px=x0+i,py=y0+j;if(px>=0&&px<n&&py>=0&&py<n)out[y*n+x]+=a[py*n+px]*(i?tx:1-tx)*(j?ty:1-ty);}}return out;};
S.rankedPairs=s=>{const groups=[];for(let i=0;i<s.re.length;i++){const j=S.partner(i,s.n);if(i>j)continue;groups.push({i,j,magnitude:Math.hypot(s.re[i],s.im[i])});}groups.sort((a,b)=>b.magnitude-a.magnitude||a.i-b.i);return groups;};
S.reconstruct=(s,groups,count)=>{count=Math.max(0,Math.min(groups.length,Math.round(count)));const re=new Float64Array(s.re.length),im=new Float64Array(s.re.length);let selected=0;for(let k=0;k<count;k++){const {i,j}=groups[k];re[i]=s.re[i];im[i]=s.im[i];selected++;if(j!==i){re[j]=s.re[j];im[j]=s.im[j];selected++;}}const spectrum={re,im,n:s.n},inv=S.inverse(spectrum);return {...inv,spectrum,count,selected};};
S.contribution=(s,group)=>{const out=new Float64Array(s.re.length);if(!group)return out;const {i,j}=group,u=i%s.n,v=Math.floor(i/s.n),factor=(i===j?1:2)/(s.n*s.n);for(let y=0;y<s.n;y++)for(let x=0;x<s.n;x++){const t=2*Math.PI*(u*x+v*y)/s.n;out[y*s.n+x]=factor*(s.re[i]*Math.cos(t)-s.im[i]*Math.sin(t));}return out;};
S.brush=(mask,n,x,y,radius,erase=false)=>{for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){if(dx*dx+dy*dy>radius*radius)continue;const xx=Math.round(x)+dx,yy=Math.round(y)+dy;if(xx<0||yy<0||xx>=n||yy>=n)continue;const raw=S.shiftIndex(yy*n+xx,n),opposite=S.partner(raw,n);if(raw===0||opposite===0)continue;mask[raw]=mask[opposite]=erase?0:1;}};
S.editMagnitude=(s,mask,strength)=>{const re=new Float64Array(s.re),im=new Float64Array(s.im);for(let i=0;i<re.length;i++){if(!mask[i]||i===0||strength===0)continue;const amplitude=Math.hypot(re[i],im[i]),next=Math.expm1(Math.log1p(amplitude)+strength*mask[i]);if(amplitude>1e-12){const k=next/amplitude;re[i]*=k;im[i]*=k;}else{re[i]=next;im[i]=0;}}return {re,im,n:s.n};};
S.errors=(a,b)=>{let mae=0,max=0,rmse=0,clipped=0;for(let i=0;i<a.length;i++){const d=a[i]-b[i];mae+=Math.abs(d);rmse+=d*d;max=Math.max(max,Math.abs(d));if(b[i]<-1e-8||b[i]>255+1e-8)clipped++;}return {mae:mae/a.length,rmse:Math.sqrt(rmse/a.length),max,clipped};};
root.SpectrumCore=S;if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);
