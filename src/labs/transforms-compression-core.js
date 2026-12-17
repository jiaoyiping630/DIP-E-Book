/* Pure numerical routines for Chapter 7 (Transforms & Wavelets) and Chapter 8 (Compression & Watermarking). */
(function(root){
'use strict';
const C=typeof BookCore!=='undefined'?BookCore:require('./core.js');
const T={};

// 1. Orthogonal Basis Matrices (N must be power of 2 for WHT / Haar)
function hadamardNatural(n){
 if(n===1)return [[1]];
 const h=hadamardNatural(n>>1),out=Array.from({length:n},()=>Array(n).fill(0)),m=n>>1;
 for(let r=0;r<m;r++)for(let c=0;c<m;c++){const v=h[r][c];out[r][c]=v;out[r][c+m]=v;out[r+m][c]=v;out[r+m][c+m]=-v;}
 return out;
}
function signChanges(row){let z=0;for(let i=1;i<row.length;i++)if((row[i]>=0)!==(row[i-1]>=0))z++;return z;}

T.basisMatrix=(kind,N)=>{
 const A=new Float64Array(N*N);
 if(kind==='standard'){for(let i=0;i<N;i++)A[i*N+i]=1;return A;}
 if(kind==='dct'){
  const s0=Math.sqrt(1/N),s1=Math.sqrt(2/N);
  for(let u=0;u<N;u++){const a=u===0?s0:s1;for(let x=0;x<N;x++)A[u*N+x]=a*Math.cos((2*x+1)*u*Math.PI/(2*N));}
  return A;
 }
 if(kind==='wht'){
  const rows=hadamardNatural(N).sort((a,b)=>signChanges(a)-signChanges(b)),scale=1/Math.sqrt(N);
  for(let u=0;u<N;u++)for(let x=0;x<N;x++)A[u*N+x]=rows[u][x]*scale;
  return A;
 }
 if(kind==='haar'){
  const s0=1/Math.sqrt(N);for(let x=0;x<N;x++)A[x]=s0;
  for(let u=1;u<N;u++){
   const p=Math.floor(Math.log2(u)),q=u-(1<<p),len=N>>p,half=len>>1,start=q*len,amp=Math.pow(2,p/2)/Math.sqrt(N);
   for(let k=0;k<half;k++){A[u*N+start+k]=amp;A[u*N+start+half+k]=-amp;}
  }
  return A;
 }
 throw Error('未知基类型：'+kind);
};

T.basisImage=(A,N,u,v)=>{
 const out=new Float64Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)out[y*N+x]=A[u*N+y]*A[v*N+x];
 return out;
};

// T = A * F * A^T (forward) or F = A^T * T * A (inverse) for real orthonormal A
T.matTransform2D=(F,A,N,inverse=false)=>{
 const tmp=new Float64Array(N*N),out=new Float64Array(N*N);
 if(!inverse){
  for(let u=0;u<N;u++)for(let x=0;x<N;x++){let s=0;for(let y=0;y<N;y++)s+=A[u*N+y]*F[y*N+x];tmp[u*N+x]=s;}
  for(let u=0;u<N;u++)for(let v=0;v<N;v++){let s=0;for(let x=0;x<N;x++)s+=tmp[u*N+x]*A[v*N+x];out[u*N+v]=s;}
 }else{
  for(let y=0;y<N;y++)for(let v=0;v<N;v++){let s=0;for(let u=0;u<N;u++)s+=A[u*N+y]*F[u*N+v];tmp[y*N+v]=s;}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(let v=0;v<N;v++)s+=tmp[y*N+v]*A[v*N+x];out[y*N+x]=s;}
 }
 return out;
};

