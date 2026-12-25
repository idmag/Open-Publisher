/* Open Publisher — rendering: pages, objects, rulers, thumbnails, properties */
window.OP=window.OP||{};
(function(OP){
"use strict";
const $=OP.$,$$=OP.$$;
OP.WORDART_STYLES=[
 {id:'arch',label:'Arch Up'},{id:'down',label:'Arch Down'},{id:'circle',label:'Circle'},{id:'wave',label:'Wave'},
 {id:'plain',label:'Plain Gradient'},{id:'outline',label:'Outline'},{id:'shadow',label:'Shadow'},{id:'up',label:'Curve Up'},{id:'stack',label:'Stacked'},
];
OP.TABLE_STYLES=['No Style, Table Grid','Light Style 1','Medium Blue','Medium Azure','Dark Accent 1','Colourful Banded'];
OP.applyTableStyle=(obj,name,doc)=>{
  const cs=OP.schemeColors(doc?doc.colorScheme:'Office');
  obj.styleName=name;
  const headFill=name.startsWith('Light')?'#D9E2F3':name.startsWith('Dark')?cs[4]:name.startsWith('Colourful')?cs[1]:cs[0];
  const headColor=name.startsWith('Light')?'#262626':'#ffffff';
  const band=name.includes('Banded')||name.startsWith('Medium')?'#EAF0FA':'#F2F2F2';
  obj.cells.forEach((row,r)=>row.forEach((cell,c)=>{
    if(cell._hidden)return;
    if(r===0&&obj.headerRow){cell.fill=OP.solidFill(headFill);cell.color=headColor;}
    else if(obj.bandedRows){cell.fill=OP.solidFill(r%2?band:'#ffffff');if(cell.color==='#ffffff')cell.color='#262626';}
  }));
};
/* ---------- linked text flow (Ch.5) ---------- */
function stripTags(html){const d=document.createElement('div');d.innerHTML=html||'';return (d.textContent||'').trim();}
function blockTag(html){const m=String(html).match(/^\s*<([a-zA-Z0-9]+)/);return m?m[1].toLowerCase():'p';}
function splitBlock(html,maxChars){
  const text=stripTags(html); const tag=['p','div','li','h1','h2','h3','h4'].includes(blockTag(html))?blockTag(html):'p';
  if(text.length<=maxChars)return[html,''];
  let cut=text.lastIndexOf(' ',maxChars); if(cut<10)cut=maxChars;
  const head=text.slice(0,cut).trim(), rest=text.slice(cut).trim();
  const wrap=t=>'<'+tag+'>'+OP.esc(t)+'</'+tag+'>';
  return[wrap(head),wrap(rest)];
}
function capacity(obj){
  const fs=obj.fontSize||12, lh=obj.lineHeight||1.2, inset=obj.inset??0.1;
  const cols=Math.max(1,obj.columns||1);
  const lines=Math.max(1,Math.floor(((obj.h-inset*2)*72)/(fs*lh)));
  const cpl=Math.max(6,Math.floor(((obj.w-inset*2)*72)/(fs*0.52)));
  return{lines,cpl,totalChars:lines*cpl};
}
OP.textCapacity=capacity;
function estimateHeightIn(obj,html){
  const text=stripTags(html); const{lines,cpl}=capacity(obj);
  const need=Math.max(1,Math.ceil(text.length/Math.max(6,cpl)));
  const fs=obj.fontSize||12,lh=obj.lineHeight||1.2,inset=obj.inset??0.1;
  return need*fs*lh/72+inset*2;
}
OP.computeFlows=()=>{
  const doc=OP.S.doc; const flows={}; const overflowById={};
  const all=[]; doc.pages.forEach(p=>p.objects.filter(o=>o.type==='textbox').forEach(o=>all.push(o)));
  doc.masters.forEach(m=>m.objects.filter(o=>o.type==='textbox').forEach(o=>all.push(o)));
  /* grow-to-fit for unlinked boxes */
  all.forEach(o=>{if(o.autofit==='grow'&&!o.linkNext&&!o.linkPrev){const need=estimateHeightIn(o,o.html);if(need>o.h&&need<30)o.h=OP.round(need,2);}});
  const byId={}; all.forEach(o=>byId[o.id]=o);
  const hasPrev={}; all.forEach(o=>{if(o.linkNext)hasPrev[o.linkNext]=true;});
  const visited=new Set();
  const heads=all.filter(o=>o.linkNext&&!hasPrev[o.id]);
  heads.forEach(head=>{
    const chain=[]; let cur=head,guard=0;
    while(cur&&guard++<100){chain.push(cur);visited.add(cur.id);cur=cur.linkNext?byId[cur.linkNext]:null;}
    let tpl=document.createElement('template'); tpl.innerHTML=head.html||'';
    let queue=Array.from(tpl.content.childNodes).map(n=>n.nodeType===1?n.outerHTML:'<p>'+OP.esc(n.textContent||'')+'</p>').filter(x=>x.trim());
    if(!queue.length)queue=['<p></p>'];
    chain.forEach((box,bi)=>{
      const cap=capacity(box); let usedLines=0; const chunks=[];
      while(queue.length){
        const block=queue[0]; const txt=stripTags(block); const blines=Math.max(1,Math.ceil(txt.length/cap.cpl))+0.15;
        if(usedLines+blines<=cap.lines){chunks.push(block);usedLines+=blines;queue.shift();}
        else if(chunks.length===0){
          const remainingChars=Math.max(10,Math.floor((cap.lines-usedLines)*cap.cpl));
          const[hd,rest]=splitBlock(block,remainingChars);
          chunks.push(hd); usedLines=cap.lines;
          if(rest)queue[0]=rest; else queue.shift();
          /* if this is last box, keep rest flagged as overflow below */
          if(bi===chain.length-1&&rest){queue=[rest];}
          break;
        } else break;
      }
      flows[box.id]=chunks.join('')||'<p></p>';
      if(bi===chain.length-1&&queue.length)overflowById[box.id]=true;
    });
  });
  /* boxes that are link targets without a head (broken chain): treat own html as source */
  all.forEach(o=>{if(o.linkPrev&&!visited.has(o.id)&&!flows[o.id]){flows[o.id]=o.html;}});
  OP._flows={map:flows,overflow:overflowById,visited};
  return OP._flows;
};
/* ---------- per-object HTML ---------- */
function txtStyle(obj,pageIdx){
  let fs=obj.fontSize||12;
  const htmlForFit=(OP._flows&&OP._flows.map[obj.id])||obj.html||'';
  if(obj.autofit==='shrink'){
    const cap=capacity(obj); const need=Math.max(1,Math.ceil(stripTags(htmlForFit).length/cap.cpl));
    if(need>cap.lines)fs=Math.max(5,fs*cap.lines/need);
  }
  const inset=obj.inset??0.1;
  const columnsStyle=obj.columns>1?`column-count:${obj.columns};column-gap:0.25in;column-rule:1pt solid #BFBFBF;`:'';
  let extra='';
  if(obj.wordArtPreset){
    const preset=obj.wordArtPreset;
    extra=`font-family:'Arial Black',Arial,sans-serif;background:linear-gradient(135deg,${preset.c1},${preset.c2});-webkit-background-clip:text;background-clip:text;color:transparent;`;
    if(preset.shadow)extra+=`filter:drop-shadow(2pt 3pt 2pt rgba(0,0,0,.35));`;
    if(preset.outline)extra+=`-webkit-text-stroke:1.5pt ${preset.c1};color:transparent;background:none;`;
  }
  return{fontSize:fs,css:`font-family:${obj.fontFamily||'Calibri'};font-size:${fs}pt;color:${obj.color||'#262626'};text-align:${obj.align||'left'};line-height:${obj.lineHeight||1.2};padding:${inset}in;white-space:${obj.wordWrap===false?'nowrap':'pre-wrap'};${obj.bold?'font-weight:bold;':''}${obj.italic?'font-style:italic;':''}${obj.underline?'text-decoration:underline;':''}${columnsStyle}${extra}`};
}
OP.clipPathFor=clip=>{
  switch(clip){
    case 'circle':return'border-radius:50%';
    case 'round':return'border-radius:9%';
    case 'diamond':return'clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)';
    case 'hexagon':return'clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
    case 'octagon':return'clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)';
    case 'star':return'clip-path:polygon(50% 0%,62% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,38% 35%)';
    case 'arch':return'border-radius:50% 50% 0 0 / 28% 28% 0 0';
    default:return'';
  }
};
function pictureHTML(obj){
  const f=obj.filters||{brightness:100,contrast:100,saturate:100,sepia:0,hue:0};
  const filter=`brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturate}%) sepia(${f.sepia}%) hue-rotate(${f.hue}deg)`;
  const clip=OP.clipPathFor(obj.clip);
  const fillCss=obj.fill&&obj.fill.type!=='solid'?OP.fillStyle(obj.fill):null;
  const outerStyle=`width:100%;height:100%;overflow:hidden;position:relative;${clip};${fillCss?`background:${fillCss.background};`:obj.fill&&obj.fill.type==='solid'?`background:${obj.fill.color};`:''}${obj.borderRadius?`border-radius:${obj.borderRadius}%;`:''}`;
  let inner='';
  if(obj.src){
    inner=`<img src="${obj.src}" draggable="false" style="position:absolute;left:50%;top:50%;width:100%;height:100%;object-fit:cover;transform:translate(calc(-50% + ${obj.cropX||0}%),calc(-50% + ${obj.cropY||0}%)) scale(${obj.cropScale||1});filter:${filter}">`;
    if(obj.tint)inner+=`<div style="position:absolute;inset:0;background:${obj.tint};opacity:.28;mix-blend-mode:multiply"></div>`;
  }else{
    inner=`<div style="position:absolute;inset:0;display:flex;flex-direction:column;gap:2pt;align-items:center;justify-content:center;color:${OP.luminance(obj.fill?.color||'#D9E2F3')>0.6?'#595959':'#ffffff'};text-align:center;padding:6pt"><div style="font-size:26pt;line-height:1">🖼</div><div style="font-size:10pt;font-weight:600">Insert Picture</div><div style="font-size:8.5pt;opacity:.85">click frame, then Picture Format → Replace</div></div>`;
  }
  const caption=obj.caption?`<div class="capBar" style="color:${obj.captionColor||'#262626'}">${OP.esc(obj.caption)}</div>`:'';
  return`<div style="${outerStyle}">${inner}${caption}</div>`;
}
function shapeSVG(obj){
  const def=OP.shapeById(obj.shape); const uid='g'+obj.id.replace(/\W/g,'');
  const fill=obj.fill||OP.solidFill('#4472C4');
  let fillAttr='',defs='';
  if(fill.type==='solid'||fill.type==='none')fillAttr=`fill="${fill.type==='none'?'transparent':fill.color}"`;
  else if(fill.type==='gradient'||fill.type==='texture'){
    defs=`<linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${fill.angle||45} 0.5 0.5)"><stop offset="0" stop-color="${fill.color}"/><stop offset="1" stop-color="${fill.color2||fill.color}"/></linearGradient>`;
    fillAttr=`fill="url(#${uid})"`;
  }else if(fill.type==='pattern'){
    const pid=fill.pattern||'dots',col=fill.patternColor||'#000000';
    let pat='';
    if(pid==='dots')pat=`<pattern id="${uid}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${fill.color}"/><circle cx="6" cy="6" r="2.2" fill="${col}"/></pattern>`;
    else if(pid==='grid')pat=`<pattern id="${uid}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${fill.color}"/><path d="M14 0H0V14" fill="none" stroke="${col}" stroke-width="1.4"/></pattern>`;
    else if(pid==='diag')pat=`<pattern id="${uid}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="${fill.color}"/><rect width="4" height="10" fill="${col}"/></pattern>`;
    else if(pid==='cross')pat=`<pattern id="${uid}" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="${fill.color}"/><path d="M0 11 L11 0 M0 0 L11 11" stroke="${col}" stroke-width="1.1"/></pattern>`;
    else if(pid==='hatch')pat=`<pattern id="${uid}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${fill.color}"/><rect width="8" height="2.4" fill="${col}"/></pattern>`;
    else pat=`<pattern id="${uid}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${fill.color}"/><rect width="16" height="7" fill="${col}" opacity=".45"/><rect width="7" height="16" fill="${col}" opacity=".45"/></pattern>`;
    defs=pat; fillAttr=`fill="url(#${uid})"`;
  }else if(fill.type==='image'&&fill.src){
    defs=`<pattern id="${uid}" width="100" height="100" patternUnits="userSpaceOnUse"><image href="${fill.src}" width="100" height="100" preserveAspectRatio="xMidYMid slice"/></pattern>`;
    fillAttr=`fill="url(#${uid})"`;
  }
  const line=obj.line||{};
  const strokeAttr=line.style==='none'||!line.width?'stroke="none"':`stroke="${line.color||'#000'}" stroke-width="${(line.width||1)*1.6}" ${line.style==='dash'?'stroke-dasharray="7 4"':line.style==='dot'?'stroke-dasharray="2 3"':line.style==='dashdot'?'stroke-dasharray="8 3 2 3"':''}`;
  let body=''; try{body=def.el(fillAttr,strokeAttr);}catch(e){body='';}
  return`<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible"><defs>${defs}</defs>${body}</svg>`;
}
function shapeHTML(obj,pageIdx){
  const sh=obj.shadow; let filterCss='';
  if(sh&&sh.on){const a=((sh.angle??45)-90)*Math.PI/180;filterCss=`filter:drop-shadow(${Math.cos(a)*(sh.offset||3)}pt ${Math.sin(a)*(sh.offset||3)}pt ${sh.blur??6}pt ${sh.color||'rgba(0,0,0,0.35)'});`;}
  let tilt='';
  if(obj.tiltX||obj.tiltY)tilt=`transform:perspective(700px) rotateX(${obj.tiltY||0}deg) rotateY(${obj.tiltX||0}deg);`;
  const bevel=obj.bevel?`<div style="position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.45),rgba(255,255,255,0) 45%,rgba(0,0,0,.22) 80%);pointer-events:none"></div>`:'';
  const text=obj.html?`<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:8pt;overflow:hidden"><div class="objtxt" style="width:100%;font-family:${obj.fontFamily||'Calibri'};font-size:${obj.fontSize||14}pt;color:${obj.color||'#fff'};text-align:${obj.align||'center'};line-height:1.2;${obj.bold?'font-weight:bold;':''}${obj.italic?'font-style:italic;':''}${obj.underline?'text-decoration:underline;':''}">${OP.replaceFields(obj.html,pageIdx,OP.S.doc.pages.length,OP.previewRecord(),OP.S.doc.businessInfo)}</div></div>`:'';
  return`<div style="position:absolute;inset:0;${filterCss}${tilt}">${shapeSVG(obj)}${bevel}${text}</div>`;
}
function lineHTML(obj){
  const l=obj.line||{}; const col=l.color||'#262626';
  const dash=l.style==='dash'?'stroke-dasharray="8 4"':l.style==='dot'?'stroke-dasharray="2 3"':l.style==='dashdot'?'stroke-dasharray="9 3 2 3"':'';
  const marker=obj.arrowEnd?`<marker id="arr-${obj.id}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 Z" fill="${col}"/></marker>`:'';
  return`<svg viewBox="0 0 100 20" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible"><defs>${marker}</defs><line x1="2" y1="10" x2="98" y2="10" stroke="${col}" stroke-width="${(l.width||1.5)*1.8}" ${dash} ${obj.arrowEnd?'marker-end="url(#arr-'+obj.id+')"':''}/></svg>`;
}
function wordArtHTML(obj){
  const st=obj.style||'arch';
  const grad=`linear-gradient(180deg, ${obj.color}, ${obj.color2||obj.color})`;
  const shadowCss=obj.shadow&&obj.shadow.on?'filter:drop-shadow(2pt 3pt 3pt rgba(0,0,0,.35));':'';
  const font=`font-family:${obj.fontFamily||'Arial Black'};font-weight:900;text-align:center;`;
  if(st==='plain'||st==='stack'){
    const inner=st==='stack'?('<span style="display:block;font-size:'+((obj.fontSize||40)*0.62)+'pt;letter-spacing:6pt">'+OP.esc(obj.text)+'</span>'):'';
    return`<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;${shadowCss}"><div style="${font}font-size:${obj.fontSize||40}pt;line-height:1.25;background:${grad};-webkit-background-clip:text;background-clip:text;color:transparent">${OP.esc(obj.text)}${inner}</div></div>`;
  }
  if(st==='outline'){
    return`<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;${shadowCss}"><div style="${font}font-size:${obj.fontSize||40}pt;line-height:1.1;color:transparent;-webkit-text-stroke:2pt ${obj.color}">${OP.esc(obj.text)}</div></div>`;
  }
  if(st==='shadow'){
    return`<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><div style="${font}font-size:${obj.fontSize||40}pt;line-height:1.1;color:${obj.color};text-shadow:3pt 3pt 0 rgba(0,0,0,.30)">${OP.esc(obj.text)}</div></div>`;
  }
  const uid='wa'+obj.id.replace(/\W/g,'')+Math.floor(Math.random()*99999);
  let path='';
  if(st==='arch')path='M30,165 Q300,-40 570,165';
  else if(st==='down')path='M30,45 Q300,225 570,45';
  else if(st==='up'||st==='wave')path='M25,130 C150,60 220,170 310,100 C400,35 480,150 575,80';
  else if(st==='circle')path='M300,30 m-150,0 a150,110 0 1,1 300,0 a150,110 0 1,1 -300,0';
  else path='M25,140 Q300,40 575,140';
  const fs=Math.max(18,(obj.fontSize||40)*2.1);
  return`<div style="position:absolute;inset:0;${shadowCss}"><svg viewBox="0 0 600 200" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;overflow:visible"><defs><path id="${uid}" d="${path}"/><linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${obj.color2||obj.color}"/><stop offset="1" stop-color="${obj.color}"/></linearGradient></defs><text font-family="${obj.fontFamily||'Arial Black'}" font-weight="900" font-size="${fs}" fill="url(#${uid}g)"><textPath href="#${uid}" startOffset="50%" text-anchor="middle">${OP.esc(obj.text)}</textPath></text></svg></div>`;
}
function chartSVG(obj){
  const labels=obj.labels&&obj.labels.length?obj.labels:['A','B','C'];
  const values=(obj.values&&obj.values.length?obj.values:labels.map(()=>1)).map(v=>parseFloat(v)||0);
  const cs=OP.schemeColors(OP.S.doc.colorScheme);
  const palette=[obj.color||cs[0],cs[1],cs[2],cs[3],cs[0],cs[1]];
  const W=640,H=400,ml=54,mr=16,mt=obj.title?44:18,mb=38, cw=W-ml-mr, ch=H-mt-mb;
  const max=Math.max(...values,1)*1.15;
  let s=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">`;
  if(obj.title)s+=`<text x="${W/2}" y="26" text-anchor="middle" font-size="21" font-weight="bold" fill="#262626" font-family="Calibri">${OP.esc(obj.title)}</text>`;
  const grid=(v,y)=>`<line x1="${ml}" y1="${y}" x2="${ml+cw}" y2="${y}" stroke="#D9D9D9" stroke-width="1"/><text x="${ml-6}" y="${y+4}" text-anchor="end" font-size="11" fill="#595959">${Math.round(v*10)/10}</text>`;
  if(obj.chartType==='pie'){
    const total=values.reduce((a,b)=>a+b,0)||1; let a0=-Math.PI/2; const cx=ml+cw/2,cy=mt+ch/2,r=Math.min(cw,ch)/2-8;
    values.forEach((v,i)=>{
      const a1=a0+ (v/total)*Math.PI*2; const large=(a1-a0)>Math.PI?1:0;
      const x1=cx+r*Math.cos(a0),y1=cy+r*Math.sin(a0),x2=cx+r*Math.cos(a1),y2=cy+r*Math.sin(a1);
      s+=`<path d="M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${palette[i%palette.length]}" stroke="#fff" stroke-width="2"/>`;
      if(obj.showDataLabels){const mid=(a0+a1)/2;s+=`<text x="${cx+r*0.62*Math.cos(mid)}" y="${cy+r*0.62*Math.sin(mid)}" text-anchor="middle" font-size="12" fill="#fff" font-weight="bold">${Math.round(v/total*100)}%</text>`;}
      a0=a1;
    });
  }else{
    for(let g=0;g<=4;g++){const v=max*g/4,y=mt+ch-(v/max)*ch;s+=grid(v,y);}
    const n=values.length; const slot=cw/n;
    if(obj.chartType==='bar'||obj.chartType==='barH'){
      if(obj.chartType==='bar'){
        values.forEach((v,i)=>{const bh=(v/max)*ch;const x=ml+i*slot+slot*0.18,bw=slot*0.64,y=mt+ch-bh;
          s+=`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${palette[i%palette.length]}" rx="3"/>`;
          if(obj.showDataLabels)s+=`<text x="${x+bw/2}" y="${y-5}" text-anchor="middle" font-size="12" font-weight="bold" fill="#404040">${v}</text>`;
          s+=`<text x="${x+bw/2}" y="${mt+ch+18}" text-anchor="middle" font-size="12" fill="#404040">${OP.esc(labels[i]||'')}</text>`;});
      }else{
        values.forEach((v,i)=>{const bw=(v/max)*cw;const sh2=ch/n;const y=mt+i*sh2+sh2*0.18,bh=sh2*0.62;
          s+=`<rect x="${ml}" y="${y}" width="${bw}" height="${bh}" fill="${palette[i%palette.length]}" rx="3"/>`;
          if(obj.showDataLabels)s+=`<text x="${ml+bw+6}" y="${y+bh/2+4}" font-size="12" font-weight="bold" fill="#404040">${v}</text>`;
          s+=`<text x="${ml-6}" y="${y+bh/2+4}" text-anchor="end" font-size="12" fill="#404040">${OP.esc(labels[i]||'')}</text>`;});
      }
    }else{
      const pts=values.map((v,i)=>[ml+slot*(i+0.5), mt+ch-(v/max)*ch]);
      if(obj.chartType==='area'){s+=`<polygon points="${ml},${mt+ch} ${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')} ${ml+cw},${mt+ch}" fill="${palette[0]}" opacity="0.35"/>`;}
      s+=`<polyline points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="none" stroke="${palette[0]}" stroke-width="3.5" stroke-linejoin="round"/>`;
      pts.forEach((p,i)=>{s+=`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${palette[i%palette.length]}" stroke="#fff" stroke-width="2"/>`;
        if(obj.showDataLabels)s+=`<text x="${p[0]}" y="${p[1]-10}" text-anchor="middle" font-size="12" font-weight="bold" fill="#404040">${values[i]}</text>`;
        s+=`<text x="${p[0]}" y="${mt+ch+18}" text-anchor="middle" font-size="12" fill="#404040">${OP.esc(labels[i]||'')}</text>`;});
    }
  }
  if(obj.showLegend&&obj.chartType!=='pie'){
    s+=`<g font-size="12" fill="#404040"><rect x="${ml}" y="${H-14}" width="12" height="12" fill="${palette[0]}"/><text x="${ml+17}" y="${H-4}">${OP.esc(obj.title||'Series 1')}</text></g>`;
  }
  s+='</svg>'; return s;
}
function tableHTML(obj,pageIdx){
  const totalW=obj.colW.reduce((a,b)=>a+b,0)||obj.cols;
  let html='<table>';
  obj.cells.forEach((row,r)=>{
    const rh=obj.rowH[r]||0.35;
    html+=`<tr style="height:${rh}in">`;
    row.forEach((cell,c)=>{
      if(cell._hidden)return;
      const cw=(obj.colW[c]||1)/totalW*100;
      const fillCss=OP.fillStyle(cell.fill&&cell.fill.type!=='none'?cell.fill:{type:'solid',color:r===0&&obj.headerRow?'#4472C4':'#ffffff'});
      const bg=fillCss.background||'#ffffff';
      const tdStyle=`width:${cw}%;background:${bg};color:${cell.color||'#262626'};text-align:${cell.align||'left'}`;
      html+=`<td data-r="${r}" data-c="${c}" rowspan="${cell.rowSpan||1}" colspan="${cell.colSpan||1}" style="${tdStyle}"><div class="cellTxt" style="outline:none">${OP.replaceFields(cell.html||'',pageIdx,OP.S.doc.pages.length,OP.previewRecord(),OP.S.doc.businessInfo)}</div></td>`;
    });
    html+='</tr>';
  });
  html+='</table>';
  return html;
}
OP.objectInnerHTML=(obj,pageIdx,opts={})=>{
  switch(obj.type){
    case 'textbox':{
      const flow=OP._flows&&OP._flows.map[obj.id];
      const isFlowChunk=OP._flows&&OP._flows.visited&&OP._flows.visited.has(obj.id)&&!(obj.linkPrev==null);
      const raw=isFlowChunk?(flow||''):(obj.html||'');
      const editing=(OP.S.editingId===obj.id)&&!opts.static; /* thumbnails/export copies are never editable */
      const html=editing?raw:OP.replaceFields(raw,pageIdx,OP.S.doc.pages.length,OP.previewRecord(),OP.S.doc.businessInfo);
      const ts=txtStyle(obj,pageIdx);
      const justify=obj.valign==='middle'?'center':obj.valign==='bottom'?'flex-end':'flex-start';
      const fillCss=OP.fillStyle(obj.fill);
      const lineCss=OP.lineStyle(obj.line);
      const sh=OP.shadowStyle(obj.shadow);
      const bevel=obj.bevel?'box-shadow:inset 2pt 2pt 3pt rgba(255,255,255,.5), inset -2pt -2pt 3pt rgba(0,0,0,.25), 2pt 3pt 5pt rgba(0,0,0,.3);':'';
      const innerStyle=`width:100%;height:100%;display:flex;flex-direction:column;justify-content:${justify};overflow:hidden;${fillCss.background&&fillCss.background!=='transparent'?'background:'+fillCss.background+';':''}${lineCss.borderWidth?`border:${lineCss.borderWidth} ${lineCss.borderStyle} ${lineCss.borderColor};`:''}${sh.boxShadow?'box-shadow:'+sh.boxShadow+';':''}${bevel}`;
      return`<div style="${innerStyle}"><div class="objtxt" ${editing?'contenteditable="true" spellcheck="'+(OP.S.spellcheck?'true':'false')+'"':''} style="${ts.css}">${html}</div></div>`;
    }
    case 'picture':return pictureHTML(obj);
    case 'shape':return shapeHTML(obj,pageIdx);
    case 'line':return lineHTML(obj);
    case 'icon':{const c=OP.clipById(obj.clipId);return`<svg viewBox="0 0 100 100" style="width:100%;height:100%;display:block">${c.svg}</svg>`;}
    case 'wordart':return wordArtHTML(obj);
    case 'chart':return`<div style="position:absolute;inset:0;background:${obj.fill&&obj.fill.type==='solid'?obj.fill.color:'#ffffff'};padding:4pt">${chartSVG(obj)}</div>`;
    case 'table':return tableHTML(obj,pageIdx);
    default:return'';
  }
};
function handlesHTML(obj){
  if(obj.locked)return'';
  return`<div class="rotHnd" data-handle="rotate" title="Rotate">⟳</div>`+['nw','n','ne','e','se','s','sw','w'].map(h=>`<div class="hnd ${h}" data-handle="${h}"></div>`).join('');
}
OP.renderObjectDiv=(obj,pageIdx,idx,opts={})=>{
  const sel=OP.S.selIds&&OP.S.selIds.has(obj.id)&&!opts.static;
  const editing=OP.S.editingId===obj.id;
  const flow=OP._flows&&OP._flows.overflow[obj.id];
  const isMaster=!!opts.isMaster;
  const style=`left:${obj.x}in;top:${obj.y}in;width:${obj.w}in;height:${obj.h}in;transform:rotate(${obj.rot||0}deg);opacity:${obj.opacity??1};z-index:${editing?9000:(isMaster?5:10+idx)};${obj.visible===false&&!opts.static?'display:none;':''}${obj.locked&&!opts.static?'':''}`;
  const cls=['obj',obj.type+'Obj',sel?'selected':'',editing?'editing':'',obj.locked?'lockedObj':'',isMaster?'masterObj':''].filter(Boolean).join(' ');
  const badges=!opts.static?`${flow?'<div class="overflowBadge">⤓ text overflows — link or resize</div>':''}${obj.linkNext||obj.linkPrev?'<div class="linkBadge">⛓ linked</div>':''}`:'';
  return`<div class="${cls}" data-oid="${obj.id}" data-page="${pageIdx}" data-master="${isMaster?1:0}" title="${OP.esc(obj.name||obj.type)}" style="${style}"><div class="objInner">${OP.objectInnerHTML(obj,pageIdx,opts)}</div>${badges}${isMaster&&OP.S.editingMasterId?'<div class="masterObjTag">master</div>':''}${sel?handlesHTML(obj):''}${sel&&obj.type==='table'&&!opts.static?tableColHandles(obj):''}</div>`;
};
function tableColHandles(obj){
  const total=obj.colW.reduce((a,b)=>a+b,0)||1; let acc=0,out='';
  for(let c=0;c<obj.colW.length-1;c++){acc+=obj.colW[c];const pct=acc/total*100;out+=`<div class="colHnd" data-col="${c}" style="position:absolute;top:0;bottom:0;left:calc(${pct}% - 3px);width:6px;cursor:ew-resize;z-index:20001"></div>`;}
  return out;
}
OP.pageInnerHTML=(page,pageIdx,opts={})=>{
  const doc=OP.S.doc; const dims=OP.pageDims(doc);
  const bg=page.background||{type:'solid',color:'#ffffff'};
  const bgCss=OP.fillStyle(bg);
  let style=`width:${dims.w}in;height:${dims.h}in;${bgCss.background?'background:'+bgCss.background+';':''}${bgCss.backgroundImage?'background-image:'+bgCss.backgroundImage+';background-size:'+(bgCss.backgroundSize||'auto')+';':''}`;
  let inner='';
  if(!opts.static&&doc.settings.showGrid){
    const g=doc.settings.gridSpacing||0.25;
    inner+=`<div class="gridOverlay" style="background-image:linear-gradient(to right,rgba(119,28,63,.10) 1px,transparent 1px),linear-gradient(to bottom,rgba(119,28,63,.10) 1px,transparent 1px);background-size:${g}in ${g}in"></div>`;
  }
  if(!opts.static&&doc.settings.showMarginGuides){
    const m=doc.pageSetup.margins;
    inner+=`<div class="marginGuide" style="left:${m.left}in;top:${m.top}in;right:${m.right}in;bottom:${m.bottom}in"></div>`;
  }
  if(!opts.static&&doc.pageSetup.columns>1){
    const m=doc.pageSetup.margins, usable=dims.w-m.left-m.right, cw=(usable-(doc.pageSetup.columns-1)*doc.pageSetup.columnSpacing)/doc.pageSetup.columns;
    for(let i=1;i<doc.pageSetup.columns;i++){const x=m.left+i*(cw+doc.pageSetup.columnSpacing)-doc.pageSetup.columnSpacing/2;inner+=`<div style="position:absolute;top:${m.top}in;bottom:${m.bottom}in;left:${x}in;border-left:1px dashed #7B9E57;opacity:.7;pointer-events:none"></div>`;}
  }
  /* guides */
  if(!opts.static){
    (page.guidesH||[]).forEach((gy,i)=>{inner+=`<div class="guideH" data-guide="h" data-gi="${i}" style="top:${gy}in"></div>`;});
    (page.guidesV||[]).forEach((gx,i)=>{inner+=`<div class="guideV" data-guide="v" data-gi="${i}" style="left:${gx}in"></div>`;});
  }
  /* master objects */
  const master=doc.masters.find(x=>x.id===page.masterId)||doc.masters[0];
  const editingMaster=OP.S.editingMasterId===(master&&master.id);
  if(master)master.objects.filter(o=>o.visible!==false||opts.static).forEach((o,i)=>{inner+=OP.renderObjectDiv(o,pageIdx,i,{static:opts.static,isMaster:true});});
  const pageOpacity=OP.S.editingMasterId&&!opts.static?'opacity:.45;pointer-events:none;':'';
  inner+=`<div style="position:absolute;inset:0;${pageOpacity}">`;
  page.objects.forEach((o,i)=>{if(o.visible!==false||opts.static)inner+=OP.renderObjectDiv(o,pageIdx,i,{static:opts.static});});
  inner+='</div>';
  return`<div class="page ${editingMaster&&!opts.static?'editingMaster':''}" data-pageidx="${pageIdx}" style="${style}">${inner}</div>`;
};
/* ---------- rulers ---------- */
OP.drawRulers=()=>{
  const doc=OP.S.doc; if(!doc)return;
  const show=doc.settings.showRulers!==false;
  OP.$('#rulerRow').style.display=show?'flex':'none';
  OP.$('#rulerLeft').style.display=show?'block':'none';
  if(!show)return;
  const scroll=$('#canvasScroll'), pagesEl=$('#pages');
  const zoom=OP.S.zoom; const ppi=96*zoom;
  const contentW=Math.max(scroll.clientWidth,pagesEl.scrollWidth||0,600);
  const contentH=Math.max(scroll.clientHeight,pagesEl.scrollHeight||0,600);
  const firstWrap=pagesEl.querySelector('.pageWrap');
  let originX=36,originY=36;
  if(firstWrap){const sr=scroll.getBoundingClientRect(),pr=firstWrap.getBoundingClientRect();originX=(pr.left-sr.left)+scroll.scrollLeft;originY=(pr.top-sr.top)+scroll.scrollTop;}
  const zero=OP.S.zero||{x:0,y:0};
  const unit=doc.settings.unit||'inch';
  const topC=$('#rulerTopCanvas'), leftC=$('#rulerLeftCanvas');
  const dpr=window.devicePixelRatio||1;
  function setup(canvas,w,h){canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+'px';canvas.style.height=h+'px';const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);return ctx;}
  /* top */
  const topInner=$('#rulerTopInner'); topInner.style.width=contentW+'px';
  const tctx=setup(topC,contentW,22); tctx.fillStyle='#f3ecee';tctx.fillRect(0,0,contentW,22);
  tctx.strokeStyle='#9a7d87';tctx.fillStyle='#6b4a55';tctx.font='9px Segoe UI';tctx.lineWidth=1;
  const dims=OP.pageDims(doc);
  const totalInX=dims.w*3; /* draw beyond page a bit */
  const stepIn = unit==='mm'?0.3937:unit==='cm'?0.3937:unit==='pt'?1/6:unit==='pica'?1/3:0.1;
  const majorEvery = unit==='mm'||unit==='cm'?10:unit==='pt'?72:unit==='pica'?6:1; /* in unit space handled below */
  for(let inch=-zero.x; inch<totalInX; inch+=stepIn){
    const px=originX+(inch+zero.x)*ppi; if(px<0||px>contentW)continue;
    const isMajor=Math.abs(inch/stepIn - Math.round(inch/stepIn))<0.001 && (unit==='inch'?Math.abs(inch-Math.round(inch))<stepIn/2:unit==='cm'||unit==='mm'?Math.abs((inch*2.54)-Math.round(inch*2.54))<0.01:unit==='pt'?Math.abs(inch*72-Math.round(inch*72))<1:Math.abs(inch*6-Math.round(inch*6))<0.01);
    const h=isMajor?11:5;
    tctx.beginPath();tctx.moveTo(px,22);tctx.lineTo(px,22-h);tctx.stroke();
    if(isMajor){
      let lab;
      if(unit==='inch')lab=String(Math.round(inch));
      else if(unit==='cm')lab=String(Math.round(inch*2.54));
      else if(unit==='mm')lab=String(Math.round(inch*25.4));
      else if(unit==='pt')lab=String(Math.round(inch*72));
      else lab=String(Math.round(inch*6));
      tctx.fillText(lab,px+2,10);
    }
  }
  const leftInner=$('#rulerLeftInner'); leftInner.style.height=contentH+'px'; leftInner.style.width='22px';
  const lctx=setup(leftC,22,contentH); lctx.fillStyle='#f3ecee';lctx.fillRect(0,0,22,contentH);
  lctx.strokeStyle='#9a7d87';lctx.fillStyle='#6b4a55';lctx.font='9px Segoe UI';
  const totalInY=dims.h*2+4;
  for(let inch=-zero.y; inch<totalInY; inch+=stepIn){
    const py=originY+(inch+zero.y)*ppi; if(py<0||py>contentH)continue;
    const isMajor=(unit==='inch'?Math.abs(inch-Math.round(inch))<stepIn/2:unit==='cm'||unit==='mm'?Math.abs((inch*2.54)-Math.round(inch*2.54))<0.01:unit==='pt'?Math.abs(inch*72-Math.round(inch*72))<1:Math.abs(inch*6-Math.round(inch*6))<0.01);
    const w=isMajor?11:5;
    lctx.beginPath();lctx.moveTo(22,py);lctx.lineTo(22-w,py);lctx.stroke();
    if(isMajor){
      let lab;
      if(unit==='inch')lab=String(Math.round(inch)); else if(unit==='cm')lab=String(Math.round(inch*2.54)); else if(unit==='mm')lab=String(Math.round(inch*25.4)); else if(unit==='pt')lab=String(Math.round(inch*72)); else lab=String(Math.round(inch*6));
      lctx.save();lctx.translate(9,py+8);lctx.rotate(-Math.PI/2);lctx.fillText(lab,0,0);lctx.restore();
    }
  }
  /* sync scroll offsets */
  topInner.style.transform=`translateX(${-scroll.scrollLeft}px)`;
  leftInner.style.transform=`translateY(${-scroll.scrollTop}px)`;
};
/* ---------- main render ---------- */
OP.renderAll=()=>{
  const doc=OP.S.doc; if(!doc)return;
  OP.computeFlows();
  const dims=OP.pageDims(doc); const zoom=OP.S.zoom;
  const pagesEl=$('#pages'); pagesEl.classList.toggle('two',OP.S.view==='two');
  /* two-page view: two pages per row (a spread), wrapping after each pair */
  pagesEl.style.width=OP.S.view==='two'?`calc(${dims.w*zoom*2}in + 6px)`:'';
  pagesEl.style.marginLeft=OP.S.view==='two'?'auto':''; pagesEl.style.marginRight=OP.S.view==='two'?'auto':'';
  /* print page size */
  const ps=$('#printStyle'); if(ps)ps.textContent=`@page{size:${dims.w}in ${dims.h}in;margin:0}`;
  let html='';
  doc.pages.forEach((page,i)=>{
    html+=`<div class="pageWrap" data-wrapidx="${i}" style="width:${dims.w*zoom}in;height:${dims.h*zoom}in"><div class="pageScale" style="transform:scale(${zoom});transform-origin:top left;width:${dims.w}in;height:${dims.h}in">${OP.pageInnerHTML(page,i,{})}</div></div>`;
  });
  pagesEl.innerHTML=html;
  /* master banner */
  let banner=$('#masterBanner');
  if(OP.S.editingMasterId){
    if(!banner){banner=document.createElement('div');banner.id='masterBanner';banner.style.cssText='flex:0 0 auto;background:#FFC000;color:#4a3500;padding:5px 12px;font-size:12.5px;display:flex;gap:10px;align-items:center';$('#workspace').insertBefore(banner,$('#rulerRow'));}
    const m=doc.masters.find(x=>x.id===OP.S.editingMasterId);
    banner.innerHTML=`<span>✎ Editing <b>${OP.esc(m?m.name:'Master Page')}</b> — objects here appear on every page that uses this master. Page objects are dimmed.</span><button class="sbtn" id="exitMasterBtn" style="margin-left:auto">✓ Done Editing Master</button>`;
    const b=$('#exitMasterBtn'); if(b)b.onclick=()=>OP.exitMaster&&OP.exitMaster();
  }else if(banner){banner.remove();}
  OP.renderThumbs();
  OP.drawRulers();
  OP.syncToolbar&&OP.syncToolbar();
  OP.renderSelectionPane&&OP.renderSelectionPane();
  OP.renderProps&&OP.renderProps();
  OP.updateStatus&&OP.updateStatus();
  OP.queueAutosave&&OP.queueAutosave();
};
/* Cheap structural signature so thumbnails are only rebuilt when the document
   actually changes (rebuilding them re-decodes every picture on every render). */
let _thumbSig='';
function thumbSignature(doc){
  const dims=OP.pageDims(doc);
  const objSig=o=>[o.id,o.type,OP.round(o.x||0,2),OP.round(o.y||0,2),OP.round(o.w||0,2),OP.round(o.h||0,2),o.rot||0,o.visible===false?0:1,
    o.type==='textbox'?((o.html||'').length+OP.htmlToText(o.html).slice(0,40)):'',
    o.type==='picture'?((o.src||'').length+'|'+(o.caption||'')):'',
    o.type==='table'?o.cells.flat().map(c=>c.html||'').join('').length:'',
    o.type==='shape'?o.shape:'', o.type==='wordart'?o.text:''].join(':');
  try{
    return dims.w+'x'+dims.h+';'+doc.pages.map(p=>p.id+'['+p.objects.map(objSig).join(',')+']'+JSON.stringify(p.background||{})).join('|')+';M'+doc.masters.map(m=>m.objects.map(objSig).join(',')).join('|')+';'+(OP.S.editingMasterId?'master':'');
  }catch(e){return Math.random().toString(36);}
}
OP.renderThumbs=()=>{
  const doc=OP.S.doc; const dims=OP.pageDims(doc);
  const box=$('#thumbs'); if(!box)return;
  const sig=thumbSignature(doc);
  if(sig===_thumbSig&&box.children.length===doc.pages.length){
    /* content unchanged: just move the selected-page highlight */
    $$('.thumbWrap',box).forEach(el=>el.classList.toggle('sel',+el.dataset.thumb===OP.S.pageIdx));
    return;
  }
  _thumbSig=sig;
  const tw=92, scale=(tw/96)/dims.w;
  let html='';
  doc.pages.forEach((p,i)=>{
    html+=`<div class="thumbWrap ${i===OP.S.pageIdx?'sel':''}" data-thumb="${i}"><div class="thumb" style="height:${dims.h*scale*96}px"><div class="thumbPage" style="width:${dims.w}in;height:${dims.h}in;transform:scale(${scale})">${OP.pageInnerHTML(p,i,{static:true})}</div></div><div class="tlabel">Page ${i+1}</div></div>`;
  });
  box.innerHTML=html;
  $$('.thumbWrap',box).forEach(el=>{el.addEventListener('click',()=>{OP.S.pageIdx=+el.dataset.thumb;OP.clearSelection&&OP.clearSelection();OP.renderAll();const w=$(`.pageWrap[data-wrapidx="${OP.S.pageIdx}"]`);w&&w.scrollIntoView({behavior:'smooth',block:'nearest'});});});
};
OP.updateStatus=()=>{
  const doc=OP.S.doc; if(!doc)return;
  OP.$('#statPage').textContent=`Page ${OP.S.pageIdx+1} of ${doc.pages.length}`;
  OP.$('#docTitleLabel').textContent='— '+doc.title+(OP.S.dirty?' *':'');
  document.title=doc.title+' — Open Publisher';
  const sel=OP.S.getSelectedObjects?OP.S.getSelectedObjects():[];
  const st=$('#statSel');
  if(sel.length===1){const o=sel[0];st.textContent=`${o.name} • ${OP.fmtUnit(o.x,doc.settings.unit)} × ${OP.fmtUnit(o.y,doc.settings.unit)} • ${OP.fmtUnit(o.w,doc.settings.unit)} × ${OP.fmtUnit(o.h,doc.settings.unit)}${o.rot?' • '+Math.round(o.rot)+'°':''}`;}
  else if(sel.length>1)st.textContent=sel.length+' objects selected';
  else st.textContent=OP.S.editingMasterId?'Editing Master Page':'';
  const warns=[];
  if(OP._flows)Object.keys(OP._flows.overflow).forEach(id=>warns.push('text overflow'));
  const wEl=$('#statWarn'); wEl.textContent=warns.length?'⚠ '+warns.length+' overflow warning(s)':'';
  const words=OP.allObjects(doc).reduce((a,x)=>a+OP.htmlToText(x.obj.html||x.obj.text||'').split(/\s+/).filter(Boolean).length,0);
  $('#statWords').textContent=words+' words';
  $('#zoomPct').textContent=Math.round(OP.S.zoom*100)+'%';
  const zr=$('#zoomRange'); if(document.activeElement!==zr)zr.value=Math.round(OP.S.zoom*100);
  const ub=$('#undoBtn'),rb=$('#redoBtn'); if(ub)ub.disabled=!OP.S.history.undo.length; if(rb)rb.disabled=!OP.S.history.redo.length;
  const mb=$('#masterBadge'); if(mb)mb.textContent=OP.S.editingMasterId?'MASTER':'';
  const ml=$('#mergeRecordLabel');
  if(ml){const mm=doc.mailMerge; ml.textContent=mm.records?('Records: '+mm.records.length+(mm.preview?' • previewing #'+((mm.activeRecord||0)+1):'')):'No data source';}
};
})(OP);
