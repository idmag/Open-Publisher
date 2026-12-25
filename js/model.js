/* Open Publisher — constants, colour schemes, shapes, clip-art, document factories
   Feature map (from "Using Microsoft Publisher 2010", Posey):
   Ch.2 page sizes/orientation/margins/guides/templates · Ch.3 text/pictures/shapes/layering
   Ch.4 calendars/postcards/cards/colour schemes/WordArt/building blocks
   Ch.5 linked text boxes/master pages/Word import/text wrap · Ch.6 tables/spreadsheets/charts */
window.OP = window.OP || {};
(function(OP){
"use strict";
OP.FONTS=['Calibri','Arial','Arial Black','Cambria','Candara','Comic Sans MS','Consolas','Courier New','Georgia','Garamond','Helvetica','Impact','Lucida Sans','Palatino Linotype','Segoe UI','Tahoma','Times New Roman','Trebuchet MS','Verdana','Bookman Old Style','Century Gothic'];
OP.PAGE_SIZES=[
 {name:'Letter',w:8.5,h:11},{name:'Legal',w:8.5,h:14},{name:'Tabloid (11×17)',w:11,h:17},
 {name:'A3',w:11.69,h:16.54},{name:'A4',w:8.27,h:11.69},{name:'A5',w:5.83,h:8.27},{name:'A6',w:4.13,h:5.83},
 {name:'B5',w:6.93,h:9.84},{name:'Envelope #10',w:9.5,h:4.13},{name:'DL Envelope',w:8.66,h:4.33},
 {name:'Postcard',w:5.5,h:4.25},{name:'Business Card',w:3.5,h:2},{name:'Greeting Card',w:7,h:5},
 {name:'index card 5×8',w:8,h:5},{name:'Poster 11×17',w:11,h:17},{name:'Poster 22×34',w:22,h:34},
 {name:'Web page',w:7.5,h:10,web:true},{name:'Half letter',w:5.5,h:8.5},
];
OP.MARGIN_PRESETS={
 'Normal':{top:1,right:1,bottom:1,left:1},'Narrow':{top:0.5,right:0.5,bottom:0.5,left:0.5},
 'Moderate':{top:1,bottom:1,left:0.75,right:0.75},'Wide':{top:2,right:2,bottom:2,left:2},
 'Mirrored':{top:1,bottom:1,left:1.25,right:0.75},'Office 2003 Default':{top:1,right:1.25,bottom:1,left:1.25},
};
/* Colour schemes (Ch.4) — role order: accent1 accent2 accent3 accent4 dark light */
OP.COLOR_SCHEMES={
 'Office':['#4472C4','#ED7D31','#A5A5A5','#FFC000','#44546A','#E7E6E6'],
 'Apex':['#0A3D62','#3D85C6','#F2C230','#C0504D','#1F1F1F','#D9D9D9'],
 'Aspect':['#F2A900','#8E44AD','#27AE60','#2C3E50','#20303A','#F4EFE6'],
 'Austin':['#1F4E79','#2E75B6','#FFC000','#70AD47','#333F50','#DEEAF6'],
 'Black Tie':['#262626','#595959','#A6A6A6','#D9D9D9','#0D0D0D','#F2F2F2'],
 'Cabo':['#00B0F0','#E26B0A','#FFC000','#70AD47','#33566B','#DAEEF3'],
 'Elemental':['#548235','#A9D08E','#BF8F00','#7F6000','#385723','#E2EFDA'],
 'Equity':['#01304A','#2F5496','#BF8F00','#595959','#262626','#D9E2F3'],
 'Flow':['#5B9BD5','#FFC000','#ED7D31','#70AD47','#355C7D','#DDEBF7'],
 'Foundry':['#7B2D26','#C97C5D','#E0B1A1','#3D405B','#232323','#F2E8CF'],
 'Horizon':['#2E74B5','#F4B183','#A6A6A6','#FFE699','#404040','#FCE4D6'],
 'Metro':['#305496','#ED7D31','#FFC000','#70AD47','#2F2F2F','#E7E6E6'],
 'Newsprint':['#404040','#808080','#BFBFBF','#D9D9D9','#000000','#F2F2F2'],
 'Perspective':['#7030A0','#ED7D31','#FFC000','#00B0F0','#3B2F4A','#E8DAEF'],
 'Pushpin':['#C00000','#ED7D31','#FFC000','#70AD47','#595959','#FCE4EC'],
 'Rosewood':['#822659','#C2185B','#F48FB1','#FFAB91','#4A148C','#FCE4EC'],
 'Solstice':['#BF8F00','#ED7D31','#FFC000','#54707A','#2F2F2F','#FFF2CC'],
 'Technic':['#0F4C75','#3282B8','#BBE1FA','#1B262C','#1B262C','#D9EAF3'],
 'Urban':['#203864','#8496B0','#FFC000','#ED7D31','#262626','#DDEBF7'],
 'Verve':['#8E44AD','#E74C3C','#F39C12','#27AE60','#2C3E50','#F4ECF7'],
};
OP.schemeColors=name=>OP.COLOR_SCHEMES[name]||OP.COLOR_SCHEMES['Office'];
OP.GRADIENTS=[
 ['#4472C4','#ED7D31'],['#70AD47','#C6E0B4'],['#FFC000','#ED7D31'],['#C00000','#FFC000'],
 ['#7030A0','#00B0F0'],['#203864','#5B9BD5'],['#262626','#A6A6A6'],['#F2F2F2','#BFBFBF'],
 ['#548235','#BF8F00'],['#822659','#F48FB1'],
];
OP.PATTERNS=[
 {id:'dots',label:'Dots',css:c=>`radial-gradient(${c} 18%, transparent 19%)`},
 {id:'grid',label:'Grid',css:c=>`linear-gradient(${c} 1px, transparent 1px),linear-gradient(90deg,${c} 1px,transparent 1px)`},
 {id:'diag',label:'Diagonal',css:c=>`repeating-linear-gradient(45deg,${c} 0 2px,transparent 2px 8px)`},
 {id:'cross',label:'Cross-hatch',css:c=>`repeating-linear-gradient(45deg,${c} 0 1px,transparent 1px 7px),repeating-linear-gradient(-45deg,${c} 0 1px,transparent 1px 7px)`},
 {id:'hatch',label:'Horizontal',css:c=>`repeating-linear-gradient(0deg,${c} 0 2px,transparent 2px 7px)`},
 {id:'plaid',label:'Plaid',css:(c)=>`repeating-linear-gradient(0deg,${c}55 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,${c}55 0 6px,transparent 6px 12px)`},
];
function starPoints(cx,cy,rOuter,rInner,points,rot=-90){
  let pts=[];for(let i=0;i<points*2;i++){const r=i%2?rInner:rOuter;const a=(rot+i*180/points)*Math.PI/180;pts.push((cx+r*Math.cos(a)).toFixed(1)+','+(cy+r*Math.sin(a)).toFixed(1));}return pts.join(' ');
}
OP.starPoints=starPoints;
OP.SHAPES=[
 {id:'rect',label:'Rectangle',el:(f,s)=>`<rect x="2" y="2" width="96" height="96" ${f} ${s}/>`},
 {id:'roundRect',label:'Rounded Rectangle',el:(f,s)=>`<rect x="2" y="2" width="96" height="96" rx="14" ${f} ${s}/>`},
 {id:'ellipse',label:'Oval',el:(f,s)=>`<ellipse cx="50" cy="50" rx="48" ry="48" ${f} ${s}/>`},
 {id:'isoTriangle',label:'Isosceles Triangle',el:(f,s)=>`<path d="M50 4 L96 96 L4 96 Z" ${f} ${s}/>`},
 {id:'rightTriangle',label:'Right Triangle',el:(f,s)=>`<path d="M6 4 L96 96 L6 96 Z" ${f} ${s}/>`},
 {id:'diamond',label:'Diamond',el:(f,s)=>`<path d="M50 2 L98 50 L50 98 L2 50 Z" ${f} ${s}/>`},
 {id:'pentagon',label:'Pentagon',el:(f,s)=>`<polygon points="50,3 95,37 78,91 22,91 5,37" ${f} ${s}/>`},
 {id:'hexagon',label:'Hexagon',el:(f,s)=>`<path d="M25 4 L75 4 L98 50 L75 96 L25 96 L2 50 Z" ${f} ${s}/>`},
 {id:'octagon',label:'Octagon',el:(f,s)=>`<path d="M30 2 L70 2 L98 30 L98 70 L70 98 L30 98 L2 70 L2 30 Z" ${f} ${s}/>`},
 {id:'star5',label:'Star 5-Point',el:(f,s)=>`<polygon points="${starPoints(50,50,48,19,5)}" ${f} ${s}/>`},
 {id:'star4',label:'Star 4-Point',el:(f,s)=>`<path d="M50 0 L62 38 L100 50 L62 62 L50 100 L38 62 L0 50 L38 38 Z" ${f} ${s}/>`},
 {id:'star6',label:'Star 6-Point',el:(f,s)=>`<polygon points="${starPoints(50,50,48,27,6)}" ${f} ${s}/>`},
 {id:'star12',label:'Star 12-Point',el:(f,s)=>`<polygon points="${starPoints(50,50,48,36,12)}" ${f} ${s}/>`},
 {id:'explosion',label:'Explosion',el:(f,s)=>`<polygon points="${starPoints(50,50,49,30,16,0)}" ${f} ${s}/>`},
 {id:'heart',label:'Heart',el:(f,s)=>`<path d="M50 88 C20 62 4 42 4 26 C4 11 16 3 28 3 C40 3 48 10 50 19 C52 10 60 3 72 3 C84 3 96 11 96 26 C96 42 80 62 50 88 Z" ${f} ${s}/>`},
 {id:'lightning',label:'Lightning Bolt',el:(f,s)=>`<path d="M56 2 L18 56 L41 56 L33 98 L83 41 L57 41 Z" ${f} ${s}/>`},
 {id:'arrowRight',label:'Right Arrow',el:(f,s)=>`<path d="M2 34 L63 34 L63 12 L98 50 L63 88 L63 66 L2 66 Z" ${f} ${s}/>`},
 {id:'arrowLeft',label:'Left Arrow',el:(f,s)=>`<path d="M98 34 L37 34 L37 12 L2 50 L37 88 L37 66 L98 66 Z" ${f} ${s}/>`},
 {id:'arrowUp',label:'Up Arrow',el:(f,s)=>`<path d="M34 98 L34 37 L12 37 L50 2 L88 37 L66 37 L66 98 Z" ${f} ${s}/>`},
 {id:'arrowDown',label:'Down Arrow',el:(f,s)=>`<path d="M34 2 L34 63 L12 63 L50 98 L88 63 L66 63 L66 2 Z" ${f} ${s}/>`},
 {id:'doubleArrowH',label:'Left-Right Arrow',el:(f,s)=>`<path d="M12 40 L36 40 L36 22 L2 50 L36 78 L36 60 L64 60 L64 78 L98 50 L64 22 L64 40 L88 40 L88 60 L12 60 Z" ${f} ${s}/>`},
 {id:'chevron',label:'Chevron',el:(f,s)=>`<path d="M12 12 L58 50 L12 88 L12 66 L36 50 L12 34 Z" ${f} ${s}/>`},
 {id:'trapezoid',label:'Trapezoid',el:(f,s)=>`<path d="M26 14 L74 14 L96 86 L4 86 Z" ${f} ${s}/>`},
 {id:'parallelogram',label:'Parallelogram',el:(f,s)=>`<path d="M26 10 L96 10 L74 90 L4 90 Z" ${f} ${s}/>`},
 {id:'plus',label:'Plus',el:(f,s)=>`<path d="M35 2 L65 2 L65 35 L98 35 L98 65 L65 65 L65 98 L35 98 L35 65 L2 65 L2 35 L35 35 Z" ${f} ${s}/>`},
 {id:'moon',label:'Moon',el:(f,s)=>`<path d="M68 3 A47 47 0 1 0 68 97 A37 37 0 1 1 68 3 Z" ${f} ${s}/>`},
 {id:'sun',label:'Sun',el:(f,s)=>`<polygon points="${starPoints(50,50,48,30,12)}" ${f} ${s}/><circle cx="50" cy="50" r="20" ${f} ${s}/>`},
 {id:'cloud',label:'Cloud',el:(f,s)=>`<path d="M24 78 a17 17 0 0 1 3-33 a22 22 0 0 1 42-7 a17 17 0 0 1 13 27 a13 13 0 0 1-7 13 Z" ${f} ${s}/>`},
 {id:'banner',label:'Ribbon Banner',el:(f,s)=>`<path d="M4 24 L72 24 L72 14 L96 50 L72 86 L72 76 L4 76 L22 50 Z" ${f} ${s}/>`},
 {id:'speech',label:'Speech Bubble',el:(f,s)=>`<path d="M8 8 H92 V68 H50 L24 92 V68 H8 Z" ${f} ${s}/>`},
 {id:'document',label:'Document',el:(f,s)=>`<path d="M24 4 H62 L82 26 V96 H24 Z M62 4 V26 H82" ${f} ${s}/>`},
 {id:'donut',label:'Donut',el:(f,s)=>`<path fill-rule="evenodd" d="M50 2 A48 48 0 1 0 50 98 A48 48 0 1 0 50 2 M50 30 A20 20 0 1 1 50 70 A20 20 0 1 1 50 30" ${f} ${s}/>`},
 {id:'can',label:'Can',el:(f,s)=>`<ellipse cx="50" cy="18" rx="34" ry="13" ${f} ${s}/><path d="M16 18 V82 A34 13 0 0 0 84 82 V18" ${f} ${s}/>`},
 {id:'frame',label:'Frame',el:(f,s)=>`<path fill-rule="evenodd" d="M4 4 H96 V96 H4 Z M14 14 V86 H86 V14 Z" ${f} ${s}/>`},
];
OP.shapeById=id=>OP.SHAPES.find(s=>s.id===id)||OP.SHAPES[0];
/* Clip-art / icon gallery (Ch.3) — simple built-in SVG artwork */
const I=(id,label,svg)=>({id,label,svg});
OP.CLIPART=[
 I('star','Star','<polygon points="50,4 62,38 98,38 69,59 80,95 50,73 20,95 31,59 2,38 38,38" fill="#FFC000" stroke="#BF8F00" stroke-width="3"/>'),
 I('heart','Heart','<path d="M50 88 C20 62 4 42 4 26 C4 11 16 3 28 3 C40 3 48 10 50 19 C52 10 60 3 72 3 C84 3 96 11 96 26 C96 42 80 62 50 88Z" fill="#E0115F"/>'),
 I('flower','Flower','<circle cx="50" cy="34" r="11" fill="#FFC000"/><circle cx="34" cy="26" r="12" fill="#F48FB1"/><circle cx="66" cy="26" r="12" fill="#F48FB1"/><circle cx="30" cy="44" r="12" fill="#F48FB1"/><circle cx="70" cy="44" r="12" fill="#F48FB1"/><rect x="47" y="50" width="6" height="44" fill="#548235"/><path d="M50 72 Q28 62 22 74 Q38 82 50 78Z" fill="#70AD47"/><path d="M50 78 Q72 68 78 80 Q62 90 50 84Z" fill="#70AD47"/>'),
 I('sun','Sun','<polygon points="'+starPoints(50,50,46,32,12)+'" fill="#FFC000"/><circle cx="50" cy="50" r="18" fill="#FF8C00"/>'),
 I('tree','Tree','<polygon points="50,4 78,46 62,46 84,76 16,76 38,46 22,46" fill="#548235"/><rect x="44" y="76" width="12" height="18" fill="#7B4B2A"/>'),
 I('house','House','<polygon points="50,8 94,46 84,46 84,92 60,92 60,68 40,68 40,92 16,92 16,46 6,46" fill="#C97C5D"/><rect x="44" y="54" width="12" height="14" fill="#FFC000"/>'),
 I('phone','Phone','<path d="M22 8 H38 L44 30 L32 40 A44 44 0 0 0 60 68 L70 56 L92 62 V78 A8 8 0 0 1 84 86 H20 A12 12 0 0 1 8 74 V20 A12 12 0 0 1 22 8Z" fill="#4472C4"/>'),
 I('mail','Envelope','<rect x="6" y="20" width="88" height="60" rx="4" fill="#ED7D31"/><path d="M6 24 L50 54 L94 24 V80 H6Z" fill="#FFC000" opacity=".65"/><path d="M6 20 L50 52 L94 20" fill="none" stroke="#7B4B2A" stroke-width="4"/>'),
 I('pin','Location Pin','<path d="M50 96 S14 58 14 34 A36 36 0 0 1 86 34 C86 58 50 96 50 96Z" fill="#C00000"/><circle cx="50" cy="34" r="15" fill="#fff"/>'),
 I('globe','Globe','<circle cx="50" cy="50" r="44" fill="#5B9BD5"/><path d="M14 42 H86 M14 62 H86 M50 6 C30 26 30 74 50 94 C70 74 70 26 50 6Z" fill="none" stroke="#203864" stroke-width="4"/><path d="M22 26 Q40 38 62 22 M78 72 Q58 60 36 78" stroke="#70AD47" stroke-width="7" fill="none" stroke-linecap="round"/>'),
 I('camera','Camera','<rect x="8" y="28" width="84" height="58" rx="8" fill="#404040"/><rect x="36" y="16" width="28" height="16" rx="3" fill="#404040"/><circle cx="50" cy="57" r="18" fill="#BFE3FF" stroke="#fff" stroke-width="4"/><circle cx="78" cy="40" r="4" fill="#FF4040"/>'),
 I('music','Music Note','<path d="M38 78 V22 L78 12 V66" stroke="#7030A0" stroke-width="7" fill="none"/><ellipse cx="26" cy="80" rx="14" ry="11" fill="#7030A0" transform="rotate(-15 26 80)"/><ellipse cx="66" cy="68" rx="14" ry="11" fill="#7030A0" transform="rotate(-15 66 68)"/><path d="M38 22 L78 12 V28 L38 38Z" fill="#7030A0"/>'),
 I('check','Checkmark Badge','<polygon points="'+starPoints(50,50,48,38,12)+'" fill="#70AD47"/><path d="M32 52 L46 66 L70 36" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
 I('trophy','Trophy','<path d="M28 10 H72 V38 A22 22 0 0 1 28 38Z" fill="#FFC000"/><path d="M28 16 H12 A4 4 0 0 0 8 20 C8 34 18 42 30 44 M72 16 H88 A4 4 0 0 1 92 20 C92 34 82 42 70 44" fill="none" stroke="#BF8F00" stroke-width="6"/><rect x="44" y="58" width="12" height="14" fill="#BF8F00"/><rect x="32" y="72" width="36" height="10" rx="3" fill="#7B4B2A"/><rect x="26" y="82" width="48" height="10" rx="3" fill="#404040"/>'),
 I('balloon','Balloon','<ellipse cx="50" cy="38" rx="32" ry="38" fill="#E0115F"/><path d="M46 74 L54 74 L50 84Z" fill="#C2185B"/><path d="M50 84 Q42 90 50 96" stroke="#404040" stroke-width="3" fill="none"/><path d="M36 18 Q28 36 36 52" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>'),
 I('butterfly','Butterfly','<ellipse cx="30" cy="36" rx="24" ry="16" fill="#9C27B0" transform="rotate(-25 30 36)"/><ellipse cx="70" cy="36" rx="24" ry="16" fill="#FF9800" transform="rotate(25 70 36)"/><ellipse cx="32" cy="64" rx="18" ry="13" fill="#F48FB1" transform="rotate(20 32 64)"/><ellipse cx="68" cy="64" rx="18" ry="13" fill="#5B9BD5" transform="rotate(-20 68 64)"/><ellipse cx="50" cy="52" rx="6" ry="24" fill="#333"/><path d="M47 30 Q38 16 30 14 M53 30 Q62 16 70 14" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"/>'),
 I('fish','Fish','<path d="M8 50 Q38 16 72 34 L92 14 V86 L72 66 Q38 84 8 50Z" fill="#FF9800"/><circle cx="30" cy="44" r="5" fill="#fff"/><circle cx="31" cy="44" r="2.5" fill="#222"/><path d="M44 34 Q40 50 44 66 M58 36 Q54 50 58 64" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>'),
 I('leaf','Leaf','<path d="M84 10 C40 14 14 36 12 76 C12 84 14 90 16 92 C58 90 86 58 84 10Z" fill="#70AD47"/><path d="M18 88 C36 60 56 40 80 18" stroke="#385723" stroke-width="4" fill="none"/>'),
 I('coffee','Coffee Cup','<path d="M18 34 H72 L66 82 A8 8 0 0 1 58 88 H32 A8 8 0 0 1 24 82Z" fill="#fff" stroke="#7B4B2A" stroke-width="4"/><path d="M72 42 H82 A12 12 0 0 1 82 66 H68" fill="none" stroke="#7B4B2A" stroke-width="5"/><path d="M34 24 Q30 16 36 10 M50 24 Q46 16 52 10" stroke="#A6A6A6" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="14" y="88" width="62" height="6" rx="3" fill="#7B4B2A"/>'),
 I('gift','Gift Box','<rect x="18" y="38" width="64" height="52" fill="#C2185B"/><rect x="12" y="26" width="76" height="16" rx="3" fill="#AD1457"/><circle cx="38" cy="14" r="11" fill="none" stroke="#FFC000" stroke-width="6"/><circle cx="62" cy="14" r="11" fill="none" stroke="#FFC000" stroke-width="6"/><rect x="44" y="26" width="12" height="64" fill="#FFC000"/>'),
 I('shield','Shield','<path d="M50 4 L88 16 V46 C88 72 70 88 50 96 C30 88 12 72 12 46 V16Z" fill="#4472C4"/><path d="M50 12 L80 21 V46 C80 66 66 80 50 87 C34 80 20 66 20 46 V21Z" fill="#5B9BD5"/><path d="M35 50 L46 61 L67 38" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>'),
 I('clock','Clock','<circle cx="50" cy="50" r="44" fill="#fff" stroke="#404040" stroke-width="6"/><path d="M50 50 V26 M50 50 L66 58" stroke="#262626" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="5" fill="#C00000"/>'),
 I('cart','Shopping Cart','<path d="M8 14 H20 L28 58 H76 L86 26 H24" fill="none" stroke="#ED7D31" stroke-width="7" stroke-linecap="round"/><circle cx="34" cy="80" r="9" fill="#404040"/><circle cx="68" cy="80" r="9" fill="#404040"/><circle cx="44" cy="40" r="8" fill="#70AD47"/><rect x="54" y="32" width="16" height="16" fill="#5B9BD5"/>'),
 I('rocket','Rocket','<path d="M50 4 C68 22 74 46 68 70 L84 88 L64 84 C58 92 42 92 36 84 L16 88 L32 70 C26 46 32 22 50 4Z" fill="#E8E8E8" stroke="#4472C4" stroke-width="4"/><circle cx="50" cy="42" r="12" fill="#5B9BD5" stroke="#203864" stroke-width="4"/><path d="M42 78 Q50 96 58 78 Q50 84 42 78Z" fill="#FF8C00"/>'),
];
OP.clipById=id=>OP.CLIPART.find(c=>c.id===id)||OP.CLIPART[0];
OP.SYMBOLS=['©','®','™','°','±','×','÷','¼','½','¾','€','£','¥','$','¢','•','·','—','–','“','”','‘','’','«','»','→','←','↑','↓','↔','✓','✔','★','☆','♥','♡','∞','≠','≤','≥','√','π','Ω','λ','Δ','α','β','§','¶','†','‡','¤','¦','¨','ˆ','˘','˙','˝','˛','˚','˛','¸','˝','ˇ','ˉ','ˊ','ˋ','ˍ','ˎ','ˏ','ː','ˑ','˞','˟','ˠ','ˡ','ˢ','ˣ','ˤ','˥','˦','˧','˨','˩','˪','˫','ˬ','˭','ˮ','˯','˰','˱','˲','˳','˴','˵','˶','˷','˸','˹','˺','˻','˼','˽','˾','˿','ß','Æ','æ','Ç','ç','Ð','ð','Þ','þ','Ø','ø'];
/* fill / line helpers */
OP.solidFill=(color='#4472C4')=>({type:'solid',color,color2:'#ED7D31',angle:45,pattern:'dots',patternColor:'#000000',src:''});
OP.fillStyle=(fill,uidSuffix)=>{
  if(!fill||fill.type==='none')return{background:'transparent'};
  if(fill.type==='solid')return{background:fill.color};
  if(fill.type==='gradient')return{background:`linear-gradient(${fill.angle||45}deg, ${fill.color}, ${fill.color2||fill.color})`};
  if(fill.type==='pattern'){const p=OP.PATTERNS.find(x=>x.id===fill.pattern)||OP.PATTERNS[0];return{backgroundColor:fill.color,backgroundImage:p.css(fill.patternColor||'#00000088'),backgroundSize:fill.pattern==='grid'||fill.pattern==='plaid'?'14px 14px':'auto'};}
  if(fill.type==='image'&&fill.src)return{background:`url(${fill.src}) center/cover no-repeat`,backgroundColor:fill.color};
  if(fill.type==='texture')return{background:`repeating-linear-gradient(45deg, ${fill.color} 0 3px, ${OP.shade(fill.color,-0.18)} 3px 6px), linear-gradient(${fill.angle||45}deg, ${fill.color}, ${fill.color2||fill.color})`,backgroundBlendMode:'multiply'};
  return{background:fill.color||'transparent'};
};
OP.lineStyle=line=>{
  if(!line||line.style==='none'||!line.width)return{};
  const st=line.style==='dash'?'dashed':line.style==='dot'?'dotted':line.style==='dashdot'?'dashed':'solid';
  return{borderWidth:(line.width||1)+'pt',borderStyle:st,borderColor:line.color||'#000'};
};
OP.shadowStyle=s=>{if(!s||!s.on)return{};const a=((s.angle??45)-90)*Math.PI/180;const dx=Math.cos(a)*(s.offset??4),dy=Math.sin(a)*(s.offset??4);return{boxShadow:`${dx}pt ${dy}pt ${s.blur??6}pt ${s.color||'rgba(0,0,0,0.35)'}`};};
/* factories */
let counters={};
function autoName(type){counters[type]=(counters[type]||0)+1;return type.replace(/^\w/,c=>c.toUpperCase())+' '+counters[type];}
OP.newObject=(type,over={})=>{
  const b={id:OP.uid(),type,name:autoName(type),x:1,y:1,w:2.5,h:1.5,rot:0,opacity:1,locked:false,visible:true,fill:OP.solidFill('#4472C4'),line:{color:'#2F5597',width:1,style:'solid'},shadow:{on:false,color:'rgba(0,0,0,0.35)',blur:6,offset:3,angle:45},bevel:false,tiltX:0,tiltY:0};
  if(type==='textbox'){Object.assign(b,{fill:{type:'none',color:'#ffffff'},line:{color:'#000000',width:0,style:'none'},html:'<p>Type text here</p>',fontFamily:'Calibri',fontSize:12,color:'#262626',align:'left',lineHeight:1.2,inset:0.1,valign:'top',autofit:'none',columns:1,linkNext:null,linkPrev:null,wordWrap:true});}
  if(type==='picture'){Object.assign(b,{fill:{type:'solid',color:'#D9E2F3'},line:{color:'#B4C6E7',width:1,style:'solid'},src:'',caption:'',captionColor:'#262626',clip:'rect',cropX:0,cropY:0,cropScale:1,filters:{brightness:100,contrast:100,saturate:100,sepia:0,hue:0},borderRadius:0});}
  if(type==='shape'){Object.assign(b,{shape:'rect',html:'',fontFamily:'Calibri',fontSize:14,color:'#ffffff',align:'center'});}
  if(type==='table'){const rows=over.rowsN||3,cols=over.colsN||3;const cells=[];for(let r=0;r<rows;r++){const row=[];for(let c=0;c<cols;c++)row.push({html:r===0&&rows>1?'Header '+(c+1):'',fill:r===0&&rows>1?{type:'solid',color:'#4472C4'}:{type:'none',color:'#ffffff'},color:r===0&&rows>1?'#ffffff':'#262626',align:'left',rowSpan:1,colSpan:1});cells.push(row);}Object.assign(b,{fill:{type:'none'},line:{style:'none'},rows:rows,cols:cols,cells, colW:Array(cols).fill(1),rowH:Array(rows).fill(0.35),headerRow:true,bandedRows:true,styleName:'Medium Blue'});}
  if(type==='chart'){Object.assign(b,{fill:{type:'none'},line:{style:'none'},chartType:'bar',title:'Chart Title',labels:['Q1','Q2','Q3','Q4'],values:[10,18,14,22],color:'#4472C4',showLegend:true,showDataLabels:false});}
  if(type==='wordart'){Object.assign(b,{fill:{type:'none'},line:{style:'none'},text:'WordArt',style:'arch',color:'#7030A0',color2:'#00B0F0',fontFamily:'Arial Black',fontSize:44,shadow:{on:true,color:'rgba(0,0,0,0.35)',blur:3,offset:3,angle:45}});}
  if(type==='icon'){Object.assign(b,{fill:{type:'none'},line:{style:'none'},clipId:'star'});}
  if(type==='line'){Object.assign(b,{fill:{type:'none'},line:{color:'#262626',width:1.5,style:'solid'},h:0.02});}
  return OP.deepMerge(b,over);
};
OP.newPage=(masterId)=>({id:OP.uid(),background:{type:'solid',color:'#ffffff',color2:'#DDEBF7',angle:45,src:''},objects:[],guidesH:[],guidesV:[],masterId:masterId||'master1'});
OP.newMaster=(name='Master Page')=>({id:OP.uid(),name,objects:[]});
OP.newDoc=(opts={})=>{
  const m=OP.newMaster('Master Page');
  const doc={
    format:'open-publisher',formatVersion:1,id:OP.uid(),title:opts.title||'Untitled Document',
    created:new Date().toISOString(),modified:new Date().toISOString(),
    metadata:{title:opts.title||'',author:'',company:'',manager:'',subject:'',keywords:'',comments:'',category:'Document'},
    businessInfo:{companyName:'',address:'',phone:'',email:'',website:'',tagline:'',logoSrc:''},
    pageSetup:{sizeName:opts.sizeName||'Letter',orientation:opts.orientation||'portrait',widthIn:opts.widthIn||8.5,heightIn:opts.heightIn||11,margins:OP.clone(opts.margins||OP.MARGIN_PRESETS.Normal),headerDist:0.5,footerDist:0.5,columns:1,columnSpacing:0.5,showRuleLine:false},
    colorScheme:opts.colorScheme||'Office',publicationType:opts.publicationType||'print',
    masters:[m],pages:[OP.newPage(m.id)],buildingBlocks:[],mailMerge:{records:null,fields:[],activeRecord:-1,preview:false},
    settings:{gridSpacing:0.25,showGrid:true,showRulers:true,showMarginGuides:true,snap:true,unit:'inch',rulerSize:2},
  };
  if(opts.widthIn&&opts.heightIn){doc.pageSetup.widthIn=opts.widthIn;doc.pageSetup.heightIn=opts.heightIn;doc.pageSetup.orientation=opts.widthIn>opts.heightIn?'landscape':'portrait';}
  else if(doc.pageSetup.orientation==='landscape'){const t=doc.pageSetup.widthIn;doc.pageSetup.widthIn=doc.pageSetup.heightIn;doc.pageSetup.heightIn=t;}
  return doc;
};
OP.pageDims=doc=>({w:doc.pageSetup.widthIn,h:doc.pageSetup.heightIn});
/* quick makers used by templates */
OP.mkText=(x,y,w,h,html,st={})=>OP.newObject('textbox',{x,y,w,h,html,...st});
OP.mkShape=(shape,x,y,w,h,st={})=>OP.newObject('shape',{shape,x,y,w,h,...st});
OP.mkPicture=(x,y,w,h,st={})=>OP.newObject('picture',{x,y,w,h,...st});
OP.mkIcon=(clipId,x,y,w,h,st={})=>OP.newObject('icon',{clipId,x,y,w,h,...st});
OP.mkWordArt=(text,x,y,w,h,st={})=>OP.newObject('wordart',{text,x,y,w,h,...st});
OP.mkTable=(x,y,w,rows,cols,st={})=>{const o=OP.newObject('table',{x,y,w,h:rows*0.38,rowsN:rows,colsN:cols,...st});o.colW=Array(cols).fill(w/cols);o.rowH=Array(rows).fill(0.38);return o;};
OP.findObject=(doc,pageIdx,id)=>{const p=doc.pages[pageIdx];return p?p.objects.find(o=>o.id===id):null;};
OP.allObjects=doc=>doc.pages.flatMap((p,i)=>p.objects.map(o=>({obj:o,pageIdx:i})));
/* Apply a colour scheme: remap old scheme colours to new scheme colours wherever they occur */
OP.applyColorScheme=(doc,newName)=>{
  const oldCols=OP.schemeColors(doc.colorScheme),newCols=OP.schemeColors(newName);
  const map={};oldCols.forEach((c,i)=>{map[c.toLowerCase()]=newCols[i];});
  const swap=v=>{if(typeof v==='string'&&map[v.toLowerCase()])return map[v.toLowerCase()];return v;};
  const walk=o=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){for(const k in o){if(k==='color'||k==='color2'||k==='patternColor')o[k]=swap(o[k]);else walk(o[k]);}}};
  doc.pages.forEach(p=>p.objects.forEach(walk));doc.masters.forEach(m=>m.objects.forEach(walk));
  if(doc.pages[0]){} doc.colorScheme=newName;
};
})(OP);