// Unitary N*N 2D DFT on small block with conjugate-pair-aware top-K truncation
function unitaryDftBlockTruncate(block,N,keepK){
 const re=new Float64Array(N*N),im=new Float64Array(N*N),scale=1/N;
 const cosT=new Float64Array(N*N),sinT=new Float64Array(N*N);
 for(let k=0;k<N;k++)for(let n=0;n<N;n++){const th=2*Math.PI*k*n/N;cosT[k*N+n]=Math.cos(th);sinT[k*N+n]=Math.sin(th);}
 const r1=new Float64Array(N*N),i1=new Float64Array(N*N);
 for(let y=0;y<N;y++)for(let v=0;v<N;v++){let sr=0,si=0;for(let x=0;x<N;x++){const f=block[y*N+x];sr+=f*cosT[v*N+x];si-=f*sinT[v*N+x];}r1[y*N+v]=sr;i1[y*N+v]=si;}
 for(let u=0;u<N;u++)for(let v=0;v<N;v++){let sr=0,si=0;for(let y=0;y<N;y++){const c=cosT[u*N+y],s=-sinT[u*N+y],ar=r1[y*N+v],ai=i1[y*N+v];sr+=ar*c-ai*s;si+=ar*s+ai*c;}re[u*N+v]=sr*scale;im[u*N+v]=si*scale;}
 // Group conjugate symmetric partners so real reconstruction stays exact and total retained scalars <= keepK
 const seen=new Uint8Array(N*N),groups=[];
 for(let u=0;u<N;u++)for(let v=0;v<N;v++){
  const idx=u*N+v;if(seen[idx])continue;
  const cu=(N-u)%N,cv=(N-v)%N,cidx=cu*N+cv;
  seen[idx]=1;seen[cidx]=1;
  const mag2=re[idx]*re[idx]+im[idx]*im[idx];
  groups.push(idx===cidx?{indices:[idx],cost:1,score:mag2}:{indices:[idx,cidx],cost:2,score:mag2});
 }
 groups.sort((a,b)=>b.score-a.score);
 const mask=new Uint8Array(N*N);let budget=keepK;
 for(const g of groups){if(budget>=g.cost){for(const idx of g.indices)mask[idx]=1;budget-=g.cost;}else if(budget===1&&g.cost===1){mask[g.indices[0]]=1;budget=0;}if(budget<=0)break;}
 for(let i=0;i<N*N;i++)if(!mask[i]){re[i]=0;im[i]=0;}
 // Inverse unitary 2D DFT
 const ir1=new Float64Array(N*N),ii1=new Float64Array(N*N),out=new Float64Array(N*N);
 for(let y=0;y<N;y++)for(let v=0;v<N;v++){let sr=0,si=0;for(let u=0;u<N;u++){const c=cosT[u*N+y],s=sinT[u*N+y],ar=re[u*N+v],ai=im[u*N+v];sr+=ar*c-ai*s;si+=ar*s+ai*c;}ir1[y*N+v]=sr;ii1[y*N+v]=si;}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let sr=0;for(let v=0;v<N;v++)sr+=ir1[y*N+v]*cosT[v*N+x]-ii1[y*N+v]*sinT[v*N+x];out[y*N+x]=sr;}
 return out;
}

T.msePsnr=(orig,rec)=>{
 let s=0;for(let i=0;i<orig.length;i++){const d=orig[i]-rec[i];s+=d*d;}
 const mse=s/(orig.length||1),psnr=mse<1e-12?99.9:10*Math.log10(255*255/mse);
 return {mse,rmse:Math.sqrt(mse),psnr};
};

// Block transform energy compaction comparison (8x8 subblocks, retain top keepRatio of 64 coefficients per block)
const matrixCache=new Map();
function cachedBasis(kind,N){const k=kind+'-'+N;if(!matrixCache.has(k))matrixCache.set(k,T.basisMatrix(kind,N));return matrixCache.get(k);}

T.transformCompaction=(gray,w,h,kind,keepRatio,B=8)=>{
 const keepK=Math.max(1,Math.min(B*B,Math.round(B*B*keepRatio)));
 const out=new Float64Array(w*h),patch=new Float64Array(B*B);
 const A=kind==='dft'?null:cachedBasis(kind,B),order=Array.from({length:B*B},(_,i)=>i);
 for(let by=0;by<h;by+=B)for(let bx=0;bx<w;bx+=B){
  for(let y=0;y<B;y++)for(let x=0;x<B;x++)patch[y*B+x]=C.sample(gray,w,h,bx+x,by+y,'symmetric');
  let rec;
  if(kind==='dft')rec=unitaryDftBlockTruncate(patch,B,keepK);
  else{
   const coeff=T.matTransform2D(patch,A,B,false);
   order.sort((i,j)=>Math.abs(coeff[j])-Math.abs(coeff[i]));
   for(let k=keepK;k<B*B;k++)coeff[order[k]]=0;
   rec=T.matTransform2D(coeff,A,B,true);
  }
  for(let y=0;y<B&&by+y<h;y++)for(let x=0;x<B&&bx+x<w;x++)out[(by+y)*w+bx+x]=rec[y*B+x];
 }
 return {values:out,keepK,totalPerBlock:B*B,...T.msePsnr(gray,out)};
};

// 2. Orthonormal Wavelet Filter Banks (1D & 2D Fast Wavelet Transform)
const SQ2=Math.SQRT2,SQ3=Math.sqrt(3);
const WAVELETS={
 haar:{h0:[1/SQ2,1/SQ2],h1:[1/SQ2,-1/SQ2]},
 db2:{
  h0:[(1+SQ3)/(4*SQ2),(3+SQ3)/(4*SQ2),(3-SQ3)/(4*SQ2),(1-SQ3)/(4*SQ2)],
  h1:[(1-SQ3)/(4*SQ2),-(3-SQ3)/(4*SQ2),(3+SQ3)/(4*SQ2),-(1+SQ3)/(4*SQ2)]
 },
 db4:{
  h0:[0.2303778133088964,0.7148465705529154,0.6308807679298587,-0.0279837694168599,-0.1870348117190931,0.0308413818355607,0.0328830116668852,-0.0105974017850690],
  h1:[-0.0105974017850690,-0.0328830116668852,0.0308413818355607,0.1870348117190931,-0.0279837694168599,-0.6308807679298587,0.7148465705529154,-0.2303778133088964]
 }
};
T.waveletFilters=name=>WAVELETS[name]||WAVELETS.haar;

