const clean=value=>String(value??"");
const esc=value=>clean(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const quote=value=>{let text=clean(value);if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
export function filterTeacherReportRows(rows=[],scope="all"){
  const list=Array.isArray(rows)?rows:[];
  if(scope==="all")return list;
  if(/^Lớp (10|11|12)$/.test(scope))return list.filter(row=>row.grade===scope);
  return list.filter(row=>row.className===scope);
}
export function buildTeacherReportCSV(rows=[],scope="all",generatedAt=new Date().toISOString()){
  const selected=filterTeacherReportRows(rows,scope);
  const data=[
    ["BÁO CÁO KẾT QUẢ HỌC TẬP",""],
    ["Phạm vi",scope==="all"?"Toàn bộ danh sách":scope],
    ["Thời điểm xuất",generatedAt],
    [],
    ["Mã học sinh","Họ và tên","Lớp","Khối","Trạng thái","Số bài","Điểm TB /10","Tỷ lệ TB %","Cao nhất %","Lần kiểm tra gần nhất","Các bài kiểm tra"],
    ...selected.map(row=>[row.rosterStudentId||"",row.studentName,row.className,row.grade,row.registered?"Đã đăng ký":"Chưa đăng ký",row.count,row.count?row.averageScore:"",row.count?row.averagePercent:"",row.count?row.bestPercent:"",row.latestAt||"",Array.isArray(row.assignments)?row.assignments.join("; "):""])
  ];
  return "\uFEFF"+data.map(row=>row.map(quote).join(",")).join("\r\n");
}
export function buildPrintableTeacherReport({rows=[],insights={},scope="all",generatedAt=new Date().toLocaleString("vi-VN")}={}){
  const selected=filterTeacherReportRows(rows,scope),average=selected.filter(row=>row.count).length?Math.round(selected.reduce((sum,row)=>sum+(row.count?row.averagePercent:0),0)/selected.filter(row=>row.count).length):0;
  const classes=(Array.isArray(insights.classes)?insights.classes:[]).filter(row=>scope==="all"||/^Lớp (10|11|12)$/.test(scope)?scope==="all"||selected.some(student=>student.className===row.className):row.className===scope);
  const alerts=(Array.isArray(insights.alerts)?insights.alerts:[]).filter(alert=>scope==="all"||selected.some(row=>alert.studentId?row.rosterStudentId===alert.studentId:!row.rosterStudentId&&row.studentName===alert.studentName&&row.className===alert.className));
  const tableRows=selected.map(row=>'<tr><td>'+esc(row.rosterStudentId||'—')+'</td><td>'+esc(row.studentName)+'</td><td>'+esc(row.className)+'</td><td>'+esc(row.grade)+'</td><td>'+row.count+'</td><td>'+(row.count?row.averageScore+'/10 ('+row.averagePercent+'%)':'—')+'</td><td>'+(row.count?row.bestPercent+'%':'—')+'</td><td>'+esc(row.latestAt?new Date(row.latestAt).toLocaleDateString("vi-VN"):"—")+'</td></tr>').join("");
  return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Báo cáo kết quả học tập</title><style>@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#202820;margin:0}h1{font-size:20px;margin:0 0 6px}h2{font-size:14px;margin:18px 0 8px}.meta{color:#59675d;margin:4px 0 14px}.summary{display:flex;gap:12px;margin:12px 0}.summary span{border:1px solid #ccd8ce;padding:9px;flex:1}.summary b{display:block;font-size:18px;color:#286446}table{width:100%;border-collapse:collapse;font-size:10px}th,td{border:1px solid #cbd5cd;padding:6px;text-align:left}th{background:#eef4ef}.alerts{display:grid;gap:5px}.alerts p{margin:0;padding:6px;border-left:3px solid #bd8a37;background:#fff8e9}.signature{display:flex;justify-content:space-between;margin-top:35px;text-align:center}.signature div{width:42%}.muted{color:#66736b;font-size:10px}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><h1>BÁO CÁO KẾT QUẢ HỌC TẬP</h1><p class="meta">Phạm vi: '+esc(scope==="all"?"Toàn bộ danh sách":scope)+' · Ngày xuất: '+esc(generatedAt)+'</p><div class="summary"><span><b>'+selected.length+'</b>Học sinh</span><span><b>'+selected.filter(row=>row.count).length+'</b>Có kết quả</span><span><b>'+average+'%</b>Điểm trung bình</span><span><b>'+alerts.length+'</b>Tín hiệu rà soát</span></div><h2>1. Tổng hợp theo lớp</h2><table><thead><tr><th>Lớp</th><th>Sĩ số</th><th>Có kết quả</th><th>Độ phủ</th><th>Lượt chấm</th><th>Điểm TB</th></tr></thead><tbody>'+classes.map(row=>'<tr><td>'+esc(row.className)+'</td><td>'+row.students+'</td><td>'+row.withResults+'</td><td>'+row.coveragePercent+'%</td><td>'+row.attempts+'</td><td>'+row.averagePercent+'%</td></tr>').join("")+'</tbody></table><h2>2. Kết quả từng học sinh</h2><table><thead><tr><th>Mã học sinh</th><th>Họ tên</th><th>Lớp</th><th>Khối</th><th>Số bài</th><th>Điểm TB</th><th>Cao nhất</th><th>Lần gần nhất</th></tr></thead><tbody>'+tableRows+'</tbody></table><h2>3. Các tín hiệu cần rà soát</h2><div class="alerts">'+(alerts.length?alerts.map(row=>'<p><b>'+esc(row.studentName)+' ('+esc(row.className)+'):</b> '+esc(row.message)+'</p>').join(""):'<p>Không có tín hiệu theo các ngưỡng đang áp dụng.</p>')+'</div><p class="muted">Báo cáo được tổng hợp từ dữ liệu lưu cục bộ trên trình duyệt hiện tại; không đại diện cho dữ liệu trên các thiết bị khác.</p><div class="signature"><div>Giáo viên phụ trách<br><br><br>(Ký và ghi rõ họ tên)</div><div>Ngày ...... tháng ...... năm ........<br><br><br>Người lập báo cáo</div></div><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));</script></body></html>';
}
