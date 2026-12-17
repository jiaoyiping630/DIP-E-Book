(function(root){
'use strict';
const N=100;
const components=Array.from({length:3},()=>new Float64Array(N));
for(let n=0;n<N;n++){
 components[0][n]=Math.cos(2*Math.PI*2*n/N+Math.PI/3);
 components[1][n]=2*Math.sin(2*Math.PI*4*n/N);
 components[2][n]=.5*Math.cos(2*Math.PI*5*n/N);
}
const signal=Float64Array.from({length:N},(_,n)=>components.reduce((s,c)=>s+c[n],0));
function projection(k,branch='cos'){
 if(!Number.isInteger(k)||k<0||k>=N||!['cos','sin'].includes(branch))throw Error('Invalid projection');
 const basis=Float64Array.from({length:N},(_,n)=>branch==='cos'?Math.cos(2*Math.PI*k*n/N):-Math.sin(2*Math.PI*k*n/N));
 const products=Float64Array.from(signal,(x,n)=>x*basis[n]),prefix=new Float64Array(N+1);
 const componentPrefix=components.map(c=>{const p=new Float64Array(N+1);for(let n=0;n<N;n++)p[n+1]=p[n]+c[n]*basis[n];return p;});
 for(let n=0;n<N;n++)prefix[n+1]=prefix[n]+products[n];
 return {k,branch,basis,products,prefix,componentPrefix,total:prefix[N]};
}
const spectrum=Array.from({length:N},(_,k)=>{
 const re=projection(k,'cos').total,im=projection(k,'sin').total,mag=Math.hypot(re,im);
 return {k,re,im,mag,phase:mag<1e-10?null:Math.atan2(im,re)};
});
function step(q){if(!Number.isInteger(q)||q<0||q>=4*N)throw Error('Invalid step');const n=Math.floor(q/4),stage=q%4;return {n,stage,count:n+(stage===3?1:0)};}
const api={N,components,signal,projection,spectrum,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DFTProjection=api;
})(typeof window!=='undefined'?window:globalThis);