function dwtStep1D(x,h0,h1){
 const N=x.length,M=N>>1,L=h0.length,cA=new Float64Array(M),cD=new Float64Array(M);
 for(let k=0;k<M;k++){
  let sa=0,sd=0;
  for(let m=0;m<L;m++){const v=x[(2*k+m)%N];sa+=v*h0[m];sd+=v*h1[m];}
  cA[k]=sa;cD[k]=sd;
 }
 return {cA,cD};
}
function idwtStep1D(cA,cD,h0,h1){
 const M=cA.length,N=M<<1,L=h0.length,x=new Float64Array(N);
 for(let k=0;k<M;k++){
  const a=cA[k],d=cD[k];
  for(let m=0;m<L;m++)x[(2*k+m)%N]+=a*h0[m]+d*h1[m];
 }
 return x;
}

T.fwt1d=(signal,wave='haar',levels=1)=>{
 const {h0,h1}=T.waveletFilters(wave);
 let cur=Float64Array.from(signal);const details=[],approxs=[cur.slice()];
 for(let j=0;j<levels;j++){
  if(cur.length<2||(cur.length&1))throw Error('FWT 序列长度需能被 2^levels 整除');
  const {cA,cD}=dwtStep1D(cur,h0,h1);
  details.push(cD);approxs.push(cA);cur=cA;
 }
 return {approx:cur,details,approxs,wave,levels};
};

T.ifwt1d=(decomp)=>{
 const {h0,h1}=T.waveletFilters(decomp.wave);
 let cur=Float64Array.from(decomp.approx);
 for(let j=decomp.details.length-1;j>=0;j--)cur=idwtStep1D(cur,decomp.details[j],h0,h1);
 return cur;
};

// 2D Multiscale DWT with automatic symmetric pad to multiple of 2^levels
T.dwt2=(gray,w,h,wave='haar',levels=1)=>{
 const step=1<<levels,W=Math.ceil(w/step)*step,H=Math.ceil(h/step)*step;
 let cur=new Float64Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)cur[y*W+x]=C.sample(gray,w,h,x,y,'symmetric');
 const {h0,h1}=T.waveletFilters(wave),subbands=[];
 let cw=W,ch=H;
 for(let l=0;l<levels;l++){
  const hw=cw>>1,hh=ch>>1;
  // Pass 1: filter along horizontal rows -> L_row (left) and H_row (right)
  const rowL=new Float64Array(hw*ch),rowH=new Float64Array(hw*ch),rowBuf=new Float64Array(cw);
  for(let y=0;y<ch;y++){
   for(let x=0;x<cw;x++)rowBuf[x]=cur[y*cw+x];
   const {cA,cD}=dwtStep1D(rowBuf,h0,h1);
   rowL.set(cA,y*hw);rowH.set(cD,y*hw);
  }
  // Pass 2: filter along vertical columns -> LL, LH (horizontal edges: low-x, high-y), HL (vertical edges: high-x, low-y), HH (diagonal)
  const LL=new Float64Array(hw*hh),LH=new Float64Array(hw*hh),HL=new Float64Array(hw*hh),HH=new Float64Array(hw*hh);
  const colL=new Float64Array(ch),colH=new Float64Array(ch);
  for(let x=0;x<hw;x++){
   for(let y=0;y<ch;y++){colL[y]=rowL[y*hw+x];colH[y]=rowH[y*hw+x];}
   const r1=dwtStep1D(colL,h0,h1),r2=dwtStep1D(colH,h0,h1);
   for(let y=0;y<hh;y++){LL[y*hw+x]=r1.cA[y];LH[y*hw+x]=r1.cD[y];HL[y*hw+x]=r2.cA[y];HH[y*hw+x]=r2.cD[y];}
  }
  subbands.push({w:hw,h:hh,LH,HL,HH});
  cur=LL;cw=hw;ch=hh;
 }
 return {LL:cur,llW:cw,llH:ch,subbands,W,H,origW:w,origH:h,wave,levels};
};

T.idwt2=(dec)=>{
 const {h0,h1}=T.waveletFilters(dec.wave);
 let cur=Float64Array.from(dec.LL),cw=dec.llW,ch=dec.llH;
 for(let l=dec.levels-1;l>=0;l--){
  const sb=dec.subbands[l],hw=sb.w,hh=sb.h,nw=hw<<1,nh=hh<<1;
  const rowL=new Float64Array(hw*nh),rowH=new Float64Array(hw*nh);
  const c1=new Float64Array(hh),d1=new Float64Array(hh),c2=new Float64Array(hh),d2=new Float64Array(hh);
  for(let x=0;x<hw;x++){
   for(let y=0;y<hh;y++){c1[y]=cur[y*hw+x];d1[y]=sb.LH[y*hw+x];c2[y]=sb.HL[y*hw+x];d2[y]=sb.HH[y*hw+x];}
   const u1=idwtStep1D(c1,d1,h0,h1),u2=idwtStep1D(c2,d2,h0,h1);
   for(let y=0;y<nh;y++){rowL[y*hw+x]=u1[y];rowH[y*hw+x]=u2[y];}
  }
  const next=new Float64Array(nw*nh),rA=new Float64Array(hw),rD=new Float64Array(hw);
  for(let y=0;y<nh;y++){
   for(let x=0;x<hw;x++){rA[x]=rowL[y*hw+x];rD[x]=rowH[y*hw+x];}
   next.set(idwtStep1D(rA,rD,h0,h1),y*nw);
  }
  cur=next;cw=nw;ch=nh;
 }
 const out=new Float64Array(dec.origW*dec.origH);
 for(let y=0;y<dec.origH;y++)for(let x=0;x<dec.origW;x++)out[y*dec.origW+x]=cur[y*dec.W+x];
 return out;
};

