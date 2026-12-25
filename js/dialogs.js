/* Open Publisher — modal dialogs, popover galleries & menus, Design Checker */
window.OP=window.OP||{};
(function(OP){
"use strict";
const $=OP.$,$$=OP.$$;
OP.STANDARD_COLORS=['#000000','#404040','#595959','#808080','#A6A6A6','#BFBFBF','#D9D9D9','#F2F2F2','#FFFFFF','#C00000','#FF0000','#FFC000','#FFFF00','#92D050','#00B050','#00B0F0','#4472C4','#7030A0','#FF66CC','#ED7D31','#7B2D26','#203864','#385723','#7F6000','#002060'];
/* ---------- modal helpers ---------- */
OP.closeModal=()=>{const r=$('#modalRoot');r.classList.remove('open');r.innerHTML='';};
OP.showModal=(title,bodyHTML,buttons=[],opts={})=>{
  const r=$('#modalRoot');
  r.innerHTML=`<div class="modal ${opts.wide?'wide':''}"><div class="modalHead"><b>${OP.esc(title)}</b><button class="x" id="modalX">✕</button></div><div class="modalBody">${bodyHTML}</div><div class="modalFoot">${buttons.map((b,i)=>`<button class="${b.primary?'bigBtn':'ghostBtn'}" data-mbtn="${i}">${OP.esc(b.label)}</button>`).join('')}</div></div>`;
  r.classList.add('open');
  $('#modalX').onclick=()=>OP.closeModal();
  r.onclick=e=>{if(e.target===r)OP.closeModal();};
  const myModal=$('.modal',r);
  buttons.forEach((b,i)=>{const el=$(`[data-mbtn="${i}"]`);el.onclick=()=>{const keep=b.onClick&&b.onClick();if(keep!=='keep'&&myModal&&document.contains(myModal))OP.closeModal();};});
  const first=$('.modalBody input,.modalBody select,.modalBody textarea',r); if(first)setTimeout(()=>first.focus(),30);
  return $('.modal',r);
};
OP.askTextDialog=(title,label,initial,cb,opts={})=>{
  const m=OP.showModal(title,`<div class="fRow"><label>${OP.esc(label)}</label><input type="text" id="askInp" value="${OP.esc(initial||'')}"></div>${opts.extra||''}`,[
    {label:'Cancel'},{label:opts.okLabel||'OK',primary:true,onClick:()=>{const v=$('#askInp').value;cb&&cb(v);}}
  ],opts);
  const inp=$('#askInp'); inp.onkeydown=e=>{if(e.key==='Enter'){const v=inp.value;OP.closeModal();cb&&cb(v);}};
  return m;
};
OP.promptDialog=OP.askTextDialog;
OP.infoDialog=(title,html)=>OP.showModal(title,html,[{label:'Close',primary:true}]);
OP.confirmDialog=(title,msg,cb)=>{
  OP.showModal(title,`<p>${msg}</p>`,[{label:'Cancel'},{label:'OK',primary:true,onClick:()=>cb&&cb()}]);
};
/* Guard for replacing the current document (New/Open/template): never silently
   discard unsaved work. cb runs only on Discard or after a successful Save. */
OP.confirmDiscardChanges=cb=>{
  if(!OP.S.dirty||!OP.S.doc){cb&&cb();return;}
  OP.showModal('Unsaved changes','<p>This will replace the current publication, which has unsaved changes. (A copy is also kept in browser autosave.)</p>',[
    {label:'Cancel'},
    {label:'Discard changes',onClick:()=>cb&&cb()},
    {label:'Save first, then continue',primary:true,onClick:()=>{
      Promise.resolve(OP.saveDoc(false)).then(ok=>{if(ok){OP.closeModal();cb&&cb();}});
      return 'keep';
    }},
  ]);
};
/* ---------- popovers ---------- */
let popEl=null,popOutsideHandler=null;
OP.closePopover=()=>{if(popEl){popEl.remove();popEl=null;}if(popOutsideHandler){document.removeEventListener('pointerdown',popOutsideHandler,true);popOutsideHandler=null;}};
OP.showPopover=(anchor,html,width)=>{
  OP.closePopover();
  popEl=document.createElement('div');popEl.className='popover';popEl.innerHTML=html;if(width)popEl.style.width=width+'px';
  document.body.appendChild(popEl);
  const r=anchor.getBoundingClientRect();
  let left=r.left, top=r.bottom+6;
  const pw=popEl.offsetWidth,ph=popEl.offsetHeight;
  if(left+pw>innerWidth-8)left=Math.max(8,innerWidth-pw-8);
  if(top+ph>innerHeight-8)top=Math.max(70,r.top-ph-6);
  popEl.style.left=left+'px';popEl.style.top=top+'px';
  setTimeout(()=>{popOutsideHandler=e=>{if(popEl&&!popEl.contains(e.target)&&e.target!==anchor&&!anchor.contains(e.target))OP.closePopover();};document.addEventListener('pointerdown',popOutsideHandler,true);},0);
  return popEl;
};
OP.swatchGridHTML=()=>'<div class="swatchGrid">'+OP.STANDARD_COLORS.map(c=>`<div class="sw" data-color="${c}" style="background:${c}" title="${c}"></div>`).join('')+'</div>';
OP.bindSwatches=(root,cb)=>{$$('.sw',root).forEach(el=>el.onclick=()=>cb(el.dataset.color));};
OP.selectedObj=()=>OP.getSelectedObjects()[0]||null;
OP.centerOnPage=(w,h)=>{const dims=OP.pageDims(OP.S.doc);return{x:OP.round((dims.w-w)/2,2),y:OP.round((dims.h-h)/2,2)};};
OP.addObjectToCurrentPage=obj=>{
  OP.pushHistory();
  const page=OP.S.doc.pages[OP.S.pageIdx];
  const masterEditing=OP.S.editingMasterId;
  if(masterEditing){const m=OP.S.doc.masters.find(x=>x.id===masterEditing);m.objects.push(obj);}
  else page.objects.push(obj);
  OP.selectObject(obj.id,{});
  OP.renderAll();
  return obj;
};
/* ---------- shape gallery ---------- */
OP.shapesGallery=anchor=>{
  const html=`<div class="popTitle">Shapes — click to insert (or choose “Draw” to drag-draw)</div><div class="gallery">`+OP.SHAPES.map(s=>{
    const fill='#771c3f';
    return`<div class="galItem" data-shape="${s.id}" title="${s.label}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${s.el(`fill="${fill}"`,'stroke="none"')}</svg></div>`;
  }).join('')+'</div><div class="btnRow" style="margin-top:10px"><button class="pbtn" id="drawShapeBtn">✎ Draw shape on page…</button><button class="pbtn" id="drawLineBtn">╱ Draw line…</button></div><div class="small mut mt">Tip: with a shape selected you can change its fill, outline, shadow and 3-D bevel from the Shape Format tab (Ch.3).</div>';
  const pop=OP.showPopover(anchor,html,430);
  $$('.galItem',pop).forEach(el=>el.onclick=()=>{
    const id=el.dataset.shape; OP.closePopover();
    const sel=OP.selectedObj();
    if(sel&&(sel.type==='shape')){OP.pushHistory();sel.shape=id;OP.renderAll();OP.toast('Shape changed to '+OP.shapeById(id).label+'.');}
    else{const p=OP.centerOnPage(1.9,1.5);OP.addObjectToCurrentPage(OP.newObject('shape',{shape:id,x:p.x,y:p.y,w:1.9,h:1.5}));}
  });
  const d=$('#drawShapeBtn',pop); if(d)d.onclick=()=>{OP.closePopover();OP.S.tool='shape';OP.S.pendingShape='rect';document.body.style.cursor='crosshair';OP.toast('Drag on the page to draw the shape.');};
  const dl=$('#drawLineBtn',pop); if(dl)dl.onclick=()=>{OP.closePopover();OP.S.tool='line';document.body.style.cursor='crosshair';OP.toast('Drag on the page to draw the line (hold Shift while dragging next time for straight lines).');};
};
/* ---------- WordArt ---------- */
OP.WORDART_PRESETS=[
 {label:'Arc Gradient',c1:'#7030A0',c2:'#00B0F0',shadow:true},{label:'Sunset',c1:'#C00000',c2:'#FFC000',shadow:true},
 {label:'Ocean',c1:'#203864',c2:'#5B9BD5',shadow:false},{label:'Forest',c1:'#385723',c2:'#92D050',shadow:true},
 {label:'Outline',c1:'#4472C4',c2:'#4472C4',outline:true},{label:'Candy',c1:'#E0115F',c2:'#F48FB1',shadow:true},
 {label:'Gold',c1:'#BF8F00',c2:'#FFE699',shadow:true},{label:'Mono',c1:'#262626',c2:'#808080',shadow:false},
];
OP.wordArtGallery=(anchor,mode)=>{
  const sel=OP.selectedObj();
  const styles=OP.WORDART_STYLES;
  let html='<div class="popTitle">WordArt styles (Ch.4) — click a style</div><div style="display:flex;flex-direction:column;gap:6px">';
  styles.forEach(st=>{
    html+=`<div class="galItem" data-wastyle="${st.id}" style="width:260px;height:52px;font-family:'Arial Black';font-size:19px;color:#771c3f;justify-content:center" title="${st.label}">${st.id==='outline'?'<span style="color:transparent;-webkit-text-stroke:1.2pt #771c3f">WordArt</span>':st.id==='shadow'?'<span style="text-shadow:2pt 2pt 0 rgba(0,0,0,.3)">WordArt</span>':st.id==='plain'?'<span style="background:linear-gradient(180deg,#7030A0,#00B0F0);-webkit-background-clip:text;background-clip:text;color:transparent">WordArt</span>':'<span style="font-style:'+(st.id==='up'?'italic':'normal')+'">⌒ WordArt ⌒</span>'}<span class="small mut" style="margin-left:8px;font-family:Segoe UI;font-size:10px">${st.label}</span></div>`;
  });
  html+='</div>';
  const pop=OP.showPopover(anchor,html,300);
  $$('[data-wastyle]',pop).forEach(el=>el.onclick=()=>{
    const style=el.dataset.wastyle;OP.closePopover();
    if(sel&&sel.type==='wordart'){OP.pushHistory();sel.style=style;OP.renderAll();}
    else if(sel&&sel.type==='textbox'){OP.pushHistory();sel.wordArtPreset={c1:'#7030A0',c2:'#00B0F0',shadow:true};sel.fontFamily='Arial Black';OP.renderAll();OP.toast('WordArt preset applied to the text box. Edit the colours on the Text Box tab.');}
    else{const p=OP.centerOnPage(4.2,1.1);OP.addObjectToCurrentPage(OP.newObject('wordart',{x:p.x,y:p.y,w:4.2,h:1.1,style}));}
  });
};
OP.wordArtPresetGallery=anchor=>{
  const sel=OP.selectedObj(); if(!sel){OP.toast('Select a text box or WordArt object first.');return;}
  let html='<div class="popTitle">Text effects — click to apply</div><div style="display:flex;flex-wrap:wrap;gap:6px">';
  OP.WORDART_PRESETS.forEach((p,i)=>{html+=`<div class="galItem" data-preset="${i}" style="width:88px;height:52px;font-family:'Arial Black';font-size:22px;${p.outline?'color:transparent;-webkit-text-stroke:1.3pt '+p.c1:'background:linear-gradient(180deg,'+p.c1+','+p.c2+');-webkit-background-clip:text;background-clip:text;color:transparent'}" title="${p.label}">A</div>`;});
  html+='</div><div class="btnRow mt"><button class="pbtn" id="waClear">Clear WordArt effect</button></div>';
  const pop=OP.showPopover(anchor,html,330);
  $$('[data-preset]',pop).forEach(el=>el.onclick=()=>{
    const p=OP.WORDART_PRESETS[+el.dataset.preset];OP.pushHistory();
    if(sel.type==='wordart'){sel.color=p.c1;sel.color2=p.c2;sel.shadow={on:!!p.shadow,color:'rgba(0,0,0,0.35)',blur:3,offset:3,angle:45};if(p.outline)sel.style='outline';}
    else{sel.wordArtPreset={c1:p.c1,c2:p.c2,shadow:!!p.shadow,outline:!!p.outline};sel.fontFamily='Arial Black';}
    OP.closePopover();OP.renderAll();
  });
  const c=$('#waClear',pop);c.onclick=()=>{OP.pushHistory();if(sel.type==='textbox')sel.wordArtPreset=null;else if(sel.type==='wordart')sel.style='plain';OP.closePopover();OP.renderAll();};
};
/* ---------- clip art gallery ---------- */
OP.clipArtGallery=anchor=>{
  const html=`<div class="popTitle">Clip Art gallery (Ch.3) — type to search</div><input type="text" id="clipSearch" placeholder="Search: star, heart, phone…" style="width:100%;border:1px solid #d8bfc8;border-radius:4px;padding:5px 8px;margin-bottom:8px"><div class="gallery" id="clipGrid">`+OP.CLIPART.map(c=>`<div class="galItem" data-clip="${c.id}" title="${c.label}"><svg viewBox="0 0 100 100">${c.svg}</svg></div>`).join('')+'</div>';
  const pop=OP.showPopover(anchor,html,430);
  const bind=()=>{$$('#clipGrid .galItem',pop).forEach(el=>el.onclick=()=>{
    const id=el.dataset.clip;OP.closePopover();
    const sel=OP.selectedObj();
    if(sel&&sel.type==='icon'){OP.pushHistory();sel.clipId=id;OP.renderAll();}
    else{const p=OP.centerOnPage(1.5,1.5);OP.addObjectToCurrentPage(OP.newObject('icon',{clipId:id,x:p.x,y:p.y,w:1.5,h:1.5}));}
  });};
  bind();
  const si=$('#clipSearch',pop);
  si.oninput=()=>{
    const q=si.value.toLowerCase();
    const list=OP.CLIPART.filter(c=>c.label.toLowerCase().includes(q));
    $('#clipGrid',pop).innerHTML=list.map(c=>`<div class="galItem" data-clip="${c.id}" title="${c.label}"><svg viewBox="0 0 100 100">${c.svg}</svg></div>`).join('')||'<span class="mut small">No clip art matches. Insert a picture from a file instead (Insert → Picture).</span>';
    bind();
  };
  si.focus();
};
/* ---------- symbols ---------- */
OP.insertSymbolText=sym=>{
  const ed=document.querySelector('[contenteditable="true"]');
  if(ed){ed.focus();document.execCommand('insertText',false,sym);
    /* save into model */
    const objEl=ed.closest('.obj');const loc=objEl&&OP.locate(objEl.dataset.oid);
    if(loc){if(ed.classList.contains('cellTxt')){const td=ed.closest('td');if(td)loc.obj.cells[+td.dataset.r][+td.dataset.c].html=ed.innerHTML;}else loc.obj.html=ed.innerHTML;}
    return;
  }
  const sel=OP.selectedObj();
  if(sel&&(sel.type==='textbox'||sel.type==='shape')){OP.pushHistory();sel.html=(sel.html||'')+OP.esc(sym);OP.renderAll();}
  else{const p=OP.centerOnPage(2,0.6);const o=OP.addObjectToCurrentPage(OP.newObject('textbox',{x:p.x,y:p.y,w:2,h:0.6,html:'<p>'+OP.esc(sym)+'</p>',fontSize:20}));OP.enterTextEdit(o.id);}
};
OP.symbolsPalette=anchor=>{
  const html='<div class="popTitle">Symbols — click to insert at the cursor</div><div style="display:flex;flex-wrap:wrap;gap:3px;width:340px">'+OP.SYMBOLS.slice(0,120).map(s=>`<button class="pbtn symBtn" style="width:34px;height:30px;font-size:15px;padding:2px">${OP.esc(s)}</button>`).join('')+'</div>';
  const pop=OP.showPopover(anchor,html,380);
  $$('.symBtn',pop).forEach(b=>b.onclick=()=>{OP.insertSymbolText(b.textContent);});
};
/* ---------- colour schemes ---------- */
OP.schemesGallery=anchor=>{
  const doc=OP.S.doc;
  const html='<div class="popTitle">Colour Schemes (Ch.4) — recolours the whole document</div><div style="display:flex;flex-wrap:wrap;gap:8px;max-width:640px">'+
   Object.keys(OP.COLOR_SCHEMES).map(name=>`<div class="schemeCard ${doc.colorScheme===name?'sel':''}" data-scheme="${name}"><div style="font-weight:600;font-size:12.5px;margin-bottom:4px">${name}</div><div class="schemeBars">${OP.COLOR_SCHEMES[name].map(c=>`<i style="background:${c}"></i>`).join('')}</div></div>`).join('')+'</div><div class="small mut mt">Applying a scheme remaps every object that uses the old scheme\'s colours.</div>';
  const pop=OP.showPopover(anchor,html,690);
  $$('.schemeCard',pop).forEach(el=>el.onclick=()=>{OP.pushHistory();OP.applyColorScheme(doc,el.dataset.scheme);OP.closePopover();OP.renderAll();OP.toast('Colour scheme “'+el.dataset.scheme+'” applied.');});
};
/* ---------- page setup / margins / columns / background ---------- */
OP.pageSetupDialog=focuser=>{
  const doc=OP.S.doc,ps=doc.pageSetup;
  const sizeOptions=OP.PAGE_SIZES.map(s=>`<option value="${s.name}" ${ps.sizeName===s.name?'selected':''}>${s.name} — ${s.w} × ${s.h} in</option>`).join('')+'<option value="Custom">Custom…</option>';
  OP.showModal('Page Setup',
   `<div class="fRow"><label>Page size</label><select id="psSize">${sizeOptions}</select></div>
    <div class="fRow"><label>Orientation</label><select id="psOrient"><option value="portrait" ${ps.orientation==='portrait'?'selected':''}>Portrait</option><option value="landscape" ${ps.orientation==='landscape'?'selected':''}>Landscape</option></select></div>
    <div class="fGrid">
      <div class="fRow"><label style="width:90px;flex-basis:90px">Width (in)</label><input type="number" step="0.25" min="1" id="psW" value="${ps.widthIn}"></div>
      <div class="fRow"><label style="width:90px;flex-basis:90px">Height (in)</label><input type="number" step="0.25" min="1" id="psH" value="${ps.heightIn}"></div>
    </div>
    <h3 style="color:var(--brand);font-size:13px;margin:14px 0 4px">Margins (inches)</h3>
    <div class="fGrid">
      <div class="fRow"><label style="width:90px;flex-basis:90px">Top</label><input type="number" step="0.05" min="0" id="psMT" value="${ps.margins.top}"></div>
      <div class="fRow"><label style="width:90px;flex-basis:90px">Bottom</label><input type="number" step="0.05" min="0" id="psMB" value="${ps.margins.bottom}"></div>
      <div class="fRow"><label style="width:90px;flex-basis:90px">Left</label><input type="number" step="0.05" min="0" id="psML" value="${ps.margins.left}"></div>
      <div class="fRow"><label style="width:90px;flex-basis:90px">Right</label><input type="number" step="0.05" min="0" id="psMR" value="${ps.margins.right}"></div>
    </div>
    <div class="fRow"><label>Margin preset</label><select id="psPreset"><option value="">Custom</option>${Object.keys(OP.MARGIN_PRESETS).map(n=>`<option>${n}</option>`).join('')}</select></div>
    <div class="fGrid">
      <div class="fRow"><label style="width:120px;flex-basis:120px">Header (in)</label><input type="number" step="0.1" min="0" id="psHead" value="${ps.headerDist}"></div>
      <div class="fRow"><label style="width:120px;flex-basis:120px">Footer (in)</label><input type="number" step="0.1" min="0" id="psFoot" value="${ps.footerDist}"></div>
    </div>
    <div class="fRow"><label>Publication type</label><select id="psType"><option value="print" ${doc.publicationType!=='web'?'selected':''}>Print publication</option><option value="web" ${doc.publicationType==='web'?'selected':''}>Web publication (fixed width)</option></select></div>
    <p class="small mut">As in Publisher, one document uses a single page size &amp; orientation (Ch.2). Objects that fall outside a smaller page are flagged by the Design Checker.</p>`,
   [{label:'Cancel'},{label:'Apply',primary:true,onClick:()=>{
     OP.pushHistory();
     const sizeName=$('#psSize').value; let w=parseFloat($('#psW').value)||8.5,h=parseFloat($('#psH').value)||11;
     const orient=$('#psOrient').value;
     if(orient==='landscape'&&w<h){const t=w;w=h;h=t;} if(orient==='portrait'&&w>h){const t=w;w=h;h=t;}
     /* if user edited W/H after choosing orientation we honour explicit W/H when they don't match a preset swap: keep computed above */
     ps.widthIn=w;ps.heightIn=h;ps.orientation=(w>h?'landscape':'portrait');ps.sizeName=sizeName;
     ps.margins={top:parseFloat($('#psMT').value)||0,bottom:parseFloat($('#psMB').value)||0,left:parseFloat($('#psML').value)||0,right:parseFloat($('#psMR').value)||0};
     ps.headerDist=parseFloat($('#psHead').value)||0.5;ps.footerDist=parseFloat($('#psFoot').value)||0.5;
     doc.publicationType=$('#psType').value;
     OP.renderAll();OP.toast('Page setup applied.');
   }}]);
  const sz=$('#psSize'),wo=$('#psW'),ho=$('#psH'),ori=$('#psOrient');
  sz.onchange=()=>{const s=OP.PAGE_SIZES.find(x=>x.name===sz.value);if(s){wo.value=s.w;ho.value=s.h;ori.value=s.w>s.h?'landscape':'portrait';}};
  ori.onchange=()=>{const w=parseFloat(wo.value),h=parseFloat(ho.value);if(ori.value==='landscape'&&w<h){wo.value=h;ho.value=w;}if(ori.value==='portrait'&&w>h){wo.value=h;ho.value=w;}};
  const pr=$('#psPreset');pr.onchange=()=>{const m=OP.MARGIN_PRESETS[pr.value];if(!m)return;$('#psMT').value=m.top;$('#psMB').value=m.bottom;$('#psML').value=m.left;$('#psMR').value=m.right;};
  /* sync W/H when orientation toggled before Apply: keep explicit dims if user typed them */
  wo.oninput=ho.oninput=()=>{sz.value='Custom';};
};
OP.marginsMenu=anchor=>{
  const html='<div class="popTitle">Margins</div>'+Object.keys(OP.MARGIN_PRESETS).map(n=>{const m=OP.MARGIN_PRESETS[n];return`<button class="rbtn" data-margin="${n}" style="width:100%;justify-content:flex-start;margin:2px 0">${n} <span class="mut small">(${m.top}″ top/bottom)</span></button>`;}).join('')+'<button class="rbtn" id="customMarginsBtn" style="width:100%;justify-content:flex-start;margin-top:6px">Custom Margins…</button>';
  const pop=OP.showPopover(anchor,html,250);
  $$('[data-margin]',pop).forEach(b=>b.onclick=()=>{OP.pushHistory();OP.S.doc.pageSetup.margins=OP.clone(OP.MARGIN_PRESETS[b.dataset.margin]);OP.closePopover();OP.renderAll();});
  $('#customMarginsBtn',pop).onclick=()=>{OP.closePopover();OP.pageSetupDialog('margins');};
};
OP.pageSizeMenu=anchor=>{
  const doc=OP.S.doc;
  const html='<div class="popTitle">Page Sizes (Ch.2)</div><div style="columns:2;column-gap:16px;min-width:360px">'+OP.PAGE_SIZES.map(s=>`<button class="rbtn" data-psize="${s.name}" style="width:100%;justify-content:flex-start;break-inside:avoid">${doc.pageSetup.sizeName===s.name?'● ':'○ '}${s.name} <span class="mut small">${s.w}×${s.h}″</span></button>`).join('')+'</div><button class="rbtn" id="customSizeBtn" style="margin-top:6px">More Preset Page Sizes / Custom…</button>';
  const pop=OP.showPopover(anchor,html,420);
  $$('[data-psize]',pop).forEach(b=>b.onclick=()=>{
    const s=OP.PAGE_SIZES.find(x=>x.name===b.dataset.psize);if(!s)return;
    OP.pushHistory();const ps=doc.pageSetup;ps.sizeName=s.name;
    const orient=ps.orientation; if(orient==='landscape'){ps.widthIn=Math.max(s.w,s.h);ps.heightIn=Math.min(s.w,s.h);}else{ps.widthIn=Math.min(s.w,s.h);ps.heightIn=Math.max(s.w,s.h);}
    if(s.web)doc.publicationType='web';
    OP.closePopover();OP.renderAll();OP.toast('Page size: '+s.name+' ('+ps.widthIn+' × '+ps.heightIn+' in)');
  });
  $('#customSizeBtn',pop).onclick=()=>{OP.closePopover();OP.pageSetupDialog('size');};
};
OP.columnsDialog=()=>{
  const ps=OP.S.doc.pageSetup;
  OP.showModal('Columns',
   `<div class="fRow"><label>Number of columns</label><select id="colN">${[1,2,3].map(n=>`<option value="${n}" ${ps.columns===n?'selected':''}>${n}</option>`).join('')}</select></div>
   <div class="fRow"><label>Spacing between columns (in)</label><input type="number" step="0.1" min="0.1" id="colSp" value="${ps.columnSpacing}"></div>
   <label class="checkRow"><input type="checkbox" id="colRule" ${ps.showRuleLine?'checked':''}> Line between columns</label>
   <p class="small mut">Column guides appear on every page. For flowing article columns inside one frame use Text Box → Text Columns instead.</p>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{OP.pushHistory();ps.columns=+$('#colN').value;ps.columnSpacing=parseFloat($('#colSp').value)||0.5;ps.showRuleLine=$('#colRule').checked;OP.renderAll();}}]);
};
OP.textColumnsDialog=()=>{
  const o=OP.selectedObj();if(!o||o.type!=='textbox'){OP.toast('Select a text box first.');return;}
  OP.showModal('Text Box Columns',
   `<div class="fRow"><label>Columns in this text box</label><select id="tbColN">${[1,2,3,4].map(n=>`<option value="${n}" ${o.columns===n?'selected':''}>${n}</option>`).join('')}</select></div>
   <div class="fRow"><label>Text inset (in)</label><input type="number" step="0.05" min="0" id="tbInset" value="${o.inset??0.1}"></div>
   <p class="small mut">Text flows down column 1, then column 2, within the same frame (Ch.5).</p>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{OP.pushHistory();o.columns=+$('#tbColN').value;o.inset=parseFloat($('#tbInset').value)||0;OP.renderAll();}}]);
};
OP.backgroundDialog=()=>{
  const doc=OP.S.doc,page=doc.pages[OP.S.pageIdx],bg=page.background||{type:'solid',color:'#ffffff'};
  OP.showModal('Page Background (Ch.2)',
   `<div class="fRow"><label>Background type</label><select id="bgType"><option value="solid" ${bg.type==='solid'?'selected':''}>Solid colour</option><option value="gradient" ${bg.type==='gradient'?'selected':''}>Gradient fill</option><option value="image" ${bg.type==='image'?'selected':''}>Picture fill</option><option value="pattern" ${bg.type==='pattern'?'selected':''}>Pattern fill</option></select></div>
    <div class="fRow"><label>Colour 1</label><input type="color" id="bgC1" value="${bg.color||'#ffffff'}" style="width:70px;height:34px"></div>
    <div class="fRow"><label>Colour 2 (gradient)</label><input type="color" id="bgC2" value="${bg.color2||'#DDEBF7'}" style="width:70px;height:34px"></div>
    <div class="fRow"><label>Gradient angle</label><input type="range" id="bgAngle" min="0" max="360" value="${bg.angle||45}"><span id="bgAngleVal">${bg.angle||45}°</span></div>
    <div class="fRow"><label>Picture (optional)</label><input type="file" id="bgFile" accept="image/*"></div>
    <label class="checkRow"><input type="checkbox" id="bgAll"> Apply to all pages</label>
    <div class="small mut">Tip: put repeating decorations on the Master Page instead so they stay editable per page.</div>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{
     const apply=b=>{b.type=$('#bgType').value;b.color=$('#bgC1').value;b.color2=$('#bgC2').value;b.angle=+$('#bgAngle').value;};
     OP.pushHistory();
     const f=$('#bgFile').files[0];
     const done=()=>{
       if($('#bgAll').checked)doc.pages.forEach(p=>apply(p.background));else apply(page.background);
       OP.renderAll();
     };
     if(f&&$('#bgType').value==='image'){OP.readFileAsDataURL(f).then(u=>{if($('#bgAll').checked)doc.pages.forEach(p=>p.background.src=u);else page.background.src=u;apply(page.background);OP.renderAll();});}
     else done();
   }}]);
  $('#bgAngle').oninput=e=>{$('#bgAngleVal').textContent=e.target.value+'°';};
};
/* ---------- table & chart dialogs ---------- */
OP.insertTableDialog=()=>{
  OP.showModal('Insert Table (Ch.6)',
   `<div class="fGrid"><div class="fRow"><label style="width:110px;flex-basis:110px">Rows</label><input type="number" id="tblRows" value="3" min="1" max="30"></div>
    <div class="fRow"><label style="width:110px;flex-basis:110px">Columns</label><input type="number" id="tblCols" value="3" min="1" max="12"></div></div>
    <div class="fRow"><label>Table style</label><select id="tblStyle">${OP.TABLE_STYLES.map(s=>`<option>${s}</option>`).join('')}</select></div>
    <p class="small mut">You can also insert a table straight from a spreadsheet: Insert → Import Spreadsheet (CSV).</p>`,
   [{label:'Cancel'},{label:'Insert',primary:true,onClick:()=>{
     const rows=OP.clamp(+$('#tblRows').value||3,1,30),cols=OP.clamp(+$('#tblCols').value||3,1,12);
     const dims=OP.pageDims(OP.S.doc);const m=OP.S.doc.pageSetup.margins;
     const w=Math.min(dims.w-m.left-m.right,6.5);
     const o=OP.newObject('table',{x:OP.round((dims.w-w)/2,2),y:1.5,w,h:rows*0.38,rowsN:rows,colsN:cols});
     o.colW=Array(cols).fill(w/cols);o.rowH=Array(rows).fill(0.38);
     OP.applyTableStyle(o,$('#tblStyle').value,OP.S.doc);
     OP.addObjectToCurrentPage(o);
   }}]);
};
OP.insertChartDialog=()=>{
  OP.showModal('Insert Chart (Ch.6)',
   `<div class="fRow"><label>Chart type</label><select id="chType"><option value="bar">Column</option><option value="barH">Bar</option><option value="line">Line</option><option value="pie">Pie</option><option value="area">Area</option></select></div>
   <div class="fRow"><label>Title</label><input type="text" id="chTitle" value="Sales by Quarter"></div>
   <div class="fRow"><label>Categories (comma separated)</label><input type="text" id="chLabels" value="Q1, Q2, Q3, Q4"></div>
   <div class="fRow"><label>Values (comma separated)</label><input type="text" id="chValues" value="10, 18, 14, 22"></div>`,
   [{label:'Cancel'},{label:'Insert',primary:true,onClick:()=>{
     const labels=$('#chLabels').value.split(',').map(s=>s.trim()).filter(Boolean);
     const values=$('#chValues').value.split(',').map(s=>parseFloat(s)||0);
     const cs=OP.schemeColors(OP.S.doc.colorScheme);
     const o=OP.newObject('chart',{chartType:$('#chType').value,title:$('#chTitle').value,labels:labels.length?labels:['A','B'],values:values.length?values:[1,2],color:cs[0],x:1.5,y:2,w:5.5,h:3.6});
     OP.addObjectToCurrentPage(o);
   }}]);
};
OP.editChartData=obj=>{
  if(!obj){const s=OP.selectedObj();if(s&&s.type==='chart')obj=s;else{OP.toast('Select a chart first.');return;}}
  OP.showModal('Chart Data — edit labels & values',
   `<div class="fRow"><label>Title</label><input type="text" id="ecTitle" value="${OP.esc(obj.title||'')}"></div>
    <div class="fRow"><label>Type</label><select id="ecType">${[['bar','Column'],['barH','Bar'],['line','Line'],['pie','Pie'],['area','Area']].map(([v,l])=>`<option value="${v}" ${obj.chartType===v?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="fRow"><label>Categories (one per line)</label><textarea id="ecLabels" rows="4">${OP.esc((obj.labels||[]).join('\n'))}</textarea></div>
    <div class="fRow"><label>Values (one per line)</label><textarea id="ecValues" rows="4">${OP.esc((obj.values||[]).join('\n'))}</textarea></div>
    <div class="fRow"><label>Colour</label><input type="color" id="ecColor" value="${obj.color||'#4472C4'}" style="width:70px;height:32px"></div>
    <label class="checkRow"><input type="checkbox" id="ecLabelsChk" ${obj.showDataLabels?'checked':''}> Show data labels</label>
    <label class="checkRow"><input type="checkbox" id="ecLegend" ${obj.showLegend?'checked':''}> Show legend</label>`,
   [{label:'Cancel'},{label:'Apply',primary:true,onClick:()=>{
     OP.pushHistory();
     obj.title=$('#ecTitle').value;obj.chartType=$('#ecType').value;obj.color=$('#ecColor').value;
     obj.labels=$('#ecLabels').value.split('\n').map(s=>s.trim());
     obj.values=$('#ecValues').value.split('\n').map(s=>parseFloat(s)||0);
     const n=Math.max(obj.labels.length,obj.values.length);
     while(obj.labels.length<n)obj.labels.push('Item '+(obj.labels.length+1));
     while(obj.values.length<n)obj.values.push(0);
     obj.showDataLabels=$('#ecLabelsChk').checked;obj.showLegend=$('#ecLegend').checked;
     OP.renderAll();
   }}]);
};
/* ---------- guides menu ---------- */
OP.guidesMenu=anchor=>{
  const doc=OP.S.doc,st=doc.settings;
  const html=`<div class="popTitle">Guides (Ch.2)</div>
   <label class="checkRow"><input type="checkbox" id="gGrid" ${st.showGrid?'checked':''}> Grid guides</label>
   <label class="checkRow"><input type="checkbox" id="gMargins" ${st.showMarginGuides?'checked':''}> Margin guides</label>
   <label class="checkRow"><input type="checkbox" id="gSnap" ${OP.S.snapOn()?'checked':''}> Snap objects to grid &amp; guides</label>
   <div class="fRow" style="margin-top:8px"><label style="width:110px;flex-basis:110px">Grid spacing</label><select id="gSpacing">${[0.1,0.25,0.5,1].map(v=>`<option value="${v}" ${st.gridSpacing===v?'selected':''}>${v} in</option>`).join('')}</select></div>
   <div class="popTitle" style="margin-top:10px">Add a ruler guide to this page</div>
   <div class="btnRow"><button class="pbtn" id="gAddH">Horizontal at centre</button><button class="pbtn" id="gAddV">Vertical at centre</button></div>
   <div class="small mut mt">Drag down/right from a ruler to place a guide at a precise position; drag a guide off the page to remove it. Drag the ruler corner ⊕ to move the zero mark; double-click it to reset.</div>`;
  const pop=OP.showPopover(anchor,html,300);
  const apply=()=>{st.showGrid=$('#gGrid',pop).checked;st.showMarginGuides=$('#gMargins',pop).checked;OP.S.settingsSnap=$('#gSnap',pop).checked;st.gridSpacing=parseFloat($('#gSpacing',pop).value);OP.renderAll();};
  ['gGrid','gMargins','gSnap','gSpacing'].forEach(id=>{$('#'+id,pop).onchange=apply;});
  $('#gAddH',pop).onclick=()=>{OP.pushHistory();const dims=OP.pageDims(doc);doc.pages[OP.S.pageIdx].guidesH.push(OP.round(dims.h/2,2));OP.closePopover();OP.renderAll();};
  $('#gAddV',pop).onclick=()=>{OP.pushHistory();const dims=OP.pageDims(doc);doc.pages[OP.S.pageIdx].guidesV.push(OP.round(dims.w/2,2));OP.closePopover();OP.renderAll();};
};
/* ---------- calendar dialog ---------- */
OP.calendarDialog=()=>{
  const now=new Date();
  const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const monthOpts=monthNames.map((m,i)=>`<option value="${i}" ${i===now.getMonth()?'selected':''}>${m}</option>`).join('');
  OP.showModal('Insert Calendar Page (Ch.4)',
   `<div class="fRow"><label>Month</label><select id="calMonth">${monthOpts}</select></div>
    <div class="fRow"><label>Year</label><input type="number" id="calYear" value="${now.getFullYear()}"></div>
    <p class="small mut">A full-page calendar with a notes area and photo placeholder is inserted after the current page. Click any day cell and type to add events.</p>`,
   [{label:'Cancel'},{label:'Insert calendar page',primary:true,onClick:()=>{
     OP.pushHistory();
     const d=OP.calendarMake(+$('#calYear').value,+$('#calMonth').value);
     const page=JSON.parse(JSON.stringify(d.pages[0])); page.id=OP.uid();
     /* map new object ids stay unique (from fresh doc) */
     OP.S.doc.pages.splice(OP.S.pageIdx+1,0,page);
     OP.S.pageIdx++;
     OP.renderAll();OP.toast('Calendar page inserted.');
   }}]);
};
/* ---------- options / properties / business info ---------- */
OP.optionsDialog=()=>{
  const doc=OP.S.doc,st=doc.settings;
  OP.showModal('Publisher Options',
   `<div class="fRow"><label>Default measurement unit</label><select id="optUnit">${Object.keys(OP.UNITS).map(u=>`<option value="${u}" ${st.unit===u?'selected':''}>${OP.UNITS[u].label}</option>`).join('')}</select></div>
   <div class="fRow"><label>Grid spacing (in)</label><select id="optGrid">${[0.05,0.1,0.25,0.5,1].map(v=>`<option value="${v}" ${st.gridSpacing===v?'selected':''}>${v}</option>`).join('')}</select></div>
   <label class="checkRow"><input type="checkbox" id="optRulers" ${st.showRulers?'checked':''}> Show rulers</label>
   <label class="checkRow"><input type="checkbox" id="optGridOn" ${st.showGrid?'checked':''}> Show grid guides</label>
   <label class="checkRow"><input type="checkbox" id="optMargins" ${st.showMarginGuides?'checked':''}> Show margin guides</label>
   <label class="checkRow"><input type="checkbox" id="optSnap" ${OP.S.snapOn()?'checked':''}> Snap objects to grid, guides &amp; other objects</label>
   <label class="checkRow"><input type="checkbox" id="optSpell" ${OP.S.spellcheck?'checked':''}> Check spelling while typing (browser dictionary)</label>
   <label class="checkRow"><input type="checkbox" id="optAutosave" ${OP.S.autosave!==false?'checked':''}> Autosave work in this browser</label>
   <p class="small mut">Ruler guides: drag from a ruler. Re-zero: drag the ⊕ corner. Enlarge rulers: View → zoom (ruler ticks follow the zoom).</p>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{
     st.unit=$('#optUnit').value;st.gridSpacing=parseFloat($('#optGrid').value);
     st.showRulers=$('#optRulers').checked;st.showGrid=$('#optGridOn').checked;st.showMarginGuides=$('#optMargins').checked;
     OP.S.settingsSnap=$('#optSnap').checked;OP.S.spellcheck=$('#optSpell').checked;OP.S.autosave=$('#optAutosave').checked;
     OP.renderAll();
   }}]);
  const us=$('#optUnit'); us.onchange=()=>{OP.S.doc.settings.unit=us.value;OP.renderAll();};
};
OP.docPropertiesDialog=()=>{
  const doc=OP.S.doc,md=doc.metadata;
  const field=(id,label,val)=>`<div class="fRow"><label>${label}</label><input type="text" id="${id}" value="${OP.esc(val||'')}"></div>`;
  OP.showModal('Document Properties (metadata, Ch.7)',
   field('mdTitle','Title',md.title||doc.title)+field('mdAuthor','Author',md.author)+field('mdCompany','Company',md.company)+field('mdManager','Manager',md.manager)+field('mdSubject','Subject',md.subject)+field('mdCategory','Category',md.category)+field('mdKeywords','Keywords (separated by ;)',md.keywords)+
   `<div class="fRow"><label>Comments</label><textarea id="mdComments" rows="3">${OP.esc(md.comments||'')}</textarea></div>
    <p class="small mut">Created: ${OP.esc(doc.created||'—')}<br>Modified: ${OP.esc(doc.modified||'—')}<br>Pages: ${doc.pages.length} • Page size: ${doc.pageSetup.widthIn} × ${doc.pageSetup.heightIn} in ${doc.pageSetup.orientation}</p>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{
     md.title=$('#mdTitle').value;md.author=$('#mdAuthor').value;md.company=$('#mdCompany').value;md.manager=$('#mdManager').value;md.subject=$('#mdSubject').value;md.category=$('#mdCategory').value;md.keywords=$('#mdKeywords').value;md.comments=$('#mdComments').value;
     doc.title=md.title||doc.title;OP.S.dirty=true;OP.renderAll();
   }}]);
};
OP.businessInfoDialog=()=>{
  const doc=OP.S.doc,b=doc.businessInfo;
  const field=(id,label,val)=>`<div class="fRow"><label>${label}</label><input type="text" id="${id}" value="${OP.esc(val||'')}"></div>`;
  OP.showModal('Business Information (Ch.7)',
   `<p class="small mut">These details are reused everywhere: insert them with Insert → Business Info block, into frames as <b>&lt;&lt;CompanyName&gt;&gt;</b> merge-style fields, or into the Business Card template.</p>`+
   field('biCompany','Company name',b.companyName)+field('biAddress','Address',b.address)+field('biPhone','Phone',b.phone)+field('biEmail','E-mail',b.email)+field('biWebsite','Website',b.website)+field('biTagline','Tagline',b.tagline)+
   `<div class="fRow"><label>Logo picture</label><input type="file" id="biLogo" accept="image/*">${b.logoSrc?'<span class="small">✓ logo set</span>':''}</div>`,
   [{label:'Cancel'},{label:'Insert Business Info block',onClick:()=>{
     b.companyName=$('#biCompany').value;b.address=$('#biAddress').value;b.phone=$('#biPhone').value;b.email=$('#biEmail').value;b.website=$('#biWebsite').value;b.tagline=$('#biTagline').value;
     const f=$('#biLogo').files[0];
     const insert=()=>{OP.insertBusinessInfoBlock();OP.S.dirty=true;OP.renderAll();};
     if(f)OP.readFileAsDataURL(f).then(u=>{b.logoSrc=u;insert();});else insert();
     return 'keep';
   }},{label:'OK',primary:true,onClick:()=>{
     b.companyName=$('#biCompany').value;b.address=$('#biAddress').value;b.phone=$('#biPhone').value;b.email=$('#biEmail').value;b.website=$('#biWebsite').value;b.tagline=$('#biTagline').value;
     const f=$('#biLogo').files[0];
     if(f)OP.readFileAsDataURL(f).then(u=>{b.logoSrc=u;OP.renderAll();});
     OP.S.dirty=true;OP.renderAll();
   }}]);
};
OP.insertBusinessInfoBlock=()=>{
  const b=OP.S.doc.businessInfo;
  const logo=b.logoSrc?b.logoSrc:'';
  const objs=[];
  if(logo)objs.push(OP.newObject('picture',{x:0.4,y:0.3,w:1.1,h:1.1,src:logo,name:'Business logo'}));
  const tx=logo?1.7:0.4;
  objs.push(OP.newObject('textbox',{x:tx,y:0.3,w:3.4,h:1.4,name:'Business Information',html:'<p style="font-size:14pt;font-weight:bold"><<CompanyName>></p><p style="font-size:10pt"><<CompanyAddress>><br><<CompanyPhone>> • <<CompanyEmail>><br><<CompanyWebsite>></p>'}));
  /* group positioning: shift to centre */
  const totals=objs.reduce((a,o)=>Math.max(a,o.x+o.w),0);
  const dims=OP.pageDims(OP.S.doc);const dx=(dims.w-totals)/2-0.4;
  objs.forEach(o=>{o.x=OP.round(o.x+dx,2);o.y=OP.round(o.y+2,2);});
  const gid=OP.uid();objs.forEach(o=>o.groupId=gid);
  OP.pushHistory();const page=OP.S.doc.pages[OP.S.pageIdx];objs.forEach(o=>page.objects.push(o));
  OP.S.selIds=new Set(objs.map(o=>o.id));OP.renderAll();
  OP.toast('Business Information block inserted — edit the values in File → Info → Business Information.');
};
/* ---------- Design Checker (Ch.7) ---------- */
OP.runDesignChecker=()=>{
  const doc=OP.S.doc,dims=OP.pageDims(doc);const issues=[];
  const flows=OP._flows||{overflow:{}};
  Object.keys(flows.overflow||{}).forEach(id=>{
    const l=OP.locate(id);if(l)issues.push({sev:'err',pageIdx:l.pageIdx,objId:id,msg:`Text overflows “${l.obj.name}” — resize the frame or link it to the next text box.`});
  });
  doc.pages.forEach((page,pi)=>{
    page.objects.forEach(o=>{
      if(o.x<0||o.y<0||o.x+o.w>dims.w+0.02||o.y+o.h>dims.h+0.02)issues.push({sev:'warn',pageIdx:pi,objId:o.id,msg:`“${o.name}” extends beyond the page edge and may be clipped when printed.`});
      if(o.type==='textbox'){
        const txt=OP.htmlToText(o.html);
        if(!txt.trim())issues.push({sev:'warn',pageIdx:pi,objId:o.id,msg:`Empty text box “${o.name}” will print as a blank frame.`});
        if(o.fill&&o.fill.type==='solid'&&o.color){
          const cr=OP.contrast(o.color,o.fill.color);
          if(cr<3)issues.push({sev:'warn',pageIdx:pi,objId:o.id,msg:`Low text contrast in “${o.name}” (${cr.toFixed(1)}:1) — hard to read.`});
        }
      }
      if(o.type==='picture'){
        if(!o.src)issues.push({sev:'info',pageIdx:pi,objId:o.id,msg:`Picture frame “${o.name}” has no picture yet (placeholder).`});
        else if(!o.caption)issues.push({sev:'info',pageIdx:pi,objId:o.id,msg:`Picture “${o.name}” has no caption.`});
        if(o.w<0.6||o.h<0.6)issues.push({sev:'warn',pageIdx:pi,objId:o.id,msg:`Picture “${o.name}” is very small — detail may be lost at print size.`});
      }
      if(o.type==='wordart'&&!String(o.text||'').trim())issues.push({sev:'err',pageIdx:pi,objId:o.id,msg:`WordArt “${o.name}” has no text.`});
    });
    /* overlap check (only heavy overlaps) */
    for(let i=0;i<page.objects.length;i++)for(let j=i+1;j<page.objects.length;j++){
      const a=page.objects[i],b=page.objects[j];
      const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x));
      const iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
      const inter=ix*iy; const smaller=Math.min(a.w*a.h,b.w*b.h)||1;
      if(inter/smaller>0.85&&inter>0.25)issues.push({sev:'info',pageIdx:pi,objId:a.id,msg:`“${a.name}” almost completely covers “${b.name}” — check layering (Arrange → Bring Forward / Send Backward).`});
    }
  });
  if(doc.pages.length===0)issues.push({sev:'err',pageIdx:0,objId:null,msg:'Document has no pages.'});
  return issues;
};
OP.designCheckerDialog=()=>{
  const issues=OP.runDesignChecker();
  const body=issues.length?issues.map((it,i)=>`<div class="issue ${it.sev}" data-issue="${i}"><span>${it.sev==='err'?'⛔':it.sev==='warn'?'⚠':'ℹ'}</span><span>${OP.esc(it.msg)}</span></div>`).join(''):'<p style="padding:14px 4px">✓ <b>No design problems found.</b> All frames fit the page, no text overflows, and text contrast is readable.</p>';
  const m=OP.showModal('Design Checker (Ch.7)',`<p class="small mut mb">Click an issue to jump to that object. ${issues.length} issue(s) found.</p>${body}`,[{label:'Close',primary:true}],{wide:false});
  $$('.issue',m).forEach(el=>el.onclick=()=>{
    const it=issues[+el.dataset.issue];OP.closeModal();
    OP.S.pageIdx=it.pageIdx;
    if(it.objId)OP.selectObject(it.objId,{});
    OP.renderAll();
    const w=$(`.pageWrap[data-wrapidx="${it.pageIdx}"]`);w&&w.scrollIntoView({behavior:'smooth',block:'center'});
    if(it.objId)setTimeout(()=>{const el2=$(`#pages .obj[data-oid="${CSS.escape(it.objId)}"]`);el2&&el2.scrollIntoView({behavior:'smooth',block:'center'});},80);
  });
};
/* ---------- building blocks (Ch.4) ---------- */
OP.builtInBlocks=()=>{
  const b=OP.S.doc.businessInfo;
  return[
   {id:'bb-header',name:'Header band',make:()=>[OP.newObject('shape',{shape:'rect',x:0.5,y:0.4,w:7.5,h:0.9,fill:OP.solidFill(OP.schemeColors(OP.S.doc.colorScheme)[0]),line:{style:'none'}}),OP.newObject('textbox',{x:0.7,y:0.6,w:7.1,h:0.5,fontSize:20,color:'#ffffff',html:'<p><b>Header Title</b></p>'})]},
   {id:'bb-footer',name:'Footer with page number',make:()=>[OP.newObject('textbox',{x:2.5,y:10.4,w:3.5,h:0.35,fontSize:10,color:'#808080',html:'<p style="text-align:center">Page {PAGE} of {NUMPAGES}</p>'})]},
   {id:'bb-callout',name:'Starburst callout',make:()=>[OP.newObject('shape',{shape:'explosion',x:3,y:3,w:2.2,h:2.2,fill:OP.solidFill('#FFC000'),line:{color:'#BF8F00',width:1.5,style:'solid'},html:'<p style="text-align:center;font-weight:bold;font-size:14pt;color:#7B2D26">WOW!</p>',fontSize:14,color:'#7B2D26'})]},
   {id:'bb-rule',name:'Decorative rule',make:()=>[OP.newObject('shape',{shape:'rect',x:1.5,y:4,w:5.5,h:0.07,fill:OP.solidFill(OP.schemeColors(OP.S.doc.colorScheme)[1]),line:{style:'none'}}),OP.newObject('icon',{clipId:'star',x:4.15,y:3.78,w:0.5,h:0.5})]},
   {id:'bb-contact',name:'Contact block (Business Info)',make:()=>[OP.newObject('textbox',{x:1,y:4,w:4,h:1.6,html:'<p style="font-size:13pt;font-weight:bold"><<CompanyName>></p><p style="font-size:11pt"><<CompanyAddress>><br><<CompanyPhone>><br><<CompanyEmail>></p>'})]},
  ];
};
OP.insertObjectsFresh=objs=>{
  const fresh=objs.map(o=>{const c=JSON.parse(JSON.stringify(o));c.id=OP.uid();return c;});
  /* remap links */
  const idmap={};objs.forEach((o,i)=>idmap[o.id]=fresh[i].id);
  fresh.forEach(o=>{if(o.linkNext&&idmap[o.linkNext])o.linkNext=idmap[o.linkNext];if(o.linkPrev&&idmap[o.linkPrev])o.linkPrev=idmap[o.linkPrev];});
  const gid=OP.uid(); if(fresh.length>1)fresh.forEach(o=>o.groupId=gid);
  OP.pushHistory();
  const page=OP.S.doc.pages[OP.S.pageIdx];fresh.forEach(o=>page.objects.push(o));
  OP.S.selIds=new Set(fresh.map(o=>o.id));OP.renderAll();
  return fresh;
};
OP.buildingBlocksMenu=anchor=>{
  const doc=OP.S.doc;
  const all=[...OP.builtInBlocks(),...doc.buildingBlocks];
  const html='<div class="popTitle">Building Blocks (Ch.4)</div>'+all.map((b,i)=>`<button class="rbtn" data-block="${i}" style="width:100%;justify-content:flex-start;margin:2px 0">▦ ${OP.esc(b.name)}</button>`).join('')+`<div class="small mut mt">Tip: select objects, then Insert → “Save selection as Building Block” to reuse your own designs.</div>`;
  const pop=OP.showPopover(anchor,html,280);
  $$('[data-block]',pop).forEach(el=>el.onclick=()=>{
    const b=all[+el.dataset.block];OP.closePopover();
    const objs=b.make?b.make():b.objects;
    OP.insertObjectsFresh(objs);
  });
};
OP.saveBuildingBlockDialog=()=>{
  const objs=OP.getSelectedObjects();
  if(!objs.length){OP.toast('Select one or more objects first, then save them as a building block.');return;}
  OP.askTextDialog('Save as Building Block','Block name:','My block',name=>{
    if(!name)return;
    OP.pushHistory();
    const copies=objs.map(o=>{const c=JSON.parse(JSON.stringify(o));return c;});
    OP.S.doc.buildingBlocks.push({id:OP.uid(),name,objects:copies});
    OP.toast('Building block “'+name+'” saved — find it under Insert → Building Blocks.');
  });
};
/* ---------- align menu ---------- */
OP.alignMenu=anchor=>{
  const btn=(act,label)=>`<button class="rbtn" data-alignact="${act}" style="width:100%;justify-content:flex-start;margin:2px 0">${label}</button>`;
  const html='<div class="popTitle">Align / Arrange</div>'+
   btn('left','Align Left')+btn('centerH','Align Centre Horizontally')+btn('right','Align Right')+
   btn('top','Align Top')+btn('middleV','Align Middle Vertically')+btn('bottom','Align Bottom')+
   '<div class="popTitle" style="margin-top:8px">Distribute</div>'+btn('distH','Distribute Horizontally')+btn('distV','Distribute Vertically')+
   '<div class="popTitle" style="margin-top:8px">Relative to</div><label class="checkRow"><input type="checkbox" id="alignToPage"> Align to page (instead of selection)</label>';
  const pop=OP.showPopover(anchor,html,260);
  $$('[data-alignact]',pop).forEach(b=>b.onclick=()=>{const toPage=$('#alignToPage',pop).checked;OP.closePopover();OP.alignObjects(b.dataset.alignact,toPage);});
};
OP.alignObjects=(kind,toPage)=>{
  const doc=OP.S.doc;const objs=OP.expandGroups([...OP.S.selIds]);
  const list=[...objs].map(id=>OP.locate(id)?.obj).filter(o=>o&&!o.locked);
  if(list.length<1){OP.toast('Select at least one object to align.');return;}
  OP.pushHistory();const dims=OP.pageDims(doc),m=doc.pageSetup.margins;
  let bx,by,bw,bh;
  if(toPage||list.length===1){bx=m.left;by=m.top;bw=dims.w-m.left-m.right;bh=dims.h-m.top-m.bottom;}
  else{bx=Math.min(...list.map(o=>o.x));by=Math.min(...list.map(o=>o.y));bw=Math.max(...list.map(o=>o.x+o.w))-bx;bh=Math.max(...list.map(o=>o.y+o.h))-by;}
  list.forEach(o=>{
    if(kind==='left')o.x=bx; if(kind==='centerH')o.x=bx+(bw-o.w)/2; if(kind==='right')o.x=bx+bw-o.w;
    if(kind==='top')o.y=by; if(kind==='middleV')o.y=by+(bh-o.h)/2; if(kind==='bottom')o.y=by+bh-o.h;
  });
  if(kind==='distH'&&list.length>2){const sorted=[...list].sort((a,b)=>a.x-b.x);const total=sorted.reduce((a,o)=>a+o.w,0);const gap=(bw-total)/(sorted.length-1);let x=bx;sorted.forEach(o=>{o.x=x;x+=o.w+gap;});}
  if(kind==='distV'&&list.length>2){const sorted=[...list].sort((a,b)=>a.y-b.y);const total=sorted.reduce((a,o)=>a+o.h,0);const gap=(bh-total)/(sorted.length-1);let y=by;sorted.forEach(o=>{o.y=y;y+=o.h+gap;});}
  list.forEach(o=>{o.x=OP.round(o.x,3);o.y=OP.round(o.y,3);});
  OP.renderAll();
};
/* ---------- shape/picture fill menus ---------- */
OP.shapeFillMenu=anchor=>{
  const o=OP.selectedObj();if(!o){OP.toast('Select a shape, text box or picture frame first.');return;}
  const html=`<div class="popTitle">Fill Effects (Ch.3)</div>
   <div id="fillSw"></div>
   <div class="popTitle" style="margin-top:10px">Gradient</div>
   <div style="display:flex;flex-wrap:wrap;gap:5px">${OP.GRADIENTS.map((g,i)=>`<div class="galItem" data-grad="${i}" style="width:52px;height:34px;background:linear-gradient(135deg,${g[0]},${g[1]})" title="${g[0]} → ${g[1]}"></div>`).join('')}</div>
   <div class="popTitle" style="margin-top:10px">Pattern / Texture</div>
   <div class="btnRow">${OP.PATTERNS.map(p=>`<button class="pbtn" data-pat="${p.id}">${p.label}</button>`).join('')}<button class="pbtn" data-filltype="texture">Texture</button><button class="pbtn" data-filltype="none">No fill</button></div>
   <div class="fRow" style="margin-top:8px"><label style="width:110px;flex-basis:110px">Picture fill</label><input type="file" id="fillImgFile" accept="image/*"></div>`;
  const pop=OP.showPopover(anchor,html,340);
  $('#fillSw',pop).innerHTML=OP.swatchGridHTML();
  OP.bindSwatches(pop,c=>{OP.pushHistory();o.fill=OP.solidFill(c);OP.closePopover();OP.renderAll();});
  $$('[data-grad]',pop).forEach(el=>el.onclick=()=>{const g=OP.GRADIENTS[+el.dataset.grad];OP.pushHistory();o.fill={type:'gradient',color:g[0],color2:g[1],angle:45};OP.closePopover();OP.renderAll();});
  $$('[data-pat]',pop).forEach(el=>el.onclick=()=>{OP.pushHistory();const base=o.fill&&o.fill.color?o.fill.color:'#4472C4';o.fill={type:'pattern',color:base,color2:'#ED7D31',pattern:el.dataset.pat,patternColor:OP.shade(base,-0.35),angle:45};OP.closePopover();OP.renderAll();});
  $$('[data-filltype]',pop).forEach(el=>el.onclick=()=>{OP.pushHistory();const t=el.dataset.filltype;if(t==='none')o.fill={type:'none',color:'#ffffff'};else o.fill={type:'texture',color:(o.fill||{}).color||'#4472C4',color2:'#ED7D31',angle:45};OP.closePopover();OP.renderAll();});
  const fi=$('#fillImgFile',pop);fi.onchange=()=>{const f=fi.files[0];if(!f)return;OP.readFileAsDataURL(f).then(u=>{OP.pushHistory();o.fill={type:'image',color:'#ffffff',src:u,angle:45};OP.closePopover();OP.renderAll();});};
};
OP.picShapeMenu=anchor=>{
  const o=OP.selectedObj();if(!o||o.type!=='picture'){OP.toast('Select a picture frame first.');return;}
  const opts=[['rect','Rectangle'],['round','Rounded'],['circle','Circle'],['diamond','Diamond'],['hexagon','Hexagon'],['octagon','Octagon'],['star','Star'],['arch','Arch top']];
  const html='<div class="popTitle">Picture Shape (Ch.3)</div><div style="display:flex;flex-wrap:wrap;gap:6px">'+opts.map(([v,l])=>`<button class="pbtn ${o.clip===v?'on':''}" data-clipshape="${v}">${l}</button>`).join('')+'</div>';
  const pop=OP.showPopover(anchor,html,300);
  $$('[data-clipshape]',pop).forEach(b=>b.onclick=()=>{OP.pushHistory();o.clip=b.dataset.clipshape;OP.closePopover();OP.renderAll();});
};
OP.tableStyleMenu=anchor=>{
  const o=OP.selectedObj();if(!o||o.type!=='table'){OP.toast('Select a table first.');return;}
  const html='<div class="popTitle">Table Styles (Ch.6)</div>'+OP.TABLE_STYLES.map(s=>`<button class="rbtn" data-tstyle="${s}" style="width:100%;justify-content:flex-start;margin:2px 0">${o.styleName===s?'●':'○'} ${s}</button>`).join('');
  const pop=OP.showPopover(anchor,html,240);
  $$('[data-tstyle]',pop).forEach(b=>b.onclick=()=>{OP.pushHistory();OP.applyTableStyle(o,b.dataset.tstyle,OP.S.doc);OP.closePopover();OP.renderAll();});
};
OP.cellFillMenu=anchor=>{
  const o=OP.selectedObj();if(!o||o.type!=='table'){OP.toast('Select a table first.');return;}
  const html='<div class="popTitle">Cell Fill</div><div id="cellSw"></div><div class="small mut mt">Tip: double-click a cell to select it, then apply a fill just to that cell.</div>';
  const pop=OP.showPopover(anchor,html,300);
  $('#cellSw',pop).innerHTML=OP.swatchGridHTML();
  OP.bindSwatches(pop,c=>{
    OP.pushHistory();
    if(OP.S.selCell&&OP.S.selCell.objId===o.id){const cell=o.cells[OP.S.selCell.r][OP.S.selCell.c];cell.fill=OP.solidFill(c);if(OP.luminance(c)<0.35)cell.color='#ffffff';}
    else o.cells.forEach(row=>row.forEach(cell=>{if(!cell._hidden)cell.fill=OP.solidFill(c);}));
    OP.closePopover();OP.renderAll();
  });
};
/* ---------- mail merge dialogs (Ch.10) ---------- */
OP.mergeFieldMenu=anchor=>{
  const mm=OP.S.doc.mailMerge;
  if(!mm.records||!mm.records.length){OP.toast('Select recipients first (Mailings → Select Recipients) — load a CSV or type records.');OP.openRecipientsDialog&&OP.openRecipientsDialog();return;}
  const fields=mm.fields.length?mm.fields:Object.keys(mm.records[0]);
  const html='<div class="popTitle">Insert Merge Field</div>'+fields.map(f=>`<button class="rbtn mergeFieldBtn" data-field="${OP.esc(f)}" style="width:100%;justify-content:flex-start;margin:2px 0">&lt;&lt;${OP.esc(f)}&gt;&gt;</button>`).join('');
  const pop=OP.showPopover(anchor,html,240);
  $$('.mergeFieldBtn',pop).forEach(b=>b.onclick=()=>{OP.closePopover();OP.insertMergeField(b.dataset.field);});
};
OP.insertMergeField=field=>{
  const token='<<'+field+'>>';
  const ed=document.querySelector('[contenteditable="true"]');
  if(ed){ed.focus();document.execCommand('insertText',false,token);
    const objEl=ed.closest('.obj');const loc=objEl&&OP.locate(objEl.dataset.oid);
    if(loc)loc.obj.html=ed.innerHTML;
    return;
  }
  const sel=OP.selectedObj();
  if(sel&&(sel.type==='textbox'||sel.type==='shape')){OP.pushHistory();sel.html=(sel.html||'')+'<p>'+OP.esc(token)+'</p>';OP.renderAll();}
  else{const p=OP.centerOnPage(3,0.7);const o=OP.addObjectToCurrentPage(OP.newObject('textbox',{x:p.x,y:p.y,w:3,h:0.7,html:'<p>'+OP.esc(token)+'</p>'}));OP.enterTextEdit(o.id);}
};
OP.openRecipientsDialog=()=>{
  const mm=OP.S.doc.mailMerge;
  const ensure=()=>{if(!mm.records){mm.records=[];mm.fields=['FirstName','LastName','Address','City','Email'];mm.records.push({FirstName:'Alex',LastName:'Morgan',Address:'12 Oak Street',City:'Springfield',Email:'alex@example.com'},{FirstName:'Priya',LastName:'Sharma',Address:'4 Lake Road',City:'Kolkata',Email:'priya@example.com'});}};
  ensure();
  const fields=mm.fields;
  const rows=mm.records.map((r,i)=>{
    const included=r._include!==false&&!r._filtered;
    return`<tr data-rec="${i}"><td><input type="checkbox" class="recChk" ${included?'checked':''}></td>${fields.map(f=>`<td>${OP.esc(r[f]??'')}</td>`).join('')}<td>${r._filtered?'<span class="small" style="color:#C00000">filtered out</span>':''}</td></tr>`;
  }).join('');
  OP.showModal('Mail Merge Recipients (Ch.10)',
   `<p class="small mut mb">${mm.records.length} record(s). Untick records to exclude them from the merge. Columns come from your CSV data source.</p>
    <div style="max-height:300px;overflow:auto;border:1px solid #e5d2d9;border-radius:6px"><table class="mini"><thead><tr><th>Include</th>${fields.map(f=>`<th>${OP.esc(f)}</th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btnRow mt">
      <button class="pbtn" id="recAdd">＋ Add record…</button>
      <button class="pbtn" id="recDel">Delete ticked</button>
      <button class="pbtn" id="recAll">Select all</button>
      <button class="pbtn" id="recNone">Clear all</button>
      <button class="pbtn" id="recLoadCsv">Load CSV file…</button>
      <input type="file" id="recCsvFile" accept=".csv,.tsv,.txt" style="display:none">
    </div>`,
   [{label:'Cancel'},{label:'OK',primary:true,onClick:()=>{
     $$('.recChk').forEach(ch=>{const tr=ch.closest('tr');const i=+tr.dataset.rec;mm.records[i]._include=ch.checked;});
     OP.S.dirty=true;OP.renderAll();OP.toast('Recipient list updated: '+mm.records.filter(r=>r._include!==false&&!r._filtered).length+' included.');
   }}],{wide:true});
  const add=$('#recAdd');add.onclick=()=>{
    const body=fields.map(f=>`<div class="fRow"><label>${OP.esc(f)}</label><input type="text" data-newrec="${OP.esc(f)}"></div>`).join('');
    OP.showModal('Add Recipient','',[{label:'Cancel'},{label:'Add',primary:true,onClick:()=>{
      const rec={};$$('[data-newrec]').forEach(inp=>rec[inp.dataset.newrec]=inp.value);
      mm.records.push(rec);OP.openRecipientsDialog();
    }}]);
    $('.modalBody').innerHTML=body;
  };
  const del=$('#recDel');del.onclick=()=>{
    const keep=[];
    $$('.recChk').forEach((ch,i)=>{if(!ch.checked)keep.push(mm.records[i]);});
    /* also keep filtered-included handling simple: ticked=keep */
    mm.records=keep.length?keep:mm.records;
    OP.openRecipientsDialog();
  };
  const all=$('#recAll');all.onclick=()=>{$$('.recChk').forEach(c=>c.checked=true);};
  const none=$('#recNone');none.onclick=()=>{$$('.recChk').forEach(c=>c.checked=false);};
  const lc=$('#recLoadCsv'),lf=$('#recCsvFile');
  lc.onclick=()=>lf.click();
  lf.onchange=()=>{const f=lf.files[0];if(!f)return;OP.readFileAsText(f).then(t=>{
    const rows2=OP.parseCSV(t);if(rows2.length<2){OP.toast('CSV needs a header row plus at least one record.');return;}
    mm.fields=rows2[0].map(h=>h.trim());
    mm.records=rows2.slice(1).map(r=>{const o={};mm.fields.forEach((h,i)=>o[h]=r[i]||'');return o;});
    OP.S.dirty=true;OP.openRecipientsDialog();OP.toast(mm.records.length+' records loaded.');
  });};
};
OP.mergeFilterDialog=()=>{
  const mm=OP.S.doc.mailMerge;
  if(!mm.records||!mm.records.length){OP.toast('Load recipients first (Mailings → Select Recipients).');return;}
  const fields=mm.fields.length?mm.fields:Object.keys(mm.records[0]);
  OP.showModal('Filter Recipients (Ch.10)',
   `<div class="fRow"><label>Field</label><select id="mfField">${fields.map(f=>`<option>${OP.esc(f)}</option>`).join('')}</select></div>
   <div class="fRow"><label>Condition</label><select id="mfOp"><option value="eq">is equal to</option><option value="contains">contains</option><option value="neq">is not equal to</option><option value="notempty">is not empty</option><option value="gt">is greater than</option><option value="lt">is less than</option></select></div>
   <div class="fRow"><label>Compare to</label><input type="text" id="mfVal" placeholder="value"></div>
   <label class="checkRow"><input type="checkbox" id="mfOnly"> Only show matching records (filter the rest out of the merge)</label>
   <div class="btnRow mt"><button class="pbtn" id="mfClear">Clear filter (show all)</button></div>`,
   [{label:'Cancel'},{label:'Apply filter',primary:true,onClick:()=>{
     const f=$('#mfField').value,op=$('#mfOp').value,val=$('#mfVal').value.trim(),only=$('#mfOnly').checked;
     let kept=0;
     mm.records.forEach(r=>{
       const cur=String(r[f]??'');
       let match=false;
       if(op==='eq')match=cur.toLowerCase()===val.toLowerCase();
       else if(op==='neq')match=cur.toLowerCase()!==val.toLowerCase();
       else if(op==='contains')match=cur.toLowerCase().includes(val.toLowerCase());
       else if(op==='notempty')match=cur.trim()!=='';
       else if(op==='gt')match=parseFloat(cur)>parseFloat(val);
       else if(op==='lt')match=parseFloat(cur)<parseFloat(val);
       r._filtered=only?!match:false;
       if(!r._filtered)kept++;
     });
     OP.S.dirty=true;OP.renderAll();
     OP.toast('Filter applied — '+kept+' of '+mm.records.length+' recipients will be merged.');
   }}]);
  $('#mfClear').onclick=()=>{mm.records.forEach(r=>r._filtered=false);OP.closeModal();OP.renderAll();OP.toast('Filter cleared — all records included.');};
};
/* ---------- help (Ch.1 tour + shortcuts) ---------- */
OP.helpDialog=()=>{
  const rows=[
   ['File → New / Open / Save','Backstage (purple File tab): templates, .opub files, autosave.'],
   ['Ctrl+N / O / S / P','New, Open, Save, Print.'],
   ['Text Box tool','Insert → Text Box, then drag on the page. Double-click to type; Esc to stop.'],
   ['Link text boxes','Select a box → Text Box tab → “Link to Next Box”, then click the next box. Overflow (⤓) flows on.'],
   ['Pictures','Insert → Picture (file, online URL, or drag & drop an image onto the page). Crop/filters/shape: Picture Format tab + Properties pane.'],
   ['Shapes & lines','Insert → Shapes gallery (34 shapes) or drag-draw; style on Shape Format tab: fills (solid/gradient/pattern/picture/texture), outline, shadow, 3-D bevel & tilt.'],
   ['WordArt','Insert → WordArt: arch, wave, circle, outline… Double-click a WordArt to edit its words.'],
   ['Tables & charts','Insert → Table… / Chart…, or Import Spreadsheet (CSV) straight into a table. Double-click a chart to edit its data.'],
   ['Colour Schemes','Page Design → Colour Schemes recolours the whole publication (Ch.4).'],
   ['Master Page','Page Design → Master Page: footer/page-number objects repeat on every page. “Done Editing Master” to return.'],
   ['Guides & rulers','Drag from a ruler to add a guide; drag ⊕ corner to re-zero; View tab for grid/units/snap.'],
   ['Design Checker','Review → Design Checker finds overflow, blank frames, low contrast and off-page objects (Ch.7).'],
   ['Mail Merge','Mailings: Select Recipients (CSV) → Insert Merge Field → Preview → Finish & Merge (new pages, ZIP of .opub files, or .eml e-mails) — Ch.10.'],
   ['Publish','File → Export: PDF (via Print), HTML website (Ch.9), PNG per page, or Pack and Go ZIP (Ch.8).'],
   ['Ctrl+Z / Ctrl+Y','Undo / Redo history.'],
   ['Ctrl+D','Duplicate selected objects.'],
   ['Arrow keys','Nudge selection (Shift = bigger step). Tab cycles objects on the page.'],
   ['Ctrl+wheel','Zoom the page.'],
  ];
  OP.showModal('Help — tour & shortcuts',
   `<p><b>Open Publisher</b> is a desktop-publishing app modelled on Microsoft Publisher. Every chapter of <i>Using Microsoft® Publisher 2010</i> (Posey) maps to a feature:</p>
    <table class="mini helpTable"><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table>
    <p class="small mut mt">Files saved by Open Publisher use the <b>.opub</b> format (JSON-based, living in File → Save). Export PDF / HTML / PNG to share anywhere. Classic binary <b>.pub</b> files cannot be opened — Microsoft never published that format; use Publisher once to export PDF and rebuild, or recreate with our templates.</p>`,
   [{label:'Close',primary:true}],{wide:true});
};
})(OP);
