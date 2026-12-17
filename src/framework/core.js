(function(root){
'use strict';
const clamp=(v,lo=0,hi=255)=>Math.max(lo,Math.min(hi,v));
const byte=v=>Math.floor(clamp(v)+.5);
function histogram(a,L=256){const h=Array(L).fill(0);for(const v of a)h[clamp(Math.floor(v+.5),0,L-1)]++;return h;}
function equalizeCounts(counts){
 if(counts.length<2||counts.length>256||counts.some(x=>!Number.isSafeInteger(x)||x<0))throw Error('请输入 2–256 个非负整数频数。');
 const N=counts.reduce((a,b)=>a+b,0);if(!Number.isSafeInteger(N)||!N)throw Error('总频数应为大于 0 的安全整数。');
 let sum=0;const cdf=counts.map(x=>(sum+=x)/N),mapping=cdf.map(x=>Math.floor((counts.length-1)*x+.5)),output=counts.map(()=>0);
 counts.forEach((n,k)=>output[mapping[k]]+=n);return {counts:counts.slice(),N,cdf,mapping,output,prob:counts.map(x=>x/N)};
}
function equalize(a){const result=equalizeCounts(histogram(a));return {...result,values:Float64Array.from(a,v=>result.mapping[byte(v)])};}
function matching(a,reference){const A=equalizeCounts(histogram(a)),B=equalizeCounts(histogram(reference));const lut=A.cdf.map(p=>{let best=0;for(let j=1;j<256;j++)if(Math.abs(B.cdf[j]-p)<Math.abs(B.cdf[best]-p))best=j;return best;});return {values:Float64Array.from(a,v=>lut[byte(v)]),lut,source:A,target:B};}
function mapping(mode,p={}){return Array.from({length:256},(_,r)=>{switch(mode){case 'negative':return 255-r;case 'threshold':return r>=p.threshold?255:0;case 'gain':return p.gain*r;case 'gamma':return 255*Math.pow(r/255,p.gamma);case 'log':return 255*Math.log1p(p.log*r/255)/Math.log1p(p.log);case 'piecewise':return r<=p.low?20*r/p.low:r<=p.high?20+(r-p.low)*215/(p.high-p.low):235+(r-p.high)*20/(255-p.high);case 'slice':return r>=p.low&&r<=p.high?255:r;default:return r;}});}
function index(i,n,pad){if(i>=0&&i<n)return i;if(pad==='zero')return -1;if(pad==='replicate')return clamp(i,0,n-1);if(pad==='circular')return (i%n+n)%n;while(i<0||i>=n){if(i<0)i=-i-1;if(i>=n)i=2*n-i-1;}return i;}
function sample(a,w,h,x,y,pad='symmetric'){x=index(x,w,pad);y=index(y,h,pad);return x<0||y<0?0:a[y*w+x];}
function correlate(a,w,h,k,n,pad='symmetric',conv=false){const out=new Float64Array(a.length),r=(n-1)/2;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let sum=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++)sum+=k[conv?k.length-1-(j*n+i):j*n+i]*sample(a,w,h,x+i-r,y+j-r,pad);out[y*w+x]=sum;}return out;}
function gaussian(n,sigma){if(!(sigma>0))throw Error('σ 必须大于 0。');const r=(n-1)/2,k=[];let sum=0;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const v=Math.exp(-(i*i+j*j)/(2*sigma*sigma));k.push(v);sum+=v;}return k.map(v=>v/sum);}
function smooth(a,w,h,mode,n,sigma=1,range=30){if(mode==='mean'||mode==='gaussian')return correlate(a,w,h,mode==='mean'?Array(n*n).fill(1/(n*n)):gaussian(n,sigma),n);const out=new Float64Array(a.length),r=(n-1)/2,half=n<=3?1:n<=5?3:6;const spatial=gaussian(n,sigma);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const win=[];let s=0,sw=0,t=0;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const v=sample(a,w,h,x+i,y+j);if(mode==='bilateral'){const wt=spatial[t]*Math.exp(-((v-a[y*w+x])**2)/(2*range*range));s+=wt*v;sw+=wt;}else win.push(v);t++;}if(mode==='bilateral')out[y*w+x]=s/sw;else if(mode==='alphatrim'){win.sort((a,b)=>a-b);const mid=win.slice(half,win.length-half);out[y*w+x]=mid.reduce((p,q)=>p+q,0)/mid.length;}else{win.sort((a,b)=>a-b);out[y*w+x]=mode==='min'?win[0]:mode==='max'?win[win.length-1]:win[(win.length-1)/2];}}return out;}
const lap4=[0,1,0,1,-4,1,0,1,0],lap8=[1,1,1,1,-8,1,1,1,1];
function sharpen(a,w,h,eight=false,amount=1){const response=correlate(a,w,h,eight?lap8:lap4,3);return {response,values:Float64Array.from(a,(v,i)=>v-amount*response[i])};}
function derivatives(a){return {first:a.map((x,i)=>i<a.length-1?a[i+1]-x:0),second:a.map((x,i)=>a[Math.min(a.length-1,i+1)]+a[Math.max(0,i-1)]-2*x)};}
function shuffle(a,seed=23){const b=Float64Array.from(a);let s=seed>>>0;for(let i=b.length-1;i>0;i--){s=(1664525*s+1013904223)>>>0;const j=Math.floor(s/4294967296*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
const api={clamp,byte,histogram,equalizeCounts,equalize,matching,mapping,index,sample,correlate,gaussian,smooth,lap4,lap8,sharpen,derivatives,shuffle};root.BookCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