T.cloneDwt2=dec=>({
 ...dec,
 LL:Float64Array.from(dec.LL),
 subbands:dec.subbands.map(sb=>({w:sb.w,h:sb.h,LH:Float64Array.from(sb.LH),HL:Float64Array.from(sb.HL),HH:Float64Array.from(sb.HH)}))
});

// Render pyramid visualization into W*H canvas array (0..255): LL scaled to 0..255, details zero-centered or boosted abs
T.renderDwtPyramid=(dec,gain=2.5)=>{
 const vis=new Float64Array(dec.W*dec.H);
 let lo=Infinity,hi=-Infinity;
 for(const v of dec.LL){if(v<lo)lo=v;if(v>hi)hi=v;}
 const span=hi-lo||1;
 for(let y=0;y<dec.llH;y++)for(let x=0;x<dec.llW;x++)vis[y*dec.W+x]=255*(dec.LL[y*dec.llW+x]-lo)/span;
 for(let l=dec.levels-1;l>=0;l--){
  const sb=dec.subbands[l],hw=sb.w,hh=sb.h;
  const paintBand=(arr,ox,oy)=>{
   let peak=1;for(const v of arr)if(Math.abs(v)>peak)peak=Math.abs(v);
   for(let y=0;y<hh;y++)for(let x=0;x<hw;x++)vis[(oy+y)*dec.W+ox+x]=C.clamp(128+127*gain*arr[y*hw+x]/peak,0,255);
  };
  paintBand(sb.LH,hw,0);
  paintBand(sb.HL,0,hh);
  paintBand(sb.HH,hw,hh);
 }
 return vis;
};

T.thresholdDwt2=(dec,tau,mode='soft')=>{
 const copy=T.cloneDwt2(dec);
 let totalDetail=0,keptDetail=0;
 const shrink=v=>{
  const a=Math.abs(v);if(a<=tau)return 0;
  keptDetail++;
  return mode==='hard'?v:(v>0?a-tau:-(a-tau));
 };
 for(const sb of copy.subbands){
  for(const key of ['LH','HL','HH']){
   const arr=sb[key];totalDetail+=arr.length;
   for(let i=0;i<arr.length;i++)arr[i]=shrink(arr[i]);
  }
 }
 return {decomp:copy,values:T.idwt2(copy),totalDetail,keptDetail,totalAll:dec.W*dec.H,keptAll:copy.LL.length+keptDetail};
};

// 3. Entropy, Huffman, Arithmetic, RLE, LZW, Bit-planes & DPCM
T.entropyFromCounts=counts=>{
 let N=0;for(const c of counts)N+=c;
 if(!N)return {entropy:0,N:0,probs:counts.map(()=>0)};
 let H=0;const probs=counts.map(c=>{if(c<=0)return 0;const p=c/N;H-=p*Math.log2(p);return p;});
 return {entropy:H,N,probs};
};

T.entropyImage=gray=>T.entropyFromCounts(C.histogram(gray)).entropy;

T.buildHuffman=items=>{
 // items: [{symbol, weight}, ...], weight > 0
 const clean=items.filter(x=>x.weight>0).map((x,i)=>({symbol:String(x.symbol),weight:Number(x.weight),order:i}));
 if(!clean.length)throw Error('至少需要一个正权重符号。');
 const total=clean.reduce((s,x)=>s+x.weight,0);
 let idSeq=0;
 let nodes=clean.map(x=>({id:idSeq++,symbol:x.symbol,prob:x.weight/total,weight:x.weight,left:null,right:null,order:x.order}));
 nodes.sort((a,b)=>b.weight-a.weight||a.order-b.order);
 const steps=[nodes.map(n=>({label:n.symbol,prob:n.prob,weight:n.weight}))];
 if(nodes.length===1){
  const only=nodes[0];
  return {codes:[{symbol:only.symbol,prob:1,weight:only.weight,code:'0',bits:1}],avgBits:1,entropy:0,tree:only,steps};
 }
 while(nodes.length>1){
  nodes.sort((a,b)=>b.weight-a.weight||a.order-b.order);
  const lo2=nodes.pop(),lo1=nodes.pop(); // lo1 >= lo2 among the two smallest
  const merged={id:idSeq++,symbol:`(${lo1.symbol}+${lo2.symbol})`,prob:lo1.prob+lo2.prob,weight:lo1.weight+lo2.weight,left:lo1,right:lo2,order:Math.min(lo1.order,lo2.order)};
  nodes.push(merged);
  nodes.sort((a,b)=>b.weight-a.weight||a.order-b.order);
  steps.push(nodes.map(n=>({label:n.symbol,prob:n.prob,weight:n.weight,merged:n===merged})));
 }
 const rootNode=nodes[0],codeMap=new Map();
 // Assign '1' to top (larger prob) at final 2-node split? Standard convention: left='0', right='1' (or at root match textbook length distribution)
 function walk(node,prefix){
  node.code=prefix;
  if(!node.left&&!node.right){codeMap.set(node.symbol,prefix);return;}
  if(node.left)walk(node.left,prefix+'0');
  if(node.right)walk(node.right,prefix+'1');
 }
 walk(rootNode,'');
 const codes=clean.slice().sort((a,b)=>b.weight-a.weight||a.order-b.order).map(x=>{
  const code=codeMap.get(x.symbol),prob=x.weight/total;
  return {symbol:x.symbol,weight:x.weight,prob,code,bits:code.length};
 });
 const avgBits=codes.reduce((s,c)=>s+c.prob*c.bits,0);
 const entropy=codes.reduce((s,c)=>s-(c.prob>0?c.prob*Math.log2(c.prob):0),0);
 return {codes,avgBits,entropy,tree:rootNode,steps,total};
};

