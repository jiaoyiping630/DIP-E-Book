(() => {
'use strict';
const C=BookCore,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const state={page:'intro',generation:0,ready:false},cache=new Map();
const LANG_STORAGE_KEY='dip-code-lang';
let prefLang='matlab',modalCodeId=null,modalLang='matlab';
try{const saved=localStorage.getItem(LANG_STORAGE_KEY);if(saved==='matlab'||saved==='python')prefLang=saved;}catch{}

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=3)=>Number.isInteger(v)?String(v):v.toFixed(d).replace(/0+$/,'').replace(/\.$/,'');

function math(root){if(window.renderMathInElement)renderMathInElement(root,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:false,strict:'ignore'});}

// 零依赖单遍词法语法着色（避免转置符号 Sx' 与字符串引号混淆，绝不破坏原始文本）
const MATLAB_TOKEN_RE=/([A-Za-z_]\w*'+|[)\].]+'+)|(%[^\n]*)|('[^'\n]*'|"[^"\n]*")|\b(function|return|for|while|if|elseif|else|end|switch|case|otherwise|break|continue|clear|clc|close|global|true|false)\b|\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?j?)\b/g;
const PYTHON_TOKEN_RE=/(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(import|from|as|def|return|for|in|while|if|elif|else|with|try|except|finally|class|lambda|and|or|not|is|None|True|False|pass|break|continue)\b|\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?j?)\b/g;

function highlightLine(line,lang){
 const re=lang==='python'?PYTHON_TOKEN_RE:MATLAB_TOKEN_RE;
 re.lastIndex=0;
 let out='',last=0,m;
 while((m=re.exec(line))!==null){
  if(m.index>last)out+=escape(line.slice(last,m.index));
  if(lang==='python'){
   const [,com,str,kw,numTok]=m;
   if(com)out+=`<span class="tok-com">${escape(com)}</span>`;
   else if(str)out+=`<span class="tok-str">${escape(str)}</span>`;
   else if(kw)out+=`<span class="tok-kw">${escape(kw)}</span>`;
   else if(numTok)out+=`<span class="tok-num">${escape(numTok)}</span>`;
   else out+=escape(m[0]);
  }else{
   const [,tr,com,str,kw,numTok]=m;
   if(tr)out+=escape(tr);
   else if(com)out+=`<span class="tok-com">${escape(com)}</span>`;
   else if(str)out+=`<span class="tok-str">${escape(str)}</span>`;
   else if(kw)out+=`<span class="tok-kw">${escape(kw)}</span>`;
   else if(numTok)out+=`<span class="tok-num">${escape(numTok)}</span>`;
   else out+=escape(m[0]);
  }
  last=re.lastIndex;
 }
 if(last<line.length)out+=escape(line.slice(last));
 return out;
}

function highlightCode(code,lang,withLines=false){
 const lines=String(code||'').replace(/\r\n/g,'\n').split('\n');
 if(!withLines)return lines.map(l=>highlightLine(l,lang)).join('\n');
 return lines.map(l=>`<span class="code-line">${highlightLine(l,lang)||' '}</span>`).join('');
}

async function copyText(text,button,defaultLabel){
 try{
  await navigator.clipboard.writeText(text);
  button.textContent='已复制 ✓';
  setTimeout(()=>{button.textContent=defaultLabel;},1600);
 }catch{
  toast('浏览器限制剪贴板访问，请按 Ctrl+C 复制');
 }
}

function resolveLang(spec,desired=prefLang){
 if(!spec)return 'matlab';
 if(spec[desired])return desired;
 return spec.matlab?'matlab':'python';
}

