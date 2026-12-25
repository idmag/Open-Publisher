/* Open Publisher — ribbon actions, Backstage, Properties & Selection panes, clipboard */
window.OP=window.OP||{};
(function(OP){
"use strict";
const $=OP.$,$$=OP.$$;
const FONT_SIZES=[8,9,10,11,12,14,16,18,20,24,28,32,36,40,44,48,54,60,66,72,80,96];
/* ---------- tabs & zoom ---------- */
OP.activateTab=tab=>{
  OP.S.activeTab=tab;
  $$('.rtab[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  $$('.ribbonPanel').forEach(p=>p.classList.toggle('active',p.dataset.panel===tab));
};
OP.setZoom=z=>{
  OP.S.zoom=OP.clamp(z,0.15,4);
  OP.renderAll();
};
OP.zoomFit=()=>{
  const sc=$('#canvasScroll');if(!sc)return;
  const dims=OP.pageDims(OP.S.doc);
  const pagesAcross=OP.S.view==='two'?2:1;
  const availW=sc.clientWidth-90, availH=sc.clientHeight-90;
  const z=Math.min(availW/((dims.w*pagesAcross+ (pagesAcross>1?0.1:0))*96), availH/(dims.h*96));
  OP.setZoom(OP.clamp(z,0.15,4));
};
OP.zoomFitWidth=()=>{
  const sc=$('#canvasScroll');if(!sc)return;
  const dims=OP.pageDims(OP.S.doc);const pagesAcross=OP.S.view==='two'?2:1;
  OP.setZoom(OP.clamp((sc.clientWidth-90)/((dims.w*pagesAcross)*96),0.15,4));
};
/* ---------- clipboard / arrangement ---------- */
OP.copySelection=()=>{
  const objs=OP.getSelectedObjects();if(!objs.length){OP.toast('Nothing selected to copy.');return;}
  OP.S.clipboard=objs.map(o=>JSON.parse(JSON.stringify(o)));
  OP.toast(objs.length+' object(s) copied.');
};
OP.pasteSelection=()=>{
  if(!OP.S.clipboard||!OP.S.clipboard.length){OP.toast('Clipboard is empty — copy something first (Ctrl+C).');return;}
  OP.pushHistory();
  const page=OP.S.doc.pages[OP.S.pageIdx];const dims=OP.pageDims(OP.S.doc);
  const fresh=OP.S.clipboard.map(o=>{const c=JSON.parse(JSON.stringify(o));c.id=OP.uid();c.x=OP.round(Math.min(c.x+0.25,dims.w-0.3),2);c.y=OP.round(Math.min(c.y+0.25,dims.h-0.3),2);return c;});
  const idmap={};OP.S.clipboard.forEach((o,i)=>idmap[o.id]=fresh[i].id);
  fresh.forEach(o=>{if(o.linkNext&&idmap[o.linkNext])o.linkNext=idmap[o.linkNext];if(o.linkPrev&&idmap[o.linkPrev])o.linkPrev=idmap[o.linkPrev];});
  fresh.forEach(o=>page.objects.push(o));
  OP.S.selIds=new Set(fresh.map(o=>o.id));OP.renderAll();
};
OP.duplicateSelection=()=>{
  const objs=OP.getSelectedObjects();if(!objs.length)return;
  OP.S.clipboard=objs.map(o=>JSON.parse(JSON.stringify(o)));
  OP.pasteSelection();
};
OP.deleteSelection=()=>{
  if(!OP.S.selIds.size)return;
  OP.pushHistory();
  const ids=OP.expandGroups([...OP.S.selIds]);
  ids.forEach(id=>{const l=OP.locate(id);if(l){const i=l.arr.indexOf(l.obj);if(i>=0)l.arr.splice(i,1);}});
  if(OP.S.editingId&&ids.has(OP.S.editingId))OP.S.editingId=null;
  OP.S.selIds=new Set();OP.renderAll();OP.toast('Deleted.');
};
OP.groupSelection=()=>{
  const objs=OP.getSelectedObjects();if(objs.length<2){OP.toast('Select at least two objects to group (Shift-click).');return;}
  OP.pushHistory();const gid=OP.uid();objs.forEach(o=>o.groupId=gid);OP.renderAll();OP.toast('Grouped — they now move & resize together.');
};
OP.ungroupSelection=()=>{
  const sel=OP.getSelectedObjects();if(!sel.length)return;
  OP.pushHistory();
  const targets=OP.expandGroups(sel.map(o=>o.id));
  targets.forEach(id=>{const l=OP.locate(id);if(l)l.obj.groupId=null;});
  OP.renderAll();
};
function reorderSelected(dir){
  const ids=[...OP.S.selIds];if(!ids.length)return;OP.pushHistory();
  ids.forEach(id=>{
    const l=OP.locate(id);if(!l)return;const arr=l.arr;let i=arr.indexOf(l.obj);
    if(dir>0&&i<arr.length-1){arr.splice(i,1);arr.splice(i+1,0,l.obj);}
    if(dir<0&&i>0){arr.splice(i,1);arr.splice(i-1,0,l.obj);}
  });
  OP.renderAll();
}
OP.bringForward=()=>reorderSelected(1);
OP.sendBackward=()=>reorderSelected(-1);
/* ---------- font formatting ---------- */
function editingElementFor(obj){
  if(!obj||obj.type!=='textbox')return null;
  return $(`#pages .obj[data-oid="${CSS.escape(obj.id)}"] .objtxt[contenteditable="true"]`);
}
function saveEditHtml(obj){
  const el=editingElementFor(obj);if(el)obj.html=el.innerHTML;
}
function wrapSelectionWith(styleText){
  const sel=getSelection();if(!sel.rangeCount)return false;
  let range=sel.getRangeAt(0);
  if(range.collapsed){
    try{sel.modify&&sel.modify('extend','left','word');sel.modify&&sel.modify('extend','right','word');range=sel.getRangeAt(0);}catch(e){}
    if(range.collapsed)return false;
  }
  const span=document.createElement('span');span.setAttribute('style',styleText);
  try{range.surroundContents(span);}
  catch(e){const frag=range.extractContents();span.appendChild(frag);range.insertNode(span);}
  const nr=document.createRange();nr.selectNodeContents(span);sel.removeAllRanges();sel.addRange(nr);
  return true;
}
function enterEditSelectAll(obj){
  OP.S.editingId=obj.id;OP.S.selIds=new Set([obj.id]);OP.renderAll();
  const el=$(`#pages .obj[data-oid="${CSS.escape(obj.id)}"] .objtxt`);
  if(el){el.setAttribute('contenteditable','true');el.focus();
    try{const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);}catch(e){}}
  return el;
}
OP.applyFontProp=(prop,value)=>{
  const obj=OP.selectedObj();if(!obj){OP.toast('Select a text box, shape or WordArt object first.');return;}
  const isText=['textbox','shape','wordart'].includes(obj.type);if(!isText)return;
  if(obj.type==='textbox'&&OP.S.editingId===obj.id){
    const map={fontFamily:v=>`font-family:${v}`,fontSize:v=>`font-size:${v}pt`,color:v=>`color:${v}`};
    if(wrapSelectionWith(map[prop](value))){saveEditHtml(obj);OP.S.dirty=true;OP.queueAutosave&&OP.queueAutosave();return;}
    /* collapsed caret: set object-level formatting (applies to box text & new typing) */
  }
  if(prop==='fontSize')value=parseFloat(value);
  OP.pushHistory();obj[prop]=value;OP.renderAll();
};
OP.applyTextCommand=cmd=>{
  const obj=OP.selectedObj();if(!obj)return;
  if(obj.type==='textbox'){
    if(OP.S.editingId!==obj.id)enterEditSelectAll(obj);
    document.execCommand('styleWithCSS',false,true);
    document.execCommand(cmd,false,null);
    saveEditHtml(obj);OP.S.dirty=true;return;
  }
  if(obj.type==='shape'){
    OP.pushHistory();
    if(cmd==='bold')obj.bold=!obj.bold; else if(cmd==='italic')obj.italic=!obj.italic; else if(cmd==='underline')obj.underline=!obj.underline;
    OP.renderAll();return;
  }
  if(obj.type==='wordart'&&cmd==='bold'){/* wordart is always heavy */}
};
OP.doAlign=align=>{
  const obj=OP.selectedObj();
  if(obj&&(obj.type==='textbox'||obj.type==='shape')){
    if(obj.type==='textbox'&&OP.S.editingId===obj.id){
      document.execCommand('styleWithCSS',false,true);
      document.execCommand({
        left:'justifyLeft',center:'justifyCenter',right:'justifyRight',justify:'justifyFull'
      }[align]||'justifyLeft',false,null);
      saveEditHtml(obj);return;
    }
    OP.pushHistory();obj.align=align;OP.renderAll();return;
  }
  OP.toast('Select a text box or shape, or double-click to edit its text first.');
};
/* ---------- master page ---------- */
OP.enterMaster=masterId=>{
  const doc=OP.S.doc;
  const target=masterId||doc.pages[OP.S.pageIdx].masterId||doc.masters[0].id;
  OP.saveEditing&&OP.saveEditing();
  OP.S.editingMasterId=target;OP.S.selIds=new Set();OP.S.editingId=null;
  OP.activateTab&&OP.activateTab('pagedesign');
  OP.renderAll();
  OP.toast('Editing the Master Page — objects added now repeat on every page using this master. Use “Done Editing Master” (yellow bar) to return.');
};
OP.exitMaster=()=>{OP.saveEditing&&OP.saveEditing();OP.S.editingMasterId=null;OP.S.selIds=new Set();OP.renderAll();};
/* ---------- file pickers ---------- */
function pickFile(accept,cb){
  const inp=document.createElement('input');inp.type='file';inp.accept=accept;
  inp.onchange=()=>{if(inp.files[0])cb(inp.files[0]);};
  inp.click();return inp;
}
OP.pickFile=pickFile;
OP.insertPictureViaPicker=()=>{
  const sel=OP.selectedObj();
  pickFile('image/*',f=>{
    if(sel&&sel.type==='picture'){OP.readFileAsDataURL(f).then(src=>{OP.pushHistory();sel.src=src;sel.name=f.name.replace(/\.[^.]+$/,'');OP.renderAll();});}
    else OP.insertPictureFile(f);
  });
};
/* ---------- field / token insertion ---------- */
OP.insertFieldToken=token=>{
  const ed=document.querySelector('[contenteditable="true"]');
  if(ed){ed.focus();document.execCommand('insertText',false,token);const oe=ed.closest('.obj');const loc=oe&&OP.locate(oe.dataset.oid);if(loc)loc.obj.html=ed.innerHTML;return;}
  const sel=OP.selectedObj();
  if(sel&&(sel.type==='textbox'||sel.type==='shape')){OP.pushHistory();sel.html=(sel.html||'')+OP.esc(token);OP.renderAll();}
  else{const p=OP.centerOnPage(3,0.6);const o=OP.addObjectToCurrentPage(OP.newObject('textbox',{x:p.x,y:p.y,w:3,h:0.6,html:'<p style="text-align:center">'+OP.esc(token)+'</p>'}));}
};
/* ---------- actions map ---------- */
const Actions={
 'backstage':()=>OP.openBackstage('new'),
 'backstage-new':()=>OP.openBackstage('new'),
 'open':()=>pickFile('.opub,.json,.oput,.pub',f=>OP.openDocFile(f)),
 'save':()=>OP.saveDoc(false),
 'save-as':()=>OP.saveDoc(true),
 'undo':()=>OP.undo(),'redo':()=>OP.redo(),
 'print':()=>OP.openBackstage('print'),
 'export-pdf':()=>OP.exportPDF(),
 'help':()=>OP.helpDialog(),
 'cut':()=>{OP.copySelection();OP.deleteSelection();},
 'copy':()=>OP.copySelection(),
 'paste':()=>OP.pasteSelection(),
 'duplicate':()=>OP.duplicateSelection(),
 'clearFmt':()=>{
   const o=OP.selectedObj();if(!o)return;
   if(o.type==='textbox'&&OP.S.editingId===o.id){document.execCommand('removeFormat',false,null);saveEditHtml(o);return;}
   OP.pushHistory();if(o.html)o.html=OP.htmlToText(o.html).replace(/\n/g,'<br>');o.wordArtPreset=null;o.bold=o.italic=o.underline=false;OP.renderAll();
 },
 'bullets':()=>{const o=OP.selectedObj();if(o&&o.type==='textbox'){if(OP.S.editingId!==o.id)enterEditSelectAll(o);document.execCommand('insertUnorderedList',false,null);saveEditHtml(o);}else OP.toast('Select a text box and double-click to edit first.');},
 'numbering':()=>{const o=OP.selectedObj();if(o&&o.type==='textbox'){if(OP.S.editingId!==o.id)enterEditSelectAll(o);document.execCommand('insertOrderedList',false,null);saveEditHtml(o);}else OP.toast('Select a text box and double-click to edit first.');},
 'increaseIndent':()=>{if(document.querySelector('[contenteditable="true"]'))document.execCommand('indent',false,null);},
 'decreaseIndent':()=>{if(document.querySelector('[contenteditable="true"]'))document.execCommand('outdent',false,null);},
 'bring-forward':()=>OP.bringForward(),
 'send-backward':()=>OP.sendBackward(),
 'group':()=>OP.groupSelection(),
 'ungroup':()=>OP.ungroupSelection(),
 'tool-textbox':()=>{OP.S.tool='textbox';document.body.style.cursor='text';OP.toast('Drag on the page to draw a text box, then type. (Or just click to place one.)');},
 'tool-line':()=>{OP.S.tool='line';document.body.style.cursor='crosshair';OP.toast('Drag on the page to draw the line.');},
 'align-menu':el=>OP.alignMenu(el),
 'insert-picture':()=>OP.insertPictureViaPicker(),
 'picture-url':()=>OP.pictureURLDialog(),
 'clipart-gallery':el=>OP.clipArtGallery(el),
 'shapes-gallery':el=>OP.shapesGallery(el),
 'wordart-gallery':el=>OP.wordArtGallery(el),
 'wordart-apply':el=>OP.wordArtPresetGallery(el),
 'symbols':el=>OP.symbolsPalette(el),
 'insert-table-dialog':()=>OP.insertTableDialog(),
 'import-spreadsheet':()=>pickFile('.csv,.tsv,.txt',f=>OP.importSpreadsheetFile(f)),
 'import-word':()=>pickFile('.docx',f=>OP.importWordFile(f)),
 'insert-chart-dialog':()=>OP.insertChartDialog(),
 'insert-page-number':()=>OP.insertFieldToken('{PAGE}'),
 'insert-date':()=>OP.insertFieldToken('{DATE}'),
 'save-building-block':()=>OP.saveBuildingBlockDialog(),
 'building-blocks-menu':el=>OP.buildingBlocksMenu(el),
 'business-info-block':()=>OP.insertBusinessInfoBlock(),
 'page-size-menu':el=>OP.pageSizeMenu(el),
 'orientation':()=>{
   const ps=OP.S.doc.pageSetup;OP.pushHistory();
   const t=ps.widthIn;ps.widthIn=ps.heightIn;ps.heightIn=t;ps.orientation=ps.widthIn>ps.heightIn?'landscape':'portrait';ps.sizeName='Custom';
   OP.renderAll();OP.toast('Orientation: '+ps.orientation+' ('+ps.widthIn+' × '+ps.heightIn+' in)');
 },
 'margins-menu':el=>OP.marginsMenu(el),
 'page-setup-dialog':()=>OP.pageSetupDialog(),
 'columns-dialog':()=>OP.columnsDialog(),
 'text-columns-dialog':()=>OP.textColumnsDialog(),
 'background-dialog':()=>OP.backgroundDialog(),
 'guides-menu':el=>OP.guidesMenu(el),
 'toggle-snap':()=>{OP.S.settingsSnap=!(OP.S.settingsSnap!==false);OP.renderAll();OP.toast('Snap to guides '+(OP.S.snapOn()?'ON':'OFF')+'.');},
 'schemes-gallery':el=>OP.schemesGallery(el),
 'templates-open':()=>OP.openBackstage('templates'),
 'edit-master':()=>OP.enterMaster(),
 'add-page':()=>OP.addPageAfter(),
 'duplicate-page':()=>OP.duplicateCurrentPage(),
 'delete-page':()=>OP.deleteCurrentPage(),
 'calendar-dialog':()=>OP.calendarDialog(),
 'link-next':()=>{
   const o=OP.selectedObj();if(!o||o.type!=='textbox'){OP.toast('Select the first (source) text box, then click “Link to Next Box” and click the destination box.');return;}
   OP.S.linkingFrom=o.id;OP.toast('Now click the text box that should receive the overflow text.');
 },
 'break-link':()=>{
   const o=OP.selectedObj();if(!o)return;OP.pushHistory();
   if(o.linkNext){const n=OP.locate(o.linkNext);if(n)n.obj.linkPrev=null;o.linkNext=null;}
   if(o.linkPrev){const p=OP.locate(o.linkPrev);if(p)p.obj.linkNext=null;o.linkPrev=null;}
   OP.renderAll();OP.toast('Text-box link broken.');
 },
 'wrap-toggle':()=>{const o=OP.selectedObj();if(o&&o.type==='textbox'){OP.pushHistory();o.wordWrap=o.wordWrap===false?true:false;OP.renderAll();}},
 'tb-fill-none':()=>{const o=OP.selectedObj();if(o){OP.pushHistory();o.fill={type:'none',color:'#ffffff'};OP.renderAll();}},
 'box-shadow-toggle':()=>{const o=OP.selectedObj();if(o){OP.pushHistory();o.shadow=o.shadow||{};o.shadow.on=!o.shadow.on;if(!o.shadow.blur)o.shadow.blur=6;OP.renderAll();}},
 'box-bevel-toggle':()=>{const o=OP.selectedObj();if(o){OP.pushHistory();o.bevel=!o.bevel;OP.renderAll();}},
 'shape-shadow-toggle':()=>Actions['box-shadow-toggle'](),
 'shape-bevel-toggle':()=>Actions['box-bevel-toggle'](),
 'pic-caption':()=>{
   const o=OP.selectedObj();if(!o||o.type!=='picture'){OP.toast('Select a picture frame first.');return;}
   OP.askTextDialog('Picture Caption','Caption text:',o.caption||'',v=>{OP.pushHistory();o.caption=v;OP.renderAll();});
 },
 'pic-shape-menu':el=>OP.picShapeMenu(el),
 'pic-reset-crop':()=>{const o=OP.selectedObj();if(o&&o.type==='picture'){OP.pushHistory();o.cropX=0;o.cropY=0;o.cropScale=1;OP.renderAll();}},
 'pic-filter-preset':(el)=>{
   const o=OP.selectedObj();if(!o||o.type!=='picture')return;
   const presets={none:{brightness:100,contrast:100,saturate:100,sepia:0,hue:0},bw:{brightness:105,contrast:115,saturate:0,sepia:0,hue:0},sepia:{brightness:102,contrast:100,saturate:85,sepia:65,hue:0},vivid:{brightness:104,contrast:112,saturate:165,sepia:0,hue:0}};
   OP.pushHistory();o.filters=presets[el.dataset.filter]||presets.none;OP.renderAll();
 },
 'pic-gradient-fill':()=>{const o=OP.selectedObj();if(o&&o.type==='picture'){OP.pushHistory();o.fill={type:'gradient',color:'#4472C4',color2:'#ED7D31',angle:45};OP.renderAll();OP.toast('Gradient applied to the picture frame (visible around/placeholder frames).');}},
 'pic-pattern-fill':()=>{const o=OP.selectedObj();if(o&&o.type==='picture'){OP.pushHistory();o.fill={type:'pattern',color:'#D9E2F3',pattern:'dots',patternColor:'#4472C4',angle:45};OP.renderAll();}},
 'pic-tint-apply':()=>{const o=OP.selectedObj();const inp=$('#picTintInp');if(o&&o.type==='picture'&&inp){OP.pushHistory();o.tint=inp.value;OP.renderAll();}},
 'shape-fill-menu':el=>OP.shapeFillMenu(el),
 'table-style-menu':el=>OP.tableStyleMenu(el),
 'table-cell-fill-menu':el=>OP.cellFillMenu(el),
 'table-header-toggle':()=>{const o=OP.selectedObj();if(o&&o.type==='table'){OP.pushHistory();o.headerRow=!o.headerRow;OP.applyTableStyle(o,o.styleName||'Medium Blue',OP.S.doc);OP.renderAll();}},
 'table-add-row':()=>tableAddRowCol('row',1),
 'table-add-col':()=>tableAddRowCol('col',1),
 'table-del-row':()=>tableAddRowCol('row',-1),
 'table-del-col':()=>tableAddRowCol('col',-1),
 'table-distribute':()=>{const o=OP.selectedObj();if(o&&o.type==='table'){OP.pushHistory();o.colW=Array(o.cols).fill(o.w/o.cols);o.rowH=Array(o.rows).fill(o.h/o.rows);OP.renderAll();}},
 'table-merge':()=>{
   const o=OP.selectedObj();if(!o||o.type!=='table'){OP.toast('Select a table and double-click the first cell to merge from.');return;}
   if(!OP.S.selCell||OP.S.selCell.objId!==o.id){OP.toast('Double-click the cell where the merge should start.');return;}
   OP.askTextDialog('Merge Cells','Merge how many columns (including this cell)?','2',v=>{
     const n=OP.clamp(parseInt(v)||2,2,8);const{r,c}=OP.S.selCell;const cell=o.cells[r]&&o.cells[r][c];if(!cell)return;
     OP.pushHistory();cell.colSpan=Math.min(n,o.cols-c);
     for(let k=1;k<cell.colSpan;k++){if(o.cells[r][c+k])o.cells[r][c+k]._hidden=true;}
     OP.renderAll();
   });
 },
 'chart-edit-data':()=>OP.editChartData(),
 'chart-title-edit':()=>{const o=OP.selectedObj();if(o&&o.type==='chart')OP.askTextDialog('Chart Title','Title:',o.title||'',v=>{OP.pushHistory();o.title=v;OP.renderAll();});},
 'chart-labels-toggle':()=>{const o=OP.selectedObj();if(o&&o.type==='chart'){OP.pushHistory();o.showDataLabels=!o.showDataLabels;OP.renderAll();}},
 'chart-legend-toggle':()=>{const o=OP.selectedObj();if(o&&o.type==='chart'){OP.pushHistory();o.showLegend=!o.showLegend;OP.renderAll();}},
 'merge-recipients':()=>OP.openRecipientsDialog(),
 'merge-field-menu':el=>OP.mergeFieldMenu(el),
 'merge-preview-toggle':()=>{
   const mm=OP.S.doc.mailMerge;
   if(!mm.records||!OP.includedRecords().length){OP.toast('Load recipients first (Select Recipients).');OP.openRecipientsDialog();return;}
   mm.preview=!mm.preview;
   if(mm.preview){const idx=mm.records.findIndex(r=>r._include!==false&&!r._filtered);mm.activeRecord=idx<0?0:idx;}
   OP.renderAll();OP.toast(mm.preview?'Previewing merged results — use ‹ › / Record buttons to step through.':'Preview off — showing merge fields again.');
 },
 'merge-record-prev':()=>stepRecord(-1),
 'merge-record-next':()=>stepRecord(1),
 'merge-filter':()=>OP.mergeFilterDialog(),
 'merge-check':()=>OP.mergeCheck(),
 'merge-finish':el=>{
   const html='<div class="popTitle">Finish Mail Merge (Ch.10)</div>'+
    '<button class="rbtn" data-mergefinish="pages" style="width:100%;justify-content:flex-start;margin:3px 0">📄 Create merged pages in this document</button>'+
    '<button class="rbtn" data-mergefinish="files" style="width:100%;justify-content:flex-start;margin:3px 0">🗜 Download one .opub per recipient (ZIP)</button>'+
    '<button class="rbtn" data-mergefinish="email" style="width:100%;justify-content:flex-start;margin:3px 0">✉ E-mail merge (.eml ZIP)</button>';
   const pop=OP.showPopover(el,html,320);
   $$('[data-mergefinish]',pop).forEach(b=>b.onclick=()=>{OP.closePopover();if(b.dataset.mergefinish==='email')OP.mergeEmail();else OP.mergeFinish(b.dataset.mergefinish);});
 },
 'merge-email':()=>OP.mergeEmail(),
 'zoom-fit':()=>OP.zoomFit(),
 'zoom-100':()=>OP.setZoom(1),
 'zoom-fit-width':()=>OP.zoomFitWidth(),
 'zoom-in':()=>OP.setZoom(OP.S.zoom*1.15),
 'zoom-out':()=>OP.setZoom(OP.S.zoom/1.15),
 'toggle-rulers':()=>{OP.S.doc.settings.showRulers=OP.S.doc.settings.showRulers===false?true:false;OP.renderAll();},
 'toggle-grid':()=>{OP.S.doc.settings.showGrid=!OP.S.doc.settings.showGrid;OP.renderAll();},
 'toggle-margin-guides':()=>{OP.S.doc.settings.showMarginGuides=!OP.S.doc.settings.showMarginGuides;OP.renderAll();},
 'show-selection-pane':()=>switchRightPane('sel'),
 'options-dialog':()=>OP.optionsDialog(),
 'design-checker':()=>OP.designCheckerDialog(),
 'spellcheck-toggle':()=>{OP.S.spellcheck=!OP.S.spellcheck;$$('[contenteditable="true"]').forEach(el=>el.setAttribute('spellcheck',OP.S.spellcheck?'true':'false'));OP.renderAll();OP.toast('Spelling check while typing: '+(OP.S.spellcheck?'ON':'OFF'));},
 'doc-properties':()=>OP.docPropertiesDialog(),
 'business-info-dialog':()=>OP.businessInfoDialog(),
 'word-count':()=>{
   const doc=OP.S.doc;let words=0,chars=0;
   OP.allObjects(doc).forEach(x=>{const t=OP.htmlToText(x.obj.html||x.obj.text||'');words+=t.split(/\s+/).filter(Boolean).length;chars+=t.length;});
   OP.infoDialog('Word Count',`<p><b>${words}</b> words • <b>${chars}</b> characters</p><p class="mut">Pages: ${doc.pages.length}<br>Objects: ${OP.allObjects(doc).length}<br>Page size: ${doc.pageSetup.widthIn} × ${doc.pageSetup.heightIn} in (${doc.pageSetup.orientation})</p>`);
 },
};
function stepRecord(dir){
  const mm=OP.S.doc.mailMerge;if(!mm.records){OP.toast('Load recipients first.');return;}
  if(!mm.preview)mm.preview=true;
  const included=mm.records.map((r,i)=>({r,i})).filter(x=>x.r._include!==false&&!x.r._filtered).map(x=>x.i);
  if(!included.length){OP.toast('No included recipients.');return;}
  let pos=included.indexOf(mm.activeRecord); if(pos<0)pos=0;
  pos=(pos+dir+included.length)%included.length;
  mm.activeRecord=included[pos];
  OP.renderAll();
}
function tableAddRowCol(kind,dir){
  const o=OP.selectedObj();if(!o||o.type!=='table'){OP.toast('Select a table first.');return;}
  OP.pushHistory();
  const at=OP.S.selCell&&OP.S.selCell.objId===o.id?(kind==='row'?OP.S.selCell.r:OP.S.selCell.c):null;
  if(kind==='row'&&dir>0){
    const idx=at===null?o.rows:at+1;
    const row=Array.from({length:o.cols},()=>({html:'',fill:{type:'none',color:'#ffffff'},color:'#262626',align:'left',rowSpan:1,colSpan:1}));
    o.cells.splice(idx,0,row);o.rowH.splice(idx,0,0.38);o.rows++;o.h=OP.round(o.rowH.reduce((a,b)=>a+b,0),2);
  }else if(kind==='row'&&dir<0){
    const idx=at===null?o.rows-1:at; if(idx<=0||o.rows<=1){OP.toast('Cannot delete that row.');return;}
    o.cells.splice(idx,1);o.rowH.splice(idx,1);o.rows--;o.h=OP.round(o.rowH.reduce((a,b)=>a+b,0),2);
  }else if(kind==='col'&&dir>0){
    const idx=at===null?o.cols:at+1;
    o.cells.forEach(row=>row.splice(idx,0,{html:'',fill:{type:'none',color:'#ffffff'},color:'#262626',align:'left',rowSpan:1,colSpan:1}));
    const w=o.w/o.cols;o.colW.splice(idx,0,w);o.cols++;
  }else if(kind==='col'&&dir<0){
    const idx=at===null?o.cols-1:at; if(idx<=0||o.cols<=1){OP.toast('Cannot delete that column.');return;}
    o.cells.forEach(row=>row.splice(idx,1));o.colW.splice(idx,1);o.cols--;
  }
  OP.applyTableStyle(o,o.styleName||'Medium Blue',OP.S.doc);
  OP.renderAll();
}
/* page operations */
OP.addPageAfter=()=>{
  OP.pushHistory();
  const page=OP.newPage(OP.S.doc.pages[OP.S.pageIdx].masterId);
  OP.S.doc.pages.splice(OP.S.pageIdx+1,0,page);OP.S.pageIdx++;
  OP.S.selIds=new Set();OP.renderAll();
  const w=$(`.pageWrap[data-wrapidx="${OP.S.pageIdx}"]`);w&&w.scrollIntoView({behavior:'smooth',block:'start'});
};
OP.duplicateCurrentPage=()=>{
  OP.pushHistory();
  const copy=JSON.parse(JSON.stringify(OP.S.doc.pages[OP.S.pageIdx]));
  copy.id=OP.uid();const idmap={};copy.objects.forEach(o=>{const old=o.id;const nid=OP.uid();idmap[old]=nid;o.id=nid;});
  copy.objects.forEach(o=>{if(o.linkNext&&idmap[o.linkNext])o.linkNext=idmap[o.linkNext];if(o.linkPrev&&idmap[o.linkPrev])o.linkPrev=idmap[o.linkPrev];});
  OP.S.doc.pages.splice(OP.S.pageIdx+1,0,copy);OP.S.pageIdx++;OP.S.selIds=new Set();OP.renderAll();
  OP.toast('Page duplicated.');
};
OP.deleteCurrentPage=()=>{
  if(OP.S.doc.pages.length<=1){OP.toast('A publication needs at least one page.');return;}
  OP.confirmDialog('Delete Page','<p>Delete page '+(OP.S.pageIdx+1)+' and everything on it?</p>',()=>{
    OP.pushHistory();OP.S.doc.pages.splice(OP.S.pageIdx,1);
    OP.S.pageIdx=OP.clamp(OP.S.pageIdx,0,OP.S.doc.pages.length-1);OP.S.selIds=new Set();OP.renderAll();
  });
};
/* ---------- toolbar sync ---------- */
OP.syncToolbar=()=>{
  const doc=OP.S.doc;if(!doc)return;
  const obj=OP.selectedObj();
  const ff=obj&&(obj.type==='textbox'||obj.type==='shape'||obj.type==='wordart')?(obj.fontFamily||'Calibri'):'Calibri';
  const fs=obj&&(obj.type==='textbox'||obj.type==='shape'||obj.type==='wordart')?(obj.fontSize||12):12;
  $$('.fontFamilySel').forEach(s=>{s.value=ff;});
  $$('.fontSizeSel').forEach(s=>{let found=false;[...s.options].forEach(o2=>{if(o2.value==String(fs))found=true;});if(!found){const o2=document.createElement('option');o2.value=fs;o2.textContent=fs;s.appendChild(o2);}s.value=String(fs);});
  $$('.fontColorInp').forEach(i=>{if(obj&&obj.color)i.value=obj.color;});
  $$('.fmtBtn').forEach(b=>{
    let on=false;
    const ed=document.querySelector('[contenteditable="true"]');
    if(ed){try{on=document.queryCommandState(b.dataset.fmt);}catch(e){}}
    else if(obj){on=!!obj[b.dataset.fmt==='strikeThrough'?'strike':b.dataset.fmt];}
    b.classList.toggle('on',!!on);
  });
  $$('.alignBtn').forEach(b=>b.classList.toggle('on',!!(obj&&obj.align===b.dataset.align)));
  $$('.valignBtn').forEach(b=>b.classList.toggle('on',!!(obj&&obj.valign===b.dataset.valign)));
  const ls=$('#lineSpacingSel');if(ls&&obj&&obj.lineHeight)ls.value=String(obj.lineHeight);
  const af=$('#autofitSel');if(af&&obj&&obj.autofit)af.value=obj.autofit;
  const wb=$('#wrapBtn');if(wb&&obj&&obj.type==='textbox')wb.textContent='Text Wrap: '+(obj.wordWrap===false?'Off':'On');
  const ob=$('#orientBtn');if(ob)ob.textContent='Orientation: '+(doc.pageSetup.orientation==='landscape'?'Landscape':'Portrait');
  const sb=$('#snapBtn');if(sb)sb.classList.toggle('on',OP.S.snapOn());
  const rb=$('#rulersBtn');if(rb)rb.classList.toggle('on',doc.settings.showRulers!==false);
  const gb=$('#gridBtn');if(gb)gb.classList.toggle('on',!!doc.settings.showGrid);
  const mb=$('#marginGuidesBtn');if(mb)mb.classList.toggle('on',!!doc.settings.showMarginGuides);
  const us=$('#unitSel');if(us)us.value=doc.settings.unit||'inch';
  const sp=$('#spellBtn');if(sp)sp.classList.toggle('on',!!OP.S.spellcheck);
  const mp=$('#mergePreviewBtn');if(mp)mp.classList.toggle('on',!!doc.mailMerge.preview);
  $$('.chartTypeBtn').forEach(b=>b.classList.toggle('on',!!(obj&&obj.chartType===b.dataset.ctype)));
  $$('.viewModeBtn').forEach(b=>b.classList.toggle('on',b.dataset.vmode===OP.S.view));
  /* contextual ribbon inputs */
  const setVal=(sel,v)=>{const el=$(sel);if(el&&v!==undefined)el.value=v;};
  if(obj){
    if(obj.fill&&obj.fill.color)setVal('.shapeFillInp',obj.fill.color);
    if(obj.line){setVal('.shapeLineInp',obj.line.color||'#000000');setVal('.shapeLineStyleSel',obj.line.style||'solid');setVal('.shapeLineWSel',String(obj.line.width||1.5));}
    setVal('.tiltXRange',obj.tiltX||0);setVal('.tiltYRange',obj.tiltY||0);
    const po=$('#picOpacityRange');if(po&&obj.type==='picture')po.value=Math.round((obj.opacity??1)*100);
    setVal('#tbFillInp',obj.fill&&obj.fill.color?obj.fill.color:'#ffffff');
    setVal('#tbLineInp',obj.line&&obj.line.color?obj.line.color:'#771c3f');
    setVal('#picBorderInp',obj.line&&obj.line.color?obj.line.color:'#4472C4');
    setVal('#picBorderW',String(obj.line?obj.line.width||0:0));
    setVal('#chartColorInp',obj.color||'#4472C4');
  }
};
/* ---------- Properties pane ---------- */
function numField(label,prop,val,opts={}){
  return`<label>${label}</label><input type="number" step="${opts.step||0.05}" min="${opts.min??''}" value="${val}" data-prop="${prop}">`;
}
function commonPropsHTML(o){
  return`<div class="propSec"><h4>Object — ${OP.esc(o.type)}</h4>
   <label>Name</label><input type="text" value="${OP.esc(o.name||'')}" data-prop="name">
   <div class="propGrid">
     <div>${numField('X ('+(OP.S.doc.settings.unit)+')','x',o.x)}</div><div>${numField('Y','y',o.y)}</div>
     <div>${numField('Width','w',o.w,{min:0.05})}</div><div>${numField('Height','h',o.h,{min:0.03})}</div>
   </div>
   <div class="propGrid">
     <div><label>Rotation (°)</label><input type="number" step="1" value="${Math.round(o.rot||0)}" data-prop="rot"></div>
     <div><label>Opacity (%)</label><input type="range" min="5" max="100" value="${Math.round((o.opacity??1)*100)}" data-prop="opacityRange"></div>
   </div>
   <label class="checkRow"><input type="checkbox" data-propck="locked" ${o.locked?'checked':''}> Locked (cannot be moved)</label>
   <label class="checkRow"><input type="checkbox" data-propck="visible" ${o.visible===false?'':'checked'}> Visible</label>
   <div class="btnRow">
     <button class="pbtn" data-act="bring-forward">Bring Forward</button>
     <button class="pbtn" data-act="send-backward">Send Backward</button>
     <button class="pbtn" data-act="duplicate">Duplicate</button>
     <button class="pbtn danger" data-act="delete-prop">Delete</button>
   </div></div>`;
}
function rangeRow(label,prop,val,min,max,step=1){
  return`<label>${label}: <span data-rangeval="${prop}">${val}</span></label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-prop="${prop}">`;
}
OP.renderProps=()=>{
  const body=$('#propsBody');if(!body)return;
  const doc=OP.S.doc;
  const objs=OP.getSelectedObjects();
  let html='';
  if(OP.S.editingMasterId){
    const m=doc.masters.find(x=>x.id===OP.S.editingMasterId);
    html+=`<div class="propSec" style="background:#FFF8E1;border-color:#e8cf7a"><h4>Master Page</h4><p class="small">Editing <b>${OP.esc(m?m.name:'Master')}</b>. Objects placed here repeat on every page using this master (headers, footers, logos).</p><button class="pbtn" id="exitMasterProp">✓ Done Editing Master</button></div>`;
  }
  if(!objs.length){
    html+=`<div class="propSec"><h4>Document &amp; Page</h4>
     <label>Publication title</label><input type="text" id="propDocTitle" value="${OP.esc(doc.title||'')}">
     <p class="small mut">Page ${OP.S.pageIdx+1} of ${doc.pages.length} • ${doc.pageSetup.widthIn} × ${doc.pageSetup.heightIn} in ${doc.pageSetup.orientation} • ${OP.esc(doc.pageSetup.sizeName||'')}<br>Margins: T${doc.pageSetup.margins.top} B${doc.pageSetup.margins.bottom} L${doc.pageSetup.margins.left} R${doc.pageSetup.margins.right}</p>
     <div class="btnRow"><button class="pbtn" data-act="page-setup-dialog">Page Setup…</button><button class="pbtn" data-act="background-dialog">Background…</button><button class="pbtn" data-act="schemes-gallery">Colour Schemes</button></div>
     <label>Colour scheme</label>
     <select id="propScheme">${Object.keys(OP.COLOR_SCHEMES).map(n=>`<option ${doc.colorScheme===n?'selected':''}>${n}</option>`).join('')}</select>
    </div>
    <div class="propSec"><h4>Getting started</h4><p class="small mut" style="line-height:1.6">• Double-click text to edit it.<br>• Drag objects; corner squares resize, ⟳ rotates.<br>• Drag from a ruler to add a guide.<br>• <b>Insert</b> tab: text boxes, pictures, shapes, tables, charts.<br>• File tab (purple) = Backstage: New templates, Save (.opub), Export PDF/HTML/PNG, Print, Pack &amp; Go.</p></div>
    <div class="propSec"><h4>Page Background</h4>
     <label>Type</label><select id="propBgType"><option value="solid">Solid</option><option value="gradient">Gradient</option><option value="pattern">Pattern</option><option value="image">Picture</option></select>
     <label>Colour</label><input type="color" id="propBgColor" value="${(doc.pages[OP.S.pageIdx].background||{}).color||'#ffffff'}">
     <div class="btnRow"><button class="pbtn" id="propBgApply">Apply to this page</button></div></div>`;
    body.innerHTML=html;
    const t=$('#propDocTitle');if(t)t.onchange=e=>{doc.title=e.target.value;doc.metadata.title=e.target.value;OP.S.dirty=true;OP.renderAll();};
    const sc=$('#propScheme');if(sc)sc.onchange=e=>{OP.pushHistory();OP.applyColorScheme(doc,e.target.value);OP.renderAll();};
    const ba=$('#propBgApply');if(ba)ba.onclick=()=>{OP.pushHistory();const bg=doc.pages[OP.S.pageIdx].background;bg.type=$('#propBgType').value;bg.color=$('#propBgColor').value;if(bg.type==='gradient'&&!bg.color2)bg.color2='#DDEBF7';OP.renderAll();};
    return;
  }
  if(objs.length>1){
    html+=`<div class="propSec"><h4>${objs.length} objects selected</h4>
     <div class="btnRow">
       <button class="pbtn" data-alignprop="left">Align Left</button><button class="pbtn" data-alignprop="centerH">Centre H</button><button class="pbtn" data-alignprop="right">Align Right</button>
       <button class="pbtn" data-alignprop="top">Align Top</button><button class="pbtn" data-alignprop="middleV">Centre V</button><button class="pbtn" data-alignprop="bottom">Align Bottom</button>
       <button class="pbtn" data-alignprop="distH">Distribute H</button><button class="pbtn" data-alignprop="distV">Distribute V</button>
     </div>
     <label>Common opacity (%)</label><input type="range" min="5" max="100" value="100" id="multiOpacity">
     <div class="btnRow"><button class="pbtn" data-act="group">Group</button><button class="pbtn" data-act="ungroup">Ungroup</button><button class="pbtn" data-act="duplicate">Duplicate</button><button class="pbtn danger" data-act="delete-prop">Delete</button></div>
    </div>`;
    body.innerHTML=html;
    $$('[data-alignprop]',body).forEach(b=>b.onclick=()=>OP.alignObjects(b.dataset.alignprop,false));
    const mo=$('#multiOpacity');if(mo)mo.oninput=e=>{const v=+e.target.value/100;objs.forEach(o=>o.opacity=v);objs.forEach(o=>OP.updateObjDOM(o));};mo.onchange=()=>OP.renderAll();
    const em=$('#exitMasterProp');if(em)em.onclick=()=>OP.exitMaster();
    return;
  }
  const o=objs[0];
  html+=commonPropsHTML(o);
  /* type-specific */
  if(o.type==='textbox'){
    html+=`<div class="propSec"><h4>Text</h4>
     <label>Font</label><select class="fontFamilySel propFontFam"></select>
     <div class="propGrid"><div><label>Size (pt)</label><select class="fontSizeSel propFontSize"></select></div>
     <div><label>Colour</label><input type="color" class="fontColorInp" value="${o.color||'#262626'}"></div></div>
     <div class="btnRow">
       <button class="pbtn fmtBtn" data-fmt="bold"><b>B</b></button><button class="pbtn fmtBtn" data-fmt="italic"><i>I</i></button><button class="pbtn fmtBtn" data-fmt="underline"><u>U</u></button>
       <button class="pbtn alignBtn" data-align="left">Left</button><button class="pbtn alignBtn" data-align="center">Centre</button><button class="pbtn alignBtn" data-align="right">Right</button><button class="pbtn alignBtn" data-align="justify">Justify</button>
     </div>
     <div class="propGrid">
       <div><label>Line spacing</label><select data-prop="lineHeight"><option value="1">Single</option><option value="1.15">1.15</option><option value="1.5">1.5</option><option value="2">Double</option></select></div>
       <div><label>Vertical align</label><select data-prop="valign"><option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></div>
     </div>
     <div class="btnRow"><button class="pbtn" id="propEditText">✎ Edit text in editor…</button><button class="pbtn" data-act="wordart-apply">WordArt effect ▾</button></div>
     <p class="small mut">${o.linkNext||o.linkPrev?'⛓ Linked text box (flow). Edit the first box in the chain.':'Not linked.'}</p>
     <div class="btnRow"><button class="pbtn" data-act="link-next">Link to next box ▸</button><button class="pbtn" data-act="break-link">Break link</button></div>
    </div>
    <div class="propSec"><h4>Text Box Frame</h4>
     <div class="propGrid">
       <div><label>Fill colour</label><input type="color" data-prop="fill.color" value="${o.fill&&o.fill.type==='solid'?(o.fill.color||'#ffffff'):'#ffffff'}"></div>
       <div><label>Line colour</label><input type="color" data-prop="line.color" value="${o.line&&o.line.color?o.line.color:'#000000'}"></div>
       <div><label>Line width (pt)</label><input type="number" step="0.25" min="0" value="${o.line?o.line.width||0:0}" data-prop="line.width"></div>
       <div><label>Text inset (in)</label><input type="number" step="0.05" min="0" value="${o.inset??0.1}" data-prop="inset"></div>
       <div><label>Columns</label><input type="number" step="1" min="1" max="4" value="${o.columns||1}" data-prop="columns"></div>
       <div><label>AutoFit</label><select data-prop="autofit"><option value="none">Do not autofit</option><option value="shrink">Shrink text</option><option value="grow">Grow box</option></select></div>
     </div>
     <label class="checkRow"><input type="checkbox" data-propck="wordWrap" ${o.wordWrap===false?'':'checked'}> Wrap text</label>
     <label class="checkRow"><input type="checkbox" data-propck="shadowOn" ${o.shadow&&o.shadow.on?'checked':''}> Shadow</label>
     <label class="checkRow"><input type="checkbox" data-propck="bevel" ${o.bevel?'checked':''}> 3-D bevel</label>
    </div>`;
  }
  if(o.type==='picture'){
    const f=o.filters||{brightness:100,contrast:100,saturate:100,sepia:0,hue:0};
    html+=`<div class="propSec"><h4>Picture</h4>
     <div class="btnRow"><button class="pbtn" data-act="insert-picture">🖼 Replace picture…</button><button class="pbtn" data-act="picture-url">Online…</button><button class="pbtn" data-act="pic-reset-crop">Reset crop</button></div>
     <label>Caption</label><input type="text" value="${OP.esc(o.caption||'')}" data-prop="caption">
     <label>Caption colour</label><input type="color" value="${o.captionColor||'#262626'}" data-prop="captionColor">
     <label>Picture shape</label><select data-prop="clip"><option value="rect">Rectangle</option><option value="round">Rounded</option><option value="circle">Circle</option><option value="diamond">Diamond</option><option value="hexagon">Hexagon</option><option value="octagon">Octagon</option><option value="star">Star</option><option value="arch">Arch top</option></select>
     ${rangeRow('Crop offset X (%)','cropX',o.cropX||0,-60,60)}
     ${rangeRow('Crop offset Y (%)','cropY',o.cropY||0,-60,60)}
     ${rangeRow('Crop zoom (%)','cropScalePct',Math.round((o.cropScale||1)*100),40,320)}
     <label>Border</label><div class="propGrid"><input type="color" value="${o.line&&o.line.color?o.line.color:'#4472C4'}" data-prop="line.color"><input type="number" step="0.25" min="0" value="${o.line?o.line.width||0:0}" data-prop="line.width"></div>
    </div>
    <div class="propSec"><h4>Corrections (Ch.3)</h4>
     ${rangeRow('Brightness','filters.brightness',f.brightness||100,0,200)}
     ${rangeRow('Contrast','filters.contrast',f.contrast||100,0,200)}
     ${rangeRow('Saturation','filters.saturate',f.saturate||100,0,250)}
     ${rangeRow('Sepia / tint age','filters.sepia',f.sepia||0,0,100)}
     ${rangeRow('Hue shift','filters.hue',f.hue||0,-180,180)}
     <div class="btnRow"><button class="pbtn" data-act="pic-filter-preset" data-filter="none">Normal</button><button class="pbtn" data-act="pic-filter-preset" data-filter="bw">B&amp;W</button><button class="pbtn" data-act="pic-filter-preset" data-filter="sepia">Sepia</button><button class="pbtn" data-act="pic-filter-preset" data-filter="vivid">Vivid</button></div>
    </div>`;
  }
  if(o.type==='shape'||o.type==='line'){
    html+=`<div class="propSec"><h4>${o.type==='line'?'Line':'Shape'} Style</h4>
     ${o.type==='shape'?`<div class="btnRow"><button class="pbtn" data-act="shapes-gallery">★ Change shape ▾</button><button class="pbtn" data-act="shape-fill-menu">Fill effects ▾</button></div>`:''}
     <label>Fill type</label><select data-prop="fill.type"><option value="solid">Solid</option><option value="gradient">Gradient</option><option value="pattern">Pattern</option><option value="texture">Texture</option><option value="image">Picture</option><option value="none">None</option></select>
     <div class="propGrid">
       <div><label>Fill colour</label><input type="color" data-prop="fill.color" value="${o.fill&&o.fill.color?o.fill.color:'#4472C4'}"></div>
       <div><label>Gradient colour 2</label><input type="color" data-prop="fill.color2" value="${o.fill&&o.fill.color2?o.fill.color2:'#ED7D31'}"></div>
       <div><label>Pattern</label><select data-prop="fill.pattern">${OP.PATTERNS.map(p=>`<option value="${p.id}" ${o.fill&&o.fill.pattern===p.id?'selected':''}>${p.label}</option>`).join('')}</select></div>
       <div><label>Outline colour</label><input type="color" data-prop="line.color" value="${o.line&&o.line.color?o.line.color:'#203864'}"></div>
       <div><label>Outline width (pt)</label><input type="number" step="0.25" min="0" value="${o.line?o.line.width||0:0}" data-prop="line.width"></div>
       <div><label>Outline style</label><select data-prop="line.style"><option value="solid">Solid</option><option value="dash">Dashed</option><option value="dot">Dotted</option><option value="dashdot">Dash-dot</option><option value="none">None</option></select></div>
     </div>
     ${rangeRow('Gradient angle','fill.angle',o.fill&&o.fill.angle||45,0,360)}
     <label class="checkRow"><input type="checkbox" data-propck="shadowOn" ${o.shadow&&o.shadow.on?'checked':''}> Shadow</label>
     <label class="checkRow"><input type="checkbox" data-propck="bevel" ${o.bevel?'checked':''}> 3-D bevel</label>
     ${o.type==='line'?'<label class="checkRow"><input type="checkbox" data-propck="arrowEnd" '+(o.arrowEnd?'checked':'')+'> Arrow end</label>':''}
     ${rangeRow('3-D tilt X','tiltX',o.tiltX||0,-45,45)}
     ${rangeRow('3-D tilt Y','tiltY',o.tiltY||0,-45,45)}
    </div>
    ${o.type==='shape'?`<div class="propSec"><h4>Shape Text</h4>
     <label>Font</label><select id="propShapeFont">${OP.FONTS.map(f=>`<option ${o.fontFamily===f?'selected':''}>${f}</option>`).join('')}</select>
     <div class="propGrid"><div><label>Size (pt)</label><input type="number" min="6" step="1" value="${o.fontSize||14}" data-prop="fontSize"></div>
     <div><label>Colour</label><input type="color" value="${o.color||'#ffffff'}" data-prop="color"></div></div>
     <div class="btnRow"><button class="pbtn" id="propEditShapeText">✎ Edit shape text…</button></div>
     <p class="small mut">Double-click the shape to type directly in it.</p></div>`:''}`;
  }
  if(o.type==='table'){
    const sc2=OP.S.selCell&&OP.S.selCell.objId===o.id?OP.S.selCell:null;
    html+=`<div class="propSec"><h4>Table (Ch.6)</h4>
     <p class="small mut">${o.rows} rows × ${o.cols} cols • Style: ${OP.esc(o.styleName||'')}</p>
     <div class="btnRow"><button class="pbtn" data-act="table-add-row">＋ Row</button><button class="pbtn" data-act="table-add-col">＋ Column</button><button class="pbtn" data-act="table-del-row">− Row</button><button class="pbtn" data-act="table-del-col">− Column</button></div>
     <div class="btnRow"><button class="pbtn" data-act="table-style-menu">Table Styles ▾</button><button class="pbtn" data-act="table-merge">Merge cells…</button><button class="pbtn" data-act="table-distribute">Auto-fit</button></div>
     <label class="checkRow"><input type="checkbox" data-propck="headerRow" ${o.headerRow?'checked':''}> Header row</label>
     <label class="checkRow"><input type="checkbox" data-propck="bandedRows" ${o.bandedRows?'checked':''}> Banded rows</label>
     ${sc2?`<p class="small">Selected cell: row ${sc2.r+1}, column ${sc2.c+1}</p><label>Cell fill</label><input type="color" id="propCellFill" value="#D9E2F3"><label>Cell text colour</label><input type="color" id="propCellColor" value="${(o.cells[sc2.r][sc2.c]||{}).color||'#262626'}">`:'<p class="small mut">Double-click a cell to edit it and style it.</p>'}
     <label>Column widths (in)</label><div class="propGrid3">${o.colW.map((w,i)=>`<div><span class="small mut">Col ${i+1}</span><input type="number" step="0.1" min="0.2" value="${OP.round(w,2)}" data-colw="${i}"></div>`).join('')}</div>
    </div>`;
  }
  if(o.type==='chart'){
    html+=`<div class="propSec"><h4>Chart (Ch.6)</h4>
     <label>Type</label><select data-prop="chartType"><option value="bar">Column</option><option value="barH">Bar</option><option value="line">Line</option><option value="pie">Pie</option><option value="area">Area</option></select>
     <label>Title</label><input type="text" value="${OP.esc(o.title||'')}" data-prop="title">
     <label>Series colour</label><input type="color" value="${o.color||'#4472C4'}" data-prop="color">
     <label class="checkRow"><input type="checkbox" data-propck="showDataLabels" ${o.showDataLabels?'checked':''}> Show data labels</label>
     <label class="checkRow"><input type="checkbox" data-propck="showLegend" ${o.showLegend?'checked':''}> Show legend</label>
     <div class="btnRow"><button class="pbtn" data-act="chart-edit-data">▦ Edit Data…</button></div>
     <p class="small mut">Labels: ${OP.esc((o.labels||[]).join(', '))}<br>Values: ${OP.esc((o.values||[]).join(', '))}</p>
    </div>`;
  }
  if(o.type==='wordart'){
    html+=`<div class="propSec"><h4>WordArt (Ch.4)</h4>
     <label>Text</label><input type="text" value="${OP.esc(o.text||'')}" data-prop="text">
     <label>Style</label><select data-prop="style">${OP.WORDART_STYLES.map(s=>`<option value="${s.id}" ${o.style===s.id?'selected':''}>${s.label}</option>`).join('')}</select>
     <label>Font</label><select data-prop="fontFamily">${OP.FONTS.map(f=>`<option ${o.fontFamily===f?'selected':''}>${f}</option>`).join('')}</select>
     <div class="propGrid"><div><label>Size (pt)</label><input type="number" min="8" step="1" value="${o.fontSize||40}" data-prop="fontSize"></div>
     <div><label>Colour</label><input type="color" value="${o.color||'#7030A0'}" data-prop="color"></div>
     <div><label>Colour 2</label><input type="color" value="${o.color2||'#00B0F0'}" data-prop="color2"></div></div>
     <label class="checkRow"><input type="checkbox" data-propck="shadowOn" ${o.shadow&&o.shadow.on?'checked':''}> Drop shadow</label>
    </div>`;
  }
  if(o.type==='icon'){
    html+=`<div class="propSec"><h4>Clip Art</h4><p class="small mut">Artwork: ${OP.esc(OP.clipById(o.clipId).label)}</p><div class="btnRow"><button class="pbtn" data-act="clipart-gallery">Change clip art ▾</button></div></div>`;
  }
  body.innerHTML=html;
  /* set selects that render without selected attr handling */
  const setSel=(prop,val)=>{const el=body.querySelector(`[data-prop="${prop}"]`);if(el)el.value=String(val);};
  if(o.type==='textbox'){setSel('lineHeight',o.lineHeight||1.2);setSel('valign',o.valign||'top');setSel('autofit',o.autofit||'none');}
  if(o.type==='picture')setSel('clip',o.clip||'rect');
  if(o.type==='shape'||o.type==='line'){setSel('fill.type',(o.fill||{}).type||'solid');setSel('line.style',(o.line||{}).style||'solid');}
  if(o.type==='chart')setSel('chartType',o.chartType||'bar');
  if(o.type==='wordart')setSel('style',o.style||'arch');
  /* sync font selects in props */
  $$('.propFontFam',body).forEach(s=>{s.value=o.fontFamily||'Calibri';});
  $$('.propFontSize',body).forEach(s=>{if(![...s.options].some(x=>x.value==String(o.fontSize||12))){const op=document.createElement('option');op.value=o.fontSize;op.textContent=o.fontSize;s.appendChild(op);}s.value=String(o.fontSize||12);});
  /* buttons */
  const em=$('#exitMasterProp');if(em)em.onclick=()=>OP.exitMaster();
  const et=$('#propEditText');if(et)et.onclick=()=>{
    const plain=OP.htmlToText(o.html).replace(/\n{2,}/g,'\n\n');
    OP.showModal('Edit Text Box Text','<textarea id="txtEditArea" rows="12" style="width:100%;border:1px solid #d8bfc8;border-radius:6px;padding:8px">'+OP.esc(plain)+'</textarea><p class="small mut">Blank line = new paragraph. For bold/colours, double-click the box on the page instead. (Linked boxes: edit the first box in the chain — its text flows.)</p>',[{label:'Cancel'},{label:'Apply',primary:true,onClick:()=>{
      OP.pushHistory();
      const v=$('#txtEditArea').value;
      o.html=v.split(/\n\s*\n/).map(p=>'<p>'+OP.esc(p).replace(/\n/g,'<br>')+'</p>').join('')||'<p></p>';
      OP.renderAll();
    }}]);
  };
  const es=$('#propEditShapeText');if(es)es.onclick=()=>OP.enterShapeTextEdit(o.id);
  const sf=$('#propShapeFont');if(sf)sf.onchange=e=>{OP.pushHistory();o.fontFamily=e.target.value;OP.renderAll();};
  const cf=$('#propCellFill');if(cf)cf.oninput=e=>{const cell=o.cells[scCell.r][scCell.c];/* placeholder replaced below */};
  const scCell=OP.S.selCell&&OP.S.selCell.objId===o.id?OP.S.selCell:null;
  if(cf&&scCell){cf.onchange=e=>{OP.pushHistory();const cell=o.cells[scCell.r][scCell.c];cell.fill=OP.solidFill(e.target.value);if(OP.luminance(e.target.value)<0.35)cell.color='#ffffff';OP.renderAll();};}
  const cc=$('#propCellColor');if(cc&&scCell){cc.onchange=e=>{OP.pushHistory();o.cells[scCell.r][scCell.c].color=e.target.value;OP.renderAll();};}
};
/* property input handling (delegated, bound once) */
let propHistoryPushed=false;
function setPath(obj,path,val){
  const parts=path.split('.');let cur=obj;
  for(let i=0;i<parts.length-1;i++){if(!cur[parts[i]]||typeof cur[parts[i]]!=='object')cur[parts[i]]={};cur=cur[parts[i]];}
  cur[parts[parts.length-1]]=val;
}
function getPath(obj,path){return path.split('.').reduce((a,k)=>a?a[k]:undefined,obj);}
const NUMERIC_PATHS=['x','y','w','h','rot','lineHeight','inset','columns','fontSize','fill.angle','cropX','cropY','filters.brightness','filters.contrast','filters.saturate','filters.sepia','filters.hue','line.width','tiltX','tiltY'];
function bindPropsEvents(){
  const body=$('#propsBody');if(!body)return;
  body.addEventListener('focusin',e=>{if(e.target.matches('[data-prop],[data-propck],[data-colw]')&&!propHistoryPushed){OP.pushHistory();propHistoryPushed=true;}});
  body.addEventListener('input',e=>{
    const t=e.target;const obj=OP.selectedObj();
    if(t.id==='propDocTitle'){OP.S.doc.title=t.value;OP.S.doc.metadata.title=t.value;$('#docTitleLabel').textContent='— '+t.value;return;}
    if(!obj)return;
    if(t.dataset.colw!==undefined&&t.dataset.colw!==''){
      const i=+t.dataset.colw;const v=parseFloat(t.value);if(!isNaN(v))obj.colW[i]=Math.max(0.15,v);
      const tdEls=$$(`.obj[data-oid="${CSS.escape(obj.id)}"] td`); /* live width via re-render on change only */
      return;
    }
    const prop=t.dataset.prop;if(!prop)return;
    if(prop==='opacityRange'){obj.opacity=+t.value/100;OP.updateObjDOM(obj);return;}
    if(prop==='cropScalePct'){obj.cropScale=+t.value/100;const lbl=body.querySelector('[data-rangeval="cropScalePct"]');if(lbl)lbl.textContent=t.value;const inner=$(`#pages .obj[data-oid="${CSS.escape(obj.id)}"] .objInner`);if(inner)inner.innerHTML=OP.objectInnerHTML(obj,OP.S.pageIdx);OP.S.dirty=true;return;}
    let v=t.value;
    if(t.type==='range'||NUMERIC_PATHS.includes(prop)){v=parseFloat(v);if(isNaN(v))return;}
    if(prop==='columns')v=Math.round(v);
    if(prop==='name'){obj.name=v;return;}
    /* filters live-update picture without full rerender */
    setPath(obj,prop,v);
    const lbl=body.querySelector(`[data-rangeval="${prop}"]`);if(lbl)lbl.textContent=t.value;
    if(prop.startsWith('filters.')||prop.startsWith('crop')){const inner=$(`#pages .obj[data-oid="${CSS.escape(obj.id)}"] .objInner`);if(inner)inner.innerHTML=OP.objectInnerHTML(obj,OP.S.pageIdx);OP.S.dirty=true;}
    else if(['x','y','w','h','rot'].includes(prop)){if(obj.type==='table'&&(prop==='w'||prop==='h')){/* handled on change */}else OP.updateObjDOM(obj);OP.S.dirty=true;}
  });
  body.addEventListener('change',e=>{
    propHistoryPushed=false;
    const t=e.target;const obj=OP.selectedObj();
    if(t.matches('[data-propck]')&&obj){
      const k=t.dataset.propck,v=t.checked;
      if(k==='shadowOn'){obj.shadow=obj.shadow||{blur:6,offset:3,angle:45};obj.shadow.on=v;}
      else obj[k]=v;
      OP.renderAll();return;
    }
    if(!obj)return;
    if(t.dataset.colw!==undefined&&t.dataset.colw!==''){OP.renderAll();return;}
    const prop=t.dataset.prop;
    if(prop==='fill.type'){const prev=obj.fill||{};obj.fill={type:t.value,color:prev.color||'#4472C4',color2:prev.color2||'#ED7D31',angle:prev.angle??45,pattern:prev.pattern||'dots',patternColor:prev.patternColor||'#00000088',src:prev.src||''};}
    if(['lineHeight','valign','autofit','clip','style','chartType'].includes(prop)||t.tagName==='SELECT'){
      /* selects that need re-render to reflect */
      if(['lineHeight','valign','autofit','clip','style','chartType','fill.type','fill.pattern','line.style'].includes(prop))OP.renderAll();
    }
    if(['x','y','w','h'].includes(prop)){obj.w=OP.clamp(obj.w||0.1,0.05,50);obj.h=OP.clamp(obj.h||0.03,0.03,50);OP.renderAll();}
    if(['fill.color','fill.color2','line.color','color','color2','captionColor'].includes(prop))OP.renderAll();
    OP.S.dirty=true;OP.queueAutosave&&OP.queueAutosave();
  });
}
/* ---------- Selection pane ---------- */
const TYPE_ICONS={textbox:'▭',picture:'🖼',shape:'★',table:'▦',chart:'📊',wordart:'A',icon:'✿',line:'╱'};
OP.renderSelectionPane=()=>{
  const body=$('#selBody');if(!body)return;
  const doc=OP.S.doc;
  let objs,fromMaster=false;
  if(OP.S.editingMasterId){const m=doc.masters.find(x=>x.id===OP.S.editingMasterId);objs=m?m.objects:[];fromMaster=true;}
  else objs=doc.pages[OP.S.pageIdx].objects;
  if(!objs.length){body.innerHTML='<p class="emptyNote">No objects on this '+(fromMaster?'master page':'page')+'.<br><br>Insert a text box, picture, shape, table or chart from the Insert tab.</p>';return;}
  body.innerHTML=[...objs].reverse().map(o=>`<div class="selItem ${OP.S.selIds.has(o.id)?'sel':''}" data-selitem="${o.id}"><span>${TYPE_ICONS[o.type]||'•'}</span><span class="nm">${OP.esc(o.name||o.type)}</span><button class="eye" data-eye="${o.id}" title="Show/hide">${o.visible===false?'◎':'◉'}</button></div>`).join('')+
   `<div class="btnRow mt"><button class="pbtn" id="selAddPage">＋ Add page</button></div>`;
  $$('.selItem',body).forEach(el=>{
    el.addEventListener('click',e=>{
      if(e.target.closest('[data-eye]'))return;
      OP.S.pageIdx=OP.S.pageIdx; /* keep */
      if(e.shiftKey)OP.selectObject(el.dataset.selitem,{additive:true});else OP.selectObject(el.dataset.selitem,{});
    });
    el.addEventListener('dblclick',()=>{
      const loc=OP.locate(el.dataset.selitem);if(!loc)return;
      OP.askTextDialog('Rename Object','Name:',loc.obj.name||'',v=>{if(v){OP.pushHistory();loc.obj.name=v;OP.renderAll();}});
    });
  });
  $$('[data-eye]',body).forEach(b=>b.onclick=e=>{e.stopPropagation();const loc=OP.locate(b.dataset.eye);if(loc){OP.pushHistory();loc.obj.visible=loc.obj.visible===false?true:false;OP.renderAll();}});
  const ap=$('#selAddPage');if(ap)ap.onclick=()=>OP.addPageAfter();
};
function switchRightPane(which){
  $$('.ptab').forEach(t=>t.classList.toggle('active',t.dataset.ptab===which));
  $('#propsBody').style.display=which==='props'?'block':'none';
  $('#selBody').style.display=which==='sel'?'block':'none';
  if(which==='sel')OP.renderSelectionPane();
}
/* ---------- Backstage ---------- */
OP.openBackstage=section=>{
  const bs=$('#backstage');bs.classList.add('open');
  $$('#bsNav button[data-bs]').forEach(b=>b.classList.toggle('active',b.dataset.bs===section));
  OP.renderBackstage(section||'new');
};
OP.closeBackstage=()=>{$('#backstage').classList.remove('open');};
function templateCardsHTML(){
  return '<div class="bsCards">'+OP.TEMPLATES.map(t=>`<div class="bsCard" data-template="${t.id}"><div class="bic">${t.icon}</div><b>${OP.esc(t.name)}</b><span>${OP.esc(t.desc)}</span><div class="sz">${OP.esc(t.size)}</div></div>`).join('')+'</div>';
}
OP.renderBackstage=section=>{
  const main=$('#bsMain');const doc=OP.S.doc;
  const bindTemplates=()=>{$$('[data-template]',main).forEach(c=>c.onclick=()=>{
    const t=OP.templateById(c.dataset.template);if(!t)return;
    OP.confirmDiscardChanges(()=>{
      OP.setDocument(t.make());OP.closeBackstage();OP.activateTab('home');
      OP.toast('Template “'+t.name+'” loaded — make it yours (double-click text to edit).');
    });
  });};
  if(section==='new'||section==='templates'){
    main.innerHTML=`<h1>${section==='templates'?'Templates':'New publication'}</h1><p class="mut">Start from a template (Ch.2) — everything is editable — or begin blank.</p>
    <h2>Blank publications</h2>
    <div class="bsCards">${OP.PAGE_SIZES.slice(0,10).map((s,i)=>`<div class="bsCard" data-blank="${i}"><div class="bic">▭</div><b>${s.name}</b><span>Blank ${s.w} × ${s.h} in page</span><div class="sz">Blank document</div></div>`).join('')}</div>
    <h2>Templates</h2>${templateCardsHTML()}
    <h2>Open a template file (.oput)</h2><p class="mut">Saved a custom template with Save As Template? Reopen it here.</p><button class="bigBtn" id="bsOpenTemplate">Open template file…</button>`;
    $$('[data-blank]',main).forEach(c=>c.onclick=()=>{
      const s=OP.PAGE_SIZES[+c.dataset.blank];
      OP.confirmDiscardChanges(()=>{
        const d=OP.newDoc({title:'Untitled ('+s.name+')',sizeName:s.name,widthIn:s.w,heightIn:s.h,publicationType:s.web?'web':'print'});
        OP.setDocument(d);OP.closeBackstage();OP.activateTab('home');
      });
    });
    $('#bsOpenTemplate').onclick=()=>pickFile('.oput,.opub,.json',f=>{OP.loadTemplateFile(f).then(()=>OP.closeBackstage());});
    bindTemplates();
  }
  else if(section==='open'){
    let hasAuto=false;try{hasAuto=!!localStorage.getItem('openPublisherAutosave.v1');}catch(e){}
    main.innerHTML=`<h1>Open</h1><p class="mut">Open an Open Publisher document (<b>.opub</b>). Files are portable JSON — email them, back them up, or store them anywhere.</p>
    <div class="bsRow"><button class="bigBtn" id="bsOpenBtn">Browse for a document…</button></div>
    ${hasAuto?'<h2>Autosave recovery</h2><p class="mut">An autosaved copy of earlier work was found in this browser.</p><div class="bsRow"><button class="ghostBtn" id="bsRestoreAuto">Restore autosaved document</button><button class="ghostBtn" id="bsClearAuto">Clear autosave</button></div>':''}
    <h2>Good to know</h2><p class="mut" style="max-width:640px;line-height:1.6">Classic binary <b>.pub</b> files cannot be opened outside Microsoft Publisher (the format was never documented). Export a PDF from Publisher first, then rebuild with templates here — your new work saves as .opub and exports to PDF/HTML/PNG.</p>`;
    $('#bsOpenBtn').onclick=()=>pickFile('.opub,.json,.oput,.pub',f=>{OP.openDocFile(f);setTimeout(()=>OP.closeBackstage(),50);});
    const ra=$('#bsRestoreAuto');if(ra)ra.onclick=()=>OP.confirmDiscardChanges(()=>{const d=OP.loadAutosave();if(d){OP.setDocument(d);OP.closeBackstage();OP.toast('Autosaved document restored.');}});
    const ca=$('#bsClearAuto');if(ca)ca.onclick=()=>{try{localStorage.removeItem('openPublisherAutosave.v1');}catch(e){}OP.renderBackstage('open');};
  }
  else if(section==='info'){
    const words=OP.allObjects(doc).reduce((a,x)=>a+OP.htmlToText(x.obj.html||x.obj.text||'').split(/\s+/).filter(Boolean).length,0);
    const md=doc.metadata;
    main.innerHTML=`<h1>Info</h1><p class="mut">Document properties, business information and health checks (Ch.7).</p>
    <table class="mini" style="max-width:620px"><tbody>
      <tr><th style="width:200px">Title</th><td>${OP.esc(doc.title)}</td></tr>
      <tr><th>Author</th><td>${OP.esc(md.author||'—')}</td></tr>
      <tr><th>Company</th><td>${OP.esc(md.company||'—')}</td></tr>
      <tr><th>Created / Modified</th><td>${OP.esc(doc.created||'—')} / ${OP.esc(doc.modified||'—')}</td></tr>
      <tr><th>Pages / Objects / Words</th><td>${doc.pages.length} / ${OP.allObjects(doc).length} / ${words}</td></tr>
      <tr><th>Page size</th><td>${doc.pageSetup.widthIn} × ${doc.pageSetup.heightIn} in, ${doc.pageSetup.orientation}, ${OP.esc(doc.pageSetup.sizeName||'')}</td></tr>
      <tr><th>Colour scheme</th><td>${OP.esc(doc.colorScheme)}</td></tr>
      <tr><th>Business</th><td>${OP.esc(doc.businessInfo.companyName||'—')} ${doc.businessInfo.email?'• '+OP.esc(doc.businessInfo.email):''}</td></tr>
    </tbody></table>
    <div class="bsRow" style="margin-top:16px">
      <button class="bigBtn" id="bsProps">Document Properties…</button>
      <button class="ghostBtn" id="bsBiz">Business Information…</button>
      <button class="ghostBtn" id="bsChecker">Run Design Checker</button>
    </div>
    <h2>Inspect document</h2><p class="mut">Design Checker flags text overflow, blank frames, low contrast and off-page objects before you print.</p>`;
    $('#bsProps').onclick=()=>OP.docPropertiesDialog();
    $('#bsBiz').onclick=()=>OP.businessInfoDialog();
    $('#bsChecker').onclick=()=>{OP.closeBackstage();OP.designCheckerDialog();};
  }
  else if(section==='save'||section==='saveas'){
    main.innerHTML=`<h1>${section==='saveas'?'Save As':'Save'}</h1>
    <p class="mut">Open Publisher documents save in the native <b>.opub</b> format with every frame, picture and setting intact. Your work also autosaves in this browser.</p>
    <div class="bsCards">
      <div class="bsCard" id="bsSaveDoc"><div class="bic">💾</div><b>Save document (.opub)</b><span>Download or write “${OP.esc(sanitizeTitle(doc))}.opub” with the browser/Electron file picker.</span></div>
      <div class="bsCard" id="bsSaveTpl"><div class="bic">▭</div><b>Save as Template (.oput)</b><span>Turn this publication into a reusable template (Ch.2 — Creating a Custom Template).</span></div>
      <div class="bsCard" id="bsSaveAuto"><div class="bic">⤾</div><b>Autosave now</b><span>Snapshot the current work in this browser for crash recovery.</span></div>
    </div>
    <h2>Share this publication</h2><div class="bsRow"><button class="ghostBtn" data-bsjump="export">Export / Publish options →</button><button class="ghostBtn" data-bsjump="print">Print options →</button></div>`;
    $('#bsSaveDoc').onclick=()=>OP.saveDoc(section==='saveas');
    $('#bsSaveTpl').onclick=()=>OP.saveAsTemplate();
    $('#bsSaveAuto').onclick=()=>{OP.autosaveNow();OP.toast('Autosaved in this browser.');};
    $$('[data-bsjump]',main).forEach(b=>b.onclick=()=>{$$('#bsNav button[data-bs]').forEach(x=>x.classList.toggle('active',x.dataset.bs===b.dataset.bsjump));OP.renderBackstage(b.dataset.bsjump);});
  }
  else if(section==='export'){
    main.innerHTML=`<h1>Export / Publish</h1><p class="mut">Take your publication anywhere (Ch.8 printing, Ch.9 web).</p>
    <div class="bsCards">
      <div class="bsCard" id="bsExpPdf"><div class="bic" style="font-size:18px;font-weight:900">PDF</div><b>PDF document</b><span>Print-perfect PDF at your exact page size via the system print dialog (“Save as PDF”).</span></div>
      <div class="bsCard" id="bsExpHtml"><div class="bic">🌐</div><b>HTML Website</b><span>Publish as a web page — one self-contained .html file (Ch.9).</span></div>
      <div class="bsCard" id="bsExpPng"><div class="bic">🖼</div><b>PNG images</b><span>Every page as a 180 DPI PNG (zipped when multi-page).</span></div>
      <div class="bsCard" id="bsExpPack"><div class="bic">🗜</div><b>Pack and Go</b><span>Document + pictures + font list in one ZIP for a commercial printer (Ch.8).</span></div>
    </div>
    <h2>Also</h2><div class="bsRow"><button class="ghostBtn" id="bsExpSave">Save .opub source</button><button class="ghostBtn" data-bsjump2="print">Go to Print settings →</button></div>`;
    $('#bsExpPdf').onclick=()=>{OP.closeBackstage();OP.exportPDF();};
    $('#bsExpHtml').onclick=()=>{OP.exportHTML();};
    $('#bsExpPng').onclick=()=>{OP.exportPNG();};
    $('#bsExpPack').onclick=()=>{OP.closeBackstage();OP.packAndGoDialog();};
    $('#bsExpSave').onclick=()=>OP.saveDoc(true);
    const pj=$('[data-bsjump2]',main);if(pj)pj.onclick=()=>{$$('#bsNav button[data-bs]').forEach(b=>b.classList.toggle('active',b.dataset.bs==='print'));OP.renderBackstage('print');};
  }
  else if(section==='print'){
    const dims=OP.pageDims(doc);
    main.innerHTML=`<h1>Print</h1><p class="mut">Exact page size ${dims.w} × ${dims.h} in (${doc.pageSetup.orientation}). The system dialog lets you pick the printer/PDF, copies and paper.</p>
    <div class="bsRow"><label>Print</label><select id="prPages"><option value="all">All ${doc.pages.length} page(s)</option><option value="current">Current page only (Page ${OP.S.pageIdx+1})</option></select></div>
    <div class="bsRow"><label>Colour model (Ch.8)</label><select id="prColor"><option>Composite colour (RGB office print)</option><option>CMYK process</option><option>Black &amp; white</option><option>Spot colour plates</option></select></div>
    <div class="bsRow"><label>Spot colour notes</label><input type="text" id="prSpot" placeholder="e.g. Pantone 186 C — masthead only" style="flex:1;border:1px solid #d8bfc8;border-radius:5px;padding:7px 9px"></div>
    <div class="bsRow"><label>Scaling</label><select id="prScale"><option>100% (actual size)</option><option>Fit to paper</option><option>Multiple pages per sheet</option></select><span class="small mut">honoured by your print dialog</span></div>
    <div class="bsRow" style="margin-top:18px"><button class="bigBtn" id="bsDoPrint">🖨 Print…</button><button class="ghostBtn" id="bsDoPdf">Export PDF…</button></div>
    <h2>Commercial printing</h2><p class="mut" style="max-width:640px;line-height:1.6">Before sending work to a printer: run the Design Checker (Review tab), supply the fonts list and pictures with <b>File → Export → Pack and Go</b>, choose CMYK/spot colours for brand-critical pieces, and proof a PDF first (Ch.8).</p>
    <div class="bsRow"><button class="ghostBtn" id="bsPackFromPrint">Pack and Go wizard…</button></div>`;
    $('#bsDoPrint').onclick=()=>{
      const mode=$('#prPages').value;
      OP.closeBackstage();
      if(mode==='current')OP.printCurrentPageOnly();else OP.printDoc();
    };
    $('#bsDoPdf').onclick=()=>{OP.closeBackstage();OP.exportPDF();};
    $('#bsPackFromPrint').onclick=()=>{OP.closeBackstage();OP.packAndGoDialog();};
  }
  else{
    main.innerHTML=`<h1>${OP.esc(section)}</h1><p class="mut">Section coming soon — try New, Open, Save, Export, Print or Info.</p>`;
  }
  /* template save-as jump fix (delegated below also handles) */
}
function sanitizeTitle(doc){return String(doc.metadata.title||doc.title||'Untitled').replace(/[\\/:*?"<>|]/g,'-');}
OP.printCurrentPageOnly=()=>{
  OP.saveEditing&&OP.saveEditing();OP.renderAll();
  const idx=OP.S.pageIdx;
  const st=document.createElement('style');st.id='printOnlyStyle';
  st.textContent=`@media print{.pageWrap:not([data-wrapidx="${idx}"]){display:none!important}}`;
  document.head.appendChild(st);
  const cleanup=()=>{st.remove();window.removeEventListener('afterprint',cleanup);};
  window.addEventListener('afterprint',cleanup);
  setTimeout(()=>{window.print();setTimeout(cleanup,1500);},80);
};
/* ---------- init ---------- */
OP.initRibbon=()=>{
  /* tabs */
  $$('.rtab[data-tab]').forEach(b=>b.addEventListener('click',()=>OP.activateTab(b.dataset.tab)));
  $('#fileTab').addEventListener('click',()=>OP.openBackstage('new'));
  /* backstage nav */
  $$('#bsNav button[data-bs]').forEach(b=>b.addEventListener('click',e=>{
    const s=b.dataset.bs;
    if(b.classList.contains('bsBack')){OP.closeBackstage();return;}
    if(s==='close'){
      OP.confirmDialog('Close publication','<p>Start a new blank publication? Unsaved changes are kept in browser autosave.</p>',()=>{
        OP.autosaveNow&&OP.autosaveNow();
        OP.setDocument(OP.newDoc({title:'Untitled Document'}));OP.closeBackstage();
      });return;
    }
    $$('#bsNav button[data-bs]').forEach(x=>x.classList.toggle('active',x===b));
    OP.renderBackstage(s);
  }));
  /* right pane tabs */
  $$('.ptab').forEach(t=>t.addEventListener('click',()=>switchRightPane(t.dataset.ptab)));
  /* global data-act delegation */
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');
    if(el&&Actions[el.dataset.act]){if(el.dataset.act==='delete-prop'){OP.deleteSelection();return;}Actions[el.dataset.act](el,e);return;}
    const vm=e.target.closest('[data-vmode]');
    if(vm){OP.S.view=vm.dataset.vmode;OP.renderAll();return;}
    const fb=e.target.closest('.fmtBtn');
    if(fb){OP.applyTextCommand(fb.dataset.fmt);return;}
    const ab=e.target.closest('.alignBtn');
    if(ab){OP.doAlign(ab.dataset.align);return;}
    const vb=e.target.closest('.valignBtn');
    if(vb){const o=OP.selectedObj();if(o){OP.pushHistory();o.valign=vb.dataset.valign;OP.renderAll();}return;}
    const cb=e.target.closest('.chartTypeBtn');
    if(cb){const o=OP.selectedObj();if(o&&o.type==='chart'){OP.pushHistory();o.chartType=cb.dataset.ctype;OP.renderAll();}return;}
  });
  /* font selects */
  const famOpts=OP.FONTS.map(f=>`<option value="${f}">${f}</option>`).join('');
  $$('.fontFamilySel').forEach(s=>{s.innerHTML=famOpts;});
  const sizeOpts=FONT_SIZES.map(n=>`<option value="${n}">${n}</option>`).join('');
  $$('.fontSizeSel').forEach(s=>{s.innerHTML=sizeOpts;});
  document.addEventListener('change',e=>{
    if(e.target.classList&&e.target.classList.contains('fontFamilySel'))OP.applyFontProp('fontFamily',e.target.value);
    else if(e.target.classList&&e.target.classList.contains('fontSizeSel'))OP.applyFontProp('fontSize',e.target.value);
  });
  document.addEventListener('input',e=>{
    if(e.target.classList&&e.target.classList.contains('fontColorInp'))OP.applyFontProp('color',e.target.value);
    if(e.target.id==='highlightInp'){
      const ed=document.querySelector('[contenteditable="true"]');
      if(ed){document.execCommand('styleWithCSS',false,true);document.execCommand('hiliteColor',false,e.target.value);const oe=ed.closest('.obj');const loc=oe&&OP.locate(oe.dataset.oid);if(loc)loc.obj.html=ed.innerHTML;}
    }
    if(e.target.id==='lineSpacingSel'){const o=OP.selectedObj();if(o&&(o.type==='textbox')){OP.pushHistory();o.lineHeight=parseFloat(e.target.value);OP.renderAll();}}
    if(e.target.id==='autofitSel'){const o=OP.selectedObj();if(o){OP.pushHistory();o.autofit=e.target.value;OP.renderAll();}}
    if(e.target.id==='tbFillInp'){const o=OP.selectedObj();if(o){o.fill=OP.solidFill(e.target.value);OP.renderAll();}}
    if(e.target.id==='tbLineInp'){const o=OP.selectedObj();if(o){o.line=o.line||{};o.line.color=e.target.value;if(!o.line.width)o.line.width=1;if(o.line.style==='none'||!o.line.style)o.line.style='solid';OP.renderAll();}}
    if(e.target.id==='picBorderInp'){const o=OP.selectedObj();if(o&&o.type==='picture'){o.line=o.line||{};o.line.color=e.target.value;OP.renderAll();}}
    if(e.target.id==='picBorderW'){const o=OP.selectedObj();if(o&&o.type==='picture'){o.line=o.line||{};o.line.width=parseFloat(e.target.value);OP.renderAll();}}
    if(e.target.id==='picOpacityRange'){const o=OP.selectedObj();if(o){o.opacity=+e.target.value/100;OP.updateObjDOM(o);}}
    if(e.target.id==='picOpacityRange'){/* change handled below */}
    if(e.target.classList&&e.target.classList.contains('shapeFillInp')){const o=OP.selectedObj();if(o){o.fill=OP.solidFill(e.target.value);OP.renderAll();}}
    if(e.target.classList&&e.target.classList.contains('shapeLineInp')){const o=OP.selectedObj();if(o){o.line=o.line||{};o.line.color=e.target.value;OP.renderAll();}}
    if(e.target.classList&&e.target.classList.contains('shapeLineStyleSel')){const o=OP.selectedObj();if(o){o.line=o.line||{};o.line.style=e.target.value;OP.renderAll();}}
    if(e.target.classList&&e.target.classList.contains('shapeLineWSel')){const o=OP.selectedObj();if(o){o.line=o.line||{};o.line.width=parseFloat(e.target.value);OP.renderAll();}}
    if(e.target.classList&&e.target.classList.contains('tiltXRange')){const o=OP.selectedObj();if(o){o.tiltX=+e.target.value;OP.renderAll();}}
    if(e.target.classList&&e.target.classList.contains('tiltYRange')){const o=OP.selectedObj();if(o){o.tiltY=+e.target.value;OP.renderAll();}}
    if(e.target.id==='chartColorInp'){const o=OP.selectedObj();if(o&&o.type==='chart'){o.color=e.target.value;OP.renderAll();}}
    if(e.target.id==='zoomRange'){OP.S.zoom=+e.target.value/100;$('#zoomPct').textContent=e.target.value+'%';OP.renderAll();}
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='unitSel'){OP.S.doc.settings.unit=e.target.value;OP.renderAll();}
    if(e.target.id==='picOpacityRange'){OP.S.dirty=true;OP.renderAll();}
  });
  bindPropsEvents();
};
})(OP);