T.huffmanDecode=(tree,bitStr)=>{
 const clean=String(bitStr).replace(/\s+/g,'');
 if(!tree.left&&!tree.right)return {decoded:Array.from(clean,()=>tree.symbol),chunks:Array.from(clean,b=>({bits:b,symbol:tree.symbol})),remainder:''};
 let cur=tree,buf='';const decoded=[],chunks=[];
 for(const ch of clean){
  if(ch!=='0'&&ch!=='1')throw Error('位串只能包含 0 和 1');
  buf+=ch;cur=ch==='0'?cur.left:cur.right;
  if(!cur.left&&!cur.right){decoded.push(cur.symbol);chunks.push({bits:buf,symbol:cur.symbol});cur=tree;buf='';}
 }
 return {decoded,chunks,remainder:buf};
};

T.arithmeticEncode=(model,sequence)=>{
 // model: [{symbol, prob}, ...]
 const sum=model.reduce((s,x)=>s+x.prob,0);
 let acc=0;const ranges=model.map(x=>{const p=x.prob/sum,lo=acc;acc+=p;return {symbol:x.symbol,prob:p,lo,hi:acc};});
 ranges[ranges.length-1].hi=1;
 const map=new Map(ranges.map(r=>[r.symbol,r]));
 let lo=0,hi=1;const history=[{step:0,symbol:'初始区间',lo:0,hi:1,width:1}];
 for(let i=0;i<sequence.length;i++){
  const s=sequence[i],r=map.get(s);if(!r)throw Error('未知符号：'+s);
  const w=hi-lo,nlo=lo+w*r.lo,nhi=lo+w*r.hi;
  lo=nlo;hi=nhi;
  history.push({step:i+1,symbol:s,lo,hi,width:hi-lo});
 }
 // Find shortest decimal representative in [lo, hi)
 let tag=(lo+hi)/2;
 for(let d=1;d<=12;d++){
  const f=Math.pow(10,d),cand=Math.ceil(lo*f)/f;
  if(cand>=lo&&cand<hi){tag=Number(cand.toFixed(d));break;}
 }
 const entropy=ranges.reduce((s,r)=>s-(r.prob>0?r.prob*Math.log2(r.prob):0),0);
 const minBits=Math.max(1,Math.ceil(-Math.log2(hi-lo)));
 return {ranges,history,lo,hi,tag,entropy,minBits,bitsPerSymbol:minBits/Math.max(1,sequence.length)};
};

T.lzwEncode=(seq,initSymbols=null,nextCodeStart=null)=>{
 const dict=new Map();
 const base=initSymbols||Array.from(new Set(seq));
 let code=nextCodeStart??(initSymbols?1:256);
 if(initSymbols)initSymbols.forEach((s,i)=>dict.set(String(s),i+(nextCodeStart?0:1)));
 else for(let i=0;i<256;i++)dict.set(String(i),i);
 if(nextCodeStart===null)code=initSymbols?initSymbols.length+1:256;
 let w='';const rows=[],outputs=[];
 for(let i=0;i<seq.length;i++){
  const k=String(seq[i]),wk=w?w+'-'+k:k;
  if(dict.has(wk)){rows.push({step:i+1,recognized:w||'∅',current:k,output:'—',dictCode:'—',dictEntry:'—'});w=wk;}
  else{
   const out=dict.get(w);outputs.push(out);dict.set(wk,code);
   rows.push({step:i+1,recognized:w,current:k,output:out,dictCode:code,dictEntry:wk});
   code++;w=k;
  }
 }
 if(w){const out=dict.get(w);outputs.push(out);rows.push({step:seq.length+1,recognized:w,current:'EOF',output:out,dictCode:'—',dictEntry:'—'});}
 return {rows,outputs};
};

T.bitPlane=(gray,bit,useGrayCode=false)=>{
 const plane=new Uint8Array(gray.length),vis=new Float64Array(gray.length);
 let runs=0,prev=-1;
 for(let i=0;i<gray.length;i++){
  let v=C.byte(gray[i]);if(useGrayCode)v=v^(v>>1);
  const b=(v>>bit)&1;plane[i]=b;vis[i]=b*255;
  if(b!==prev){runs++;prev=b;}
 }
 return {plane,values:vis,runs,avgRun:gray.length/Math.max(1,runs)};
};