function syncCodeCards(root=document){
 const reg=window.BOOK_CODE_EXAMPLES;
 if(!reg)return;
 $$('[data-code-example]',root).forEach(card=>{
  const id=card.dataset.codeExample,spec=reg.get(id);
  if(!spec)return;
  const lang=resolveLang(spec,prefLang),cur=spec[lang];
  if(!cur)return;
  $$('[data-code-lang]',card).forEach(btn=>{
   const active=btn.dataset.codeLang===lang;
   btn.classList.toggle('active',active);
   btn.setAttribute('aria-pressed',String(active));
  });
  const pre=$('[data-key-pre]',card);
  if(pre)pre.innerHTML=highlightCode(cur.key,lang,false);
  const noteEl=$('[data-key-note]',card);
  if(noteEl){
   noteEl.innerHTML=cur.note||'';
   noteEl.hidden=!cur.note;
   if(cur.note)math(noteEl);
  }
  const fullBtn=$('[data-open-full]',card);
  if(fullBtn)fullBtn.hidden=!cur.full;
 });
}

function setPreferredLang(lang){
 if(lang!=='matlab'&&lang!=='python')return;
 prefLang=lang;
 try{localStorage.setItem(LANG_STORAGE_KEY,lang);}catch{}
 syncCodeCards(document);
 if(modalCodeId&&$('#code-modal')?.open){
  const spec=window.BOOK_CODE_EXAMPLES?.get(modalCodeId);
  if(spec&&spec[lang]&&spec[lang].full){modalLang=lang;renderCodeModal();}
 }
}

function renderCodeModal(){
 const spec=window.BOOK_CODE_EXAMPLES?.get(modalCodeId);
 if(!spec)return;
 if(!spec[modalLang]||!spec[modalLang].full)modalLang=spec.matlab?.full?'matlab':'python';
 const cur=spec[modalLang];
 if(!cur)return;
 const isLib=spec.kind==='library';
 const modalEl=$('#code-modal');
 if(modalEl)modalEl.classList.toggle('is-library',isLib);
 const eyebrow=$('#code-modal .code-modal-eyebrow');
 if(eyebrow)eyebrow.textContent=isLib?'库函数使用 · 完整可运行脚本':'核心代码 · 完整实验脚本模板';
 $('#code-modal-title').textContent=spec.title+'（'+(modalLang==='python'?'Python':'MATLAB')+'）';
 const bothFull=!!(spec.matlab?.full&&spec.python?.full);
 const langBox=$('#code-modal-langs');
 langBox.hidden=!bothFull;
 if(bothFull){
  langBox.innerHTML=['matlab','python'].map(l=>`<button type="button" data-modal-lang="${l}" class="${l===modalLang?'active':''}">${l==='matlab'?'MATLAB':'Python'}</button>`).join('');
  $$('[data-modal-lang]',langBox).forEach(btn=>{btn.onclick=()=>setPreferredLang(btn.dataset.modalLang);});
 }
 const envEl=$('#code-modal-env');
 envEl.textContent=cur.env||'将脚本中的输入图片路径替换为本地图片即可直接运行。';
 envEl.hidden=false;
 $('#code-modal-pre').innerHTML=highlightCode(cur.full,modalLang,true);
 $('#code-modal-download').textContent='下载 '+(modalLang==='python'?'.py':'.m')+' 脚本';
}

function openCodeModal(id){
 const spec=window.BOOK_CODE_EXAMPLES?.get(id);
 if(!spec)return;
 modalCodeId=id;
 modalLang=resolveLang(spec,prefLang);
 if(!spec[modalLang]?.full)modalLang=spec.matlab?.full?'matlab':'python';
 if(!spec[modalLang]?.full)return;
 renderCodeModal();
 $('#code-modal').showModal();
}

function openImageLightbox(src,alt,cap){
 const svgBox=$('#svg-large'),imgEl=$('#image-large');
 svgBox.hidden=true;svgBox.innerHTML='';
 imgEl.hidden=false;imgEl.src=src;imgEl.alt=alt||cap;
 $('#image-caption').textContent=cap;
 $('#image-view').showModal();
}

function openSvgLightbox(svg,cap){
 const svgBox=$('#svg-large'),imgEl=$('#image-large');
 imgEl.hidden=true;imgEl.removeAttribute('src');
 const clone=svg.cloneNode(true);
 clone.removeAttribute('style');
 svgBox.innerHTML='';
 svgBox.appendChild(clone);
 svgBox.hidden=false;
 $('#image-caption').textContent=cap;
 $('#image-view').showModal();
}

