/* Open Publisher — file I/O: .opub save/open, Word/CSV import, PDF/HTML/PNG export, Pack & Go, mail-merge output */
window.OP=window.OP||{};
(function(OP){
"use strict";
const $=OP.$,$$=OP.$$;
OP.ESSENTIAL_CSS=`
*{box-sizing:border-box}html,body{margin:0;padding:0;background:#e9e2e4;font-family:"Segoe UI",Calibri,Arial,sans-serif}
.page{position:relative;overflow:hidden;background:#fff;box-shadow:0 2px 14px rgba(30,5,20,.35);margin:0 auto 24px auto;flex:0 0 auto}
.obj{position:absolute;cursor:default}.objInner{position:absolute;inset:0;overflow:hidden}
.objtxt{width:100%;height:100%;overflow:hidden;outline:none;white-space:pre-wrap;word-break:break-word}
.capBar{position:absolute;left:0;right:0;bottom:0;background:rgba(255,255,255,.88);padding:2pt 5pt;font-size:9pt;text-align:center}
.tableObj table{border-collapse:collapse;width:100%;height:100%;table-layout:fixed}
.tableObj td{border:1pt solid #8eaadb;padding:2pt 4pt;overflow:hidden;vertical-align:top;font-size:11pt}
.guideH,.guideV,.marginGuide,.gridOverlay,.hnd,.rotHnd,.overflowBadge,.linkBadge,.masterObjTag{display:none!important}
`;
function sanitizeName(s){return String(s||'Untitled').replace(/[\\/:*?"<>|]/g,'-').trim()||'Untitled';}
OP.serializeDoc=()=>{
  const copy=JSON.parse(JSON.stringify(OP.S.doc));
  copy.modified=new Date().toISOString();
  const clean=o=>{if(Array.isArray(o))o.forEach(clean);else if(o&&typeof o==='object'){delete o._editBefore;Object.values(o).forEach(clean);}};
  clean(copy);
  return JSON.stringify(copy,null,2);
};
OP.migrateDoc=raw=>{
  const base=OP.newDoc({title:raw.title||'Untitled'});
  const doc=OP.deepMerge(base,raw);
  doc.format='open-publisher';doc.formatVersion=1;
  if(!doc.pages||!doc.pages.length)doc.pages=[OP.newPage(doc.masters&&doc.masters[0]&&doc.masters[0].id)];
  if(!doc.masters||!doc.masters.length)doc.masters=[OP.newMaster()];
  doc.pages.forEach(p=>{p.objects=p.objects||[];p.guidesH=p.guidesH||[];p.guidesV=p.guidesV||[];p.background=p.background||{type:'solid',color:'#ffffff'};if(!p.masterId)p.masterId=doc.masters[0].id;});
  if(!doc.mailMerge)doc.mailMerge={records:null,fields:[],activeRecord:-1,preview:false};
  if(!doc.buildingBlocks)doc.buildingBlocks=[];
  if(!doc.metadata)doc.metadata={};
  if(!doc.businessInfo)doc.businessInfo={companyName:'',address:'',phone:'',email:'',website:'',tagline:'',logoSrc:''};
  return doc;
};
OP.setDocument=(doc,keepTitle)=>{
  OP.S.doc=doc;OP.S.pageIdx=0;OP.S.selIds=new Set();OP.S.editingId=null;OP.S.editingMasterId=null;
  OP.S.history={undo:[],redo:[]};OP.S.dirty=false;OP.S.zero={x:0,y:0};OP.S.fileHandle=null;OP.S.fileName=null;
  OP.renderAll();
};
OP.saveDoc=async(asNew)=>{
  OP.saveEditing&&OP.saveEditing();
  const text=OP.serializeDoc();
  const name=sanitizeName(OP.S.doc.metadata.title||OP.S.doc.title)+'.opub';
  /* File System Access API (Chromium/Electron) when available */
  try{
    if(window.showSaveFilePicker&&(asNew||!OP.S.fileHandle)){
      const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Open Publisher document',accept:{'application/json':['.opub']}}]});
      OP.S.fileHandle=handle;
      const w=await handle.createWritable();await w.write(text);await w.close();
      OP.S.dirty=false;OP.renderAll();OP.toast('Saved “'+name+'”.');return true;
    }
    if(OP.S.fileHandle&&!asNew){
      const w=await OP.S.fileHandle.createWritable();await w.write(text);await w.close();
      OP.S.dirty=false;OP.renderAll();OP.toast('Saved.');return true;
    }
  }catch(e){ if(e&&e.name==='AbortError')return false; /* fall through to download */ }
  /* Electron native save bridge */
  if(window.openPubAPI&&window.openPubAPI.saveText){
    try{const r=await window.openPubAPI.saveText(text,name);if(r){OP.S.dirty=false;OP.renderAll();OP.toast('Saved.');return true;}}catch(e){}
  }
  OP.downloadText(text,name,'application/json');
  OP.S.dirty=false;OP.renderAll();OP.toast('Saved “'+name+'” — reopen it any time with File → Open.');
  return true;
};
OP.openDocText=(text,filename)=>{
  let raw;
  try{raw=JSON.parse(text);}
  catch(e){
    OP.infoDialog('Cannot open this file',`<p>This file is not an Open Publisher document.</p><p class="mut">Classic Microsoft Publisher <b>.pub</b> files use a proprietary binary format that Microsoft never documented, so they cannot be opened directly. To move a .pub publication across: open it once in Microsoft Publisher, export <b>PDF</b>, then rebuild the layout here from our templates — or recreate it fresh. Open Publisher documents (.opub) open instantly.</p>`);
    return false;
  }
  if(!raw||(!raw.pages&&!raw.format)){OP.toast('That file does not look like an Open Publisher document.');return false;}
  const doc=OP.migrateDoc(raw);
  if(filename)doc.title=filename.replace(/\.(opub|json|oput)$/i,'');
  OP.setDocument(doc);
  OP.toast('Opened “'+doc.title+'”.');
  return true;
};
OP.openDocFile=async file=>{
  if(/\.pub$/i.test(file.name)&&!/\.opub$/i.test(file.name)){
    OP.infoDialog('Microsoft .pub files',`<p><b>${OP.esc(file.name)}</b> is a classic binary Publisher file, which cannot be decoded outside Microsoft Publisher.</p><p>Workaround: open it in Microsoft Publisher → File → Export → Create PDF/XPS, then use File → Export in Open Publisher for your new editions saved as <b>.opub</b>.</p>`);
    return;
  }
  const proceed=async()=>{
    const text=await OP.readFileAsText(file);
    OP.openDocText(text,file.name);
  };
  if(OP.S.dirty){OP.confirmDiscardChanges(proceed);return;}
  await proceed();
};
/* ---------- pictures ---------- */
OP.insertPictureFile=async(file,at)=>{
  const src=await OP.readFileAsDataURL(file);
  const img=new Image(); await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=src;});
  const dims=OP.pageDims(OP.S.doc);
  let w=at&&at.w?at.w:3.4; let h=w*(img.naturalHeight||2)/(img.naturalWidth||3);
  const maxH=dims.h*0.7; if(h>maxH){h=maxH;w=h*(img.naturalWidth||3)/(img.naturalHeight||2);}
  const x=at&&at.x!==undefined?OP.clamp(at.x,0,Math.max(0,dims.w-w)):OP.round((dims.w-w)/2,2);
  const y=at&&at.y!==undefined?OP.clamp(at.y,0,Math.max(0,dims.h-h)):OP.round((dims.h-h)/2,2);
  const o=OP.newObject('picture',{x:OP.round(x,2),y:OP.round(y,2),w:OP.round(w,2),h:OP.round(h,2),src,name:file.name.replace(/\.[^.]+$/,'')||'Picture'});
  OP.addObjectToCurrentPage(o);
  OP.toast('Picture inserted. Use Picture Format for shape, crop, filters & caption.');
  return o;
};
OP.replacePictureFor=objId=>{
  const loc=OP.locate(objId);if(!loc){OP.toast('Select a picture frame first, then Replace.');return;}
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=async()=>{const f=inp.files[0];if(!f)return;const src=await OP.readFileAsDataURL(f);OP.pushHistory();loc.obj.src=src;loc.obj.name=f.name.replace(/\.[^.]+$/,'')||loc.obj.name;OP.renderAll();OP.toast('Picture replaced.');};
  inp.click();
};
OP.pictureURLDialog=()=>{
  OP.askTextDialog('Insert Picture from Web','Image URL (https://…):','',url=>{
    if(!url)return;
    const sel=OP.selectedObj();
    if(sel&&sel.type==='picture'){OP.pushHistory();sel.src=url;OP.renderAll();}
    else{const p=OP.centerOnPage(3.4,2.4);OP.addObjectToCurrentPage(OP.newObject('picture',{x:p.x,y:p.y,w:3.4,h:2.4,src:url,name:'Web picture'}));}
    OP.toast('Online picture inserted (needs internet when printing/exporting PNG; PDF keeps it if it loads).');
  },{okLabel:'Insert'});
};
/* ---------- Word import (Ch.5) ---------- */
OP.importWordFile=async file=>{
  let buf;
  try{buf=await OP.readFileAsArrayBuffer(file);}catch(e){OP.toast('Could not read that file.');return;}
  let xmlText='';
  try{
    const zip=await OP.unzip(buf);
    const entry=zip['word/document.xml'];
    if(!entry)throw new Error('no document.xml');
    xmlText=new TextDecoder().decode(entry);
  }catch(e){OP.toast('That .docx could not be read ('+e.message+').');return;}
  const html=OP.docxXmlToHtml(xmlText);
  if(!OP.htmlToText(html).trim()){OP.toast('No text was found in that Word document.');return;}
  const finish=()=>{
    const doc=OP.newDoc({title:file.name.replace(/\.docx$/i,''),margins:OP.MARGIN_PRESETS.Narrow});
    doc.metadata.title=doc.title;
    OP.setDocument(doc);
    const dims=OP.pageDims(doc),m=doc.pageSetup.margins;
    /* Build linked boxes across pages */
    const tpl=document.createElement('template');tpl.innerHTML=html;
    let blocks=Array.from(tpl.content.childNodes).map(n=>n.nodeType===1?n.outerHTML:'<p>'+OP.esc(n.textContent)+'</p>').filter(x=>OP.htmlToText(x).trim()!=='');
    const usableW=dims.w-m.left-m.right, usableH=dims.h-m.top-m.bottom-0.6;
    let prevId=null; let firstBox=null;
    const makeBox=()=>{
      const box=OP.newObject('textbox',{x:m.left,y:m.top+0.55,w:usableW,h:usableH,html:'<p></p>',name:'Word text (linked)',fontSize:12});
      if(prevId){box.linkPrev=prevId;}
      return box;
    };
    let box=makeBox(); doc.pages[0].objects.push(box); firstBox=box;
    const head=TbodyTitle(doc,file.name.replace(/\.docx$/i,''),m,dims);
    /* chunk blocks into boxes using capacity estimates */
    const remaining=[...blocks];
    const allBlocks=[...blocks]; /* full article: the chain's source box must hold ALL of it for flow rendering */
    let guard=0;
    while(remaining.length&&guard++<500){
      const chunk=[];
      const cap=OP.textCapacity(box); let used=0;
      while(remaining.length){
        const txt=OP.htmlToText(remaining[0]); const need=Math.ceil(txt.length/cap.cpl)+0.2;
        if(used+need<=cap.lines){chunk.push(remaining.shift());used+=need;}
        else if(chunk.length===0){
          /* split long block by sentences */
          const words=txt.split(/\s+/); const take=Math.max(20,Math.floor(cap.cpl*cap.lines*0.9));
          const headTxt=words.slice(0,take).join(' '); const restTxt=words.slice(take).join(' ');
          chunk.push('<p>'+OP.esc(headTxt)+'</p>');
          if(restTxt)remaining[0]='<p>'+OP.esc(restTxt)+'</p>';else remaining.shift();
          break;
        }else break;
      }
      box.html=chunk.join('')||'<p></p>';
      if(remaining.length){
        const nextBox=makeBox(); box.linkNext=nextBox.id; nextBox.linkPrev=box.id;
        const np=OP.newPage(doc.masters[0].id); np.objects.push(nextBox); doc.pages.push(np);
        prevId=box.id; box=nextBox;
      }
    }
    if(firstBox)firstBox.html=allBlocks.join('')||'<p></p>';
    OP.setDocument(doc);
    OP.toast('Word document imported as '+doc.pages.length+' page(s) of linked text boxes. Edit the first box and watch text re-flow (Ch.5).');
  };
  function TbodyTitle(doc,title,m,dims){
    const t=OP.newObject('textbox',{x:m.left,y:m.top,w:dims.w-m.left-m.right,h:0.5,html:'<p style="font-size:20pt;font-weight:bold">'+OP.esc(title)+'</p>',fontSize:20,name:'Document Title'});
    doc.pages[0].objects.push(t); return t;
  }
  if(OP.S.dirty){OP.confirmDialog('Import Word Document','<p>Create a <b>new publication</b> from this Word document? Your current unsaved work will be replaced (it autosaves in this browser first).</p>',()=>{OP.autosaveNow&&OP.autosaveNow();finish();});}
  else finish();
};
OP.docxXmlToHtml=xml=>{
  try{
    const docXml=new DOMParser().parseFromString(xml,'text/xml');
    const paras=docXml.getElementsByTagName('w:p');
    const out=[];
    for(let i=0;i<paras.length;i++){
      const p=paras[i];
      const jc=p.getElementsByTagName('w:jc')[0]; const align=jc?jc.getAttribute('w:val'):'left';
      const styleMap={center:'center',right:'right',both:'justify',left:'left'};
      const runs=p.getElementsByTagName('w:r'); let inner='';
      for(let j=0;j<runs.length;j++){
        const r=runs[j]; const rPr=r.getElementsByTagName('w:rPr')[0];
        const has=tag=>{const el=rPr?rPr.getElementsByTagName(tag)[0]:null;return el&&!(el.getAttribute('w:val')==='false'||el.getAttribute('w:val')==='0');};
        let txt='';
        const ts=r.getElementsByTagName('w:t'); for(let k=0;k<ts.length;k++)txt+=ts[k].textContent||'';
        const brs=r.getElementsByTagName('w:br'); if(brs.length&&!txt)inner+='<br>';
        const tabs=r.getElementsByTagName('w:tab'); if(tabs.length)txt+='\t';
        if(!txt)continue;
        let t=OP.esc(txt);
        if(has('w:b'))t='<b>'+t+'</b>';
        if(has('w:i'))t='<i>'+t+'</i>';
        if(has('w:u'))t='<u>'+t+'</u>';
        inner+=t;
      }
      if(!inner.trim()){
        /* hyperlinks / other content: fall back to text */
        const ft=p.textContent||'';
        if(ft.trim())inner=OP.esc(ft);
      }
      if(inner.trim())out.push(`<p style="text-align:${styleMap[align]||'left'};font-size:12pt;line-height:1.4;margin:0 0 8pt 0">${inner}</p>`);
    }
    if(out.length)return out.join('');
  }catch(e){}
  /* fallback: plain text lines */
  const d=document.createElement('div');d.innerHTML=xml.replace(/<[^>]+>/g,'\n');
  return (d.textContent||'').split(/\n+/).filter(s=>s.trim()).map(s=>'<p>'+OP.esc(s.trim())+'</p>').join('');
};
/* ---------- spreadsheet import (Ch.6) ---------- */
OP.tableFromRows=(rows,existing)=>{
  const doc=OP.S.doc;const dims=OP.pageDims(doc),m=doc.pageSetup.margins;
  const cols=Math.min(Math.max(...rows.map(r=>r.length),1),12);
  const data=rows.slice(0,40).map(r=>r.slice(0,cols));
  let obj=existing;
  if(obj&&obj.type==='table'){
    OP.pushHistory();
    obj.rows=data.length;obj.cols=cols;
    obj.cells=data.map((row,r)=>Array.from({length:cols},(_,c)=>({html:'<p>'+OP.esc(row[c]??'')+'</p>',fill:r===0?OP.solidFill(OP.schemeColors(doc.colorScheme)[0]):{type:'none',color:'#ffffff'},color:r===0?'#ffffff':'#262626',align:'left',rowSpan:1,colSpan:1})));
    obj.colW=Array(cols).fill(obj.w/cols);obj.rowH=Array(data.length).fill(Math.max(0.3,obj.h/Math.max(1,data.length)));
    obj.h=OP.round(Math.max(0.35*data.length,0.35),2);
  }else{
    const w=Math.min(dims.w-m.left-m.right,6.8);
    obj=OP.newObject('table',{x:OP.round((dims.w-w)/2,2),y:1.6,w,h:Math.min(8,data.length*0.36),rowsN:data.length,colsN:cols});
    obj.colW=Array(cols).fill(w/cols);obj.rowH=Array(data.length).fill(0.36);
    obj.cells=data.map((row,r)=>Array.from({length:cols},(_,c)=>({html:'<p>'+OP.esc(row[c]??'')+'</p>',fill:r===0?OP.solidFill(OP.schemeColors(doc.colorScheme)[0]):{type:'none',color:'#ffffff'},color:r===0?'#ffffff':'#262626',align:'left',rowSpan:1,colSpan:1})));
    OP.addObjectToCurrentPage(obj);
  }
  OP.renderAll();
  OP.toast('Table imported: '+rows.length+' row(s) × '+cols+' column(s).'+(rows.length>40?' (first 40 rows shown — add rows as needed)':''));
  return obj;
};
OP.importSpreadsheetFile=async file=>{
  const text=await OP.readFileAsText(file);
  let rows;
  if(/\t/.test(text.split('\n')[0]||'')||/\.tsv$/i.test(file.name))rows=text.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split('\t'));
  else rows=OP.parseCSV(text);
  if(!rows.length){OP.toast('No data found in that spreadsheet.');return;}
  const sel=OP.selectedObj();
  OP.tableFromRows(rows,sel&&sel.type==='table'?sel:null);
};
/* ---------- export HTML website (Ch.9) ---------- */
OP.buildExportHTML=()=>{
  const mm=OP.S.doc.mailMerge; const wasPreview=mm.preview; mm.preview=false;
  OP.computeFlows();
  const doc=OP.S.doc; const dims=OP.pageDims(doc);
  let pagesHtml='';
  doc.pages.forEach((p,i)=>{
    pagesHtml+=`<div style="width:${dims.w}in;height:${dims.h}in;margin:0 auto 8px auto">${OP.pageInnerHTML(p,i,{static:true})}</div>`;
  });
  mm.preview=wasPreview;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${OP.esc(doc.metadata.title||doc.title)}</title><style>${OP.ESSENTIAL_CSS}.wrap{display:flex;flex-direction:column;align-items:center;padding:20px 0}.page{margin:0!important;box-shadow:none!important}body{background:#d8ccd0}</style></head><body><div class="wrap">${pagesHtml}</div><p style="text-align:center;color:#776;font-size:12px;font-family:Segoe UI,Arial">Published with Open Publisher</p></body></html>`;
};
OP.exportHTML=()=>{
  OP.saveEditing&&OP.saveEditing();
  const html=OP.buildExportHTML();
  OP.downloadText(html,sanitizeName(OP.S.doc.title)+'-webpage.html','text/html');
  OP.toast('Website exported as a single HTML file — upload it to any web host (Ch.9).');
};
/* ---------- export PNG (per page, zipped) ---------- */
OP.exportPNG=async()=>{
  OP.saveEditing&&OP.saveEditing();
  const doc=OP.S.doc,dims=OP.pageDims(doc);
  OP.computeFlows();
  const mm=doc.mailMerge;const was=mm.preview;mm.preview=false;
  const host=document.createElement('div');
  host.style.cssText=`position:fixed;left:-10000px;top:0;width:${dims.w*96}px;height:${dims.h*96}px;overflow:hidden;pointer-events:none`;
  document.body.appendChild(host);
  const DPI=180; const scale=DPI/96;
  const files=[];
  try{
    for(let i=0;i<doc.pages.length;i++){
      host.innerHTML=OP.pageInnerHTML(doc.pages[i],i,{static:true});
      const pageNode=host.firstElementChild;
      const inner=pageNode.outerHTML;
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(dims.w*DPI)}" height="${Math.round(dims.h*DPI)}"><foreignObject x="0" y="0" width="${Math.round(dims.w*DPI)}" height="${Math.round(dims.h*DPI)}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${dims.w}in;height:${dims.h}in;transform:scale(${scale});transform-origin:top left;margin:0;padding:0;background:#ffffff"><style>${OP.ESSENTIAL_CSS}</style>${inner}</div></foreignObject></svg>`;
      const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const img=new Image();
      await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;});
      const canvas=document.createElement('canvas');canvas.width=Math.round(dims.w*DPI);canvas.height=Math.round(dims.h*DPI);
      const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      URL.revokeObjectURL(url);
      const png=await new Promise(r=>canvas.toBlob(r,'image/png'));
      files.push({name:'page-'+(i+1)+'.png',data:new Uint8Array(await png.arrayBuffer())});
    }
  }catch(e){
    OP.toast('PNG export failed — online (http) pictures can block it. Try PDF export instead, which prints the page exactly.');
    console.error(e);
  }finally{host.remove();mm.preview=was;}
  if(!files.length)return;
  if(files.length===1)OP.download(new Blob([files[0].data],{type:'image/png'}),files[0].name);
  else{const zip=await OP.zipCreate(files);OP.download(zip,sanitizeName(doc.title)+'-pages-png.zip');}
  OP.toast('PNG export complete ('+files.length+' page image(s) at 180 DPI).');
};
/* ---------- PDF / Print (Ch.8) ---------- */
OP.exportPDF=async()=>{
  OP.saveEditing&&OP.saveEditing();
  OP.renderAll();
  if(window.openPubAPI&&window.openPubAPI.printToPDF){
    const dims=OP.pageDims(OP.S.doc);
    const ok=await window.openPubAPI.printToPDF({landscape:dims.w>dims.h,title:OP.S.doc.title});
    if(ok){OP.toast('PDF saved.');return;}
  }
  OP.toast('In the print dialog choose “Save as PDF” (or a PDF printer) — the page size is set to '+OP.pageDims(OP.S.doc).w+' × '+OP.pageDims(OP.S.doc).h+' in.');
  setTimeout(()=>window.print(),350);
};
OP.printDoc=()=>{
  OP.saveEditing&&OP.saveEditing();OP.renderAll();
  setTimeout(()=>window.print(),60);
};
/* ---------- Pack and Go (Ch.8) ---------- */
OP.packAndGo=async(opts={})=>{
  const doc=OP.S.doc;
  const files=[];
  files.push({name:sanitizeName(doc.title)+'.opub',data:OP.serializeDoc()});
  if(opts.html!==false)files.push({name:sanitizeName(doc.title)+'.html',data:OP.buildExportHTML()});
  const fonts=new Set();const links=[];
  const seenSrc=new Set();let imgN=0;
  const visit=o=>{
    if(o.fontFamily)fonts.add(o.fontFamily);
    if(o.type==='picture'&&o.src){
      if(o.src.startsWith('data:')){
        if(opts.images!==false&&!seenSrc.has(o.src)){seenSrc.add(o.src);imgN++;const ext=(o.src.match(/data:image\/(\w+)/)||[])[1]||'png';files.push({name:'images/picture-'+imgN+'.'+ext,data:OP.dataURLtoUint8(o.src)});}
      }else links.push(o.src);
    }
    if(o.fill&&o.fill.type==='image'&&o.fill.src&&o.fill.src.startsWith('data:')&&!seenSrc.has(o.fill.src)){seenSrc.add(o.fill.src);imgN++;files.push({name:'images/fill-'+imgN+'.png',data:OP.dataURLtoUint8(o.fill.src)});}
    if(o.type==='table')o.cells.forEach(r=>r.forEach(c=>{}));
  };
  doc.pages.forEach(p=>p.objects.forEach(visit));
  doc.masters.forEach(m=>m.objects.forEach(visit));
  files.push({name:'FONTS.txt',data:'Fonts used in this publication (install/embed these for identical commercial printing, Ch.8):\n\n'+[...fonts].join('\n')+'\n'+(links.length?'\nOnline pictures (download before printing):\n'+links.join('\n'):'')});
  files.push({name:'README-PACK.txt',data:[
    'OPEN PUBLISHER — PACK AND GO BUNDLE',
    '==================================',
    'Publication : '+(doc.metadata.title||doc.title),
    'Pages       : '+doc.pages.length,
    'Page size   : '+doc.pageSetup.widthIn+' x '+doc.pageSetup.heightIn+' in ('+doc.pageSetup.orientation+')',
    'Colour mode : '+(opts.colorModel||'Composite RGB (office printing)'),
    (opts.spot?'Spot colour plate notes: '+opts.spot:''),
    '',
    'Contents:',
    ' - the .opub source document (reopen in Open Publisher)',
    ' - an HTML copy of every page',
    ' - images/ — every embedded picture used by the publication',
    ' - FONTS.txt — fonts to supply to a commercial printer',
    '',
    'Commercial printing tips (Ch.8): supply fonts, use CMYK/spot plates',
    'for colour-critical work, keep images at 300 DPI, and proof a PDF first',
    '(File → Export → PDF).',
  ].join('\n')});
  const zip=await OP.zipCreate(files);
  OP.download(zip,sanitizeName(doc.title)+'-pack-and-go.zip');
  OP.toast('Pack and Go bundle created ('+files.length+' files).');
};
OP.packAndGoDialog=()=>{
  OP.showModal('Pack and Go Wizard (Ch.8)',
   `<p class="small mut mb">Gather the document, all pictures, a font list and an HTML copy into one ZIP for a commercial printer or colleague.</p>
    <div class="fRow"><label>Colour model</label><select id="pgColor"><option>Composite RGB (office printing)</option><option>CMYK process</option><option>Spot colour plates</option></select></div>
    <div class="fRow"><label>Spot notes</label><input type="text" id="pgSpot" placeholder="e.g. Pantone 186 C masthead"></div>
    <label class="checkRow"><input type="checkbox" id="pgImages" checked> Include embedded pictures</label>
    <label class="checkRow"><input type="checkbox" id="pgHtml" checked> Include HTML copy of pages</label>`,
   [{label:'Cancel'},{label:'Create Pack and Go ZIP',primary:true,onClick:()=>{
     OP.packAndGo({images:$('#pgImages').checked,html:$('#pgHtml').checked,colorModel:$('#pgColor').value,spot:$('#pgSpot').value});
   }}]);
};
/* ---------- mail merge output (Ch.10) ---------- */
OP.includedRecords=()=>{const mm=OP.S.doc.mailMerge;if(!mm.records)return[];return mm.records.map((r,i)=>({r,i})).filter(x=>x.r._include!==false&&!x.r._filtered).map(x=>x.r);};
OP.bakedCloneDoc=record=>{
  const copy=JSON.parse(JSON.stringify(OP.S.doc));
  const applyHtml=h=>OP.replaceFields(h,0,copy.pages.length,record,copy.businessInfo);
  const walkObj=o=>{
    if(o.html)o.html=applyHtml(o.html);
    if(o.type==='table')o.cells.forEach(row=>row.forEach(c=>c.html=applyHtml(c.html||'')));
    if(o.text)o.text=OP.htmlToText(applyHtml('<p>'+OP.esc(o.text)+'</p>'));
    if(o.caption)o.caption=OP.htmlToText(applyHtml('<p>'+OP.esc(o.caption)+'</p>'));
  };
  copy.pages.forEach(p=>p.objects.forEach(walkObj));
  copy.masters.forEach(m=>m.objects.forEach(walkObj));
  copy.mailMerge={records:null,fields:[],activeRecord:-1,preview:false};
  return OP.migrateDoc(copy);
};
OP.mergeFinish=async mode=>{
  const records=OP.includedRecords();
  if(!records.length){OP.toast('No recipients to merge — Mailings → Select Recipients first.');OP.openRecipientsDialog&&OP.openRecipientsDialog();return;}
  if(mode==='pages'){
    if(records.length>60){OP.toast('That is a lot of pages — use “ZIP of documents” for large merges instead.');return;}
    OP.pushHistory();
    const originalPages=JSON.parse(JSON.stringify(OP.S.doc.pages));
    const insertAt=OP.S.doc.pages.length;
    const newPages=[];
    records.forEach(rec=>{
      const baked=OP.bakedCloneDoc(rec);
      baked.pages.forEach(p=>{
        p.id=OP.uid(); p.objects.forEach(o=>o.id=OP.uid());
        /* references to masters keep the same master ids */
        newPages.push(p);
      });
    });
    /* avoid duplicating the first record's pages over the originals: merged set replaces originals */
    OP.S.doc.pages=newPages;
    OP.S.pageIdx=0;OP.S.selIds=new Set();
    OP.renderAll();
    OP.toast('Mail merge complete: '+records.length+' merged publication(s) as pages ('+newPages.length+' pages). Undo (Ctrl+Z) to return to the master document.');
    return;
  }
  if(mode==='files'){
    const files=records.map((rec,i)=>{
      const baked=OP.bakedCloneDoc(rec);
      const emailField=Object.keys(rec).find(k=>/mail/i.test(k));
      const label=rec[emailField]||Object.values(rec)[0]||('record-'+(i+1));
      const safe=String(label).replace(/[\\/:*?"<>|]/g,'-');
      return{name:safe+'.opub',data:JSON.stringify(baked,null,2)};
    });
    const zip=await OP.zipCreate(files);
    OP.download(zip,'mail-merge-documents.zip');
    OP.toast('Merged documents zipped ('+records.length+' files).');
    return;
  }
};
OP.mergeEmail=async()=>{
  const records=OP.includedRecords();
  if(!records.length){OP.toast('No recipients — Mailings → Select Recipients first.');return;}
  const doc=OP.S.doc;
  const files=records.map((rec,i)=>{
    const emailKey=Object.keys(rec).find(k=>/mail|e-?mail/i.test(k))||Object.keys(rec).find(k=>/@/.test(String(rec[k])));
    const to=emailKey?String(rec[emailKey]):'';
    const name=rec.FirstName||rec.Name||Object.values(rec)[0]||('Record '+(i+1));
    const bodyLines=[];
    doc.pages.forEach((p,pi)=>p.objects.forEach(o=>{
      if(o.type==='textbox')bodyLines.push(OP.htmlToText(OP.replaceFields(o.html||'',pi,doc.pages.length,rec,doc.businessInfo)));
      if(o.type==='wordart')bodyLines.push(String(o.text||''));
    }));
    const eml=['To: '+to,'Subject: '+(doc.metadata.title||doc.title)+' — for '+name,'MIME-Version: 1.0','Content-Type: text/plain; charset=utf-8','',bodyLines.join('\n\n'),'','— Sent with Open Publisher'] .join('\r\n');
    const safe=(to||String(name)).replace(/[\\/:*?"<>|]/g,'-');
    return{name:'email-'+(i+1)+'-'+safe+'.eml',data:eml};
  });
  const zip=await OP.zipCreate(files);
  OP.download(zip,'e-mail-merge.zip');
  OP.toast('E-mail merge ready: '+files.length+' .eml message(s) in the ZIP — open each to send from your mail app (review before sending, Ch.10).');
};
OP.mergeCheck=()=>{
  const mm=OP.S.doc.mailMerge;
  const problems=[];
  if(!mm.records||!mm.records.length)problems.push('No data source — choose Mailings → Select Recipients.');
  else{
    const fieldsUsed=new Set();
    OP.allObjects(OP.S.doc).forEach(x=>{const h=x.obj.html||'';let m;const re=/<<([^>]+)>>/g;while((m=re.exec(h)))fieldsUsed.add(m[1].trim());});
    fieldsUsed.forEach(f=>{if(!mm.fields.includes(f))problems.push('Merge field <<'+f+'>> has no matching column in the data source.');});
    if(![...fieldsUsed].length)problems.push('The document contains no merge fields yet — use Insert Merge Field.');
    const emailKey=mm.fields.find(f=>/mail/i.test(f));
    if(emailKey){const missing=mm.records.filter(r=>r._include!==false&&!String(r[emailKey]||'').includes('@')).length;if(missing)problems.push(missing+' included record(s) have no usable e-mail address in “'+emailKey+'”.');}
    const inc=OP.includedRecords().length;
    if(!inc)problems.push('Every record is currently excluded or filtered out.');
  }
  OP.infoDialog('Mail Merge Checker',problems.length?'<p>'+problems.map(p=>'⚠ '+OP.esc(p)).join('</p><p>')+'</p>':'<p>✓ Merge looks healthy: fields match the data source and '+OP.includedRecords().length+' recipient(s) are included.</p>');
};
/* ---------- template save/load ---------- */
OP.saveAsTemplate=()=>{
  const copy=JSON.parse(OP.serializeDoc());copy.isTemplate=true;
  OP.downloadText(JSON.stringify(copy,null,2),sanitizeName(OP.S.doc.title)+'.oput','application/json');
  OP.toast('Template saved (.oput) — reopen it via File → New → “Open a template file”.');
};
OP.loadTemplateFile=async file=>{
  const proceed=async()=>{
    const text=await OP.readFileAsText(file);
    let raw; try{raw=JSON.parse(text);}catch(e){OP.toast('That is not a template file.');return;}
    const doc=OP.migrateDoc(raw);doc.id=OP.uid();doc.title=(raw.title||file.name)+' (from template)';
    OP.setDocument(doc);
  };
  if(OP.S.dirty){OP.confirmDiscardChanges(proceed);return;}
  await proceed();
};
OP.autosaveNow=()=>{
  if(OP.S.autosave===false)return;
  try{localStorage.setItem('openPublisherAutosave.v1',OP.serializeDoc());}catch(e){/* quota (large images) — ignore */}
};
OP.loadAutosave=()=>{
  try{const t=localStorage.getItem('openPublisherAutosave.v1');if(!t)return null;return OP.migrateDoc(JSON.parse(t));}catch(e){return null;}
};
})(OP);