T.dpcm=(gray,w,h,mode='left',qStep=1)=>{
 const rec=new Float64Array(w*h),res=new Float64Array(w*h),visRes=new Float64Array(w*h);
 // Residual histogram on [-255, 255] (511 bins)
 const resCounts=new Int32Array(511);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,orig=C.byte(gray[i]);
  let pred=128;
  if(mode==='left')pred=x>0?rec[i-1]:(y>0?rec[i-w]:128);
  else if(mode==='up')pred=y>0?rec[i-w]:(x>0?rec[i-1]:128);
  else if(mode==='avg2'){
   if(x>0&&y>0)pred=Math.round((rec[i-1]+rec[i-w])/2);
   else if(x>0)pred=rec[i-1];
   else if(y>0)pred=rec[i-w];
  }
  const err=orig-pred,qErr=qStep<=1?err:qStep*Math.round(err/qStep);
  const rVal=C.clamp(pred+qErr,0,255);
  rec[i]=rVal;res[i]=qErr;visRes[i]=C.clamp(128+qErr*2,0,255);
  const bin=C.clamp(Math.round(qErr)+255,0,510);resCounts[bin]++;
 }
 const origEntropy=T.entropyImage(gray);
 const resEntropy=T.entropyFromCounts(Array.from(resCounts)).entropy;
 return {reconstructed:rec,residual:res,residualVis:visRes,resCounts,origEntropy,resEntropy,...T.msePsnr(gray,rec)};
};

// 4. JPEG 8x8 Baseline Coding & Wavelet Dead-Zone Comparison
T.JPEG_Q=[
 16,11,10,16,24,40,51,61,
 12,12,14,19,26,58,60,55,
 14,13,16,24,40,57,69,56,
 14,17,22,29,51,87,80,62,
 18,22,37,56,68,109,103,77,
 24,35,55,64,81,104,113,92,
 49,64,78,87,103,121,120,101,
 72,92,95,98,112,100,103,99
];

T.ZIGZAG_8X8=(()=>{
 const idx=[];
 for(let s=0;s<=14;s++){
  if(s%2===0){for(let u=Math.min(7,s);u>=Math.max(0,s-7);u--)idx.push(u*8+(s-u));}
  else{for(let u=Math.max(0,s-7);u<=Math.min(7,s);u++)idx.push(u*8+(s-u));}
 }
 return idx;
})();

// Exact Gonzalez Example 8.17 8x8 subimage
T.GONZALEZ_8X8=[
 52,55,61,66,70,61,64,73,
 63,59,66,90,109,85,69,72,
 62,59,68,113,144,104,66,73,
 63,58,71,122,154,106,70,69,
 67,61,68,104,126,88,68,70,
 79,65,60,70,77,63,58,75,
 85,71,64,59,55,61,65,83,
 87,79,69,68,65,76,78,94
];

T.scaledQuantMatrix=(qScale=1)=>Int32Array.from(T.JPEG_Q,q=>Math.max(1,Math.min(255,Math.round(q*qScale))));

T.jpegBlock=(block64,qScale=1)=>{
 const A8=cachedBasis('dct',8),Q=T.scaledQuantMatrix(qScale);
 const orig=Float64Array.from(block64,v=>C.byte(v));
 const shifted=Float64Array.from(orig,v=>v-128);
 const dct=T.matTransform2D(shifted,A8,8,false);
 // Standard nearest-integer rounding matching Gonzalez Eq. (8-25): round(T/Q)
 const quantized=Int32Array.from(dct,(v,i)=>Math.round(v/Q[i])||0);
 const dequantized=Float64Array.from(quantized,(v,i)=>v*Q[i]);
 const invShift=T.matTransform2D(dequantized,A8,8,true);
 const reconstructed=Float64Array.from(invShift,v=>C.byte(v+128));
 const zigZag=T.ZIGZAG_8X8.map(i=>quantized[i]);
 let nonZeroCount=0,lastNz=-1;
 for(let k=0;k<64;k++)if(zigZag[k]!==0){nonZeroCount++;lastNz=k;}
 return {orig,shifted,dct,Q,quantized,zigZag,lastNz,nonZeroCount,dequantized,reconstructed,...T.msePsnr(orig,reconstructed)};
};

T.jpegImage=(gray,w,h,qScale=1)=>{
 const A8=cachedBasis('dct',8),Q=T.scaledQuantMatrix(qScale);
 const out=new Float64Array(w*h),patch=new Float64Array(64);
 let totalBlocks=0,nonZeroCoeffs=0;
 for(let by=0;by<h;by+=8)for(let bx=0;bx<w;bx+=8){
  totalBlocks++;
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch[y*8+x]=C.byte(C.sample(gray,w,h,bx+x,by+y,'symmetric'))-128;
  const dct=T.matTransform2D(patch,A8,8,false);
  for(let i=0;i<64;i++){const q=Math.round(dct[i]/Q[i])||0;if(q!==0)nonZeroCoeffs++;dct[i]=q*Q[i];}
  const rec=T.matTransform2D(dct,A8,8,true);
  for(let y=0;y<8&&by+y<h;y++)for(let x=0;x<8&&bx+x<w;x++)out[(by+y)*w+bx+x]=C.byte(rec[y*8+x]+128);
 }
 const totalCoeffs=totalBlocks*64;
 return {values:out,nonZeroCoeffs,totalCoeffs,keepRatio:nonZeroCoeffs/totalCoeffs,...T.msePsnr(gray,out)};
};

