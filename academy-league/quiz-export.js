function quizWorkbook(d){
 const e=new TextEncoder(),w=n=>[n&255,n>>>8&255],l=n=>[...w(n),...w(n>>>16)]
 const parts=[],dir=[],base="http://schemas.openxmlformats.org/",doc=base+"officeDocument/2006/relationships",pack=base+"package/2006/relationships"
 let offset=0
 function add(path,data){
 const b=e.encode(data),name=e.encode(path)
 let crc=-1
 for(const x of b){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const meta=[20,0,0,0,0,0,0,0,33,0,...l(~crc),...l(b.length),...l(b.length),...w(name.length),0,0]
 const h=Uint8Array.from([80,75,3,4,...meta,...name])
 parts.push(h,b);dir.push(80,75,1,2,20,0,...meta,...Array(10).fill(0),...l(offset),...name)
 offset+=h.length+b.length
 }
 const rel=(type,path)=>'<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+doc+'/'+type+'" Target="'+path+'"/></Relationships>'
 add('[Content_Types].xml','<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
 add('_rels/.rels',rel('officeDocument','xl/workbook.xml'))
 const ns=base+'spreadsheetml/2006/main'
 add('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+doc+'"><sheets><sheet name="گزارش مسابقه" sheetId="1" r:id="rId1"/></sheets></workbook>')
 add('xl/_rels/workbook.xml.rels',rel('worksheet','worksheets/sheet1.xml'))
 const rows=[['نام','تیم','شماره','سؤال','پاسخ فرد','پاسخ صحیح','نتیجه','زمان (ثانیه)','امتیاز','جمع فردی'],...d.rows.map(([name,team,i,opt,ms,pts])=>{
 const q=d.report[i-1].q
 return [name,team,i,q.text,q.opts[opt-1],q.opts[q.key],!opt?'بی‌پاسخ':pts?'درست':'اشتباه',ms==null?'':ms/1000,pts,d.people.find(x=>x.name===name)?.score]
 })]
 add('xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="3" width="21" customWidth="1"/><col min="4" max="6" width="52" customWidth="1"/><col min="7" max="10" width="19" customWidth="1"/></cols><sheetData>'+rows.map(r=>'<row>'+r.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t>'+String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</t></is></c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:J'+rows.length+'"/></worksheet>')
 parts.push(Uint8Array.from(dir),Uint8Array.from([80,75,5,6,0,0,0,0,5,0,5,0,...l(dir.length),...l(offset),0,0]))
 return new Blob(parts,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