function hydrate(root){
 $$('img[data-asset]',root).forEach(img=>{
  const a=BOOK_ASSETS[img.dataset.asset];
  if(a){
   const fc=img.closest('figure')?.querySelector('figcaption');
   const cap=fc?.childNodes[0]?.textContent?.trim()||fc?.textContent?.trim()||img.alt||a.label;
   img.src=a.src;img.title=cap+'（点击放大）';img.tabIndex=0;img.setAttribute('role','button');
   img.onclick=()=>openImageLightbox(a.src,img.alt||cap,cap);
   img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click();}};
   if(a.sourceUrl&&fc&&!fc.querySelector('.fig-source-link')){
    const link=document.createElement('a');
    link.className='fig-source-link';
    link.href=a.sourceUrl;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.textContent=a.sourceName?`图源：${a.sourceName} ↗`:'原始图源 ↗';
    link.title='在新标签页打开原始图像来源页面';
    fc.append(link);
   }
  }
 });
 $$('.reading-figure svg,.curve-card svg',root).forEach(svg=>{
  if(svg.dataset.zoomBound)return;
  svg.dataset.zoomBound='true';
  const cap=svg.closest('figure')?.querySelector('figcaption')?.textContent?.trim()||svg.getAttribute('aria-label')||'矢量示意图';
  svg.tabIndex=0;svg.setAttribute('role','button');
  svg.onclick=()=>openSvgLightbox(svg,cap);
  svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSvgLightbox(svg,cap);}};
 });
 $$('[data-code-example]',root).forEach(card=>{
  const id=card.dataset.codeExample;
  $$('[data-code-lang]',card).forEach(btn=>{btn.onclick=()=>setPreferredLang(btn.dataset.codeLang);});
  const copyBtn=$('[data-copy-key]',card);
  if(copyBtn)copyBtn.onclick=()=>{
   const spec=window.BOOK_CODE_EXAMPLES?.get(id);
   const lang=resolveLang(spec,prefLang);
   if(spec&&spec[lang])copyText(spec[lang].key,copyBtn,'复制');
  };
  const openBtn=$('[data-open-full]',card);
  if(openBtn)openBtn.onclick=()=>openCodeModal(id);
 });
 syncCodeCards(root);
 $$('[data-copy-code]',root).forEach(button=>{
  button.onclick=async()=>{
   const source=button.closest('.detail-body')?.querySelector('[data-code-source]');
   if(source)copyText(source.textContent,button,'复制代码');
  };
 });
 math(root);
}

function bindExercises(root){
 $$('[data-exercise]',root).forEach(sec=>{
  const hintBtn=$('[data-toggle-hint]',sec),hintBox=$('.exercise-hint',sec);
  if(hintBtn&&hintBox){
   hintBtn.onclick=()=>{
    const show=hintBox.hidden;
    hintBox.hidden=!show;
    hintBtn.setAttribute('aria-expanded',String(show));
    hintBtn.textContent=show?'收起提示':'查看提示';
   };
  }
  const ansBtn=$('[data-toggle-answer]',sec),ansBox=$('.exercise-answer',sec);
  if(ansBtn&&ansBox){
   ansBtn.onclick=()=>{
    const show=ansBox.hidden;
    ansBox.hidden=!show;
    ansBtn.setAttribute('aria-expanded',String(show));
    ansBtn.textContent=show?'收起参考答案':'显示参考答案';
   };
  }
 });
}

