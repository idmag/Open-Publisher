/* Open Publisher — pointer interaction: move/resize/rotate, tools, guides, keyboard */
window.OP=window.OP||{};
(function(OP){
"use strict";
const $=OP.$,$$=OP.$$;
OP.Int={drag:null,lastSavedEditId:null};
/* ---------- selection helpers ---------- */
OP.locate=id=>{
  const doc=OP.S.doc;
  for(let i=0;i<doc.pages.length;i++){const o=doc.pages[i].objects.find(x=>x.id===id);if(o)return{obj:o,arr:doc.pages[i].objects,pageIdx:i,master:null};}
  for(const m of doc.masters){const o=m.objects.find(x=>x.id===id);if(o)return{obj:o,arr:m.objects,pageIdx:OP.S.pageIdx,master:m};}
  return null;
};
OP.clearSelection=()=>{OP.S.selIds=new Set();};
OP.selectObject=(id,opts={})=>{
  if(!id){if(!opts.additive)OP.clearSelection();return;}
  if(opts.additive){OP.S.selIds.has(id)?OP.S.selIds.delete(id):OP.S.selIds.add(id);}
  else OP.S.selIds=new Set([id]);
  const loc=OP.locate(id);
  if(loc){OP.S.pageIdx=loc.master?OP.S.pageIdx:loc.pageIdx;}
  OP.onSelectionChanged&&OP.onSelectionChanged();
};
OP.getSelectedObjects=()=>{
  const out=[]; OP.S.selIds.forEach(id=>{const l=OP.locate(id);if(l)out.push(l.obj);});
  return out;
};
OP.expandGroups=ids=>{
  const set=new Set(ids); const doc=OP.S.doc;
  const containers=[...doc.pages.map(p=>p.objects),...doc.masters.map(m=>m.objects)];
  containers.forEach(arr=>{const groups=new Set(arr.filter(o=>set.has(o.id)&&o.groupId).map(o=>o.groupId));
    arr.forEach(o=>{if(o.groupId&&groups.has(o.groupId))set.add(o.id);});});
  return set;
};
OP.onSelectionChanged=()=>{
  const objs=OP.getSelectedObjects(); const first=objs[0];
  /* contextual ribbon tabs */
  const showFor=(tab,types)=>{const el=$(`.rtab[data-tab="${tab}"]`);if(el)el.style.display=types.includes(first?.type)?'block':'none';};
  showFor('textbox',['textbox']); showFor('picture',['picture']); showFor('shapeformat',['shape','line']); showFor('table',['table']); showFor('chart',['chart']);
  if(first){
    const map={textbox:'textbox',picture:'picture',shape:'shapeformat',line:'shapeformat',table:'table',chart:'chart'};
    if(map[first.type]&&OP.S.activeTab!=='file')OP.activateTab&&OP.activateTab(map[first.type]);
  }
  OP.renderAll&&OP.renderAll();
};
/* ---------- history ---------- */
OP.pushHistory=()=>{
  const snap=JSON.stringify(OP.S.doc);
  const undo=OP.S.history.undo;
  if(undo.length&&undo[undo.length-1]===snap)return; /* dedupe: no-op actions cost no history */
  undo.push(snap);
  if(undo.length>40)undo.shift();
  /* keep very large documents (embedded pictures) from eating unbounded memory */
  let total=undo.reduce((a,s)=>a+s.length,0);
  while(undo.length>5&&total>30*1024*1024){total-=undo[0].length;undo.shift();}
  OP.S.history.redo=[]; OP.S.dirty=true;
};
/* Edit sessions snapshot the document at entry and only commit to history
   if the text actually changed — double-clicking a box and leaving it
   unchanged no longer burns an undo step. */
OP.beginEditBaseline=()=>{OP.S.editBaseline=JSON.stringify(OP.S.doc);};
OP.commitEditBaseline=changed=>{
  const base=OP.S.editBaseline; OP.S.editBaseline=null;
  if(changed&&base){
    const undo=OP.S.history.undo;
    if(!undo.length||undo[undo.length-1]!==base){undo.push(base);if(undo.length>40)undo.shift();}
    OP.S.history.redo=[]; OP.S.dirty=true;
  }
};
OP.undo=()=>{if(!OP.S.history.undo.length)return;OP.S.history.redo.push(JSON.stringify(OP.S.doc));OP.S.doc=JSON.parse(OP.S.history.undo.pop());OP.S.selIds=new Set();OP.S.editingId=null;OP.S.dirty=true;OP.renderAll();OP.toast('Undo');};
OP.redo=()=>{if(!OP.S.history.redo.length)return;OP.S.history.undo.push(JSON.stringify(OP.S.doc));OP.S.doc=JSON.parse(OP.S.history.redo.pop());OP.S.selIds=new Set();OP.S.editingId=null;OP.S.dirty=true;OP.renderAll();OP.toast('Redo');};
/* ---------- editing ---------- */
OP.saveEditing=()=>{
  if(!OP.S.editingId)return;
  const id=OP.S.editingId; OP.S.editingId=null;
  const el=$(`#pages .obj[data-oid="${CSS.escape(id)}"] .objtxt[contenteditable="true"]`)||$(`#pages .obj[data-oid="${CSS.escape(id)}"] .objtxt`);
  const loc=OP.locate(id);
  if(el&&loc){const before=loc.obj._editBefore; if(el.innerHTML!==before){loc.obj.html=el.innerHTML; OP.S.dirty=true; OP.commitEditBaseline(true);} else OP.commitEditBaseline(false);}
  else OP.commitEditBaseline(false);
  if(loc)delete loc.obj._editBefore;
};
OP.enterTextEdit=id=>{
  const loc=OP.locate(id); if(!loc||loc.obj.locked)return;
  let target=loc.obj;
  /* linked flow chunk: edit the source box */
  if(OP._flows&&OP._flows.visited.has(id)&&target.linkPrev){
    let guard=0,cur=target; while(cur.linkPrev&&guard++<50){const p=OP.locate(cur.linkPrev); if(!p)break; cur=p.obj;}
    target=cur; id=cur.id;
  }
  OP.beginEditBaseline();
  target._editBefore=target.html;
  OP.S.editingId=id; OP.S.selIds=new Set([id]);
  OP.renderAll();
  requestAnimationFrame(()=>{
    const el=$(`#pages .obj[data-oid="${CSS.escape(id)}"] .objtxt`);
    if(el){el.setAttribute('contenteditable','true');el.setAttribute('spellcheck',OP.S.spellcheck?'true':'false');el.focus();
      try{const range=document.createRange();range.selectNodeContents(el);range.collapse(false);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);}catch(e){}
    }
  });
};
OP.enterShapeTextEdit=id=>{
  const loc=OP.locate(id); if(!loc||loc.obj.locked)return;
  OP.beginEditBaseline(); loc.obj._editBefore=loc.obj.html;
  OP.S.editingId=id; OP.S.selIds=new Set([id]); OP.renderAll();
  requestAnimationFrame(()=>{
    const el=$(`#pages .obj[data-oid="${CSS.escape(id)}"] .objtxt`); if(!el)return;
    el.setAttribute('contenteditable','true');el.focus();
    try{const range=document.createRange();range.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);}catch(e){}
    el.addEventListener('blur',()=>{const changed=el.innerHTML!==loc.obj._editBefore; if(changed)loc.obj.html=el.innerHTML; delete loc.obj._editBefore; OP.commitEditBaseline(changed); OP.S.editingId=null;OP.renderAll();},{once:true});
  });
};
OP.enterCellEdit=(objId,r,c)=>{
  const loc=OP.locate(objId); if(!loc)return;
  OP.beginEditBaseline(); const cellBefore=loc.obj.cells[r]&&loc.obj.cells[r][c]?loc.obj.cells[r][c].html:''; OP.S.selCell={objId,r,c}; OP.S.editingId=objId; OP.S.selIds=new Set([objId]);
  OP.renderAll();
  requestAnimationFrame(()=>{
    const td=$(`#pages .obj[data-oid="${CSS.escape(objId)}"] td[data-r="${r}"][data-c="${c}"] .cellTxt`);
    if(!td)return; td.setAttribute('contenteditable','true');td.setAttribute('spellcheck',OP.S.spellcheck?'true':'false');td.focus();
    try{const range=document.createRange();range.selectNodeContents(td);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);}catch(e){}
    td.addEventListener('blur',()=>{
      const cell=loc.obj.cells[r]&&loc.obj.cells[r][c]; const changed=!!cell&&td.innerHTML!==cellBefore;
      if(cell&&changed)cell.html=td.innerHTML;
      OP.commitEditBaseline(changed);
      OP.S.editingId=null; if(changed)OP.S.dirty=true; OP.renderAll();
    },{once:true});
  });
};
/* ---------- coordinate helpers ---------- */
function pageElOf(el){return el.closest?el.closest('.page'):null;}
function inchesFromClient(pageEl,cx,cy){
  const doc=OP.S.doc,dims=OP.pageDims(doc); const r=pageEl.getBoundingClientRect();
  return{x:(cx-r.left)/r.width*dims.w, y:(cy-r.top)/r.height*dims.h, rect:r};
}
function snapVal(v,candidates,threshold=0.09){
  if(!OP.S.snapOn())return{v,snappedTo:null};
  let best=null,bd=1e9;
  candidates.forEach(c=>{const d=Math.abs(c-v);if(d<bd){bd=d;best=c;}});
  if(best!==null&&bd<=threshold)return{v:best,snappedTo:best};
  return{v,snappedTo:null};
}
function moveCandidates(obj,arr,pageIdx){
  const doc=OP.S.doc,m=doc.pageSetup.margins,dims=OP.pageDims(doc);
  const page=doc.pages[pageIdx];
  const xs=[m.left,dims.w-m.right,dims.w/2,0,dims.w]; const ys=[m.top,dims.h-m.bottom,dims.h/2,0,dims.h];
  const g=doc.settings.gridSpacing||0.25; /* grid handled separately with rounding threshold */
  (page?arr:arr).forEach(o=>{if(o.id!==obj.id){xs.push(o.x,o.x+o.w/2,o.x+o.w);ys.push(o.y,o.y+o.h/2,o.y+o.h);}});
  if(page){(page.guidesV||[]).forEach(v=>xs.push(v));(page.guidesH||[]).forEach(v=>ys.push(v));}
  return{xs,ys,grid:g};
}
function applySnap(obj,newX,newY,arr,pageIdx){
  if(!OP.S.snapOn())return{x:newX,y:newY,sx:null,sy:null};
  const cand=moveCandidates(obj,arr,pageIdx); let sx=null,sy=null;
  const edgesX=[{off:0,val:newX},{off:obj.w/2,val:newX+obj.w/2},{off:obj.w,val:newX+obj.w}];
  for(const e of edgesX){const r=snapVal(e.val,cand.xs);if(r.snappedTo!==null){newX=r.v-e.off;sx=r.snappedTo;break;}}
  const edgesY=[{off:0,val:newY},{off:obj.h/2,val:newY+obj.h/2},{off:obj.h,val:newY+obj.h}];
  for(const e of edgesY){const r=snapVal(e.val,cand.ys);if(r.snappedTo!==null){newY=r.v-e.off;sy=r.snappedTo;break;}}
  if(sx===null)newX=Math.round(newX/cand.grid)*cand.grid;
  if(sy===null)newY=Math.round(newY/cand.grid)*cand.grid;
  return{x:newX,y:newY,sx,sy};
}
function showSnapLines(pageEl,sx,sy){
  $$('.snapLine',pageEl).forEach(e=>e.remove());
  const dims=OP.pageDims(OP.S.doc);
  if(sx!==null&&sx!==undefined){const d=document.createElement('div');d.className='snapLine guideV';d.style.left=sx+'in';d.style.background='#FF00AA';pageEl.appendChild(d);}
  if(sy!==null&&sy!==undefined){const d=document.createElement('div');d.className='snapLine guideH';d.style.top=sy+'in';d.style.background='#FF00AA';pageEl.appendChild(d);}
}
function updateObjDOM(obj){
  $$(`.obj[data-oid="${CSS.escape(obj.id)}"]`).forEach(el=>{
    el.style.left=obj.x+'in';el.style.top=obj.y+'in';el.style.width=obj.w+'in';el.style.height=obj.h+'in';el.style.transform=`rotate(${obj.rot||0}deg)`;
  });
}
/* ---------- pointer handling on pages ---------- */
function bindPages(){
  const pagesEl=$('#pages');
  pagesEl.addEventListener('pointerdown',onPointerDown);
  window.addEventListener('pointermove',onPointerMove);
  window.addEventListener('pointerup',onPointerUp);
  pagesEl.addEventListener('dblclick',onDblClick);
  pagesEl.addEventListener('focusout',e=>{
    const ed=e.target.closest&&e.target.closest('[contenteditable="true"]');
    if(!ed)return;
    const objEl=ed.closest('.obj'); if(!objEl)return;
    if(ed.classList.contains('objtxt')&&OP.S.editingId===objEl.dataset.oid){
      const loc=OP.locate(objEl.dataset.oid);
      let changed=false;
      if(loc){changed=ed.innerHTML!==loc.obj._editBefore; if(changed)loc.obj.html=ed.innerHTML; delete loc.obj._editBefore;}
      OP.commitEditBaseline(changed);
      OP.S.editingId=null; if(changed)OP.S.dirty=true;
      setTimeout(()=>{if(!OP.S.editingId)OP.renderAll();},0);
    }
  });
  /* drag & drop files */
  const scroll=$('#canvasScroll');
  scroll.addEventListener('dragover',e=>{e.preventDefault();});
  scroll.addEventListener('drop',e=>{
    e.preventDefault();
    const files=Array.from(e.dataTransfer.files||[]); if(!files.length)return;
    const pageEl=document.elementFromPoint(e.clientX,e.clientY)?.closest('.page');
    let pt=pageEl?inchesFromClient(pageEl,e.clientX,e.clientY):{x:1,y:1};
    files.forEach(f=>{
      if(f.type.startsWith('image/'))OP.insertPictureFile(f,{x:OP.clamp(pt.x,0,7),y:OP.clamp(pt.y,0,10),w:3});
      else if(/\.docx$/i.test(f.name))OP.importWordFile(f);
      else if(/\.(csv|tsv|txt)$/i.test(f.name))OP.importSpreadsheetFile(f);
      else if(/\.(opub|json)$/i.test(f.name))OP.openDocFile(f);
    });
  });
  /* ctrl+wheel zoom */
  scroll.addEventListener('wheel',e=>{
    if(e.ctrlKey){e.preventDefault();OP.setZoom(OP.S.zoom*(e.deltaY<0?1.1:0.9));}
  },{passive:false});
  bindRulers();
}
function onPointerDown(e){
  if(e.button!==0&&e.pointerType==='mouse')return;
  const objEl=e.target.closest('.obj');
  const pageEl=pageElOf(e.target)||e.target.closest('.pageWrap')?.querySelector('.page');
  if(!pageEl)return;
  const pageIdx=+pageEl.dataset.pageidx;
  /* if text editing and click outside the editing object: save & exit */
  if(OP.S.editingId&&(!objEl||objEl.dataset.oid!==OP.S.editingId)){
    const ed=$(`#pages .obj[data-oid="${CSS.escape(OP.S.editingId)}"] [contenteditable="true"]`);
    if(ed&&!ed.contains(e.target)){OP.saveEditing();OP.renderAll();}
  }
  if(e.target.closest('[contenteditable="true"]'))return; /* let text caret work */
  /* handles */
  const hnd=e.target.closest('.hnd,.rotHnd');
  const colHnd=e.target.closest('.colHnd');
  if(colHnd&&objEl){
    e.preventDefault();OP.pushHistory();
    const loc=OP.locate(objEl.dataset.oid);const pt=inchesFromClient(pageEl,e.clientX,e.clientY);
    OP.Int.drag={kind:'colresize',obj:loc.obj,col:+colHnd.dataset.col,startX:pt.x,orig:[...loc.obj.colW],pageIdx,pageEl};
    return;
  }
  if(hnd&&objEl){
    e.preventDefault();
    const loc=OP.locate(objEl.dataset.oid); if(!loc||loc.obj.locked)return;
    OP.pushHistory();
    const pt=inchesFromClient(pageEl,e.clientX,e.clientY);
    const ids=OP.expandGroups([...OP.S.selIds]);
    const members=[...ids].map(id=>OP.locate(id)?.obj).filter(Boolean);
    const bbox=members.length>1?{x:Math.min(...members.map(o=>o.x)),y:Math.min(...members.map(o=>o.y)),w:Math.max(...members.map(o=>o.x+o.w))-Math.min(...members.map(o=>o.x)),h:Math.max(...members.map(o=>o.y+o.h))-Math.min(...members.map(o=>o.y))}:null;
    const rect=pageEl.getBoundingClientRect();
    OP.Int.drag={kind:hnd.dataset.handle==='rotate'?'rotate':'resize',handle:hnd.dataset.handle,obj:loc.obj,members:selidSnapshot(members),bbox,origMembers:members.map(o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h})),startClient:{x:e.clientX,y:e.clientY},startPt:pt,pageIdx,pageEl,rect,rotOrig:loc.obj.rot||0,centerClient:{x:rect.left+(loc.obj.x+loc.obj.w/2)/OP.pageDims(OP.S.doc).w*rect.width,y:rect.top+(loc.obj.y+loc.obj.h/2)/OP.pageDims(OP.S.doc).h*rect.height}};
    return;
  }
  /* guides */
  const guideEl=e.target.closest('.guideH,.guideV');
  if(guideEl&&!e.target.closest('.obj')){
    /* guide divs live under page (not obj) */
  }
  if(guideEl&&guideEl.dataset.guide){
    e.preventDefault();OP.pushHistory();
    OP.S.pageIdx=pageIdx;
    OP.Int.drag={kind:'guide',axis:guideEl.dataset.guide,gi:+guideEl.dataset.gi,pageIdx,pageEl};
    return;
  }
  /* create-tool drag */
  if(OP.S.tool&&OP.S.tool!=='select'){
    e.preventDefault();
    const pt=inchesFromClient(pageEl,e.clientX,e.clientY);
    const ghost=document.createElement('div');ghost.className='rubber';ghost.style.borderStyle='dashed';pageEl.appendChild(ghost);
    OP.Int.drag={kind:'create',tool:OP.S.tool,startPt:pt,pageEl,pageIdx,ghost,startClient:{x:e.clientX,y:e.clientY}};
    return;
  }
  /* link-next mode */
  if(OP.S.linkingFrom&&objEl){
    e.preventDefault();
    const src=OP.locate(OP.S.linkingFrom),dst=OP.locate(objEl.dataset.oid);
    if(src&&dst&&dst.obj.type==='textbox'&&dst.obj.id!==src.obj.id){
      OP.pushHistory(); src.obj.linkNext=dst.obj.id; dst.obj.linkPrev=src.obj.id;
      OP.toast('Text boxes linked — overflow now flows into the next box.');
    }else OP.toast('Please click a text box to link to.');
    OP.S.linkingFrom=null; OP.renderAll();
    return;
  }
  if(objEl){
    const id=objEl.dataset.oid; const loc=OP.locate(id); if(!loc)return;
    OP.S.pageIdx=loc.master?OP.S.pageIdx:+objEl.dataset.page;
    if(e.shiftKey){OP.selectObject(id,{additive:true});}
    else if(!OP.S.selIds.has(id)){OP.selectObject(id,{});}
    if(loc.obj.locked)return;
    e.preventDefault();
    OP.pushHistory();
    const ids=OP.expandGroups([...OP.S.selIds]);
    const members=[...ids].map(x=>OP.locate(x)?.obj).filter(o=>o&&!o.locked);
    const pt=inchesFromClient(pageEl,e.clientX,e.clientY);
    OP.Int.drag={kind:'move',members:members.map(o=>({obj:o,x0:o.x,y0:o.y})),startPt:pt,pageIdx,pageEl,arr:loc.arr,moved:false,guideOn:OP.S.snapOn()};
    if(members.length===1&&members[0].type==='textbox')OP.showSnapLines=showSnapLines;
    return;
  }
  /* empty page: rubber band / deselect */
  if(e.target.closest('.page')){
    if(OP.S.editingMasterId)return;
    if(!e.shiftKey)OP.clearSelection();
    const pt=inchesFromClient(pageEl,e.clientX,e.clientY);
    const rb=document.createElement('div');rb.className='rubber';pageEl.appendChild(rb);
    OP.Int.drag={kind:'rubber',startPt:pt,pageEl,pageIdx,el:rb,additive:e.shiftKey,startClient:{x:e.clientX,y:e.clientY}};
    OP.renderAll();
  }
}
function selidSnapshot(members){return members.map(o=>o.id);}
function onPointerMove(e){
  const d=OP.Int.drag; if(!d)return;
  const doc=OP.S.doc,dims=OP.pageDims(doc);
  if(d.kind==='create'){
    const pt=inchesFromClient(d.pageEl,e.clientX,e.clientY);
    const x=Math.min(d.startPt.x,pt.x),y=Math.min(d.startPt.y,pt.y),w=Math.abs(pt.x-d.startPt.x),h=Math.abs(pt.y-d.startPt.y);
    d.curPt=pt; d.ghost.style.left=x+'in';d.ghost.style.top=y+'in';d.ghost.style.width=w+'in';d.ghost.style.height=h+'in';
    return;
  }
  if(d.kind==='rubber'){
    const pt=inchesFromClient(d.pageEl,e.clientX,e.clientY);d.curPt=pt;
    d.el.style.left=Math.min(d.startPt.x,pt.x)+'in';d.el.style.top=Math.min(d.startPt.y,pt.y)+'in';
    d.el.style.width=Math.abs(pt.x-d.startPt.x)+'in';d.el.style.height=Math.abs(pt.y-d.startPt.y)+'in';
    return;
  }
  if(d.kind==='guide'){
    const pt=inchesFromClient(d.pageEl,e.clientX,e.clientY);
    const page=doc.pages[d.pageIdx]; const arr=d.axis==='h'?page.guidesH:page.guidesV;
    const v=d.axis==='h'?pt.y:pt.x;
    arr[d.gi]=v;
    const gel=d.pageEl?d.pageEl.querySelector(`[data-gi="${d.gi}"][data-guide="${d.axis}"]`):$(`#pages [data-gi="${d.gi}"][data-guide="${d.axis}"]`);
    if(gel){if(d.axis==='h')gel.style.top=v+'in';else gel.style.left=v+'in';}
    d.curVal=v; return;
  }
  if(d.kind==='colresize'){
    const pt=inchesFromClient(d.pageEl||$(`#pages .page[data-pageidx="${d.pageIdx}"]`),e.clientX,e.clientY);
    const dx=pt.x-d.startX; const o=d.obj;
    const nw=OP.clamp(d.orig[d.col]+dx,0.25,o.w-0.25*(o.colW.length-1));
    o.colW[d.col]=nw; o.colW[d.col+1]=Math.max(0.25,d.orig[d.col+1]-dx);
    requestRenderSoon(); return;
  }
  if(d.kind==='rotate'){
    const ang=Math.atan2(e.clientY-d.centerClient.y,e.clientX-d.centerClient.x)*180/Math.PI;
    const startAng=Math.atan2(d.startClient.y-d.centerClient.y,d.startClient.x-d.centerClient.x)*180/Math.PI;
    let rot=d.rotOrig+(ang-startAng);
    if(e.shiftKey)rot=Math.round(rot/15)*15;
    rot=((rot+540)%360)-180;
    d.obj.rot=OP.round(rot,1); updateObjDOM(d.obj); return;
  }
  if(d.kind==='resize'){
    const pt=inchesFromClient(d.pageEl||$(`#pages .page[data-pageidx="${d.pageIdx}"]`),e.clientX,e.clientY);
    const dx=pt.x-d.startPt.x, dy=pt.y-d.startPt.y; const handle=d.handle;
    const apply=(o0,rotDeg=0)=>{
      let{x,y,w,h}={x:o0.x,y:o0.y,w:o0.w,h:o0.h};
      const th=(rotDeg||0)*Math.PI/180;
      if(Math.abs(th)>0.001){
        /* resize along the object's rotated local axes, not page axes */
        const exx=Math.cos(th),exy=Math.sin(th),eyx=-Math.sin(th),eyy=Math.cos(th);
        const projX=dx*exx+dy*exy, projY=dx*eyx+dy*eyy;
        let adjW=0,adjH=0;
        if(handle.includes('e'))adjW=projX; if(handle.includes('w'))adjW=-projX;
        if(handle.includes('s'))adjH=projY; if(handle.includes('n'))adjH=-projY;
        const nw2=Math.max(0.12,o0.w+adjW), nh2=Math.max(0.08,o0.h+adjH);
        const eW=nw2-o0.w, eH=nh2-o0.h; let sx=0,sy=0;
        if(handle.includes('w')){sx+=-exx*eW;sy+=-exy*eW;}
        if(handle.includes('n')){sx+=-eyx*eH;sy+=-eyy*eH;}
        return{x:o0.x+sx,y:o0.y+sy,w:nw2,h:nh2};
      }
      if(handle.includes('e'))w=Math.max(0.12,o0.w+dx);
      if(handle.includes('s'))h=Math.max(0.08,o0.h+dy);
      if(handle.includes('w')){const nw=Math.max(0.12,o0.w-dx);x=o0.x+(o0.w-nw);w=nw;}
      if(handle.includes('n')){const nh=Math.max(0.08,o0.h-dy);y=o0.y+(o0.h-nh);h=nh;}
      return{x,y,w,h};
    };
    if(d.members.length>1&&d.bbox){
      const o0=d.origMembers.find(m=>m.id===d.obj.id)||{x:d.bbox.x,y:d.bbox.y,w:d.bbox.w,h:d.bbox.h};
      const nb=apply({x:d.bbox.x,y:d.bbox.y,w:d.bbox.w,h:d.bbox.h});
      const sx=d.bbox.w?nb.w/d.bbox.w:1, sy=d.bbox.h?nb.h/d.bbox.h:1;
      d.origMembers.forEach(m0=>{const o=OP.locate(m0.id)?.obj;if(!o)return;
        o.x=d.bbox.x+(m0.x-d.bbox.x)*sx; o.y=d.bbox.y+(m0.y-d.bbox.y)*sy; o.w=Math.max(0.06,m0.w*sx); o.h=Math.max(0.06,m0.h*sy);
        if(o.type==='table'){const t=sx; o.colW=o.colW.map((v,i)=> (d.origMembers.find(x=>x.id===o.id)?v:v)); /* columns scale with table via % rendering */ }
        updateObjDOM(o);});
    }else{
      const m0=d.origMembers[0]; const o=d.obj; const r=apply(m0,o.rot||0);
      o.x=r.x;o.y=r.y;o.w=r.w;o.h=r.h;
      if(o.type==='table'&&handle.includes('e')||o.type==='table'&&handle.includes('w')){ /* keep colW proportional: scale all */ const f=o.w/(m0.w||o.w); if(d._lastW&&Math.abs(f-d._lastF)>0.001){} }
      if(o.type==='table'){const tot=m0.w||o.w; const ratio=o.w/tot; /* scale columns from originals stored once */ if(!d._colOrig)d._colOrig=[...o.colW]; o.colW=d._colOrig.map(v=>v*ratio); const hratio=o.h/(m0.h||o.h); if(!d._rowOrig)d._rowOrig=[...o.rowH]; o.rowH=d._rowOrig.map(v=>v*hratio);}
      updateObjDOM(o);
    }
    d.moved=true; return;
  }
  if(d.kind==='move'){
    const pt=inchesFromClient(d.pageEl,e.clientX,e.clientY);
    let dx=pt.x-d.startPt.x, dy=pt.y-d.startPt.y;
    const first=d.members[0]; if(!first)return;
    let nx=first.x0+dx, ny=first.y0+dy;
    const snapped=applySnap(first.obj,nx,ny,d.arr,d.pageIdx);
    const adx=snapped.x-first.x0, ady=snapped.y-first.y0;
    if(e.altKey){/* free move without snap grid rounding already applied via snap candidates; fine */}
    d.members.forEach(m=>{m.obj.x=m.x0+adx;m.obj.y=m.y0+ady;updateObjDOM(m.obj);});
    showSnapLines(d.pageEl,snapped.sx,snapped.sy);
    d.moved=true; d.finalPt=pt;
    /* live status */
    const st=$('#statSel'); if(st&&d.members.length===1)st.textContent=`${first.obj.name} • ${OP.fmtUnit(first.obj.x,doc.settings.unit)} × ${OP.fmtUnit(first.obj.y,doc.settings.unit)}`;
    return;
  }
  if(d.kind==='rulerGuide'){ /* handled in ruler drag below via window move inside bindRulers */ return; }
  if(d.kind==='zero'){return;}
}
let _renderQueued=false;
function requestRenderSoon(){if(_renderQueued)return;_renderQueued=true;requestAnimationFrame(()=>{_renderQueued=false;OP.renderAll();});}
function onPointerUp(e){
  const d=OP.Int.drag; if(!d)return; OP.Int.drag=null;
  const doc=OP.S.doc,dims=OP.pageDims(doc);
  if(d.kind==='create'){
    d.ghost.remove();
    const pt=d.curPt||d.startPt;
    const x=Math.min(d.startPt.x,pt.x),y=Math.min(d.startPt.y,pt.y);
    let w=Math.abs(pt.x-d.startPt.x),h=Math.abs(pt.y-d.startPt.y);
    const tool=d.tool; OP.S.tool='select'; OP.S.pendingShape=null;
    if(w<0.18)w=2.4; if(h<0.14)h=(tool==='line'?0.04:1.1);
    OP.pushHistory();
    const page=doc.pages[d.pageIdx]; let obj=null;
    if(tool==='textbox'){obj=OP.newObject('textbox',{x,y,w,h,html:'<p></p>'});}
    else if(tool==='shape'){obj=OP.newObject('shape',{shape:OP.S.pendingShape||'rect',x,y,w:Math.max(w,1.2),h:Math.max(h,0.9)});}
    else if(tool==='line'){
      const dist=Math.hypot(pt.x-d.startPt.x,pt.y-d.startPt.y)||1.5;
      const ang=Math.atan2(pt.y-d.startPt.y,pt.x-d.startPt.x)*180/Math.PI;
      obj=OP.newObject('line',{x:d.startPt.x,y:d.startPt.y,w:dist,h:0.04,rot:ang});
    }else if(tool==='picture'){obj=OP.newObject('picture',{x,y,w,h});}
    else if(tool==='wordart'){obj=OP.newObject('wordart',{x,y,w:Math.max(w,2.5),h:Math.max(h,0.8)});}
    if(obj){page.objects.push(obj);OP.selectObject(obj.id,{});OP.renderAll();
      if(tool==='textbox')OP.enterTextEdit(obj.id);
      if(tool==='picture')OP.replacePictureFor(obj.id);
    }
    document.body.style.cursor='';
    return;
  }
  if(d.kind==='rubber'){
    d.el.remove();
    const pt=d.curPt||d.startPt;
    const x1=Math.min(d.startPt.x,pt.x),y1=Math.min(d.startPt.y,pt.y),x2=Math.max(d.startPt.x,pt.x),y2=Math.max(d.startPt.y,pt.y);
    if(Math.abs(x2-x1)>0.05||Math.abs(y2-y1)>0.05){
      const page=doc.pages[d.pageIdx];
      page.objects.forEach(o=>{const cx=o.x+o.w/2,cy=o.y+o.h/2;if(cx>=x1&&cx<=x2&&cy>=y1&&cy<=y2)OP.S.selIds.add(o.id);});
      OP.onSelectionChanged();
    }else OP.renderAll();
    return;
  }
  if(d.kind==='guide'){
    const page=doc.pages[d.pageIdx];const arr=d.axis==='h'?page.guidesH:page.guidesV;
    const v=d.curVal??arr[d.gi];
    const lim=d.axis==='h'?dims.h:dims.w;
    if(v<-0.25||v>lim+0.25){arr.splice(d.gi,1);OP.toast('Guide deleted.');}
    else arr[d.gi]=OP.round(OP.clamp(v,0,lim),3);
    OP.renderAll(); OP.queueAutosave&&OP.queueAutosave();
    return;
  }
  if(d.kind==='move'){$$('.snapLine').forEach(el=>el.remove());}
  /* commit rounded values */
  if(d.members)d.members.forEach(m=>{const o=(m&&m.obj)||OP.locate(m)?.obj;if(o){o.x=OP.round(o.x,3);o.y=OP.round(o.y,3);}});
  if(d.obj){d.obj.x=OP.round(d.obj.x,3);d.obj.y=OP.round(d.obj.y,3);d.obj.w=OP.round(Math.max(0.05,d.obj.w),3);d.obj.h=OP.round(Math.max(0.03,d.obj.h),3);}
  OP.S.dirty=true;
  OP.renderAll();
}
/* ---------- dblclick ---------- */
function onDblClick(e){
  const objEl=e.target.closest('.obj'); if(!objEl)return;
  const id=objEl.dataset.oid; const loc=OP.locate(id); if(!loc)return;
  const o=loc.obj;
  if(o.type==='textbox'){e.preventDefault();OP.enterTextEdit(id);}
  else if(o.type==='shape'){
    const td=e.target.closest('.objtxt');
    if(td&&o.html){e.preventDefault();OP.enterShapeTextEdit(id);}
    else if(td){OP.selectObject(id,{});}
  }
  else if(o.type==='table'){
    const td=e.target.closest('td'); if(td){e.preventDefault();OP.enterCellEdit(id,+td.dataset.r,+td.dataset.c);}
  }
  else if(o.type==='picture'){
    if(!o.src){e.preventDefault();OP.replacePictureFor(id);}
    else{OP.selectObject(id,{});OP.activateTab&&OP.activateTab('picture');OP.toast('Picture selected — use Picture Format (crop, filters, shape) or the Properties pane.');}
  }
  else if(o.type==='wordart'){
    if(OP.askTextDialog)OP.askTextDialog('Edit WordArt text','WordArt text:',o.text||'',v=>{OP.pushHistory();o.text=v;OP.renderAll();});
  }
  else if(o.type==='chart'){OP.selectObject(id,{});OP.editChartData&&OP.editChartData(o);}
  else if(o.type==='icon'){OP.selectObject(id,{});}
}
/* ---------- rulers & zero point ---------- */
function bindRulers(){
  const top=$('#rulerTop'),left=$('#rulerLeft'),corner=$('#rulerCorner');
  let mode=null,start={};
  function firstPageEl(){return $(`#pages .page[data-pageidx="${OP.S.pageIdx}"]`)||$('#pages .page');}
  top.addEventListener('pointerdown',e=>{
    const pe=firstPageEl();if(!pe)return;
    mode='vGuide';start={x:e.clientX,y:e.clientY};
    const ghost=document.createElement('div');ghost.id='rulerGhost';ghost.className='guideV';ghost.style.cssText='position:fixed;top:120px;bottom:40px;width:2px;background:#00A6A6;z-index:7000;pointer-events:none';ghost.style.left=e.clientX+'px';document.body.appendChild(ghost);
  });
  left.addEventListener('pointerdown',e=>{
    const pe=firstPageEl();if(!pe)return;
    mode='hGuide';start={x:e.clientX,y:e.clientY};
    const ghost=document.createElement('div');ghost.id='rulerGhost';ghost.className='guideH';ghost.style.cssText='position:fixed;left:140px;right:40px;height:2px;background:#00A6A6;z-index:7000;pointer-events:none';ghost.style.top=e.clientY+'px';document.body.appendChild(ghost);
  });
  corner.addEventListener('pointerdown',e=>{mode='zero';start={x:e.clientX,y:e.clientY,zx:OP.S.zero.x,zy:OP.S.zero.y};e.preventDefault();});
  corner.addEventListener('dblclick',()=>{OP.S.zero={x:0,y:0};OP.drawRulers();OP.toast('Rulers re-zeroed to the page corner.');});
  window.addEventListener('pointermove',e=>{
    if(!mode)return;
    const ghost=$('#rulerGhost');
    if(mode==='vGuide'&&ghost)ghost.style.left=e.clientX+'px';
    if(mode==='hGuide'&&ghost)ghost.style.top=e.clientY+'px';
    if(mode==='zero'){
      const ppi=96*OP.S.zoom;
      OP.S.zero={x:OP.round(start.zx+(e.clientX-start.x)/ppi,3),y:OP.round(start.zy+(e.clientY-start.y)/ppi,3)};
      OP.drawRulers();
    }
  });
  window.addEventListener('pointerup',e=>{
    if(!mode)return; const m=mode; mode=null;
    const ghost=$('#rulerGhost'); if(ghost)ghost.remove();
    if(m==='vGuide'||m==='hGuide'){
      const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y);
      if(moved<6)return;
      const pe=firstPageEl(); if(!pe)return;
      const pt=inchesFromClient(pe,e.clientX,e.clientY);
      const page=OP.S.doc.pages[OP.S.pageIdx]; const dims=OP.pageDims(OP.S.doc);
      OP.pushHistory();
      if(m==='vGuide'){const v=OP.round(OP.clamp(pt.x,0,dims.w),3);page.guidesV.push(v);page.guidesV.sort((a,b)=>a-b);OP.toast('Vertical ruler guide added at '+OP.fmtUnit(v,OP.S.doc.settings.unit)+'. Drag it on the page to move; drag it off the page (or double-click) to delete.');}
      else{const v=OP.round(OP.clamp(pt.y,0,dims.h),3);page.guidesH.push(v);page.guidesH.sort((a,b)=>a-b);OP.toast('Horizontal ruler guide added at '+OP.fmtUnit(v,OP.S.doc.settings.unit)+'. Drag it on the page to move; drag it off (or double-click) to delete.');}
      OP.renderAll();
    }
  },{capture:false});
  /* scroll sync rulers */
  const scroll=$('#canvasScroll');
  scroll.addEventListener('scroll',()=>{requestAnimationFrame(()=>OP.drawRulers());});
  window.addEventListener('resize',()=>requestAnimationFrame(()=>OP.drawRulers()));
  /* double-click existing guide deletes */
  $('#pages').addEventListener('dblclick',e=>{
    const g=e.target.closest('.guideH,.guideV'); if(!g||e.target.closest('.obj'))return;
    const pageEl=g.closest('.page'); if(!pageEl)return;
    const page=OP.S.doc.pages[+pageEl.dataset.pageidx]; const arr=g.dataset.guide==='h'?page.guidesH:page.guidesV;
    OP.pushHistory(); arr.splice(+g.dataset.gi,1); OP.renderAll(); OP.toast('Guide deleted.');
  });
}
/* ---------- keyboard ---------- */
function bindKeys(){
  document.addEventListener('keydown',e=>{
    const t=e.target; const inInput=t.matches&&t.matches('input,select,textarea');
    const editing=t.closest&&t.closest('[contenteditable="true"]');
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();OP.saveEditing();OP.saveDoc&&OP.saveDoc(false);return;}
    if(mod&&e.key.toLowerCase()==='p'){e.preventDefault();OP.openBackstage&&OP.openBackstage('print');return;}
    if(mod&&e.key.toLowerCase()==='o'){e.preventDefault();OP.openBackstage&&OP.openBackstage('open');return;}
    if(mod&&e.key.toLowerCase()==='n'){e.preventDefault();OP.openBackstage&&OP.openBackstage('new');return;}
    if(editing){if(e.key==='Escape'){t.blur();} return;}
    if(inInput)return;
    if(mod&&e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();OP.undo();return;}
    if(mod&&(e.key.toLowerCase()==='y'||(e.key.toLowerCase()==='z'&&e.shiftKey))){e.preventDefault();OP.redo();return;}
    if(mod&&e.key.toLowerCase()==='a'){e.preventDefault();const page=OP.S.doc.pages[OP.S.pageIdx];OP.S.selIds=new Set(page.objects.filter(o=>!o.locked).map(o=>o.id));OP.renderAll();return;}
    if(mod&&e.key.toLowerCase()==='c'){e.preventDefault();OP.copySelection&&OP.copySelection();return;}
    if(mod&&e.key.toLowerCase()==='x'){e.preventDefault();OP.copySelection&&OP.copySelection();OP.deleteSelection&&OP.deleteSelection();return;}
    if(mod&&e.key.toLowerCase()==='v'){e.preventDefault();OP.pasteSelection&&OP.pasteSelection();return;}
    if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();OP.duplicateSelection&&OP.duplicateSelection();return;}
    if(mod&&e.key.toLowerCase()==='g'&&!e.shiftKey){e.preventDefault();OP.groupSelection&&OP.groupSelection();return;}
    if(mod&&e.shiftKey&&e.key.toLowerCase()==='g'){e.preventDefault();OP.ungroupSelection&&OP.ungroupSelection();return;}
    const step=e.shiftKey?0.1:(e.ctrlKey?0.01:0.05);
    if(e.key.startsWith('Arrow')&&OP.S.selIds.size){
      e.preventDefault();OP.pushHistory();
      const objs=OP.expandGroups([...OP.S.selIds]);
      objs.forEach(id=>{const l=OP.locate(id);if(!l||l.obj.locked)return;
        if(e.key==='ArrowLeft')l.obj.x-=step; if(e.key==='ArrowRight')l.obj.x+=step;
        if(e.key==='ArrowUp')l.obj.y-=step; if(e.key==='ArrowDown')l.obj.y+=step;
        l.obj.x=OP.round(l.obj.x,3);l.obj.y=OP.round(l.obj.y,3);updateObjDOM(l.obj);});
      const st=$('#statSel');const first=OP.getSelectedObjects()[0];if(st&&first)st.textContent=`${first.name} • ${OP.fmtUnit(first.x,OP.S.doc.settings.unit)} × ${OP.fmtUnit(first.y,OP.S.doc.settings.unit)}`;
      return;
    }
    if((e.key==='Delete'||e.key==='Backspace')&&OP.S.selIds.size){e.preventDefault();OP.deleteSelection&&OP.deleteSelection();return;}
    if(e.key==='Escape'){OP.S.selIds=new Set();OP.S.tool='select';OP.S.linkingFrom=null;OP.renderAll();return;}
    if(e.key==='Tab'){
      e.preventDefault();const page=OP.S.doc.pages[OP.S.pageIdx]; if(!page.objects.length)return;
      const ids=page.objects.map(o=>o.id); const cur=[...OP.S.selIds][0]; let idx=cur?ids.indexOf(cur):-1;
      idx=e.shiftKey?(idx-1+ids.length)%ids.length:(idx+1)%ids.length;
      OP.selectObject(ids[idx],{});
    }
    if((e.key==='+'||e.key==='=')&&e.ctrlKey){e.preventDefault();OP.setZoom&&OP.setZoom(OP.S.zoom*1.1);}
    if(e.key==='-'&&e.ctrlKey){e.preventDefault();OP.setZoom&&OP.setZoom(OP.S.zoom*0.9);}
    if(e.key==='0'&&e.ctrlKey){e.preventDefault();OP.setZoom&&OP.setZoom(1);}
  });
}
OP.bindPages=bindPages; OP.bindKeys=bindKeys;
OP.updateObjDOM=updateObjDOM;
})(OP);
