(function(root){
  'use strict';
  const enc=new TextEncoder();
  const al='http://schemas.openxmlformats.org/';
  const office=al+'officeDocument/2006/relationships';
  const pkg=al+'package/2006/relationships';
  const ss=al+'spreadsheetml/2006/main';
  const xml=(s)=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[x]));
  const crcTable=Array.from({length:256},(_,i)=>{let x=i;for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x>>>0;});
  function crc(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  function zip(files){
    const local=[],central=[];
    let offset=0,centralSize=0;
    for(const [name,xmlBody] of Object.entries(files)){
      const n=enc.encode(name),data=enc.encode(xmlBody),checksum=crc(data);
      const h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);
      v.setUint16(12,33,true);v.setUint32(14,checksum,true);v.setUint32(18,data.length,true);
      v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);h.set(n,30);
      const q=new Uint8Array(46+n.length),w=new DataView(q.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);
      w.setUint16(14,33,true);w.setUint32(16,checksum,true);w.setUint32(20,data.length,true);
      w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);q.set(n,46);
      local.push(h,data);central.push(q);offset+=h.length+data.length;centralSize+=q.length;
    }
    const e=new Uint8Array(22),d=new DataView(e.buffer);
    d.setUint32(0,0x06054b50,true);d.setUint16(8,central.length,true);d.setUint16(10,central.length,true);
    d.setUint32(12,centralSize,true);d.setUint32(16,offset,true);
    return new Blob([...local,...central,e],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function col(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
  function sheet(rows){
    const widths=(rows[0]??[]).map((_,i)=>Math.min(52,Math.max(14,...rows.slice(0,150).map(r=>String(r[i]??'').length+2))));
    return '<worksheet xmlns="'+ss+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+
      widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+
      '</cols><sheetData>'+rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,i)=>{
        const id=col(i)+(j+1);
        return typeof v==='number'&&Number.isFinite(v)?'<c r="'+id+'"><v>'+v+'</v></c>':
          '<c r="'+id+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
      }).join('')+'</row>').join('')+'</sheetData></worksheet>';
  }
  function book(sheets){
    const files={
      '[Content_Types].xml':'<Types xmlns="'+al+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
        sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
      '_rels/.rels':'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':'<workbook xmlns="'+ss+'" xmlns:r="'+office+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pkg+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+office+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'
    };
    sheets.forEach((s,i)=>{files['xl/worksheets/sheet'+(i+1)+'.xml']=sheet(s.rows);});
    return zip(files);
  }
  function save(name,sheets){
    const url=URL.createObjectURL(book(sheets)),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  const api={book,save};if(typeof module==='object')module.exports=api;else root.PKExcel=api;
})(globalThis);