// Fair same-sparsity comparison: JPEG block DCT top-ratio vs Full-image 3-level Wavelet dead-zone quantization
T.jpegFixedRatio=(gray,w,h,keepRatio)=>{
 // Collect all 8x8 DCT magnitudes globally so total retained non-zeros across image = round(total * keepRatio)
 const A8=cachedBasis('dct',8),W=Math.ceil(w/8)*8,H=Math.ceil(h/8)*8,nb=(W/8)*(H/8),total=nb*64;
 const allDct=new Float64Array(total),mags=new Float64Array(total),patch=new Float64Array(64);
 let bIdx=0;
 for(let by=0;by<H;by+=8)for(let bx=0;bx<W;bx+=8){
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch[y*8+x]=C.sample(gray,w,h,bx+x,by+y,'symmetric')-128;
  const d=T.matTransform2D(patch,A8,8,false);
  allDct.set(d,bIdx*64);
  for(let i=0;i<64;i++)mags[bIdx*64+i]=i===0?1e9:Math.abs(d[i]); // always keep block DC if budget allows, or pure global magnitude
  bIdx++;
 }
 // Use pure global magnitude threshold (same dead-zone spirit as wavelet) so comparison is strictly fair!
 for(let i=0;i<total;i++)mags[i]=Math.abs(allDct[i]);
 const sorted=Float64Array.from(mags).sort();
 const keepCount=Math.max(nb,Math.min(total,Math.round(total*keepRatio)));
 const thr=sorted[Math.max(0,total-keepCount)];
 let kept=0;
 for(let i=0;i<total;i++){if(Math.abs(allDct[i])>=thr&&kept<keepCount)kept++;else allDct[i]=0;}
 const out=new Float64Array(w*h);bIdx=0;
 for(let by=0;by<H;by+=8)for(let bx=0;bx<W;bx+=8){
  const rec=T.matTransform2D(allDct.subarray(bIdx*64,(bIdx+1)*64),A8,8,true);bIdx++;
  for(let y=0;y<8&&by+y<h;y++)for(let x=0;x<8&&bx+x<w;x++)out[(by+y)*w+bx+x]=C.clamp(rec[y*8+x]+128,0,255);
 }
 return {values:out,kept,total,actualRatio:kept/total,...T.msePsnr(gray,out)};
};

T.waveletFixedRatio=(gray,w,h,keepRatio,wave='db2',levels=3)=>{
 const dec=T.dwt2(gray,w,h,wave,levels),total=dec.W*dec.H;
 const keepCount=Math.max(dec.LL.length,Math.min(total,Math.round(total*keepRatio)));
 const detailBudget=Math.max(0,keepCount-dec.LL.length);
 const detailMags=[];
 for(const sb of dec.subbands)for(const k of ['LH','HL','HH'])for(const v of sb[k])detailMags.push(Math.abs(v));
 detailMags.sort((a,b)=>a-b);
 const thr=detailBudget<=0?Infinity:detailBudget>=detailMags.length?0:detailMags[detailMags.length-detailBudget];
 let kept=dec.LL.length;
 for(const sb of dec.subbands)for(const k of ['LH','HL','HH']){
  const arr=sb[k];
  for(let i=0;i<arr.length;i++){
   if(Math.abs(arr[i])>=thr&&kept<keepCount){
    // Dead-zone quantization feel: keep value
    kept++;
   }else arr[i]=0;
  }
 }
 const values=Float64Array.from(T.idwt2(dec),v=>C.clamp(v,0,255));
 return {values,kept,total,actualRatio:kept/total,...T.msePsnr(gray,values)};
};

// 5. Digital Image Watermarking (Spatial Fragile LSB vs Transform-Domain Robust DCT)
T.makeStamp32=()=>{
 // Crisp 32x32 binary watermark logo ("DIP" inside a frame)
 const W=32,m=new Uint8Array(W*W);
 for(let i=2;i<30;i++){m[2*W+i]=1;m[29*W+i]=1;m[i*W+2]=1;m[i*W+29]=1;}
 const glyphs={
  D:['11110','10001','10001','10001','10001','10001','11110'],
  I:['111','010','010','010','010','010','111'],
  P:['11110','10001','10001','11110','10000','10000','10000']
 };
 const draw=(rows,ox,oy)=>{rows.forEach((r,dy)=>{for(let dx=0;dx<r.length;dx++)if(r[dx]==='1')for(let sy=0;sy<2;sy++)for(let sx=0;sx<1;sx++)m[(oy+dy*2+sy)*W+ox+dx]=1;});};
 draw(glyphs.D,5,9);draw(glyphs.I,13,9);draw(glyphs.P,19,9);
 return m;
};

