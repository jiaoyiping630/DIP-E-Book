'use strict';
window.registerProjectionLab=function(A){
const {initializers,mount,select,range,plot,chart,g,num,value,ranges}=A,P=DFTProjection;
const f=(v,d=5)=>Math.abs(v)<.5*10**(-d)?'0':Number(v.toFixed(d)).toString();
const complex=(re,im)=>f(re)+(im<-.000005?' − ':' + ')+f(Math.abs(im))+'j';
 const productArea=(canvas,values,selected,min=-3.5,max=3.5)=>{const w=600,h=190,left=44,right=18,top=18,bottom=29,W=w-left-right,H=h-top-bottom,Y=v=>top+H*(max-v)/(max-min),ctx=canvas.getContext('2d');canvas.width=w;canvas.height=h;ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#dce4dc';ctx.beginPath();ctx.moveTo(left,Y(0));ctx.lineTo(w-right,Y(0));ctx.stroke();ctx.fillStyle='#75867d';ctx.font='11px Segoe UI';ctx.fillText('0',left,h-8);ctx.fillText(String(values.length-1),w-right-22,h-8);ctx.fillText('x[n] × 基函数',left+145,12);ctx.beginPath();values.forEach((v,i)=>{const x=left+W*i/Math.max(1,values.length-1),y=Y(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.lineTo(left+W,Y(0));ctx.lineTo(left,Y(0));ctx.closePath();ctx.fillStyle='#acd6c788';ctx.fill();ctx.strokeStyle='#267b70';ctx.lineWidth=2;ctx.beginPath();values.forEach((v,i)=>{const x=left+W*i/Math.max(1,values.length-1),y=Y(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();if(selected>=0){const x=left+W*selected/Math.max(1,values.length-1);ctx.strokeStyle='#b97443';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,top+H);ctx.stroke();ctx.setLineDash([]);}};
initializers['projection-lab']=async section=>{
 const root=mount(section,`<p class="note">序列长度 N = 100（n = 0, …, 99，不重复采样周期末端）。</p>
 <div class="plots">${plot('proj-components','三个分量：横轴 n，纵轴信号值')}${plot('proj-signal','合成信号 x[n]：三个分量逐点相加')}</div>
 <div class="controls">${select('proj-k','频率索引 k',Array.from({length:100},(_,k)=>[String(k),k+(k===2?' · 第一个分量':k===4?' · 第二个分量':k===5?' · 第三个分量':k===0?' · 直流':k>50?' · 负频率':'')]),'2')}${select('proj-branch','投影分支',[['cos','余弦：DFT 实部'],['sin','负正弦：DFT 虚部']],'cos')}${range('proj-count','累计进度（已加入项数）',0,100,1,0)}</div>
 <div class="projection-shortcuts no-print" aria-label="常用频率">查看频率 <button data-pk="2">k=2</button><button data-pk="4">k=4</button><button data-pk="5">k=5</button><button data-pk="3">k=3（无此分量）</button><button data-pk="98">k=98（共轭）</button></div>
 <div class="step-controls projection-buttons"><button id="proj-prev">上一步</button><button id="proj-next" class="primary">计算基函数</button><button id="proj-next-sample">算完本项</button><button id="proj-all">完成 100 项</button><button id="proj-start">从第 0 项开始</button></div>
 <p id="proj-status" class="result-strip" aria-live="polite"></p>
 <div class="projection-steps" id="proj-steps"></div>
 <div class="plots">${plot('proj-basis','当前频率的基函数：横轴 n')}${plot('proj-products','逐点乘积：横轴 n，正负项带符号累加')}</div>
 <div class="plots">${plot('proj-prefix','累计和：横轴已加入项数 m，S₀=0')}<div id="proj-contributions" class="projection-contributions"></div></div>
 <div id="proj-result" class="result-strip" aria-live="polite"></div>
 <details class="projection-ledger"><summary>查看全部 100 项的数值明细</summary><p>点击样本编号可回到该项的第一步。表格保留完整数值供核对；上方步骤区按顺序展开。</p><div class="data-wrap projection-scroll"><table class="data-table"><thead><tr><th>n</th><th>x[n]</th><th id="proj-basis-head">基函数</th><th>乘积</th><th>Sₙ₊₁</th></tr></thead><tbody id="proj-rows"></tbody></table></div></details>
 <details><summary>查看完整 DFT、三个分量系数与重建</summary><p>以下各数值，均由原始信号向各频率的余弦基或正弦基做投影（相乘相加）得到。其中实部由余弦基上的投影计算，虚部由负正弦基上的投影计算。按本教材的正变换定义，DFT 系数本身不再除以 N；若要恢复原始实余弦或正弦的振幅，则使用 2/N（本例 N=100，即除以 50），直流和 Nyquist 项使用 1/N。点击谱柱或表中频率可重新逐项计算。</p><div class="plots">${plot('proj-real-spectrum','完整 DFT 实部：横轴 k')}${plot('proj-imag-spectrum','完整 DFT 虚部：横轴 k')}</div><div id="proj-full"></div></details>
 <p class="note">界面显示值保留至多 5 位小数；累加使用未舍入双精度浮点数值，约 10⁻¹² 量级的残差属于浮点舍入误差。</p>`);
 let q=399,k=2,branch='cos',data=P.projection(k,branch);
 const frequencyButton=document.createElement('button');frequencyButton.type='button';frequencyButton.dataset.frequency='true';frequencyButton.className='primary';frequencyButton.textContent='计算当前频率点';root.querySelector('.projection-buttons').prepend(frequencyButton);
 const nextFrequencyButton=document.createElement('button');nextFrequencyButton.type='button';nextFrequencyButton.dataset.frequency='true';nextFrequencyButton.textContent='计算下一个频率点';root.querySelector('.projection-buttons').prepend(nextFrequencyButton);
 const countControl=g(root,'proj-count')?.closest('.control');if(countControl)countControl.hidden=true;
 for(const id of ['proj-prev','proj-next','proj-next-sample','proj-all','proj-start']){const el=g(root,id);if(el)el.hidden=true;}
 g(root,'proj-steps').hidden=true;g(root,'proj-contributions').hidden=true;g(root,'proj-basis').closest('.plots').hidden=true;g(root,'proj-prefix').closest('.plots').hidden=true;root.querySelector('.projection-ledger').hidden=true;root.querySelectorAll('.projection-buttons button:not([data-frequency])').forEach(el=>el.hidden=true);
 function choose(nextK){g(root,'proj-k').value=nextK;k=Number(nextK);q=399;data=P.projection(k,branch);update();}
 function update(){
  const {n,stage,count}=P.step(q),b=data.basis[n],product=data.products[n],previous=data.prefix[n],sum=data.prefix[count],angle=2*Math.PI*k*n/P.N;
  const basisName=branch==='cos'?'cos':'−sin',part=branch==='cos'?'实部':'虚部';
  g(root,'proj-count').value=count;ranges(root);
  g(root,'proj-status').textContent=`k=${k}，${part}；当前 n=${n}（第 ${n+1}/100 项），步骤 ${stage+1}/4。已加入 ${count} 项，当前累计和 S${count}=${f(sum)}。`;
  const items=[
   ['读取信号值',`分量 1：cos(2π×2×${n}/100+π/3) = ${f(P.components[0][n])}<br>分量 2：2sin(2π×4×${n}/100) = ${f(P.components[1][n])}<br>分量 3：0.5cos(2π×5×${n}/100) = ${f(P.components[2][n])}<br>x[${n}]=${f(P.components[0][n])} + (${f(P.components[1][n])}) + (${f(P.components[2][n])}) = <strong>${f(P.signal[n])}</strong>`,`在同一个采样位置求值，再将三个分量相加。`],
   ['计算基函数',`θ=2π×${k}×${n}/100=${f(angle)} rad<br>${basisName}(θ)=<strong>${f(b)}</strong>`,`k 指定在 100 个采样间隔内的周期数。`],
   ['逐点相乘',`${f(P.signal[n])} × (${f(b)}) = <strong>${f(product)}</strong>`,`保留乘积的正负号。`],
   ['加入累计和',`S${n+1} = S${n} + 本项乘积<br>= ${f(previous)} + (${f(product)}) = <strong>${f(data.prefix[n+1])}</strong>`,n===99?'100 项已加完，这是该频率的'+part+'。':'算完后继续处理下一个样本。']
  ];
  g(root,'proj-steps').innerHTML=items.map(([title,body,note],i)=>`<div class="projection-step ${i===stage?'current':''} ${i>stage?'pending':''}"><h4>${i+1}. ${title}</h4>${i<=stage?`<div class="calc">${body}</div><p>${note}</p>`:'<p>点击“下一步”展开计算。</p>'}</div>`).join('');
  g(root,'proj-prev').disabled=q===0;g(root,'proj-next').disabled=q===399;
  g(root,'proj-next').textContent=['下一步：算基函数','下一步：算乘积','下一步：加入累计和','下一步：读取下个样本'][stage];
  g(root,'proj-next-sample').disabled=q===399;g(root,'proj-all').disabled=q===399;
  chart(g(root,'proj-components'),P.components.map((c,i)=>({values:c,label:['分量 1','分量 2','分量 3'][i]})),{selected:n,min:-2.1,max:2.1});
  chart(g(root,'proj-signal'),[{values:P.signal,label:'合成 x[n]'}],{selected:n,min:-3.5,max:3.5});
  chart(g(root,'proj-basis'),[{values:data.basis,label:basisName+'(2πkn/100)'}],{selected:n,min:-1,max:1});
  productArea(g(root,'proj-products'),data.products,n);
  // A fixed 0..100 horizontal axis prevents the partial sum from appearing complete.
  const cv=g(root,'proj-prefix');chart(cv,[{values:data.prefix,label:'完整累计轨迹（灰色）',color:'#b6beb7'}],{selected:count});
  const ctx=cv.getContext('2d'),hi=Math.max(1,...data.prefix),lo=Math.min(0,...data.prefix),Y=v=>18+143*(hi-v)/(hi-lo);
  ctx.strokeStyle='#267b70';ctx.lineWidth=3;ctx.beginPath();for(let m=0;m<=count;m++){const x=44+538*m/100;m?ctx.lineTo(x,Y(data.prefix[m])):ctx.moveTo(x,Y(data.prefix[m]));}ctx.stroke();ctx.fillStyle='#267b70';ctx.beginPath();ctx.arc(44+538*count/100,Y(sum),4,0,Math.PI*2);ctx.fill();
  g(root,'proj-contributions').innerHTML='<h4>各分量对当前累计和的贡献</h4>'+table('dynamic-projection-lab-1',['分量','已累加 '+count+' 项','完整 100 项'],data.componentPrefix.map((p,i)=>['分量 '+(i+1),f(p[count]),f(p[100])]))+'<p>不同频率的贡献在完整求和时抵消；只加部分样本通常还不为零。绿色曲线标出当前进度，灰色曲线供比较完整的累加过程。</p>';
  g(root,'proj-result').textContent=count===100?`完整${part} = ${f(sum)}。该频率的完整 DFT：X[${k}] = ${complex(P.spectrum[k].re,P.spectrum[k].im)}。切换投影分支可逐项计算另一部分。`:`目前只加了 ${count} 项，S${count}=${f(sum)} 是部分和。继续加入剩余 ${100-count} 项，才得到 X[${k}] 的${part}。`;
  g(root,'proj-basis-head').textContent=basisName+'(2πkn/100)';
  g(root,'proj-rows').innerHTML=Array.from({length:100},(_,i)=>`<tr class="${i===n?'projection-row-current':''}"><td><button data-pn="${i}" aria-label="查看样本 ${i}">${i}</button></td><td>${f(P.signal[i])}</td><td>${f(data.basis[i])}</td><td>${f(data.products[i])}</td><td>${f(data.prefix[i+1])}</td></tr>`).join('');
  root.querySelectorAll('[data-pn]').forEach(el=>el.onclick=()=>{q=4*Number(el.dataset.pn);update();});
  chart(g(root,'proj-real-spectrum'),[{values:P.spectrum.map(s=>s.re),label:'Re X[k]'}],{bars:true,selected:k,min:-105,max:105});
  chart(g(root,'proj-imag-spectrum'),[{values:P.spectrum.map(s=>s.im),label:'Im X[k]'}],{bars:true,selected:k,min:-105,max:105});
  const s=P.spectrum[k],edge=k===0||k===50,amplitude=(edge?1:2)*s.mag/100;
 g(root,'proj-full').innerHTML=`<p>选中 X[${k}]=${complex(s.re,s.im)}；|X|=${f(s.mag)}，相位 ${s.phase===null?'无定义（该频率系数为零）':f(s.phase)+' rad'}。${edge?'直流/奈奎斯特项用 |X|/N，绝对系数':'共轭频率对对应的实余弦振幅 2|X|/N'}为 ${f(amplitude)}。${k>50?'该频率为负频率，与 k='+(100-k)+' 配对；重建时不能把两者的振幅再相加。':''}</p>`+
   table('dynamic-projection-lab-2',['频率 k','实部','虚部','余弦系数 aₖ=2Re/N','正弦系数 bₖ=−2Im/N'],[2,4,5,95,96,98].map(i=>[`<button data-pfull="${i}">${i}</button>`,f(P.spectrum[i].re),f(P.spectrum[i].im),i<50?f(2*P.spectrum[i].re/100):'与正频率配对',i<50?f(-2*P.spectrum[i].im/100):'与正频率配对']))+
   `<p>使用 k=2、4、5 重建：x[n] = 0.5cos(4πn/100) − (√3/2)sin(4πn/100) + 2sin(8πn/100) + 0.5cos(10πn/100)。前两项合并为 cos(4πn/100+π/3)，准确还原了合成信号中的第一个余弦分量。</p>`;
  root.querySelectorAll('[data-pfull]').forEach(el=>el.onclick=()=>choose(el.dataset.pfull));
  root.dataset.ready='true';root.dataset.result=JSON.stringify({k,branch,q,n,stage,count,sum,product,previous,total:data.total});
 }
 frequencyButton.onclick=()=>{q=399;update();};nextFrequencyButton.onclick=()=>choose((k+1)%100);
 g(root,'proj-k').onchange=()=>choose(value(root,'proj-k'));
 g(root,'proj-branch').onchange=()=>{branch=value(root,'proj-branch');q=399;data=P.projection(k,branch);update();};
 g(root,'proj-count').oninput=()=>{const count=num(root,'proj-count');q=count===0?0:4*count-1;update();};
 g(root,'proj-prev').onclick=()=>{q=Math.max(0,q-1);update();};g(root,'proj-next').onclick=()=>{q=Math.min(399,q+1);update();};
 g(root,'proj-next-sample').onclick=()=>{q=Math.min(399,q%4===3?q+4:Math.floor(q/4)*4+3);update();};
 g(root,'proj-all').onclick=()=>{q=399;update();};g(root,'proj-start').onclick=()=>{q=0;update();};
 root.querySelectorAll('[data-pk]').forEach(el=>el.onclick=()=>choose(el.dataset.pk));
 for(const id of ['proj-real-spectrum','proj-imag-spectrum'])g(root,id).onclick=e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width;if(x>=44&&x<582)choose(Math.min(99,Math.floor((x-44)*100/538)));};
 update();
};
};
