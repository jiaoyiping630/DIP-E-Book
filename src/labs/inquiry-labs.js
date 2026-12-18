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
extend('noise-lab','roi','探究：取样区域怎样影响噪声估计？','先把框放在左侧平坦区，再移到两个灰度块的交界或右侧纹理。先判断估计是否可靠，再揭示真值。',r=>{
 const scene=Q.roiScene();let reveal=false,drag=false;
 r.innerHTML=`<div class="controls">${range('iq-roi-sigma','加入噪声的标准差',0,30,1,12)}${range('iq-roi-size','取样框边长',8,28,2,16)}${range('iq-roi-x','取样中心列',0,95,1,16)}${range('iq-roi-y','取样中心行',0,63,1,32)}</div>${buttons('iq-roi',[['flat','平坦区'],['edge','跨边缘'],['texture','纹理区'],['reveal','揭示真值']])}<div class="image-pair">${figure('iq-roi-in','含噪图：点击或拖动取样框')}${figure('iq-roi-crop','当前取样区域')}</div>${plot('iq-roi-hist','区域观测灰度直方图：箱宽 4，频数')}${info('iq-roi-info')}<div id="iq-roi-truth" class="calc" hidden></div><p class="note">96×64 合成场景包含两块常量平坦区与右侧条纹纹理区，叠加固定随机种子的零均值高斯噪声；方差以样本数 N 作分母并在未截断浮点值上统计。</p>`;
 function update(){const sigma=num(r,'iq-roi-sigma'),a=Q.noisy(scene.values,sigma),args=[scene.w,scene.h,num(r,'iq-roi-x'),num(r,'iq-roi-y'),num(r,'iq-roi-size')],roi=Q.roi(a,...args),clean=Q.roi(scene.values,...args),noise=roi.values.map((v,i)=>v-clean.values[i]),bins=new Array(96).fill(0);for(const v of roi.values)bins[C.clamp(Math.floor((v+64)/4),0,95)]++;paint(g(r,'iq-roi-in'),a,scene.w,scene.h);const ctx=g(r,'iq-roi-in').getContext('2d');ctx.strokeStyle='#ffad42';ctx.lineWidth=1;ctx.strokeRect(roi.x+.5,roi.y+.5,roi.size-1,roi.size-1);paint(g(r,'iq-roi-crop'),roi.values,roi.size,roi.size);chart(g(r,'iq-roi-hist'),[{values:bins,label:'箱号 j：[-64+4j, -60+4j)'}],{bars:true});text(r,'iq-roi-info',`取样左上 (${roi.x},${roi.y})，共 ${roi.values.length} 点；观测均值 ${fmt(roi.mean,2)}，估计方差 ${fmt(roi.variance,2)}，估计标准差 ${fmt(Math.sqrt(roi.variance),2)}。区域若包含真实结构，这些变化也会计入估计。直方图两端箱包含超出 [-64,320) 的值。`);g(r,'iq-roi-truth').hidden=!reveal;text(r,'iq-roi-truth',`生成模型方差 σ²=${sigma*sigma}；当前有限样本噪声方差 ${fmt(Q.stats(noise).variance,2)}；取样区原图方差 ${fmt(clean.variance,2)}。有限样本交叉项不必为零，所以观测方差不一定恰好是后两者相加。小区域还会带来抽样波动。`);done(r,{variance:roi.variance,cleanVariance:clean.variance,noiseVariance:Q.stats(noise).variance,modelVariance:sigma*sigma,x:roi.x,y:roi.y,size:roi.size,reveal});}
 for(const [key,x] of [['flat',16],['edge',32],['texture',80]])g(r,'iq-roi-'+key).onclick=()=>{g(r,'iq-roi-x').value=x;ranges(r);update();};g(r,'iq-roi-reveal').onclick=()=>{reveal=!reveal;text(r,'iq-roi-reveal',reveal?'隐藏真值':'揭示真值');update();};
 const cv=g(r,'iq-roi-in');function point(e){const b=cv.getBoundingClientRect();g(r,'iq-roi-x').value=C.clamp(Math.floor((e.clientX-b.left)*scene.w/b.width),0,95);g(r,'iq-roi-y').value=C.clamp(Math.floor((e.clientY-b.top)*scene.h/b.height),0,63);ranges(r);update();}cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);point(e);};cv.onpointermove=e=>{if(drag)point(e);};cv.onpointerup=cv.onpointercancel=()=>{drag=false;};onControls(r,update);update();
});
extend('hsv-lab','selective','探究：只调整选中的颜色','先比较整体调整与局部调整。点击天空选色，再缩小容差，观察树叶和建筑的遮罩权重。',async r=>{
 r.innerHTML=`<div class="controls">${select('iq-color-source','输入图',[['sky','蓝天与建筑照片'],['ring','合成色相环与灰色条']],'sky')}${range('iq-color-target','目标色相（度）',0,359,1,210)}${range('iq-color-width','色相容差（度）',5,90,1,35)}${range('iq-color-mins','最低饱和度',0,.5,.02,.1)}${range('iq-color-h','色相变化（度）',-90,90,1,0)}${range('iq-color-s','饱和度倍率',0,2,.05,1.5)}${range('iq-color-v','明度倍率',.5,1.5,.05,1)}</div><div class="image-pair">${figure('iq-color-in','原图：点击选取颜色')}${figure('iq-color-mask','软遮罩：黑 0，白 1')}</div><div class="image-pair">${figure('iq-color-global','对全图作相同调整')}${figure('iq-color-local','按遮罩混合的局部调整')}</div>${info('iq-color-info')}<p id="iq-color-note" class="note"></p>`;
 const photo=await imageData('iq-sky',260),w=240,h=120,ring={w,h,rgb:new Uint8ClampedArray(w*h*4)};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,rgb=y>85?[150,150,150]:X.hsvToRgb(x/w,.8,.85);ring.rgb.set([...rgb,255],p);}let im=photo,selected=0;
 function update(){im=value(r,'iq-color-source')==='sky'?photo:ring;selected=Math.min(selected,im.w*im.h-1);const res=Q.selectiveColor(im.rgb,{target:num(r,'iq-color-target')/360,width:num(r,'iq-color-width')/360,minS:num(r,'iq-color-mins'),hue:num(r,'iq-color-h')/360,saturation:num(r,'iq-color-s'),brightness:num(r,'iq-color-v')});paint(g(r,'iq-color-in'),im.rgb,im.w,im.h,null,true);paint(g(r,'iq-color-mask'),binary(res.mask),im.w,im.h);paint(g(r,'iq-color-global'),res.global,im.w,im.h,null,true);paint(g(r,'iq-color-local'),res.values,im.w,im.h,null,true);const hsv=X.rgbToHsv(...im.rgb.slice(selected*4,selected*4+3));text(r,'iq-color-info',`最近点 (列${selected%im.w},行${Math.floor(selected/im.w)})：H ${hsv[1]<1e-8?'无定义':fmt(hsv[0]*360,1)+'°'}，S ${fmt(hsv[1],3)}；遮罩权重 ${fmt(res.mask[selected],3)}。色相距离绕圆周取较短方向；低饱和度与近黑区域减弱选择。调整后的 S、V 限定在 [0,1]，全图 ${res.limited} 个像素触及上限；局部结果按 RGB 权重混合。`);text(r,'iq-color-note',im===photo?'基于色相圆周距离与最低饱和度门限生成软遮罩，实现特定色域的局部平滑调整。':'合成色相条覆盖 0°–360°，下方灰条的色相无定义；目标设为 0° 时，左右两端红色区域同时被选中。');done(r,{source:value(r,'iq-color-source'),selected,weight:res.mask[selected],target:num(r,'iq-color-target'),maskSum:res.mask.reduce((s,v)=>s+v,0),signature:res.values.reduce((s,v,i)=>s+v*(i%7+1),0)});}
 pixelClick(g(r,'iq-color-in'),{get w(){return im.w;},get h(){return im.h;}},(x,y)=>{selected=y*im.w+x;const [h,s]=X.rgbToHsv(...im.rgb.slice(selected*4,selected*4+3));if(s>=.02)g(r,'iq-color-target').value=Math.round(h*360)%360;ranges(r);update();});onControls(r,update);update();
});
initializers['adaptive-median-lab']=section=>{
 const r=mount(section,`<div class="controls">${select('iq-am-preset','局部案例',[['grow','中位数仍为极值：扩大窗口'],['keep','中心正常：保留'],['replace','中心极值：替换'],['limit','达到上限：全零窗口']],'grow')}${select('iq-am-brush','点击网格写入',[['0','0'],['80','80'],['120','120'],['160','160'],['255','255']],'255')}${range('iq-am-max','最大窗口边长',3,7,2,7)}${range('iq-am-step','判断步骤',0,5,1,0)}</div>${buttons('iq-am',[['prev','上一步'],['next','下一步']])}<div class="inquiry-grid" id="iq-am-grid" style="--grid-n:9" aria-label="9×9 可编辑灰度网格，固定判断中心行4列4"></div>${info('iq-am-info')}<p class="inquiry-note">橙框是当前窗口，蓝框是中心像素。阶段 A 判断中位数；阶段 B 判断中心值。网格可编辑，判断中心固定为 (列4,行4)。</p><details class="inquiry" open><summary>把判断用于整幅含噪图</summary><div class="controls">${range('iq-am-density','椒盐替换概率',0,.8,.05,.45)}</div><div class="image-triple">${figure('iq-am-noisy','固定种子的含噪图')}${figure('iq-am-fixed','固定 3×3 中值')}${figure('iq-am-adaptive','自适应中值')}</div>${info('iq-am-full')}<p class="note">合成测试图包含方块、单像素细亮线与平坦背景（真值灰度为 70 与 170，椒盐噪点替换为 0 或 255）；边界采用重复端点扩展。</p></details>`);
 let a=Q.medianPreset('grow'),lastKey='';const w=48,h=48,truth=Float64Array.from({length:w*h},(_,i)=>{const x=i%w,y=Math.floor(i/w);return (x>12&&x<35&&y>10&&y<37)||x===6?170:70;});
 function update(){const max=num(r,'iq-am-max'),res=Q.adaptiveAt(a,9,9,4,4,max),slider=g(r,'iq-am-step');slider.max=res.trace.length-1;slider.value=Math.min(+slider.value,res.trace.length-1);ranges(r);const step=+slider.value,t=res.trace[step],radius=(t.size-1)/2;
  grid(r,'iq-am-grid',a,9,i=>{const x=i%9,y=Math.floor(i/9),within=Math.abs(x-4)<=radius&&Math.abs(y-4)<=radius;return (within?'outline:1px solid #c56e27;outline-offset:-2px;':'opacity:.5;')+(i===40?'box-shadow:inset 0 0 0 3px #16858a;':'');});
  const verdict=t.stage==='A'?(t.pass?'中位数位于两端之间，下一步检查中心像素。':t.size<max?'中位数仍在极值处，扩大窗口。':`达到最大尺寸，输出当前中位数 ${t.median}。`):(t.pass?`中心值在两端之间，保留 ${t.center}。`:`中心值位于极值，替换为中位数 ${t.median}。`);
  text(r,'iq-am-info',`步骤 ${step+1}/${res.trace.length}：阶段 ${t.stage}，窗口 ${t.size}×${t.size}。最小值 ${t.min}，中位数 ${t.median}，最大值 ${t.max}，中心值 ${t.center}。不等式 ${t.stage==='A'?`${t.min} < ${t.median} < ${t.max}`:`${t.min} < ${t.center} < ${t.max}`} ${t.pass?'成立':'不成立'}；${verdict}`);
  g(r,'iq-am-prev').disabled=step===0;g(r,'iq-am-next').disabled=step===res.trace.length-1;
  const key=max+':'+num(r,'iq-am-density');if(key!==lastKey){lastKey=key;const noisy=X.noise(truth,'saltpepper',num(r,'iq-am-density'),19),fixed=C.smooth(noisy,w,h,'median',3),adaptive=Q.adaptiveMedian(noisy,w,h,max);paint(g(r,'iq-am-noisy'),noisy,w,h);paint(g(r,'iq-am-fixed'),fixed,w,h);paint(g(r,'iq-am-adaptive'),adaptive,w,h);text(r,'iq-am-full',`最大窗口 ${max}×${max}；固定 3×3 中值 RMSE = ${fmt(S.errors(truth,fixed).rmse,2)}，自适应中值 RMSE = ${fmt(S.errors(truth,adaptive).rmse,2)}。可同时对比左侧单像素亮线与高密度噪点区的保留效果。`);}
  done(r,{step,stage:t.stage,size:t.size,pass:t.pass,output:res.output,trace:res.trace.map(v=>({stage:v.stage,size:v.size,pass:v.pass})),density:num(r,'iq-am-density')});
 }
 g(r,'iq-am-grid').onclick=e=>{const b=e.target.closest('[data-cell]');if(b){a[+b.dataset.cell]=num(r,'iq-am-brush');g(r,'iq-am-step').value=0;update();}};
 g(r,'iq-am-preset').addEventListener('change',()=>{a=Q.medianPreset(value(r,'iq-am-preset'));g(r,'iq-am-step').value=0;});
 for(const [id,d] of [['prev',-1],['next',1]])g(r,'iq-am-'+id).onclick=()=>{g(r,'iq-am-step').value=num(r,'iq-am-step')+d;update();};onControls(r,update);update();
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
 const r=mount(section,`<div class="controls">${range('iq-log-sigma','高斯平滑尺度 σ（像素）',.8,4,.2,1.6)}${range('iq-log-th','跨零差值门限（占峰值比例）',0,.35,.01,.08)}</div><div class="image-triple">${figure('iq-log-input','建筑灰度原图')}${figure('iq-log-response','平滑后拉普拉斯响应（中灰=0，白正黑负）')}${figure('iq-log-strong','门限筛选后的零交叉边缘')}</div>${info('iq-log-info')}`),im=await imageData('C10-1-046-00',220);
 let cachedSig=-1,cachedLog=null,peak=1;
 function update(){
  const sig=num(r,'iq-log-sigma'),thRatio=num(r,'iq-log-th');
  if(sig!==cachedSig){cachedSig=sig;cachedLog=Q.logDog(im.gray,im.w,im.h,sig,1.2).log;peak=cachedLog.reduce((m,v)=>Math.max(m,Math.abs(v)),0)||1;}
  const threshold=peak*thRatio,cross=Q.crossings(cachedLog,im.w,im.h,threshold);
  const edges=thRatio===0?cross.all:cross.strong;
  const count=edges.reduce((s,v)=>s+v,0);
  paint(g(r,'iq-log-input'),im.gray,im.w,im.h);
  paint(g(r,'iq-log-response'),Float64Array.from(cachedLog,v=>128+127*v/peak),im.w,im.h);
  paint(g(r,'iq-log-strong'),binary(edges),im.w,im.h);
  text(r,'iq-log-info',`σ = ${sig.toFixed(1)} 像素，跨零差值门限 T = ${(thRatio*100).toFixed(0)}% × 峰值（${fmt(threshold,3)}）｜检出零交叉边缘像素 ${count} 个。${thRatio===0?'当前门限为 0，平坦天空中的微弱噪声抖动引发满屏虚假闭环；试着将门限调至 6%~12% 即可滤除。':'增大 σ 可合并屋瓦细密纹理、保留建筑主体轮廓；减小门限则放出更多弱边缘。'}`);
  done(r,{sigma:sig,thRatio,count});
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
