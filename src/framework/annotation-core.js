/* Annotation offsets use UTF-16 code units in canonical text; formulas are atomic. */
(() => {
'use strict';
const skip='button,input,textarea,select,script,style,template,.quiz-feedback,.lab-mount,.exercise-answer,.exercise-hint,.fig-source-link';
function point(node,offset){const r=document.createRange();r.setStart(node,offset);r.collapse(true);return r;}
function compare(a,ao,b,bo){return point(a,ao).compareBoundaryPoints(Range.START_TO_START,point(b,bo));}
function bounds(node){const r=document.createRange();r.selectNode(node);return r;}
function overlap(a,b){return compare(a.endContainer,a.endOffset,b.startContainer,b.startOffset)>0&&compare(a.startContainer,a.startOffset,b.endContainer,b.endOffset)<0;}
function model(el){
 const kind=el.dataset.blockKind||(['FIGURE','TABLE','PRE'].includes(el.tagName)?'object':'text');
 let text='',units=[];
 function push(value,node,start,end,atomic){const from=text.length;text+=value;units.push({from,to:text.length,node,start,end,atomic});}
 function walk(node){
  if(node.nodeType===3){for(let i=0;i<node.data.length;i++){const c=/\s/.test(node.data[i])?' ':node.data[i];if(c===' '&&text.endsWith(' '))continue;push(c,node,i,i+1,false);}return;}
  if(node.nodeType!==1||node.matches(skip))return;
  if(node.matches('.katex')){const tex=node.querySelector('annotation[encoding="application/x-tex"]');push('$'+(tex?tex.textContent:node.textContent).trim()+'$',node,0,0,true);return;}
  if(node.tagName==='BR'){push(' ',node,0,0,true);return;}
  for(const child of node.childNodes)walk(child);
 }
 if(el.matches('.lab,.quiz,.exercise')){const head=el.querySelector('h3');text=head?head.textContent.trim():el.id;}
 else if(el.matches('.code-card')){const head=el.querySelector('.code-card-title');text=head?head.textContent.trim():el.dataset.blockId;}
 else walk(el);
 return {el,id:el.dataset.blockId,kind,text,units};
}
function models(root){return [...root.querySelectorAll('[data-block-id]')].filter(el=>!el.parentElement.closest('[data-block-id]')&&!el.closest('template,.course-grid')).map(model);}
function unitRange(u){if(u.atomic)return bounds(u.node);const r=document.createRange();r.setStart(u.node,u.start);r.setEnd(u.node,u.end);return r;}
function rangeFor(m,start,end){
 if(m.kind!=='text')return bounds(m.el);
 const a=m.units.find(u=>u.to>start),b=[...m.units].reverse().find(u=>u.from<end);if(!a||!b)return null;
 const ar=unitRange(a),br=unitRange(b),r=document.createRange();r.setStart(ar.startContainer,ar.startOffset);r.setEnd(br.endContainer,br.endOffset);return r;
}
function segment(m,start=0,end=m.text.length){return {block_id:m.id,kind:m.kind,start,end,exact:m.text.slice(start,end),prefix:m.text.slice(Math.max(0,start-40),start),suffix:m.text.slice(end,end+40)};}
function capture(range,blocks){
 const segments=[];
 for(const m of blocks){if(!overlap(range,bounds(m.el)))continue;
  if(m.kind!=='text'){if(m.text.trim())segments.push(segment(m));continue;}
  const used=m.units.filter(u=>overlap(range,unitRange(u)));if(!used.length)continue;
  let start=used[0].from,end=used[used.length-1].to;
  while(start<end&&/\s/.test(m.text[start]))start++;while(end>start&&/\s/.test(m.text[end-1]))end--;
  if(end>start)segments.push(segment(m,start,end));
 }
 return segments;
}
function locateSegment(s,m){
 if(!m||m.kind!==s.kind)return null;
 if(s.kind!=='text')return m.text===s.exact?{range:m.el?bounds(m.el):null,start:0,end:m.text.length,moved:false}:null;
 const hits=[];let from=0;
 while(from<=m.text.length){const at=m.text.indexOf(s.exact,from);if(at<0)break;hits.push(at);from=at+1;}
 let found=hits;
 if(hits.length>1){
  if(!s.prefix&&!s.suffix)return null;
  found=hits.filter(at=>(!s.prefix||m.text.slice(Math.max(0,at-s.prefix.length),at)===s.prefix)&&(!s.suffix||m.text.slice(at+s.exact.length,at+s.exact.length+s.suffix.length)===s.suffix));
 }
 if(found.length!==1)return null;
 const start=found[0],end=start+s.exact.length;
 return {range:m.el?rangeFor(m,start,end):null,start,end,moved:start!==s.start};
}
function locate(target,blocks){
 const byId=new Map(blocks.map(m=>[m.id,m]));const parts=target.segments.map(s=>locateSegment(s,byId.get(s.block_id)));
 if(parts.some(p=>!p))return {status:'missing',parts:[]};
 return {status:parts.some(p=>p.moved)?'moved':'exact',parts};
}
window.AnnotationCore={model,models,capture,segment,locate,locateSegment,rangeFor,overlap};
})();
