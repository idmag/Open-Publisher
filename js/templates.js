/* Open Publisher — template gallery (Ch.2 templates, Ch.4 calendars/postcards/cards) */
window.OP=window.OP||{};
(function(OP){
"use strict";
const T=OP.mkText,S=OP.mkShape,P=OP.mkPicture,I=OP.mkIcon,W=OP.mkWordArt,TB=OP.mkTable;
const sol=c=>OP.solidFill(c);
function baseDoc(title,sizeName,w,h,marginName,scheme,pubType){
  const d=OP.newDoc({title,sizeName,widthIn:w,heightIn:h,margins:OP.MARGIN_PRESETS[marginName||'Normal'],colorScheme:scheme||'Office',publicationType:pubType||'print'});
  d.metadata.title=title; return d;
}
function addMasterFooter(d,text){
  const m=d.masters[0];
  m.objects=[T(1,(d.pageSetup.heightIn-0.45),d.pageSetup.widthIn-2,0.3,'<p style="text-align:center;font-size:9pt;color:#808080">'+OP.esc(text)+' &nbsp;•&nbsp; Page {PAGE} of {NUMPAGES}</p>',{name:'Footer',fontSize:9})];
}
function picPlaceholder(x,y,w,h,caption,c1,c2){
  const o=P(x,y,w,h,{src:'',caption:caption||'Double-click to insert a picture',fill:{type:'gradient',color:c1||'#4472C4',color2:c2||'#ED7D31',angle:45},name:'Picture placeholder'});
  return o;
}
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
function calendarMake(year,month){
  year=year??new Date().getFullYear(); month=month??new Date().getMonth();
  const d=baseDoc('Calendar '+months[month]+' '+year,'Letter',8.5,11,'Narrow','Office');
  const cs=OP.schemeColors('Office');
  d.pages[0].background={type:'gradient',color:cs[5],color2:'#ffffff',angle:180,src:''};
  d.pages[0].objects.push(
    S('rect',0.4,0.35,7.7,1.05,{fill:sol(cs[0]),line:{style:'none'},name:'Header band'}),
    T(0.6,0.5,7.3,0.7,'<p style="text-align:center;font-size:34pt;font-weight:bold;color:#ffffff">'+months[month]+' '+year+'</p>',{name:'Calendar title',fontSize:34,color:'#ffffff'}),
    picPlaceholder(5.3,1.65,2.8,1.55,'Insert a photo for this month',cs[1],cs[3]),
    T(0.6,1.7,4.4,1.4,'<p style="font-size:13pt;color:'+cs[4]+'"><b>Notes &amp; reminders</b></p><p style="font-size:11pt;color:#404040">• Important dates this month<br>• Birthdays &amp; anniversaries<br>• Goals for the month ahead</p>',{name:'Notes'}),
  );
  const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const first=new Date(year,month,1).getDay(); const ndays=new Date(year,month+1,0).getDate();
  const rows=6,cols=7; const tbl=TB(0.5,3.45,7.5,rows,cols,{name:'Calendar grid'});
  tbl.rowH=Array(rows).fill(1.08);
  for(let c=0;c<7;c++){tbl.cells[0][c].html='<p style="text-align:center"><b>'+days[c]+'</b></p>';tbl.cells[0][c].fill=sol(cs[0]);tbl.cells[0][c].color='#ffffff';tbl.cells[0][c].align='center';}
  let day=1;
  for(let r=1;r<rows;r++){for(let c=0;c<7;c++){
    const idx=(r-1)*7+c;
    if(idx>=first&&day<=ndays){tbl.cells[r][c].html='<p style="font-size:14pt"><b>'+day+'</b></p>'; if(c===0)tbl.cells[r][c].color='#C00000'; day++;}
    else tbl.cells[r][c].html='';
    tbl.cells[r][c].fill=sol(r%2?'#ffffff':cs[5]);
  }}
  /* trim unused last row if empty */
  d.pages[0].objects.push(tbl);
  addMasterFooter(d,'My Calendar');
  return d;
}
OP.calendarMake=calendarMake;
OP.TEMPLATES=[
{id:'blank',name:'Blank Document',desc:'Start from scratch on Letter paper. Add text boxes, pictures, shapes and tables.',icon:'▭',size:'Letter 8.5×11"',make:()=>baseDoc('Blank Document','Letter',8.5,11)},
{id:'welcome',name:'Welcome Flyer (sample)',desc:'A complete sample page showing text, WordArt, shapes, pictures and a table.',icon:'✦',size:'Letter',make:()=>{
  const d=baseDoc('Welcome to Open Publisher','Letter',8.5,11,'Narrow','Office'); const cs=OP.schemeColors('Office');
  d.pages[0].background={type:'gradient',color:'#ffffff',color2:cs[5],angle:180,src:''};
  d.pages[0].objects.push(
    S('rect',0,0,8.5,1.55,{fill:sol(cs[0]),line:{style:'none'},name:'Top banner'}),
    W('Open Publisher',0.9,0.25,6.7,0.95,{style:'plain',color:'#ffffff',color2:cs[3],fontSize:40}),
    T(0.7,1.15,7.1,0.35,'<p style="text-align:center;font-size:13pt;color:#ffffff;letter-spacing:2pt">DESKTOP PUBLISHING FOR EVERYONE</p>',{fontSize:13,color:'#ffffff'}),
    T(0.7,1.85,7.1,0.75,'<p style="text-align:center;font-size:15pt;color:'+cs[4]+'">Everything in Microsoft Publisher — in a free desktop app.</p><p style="text-align:center;font-size:11pt;color:#595959">Text boxes &amp; linked frames • Pictures &amp; WordArt • Tables &amp; charts • Master pages • Mail merge • PDF print</p>',{name:'Intro'}),
    picPlaceholder(0.75,2.75,3.4,2.5,'Insert your favourite picture here','#7030A0','#00B0F0'),
    S('star5',4.5,2.85,0.95,0.95,{fill:sol('#FFC000'),line:{color:'#BF8F00',width:1.5,style:'solid'},name:'Star accent',html:'<p style="text-align:center;font-weight:bold;font-size:11pt;color:#7B2D26">FREE!</p>',fontSize:11,color:'#7B2D26'}),
    T(4.4,3.95,3.35,1.2,'<p style="font-size:12pt;color:#262626"><b>Try it now:</b></p><p style="font-size:11pt;color:#404040">1. Double-click any text and type.<br>2. Drag objects to move them; use the corner handles to resize.</p>',{name:'Try it'}),
    TB(0.75,5.55,7.0,4,3,{name:'Feature table'}),
  );
  const tbl=d.pages[0].objects[d.pages[0].objects.length-1];
  const heads=['Create','Design','Publish']; const body=[['Newsletters, brochures &amp; cards','Colour schemes &amp; WordArt','PDF, HTML &amp; PNG export'],['Master pages &amp; linked text','Building blocks library','Commercial-print settings'],['Tables, charts &amp; calendars','Design Checker','Pack and Go bundle']];
  heads.forEach((h,i)=>{tbl.cells[0][i].html='<b>'+h+'</b>';});
  body.forEach((r,ri)=>r.forEach((v,ci)=>{tbl.cells[ri+1][ci].html=v;}));
  d.pages[0].objects.push(S('rect',0.75,7.85,7.0,0.62,{fill:sol(cs[1]),line:{style:'none'},name:'Call-to-action band'}),T(0.9,8.0,6.7,0.35,'<p style="text-align:center;font-size:13pt;font-weight:bold;color:#ffffff">Press File → New to start from a template, or just start typing above ↑</p>',{fontSize:13,color:'#ffffff'}),T(0.7,9.35,7.1,0.9,'<p style="text-align:center;font-size:10pt;color:#808080">Tip: press ? Help (top right) for keyboard shortcuts and a tour of every feature, mapped to the chapters of <i>Using Microsoft Publisher 2010</i>.</p>',{fontSize:10,color:'#808080'}));
  addMasterFooter(d,'Open Publisher — Welcome');
  return d;
}},
{id:'newsletter',name:'Newsletter',desc:'Masthead, two-column linked text boxes that flow from page to page, and a picture with caption.',icon:'📰',size:'Letter, 2 pages',make:()=>{
  const d=baseDoc('Newsletter','Letter',8.5,11,'Narrow','Apex'); const cs=OP.schemeColors('Apex');
  const story='<p style="font-size:22pt;font-weight:bold;color:'+cs[0]+'">This Issue\'s Big Story</p><p style="font-size:11pt;line-height:1.5;color:#333333">Write your lead story here. Linked text boxes are the heart of Publisher: when a story is too long for one box, the overflow continues automatically in the next linked box — even on the next page.</p><p style="font-size:11pt;line-height:1.5;color:#333333">Try it: type a lot of text in the left column and watch it flow into the right column. Then break the link from the Text Box tab if you want independent boxes.</p><p style="font-size:11pt;line-height:1.5;color:#333333">You can also import a whole Word document (Insert → Word Document) and Publisher will pour it into linked boxes for you.</p><p style="font-size:16pt;font-weight:bold;color:#0A3D62">From the Editor</p><p style="font-size:11pt;line-height:1.5;color:#333333">This second half of the story is deliberately long enough to overflow the left-hand column. When it does, Publisher carries the remaining paragraphs into the linked box in the right-hand column — look for the ⛓ linked badge on the frames. Edit this text box (double-click it) and add a sentence: the flow into the next box updates instantly, exactly as it does in Microsoft Publisher.</p><p style="font-size:11pt;line-height:1.5;color:#333333">Resize either box shorter and more text spills into its neighbour; resize it taller and the text settles back. Break the link from the Text Box tab if you ever want the two boxes to become independent again.</p>';
  const b1=T(0.6,2.5,3.55,7.6,story,{name:'Text box 1 (linked)',linkNext:'LINK2'}); const b2=T(4.35,2.5,3.55,4.4,'<p style="font-size:18pt;font-weight:bold;color:'+cs[2]+'">Continued…</p><p style="font-size:11pt;line-height:1.5;color:#333333">This second box is linked to the first. Its text is the overflow of the first box. A small “flow” arrow on the frame tells you a link exists.</p><p style="font-size:11pt;line-height:1.5;color:#333333">Resize either box and the text re-flows instantly, exactly as in Publisher.</p>',{name:'Text box 2 (linked)',linkPrev:b1.id});
  b1.linkNext=b2.id;
  const b3=T(4.35,7.15,3.55,2.55,'<p style="font-size:16pt;font-weight:bold;color:'+cs[0]+'">Short Items</p><p style="font-size:11pt;color:#333333">• Meeting moved to Tuesday<br>• New members welcome<br>• Send news by Friday noon</p>',{name:'Short items'});
  d.pages[0].objects.push(
    S('rect',0,0,8.5,1.15,{fill:sol(cs[0]),line:{style:'none'},name:'Masthead band'}),
    T(0.6,0.18,6.5,0.8,'<p style="font-size:36pt;font-weight:bold;color:#ffffff">The Monthly Buzz</p>',{fontSize:36,color:'#ffffff',name:'Masthead'}),
    T(5.6,0.35,2.3,0.5,'<p style="text-align:right;font-size:11pt;color:#ffffff">Vol. 1 • Issue 1<br>{DATE}</p>',{fontSize:11,color:'#ffffff',name:'Issue line'}),
    S('rect',0.6,1.32,7.3,0.06,{fill:sol(cs[2]),line:{style:'none'}}),
    picPlaceholder(0.6,1.55,3.55,0.75,'Picture with caption — try Picture Format to change its shape','#2E75B6','#FFC000'),
    b1,b2,b3
  );
  const p2=OP.newPage(d.masters[0].id); p2.objects.push(T(0.6,0.6,7.3,0.6,'<p style="font-size:24pt;font-weight:bold;color:'+cs[0]+'">Page Two — More News</p>',{fontSize:24}),T(0.6,1.4,7.3,3,'<p style="font-size:12pt;line-height:1.6;color:#333333">Start each new page from the Pages pane (bottom left) or Page Design → Insert Page. Master-page objects (like the footer with the page number) appear on every page automatically.</p>',{fontSize:12}));
  d.pages.push(p2); addMasterFooter(d,'The Monthly Buzz'); return d;
}},
{id:'brochure',name:'Brochure (tri-fold)',desc:'Landscape tri-fold brochure with three panels per side — print double-sided and fold.',icon:'▤',size:'11×8.5 landscape',make:()=>{
  const d=baseDoc('Brochure','Letter',11,8.5,'Narrow','Flow'); const cs=OP.schemeColors('Flow');
  d.pages[0].background={type:'solid',color:'#ffffff',src:''};
  const panels=[['Inside panel 3','Services','Describe each service with a short paragraph and a benefit-led heading.'],['Inside panel 1','About Us','Tell your story: who you are, what you do, and why customers choose you.'],['Inside panel 2','Why Choose Us?','• Proven results<br>• Friendly expert team<br>• Great value, every day']];
  panels.forEach((p,i)=>{const x=0.55+i*3.45;
    d.pages[0].objects.push(S('rect',x,0.55,3.15,0.85,{fill:sol(cs[i%3===1?1:0]),line:{style:'none'}}),T(x+0.2,0.65,2.75,0.6,'<p style="font-size:20pt;font-weight:bold;color:#ffffff">'+p[1]+'</p>',{fontSize:20,color:'#ffffff'}),T(x+0.2,1.7,2.75,3.2,'<p style="font-size:12pt;line-height:1.55;color:#333333">'+p[2]+'</p><p style="font-size:12pt;color:#595959">Add more text, a picture or a table in this panel…</p>',{fontSize:12}),picPlaceholder(x+0.2,5.1,2.75,2.2,'Panel picture',cs[0],cs[2]));
  });
  const p2=OP.newPage(d.masters[0].id);
  p2.objects.push(T(0.6,0.5,3.0,0.6,'<p style="font-size:20pt;font-weight:bold;color:'+cs[0]+'">Contact Us</p>',{fontSize:20}),T(0.6,1.25,3.0,3,'<p style="font-size:12pt;line-height:1.6;color:#333333"><<CompanyName>><br><<CompanyAddress>><br><<CompanyPhone>><br><<CompanyEmail>><br><<CompanyWebsite>></p><p style="font-size:10pt;color:#808080">Fill these in from File → Info → Business Information, then they update everywhere.</p>',{fontSize:12}));
  p2.objects.push(S('rect',4.1,0.55,6.35,7.4,{fill:sol(cs[5]),line:{color:cs[0],width:1.5,style:'solid'}}),W('Your Company',4.5,1.4,5.55,1.1,{style:'wave',fontSize:40,color:cs[0],color2:cs[1]}),T(4.5,3.0,5.55,1.2,'<p style="text-align:center;font-size:16pt;color:#404040">Your tagline goes here —<br>make it memorable.</p>',{fontSize:16}),picPlaceholder(5.3,4.5,3.8,2.6,'Cover picture',cs[1],cs[0]));
  d.pages.push(p2); return d;
}},
{id:'flyer',name:'Flyer / Event Poster',desc:'Big headline WordArt, date block, picture and details — designed to be noticed.',icon:'✉',size:'Letter',make:()=>{
  const d=baseDoc('Event Flyer','Letter',8.5,11,'Narrow','Verve'); const cs=OP.schemeColors('Verve');
  d.pages[0].background={type:'gradient',color:'#ffffff',color2:cs[5],angle:180,src:''};
  d.pages[0].objects.push(S('rect',0,0,8.5,2.0,{fill:sol(cs[1]),line:{style:'none'}}),W('YOU\'RE INVITED!',0.6,0.3,7.3,1.2,{style:'arch',fontSize:42,color:'#ffffff',color2:'#FFC000'}),T(0.6,1.45,7.3,0.4,'<p style="text-align:center;font-size:14pt;color:#ffffff;letter-spacing:3pt">A NIGHT TO REMEMBER</p>',{fontSize:14,color:'#ffffff'}));
  d.pages[0].objects.push(S('ellipse',0.75,2.4,2.1,2.1,{fill:sol(cs[0]),line:{style:'none'},html:'<p style="text-align:center;color:#ffffff;font-size:22pt"><b>Sat</b></p><p style="text-align:center;color:#ffffff;font-size:26pt"><b>20</b></p><p style="text-align:center;color:#ffffff;font-size:13pt">SEPT</p>',fontSize:16,color:'#ffffff'}));
  d.pages[0].objects.push(T(3.15,2.5,4.6,2.0,'<p style="font-size:20pt;font-weight:bold;color:'+cs[4]+'">Summer Celebration</p><p style="font-size:13pt;color:#404040">6:00 PM until late<br>Community Hall, 12 Park Street<br>Live music • Food • Fireworks</p>',{fontSize:13}));
  d.pages[0].objects.push(picPlaceholder(0.75,4.85,7.0,3.4,'Hero picture — drag to resize, Picture Format for shapes &amp; filters',cs[0],cs[1]));
  d.pages[0].objects.push(S('rect',0.75,8.6,7.0,0.85,{fill:sol(cs[0]),line:{style:'none'}}),T(0.9,8.78,6.7,0.5,'<p style="text-align:center;font-size:16pt;font-weight:bold;color:#ffffff">Tickets: www.example.com • (555) 010-2030</p>',{fontSize:16,color:'#ffffff'}));
  return d;
}},
{id:'businesscard',name:'Business Card',desc:'Standard 3.5×2″ card. Uses Business Information fields.',icon:'▬',size:'3.5×2″',make:()=>{
  const d=baseDoc('Business Card','Business Card',3.5,2,'Narrow','Equity'); const cs=OP.schemeColors('Equity');
  d.businessInfo={companyName:'Acme Consulting',address:'12 Business Ave, Suite 400',phone:'(555) 010-2030',email:'hello@acme.example',website:'www.acme.example',tagline:'',logoSrc:''};
  d.pages[0].background={type:'solid',color:'#ffffff',src:''};
  d.pages[0].objects.push(S('rect',0,0,3.5,0.55,{fill:sol(cs[0]),line:{style:'none'}}),I('shield',0.18,0.1,0.38,0.38,{name:'Logo icon'}),T(0.68,0.12,2.7,0.35,'<p style="font-size:13pt;font-weight:bold;color:#ffffff"><<CompanyName>></p>',{fontSize:13,color:'#ffffff'}),T(0.22,0.75,3.1,1.1,'<p style="font-size:11pt;font-weight:bold;color:'+cs[0]+'">Your Name</p><p style="font-size:9pt;color:#595959">Title / Role</p><p style="font-size:8.5pt;color:#333333"><<CompanyPhone>> • <<CompanyEmail>><br><<CompanyWebsite>><br><<CompanyAddress>></p>',{fontSize:9}));
  return d;
}},
{id:'greeting',name:'Greeting Card',desc:'Folded-card front with WordArt and artwork — 7×5″.',icon:'♥',size:'7×5″',make:()=>{
  const d=baseDoc('Greeting Card','Greeting Card',7,5,'Narrow','Rosewood'); const cs=OP.schemeColors('Rosewood');
  d.pages[0].background={type:'gradient',color:cs[5],color2:'#ffffff',angle:135,src:''};
  d.pages[0].objects.push(S('frame',0.25,0.25,6.5,4.5,{fill:{type:'none'},line:{color:cs[1],width:2,style:'solid'}}),I('heart',3.05,0.65,0.9,0.9),W('Happy Birthday!',1.0,1.65,5.0,1.1,{style:'arch',fontSize:40,color:cs[1],color2:cs[0]}),T(1.2,3.0,4.6,1.1,'<p style="text-align:center;font-size:14pt;color:#595959">Wishing you a wonderful day<br>filled with joy and laughter.</p>',{fontSize:14}));
  const p2=OP.newPage(d.masters[0].id); p2.objects.push(T(0.8,1.6,5.4,1.6,'<p style="text-align:center;font-size:18pt;color:#595959;font-style:italic">With warmest wishes,<br>from all of us</p><p style="text-align:center;font-size:12pt;color:#808080">(inside message page)</p>',{fontSize:14}));
  d.pages.push(p2); return d;
}},
{id:'invitation',name:'Invitation',desc:'Elegant portrait invitation with double border.',icon:'✦',size:'Letter',make:()=>{
  const d=baseDoc('Invitation','Letter',8.5,11,'Normal','Austin'); const cs=OP.schemeColors('Austin');
  d.pages[0].objects.push(S('frame',0.6,0.6,7.3,9.8,{fill:{type:'none'},line:{color:cs[0],width:2.5,style:'solid'}}),S('frame',0.8,0.8,6.9,9.4,{fill:{type:'none'},line:{color:cs[2],width:0.75,style:'solid'}}),I('flower',3.85,1.2,0.8,0.8),T(1.4,2.3,5.7,3.4,'<p style="text-align:center;font-size:14pt;letter-spacing:4pt;color:#595959">TOGETHER WITH THEIR FAMILIES</p><p style="text-align:center;font-size:30pt;color:'+cs[0]+';font-family:Georgia,serif;line-height:1.4">Emma Rose<br><i>&amp;</i><br>James Lee</p><p style="text-align:center;font-size:13pt;color:#595959;line-height:1.6">request the honour of your presence<br>at their wedding celebration</p>',{fontSize:14}),T(1.4,6.3,5.7,1.8,'<p style="text-align:center;font-size:16pt;color:#404040">Saturday, the Twentieth of September<br>at four o\'clock in the afternoon</p><p style="text-align:center;font-size:12pt;color:#808080">The Grand Hall • 12 Park Street<br>Reception to follow</p>',{fontSize:13}));
  return d;
}},
{id:'certificate',name:'Certificate',desc:'Landscape award certificate with seal and signature line.',icon:'⚜',size:'11×8.5 landscape',make:()=>{
  const d=baseDoc('Certificate','Letter',11,8.5,'Narrow','Solstice'); const cs=OP.schemeColors('Solstice');
  d.pages[0].objects.push(S('frame',0.4,0.4,10.2,7.7,{fill:{type:'none'},line:{color:cs[0],width:3,style:'solid'}}),S('frame',0.6,0.6,9.8,7.3,{fill:{type:'none'},line:{color:cs[3],width:0.75,style:'solid'}}),W('Certificate of Achievement',1.9,0.95,7.2,1.0,{style:'plain',fontSize:34,color:cs[0],color2:cs[1]}),T(2.4,2.15,6.2,2.6,'<p style="text-align:center;font-size:13pt;color:#595959">This certificate is proudly presented to</p><p style="text-align:center;font-size:30pt;color:'+cs[4]+';font-family:Georgia,serif;border-bottom:1pt solid #A6A6A6;padding-bottom:6pt">Recipient Name</p><p style="text-align:center;font-size:12pt;color:#595959">in recognition of outstanding performance and dedication.</p>',{fontSize:13}),I('trophy',1.2,5.3,1.3,1.3),I('check',8.6,5.25,1.25,1.25),T(3.2,5.9,2.2,0.7,'<p style="text-align:center;font-size:12pt;color:#404040;border-top:1pt solid #404040;padding-top:4pt">Date</p>',{fontSize:12}),T(5.8,5.9,2.4,0.7,'<p style="text-align:center;font-size:12pt;font-style:italic;color:#404040;border-top:1pt solid #404040;padding-top:4pt">Signature</p>',{fontSize:12}));
  return d;
}},
{id:'calendar',name:'Calendar (current month)',desc:'Full-month calendar grid — change month/year in Page Design after inserting.',icon:'▦',size:'Letter',make:()=>calendarMake()},
{id:'postcard',name:'Postcard',desc:'5.5×4.25″ two-sided postcard with stamp and address lines.',icon:'✉',size:'5.5×4.25″',make:()=>{
  const d=baseDoc('Postcard','Postcard',5.5,4.25,'Narrow','Halcyon' in OP.COLOR_SCHEMES?'Office':'Office');
  d.pages[0].objects.push(picPlaceholder(0.3,0.3,4.9,3.65,'Postcard artwork — full-bleed picture','#ED7D31','#FFC000'),S('rect',4.65,0.3,0.55,0.7,{fill:sol('#ffffff'),line:{color:'#A6A6A6',width:1,style:'dashed'},html:'<p style="text-align:center;font-size:8pt;color:#808080">STAMP</p>',fontSize:8,color:'#808080'}));
  const p2=OP.newPage(d.masters[0].id);
  p2.objects.push(T(0.4,0.5,2.3,3,'<p style="font-size:12pt;font-style:italic;color:#404040;line-height:1.6">Dear friend,<br><br>Greetings from sunny...</p><p style="font-size:11pt;color:#595959">Wish you were here!</p>',{fontSize:12}),S('rect',2.85,0.4,0.03,3.45,{fill:sol('#A6A6A6'),line:{style:'none'}}),S('rect',4.55,0.35,0.6,0.75,{fill:sol('#ffffff'),line:{color:'#808080',width:1,style:'solid'},html:'<p style="text-align:center;font-size:7pt;color:#808080">STAMP</p>',fontSize:7,color:'#808080'}),T(3.1,1.45,2.0,2,'<p style="font-size:11pt;color:#404040;line-height:2.2">Recipient Name<br>Street Address<br>City, State ZIP</p>',{fontSize:11}));
  d.pages.push(p2); return d;
}},
{id:'resume',name:'Résumé / CV',desc:'Clean one-page résumé with sidebar, headings and skill lines.',icon:'▥',size:'Letter',make:()=>{
  const d=baseDoc('Resume','Letter',8.5,11,'Narrow','Technic'); const cs=OP.schemeColors('Technic');
  d.pages[0].objects.push(S('rect',0,0,2.6,11,{fill:sol(cs[0]),line:{style:'none'}}),T(0.35,0.6,1.95,3.5,'<p style="font-size:11pt;font-weight:bold;color:#FFC000;letter-spacing:2pt">CONTACT</p><p style="font-size:10pt;color:#ffffff;line-height:1.7">Your Name<br>Street Address<br>City, ST ZIP<br>(555) 010-2030<br>you@example.com</p><p style="font-size:11pt;font-weight:bold;color:#FFC000;letter-spacing:2pt">SKILLS</p><p style="font-size:10pt;color:#ffffff;line-height:1.7">• Skill one<br>• Skill two<br>• Skill three<br>• Skill four</p>',{fontSize:10,color:'#ffffff'}),T(3.0,0.55,5.0,1.5,'<p style="font-size:30pt;font-weight:bold;color:'+cs[0]+'">Your Name</p><p style="font-size:13pt;color:#595959">Professional Title</p><p style="font-size:11pt;color:#404040">A short professional summary of your background, strengths and goals…</p>',{fontSize:12}),T(3.0,2.6,5.0,3.2,'<p style="font-size:15pt;font-weight:bold;color:'+cs[0]+'">EXPERIENCE</p><p style="font-size:12pt;color:#262626"><b>Job Title — Company Name</b> &nbsp;<i>2020–Present</i></p><p style="font-size:11pt;color:#404040;line-height:1.5">Describe achievements with numbers. Start each bullet with a strong verb.</p><p style="font-size:12pt;color:#262626"><b>Previous Role — Company</b> &nbsp;<i>2017–2020</i></p><p style="font-size:11pt;color:#404040;line-height:1.5">Key responsibilities and results.</p>',{fontSize:11}),T(3.0,6.1,5.0,2.2,'<p style="font-size:15pt;font-weight:bold;color:'+cs[0]+'">EDUCATION</p><p style="font-size:12pt;color:#262626"><b>Degree — University Name</b></p><p style="font-size:11pt;color:#404040">Graduation year • Honours • Relevant coursework</p>',{fontSize:11}));
  return d;
}},
{id:'menu',name:'Restaurant Menu',desc:'Elegant menu with dish table and prices.',icon:'🍽',size:'Letter',make:()=>{
  const d=baseDoc('Menu','Letter',8.5,11,'Normal','Foundry'); const cs=OP.schemeColors('Foundry');
  d.pages[0].background={type:'solid',color:'#FFFBF2',src:''};
  d.pages[0].objects.push(S('frame',0.5,0.5,7.5,10,{fill:{type:'none'},line:{color:cs[0],width:2,style:'solid'}}),W('The Rustic Table',1.9,0.85,4.7,0.9,{style:'plain',fontSize:32,color:cs[0],color2:cs[1]}),T(2.4,1.8,3.7,0.4,'<p style="text-align:center;font-size:11pt;letter-spacing:4pt;color:#808080">EST. 2024 • MENU</p>',{fontSize:11,color:'#808080'}));
  const t=TB(1.4,2.5,5.7,6,2,{name:'Menu items'}); t.colW=[4.4,1.3]; t.rowH=Array(6).fill(0.62);
  const items=[['STARTERS',''],['Garden Soup of the Day','9'],['Grilled Sourdough & Butter','6'],['MAINS',''],['Roast Chicken, Herbs & Jus','21'],['Wild Mushroom Risotto','19']];
  items.forEach((it,i)=>{t.cells[i][0].html='<b>'+it[0]+'</b>';t.cells[i][1].html=it[1]?it[1]:''; if(it[1]===''){t.cells[i][0].fill=sol(cs[0]);t.cells[i][0].color='#ffffff';t.cells[i][1].fill=sol(cs[0]);} t.cells[i][1].align='right';});
  t.headerRow=false; d.pages[0].objects.push(t);
  d.pages[0].objects.push(T(1.4,6.6,5.7,1.4,'<p style="text-align:center;font-size:11pt;color:#595959">Please tell us about allergies.<br>A discretionary 10% service charge may be added.</p>',{fontSize:11}));
  return d;
}},
{id:'webpage',name:'Web Page',desc:'Fixed-width web publication (Ch.9) — export as HTML website.',icon:'🌐',size:'Web layout',make:()=>{
  const d=baseDoc('Web Page','Web page',7.5,10,'Narrow','Office','web'); const cs=OP.schemeColors('Office');
  d.pages[0].objects.push(S('rect',0,0,7.5,0.85,{fill:sol(cs[0]),line:{style:'none'}}),T(0.3,0.22,3.2,0.45,'<p style="font-size:20pt;font-weight:bold;color:#ffffff">My Website</p>',{fontSize:20,color:'#ffffff'}),T(3.6,0.3,3.6,0.35,'<p style="text-align:right;font-size:12pt;color:#ffffff">Home &nbsp; About &nbsp; Gallery &nbsp; Contact</p>',{fontSize:12,color:'#ffffff'}));
  d.pages[0].objects.push(picPlaceholder(0.3,1.05,6.9,3.2,'Hero image for your website',cs[0],cs[1]));
  d.pages[0].objects.push(T(0.4,4.5,6.7,2.2,'<p style="font-size:26pt;font-weight:bold;color:'+cs[0]+'">Welcome to our site</p><p style="font-size:12pt;line-height:1.6;color:#333333">This page was designed in Open Publisher\'s Web mode. Use File → Export → HTML Website to publish it as a real web page (Ch.9 of the book).</p>',{fontSize:12}));
  d.pages[0].objects.push(S('roundRect',2.45,7.0,2.6,0.65,{fill:sol(cs[1]),line:{style:'none'},html:'<p style="text-align:center;font-size:14pt;font-weight:bold;color:#ffffff">Learn More</p>',fontSize:14,color:'#ffffff'}));
  d.pages[0].objects.push(S('rect',0,9.55,7.5,0.45,{fill:sol(cs[4]),line:{style:'none'}}),T(0.3,9.65,6.9,0.3,'<p style="text-align:center;font-size:10pt;color:#ffffff">© {DATE} My Website • Privacy • Terms</p>',{fontSize:10,color:'#ffffff'}));
  return d;
}},
{id:'bookcover',name:'Book Cover',desc:'Portrait book cover with title, author and artwork panel.',icon:'▯',size:'6×9″',make:()=>{
  const d=baseDoc('Book Cover','Book Cover',6,9,'Narrow','Perspective'); const cs=OP.schemeColors('Perspective');
  d.pages[0].background={type:'gradient',color:cs[4],color2:cs[0],angle:160,src:''};
  d.pages[0].objects.push(W('The Shore of Stars',0.6,0.9,4.8,1.8,{style:'arch',fontSize:38,color:'#ffffff',color2:cs[2]}),picPlaceholder(0.9,3.1,4.2,3.4,'Cover artwork',cs[2],cs[1]),T(0.7,6.9,4.6,0.9,'<p style="text-align:center;font-size:13pt;color:#ffffff;font-style:italic">A novel of hope and home</p><p style="text-align:center;font-size:18pt;font-weight:bold;color:#ffffff;letter-spacing:2pt;margin-top:10pt">A. AUTHOR</p>',{fontSize:13,color:'#ffffff'}));
  return d;
}},
];
OP.templateById=id=>OP.TEMPLATES.find(t=>t.id===id);
})(OP);