function toast(text){const el=$('#toast');el.textContent=text;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',2400);}
function imageData(key,max=420){const id=key+'-'+max;if(cache.has(id))return cache.get(id);const promise=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const factor=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*factor)),h=Math.max(1,Math.round(img.naturalHeight*factor));const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);const rgb=ctx.getImageData(0,0,w,h).data;const gray=new Float64Array(w*h);for(let i=0;i<gray.length;i++)gray[i]=C.byte(.299*rgb[i*4]+.587*rgb[i*4+1]+.114*rgb[i*4+2]);resolve({w,h,gray,rgb,key,label:BOOK_ASSETS[key].label,native:[img.naturalWidth,img.naturalHeight]});};img.onerror=()=>reject(Error('原图未能载入：'+key));img.src=BOOK_ASSETS[key].src;});cache.set(id,promise);return promise;}
function paint(canvas,values,w,h,mark=null,rgb=false){canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');const im=ctx.createImageData(w,h);for(let i=0;i<w*h;i++){if(rgb){im.data[i*4]=C.byte(values[i*4]);im.data[i*4+1]=C.byte(values[i*4+1]);im.data[i*4+2]=C.byte(values[i*4+2]);}else im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=C.byte(values[i]);im.data[i*4+3]=255;}ctx.putImageData(im,0,0);if(mark){ctx.strokeStyle='#f2a15e';ctx.lineWidth=Math.max(1,w/220);if(mark.row!==undefined){ctx.beginPath();ctx.moveTo(0,mark.row+.5);ctx.lineTo(w,mark.row+.5);ctx.stroke();}else{ctx.strokeRect(mark.x-4,mark.y-4,9,9);}}}
function pixelClick(canvas,im,fn){canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/im.w,r.height/im.h),ox=(r.width-scale*im.w)/2,oy=(r.height-scale*im.h)/2;const x=C.clamp(Math.floor((e.clientX-r.left-ox)/scale),0,im.w-1),y=C.clamp(Math.floor((e.clientY-r.top-oy)/scale),0,im.h-1);fn(x,y);};}
function chart(canvas,series,{bars=false,max=null,min=null,selected=-1,xEnd=null}={}){const w=600,h=190;canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),left=44,right=18,top=18,bottom=29,W=w-left-right,H=h-top-bottom;ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,w,h);const all=series.flatMap(s=>Array.from(s.values));let hi=max??Math.max(1,...all),lo=min??Math.min(0,...all);if(hi===lo)hi=lo+1;const Y=v=>top+H*(hi-v)/(hi-lo);ctx.font='11px Segoe UI';ctx.fillStyle='#75867d';ctx.strokeStyle='#dce4dc';ctx.lineWidth=1;for(let j=0;j<3;j++){let val=lo+(hi-lo)*j/2,y=Y(val);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke();ctx.fillText(Math.abs(val)>=100?Math.round(val):fmt(val,2),3,y+4);}const n=series[0].values.length;ctx.fillText('0',left,h-8);ctx.fillText(String(xEnd??n-1),w-right-22,h-8);for(let j=0;j<series.length;j++){const s=series[j],color=s.color||['#267b70','#bb754c','#939f89'][j];ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;const vals=s.values;if(bars){const bw=W/vals.length;for(let i=0;i<vals.length;i++){ctx.globalAlpha=selected<0||selected===i? .88:.35;const y=Y(vals[i]),zero=Y(0);ctx.fillRect(left+i*bw+(j?bw*.3:0),Math.min(y,zero),Math.max(.6,bw*(series.length>1?.6:.82)),Math.max(0.4,Math.abs(zero-y)));}ctx.globalAlpha=1;}else{ctx.beginPath();vals.forEach((v,i)=>{const x=left+W*i/Math.max(1,n-1);i?ctx.lineTo(x,Y(v)):ctx.moveTo(x,Y(v));});ctx.stroke();}if(s.label){ctx.font='10px Segoe UI';ctx.fillStyle=color;ctx.fillText(s.label,left+160*j,12);}}if(selected>=0&&!bars){let x=left+W*selected/Math.max(1,n-1);ctx.strokeStyle='#b97443';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,top+H);ctx.stroke();ctx.setLineDash([]);}}
const select=(id,label,options,value)=>`<div class="control"><label for="${id}">${label}</label><select id="${id}">${options.map(([v,t])=>`<option value="${v}" ${v===String(value)?'selected':''}>${t}</option>`).join('')}</select></div>`;
const range=(id,label,min,max,step,value)=>`<div class="control" data-control="${id}"><label for="${id}">${label}<output id="${id}-value">${value}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
const figure=(id,title,note='')=>`<figure class="figure-stage"><span class="figure-label">${title}</span><canvas id="${id}" aria-label="${title}" role="img"></canvas><figcaption>${note}</figcaption></figure>`;
const plot=(id,title)=>`<div><div class="plot-title">${title}</div><canvas class="plot" id="${id}" role="img" aria-label="${title}"></canvas></div>`;
const credit=()=>'';
function ranges(root){$$('input[type=range]',root).forEach(input=>{const out=$('#'+input.id+'-value',root);if(out)out.textContent=input.value;});}
function onControls(root,fn){$$('input[type=range]',root).forEach(el=>el.addEventListener('input',()=>{ranges(root);fn();}));$$('select',root).forEach(el=>el.addEventListener('change',fn));}
const g=(root,id)=>$('#'+id,root),value=(root,id)=>g(root,id).value,num=(root,id)=>Number(value(root,id));
function mount(section,html){const el=$('.lab-mount',section);el.innerHTML=html;return el;}
const initializers={};
if(window.registerSpatialLabs)window.registerSpatialLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges,$,$$});
if(window.registerCourseLabs)window.registerCourseLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerProjectionLab)window.registerProjectionLab({initializers,mount,select,range,plot,chart,g,num,value,ranges});
if(window.registerSpectrumLabs)window.registerSpectrumLabs({initializers});
if(window.registerRevisionLabs)window.registerRevisionLabs({initializers,C,imageData,paint,pixelClick,select,range,figure,credit,mount,onControls,g,value,num,ranges});
if(window.registerInquiryLabs)window.registerInquiryLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerTransformsCompressionLabs)window.registerTransformsCompressionLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerStructureRevisionLabs)window.registerStructureRevisionLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerFeaturesCvLabs)window.registerFeaturesCvLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerStereoMotionLabs)window.registerStereoMotionLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});
if(window.registerDetectionPathologyLabs)window.registerDetectionPathologyLabs({initializers,C,imageData,paint,pixelClick,chart,select,range,figure,plot,credit,mount,onControls,g,value,num,fmt,ranges});

const PAGE_ALIASES={'ch3-intro':'intro','ch3-1-intro':'intro','ch3-2-intro':'intro','ch4-1-intro':'ch4-intro','ch4-2-intro':'ch4-intro','ch10-1-intro':'ch10-intro','ch10-2-intro':'ch10-intro','ch10-3-intro':'ch10-intro','rcnn-yolo-task-heads':'rcnn-two-stage-evolution','ch11-intro':'ch11-1-intro','ch11-2-intro':'ch11-1-intro','ch11-3-intro':'ch11-1-intro','ch11-4-intro':'ch11-1-intro'};
const searchText=new Map(BOOK_PAGES.map(p=>[p.id,(p.title+' '+(p.navTitle||'')+' '+p.body().replace(/<[^>]+>/g,' ')).toLowerCase()]));
function renderNav(){
 const q=($('#book-search').value||'').trim().toLowerCase();
 const cur=BOOK_PAGES.find(p=>p.id===state.page);
 const link=(p,cls='')=>`<a href="#${p.id}" data-page="${p.id}"${cls?` class="${cls}"`:''}><span class="num">${p.num}</span><span>${p.navTitle||p.title}</span></a>`;
 let found=0;
 const tree=window.COURSE_TREE||COURSE_CHAPTERS;
 $('#navigation').innerHTML=link(BOOK_PAGES[0])+tree.map(c=>{
  if(c.subchapters&&c.subchapters.length){
   const introPages=BOOK_PAGES.filter(p=>p.chapter===c.id&&(!q||searchText.get(p.id).includes(q)));
   const subHtml=c.subchapters.map(sc=>{
    const sp=BOOK_PAGES.filter(p=>p.chapter===sc.id&&(!q||searchText.get(p.id).includes(q)));
    found+=sp.length;
    if(!sp.length)return '';
    const subOpen=q||cur?.chapter===sc.id;
    return `<details class="nav-subchapter" ${subOpen?'open':''}><summary>${'第'+sc.id+'章　'+sc.title}</summary><div class="nav-sublist">${sp.map(p=>link(p)).join('')}</div></details>`;
   }).filter(Boolean).join('');
   found+=introPages.length;
   if(!introPages.length&&!subHtml)return '';
   const topOpen=q||cur?.rootChapter===c.id;
   return `<details class="nav-chapter is-branched" ${topOpen?'open':''}><summary>${'第'+c.id+'章　'+c.title}</summary><div class="nav-branch-body">${introPages.map(p=>link(p,'nav-intro-link')).join('')}${subHtml}</div></details>`;
  }
  const pages=BOOK_PAGES.filter(p=>p.chapter===c.id&&(!q||searchText.get(p.id).includes(q)));
  found+=pages.length;
  if(!pages.length)return '';
  const topOpen=q||cur?.rootChapter===c.id||cur?.chapter===c.id;
  return `<details class="nav-chapter" ${topOpen?'open':''}><summary>${'第'+c.id+'章　'+c.title}</summary>${pages.map(p=>link(p,String(p.num).endsWith('.0')?'nav-intro-link':'')).join('')}</details>`;
 }).join('')+(q&&!found?'<p class="nav-empty">没有匹配的小节。</p>':'');
 $$('#navigation a').forEach(el=>{const active=el.dataset.page===state.page;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');});
}
function bindQuizzes(root){$$('[data-quiz]',root).forEach(section=>{const answer=Number(section.dataset.answer),explain=$('template',section).innerHTML;$$('[data-choice]',section).forEach(button=>button.onclick=()=>{const correct=Number(button.dataset.choice)===answer,out=$('.quiz-feedback',section);out.innerHTML=(correct?'判断正确。':'再想一想。')+explain;out.className='quiz-feedback visible'+(correct?'':' wrong');$$('button',section).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));math(out);});});}

async function renderPage(){
 const gen=++state.generation;state.ready=false;
 const rawId=location.hash.slice(1)||'course',id=PAGE_ALIASES[rawId]||rawId,page=BOOK_PAGES.find(p=>p.id===id)||BOOK_PAGES[0],i=BOOK_PAGES.indexOf(page);
 state.page=page.id;document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded','false');
 $('#breadcrumb').textContent=page.title;document.title=page.title+' · 数字图像处理';
 $$('nav a').forEach(el=>{const active=el.dataset.page===page.id;el.classList.toggle('active',active);if(active){el.setAttribute('aria-current','page');for(let d=el.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;}else el.removeAttribute('aria-current');});
 const main=$('#main');
 main.innerHTML=(page.id==='course'?'':`<div class="page-header"><div class="eyebrow">${page.group} · ${page.num}</div><h1>${page.title}</h1><div class="source-line"><span>${page.source}</span></div></div>`)+page.body()+`<div class="page-turn">${i>0?`<a href="#${BOOK_PAGES[i-1].id}"><small>← 上一节</small><strong>${BOOK_PAGES[i-1].title}</strong></a>`:'<span></span>'}${i<BOOK_PAGES.length-1?`<a href="#${BOOK_PAGES[i+1].id}"><small>下一节 →</small><strong>${BOOK_PAGES[i+1].title}</strong></a>`:''}</div>`;
 hydrate(main);bindQuizzes(main);bindExercises(main);window.scrollTo({top:0,behavior:'instant'});
 const sections=$$('.lab',main);
 await Promise.all(sections.map(async section=>{try{await initializers[section.id](section);math(section);const btn=$('[data-reset]',section);btn.onclick=async()=>{try{delete section.dataset.inquiryCodes;await initializers[section.id](section);math(section);}catch(e){toast(e.message);}};}catch(e){$('.lab-mount',section).innerHTML=`<div class="status-error" role="alert">${escape(e.message)}</div>`;console.error(e);}}));
 if(gen===state.generation){state.ready=true;document.body.dataset.ready='true';window.dispatchEvent(new Event('book:rendered'));}
}

renderNav();window.addEventListener('hashchange',renderPage);
$('#menu').onclick=()=>{const open=document.body.classList.toggle('menu-open');$('#menu').setAttribute('aria-expanded',String(open));};
$('#shade').onclick=()=>{document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded','false');};
$('#font-size').onclick=()=>{document.body.classList.toggle('bigtype');toast(document.body.classList.contains('bigtype')?'已切换为较大正文字号':'已恢复默认字号');};
$('#print').onclick=()=>window.print();$('#print').title='打印当前小节和当前实验状态，可在浏览器中另存为 PDF';
if(window.BOOK_META&&BOOK_META.offlineDownloadUrl){const dl=document.createElement('a');dl.className='top-download-link';dl.href=BOOK_META.offlineDownloadUrl;dl.download='数字图像处理-交互教材.html';dl.textContent='下载离线版';dl.title='下载单文件完全离线版 HTML（本地双击即可离线阅读与实验）';$('#print').before(dl);}

let opened=[],exerciseOpened=[];
window.addEventListener('beforeprint',()=>{
 opened=$$('details').map(el=>[el,el.open]);opened.forEach(([el])=>el.open=true);
 exerciseOpened=$$('.exercise-answer').map(el=>[el,el.hidden]);exerciseOpened.forEach(([el])=>el.hidden=false);
 $$('.print-parameters').forEach(el=>el.remove());
 $$('.lab').forEach(section=>{
  const parameters=$$('input:not([type=button]),select',section).filter(el=>!el.closest('[hidden]')).map(el=>{
   const label=el.id?$('label[for="'+el.id+'"]',section):null;
   const copy=label?label.cloneNode(true):null;if(copy)$$('output',copy).forEach(x=>x.remove());
   const name=copy?copy.textContent.trim():el.getAttribute('aria-label')||el.id||'输入';
   const val=el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.type==='checkbox'?(el.checked?'选中':'未选中'):el.value;
   return name+'：'+val;
  });
  if(parameters.length){const note=document.createElement('p');note.className='print-parameters';note.textContent='当前参数　'+parameters.join('；');$('.lab-head',section).after(note);}
 });
 $$('[data-quiz]').forEach(el=>{const out=$('.quiz-feedback',el);if(!out.textContent){out.innerHTML='参考解析：'+$('template',el).innerHTML;out.dataset.printAdded='true';math(out);}});
});
window.addEventListener('afterprint',()=>{
 opened.forEach(([el,open])=>el.open=open);
 exerciseOpened.forEach(([el,hid])=>el.hidden=hid);
 $$('[data-print-added]').forEach(el=>{el.innerHTML='';delete el.dataset.printAdded;});
 $$('.print-parameters').forEach(el=>el.remove());
});

$('#book-search').oninput=renderNav;
$('#image-close').onclick=()=>$('#image-view').close();
$('#image-view').onclick=e=>{if(e.target===$('#image-view'))$('#image-view').close();};
if($('#code-modal')){
 $('#code-modal-close').onclick=()=>$('#code-modal').close();
 $('#code-modal').onclick=e=>{if(e.target===$('#code-modal'))$('#code-modal').close();};
 $('#code-modal-copy').onclick=()=>{
  const spec=window.BOOK_CODE_EXAMPLES?.get(modalCodeId),cur=spec?.[modalLang];
  if(cur)copyText(cur.full,$('#code-modal-copy'),'复制完整代码');
 };
 $('#code-modal-download').onclick=()=>{
  const spec=window.BOOK_CODE_EXAMPLES?.get(modalCodeId),cur=spec?.[modalLang];
  if(!cur)return;
  const mime=modalLang==='python'?'text/x-python;charset=utf-8':'text/plain;charset=utf-8';
  const blob=new Blob([cur.full+'\n'],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=cur.filename||(modalLang==='python'?'demo_script.py':'demo_script.m');a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
}
window.BookApp={state,renderPage,imageData,initializers,openCodeModal,setPreferredLang};
renderPage();
})();
