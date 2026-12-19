const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
export function buildPrintableAssignmentHtml(assignment,includeAnswers=false){
 if(!assignment||typeof assignment!=="object"||!Array.isArray(assignment.questions)||!assignment.questions.length)return "";
 const title=escapeHtml(assignment.title||"Bài kiểm tra Sinh học");
 const className=escapeHtml(assignment.className||"");
 const grade=escapeHtml(assignment.grade||"");
 const duration=Number.isFinite(Number(assignment.duration))?Math.max(1,Math.round(Number(assignment.duration))):0;
 const questions=assignment.questions.map((question,index)=>{
  if(!question||!Array.isArray(question.options)||question.options.length!==4)return "";
  const options=question.options.map((option,i)=>`<li><span>${String.fromCharCode(65+i)}.</span> ${escapeHtml(option)}</li>`).join("");
  const key=Number.isInteger(question.correctIndex)&&question.correctIndex>=0&&question.correctIndex<4?String.fromCharCode(65+question.correctIndex):"—";
  return `<article class="question"><h3>Câu ${index+1}. ${escapeHtml(question.question)}</h3><ol class="options">${options}</ol>${includeAnswers?`<div class="answer"><b>Đáp án: ${key}</b><p>${escapeHtml(question.explanation||"Chưa có giải thích.")}</p></div>`:""}</article>`;
 }).join("");
 if(!questions.trim())return "";
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - ${includeAnswers?"Đáp án giáo viên":"Đề học sinh"}</title><style>
 @page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#17231f;line-height:1.55;font-size:12pt;margin:0}h1{font-size:19pt;text-align:center;margin:0 0 6mm}h2{font-size:12pt;text-align:center;margin:0 0 8mm;color:#43534c}.meta{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #9ba9a1;padding-bottom:5mm;margin-bottom:8mm}.student-lines{display:flex;gap:20px;margin-bottom:7mm}.question{break-inside:avoid;margin:0 0 7mm}.question h3{font-size:12pt;margin:0 0 2mm}.options{list-style:none;padding:0 0 0 5mm;margin:0}.options li{margin:1.5mm 0}.options li span{font-weight:bold}.answer{background:#f0f5f2;border-left:3px solid #4b806b;padding:3mm 4mm;margin-top:3mm}.answer p{margin:1mm 0 0}.footer{margin-top:12mm;border-top:1px solid #ccd5d0;padding-top:3mm;font-size:9pt;color:#65746d;text-align:center}.print-note{font-size:9pt;color:#66746e;text-align:center;margin-top:8mm}@media screen{body{max-width:190mm;margin:15mm auto;padding:0 10mm}.print-bar{text-align:center;margin-bottom:10mm}.print-bar button{padding:10px 16px;cursor:pointer}}
 </style></head><body><div class="print-bar"><button onclick="window.print()">In / Lưu PDF</button></div><h1>${title}</h1><h2>${includeAnswers?"ĐÁP ÁN VÀ HƯỚNG DẪN DÀNH CHO GIÁO VIÊN":"PHIẾU KIỂM TRA DÀNH CHO HỌC SINH"}</h2><div class="meta"><span>Lớp: ${className} (${grade})</span><span>Thời gian: ${duration} phút</span><span>Số câu: ${assignment.questions.length}</span></div>${includeAnswers?"":'<div class="student-lines"><span>Họ và tên: ................................................</span><span>Lớp: ............</span></div>'}${questions}<div class="footer">Học Vui Sinh Học PRO · Tài liệu được tạo từ bản nháp trên thiết bị</div></body></html>`;
}

export function buildPrintableVersionsHtml(versions){
 if(!Array.isArray(versions)||!versions.length)return "";
 const pages=versions.map(version=>{
  const html=buildPrintableAssignmentHtml(version,false);
  const bodyStart=html.indexOf("<body>"),bodyEnd=html.lastIndexOf("</body>");
  const body=bodyStart>=0&&bodyEnd>bodyStart?html.slice(bodyStart+6,bodyEnd):"";
  return body.replace('<div class="print-bar"><button onclick="window.print()">In / Lưu PDF</button></div>',"").replace("<h1>",'<h1>'+escapeHtml("MÃ ĐỀ "+version.versionCode)+" · ");
 });
 if(pages.some(page=>!page))return "";
 return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bộ đề nhiều mã</title><style>@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#17231f;line-height:1.55;font-size:12pt;margin:0}.print-bar{text-align:center;margin:0 0 12mm}.print-bar button{padding:10px 16px;cursor:pointer}.exam-version{break-after:page;page-break-after:always}.exam-version:last-child{break-after:auto;page-break-after:auto}h1{font-size:19pt;text-align:center;margin:0 0 6mm}h2{font-size:12pt;text-align:center;margin:0 0 8mm;color:#43534c}.meta{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #9ba9a1;padding-bottom:5mm;margin-bottom:8mm}.student-lines{display:flex;gap:20px;margin-bottom:7mm}.question{break-inside:avoid;margin:0 0 7mm}.question h3{font-size:12pt;margin:0 0 2mm}.options{list-style:none;padding:0 0 0 5mm;margin:0}.options li{margin:1.5mm 0}.options li span{font-weight:bold}.footer{margin-top:12mm;border-top:1px solid #ccd5d0;padding-top:3mm;font-size:9pt;color:#65746d;text-align:center}@media screen{body{max-width:190mm;margin:15mm auto;padding:0 10mm}.exam-version{margin-bottom:20mm}}</style></head><body><div class="print-bar"><button onclick="window.print()">In / Lưu PDF</button></div>'+pages.map(page=>'<section class="exam-version">'+page+'</section>').join("")+'</body></html>';
}
export function buildPrintableVersionAnswerKey(versions){
 if(!Array.isArray(versions)||!versions.length)return "";
 const rows=versions.map(version=>'<section class="key-version"><h2>MÃ ĐỀ '+escapeHtml(version.versionCode)+'</h2><table><tbody>'+version.questions.map((question,index)=>'<tr><th>Câu '+(index+1)+'</th><td>'+String.fromCharCode(65+question.correctIndex)+'</td></tr>').join("")+'</tbody></table></section>').join("");
 return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Bảng đáp án các mã đề</title><style>@page{size:A4;margin:18mm}body{font:12pt Arial,sans-serif;color:#17231f}.print-bar{text-align:center;margin-bottom:12mm}.key-version{break-after:page;page-break-after:always}.key-version:last-child{break-after:auto;page-break-after:auto}h1{text-align:center}h2{text-align:center}table{border-collapse:collapse;width:100%}td,th{border:1px solid #9ba9a1;padding:7px;text-align:center;width:50%}@media screen{body{max-width:190mm;margin:15mm auto}.print-bar{text-align:center}}</style></head><body><div class="print-bar"><button onclick="window.print()">In / Lưu PDF</button></div><h1>'+escapeHtml(versions[0].title||"Bài kiểm tra")+'</h1>'+rows+'</body></html>';
}
