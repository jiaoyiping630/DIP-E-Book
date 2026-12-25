'use strict';
window.registerInquiryLabs=function(A){
const {initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges}=A,Q=InquiryCore,X=CourseCore,S=SpectrumCore;
const text=(r,id,t)=>g(r,id).textContent=t;
const done=(r,result)=>{r.dataset.ready='true';r.dataset.result=JSON.stringify(result);r.dataset.signature=r.dataset.result;};
const info=id=>`<div id="${id}" class="result-strip" aria-live="polite"></div>`;
const buttons=(prefix,items)=>`<div class="inquiry-buttons">${items.map(([id,label])=>`<button type="button" id="${prefix}-${id}">${label}</button>`).join('')}</div>`;
function extend(id,key,title,question,init){const original=initializers[id];initializers[id]=async section=>{await original(section);const d=document.createElement('details');d.className='inquiry';d.id='inquiry-'+key;d.innerHTML=`<summary>${title}</summary><p class="inquiry-question">${question}</p><div class="inquiry-body"></div>`;section.querySelector('.lab-mount').append(d);await init(d.querySelector('.inquiry-body'));};}
const binary=a=>Float64Array.from(a,v=>255*v);
function statsText(a){const s=Q.stats(a);return `均值 ${fmt(s.mean,2)}，范围 [${fmt(s.min,2)}, ${fmt(s.max,2)}]`;}
function grid(r,id,a,n,decorate){g(r,id).innerHTML=Array.from(a,(v,i)=>`<button type="button" data-cell="${i}" aria-label="行${Math.floor(i/n)}列${i%n}，值${v}" style="--cell-gray:${v};color:${v<128?'#fff':'#172b2b'};${decorate?decorate(i):''}">${v}</button>`).join('');}
extend('smoothing-lab','normalization','探究：反复平滑为何会改变亮度？','先用常量图、核总和 1、循环边界，预测十次滤波的结果；再只改变核总和或边界。',r=>{
 r.innerHTML=`<div class="controls">${select('iq-norm-source','输入',[['flat','常量灰度 100'],['edge','亮方块与背景']],'flat')}${range('iq-norm-sum','3×3 核系数之和',.8,1.2,.02,1)}${range('iq-norm-times','迭代次数',0,20,1,1)}${select('iq-norm-pad','边界',[['circular','循环'],['zero','补零'],['replicate','重复端点']],'circular')}</div><div class="image-pair">${figure('iq-norm-in','32×32 输入')}${figure('iq-norm-out','迭代结果：固定显示 0–255')}</div>${plot('iq-norm-curve','每次迭代后的全图均值')}${info('iq-norm-info')}<p class="note">输入为合成的 32×32 常量图或亮方块图；迭代平滑全程保留双精度浮点数，仅在画布显示时截断到 0–255。</p>`;
 function update(){const n=32,a=Float64Array.from({length:n*n},(_,i)=>value(r,'iq-norm-source')==='flat'?100:((i%n>=8&&i%n<24&&Math.floor(i/n)>=8&&Math.floor(i/n)<24)?180:40)),res=Q.iterateMean(a,n,n,num(r,'iq-norm-sum'),num(r,'iq-norm-times'),value(r,'iq-norm-pad'));paint(g(r,'iq-norm-in'),a,n,n);paint(g(r,'iq-norm-out'),res.values,n,n);chart(g(r,'iq-norm-curve'),[{values:res.means,label:'未截断均值'}]);text(r,'iq-norm-info',`核中每个系数为 ${fmt(num(r,'iq-norm-sum')/9,5)}。中心 ${fmt(res.values[16*n+16],3)}，左上角 ${fmt(res.values[0],3)}；${statsText(res.values)}。${res.values.filter(v=>v<0||v>255).length} 个值显示时截断。归一化保持常量邻域；补零边缘的邻域已不再是同一常量。`);done(r,{corner:res.values[0],center:res.values[16*n+16],mean:res.mean,sum:num(r,'iq-norm-sum'),iterations:num(r,'iq-norm-times')});}onControls(r,update);update();
});
extend('spectrum-shift-lab','phase','探究：幅度谱不变，图像还能认出来吗？','平移只是相位变化的一种规律。固定同一组随机相位，只改变扰动强度，比较原图、重建图和幅度谱。',async r=>{
 r.innerHTML=`<div class="controls">${range('iq-phase-strength','相位扰动强度',0,1,.02,0)}</div><div class="image-pair">${figure('iq-phase-in','建筑原图')}${figure('iq-phase-out','只改变相位的重建')}</div><div class="image-pair">${figure('iq-phase-spectrum-a','原幅度谱：对数显示')}${figure('iq-phase-spectrum-b','扰动后幅度谱：相同显示尺度')}</div>${info('iq-phase-info')}<p class="note">DFT 数组补零扩展至 128×128 计算，逆变换结果裁剪回原图尺寸。</p>`;
 const im=await imageData('sp-building-gray',128),s=X.spectrum(im.gray,im.w,im.h,false),display=S.logView(s);
 function update(){const res=Q.phasePerturb(s,num(r,'iq-phase-strength')),out=new Float64Array(im.w*im.h);for(let y=0;y<im.h;y++)out.set(res.values.slice(y*s.n,y*s.n+im.w),y*im.w);paint(g(r,'iq-phase-in'),im.gray,im.w,im.h);paint(g(r,'iq-phase-out'),out,im.w,im.h);paint(g(r,'iq-phase-spectrum-a'),display.values,s.n,s.n);paint(g(r,'iq-phase-spectrum-b'),S.logView(res.spectrum,display.maximum).values,s.n,s.n);const error=S.errors(im.gray,out);text(r,'iq-phase-info',`最大幅度差 ${res.magnitudeError.toExponential(2)}；逆变换虚部残差 ${res.residue.toExponential(2)}；图像 RMSE ${fmt(error.rmse,3)}。显示截断 ${error.clipped} 个像素。共轭伙伴使用相反的相位增量，DC 和自共轭点保持不变。幅度、相位都携带信息；这次仅隔离相位的作用。`);done(r,{strength:num(r,'iq-phase-strength'),magnitudeError:res.magnitudeError,residue:res.residue,rmse:error.rmse});}onControls(r,update);update();
});
initializers['hsv-selective-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('iq-color-source','输入图',[['sky','蓝天与建筑照片'],['ring','合成色相环与灰色条']],'sky')}${range('iq-color-target','目标色相（度）',0,359,1,210)}${range('iq-color-width','色相容差（度）',5,90,1,35)}${range('iq-color-mins','最低饱和度门限',0,.5,.02,.1)}${range('iq-color-h','色相变化（度）',-90,90,1,0)}${range('iq-color-s','饱和度倍率',0,2,.05,1.5)}${range('iq-color-v','明度倍率',.5,1.5,.05,1)}</div><div class="image-pair">${figure('iq-color-in','原图：点击选取目标颜色')}${figure('iq-color-mask','软遮罩（黑 0 不调，白 1 全调）')}</div><div class="image-pair">${figure('iq-color-global','对全图作相同调整')}${figure('iq-color-local','按遮罩混合的局部调色')}</div>${info('iq-color-info')}`);
 const photo=await imageData('iq-sky',260),w=240,h=120,ring={w,h,rgb:new Uint8ClampedArray(w*h*4)};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,rgb=y>85?[150,150,150]:X.hsvToRgb(x/w,.8,.85);ring.rgb.set([...rgb,255],p);}let im=photo,selected=0;
 function update(){im=value(r,'iq-color-source')==='sky'?photo:ring;selected=Math.min(selected,im.w*im.h-1);const res=Q.selectiveColor(im.rgb,{target:num(r,'iq-color-target')/360,width:num(r,'iq-color-width')/360,minS:num(r,'iq-color-mins'),hue:num(r,'iq-color-h')/360,saturation:num(r,'iq-color-s'),brightness:num(r,'iq-color-v')});paint(g(r,'iq-color-in'),im.rgb,im.w,im.h,null,true);paint(g(r,'iq-color-mask'),binary(res.mask),im.w,im.h);paint(g(r,'iq-color-global'),res.global,im.w,im.h,null,true);paint(g(r,'iq-color-local'),res.values,im.w,im.h,null,true);const hsv=X.rgbToHsv(...im.rgb.slice(selected*4,selected*4+3));text(r,'iq-color-info',`当前取色点 (列 ${selected%im.w}, 行 ${Math.floor(selected/im.w)})：H = ${hsv[1]<1e-8?'无定义':fmt(hsv[0]*360,1)+'°'}，S = ${fmt(hsv[1],3)}，遮罩权重 = ${fmt(res.mask[selected],3)}。将“最低饱和度门限”拉回 0 时，灰白云层与墙面因近灰区色相随机乱跳而落入色相窗口产生误选杂斑；提高最低饱和度门限即可干净屏蔽近灰区域。`);done(r,{source:value(r,'iq-color-source'),selected,weight:res.mask[selected],target:num(r,'iq-color-target'),maskSum:res.mask.reduce((s,v)=>s+v,0),signature:res.values.reduce((s,v,i)=>s+v*(i%7+1),0)});}
 g(r,'iq-color-in').classList.add('clickable');
 pixelClick(g(r,'iq-color-in'),{get w(){return im.w;},get h(){return im.h;}},(x,y)=>{selected=y*im.w+x;const [h,s]=X.rgbToHsv(...im.rgb.slice(selected*4,selected*4+3));if(s>=.02)g(r,'iq-color-target').value=Math.round(h*360)%360;ranges(r);update();});onControls(r,update);update();
};
initializers['adaptive-median-full-lab']=async section=>{
 const im=await imageData('sp-building-gray',168);
 const r=mount(section,
  `<div class="controls">${
   range('amf-density','椒盐噪声总密度',0.10,0.65,0.05,0.45)
  }${
   select('amf-max','自适应最大窗口 S_max',[['5','5×5'],['7','7×7'],['9','9×9']],'7')
  }</div><div class="image-triple">${
   figure('amf-noisy','① 含噪输入图像 g')
  }${
   figure('amf-fixed','② 固定 3×3 标准中值滤波')
  }${
   figure('amf-adap','③ 自适应中值滤波')
  }</div>${info('amf-info')}`
 );
 function update(){
  const dens=num(r,'amf-density'),maxS=num(r,'amf-max');
  const noisy=X.noise(im.gray,'saltpepper',dens,19);
  const fixed=C.smooth(noisy,im.w,im.h,'median',3);
  const adap=Q.adaptiveMedian(noisy,im.w,im.h,maxS);
  paint(g(r,'amf-noisy'),noisy,im.w,im.h);
  paint(g(r,'amf-fixed'),fixed,im.w,im.h);
  paint(g(r,'amf-adap'),adap,im.w,im.h);
  const eFix=S.errors(im.gray,fixed).rmse,eAdap=S.errors(im.gray,adap).rmse;
  text(r,'amf-info',`当前椒盐总密度 ${Math.round(dens*100)}%，自适应上限 ${maxS}×${maxS}｜与无噪原图相比：固定 3×3 中值 RMSE = ${fmt(eFix,2)}（高密度下中位数常落入极值而残留黑白噪点），自适应中值 RMSE = ${fmt(eAdap,2)}（按需扩窗消除扎堆噪点，同时保留阳台细栏杆边缘）。`);
  done(r,{dens,maxS,eFix,eAdap});
 }
 onControls(r,update);ranges(r);update();
};
initializers['adaptive-median-lab']=section=>{
 // 9x9 matrix containing: (1) dense 0-pepper cluster around (3,4) needing 3x3->5x5 expansion;
 // (2) clean thin bright line (185) on column 6 where Stage B keeps original pixel;
 // (3) isolated 255-salt spike at (2,2) replaced immediately in 3x3.
 const W=9,H=9;
 const patch=new Float64Array([
  110,115,112,118,114,116,185,112,110,
  114,112,  0,115,118,112,185,115,114,
  112,255,116,  0,  0,114,185,118,112,
  116,114,  0,  0,  0,116,185,114,116,
  115,118,112,  0,255,  0,185,112,115,
  112,114,118,115,  0,114,185,116,112,
  118,112,115,112,116,118,185,114,118,
  114,116,114,118,114,112,185,115,114,
  110,112,116,114,112,115,185,112,110
 ]);
 const presets={
  grow:[4,4],   // surrounded by five 0s and one 255 -> 3x3 median is 0 (Stage A fails -> expands to 5x5!)
  keep:[6,3],   // clean bright line pixel 185 (with nearby 255/0 or add 255 neighbor at (7,3))
  replace:[1,2] // isolated 255 salt spike -> 3x3 Stage A passes, Stage B replaces 255 with median!
 };
 patch[3*9+7]=255; // ensure 3x3 around (6,3) has min=114, max=255 so 114 < center(185) < 255 passes Stage B!
 let cx=4,cy=4,step=0;

 const r=mount(section,
  `<div class="controls" style="align-items:flex-end;gap:12px">${
   select('iq-am-preset','典型测试位置（亦可直接点击下方网格选中心）',[
    ['grow','① 噪点扎堆处 (列4,行4)：3×3 中位数仍为 0 → 自动扩窗至 5×5'],
    ['keep','② 正常亮细线 (列6,行3)：阶段 B 判定非极值 → 原样保留 185'],
    ['replace','③ 孤立盐噪点 (列1,行2)：3×3 通过阶段 A → 阶段 B 替换为中位数']
   ],'grow')
  }${
   select('iq-am-max','最大允许窗口 S_max',[['5','5×5'],['7','7×7']],'7')
  }<div style="display:flex;flex-direction:row;gap:8px;align-items:center;flex-wrap:nowrap">`+
   `<button type="button" id="iq-am-prev" style="white-space:nowrap">◀ 上一步</button>`+
   `<button type="button" id="iq-am-next" class="primary" style="white-space:nowrap">下一步 ▶</button>`+
  `</div></div>`+
  `<div class="inquiry-grid" id="iq-am-grid" style="--grid-n:9" aria-label="9×9 灰度像素网格，点击任意格点选为当前滤波中心"></div>`+
  `<p class="inquiry-note" style="text-align:center;margin:8px 0">青色粗内框为当前选中的处理中心 $(x,y)$（点击任意格子即可切换中心），橙色外框为当前阶段窗口 $S_{xy}$（边界越界处按重复端点采样）。</p>`+
  `${info('iq-am-info')}`
 );

 function update(){
  const max=num(r,'iq-am-max'),res=Q.adaptiveAt(patch,W,H,cx,cy,max);
  step=Math.min(step,res.trace.length-1);
  const t=res.trace[step],radius=(t.size-1)/2,cIdx=cy*W+cx;
  grid(r,'iq-am-grid',patch,9,i=>{
   const x=i%9,y=Math.floor(i/9),within=Math.abs(x-cx)<=radius&&Math.abs(y-cy)<=radius;
   return (within?'outline:2px solid #c56e27;outline-offset:-2px;':'opacity:.52;')+(i===cIdx?'box-shadow:inset 0 0 0 3px #16858a;font-weight:700;':'');
  });
  const verdict=t.stage==='A'
   ?(t.pass?'成立（中位数不是局部极值）→ 点击“下一步”进入阶段 B 检验中心像素。':t.size<max?'不成立（当前中位数本身仍是局部极值噪点）→ 点击“下一步”将窗口扩大一级重试阶段 A！':`已达最大窗口 ${max}×${max}，直接输出当前中位数 ${t.median}。`)
   :(t.pass?`成立（中心像素并非局部极值）→ 原样保留中心值 ${t.center}，细节零损失！`:`不成立（中心像素为局部脉冲极值）→ 用可靠中位数 ${t.median} 替换原值 ${t.center}！`);
  text(r,'iq-am-info',`中心 (列${cx}, 行${cy}) ｜ 步骤 ${step+1} / ${res.trace.length}（阶段 ${t.stage}，当前窗口 ${t.size}×${t.size}）：窗口极小值 z_min = ${t.min}，中位数 z_med = ${t.median}，极大值 z_max = ${t.max}，中心原值 z_xy = ${t.center}。检验不等式 ${t.stage==='A'?`${t.min} < ${t.median} < ${t.max}`:`${t.min} < ${t.center} < ${t.max}`}：${verdict}`);
  g(r,'iq-am-prev').disabled=step===0;
  g(r,'iq-am-next').disabled=step===res.trace.length-1;
  done(r,{cx,cy,step,stage:t.stage,size:t.size,pass:t.pass,output:res.output});
 }

 g(r,'iq-am-grid').onclick=e=>{
  const b=e.target.closest('[data-cell]');
  if(!b)return;
  const idx=+b.dataset.cell;
  cx=idx%9;cy=Math.floor(idx/9);step=0;
  update();
 };
 g(r,'iq-am-preset').addEventListener('change',()=>{
  const pt=presets[value(r,'iq-am-preset')]||[4,4];
  cx=pt[0];cy=pt[1];step=0;
  update();
 });
 g(r,'iq-am-max').addEventListener('change',()=>{step=0;update();});
 g(r,'iq-am-prev').onclick=()=>{if(step>0){step--;update();}};
 g(r,'iq-am-next').onclick=()=>{step++;update();};
 if(window.renderMathInElement)window.renderMathInElement(r,{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false});
 update();
};
initializers['dog-approx-log-lab']=section=>{
 const r=mount(section,`<div class="controls">${range('dog-s1','基准尺度 σ₁',.8,3,.1,1.5)}${range('dog-k','尺度比 k = σ₂ / σ₁',1.05,2.4,.05,1.6)}<div class="control" style="flex:0 0 auto"><label>经典比例预设</label><div style="display:flex;gap:6px"><button type="button" id="dog-p11">k = 1.1</button><button type="button" id="dog-p16" class="primary">k = 1.6（视网膜）</button><button type="button" id="dog-p20">k = 2.0</button></div></div></div><div class="plots">${plot('dog-gauss-pair','两个归一化二维高斯中心剖面 G_{σ₁}(x) 与 G_{σ₂}(x)')}${plot('dog-vs-log','归一化墨西哥草帽剖面重叠对比：DoG vs. 等效尺度 −∇²G')}</div><div class="image-pair">${figure('dog-2d-log','二维等效 LoG 核（−∇²G，中灰=0，白正黑负）')}${figure('dog-2d-dog','二维高斯差分核 DoG = G_{σ₁} − G_{σ₂}')}</div>${info('dog-approx-info')}`);
 function update(){
  const s1=num(r,'dog-s1'),k=num(r,'dog-k'),s2=s1*k;
  const s1sq=s1*s1,s2sq=s2*s2;
  const sigEq=Math.sqrt((s1sq*s2sq/(s2sq-s1sq))*Math.log(s2sq/s1sq));
  const rZero=Math.SQRT2*sigEq;
  const half=Math.max(10,Math.ceil(4.2*s2)),M=241;
  const xs=Array.from({length:M},(_,i)=>-half+(2*half*i)/(M-1));
  const g1=xs.map(x=>Math.exp(-(x*x)/(2*s1sq))/(2*Math.PI*s1sq));
  const g2=xs.map(x=>Math.exp(-(x*x)/(2*s2sq))/(2*Math.PI*s2sq));
  const rawDog=xs.map((_,i)=>g1[i]-g2[i]);
  const rawLog=xs.map(x=>((2*sigEq*sigEq-x*x)/(2*Math.PI*sigEq**6))*Math.exp(-(x*x)/(2*sigEq*sigEq)));
  const dog0=rawDog[(M-1)/2]||1,log0=rawLog[(M-1)/2]||1;
  const dogNorm=rawDog.map(v=>v/dog0),logNorm=rawLog.map(v=>v/log0);
  chart(g(r,'dog-gauss-pair'),[
   {values:g1,label:`窄高斯 G_{σ₁} (σ₁=${s1.toFixed(1)})`,color:'#176d67'},
   {values:g2,label:`宽高斯 G_{σ₂} (σ₂=${s2.toFixed(2)})`,color:'#c26738'}
  ],{min:0,max:Math.max(...g1)*1.08,xStart:-half,xEnd:half});
  chart(g(r,'dog-vs-log'),[
   {values:logNorm,label:`等效 −LoG (σ_eq=${sigEq.toFixed(2)})`,color:'#176d67'},
   {values:dogNorm,label:`归一化 DoG (k=${k.toFixed(2)})`,color:'#d95f30'}
  ],{min:-0.45,max:1.08,xStart:-half,xEnd:half});
  // 2D kernel pair (65x65) + Pearson correlation over full 2D grid
  const K=65,mid=(K-1)/2,step=(2*half)/(K-1);
  const kLog=new Float64Array(K*K),kDog=new Float64Array(K*K);
  let meanL=0,meanD=0,maxL=0,maxD=0;
  for(let j=0;j<K;j++)for(let i=0;i<K;i++){
   const x=(i-mid)*step,y=(j-mid)*step,r2=x*x+y*y,idx=j*K+i;
   const vl=((2*sigEq*sigEq-r2)/(2*Math.PI*sigEq**6))*Math.exp(-r2/(2*sigEq*sigEq));
   const vd=Math.exp(-r2/(2*s1sq))/(2*Math.PI*s1sq)-Math.exp(-r2/(2*s2sq))/(2*Math.PI*s2sq);
   kLog[idx]=vl;kDog[idx]=vd;meanL+=vl;meanD+=vd;
   if(Math.abs(vl)>maxL)maxL=Math.abs(vl);
   if(Math.abs(vd)>maxD)maxD=Math.abs(vd);
  }
  meanL/=K*K;meanD/=K*K;
  let numC=0,denL=0,denD=0;
  for(let i=0;i<K*K;i++){const dl=kLog[i]-meanL,dd=kDog[i]-meanD;numC+=dl*dd;denL+=dl*dl;denD+=dd*dd;}
  const corr=numC/(Math.sqrt(denL*denD)||1);
  paint(g(r,'dog-2d-log'),Float64Array.from(kLog,v=>128+125*v/(maxL||1)),K,K);
  paint(g(r,'dog-2d-dog'),Float64Array.from(kDog,v=>128+125*v/(maxD||1)),K,K);
  text(r,'dog-approx-info',`σ₁ = ${s1.toFixed(1)}，σ₂ = ${s2.toFixed(2)}（尺度比 k = ${k.toFixed(2)}）｜精确对齐过零圆的等效 LoG 尺度 σ_eq = ${sigEq.toFixed(3)}（过零半径 r₀ = √2·σ_eq = ${rZero.toFixed(2)} 像素）｜二维核皮尔逊相关系数 r = ${corr.toFixed(4)}（${corr>0.99?'几乎完全重合！':'仍保持高相似度，k 越接近 1.0~1.6 逼近越精准'}）。`);
  done(r,{s1,k,sigEq,corr});
 }
 for(const [id,val] of [['dog-p11',1.1],['dog-p16',1.6],['dog-p20',2.0]])g(r,id).onclick=()=>{g(r,'dog-k').value=val;ranges(r);update();};
 onControls(r,update);update();
};
initializers['log-dog-lab']=async section=>{
 const r=mount(section,`<div class="controls">${select('iq-log-src','测试图像',[['ch10-1-mh-zebra','饮水斑马（细密颊纹与粗宽颈纹）'],['C10-1-046-00','建筑外墙（屋瓦细纹与主体轮廓）']],'ch10-1-mh-zebra')}${range('iq-log-sigma','高斯平滑尺度 σ（像素）',.8,8,.2,2)}${range('iq-log-th','跨零差值门限（占峰值比例）',0,.35,.01,.06)}</div><div class="image-triple">${figure('iq-log-input','输入灰度原图')}${figure('iq-log-response','平滑后拉普拉斯响应（中灰=0，白正黑负）')}${figure('iq-log-strong','门限筛选后的零交叉边缘')}</div>${info('iq-log-info')}<p class="note" id="iq-log-credit"></p>`);
 const imgs={'ch10-1-mh-zebra':await imageData('ch10-1-mh-zebra',248),'C10-1-046-00':await imageData('C10-1-046-00',248)};
 let cachedKey='',cachedLog=null,peak=1;
 function update(){
  const srcKey=value(r,'iq-log-src'),im=imgs[srcKey],sig=num(r,'iq-log-sigma'),thRatio=num(r,'iq-log-th'),key=srcKey+':'+sig;
  if(key!==cachedKey){cachedKey=key;cachedLog=Q.logDog(im.gray,im.w,im.h,sig,1.2).log;peak=cachedLog.reduce((m,v)=>Math.max(m,Math.abs(v)),0)||1;}
  const threshold=peak*thRatio,cross=Q.crossings(cachedLog,im.w,im.h,threshold);
  const edges=thRatio===0?cross.all:cross.strong;
  const count=edges.reduce((s,v)=>s+v,0);
  paint(g(r,'iq-log-input'),im.gray,im.w,im.h);
  paint(g(r,'iq-log-response'),Float64Array.from(cachedLog,v=>128+127*v/peak),im.w,im.h);
  paint(g(r,'iq-log-strong'),binary(edges),im.w,im.h);
  const meta=window.BOOK_ASSETS&&window.BOOK_ASSETS[srcKey],creditEl=g(r,'iq-log-credit');
  if(meta&&meta.source_url)creditEl.innerHTML=`图像来源：<a href="${meta.source_url}" target="_blank" rel="noopener">${meta.source_name||meta.source_url}</a>`;
  else creditEl.textContent='';
  const scaleHint=srcKey==='ch10-1-mh-zebra'
   ?(sig<=2.2?'当前 σ 较小，斑马脸颊处细密的窄条纹与颈背宽条纹均被清晰保留。':sig>=4.8?'当前 σ 较大，脸颊细密窄条纹已在平滑阶段抹平隐去，仅保留颈背宽条纹与头部宏观轮廓。':'当前 σ 处于中等尺度，脸颊最细碎的纹理开始融合，较显著的条纹与主体轮廓得以保留。')
   :(sig<=2.2?'当前 σ 较小，屋顶细密瓦片线条与墙体结构一并检出。':sig>=4.8?'当前 σ 较大，屋瓦细密纹理被平滑滤除，仅保留建筑主体宏观边缘。':'增大 σ 可逐步滤除屋瓦细密线条、仅保留显著的建筑宏观边缘。');
  text(r,'iq-log-info',`σ = ${sig.toFixed(1)} 像素，跨零差值门限 T = ${(thRatio*100).toFixed(0)}% × 峰值（${fmt(threshold,3)}）｜检出零交叉边缘像素 ${count} 个。${thRatio===0?'当前门限为 0，背景微弱起伏引发大量闭合伪环；适当调高门限（如 5%~10%）可滤除微弱伪环。':scaleHint}`);
  done(r,{source:srcKey,sigma:sig,thRatio,count});
 }
 onControls(r,update);update();
};
extend('chain-walk-lab','moore','探究：从二值像素生成边界链码','先画一个连通区域，再逐个检查邻居。观察回溯位置如何决定搜索起点，以及闭合时为何需要再次确认第一条有向边。',r=>{
 r.innerHTML=`<div class="controls">${select('iq-moore-shape','二值区域',[['square','矩形'],['concave','凹角'],['diagonal','对角连接'],['edge','触及图像边框'],['single','孤立像素']],'concave')}${range('iq-moore-step','邻居检查序号',0,100,1,0)}</div>${buttons('iq-moore',[['prev','上一次检查'],['next','下一次检查'],['point','走到下一个命中'],['end','查看结束'],['clear','清空网格'],['send','送入下方链码实验']])}<div class="inquiry-grid" id="iq-moore-grid" style="--grid-n:12" aria-label="12×12 可编辑二值区域"></div>${info('iq-moore-info')}<div class="calc" id="iq-moore-codes"></div><p class="note">追踪按行扫描遇到的第一个 8 连通分量的外边界（内部孔洞不单独追踪）。图像外视为背景；8 方向码约定 0 向右、2 向上，屏幕行坐标向下递增。</p>`;
 let a=Q.boundaryPreset('concave'),trace;function update(){trace=Q.traceBoundary(a,12,12);const slider=g(r,'iq-moore-step');slider.max=Math.max(0,trace.events.length-1);slider.value=Math.min(+slider.value,+slider.max);ranges(r);const step=+slider.value,e=trace.events[step],cc=X.components(a,12,12,8),at=(i,p)=>p&&i%12===p[0]&&Math.floor(i/12)===p[1];
  grid(r,'iq-moore-grid',a,12,i=>`background:${a[i]?'#315b5c':'#f3f4ed'};color:${a[i]?'#fff':'#384744'};`+(at(i,e?.point)?'box-shadow:inset 0 0 0 3px #22b5bc;':'')+(at(i,e?.candidate)?'outline:3px solid #df8a28;outline-offset:-3px;':'')+(at(i,e?.back)?'border:2px dashed #9d4db2;':''));
  const ended=step===trace.events.length-1,reason={closed:'第一条有向边再次出现，闭合停止。',isolated:'周围八点均为背景，这是孤立像素，无方向码。',empty:'没有前景，请点击网格画出区域。','repeated-state':'遇到重复搜索状态，已停止；请检查形状。',limit:'达到步数上限，已停止。'}[trace.status];
  text(r,'iq-moore-info',e?`检查 ${step+1}/${trace.events.length}：当前点 (${e.point}) 为蓝框，回溯点 (${e.back}) 为紫虚框，候选 (${e.candidate}) 为橙框${e.inside?'':'，位于图外'}。${e.hit?'命中前景，方向码 '+e.direction:'背景，继续顺时针检查'}。${e.closing?'这是从起点通向原第二点的同一条有向边，不重复追加链码。':''}${ended?reason:''} 当前共 ${cc.count} 个前景分量。`:reason);
  const visible=e?e.codes.concat(e.hit&&!e.closing?[e.direction]:[]):[];text(r,'iq-moore-codes','截至当前检查生成的链码：'+(visible.join('')||'空')+'。网格点击可切换 0／1；修改后从第一步重新开始。');g(r,'iq-moore-prev').disabled=step===0;g(r,'iq-moore-next').disabled=ended||!e;g(r,'iq-moore-point').disabled=ended||!e;g(r,'iq-moore-send').disabled=!(ended&&trace.status==='closed'&&trace.codes.length);done(r,{step,status:trace.status,events:trace.events.length,codes:visible,completeCodes:ended?trace.codes:[],components:cc.count});}
 g(r,'iq-moore-grid').onclick=e=>{const b=e.target.closest('[data-cell]');if(b){a[+b.dataset.cell]^=1;g(r,'iq-moore-step').value=0;update();}};g(r,'iq-moore-shape').addEventListener('change',()=>{a=Q.boundaryPreset(value(r,'iq-moore-shape'));g(r,'iq-moore-step').value=0;});
 for(const [id,d] of [['prev',-1],['next',1]])g(r,'iq-moore-'+id).onclick=()=>{g(r,'iq-moore-step').value=num(r,'iq-moore-step')+d;update();};g(r,'iq-moore-point').onclick=()=>{let i=num(r,'iq-moore-step')+1;while(i<trace.events.length-1&&!trace.events[i].hit)i++;g(r,'iq-moore-step').value=i;update();};g(r,'iq-moore-end').onclick=()=>{g(r,'iq-moore-step').value=trace.events.length-1;update();};g(r,'iq-moore-clear').onclick=()=>{a.fill(0);g(r,'iq-moore-step').value=0;update();};g(r,'iq-moore-send').onclick=async()=>{const target=document.getElementById('chain-lab');target.dataset.inquiryCodes=trace.codes.join('');await initializers['chain-lab'](target);target.scrollIntoView({block:'start',behavior:'smooth'});};onControls(r,update);update();
});
extend('harris-lab','harris','探究：移动窗口，哪里容易重新定位？','比较平坦区、直边和角点。沿边移动与跨边移动的误差有什么差异？再把窗口移到真实建筑图像上。',async r=>{
 r.innerHTML=`<div class="controls">${select('iq-harris-source','观察位置',[['flat','平坦区'],['edge','竖直边缘'],['corner','角点'],['photo','真实建筑：点击选点']],'edge')}${range('iq-harris-radius','窗口半径',2,5,1,3)}${range('iq-harris-dx','横向位移 Δx（像素）',-2.5,2.5,.25,0)}${range('iq-harris-dy','纵向位移 Δy（像素）',-2.5,2.5,.25,1)}</div><div class="image-triple">${figure('iq-harris-input','场景与原窗口')}${figure('iq-harris-before','移动前窗口')}${figure('iq-harris-after','移动后窗口：双线性取样')}</div><div class="image-pair">${figure('iq-harris-exact','直接平方差 E：点击选择位移')}${figure('iq-harris-approx','二次近似：与左图共用色标')}</div>${info('iq-harris-info')}<p class="note">为使结构张量二次近似与直接平移平方差保持完全一致的量纲口径，本探究统一采用中心差分（除以 2）、均匀盒式窗口平均与双线性亚像素重采样。</p>`;
 const photo=await imageData('C10-1-046-00',128);let im,point=[16,16],lastSource='',cacheKey='',maps;
 function update(){const source=value(r,'iq-harris-source'),radius=num(r,'iq-harris-radius');if(source!==lastSource){lastSource=source;point=source==='photo'?[Math.floor(photo.w/2),Math.floor(photo.h/2)]:[16,16];}
  im=source==='photo'?photo:{w:33,h:33,gray:Float64Array.from({length:33*33},(_,i)=>{const x=i%33,y=Math.floor(i/33),sx=(1+Math.tanh((x-16)/2))/2,sy=(1+Math.tanh((y-16)/2))/2;return source==='flat'?100:40+150*(source==='edge'?sx:sx*sy);})};point=point.map((v,i)=>C.clamp(v,radius+4,(i?im.h:im.w)-radius-5));
  const dx=num(r,'iq-harris-dx'),dy=num(r,'iq-harris-dy'),args=[im.gray,im.w,im.h,...point,radius],res=Q.harrisPatch(...args,dx,dy),key=[source,...point,radius].join(':');
  if(key!==cacheKey){cacheKey=key;const exact=[],approx=[];for(let y=0;y<21;y++)for(let x=0;x<21;x++){const z=Q.harrisPatch(...args,(x-10)/4,(y-10)/4);exact.push(z.error);approx.push(z.approx);}maps={exact,approx,max:Math.max(...exact,...approx,1e-12)};}
  paint(g(r,'iq-harris-input'),im.gray,im.w,im.h);const ctx=g(r,'iq-harris-input').getContext('2d');ctx.strokeStyle='#d88125';ctx.lineWidth=1;ctx.strokeRect(point[0]-radius-.5,point[1]-radius-.5,2*radius+1,2*radius+1);paint(g(r,'iq-harris-before'),res.before,2*radius+1,2*radius+1);paint(g(r,'iq-harris-after'),res.after,2*radius+1,2*radius+1);
  function heat(id,a){const rgba=[];for(const v of a){const t=C.clamp(v/maps.max,0,1);rgba.push(25+230*t,65+130*t,95-50*t,255);}paint(g(r,id),rgba,21,21,null,true);const c=g(r,id).getContext('2d');c.strokeStyle='#fff';c.lineWidth=.3;c.strokeRect((dx+2.5)*4-.45,(dy+2.5)*4-.45,.9,.9);}heat('iq-harris-exact',maps.exact);heat('iq-harris-approx',maps.approx);
  text(r,'iq-harris-info',`窗口中心 (${point})，位移 (${dx},${dy})。直接平均平方差 E=${fmt(res.error,3)}；二次近似=${fmt(res.approx,3)}；λ₁=${fmt(res.lambda1,3)}，λ₂=${fmt(res.lambda2,3)}。热图横轴 Δx、纵轴 Δy（向下增加），均为 −2.5 至 2.5，中心是零位移；共同色标从深蓝 0 到黄色 ${fmt(maps.max,2)}。沿直边移动时误差较小，跨边明显增大；较大位移下近似与直接误差可以分离。`);done(r,{source,point,dx,dy,error:res.error,approx:res.approx,lambda1:res.lambda1,lambda2:res.lambda2});
 }
 pixelClick(g(r,'iq-harris-input'),{get w(){return im.w;},get h(){return im.h;}},(x,y)=>{if(value(r,'iq-harris-source')==='photo'){point=[x,y];update();}});pixelClick(g(r,'iq-harris-exact'),{w:21,h:21},(x,y)=>{g(r,'iq-harris-dx').value=(x-10)/4;g(r,'iq-harris-dy').value=(y-10)/4;ranges(r);update();});onControls(r,update);update();
});
};
