/* Open Publisher — application state & startup */
window.OP=window.OP||{};
(function(OP){
"use strict";
OP.S={
  doc:null,pageIdx:0,selIds:new Set(),zoom:0.85,view:'single',
  tool:'select',pendingShape:null,editingId:null,editingMasterId:null,linkingFrom:null,
  clipboard:[],history:{undo:[],redo:[]},zero:{x:0,y:0},
  spellcheck:true,autosave:true,dirty:false,activeTab:'home',selCell:null,
  fileHandle:null,fileName:null,settingsSnap:undefined,
  snapOn(){return OP.S.settingsSnap!==false;},
};
let _autoTimer=null;
OP.queueAutosave=()=>{
  OP.S.doc&&(OP.S.doc.modified=new Date().toISOString());
  if(OP.S.autosave===false)return;
  clearTimeout(_autoTimer);
  _autoTimer=setTimeout(()=>{try{OP.autosaveNow&&OP.autosaveNow();}catch(e){}},700);
};
OP.previewRecord=()=>{
  const mm=OP.S.doc&&OP.S.doc.mailMerge;if(!mm||!mm.preview||!mm.records)return null;
  const rec=mm.records[mm.activeRecord];return rec||null;
};
OP.init=()=>{
  OP.initRibbon();
  OP.bindPages();
  OP.bindKeys();
  OP.activateTab('home');
  /* restore autosave if present, else the Welcome sample publication */
  const auto=OP.loadAutosave&&OP.loadAutosave();
  if(auto&&(auto.pages||[]).length){
    OP.S.doc=auto;OP.S.dirty=false;
    OP.renderAll();
    setTimeout(()=>OP.toast('Your autosaved document was restored. Use File → New for templates.'),600);
  }else{
    const welcome=OP.templateById('welcome');
    OP.S.doc=welcome.make();
    OP.renderAll();
    setTimeout(()=>{OP.zoomFit&&OP.zoomFit();},60);
  }
  /* Electron native menu actions (see electron/main.js) */
  if(window.openPubAPI&&window.openPubAPI.onAction){
    window.openPubAPI.onAction(act=>{
      const map={
        'new':()=>OP.openBackstage&&OP.openBackstage('new'),
        'open':()=>OP.pickFile&&OP.pickFile('.opub,.json,.oput,.pub',f=>OP.openDocFile(f)),
        'save':()=>OP.saveDoc&&OP.saveDoc(false),
        'save-as':()=>OP.saveDoc&&OP.saveDoc(true),
        'export-pdf':()=>OP.exportPDF&&OP.exportPDF(),
        'print':()=>OP.openBackstage&&OP.openBackstage('print'),
        'undo':()=>OP.undo&&OP.undo(),
        'redo':()=>OP.redo&&OP.redo(),
        'zoom-in':()=>OP.setZoom&&OP.setZoom(OP.S.zoom*1.15),
        'zoom-out':()=>OP.setZoom&&OP.setZoom(OP.S.zoom/1.15),
        'zoom-fit':()=>OP.zoomFit&&OP.zoomFit(),
        'help':()=>OP.helpDialog&&OP.helpDialog(),
        'design-checker':()=>OP.designCheckerDialog&&OP.designCheckerDialog(),
      };
      map[act]&&map[act]();
    });
  }
  window.addEventListener('beforeunload',()=>{try{OP.autosaveNow&&OP.autosaveNow();}catch(e){}});
  /* first-run hint */
  setTimeout(()=>{OP.toast('Welcome to Open Publisher — double-click any text to edit, drag objects to move them. Press ? (top-right) for the full tour.');},900);
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',OP.init);else OP.init();
})(OP);