// Resize gray image to 256x256 for clean 32x32 block mapping (each mark bit <-> one 8x8 block)
T.resample256=(gray,w,h)=>{
 const S=256,out=new Float64Array(S*S);
 for(let y=0;y<S;y++){
  const sy=(y+0.5)*h/S-0.5,y0=Math.floor(sy),wy=sy-y0;
  for(let x=0;x<S;x++){
   const sx=(x+0.5)*w/S-0.5,x0=Math.floor(sx),wx=sx-x0;
   const v00=C.sample(gray,w,h,x0,y0,'replicate'),v10=C.sample(gray,w,h,x0+1,y0,'replicate');
   const v01=C.sample(gray,w,h,x0,y0+1,'replicate'),v11=C.sample(gray,w,h,x0+1,y0+1,'replicate');
   out[y*S+x]=C.byte((1-wy)*((1-wx)*v00+wx*v10)+wy*((1-wx)*v01+wx*v11));
  }
 }
 return out;
};

T.watermarkCompare=(host256,stamp32,{attack='jpeg',strength=0}={})=>{
 const S=256,A8=cachedBasis('dct',8);
 // A. Spatial LSB fragile watermark: embed stamp32[by*32+bx] into center pixel (or majority of 8x8 block) LSB!
 // Embedding into all 64 pixels' LSB of each 8x8 block gives +/-1 max error (PSNR ~51 dB) AND is still 100% fragile to JPEG/noise!
 const lsbMarked=new Float64Array(S*S);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const bit=stamp32[(y>>3)*32+(x>>3)];
  lsbMarked[y*S+x]=(C.byte(host256[y*S+x])&254)|bit;
 }
 // B. Transform-domain DCT robust watermark: differential mid-low frequency pair (u=1,v=2) & (u=2,v=1) (where JPEG_Q is 12 & 13!)
 const dctMarked=new Float64Array(S*S),patch=new Float64Array(64),delta=26;
 const i1=1*8+2,i2=2*8+1; // symmetric mid-low frequency positions in 8x8 DCT
 for(let by=0;by<32;by++)for(let bx=0;bx<32;bx++){
  const bit=stamp32[by*32+bx];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch[y*8+x]=host256[(by*8+y)*S+bx*8+x]-128;
  const d=T.matTransform2D(patch,A8,8,false);
  const avg=(d[i1]+d[i2])/2;
  if(bit===1){if(d[i1]-d[i2]<delta){d[i1]=avg+delta/2;d[i2]=avg-delta/2;}}
  else{if(d[i2]-d[i1]<delta){d[i1]=avg-delta/2;d[i2]=avg+delta/2;}}
  const rec=T.matTransform2D(d,A8,8,true);
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)dctMarked[(by*8+y)*S+bx*8+x]=C.byte(rec[y*8+x]+128);
 }
 // Apply identical attack to both marked images
 const applyAttack=img=>{
  if(strength<=0)return Float64Array.from(img);
  if(attack==='jpeg')return T.jpegImage(img,S,S,strength).values;
  // Additive Gaussian noise (sigma = strength) rounded back to 8-bit image storage
  let seed=20261128;const next=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const out=new Float64Array(S*S);
  for(let i=0;i<S*S;i++){
   const u=Math.max(1e-9,next()),v=next(),n=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)*strength;
   out[i]=C.byte(img[i]+n);
  }
  return out;
 };
 const lsbAttacked=applyAttack(lsbMarked),dctAttacked=applyAttack(dctMarked);
 // Extract LSB watermark (read center pixel LSB of each 8x8 block — strict single-pixel LSB fragility)
 const lsbExtracted=new Uint8Array(1024),dctExtracted=new Uint8Array(1024);
 for(let by=0;by<32;by++)for(let bx=0;bx<32;bx++){
  const idx=by*32+bx;
  lsbExtracted[idx]=C.byte(lsbAttacked[(by*8+3)*S+bx*8+3])&1;
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)patch[y*8+x]=dctAttacked[(by*8+y)*S+bx*8+x]-128;
  const d=T.matTransform2D(patch,A8,8,false);
  dctExtracted[idx]=d[i1]>=d[i2]?1:0;
 }
 const metrics=ext=>{
  let match=0,dot=0,n1=0,n2=0;
  for(let i=0;i<1024;i++){
   if(ext[i]===stamp32[i])match++;
   const a=stamp32[i]?1:-1,b=ext[i]?1:-1;
   dot+=a*b;n1+=a*a;n2+=b*b;
  }
  return {bitAcc:match/1024,nc:dot/Math.sqrt(n1*n2)};
 };
 return {
  lsbMarked,dctMarked,lsbAttacked,dctAttacked,lsbExtracted,dctExtracted,
  lsbEmbedPsnr:T.msePsnr(host256,lsbMarked).psnr,
  dctEmbedPsnr:T.msePsnr(host256,dctMarked).psnr,
  lsbMetrics:metrics(lsbExtracted),
  dctMetrics:metrics(dctExtracted)
 };
};

root.TransformCompressionCore=T;
if(typeof module!=='undefined')module.exports=T;
})(typeof window!=='undefined'?window:globalThis);
