/* Open Publisher — utilities: DOM, colour, ZIP (stored), unzip, CSV */
window.OP = window.OP || {};
(function(OP){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
OP.$=$; OP.$$=$$;
OP.uid=()=> 'o'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
OP.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
OP.round=(v,d=2)=>{const f=Math.pow(10,d);return Math.round(v*f)/f;};
OP.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
OP.clone=o=>JSON.parse(JSON.stringify(o));
OP.deepMerge=(t,s)=>{for(const k in s){if(s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])){t[k]=t[k]||{};OP.deepMerge(t[k],s[k]);}else t[k]=s[k];}return t;};
/* colour helpers */
OP.hexToRgb=h=>{h=String(h||'#000000').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return [(n>>16)&255,(n>>8)&255,n&255];};
OP.rgbToHex=(r,g,b)=>'#'+[r,g,b].map(v=>OP.clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
OP.shade=(hex,amt)=>{ /* amt -1..1 */ const [r,g,b]=OP.hexToRgb(hex); const t=amt<0?0:255,p=Math.abs(amt);return OP.rgbToHex(r+(t-r)*p,g+(t-g)*p,b+(t-b)*p);};
OP.luminance=hex=>{const [r,g,b]=OP.hexToRgb(hex).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*r+0.7152*g+0.0722*b;};
OP.contrast=(a,b)=>{const l1=OP.luminance(a),l2=OP.luminance(b);const [hi,lo]=l1>l2?[l1,l2]:[l2,l1];return (hi+0.05)/(lo+0.05);};
OP.cssColor=c=>{ if(!c) return 'transparent'; if(typeof c==='string') return c; return c.color||'transparent'; };
/* downloads & files */
OP.download=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);};
OP.downloadText=(text,name,type='text/plain')=>OP.download(new Blob([text],{type}),name);
OP.readFileAsDataURL=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
OP.readFileAsText=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsText(file);});
OP.readFileAsArrayBuffer=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsArrayBuffer(file);});
OP.dataURLtoUint8=du=>{const b=String(du).split(',')[1]||'';const bin=atob(b);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;};
OP.textToUint8=t=>new TextEncoder().encode(String(t));
/* CRC32 + ZIP stored writer */
const CRC_TABLE=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
OP.crc32=data=>{let c=0xFFFFFFFF;for(let i=0;i<data.length;i++)c=CRC_TABLE[(c^data[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
OP.zipCreate=async files=>{ /* files: [{name,data:Uint8Array|string}] -> Blob zip (stored) */
  const enc=new TextEncoder(); const chunks=[]; const central=[]; let offset=0;
  const u16=v=>{const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,v,true);return b;};
  const u32=v=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,v>>>0,true);return b;};
  for(const f of files){
    const nameB=enc.encode(f.name); const data=typeof f.data==='string'?enc.encode(f.data):f.data; const crc=OP.crc32(data);
    const local=new Uint8Array(30); const dv=new DataView(local.buffer);
    dv.setUint32(0,0x04034b50,true); dv.setUint16(4,20,true); dv.setUint16(6,0x0800,true); dv.setUint16(8,0,true);
    dv.setUint16(10,0,true); dv.setUint16(12,0,true); dv.setUint32(14,crc,true); dv.setUint32(18,data.length,true); dv.setUint32(22,data.length,true); dv.setUint16(26,nameB.length,true); dv.setUint16(28,0,true);
    chunks.push(local,nameB,data);
    const cen=new Uint8Array(46); const cd=new DataView(cen.buffer);
    cd.setUint32(0,0x02014b50,true); cd.setUint16(4,20,true); cd.setUint16(6,20,true); cd.setUint16(8,0x0800,true); cd.setUint16(10,0,true);
    cd.setUint16(12,0,true); cd.setUint16(14,0,true); cd.setUint32(16,crc,true); cd.setUint32(20,data.length,true); cd.setUint32(24,data.length,true);
    cd.setUint16(28,nameB.length,true); cd.setUint32(42,offset>>>0,true);
    central.push(cen,nameB);
    offset+=30+nameB.length+data.length;
  }
  const cenSize=central.reduce((a,c)=>a+c.length,0);
  const end=new Uint8Array(22); const ed=new DataView(end.buffer);
  ed.setUint32(0,0x06054b50,true); ed.setUint16(8,files.length,true); ed.setUint16(10,files.length,true); ed.setUint32(12,cenSize,true); ed.setUint32(16,offset>>>0,true);
  return new Blob([...chunks,...central,end],{type:'application/zip'});
};
/* Unzip (store + deflate via DecompressionStream) — used for .docx import */
OP.unzip=async buf=>{
  const u=new Uint8Array(buf); const dv=new DataView(u.buffer,u.byteOffset,u.byteLength); const out={}; let off=0;
  while(off+4<=u.length){
    const sig=dv.getUint32(off,true);
    if(sig===0x04034b50){
      const method=dv.getUint16(off+8,true), crc=dv.getUint32(off+14,true);
      let csize=dv.getUint32(off+18,true), usize=dv.getUint32(off+22,true);
      const nlen=dv.getUint16(off+26,true), elen=dv.getUint16(off+28,true);
      const name=new TextDecoder().decode(u.subarray(off+30,off+30+nlen));
      const start=off+30+nlen+elen;
      /* data-descriptor flag: sizes may be 0 in local header; fall back to central scan is complex — most docx use real sizes */
      if(csize===0 && usize===0){ break; }
      const comp=u.subarray(start,start+csize);
      let data;
      if(method===0){ data=comp.slice(); }
      else if(method===8){
        data=new Uint8Array(await new Response(new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } else throw new Error('Unsupported ZIP compression method '+method);
      out[name]=data; off=start+csize;
    } else break;
  }
  return out;
};
/* CSV parse (quoted fields) */
OP.parseCSV=text=>{
  const rows=[]; let row=[],cur='',q=false,i=0; const s=String(text).replace(/\r\n/g,'\n').replace(/\r/g,'\n');
  while(i<s.length){const c=s[i];
    if(q){ if(c==='"'){ if(s[i+1]==='"'){cur+='"';i+=2;continue;} q=false;i++;continue;} cur+=c;i++;continue;}
    if(c==='"'){q=true;i++;continue;}
    if(c===','){row.push(cur);cur='';i++;continue;}
    if(c==='\n'){row.push(cur);cur='';rows.push(row);row=[];i++;continue;}
    cur+=c;i++;}
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  return rows.filter(r=>r.length>1||(r[0]&&r[0].trim()!==''));
};
OP.toCSV=rows=>rows.map(r=>r.map(v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\n');
/* toast */
OP.toast=msg=>{const root=OP.$('#toastRoot');if(!root)return;const t=document.createElement('div');t.className='toast';t.textContent=msg;root.appendChild(t);setTimeout(()=>t.classList.add('show'),10);setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),300);},3400);};
/* units */
OP.UNITS={inch:{label:'Inches',perInch:1,fmt:v=>v.toFixed(2)+'"'},cm:{label:'Centimetres',perInch:2.54,fmt:v=>(v*2.54).toFixed(1)+' cm'},mm:{label:'Millimetres',perInch:25.4,fmt:v=>(v*25.4).toFixed(0)+' mm'},pt:{label:'Points',perInch:72,fmt:v=>Math.round(v*72)+' pt'},pica:{label:'Picas',perInch:6,fmt:v=>(v*6).toFixed(1)+' pc'}};
OP.fromUnit=(v,unit)=>{const per=(OP.UNITS[unit]||OP.UNITS.inch).perInch;return v/per;};
OP.fmtUnit=(inches,unit)=>{const u=OP.UNITS[unit]||OP.UNITS.inch;return u.fmt(inches);};
/* plain text from html */
OP.htmlToText=h=>{const d=document.createElement('div');d.innerHTML=h||'';return d.textContent||'';};
OP.textToHtml=t=>OP.esc(t).replace(/\n/g,'<br>');
/* field replacement: merge fields <<Name>>, {PAGE}, {NUMPAGES}, business info */
OP.replaceFields=(html,pageIdx,numPages,record,biz)=>{
  let out=String(html||'');
  out=out.replace(/\{PAGE\}/gi,String((pageIdx??0)+1)).replace(/\{NUMPAGES\}/gi,String(numPages||1));
  out=out.replace(/\{DATE\}/gi,new Date().toLocaleDateString()).replace(/\{TIME\}/gi,new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
  const bizMap={'CompanyName':'companyName','CompanyAddress':'address','CompanyPhone':'phone','CompanyEmail':'email','CompanyWebsite':'website','CompanyTagline':'tagline'};
  out=out.replace(/<<([^>]+)>>/g,(m,k)=>{
    k=k.trim();
    if(record && k in record) return OP.esc(record[k]);
    if(bizMap[k] && biz) return OP.esc(biz[bizMap[k]]||'');
    if(record) return '';
    return m;
  });
  return out;
};
})(OP);
