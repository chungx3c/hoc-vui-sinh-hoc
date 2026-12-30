import { selectQuestions, selectQuestionsByMatrix } from "./exam-core.mjs";
import { getProgressSummary } from "./progress-store.js";
import { parseQuestionCSV } from "./question-import.mjs";
import { auditQuestionBank } from "./question-audit.mjs";
import { buildPrintableAssignmentHtml, buildPrintableVersionsHtml, buildPrintableVersionAnswerKey, buildPrintableAnswerSheetsHtml } from "./print-assignment.mjs";
import { buildExamVersions } from "./exam-versions.mjs";
import { gradeAnswerSequence, parseAnswerCSV, summarizeAnswerResults } from "./answer-scoring.mjs";
import { buildTeacherGradebook, buildStudentAcademicProfile, filterTeacherGradebookRows, summarizeProgressPeriods, buildStudentProgressCSV } from "./teacher-gradebook.mjs";
import { buildTeacherInsights } from "./teacher-insights.mjs";
import { buildTeacherReportCSV, buildPrintableTeacherReport } from "./teacher-reports.mjs";
import { readStudentRoster, addRosterStudent, deleteRosterStudent, parseRosterCSV, previewRosterImport, updateRosterStudent, resolveRosterStudentId } from "./teacher-roster.mjs";

const STORAGE_KEY="bioTeacherAssignments";
const QUESTION_STORAGE_KEY="bioTeacherCustomQuestions";
const META_STORAGE_KEY="bioTeacherQuestionMetadata";
const ANSWER_RESULTS_KEY="bioTeacherAnswerResults";
const readAnswerResults=()=>{try{const data=JSON.parse(localStorage.getItem(ANSWER_RESULTS_KEY)||"[]");return Array.isArray(data)?data:[];}catch{return [];}};
const resolveStudentId=(name,className)=>resolveRosterStudentId(readStudentRoster(),name,className);
const writeAnswerResults=items=>{try{localStorage.setItem(ANSWER_RESULTS_KEY,JSON.stringify(items.slice(-500)));return true;}catch{return false;}};
const LEVELS=["Nhận biết","Thông hiểu","Vận dụng","Vận dụng cao"];
const DIFFICULTIES=["Dễ","Trung bình","Khó"];
const readQuestionMeta=()=>{try{const data=JSON.parse(localStorage.getItem(META_STORAGE_KEY)||"{}");return data&&typeof data==="object"?data:{};}catch{return {};}};
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const readCustomQuestions=()=>{try{const data=JSON.parse(localStorage.getItem(QUESTION_STORAGE_KEY)||"[]");return Array.isArray(data)?data:[];}catch{return [];}};
const getRecords=()=>{const meta=readQuestionMeta();return [...(Array.isArray(window.bioQuestionRecords)?window.bioQuestionRecords:[]),...readCustomQuestions()].map(q=>({...q,...(meta[q.id]||{})}));};
const readAssignments=()=>{
  try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(data)?data:[];}
  catch{return [];}
};
const writeAssignments=items=>{
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items));return true;}
  catch{return false;}
};
const makeId=()=> "DRAFT-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();

export function renderTeacherAssignments(root,previewId=null,editId=null,questionEditId=null,studentEditId=null){
  const all=getRecords(), assignments=readAssignments();
  const editingStudent=studentEditId?readStudentRoster().find(row=>row.id===studentEditId):null;
  const grades=["Lớp 10","Lớp 11","Lớp 12"];
  const progress=getProgressSummary();
  const reportRows=progress.items.map(item=>({date:item.completedAt,title:item.title,grade:item.grade,score:item.score,total:item.total,percent:item.percent,type:item.type}));
  const selected=assignments.find(item=>item.id===previewId);
  const editing=assignments.find(item=>item.id===editId);
  const editingQuestion=readCustomQuestions().find(item=>item.id===questionEditId);
  const grade=editing?.grade||"Lớp 10";
  const topics=[...new Set(all.filter(q=>q.grade===grade).map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi"));
  root.innerHTML=`
    <div class="welcome-row exam-hero"><div><p class="eyebrow">KHÔNG GIAN GIÁO VIÊN</p><h1>Soạn bài kiểm tra và bài giao</h1><p class="subheading">Tạo trước các đề kiểm tra theo lớp, chủ đề và thời lượng; quản lý bản nháp ngay trên thiết bị.</p></div><div class="welcome-art" aria-hidden="true">👩‍🏫</div></div>
    <div class="notice"><span>ⓘ</span><div><strong>Dữ liệu lưu cục bộ trên thiết bị này.</strong> Trạng thái “đã giao” hiện chỉ là ghi nhận nội bộ của giáo viên, chưa gửi thông báo hoặc đồng bộ tới tài khoản học sinh. Danh sách bài giao, kết quả và sổ điểm không tự đồng bộ sang thiết bị khác. Chỉ nhập thông tin học sinh cần thiết; hãy sao lưu định kỳ và bảo vệ tệp xuất có dữ liệu cá nhân. Bản đề JSON có đáp án, chỉ dành cho giáo viên.</div></div>
    ${!selected?(() => { const roster=readStudentRoster(); return '<section class="panel teacher-roster"><div class="panel-title"><div><p class="eyebrow">QUẢN LÝ LỚP HỌC</p><h2>Danh sách học sinh</h2></div><span class="tag">'+roster.length+' học sinh</span></div><form id="studentRosterForm" class="roster-form"><label>Họ và tên<input id="rosterStudentName" maxlength="80" required placeholder="Nhập họ tên"></label><label>Lớp<input id="rosterClassName" maxlength="40" required placeholder="Ví dụ: 10A1"></label><label>Khối<select id="rosterGrade"><option>Lớp 10</option><option>Lớp 11</option><option>Lớp 12</option></select></label><button class="primary" type="submit">Thêm học sinh</button><label class="roster-import">Nhập danh sách CSV<input id="rosterCSVFile" type="file" accept=".csv,text/csv"></label></form><div class="roster-filters"><label class="roster-search">Tìm học sinh<input id="rosterSearch" type="search" placeholder="Tên, mã học sinh hoặc lớp"></label><label>Lọc khối<select id="rosterGradeFilter"><option value="">Tất cả khối</option><option>Lớp 10</option><option>Lớp 11</option><option>Lớp 12</option></select></label><label>Lọc lớp<select id="rosterClassFilter"><option value="">Tất cả lớp</option>'+[...new Set(roster.map(row=>row.className))].sort((a,b)=>a.localeCompare(b,"vi")).map(name=>'<option value="'+escapeHtml(name)+'">'+escapeHtml(name)+'</option>').join("")+'</select></label></div><p id="rosterSearchCount" class="exam-muted" aria-live="polite">'+roster.length+' học sinh trong danh sách</p><div id="rosterStatus" class="answer-grading-status" aria-live="polite"></div>'+(editingStudent?'<form id="editStudentForm" class="roster-form roster-edit-form"><h3>Chỉnh sửa hồ sơ học sinh</h3><p class="exam-muted">Mã học sinh được giữ nguyên: <code>'+escapeHtml(editingStudent.id)+'</code></p><label>Họ và tên<input id="editStudentName" maxlength="80" required value="'+escapeHtml(editingStudent.name)+'"></label><label>Lớp<input id="editStudentClass" maxlength="40" required value="'+escapeHtml(editingStudent.className)+'"></label><label>Khối<select id="editStudentGrade"><option '+(editingStudent.grade==="Lớp 10"?"selected":"")+'>Lớp 10</option><option '+(editingStudent.grade==="Lớp 11"?"selected":"")+'>Lớp 11</option><option '+(editingStudent.grade==="Lớp 12"?"selected":"")+'>Lớp 12</option></select></label><button class="primary" type="submit">Lưu thay đổi</button><button class="secondary" type="button" id="cancelStudentEdit">Hủy</button></form>':'')+'<div class="roster-table-wrap">'+(roster.length?'<table class="gradebook-table"><thead><tr><th>Mã học sinh</th><th>Họ tên</th><th>Lớp</th><th>Khối</th><th></th></tr></thead><tbody>'+roster.map(row=>'<tr data-roster-row data-grade="' + escapeHtml(row.grade) + '" data-class="' + escapeHtml(row.className) + '" data-search="'+escapeHtml((row.id+" "+row.name+" "+row.className+" "+row.grade).normalize("NFKC").toLocaleLowerCase("vi"))+'"><td><code>'+escapeHtml(row.id)+'</code></td><td>'+escapeHtml(row.name)+'</td><td>'+escapeHtml(row.className)+'</td><td>'+escapeHtml(row.grade)+'</td><td><button type="button" class="secondary small" data-edit-student="'+escapeHtml(row.id)+'">Sửa</button> <button type="button" class="danger small" data-delete-student="'+escapeHtml(row.id)+'">Xóa</button></td></tr>').join('')+'</tbody></table>':'<div class="empty-state">Chưa có học sinh. Có thể thêm trực tiếp hoặc nhập tệp CSV.</div>')+'</div><button type="button" class="secondary" id="exportStudentRoster" '+(roster.length?'':'disabled')+'>Xuất danh sách CSV</button></section>'; })():''}
    ${!selected?(() => { const book=buildTeacherGradebook(readAnswerResults(),readStudentRoster()); return '<section class="panel teacher-gradebook"><div class="panel-title"><div><p class="eyebrow">THEO DÕI KẾT QUẢ</p><h2>Sổ điểm tổng hợp</h2></div><button type="button" class="secondary" id="exportTeacherGradebook" '+(book.length?'':'disabled')+'>Xuất sổ điểm CSV</button></div><p class="exam-muted">Tổng hợp từ các bài đã chấm trên trình duyệt này, ưu tiên mã học sinh ổn định; kết quả cũ chỉ ghép theo họ tên và lớp khi khớp duy nhất. Học sinh chưa có bài chấm vẫn được hiển thị.</p>'+((()=>{const classNames=[...new Set(book.map(row=>row.className))].sort((a,b)=>a.localeCompare(b,"vi"));const topicNames=[...new Set(book.flatMap(row=>row.topics||[]))].sort((a,b)=>a.localeCompare(b,"vi"));const comparison=summarizeProgressPeriods(readAnswerResults());return '<div class="gradebook-filters"><label>Tìm học sinh<input id="gradebookSearch" type="search" placeholder="Nhập tên học sinh"></label><label>Lọc khối<select id="gradebookGrade"><option value="">Tất cả khối</option><option>Lớp 10</option><option>Lớp 11</option><option>Lớp 12</option></select></label><label>Lọc lớp<select id="gradebookClass"><option value="">Tất cả lớp</option>'+classNames.map(name=>'<option value="'+escapeHtml(name)+'">'+escapeHtml(name)+'</option>').join("")+'</select></label><label>Lọc chủ đề<select id="gradebookTopic"><option value="">Tất cả chủ đề</option>'+topicNames.map(name=>'<option value="'+escapeHtml(name)+'">'+escapeHtml(name)+'</option>').join("")+'</select></label></div><div class="gradebook-period-summary"><b>So sánh '+comparison.days+' ngày gần nhất với '+comparison.days+' ngày trước đó:</b> '+(comparison.hasComparison?('Hiện tại '+comparison.current.averagePercent+'% ('+comparison.current.count+' lượt), giai đoạn trước '+comparison.previous.averagePercent+'% ('+comparison.previous.count+' lượt). <strong>'+((comparison.difference>0?'+':'')+comparison.difference)+' điểm phần trăm</strong>.'):'Chưa đủ dữ liệu ở cả hai giai đoạn để so sánh.')+'</div>';})() )+'+(book.length?'<div class="gradebook-table-wrap"><table class="gradebook-table"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Trạng thái</th><th>Số bài</th><th>Điểm TB</th><th>Cao nhất</th><th>Lần gần nhất</th></tr></thead><tbody>'+book.map((row,index)=>{const profile=buildStudentAcademicProfile(readAnswerResults(),row.studentName,row.className,row.rosterStudentId,readStudentRoster());return '<tr class="gradebook-student-row" data-grade="'+escapeHtml(row.grade)+'" data-class="'+escapeHtml(row.className)+'" data-topics="'+escapeHtml((row.topics||[]).join("|"))+'"><td>'+escapeHtml(row.studentName)+'</td><td>'+escapeHtml(row.className)+'</td><td>'+(row.count?(row.registered?'Đã đăng ký':'Chưa có trong danh sách'):'Chưa có bài chấm')+'</td><td>'+row.count+'</td><td>'+(row.count?'<strong>'+row.averageScore+'/10</strong> <small>('+row.averagePercent+'%)</small>':'—')+'</td><td>'+(row.count?row.bestPercent+'%':'—')+'</td><td>'+escapeHtml(row.latestAt?new Date(row.latestAt).toLocaleDateString("vi-VN"):"—")+'</td></tr><tr class="student-profile-detail gradebook-detail-row" data-grade="'+escapeHtml(row.grade)+'" data-class="'+escapeHtml(row.className)+'" data-topics="'+escapeHtml((row.topics||[]).join("|"))+'"><td colspan="7"><details><summary>Hồ sơ học tập · '+profile.attempts+' lượt kiểm tra</summary><div class="student-profile-content">'+(profile.attempts?'<div class="student-profile-metrics"><b>Điểm trung bình '+profile.averagePercent+'%</b><span>Gần nhất: '+escapeHtml(profile.latestAt?new Date(profile.latestAt).toLocaleString("vi-VN"):"—")+'</span></div><div class="student-profile-history">'+profile.history.slice().reverse().map(item=>'<article><span><b>'+escapeHtml(item.assignmentTitle)+'</b><small>'+escapeHtml(item.createdAt?new Date(item.createdAt).toLocaleString("vi-VN"):"Không rõ ngày")+' · Mã '+escapeHtml(item.versionCode||"—")+'</small></span><strong>'+item.score+'/10 · '+item.percent+'% ('+item.correct+'/'+item.total+')</strong></article>').join("")+'</div><div class="student-profile-subjects"><b>Tổng hợp theo bài</b>'+profile.subjects.map(item=>'<span>'+escapeHtml(item.title)+': '+item.averagePercent+'% TB · '+item.count+' lượt</span>').join("")+'</div><div class="student-profile-subjects"><b>Tiến bộ theo chủ đề</b>'+profile.topics.map(item=>'<div class="student-topic-progress"><span>'+escapeHtml(item.title)+' · '+item.averagePercent+'% ('+item.count+' lượt)</span><div class="student-topic-track"><i style="width:'+item.averagePercent+'%" aria-hidden="true"></i></div><small>Cao nhất '+item.bestPercent+'%</small></div>').join("")+'</div><button type="button" class="secondary student-profile-export" data-export-student="'+escapeHtml(row.studentName)+'" data-export-class="'+escapeHtml(row.className)+'" data-export-student-id="'+escapeHtml(row.rosterStudentId||"")+'">Xuất báo cáo học sinh CSV</button>':'<p class="exam-muted">Học sinh chưa có kết quả kiểm tra được lưu trên trình duyệt này.</p>')+'</div></details></td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty-state">Chưa có kết quả chấm bài để tổng hợp. Khi chấm hoặc nhập CSV, sổ điểm sẽ tự cập nhật.</div>')+'</section>'; })():''}
    ${!selected?(() => { const classes=buildTeacherInsights(readAnswerResults(),readStudentRoster()).classes; return '<section class="panel teacher-report-tools"><div class="panel-title"><div><p class="eyebrow">BÁO CÁO GIÁO VIÊN</p><h2>In báo cáo và xuất dữ liệu</h2></div><span class="tag">A4 · CSV</span></div><p class="exam-muted">Chọn phạm vi theo khối hoặc lớp. Báo cáo A4 gồm thống kê lớp, kết quả từng học sinh và các tín hiệu cần rà soát.</p><div class="teacher-report-actions"><label>Phạm vi báo cáo<select id="teacherReportScope"><option value="all">Toàn bộ danh sách</option><option value="Lớp 10">Khối 10</option><option value="Lớp 11">Khối 11</option><option value="Lớp 12">Khối 12</option>'+classes.map(row=>'<option value="'+escapeHtml(row.className)+'">Lớp '+escapeHtml(row.className)+'</option>').join("")+'</select></label><button type="button" class="primary" id="printTeacherReport">In báo cáo A4 / Lưu PDF</button><button type="button" class="secondary" id="exportTeacherReportCSV">Xuất báo cáo CSV</button></div><p class="exam-muted" id="teacherReportStatus" aria-live="polite"></p></section>'; })():''}
    ${!selected?(() => { const insights=buildTeacherInsights(readAnswerResults(),readStudentRoster()); const maxAttempts=Math.max(1,...insights.trend.map(day=>day.attempts)); return '<section class="panel teacher-insights"><div class="panel-title"><div><p class="eyebrow">PHÂN TÍCH TIẾN ĐỘ</p><h2>Diễn biến kết quả và cảnh báo</h2></div><span class="tag">'+insights.totalAttempts+' lượt chấm</span></div><p class="exam-muted">Biểu đồ thể hiện điểm trung bình và số lượt chấm theo ngày trong '+insights.trend.length+' ngày gần nhất có dữ liệu. Cảnh báo chỉ là tín hiệu hỗ trợ giáo viên rà soát, không phải kết luận về năng lực học sinh.</p><div class="teacher-trend-chart" role="img" aria-label="Biểu đồ điểm trung bình theo ngày"><div class="teacher-trend-y"><span>100%</span><span>50%</span><span>0%</span></div><div class="teacher-trend-bars">'+insights.trend.map(day=>'<div class="teacher-trend-day" title="'+day.date+': '+day.average+'%, '+day.attempts+' lượt"><div class="teacher-trend-bar" style="height:'+day.average+'%" aria-hidden="true"></div><small>'+day.date.slice(5)+'</small><b>'+day.average+'%</b><em>'+day.attempts+' lượt</em></div>').join("")+'</div></div><div class="teacher-insight-summary"><span><b>'+insights.studentsWithResults+'</b> học sinh có kết quả</span><span><b>'+insights.students+'</b> học sinh trong phạm vi tổng hợp</span><span><b>'+insights.alerts.length+'</b> tín hiệu cần rà soát</span></div><div class="teacher-alerts"><h3>Cảnh báo học tập</h3>'+(insights.alerts.length?insights.alerts.map(alert=>'<article class="teacher-alert teacher-alert-'+alert.type+'"><span><b>'+escapeHtml(alert.studentName)+'</b><small>'+escapeHtml(alert.className)+'</small></span><strong>'+escapeHtml(alert.message)+'</strong></article>').join(""):'<p class="exam-muted">Chưa phát hiện tín hiệu theo các ngưỡng đang áp dụng.</p>')+'</div><div class="teacher-class-stats"><h3>Thống kê theo lớp</h3>'+(insights.classes.length?'<div class="gradebook-table-wrap"><table class="gradebook-table"><thead><tr><th>Lớp</th><th>Sĩ số đã nhập</th><th>Có kết quả</th><th>Độ phủ</th><th>Lượt chấm</th><th>Điểm TB</th></tr></thead><tbody>'+insights.classes.map(row=>'<tr><td>'+escapeHtml(row.className)+'</td><td>'+row.students+'</td><td>'+row.withResults+'</td><td>'+row.coveragePercent+'%</td><td>'+row.attempts+'</td><td>'+(row.attempts?row.averagePercent+'%':'—')+'</td></tr>').join("")+'</tbody></table></div>':'<p class="exam-muted">Chưa có danh sách học sinh hoặc kết quả để thống kê theo lớp.</p>')+'</div></section>'; })():''}
    <section class="panel exam-builder">
      <div class="panel-title"><div><p class="eyebrow">TẠO BẢN NHÁP</p><h2>${editing?"Chỉnh sửa bản nháp":"Thông tin bài kiểm tra"}</h2></div><span class="tag">NGÂN HÀNG ${all.length} CÂU</span></div>
      <form id="assignmentForm" class="exam-form teacher-form">
        <label>Tên bài kiểm tra<input id="assignmentTitle" required maxlength="100" value="${escapeHtml(editing?.title||"")}" placeholder="Ví dụ: Kiểm tra chương Tế bào"></label>
        <label>Lớp học<input id="assignmentClass" required maxlength="40" value="${escapeHtml(editing?.className||"")}" placeholder="Ví dụ: 10A1"></label>
        <fieldset class="assignment-recipient-picker"><legend>Học sinh được giao (không bắt buộc)</legend><p class="exam-muted">Chọn học sinh trong lớp để ghi nhận người nhận bài. Nếu không chọn, bài được áp dụng cho cả lớp.</p><div id="assignmentRecipients"></div></fieldset>
        <label>Khối lớp<select id="assignmentGrade">${grades.map(g=>`<option ${g===grade?"selected":""}>${g}</option>`).join("")}</select></label>
        <label>Chủ đề<select id="assignmentTopic"><option>Tất cả chủ đề</option>${topics.map(t=>`<option ${editing?.topic===t?"selected":""}>${escapeHtml(t)}</option>`).join("")}</select></label>
        <label>Số câu<select id="assignmentCount"></select></label>
        <label>Ma trận đề<select id="assignmentMatrix"><option value="random">Ngẫu nhiên theo ngân hàng</option><option value="cognitive">Nhận biết 20% · Thông hiểu 30% · Vận dụng 30% · Vận dụng cao 20%</option></select></label>
        <label>Thời gian<select id="assignmentDuration">${[10,15,20,30,45,60].map(n=>`<option value="${n}" ${n===(editing?.duration||20)?"selected":""}>${n} phút</option>`).join("")}</select></label>
        <label>Hạn hoàn thành (không bắt buộc)<input id="assignmentDue" type="datetime-local" value="${editing?.dueAt?escapeHtml(new Date(new Date(editing.dueAt).getTime()-new Date(editing.dueAt).getTimezoneOffset()*60000).toISOString().slice(0,16)):""}"></label>
        <div class="exam-form-actions"><span id="assignmentPoolCount"></span><div class="assignment-edit-actions">${editing?'<button class="secondary" type="button" id="cancelAssignmentEdit">Hủy sửa</button>':""}<button class="primary" type="submit">${editing?"Cập nhật bản nháp":"Lưu bản nháp →"}</button></div></div>
      </form>
    </section>


    <section class="panel teacher-question-bank">
      <div class="panel-title"><div><p class="eyebrow">KHO CÂU HỎI</p><h2>Quản lý ngân hàng câu hỏi</h2></div><span class="tag">${all.length} câu</span></div>
      <p class="exam-muted">Tìm kiếm, lọc theo khối, chủ đề, mức nhận thức và độ khó; xem đáp án và cập nhật phân loại. Câu hỏi tự thêm được lưu trên trình duyệt; câu hỏi gốc chỉ xem, không sửa trực tiếp.</p>
      <section id="questionQualityStats" class="question-quality-stats" aria-live="polite"></section>
      <section id="questionAudit" class="question-audit" aria-live="polite"></section>
      <div class="question-bank-toolbar">
        <label>Tìm kiếm<input id="bankSearch" type="search" placeholder="Từ khóa câu hỏi hoặc chủ đề"></label>
        <label>Khối lớp<select id="bankGrade"><option value="">Tất cả khối</option>${grades.map(g=>'<option>'+g+'</option>').join("")}</select></label>
        <label>Chủ đề<select id="bankTopic"><option value="">Tất cả chủ đề</option>${[...new Set(all.map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi")).map(t=>'<option>'+escapeHtml(t)+'</option>').join("")}</select></label>
        <label>Mức nhận thức<select id="bankLevel"><option value="">Tất cả mức</option>${LEVELS.map(x=>'<option>'+x+'</option>').join("")}</select></label>
        <label>Độ khó<select id="bankDifficulty"><option value="">Tất cả độ khó</option>${DIFFICULTIES.map(x=>'<option>'+x+'</option>').join("")}</select></label>
      </div>
      <p id="bankCount" class="exam-muted" aria-live="polite"></p><div id="bankList" class="question-bank-list"></div>
      <section class="question-import-box" aria-labelledby="questionImportTitle">
        <div><h3 id="questionImportTitle">Nhập ngân hàng câu hỏi hàng loạt</h3><p class="exam-muted">Tải mẫu CSV, điền dữ liệu rồi chọn tệp để kiểm tra. Có thể xuất toàn bộ ngân hàng để sao lưu hoặc chỉnh sửa. File xuất có đáp án và giải thích, chỉ dành cho giáo viên.</p></div>
        <div class="question-import-actions"><button type="button" class="secondary" id="downloadQuestionTemplate">Tải file mẫu CSV</button><button type="button" class="secondary" id="exportQuestionBankCSV">Xuất ngân hàng CSV</button><label class="secondary import-file-label" for="questionCSVFile">Chọn tệp CSV</label><input id="questionCSVFile" type="file" accept=".csv,text/csv"></div>
        <div id="questionImportPreview" class="question-import-preview" aria-live="polite">Chưa chọn tệp.</div>
        <button type="button" class="primary" id="confirmQuestionImport" disabled>Nhập câu hỏi hợp lệ vào ngân hàng</button>
      </section>
      <form id="customQuestionForm" class="custom-question-form">
        <h3>${editingQuestion?"Chỉnh sửa câu hỏi tự thêm":"Thêm câu hỏi mới"}</h3>
        <div class="custom-question-grid">
          <label>Khối lớp<select id="customGrade">${grades.map(g=>'<option '+(g===(editingQuestion?.grade||"Lớp 10")?"selected":"")+'>'+g+'</option>').join("")}</select></label>
          <label>Chủ đề<input id="customTopic" maxlength="80" required value="${escapeHtml(editingQuestion?.topic||"")}" placeholder="Ví dụ: Cấu trúc tế bào"></label>
          <label class="custom-question-wide">Nội dung câu hỏi<textarea id="customStem" maxlength="500" required>${escapeHtml(editingQuestion?.question||"")}</textarea></label>
          ${[0,1,2,3].map(i=>'<label>Phương án '+String.fromCharCode(65+i)+'<input id="customOption'+i+'" maxlength="250" required value="'+escapeHtml(editingQuestion?.options?.[i]||"")+'"></label>').join("")}
          <label>Độ khó<select id="customDifficulty">${DIFFICULTIES.map(x=>`<option ${x===(editingQuestion?.difficulty||"Trung bình")?"selected":""}>${x}</option>`).join("")}</select></label>
          <label>Mức nhận thức<select id="customCognitive">${LEVELS.map(x=>`<option ${x===(editingQuestion?.cognitiveLevel||"Nhận biết")?"selected":""}>${x}</option>`).join("")}</select></label>
          <label>Đáp án<select id="customCorrect">${[0,1,2,3].map(i=>'<option value="'+i+'" '+(i===(editingQuestion?.correctIndex??0)?"selected":"")+'>'+String.fromCharCode(65+i)+'</option>').join("")}</select></label>
          <label class="custom-question-wide">Giải thích<textarea id="customExplanation" maxlength="500">${escapeHtml(editingQuestion?.explanation||"")}</textarea></label>
        </div>
        <div class="assignment-edit-actions">${editingQuestion?'<button class="secondary" type="button" id="cancelQuestionEdit">Hủy sửa</button>':""}<button class="primary" type="submit">${editingQuestion?"Cập nhật câu hỏi":"Thêm vào ngân hàng"}</button></div>
      </form>
    </section>
    <section class="panel teacher-report">
      <div class="panel-title"><div><p class="eyebrow">TỔNG HỢP TRÊN THIẾT BỊ</p><h2>Báo cáo hoạt động học tập</h2></div><button class="secondary" type="button" id="exportTeacherReport" ${reportRows.length?"":"disabled"}>Xuất báo cáo CSV</button></div>
      <p class="exam-muted">Dữ liệu lấy từ lịch sử học tập đang lưu trên trình duyệt này, tối đa 50 lượt gần nhất; không đại diện cho toàn bộ lớp và không được đồng bộ từ thiết bị học sinh.</p>
      <div class="teacher-report-stats"><article><b>${progress.attempts}</b><small>Lượt học đã lưu</small></article><article><b>${progress.average}%</b><small>Điểm trung bình</small></article><article><b>${progress.unlockedBadges}/${progress.badges.length}</b><small>Huy hiệu đạt được</small></article></div>
      <div class="teacher-grade-report">${grades.map(g=>{const stat=progress.gradeStats[g]||{attempts:0,average:0};return `<div><span>${g}</span><b>${stat.attempts} lượt</b><strong>${stat.average}%</strong></div>`;}).join("")}</div>
      ${reportRows.length?`<div class="teacher-report-recent"><b>Hoạt động gần đây</b>${reportRows.slice(0,5).map(row=>`<div><span>${escapeHtml(row.title)}</span><small>${escapeHtml(row.grade)} · ${escapeHtml(new Date(row.date).toLocaleString("vi-VN"))}</small><strong>${Number(row.percent)||0}%</strong></div>`).join("")}</div>`:'<p class="exam-muted">Chưa có kết quả học tập nào trên trình duyệt này.</p>'}
    </section>
    <section class="panel exam-history">
      <div class="panel-title"><div><p class="eyebrow">QUẢN LÝ NỘI BỘ</p><h2>Bài kiểm tra đã soạn</h2></div><span class="tag">${assignments.length} bản nháp</span></div>
      ${assignments.length?`<div class="assignment-list">${assignments.map(item=>`
        <article class="assignment-row">
          <div class="assignment-main"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.className)} · ${escapeHtml(item.grade)} · ${item.questions.length} câu · ${item.duration} phút · ${Array.isArray(item.assignedStudentIds)&&item.assignedStudentIds.length?item.assignedStudentIds.length+" học sinh được chọn":"Cả lớp"}</small><small>${item.dueAt?"Hạn: "+escapeHtml(new Date(item.dueAt).toLocaleString("vi-VN")):"Chưa đặt hạn"} · Tạo lúc ${escapeHtml(new Date(item.createdAt).toLocaleString("vi-VN"))}</small><small class="assignment-status">${item.status==="published"?"Đã đánh dấu giao bài (theo dõi nội bộ)":"Bản nháp"}</small></div>
          <div class="assignment-actions"><button class="secondary" data-toggle-assignment="${escapeHtml(item.id)}">${item.status==="published"?"Thu hồi về bản nháp":"Đánh dấu đã giao"}</button><button class="secondary" data-preview="${escapeHtml(item.id)}">Xem đề</button><button class="secondary" data-edit="${escapeHtml(item.id)}">Sửa</button><button class="secondary" data-export="${escapeHtml(item.id)}">Lưu JSON</button><button class="danger-button" data-delete="${escapeHtml(item.id)}" aria-label="Xóa bài kiểm tra">×</button></div>
        </article>`).join("")}</div>`:'<p class="exam-muted">Chưa có bản nháp nào. Tạo bản nháp đầu tiên ở biểu mẫu phía trên.</p>'}
    </section>
    ${selected?`<section class="panel assignment-preview"><div class="panel-title"><div><p class="eyebrow">XEM TRƯỚC CHO GIÁO VIÊN</p><h2>${escapeHtml(selected.title)}</h2></div><div class="assignment-print-actions"><button class="secondary" type="button" id="printStudentPaper">In đề học sinh</button><button class="secondary" type="button" id="printTeacherKey">In đáp án giáo viên</button><button class="secondary" type="button" id="printExamVersions">Tạo và in 4 mã đề A–D</button><button class="secondary" type="button" id="printVersionKeys">In bảng đáp án A–D</button><button class="secondary" type="button" id="printAnswerSheets">In phiếu trả lời A–D</button><button class="secondary" id="closeAssignmentPreview">Đóng</button></div></div><p class="exam-muted">${escapeHtml(selected.className)} · ${escapeHtml(selected.grade)} · ${selected.questions.length} câu · ${selected.duration} phút · ${selected.matrix?.type==="cognitive"?"Có áp dụng ma trận nhận thức":"Đề ngẫu nhiên"}</p>${selected.matrix?.distribution?`<p class="exam-muted">Ma trận: ${selected.matrix.distribution.map(row=>escapeHtml(row.level)+" "+row.count+" câu").join(" · ")}</p>`:""}${(()=>{const roster=readStudentRoster().filter(row=>row.grade===selected.grade&&row.className===selected.className),ids=Array.isArray(selected.assignedStudentIds)&&selected.assignedStudentIds.length?new Set(selected.assignedStudentIds):null,recipients=ids?roster.filter(row=>ids.has(row.id)):roster,results=readAnswerResults().filter(row=>row.assignmentId===selected.id),done=new Set(results.map(row=>row.studentId).filter(Boolean));return '<section class="assignment-recipient-status"><h3>Theo dõi học sinh được giao</h3><p class="exam-muted">'+recipients.length+' học sinh trong phạm vi giao bài · '+recipients.filter(row=>done.has(row.id)).length+' học sinh đã có kết quả chấm. Chỉ tính kết quả gắn đúng mã bài và mã học sinh.</p><div class="gradebook-filters"><label>Lọc tiến độ<select id="assignmentProgressFilter"><option value="all">Tất cả</option><option value="done">Đã có kết quả chấm</option><option value="pending">Chưa có kết quả chấm</option></select></label><button type="button" class="secondary" id="exportAssignmentProgress" '+(recipients.length?'':'disabled')+'>Xuất tiến độ CSV</button></div>'+(recipients.length?'<div class="assignment-recipient-status-list">'+recipients.map(row=>'<div class="assignment-recipient-status-row" data-progress-status="'+(done.has(row.id)?'done':'pending')+'"><span>'+escapeHtml(row.name)+' <small>'+escapeHtml(row.id)+'</small></span><strong class="'+(done.has(row.id)?'is-complete':'is-pending')+'">'+(done.has(row.id)?'Đã có kết quả chấm':'Chưa có kết quả chấm')+'</strong></div>').join('')+'</div>':'<p class="exam-muted">Chưa có học sinh trong danh sách lớp để đối chiếu.</p>')+'</section>';})()}
    <div class="assignment-question-list">${selected.questions.map((q,i)=>`<article><b>Câu ${i+1}. ${escapeHtml(q.question)}</b><ol type="A">${q.options.map(option=>`<li>${escapeHtml(option)}</li>`).join("")}</ol><p><strong>Đáp án:</strong> ${String.fromCharCode(65+q.correctIndex)}. ${escapeHtml(q.options[q.correctIndex])}</p><small>${escapeHtml(q.explanation||"Chưa có giải thích.")}</small></article>`).join("")}</div><p class="notice"><span>⚠</span><span>File JSON xuất ra có chứa đáp án và giải thích. Chỉ lưu trữ hoặc chuyển cho giáo viên; không gửi nguyên file này cho học sinh.</span></p></section>`:""}
    ${selected?`<section class="panel answer-grading-panel"><div class="panel-title"><div><p class="eyebrow">CHẤM BÀI</p><h2>Nhập đáp án và chấm tự động</h2></div><div class="answer-report-actions"><button class="secondary" type="button" id="downloadAnswerTemplate">Tải mẫu CSV</button><button class="secondary" type="button" id="exportAnswerResults">Xuất kết quả CSV</button></div></div><p class="exam-muted">Nhập dãy đáp án theo thứ tự câu (A B C D; dùng X hoặc - cho câu bỏ trống), hoặc nhập CSV với cột hoten, lop, made, dapan. Chấm theo đáp án đúng của từng mã đề A–D.</p><form id="answerGradingForm" class="answer-grading-form"><label>Họ và tên<input id="gradingStudentName" maxlength="80" required></label><label>Lớp<input id="gradingClassName" maxlength="40" required></label><label>Mã đề<select id="gradingVersion"><option>A</option><option>B</option><option>C</option><option>D</option></select></label><label class="grading-answers">Dãy đáp án<textarea id="gradingAnswers" rows="2" required></textarea></label><button class="primary" type="submit">Chấm và lưu kết quả</button><label class="grading-import">Nhập CSV nhiều học sinh<input id="answerCSVFile" type="file" accept=".csv,text/csv"></label></form><div id="answerGradingStatus" class="answer-grading-status" aria-live="polite"></div><label class="answer-class-filter">Lọc kết quả theo lớp<select id="answerClassFilter"><option value="">Tất cả lớp</option></select></label><div id="answerGradingSummary"></div><div id="answerGradingRows" class="answer-grading-rows"></div></section>`:""}
    <footer>© ${new Date().getFullYear()} Học Vui Sinh Học PRO • Công cụ soạn bài bản thử nghiệm</footer>`;

  const rosterForm=root.querySelector("#studentRosterForm"),rosterStatus=root.querySelector("#rosterStatus");
  const rosterSearch=root.querySelector("#rosterSearch"),rosterSearchCount=root.querySelector("#rosterSearchCount"),rosterGradeFilter=root.querySelector("#rosterGradeFilter"),rosterClassFilter=root.querySelector("#rosterClassFilter");
  const applyRosterSearch=()=>{const query=(rosterSearch?.value||"").trim().normalize("NFKC").toLocaleLowerCase("vi"),gradeFilter=rosterGradeFilter?.value||"",classFilter=rosterClassFilter?.value||"";let visible=0;root.querySelectorAll("[data-roster-row]").forEach(row=>{const match=(!query||row.dataset.search.includes(query))&&(!gradeFilter||row.dataset.grade===gradeFilter)&&(!classFilter||row.dataset.class===classFilter);row.hidden=!match;if(match)visible+=1;});if(rosterSearchCount)rosterSearchCount.textContent=visible+" / "+readStudentRoster().length+" học sinh phù hợp";};
  rosterSearch?.addEventListener("input",applyRosterSearch);rosterGradeFilter?.addEventListener("change",applyRosterSearch);rosterClassFilter?.addEventListener("change",applyRosterSearch);
  if(rosterForm)rosterForm.addEventListener("submit",event=>{
    event.preventDefault();
    const result=addRosterStudent({name:root.querySelector("#rosterStudentName").value,className:root.querySelector("#rosterClassName").value,grade:root.querySelector("#rosterGrade").value});
    if(!result.ok){rosterStatus.textContent=result.error;return;}
    renderTeacherAssignments(root);
  });
  root.querySelectorAll("[data-edit-student]").forEach(button=>button.addEventListener("click",()=>renderTeacherAssignments(root,null,null,null,button.dataset.editStudent)));
  const editStudentForm=root.querySelector("#editStudentForm");
  if(editStudentForm)editStudentForm.addEventListener("submit",event=>{
    event.preventDefault();
    const student=readStudentRoster().find(row=>row.id===studentEditId);
    if(!student){if(rosterStatus)rosterStatus.textContent="Không tìm thấy hồ sơ học sinh.";return;}
    const nextName=root.querySelector("#editStudentName").value.trim();
    const nextClass=root.querySelector("#editStudentClass").value.trim();
    const nextGrade=root.querySelector("#editStudentGrade").value;
    const results=readAnswerResults();
    const legacyMatches=results.some(row=>!row.studentId&&row.studentName===student.name&&row.className===student.className);
    const migrated=results.map(row=>row.studentId===student.id?{...row,studentName:nextName,className:nextClass,grade:nextGrade}:row);
    if(!writeAnswerResults(migrated)){if(rosterStatus)rosterStatus.textContent="Không thể cập nhật liên kết kết quả; hồ sơ chưa thay đổi.";return;}
    const result=updateRosterStudent(student.id,{name:nextName,className:nextClass,grade:nextGrade});
    if(!result.ok){writeAnswerResults(results);if(rosterStatus)rosterStatus.textContent=result.error;return;}
    renderTeacherAssignments(root);
    const status=root.querySelector("#rosterStatus");
    if(status)status.textContent="Đã cập nhật hồ sơ. Mã học sinh và lịch sử điểm theo mã được giữ nguyên."+(legacyMatches?" Một số kết quả cũ thiếu mã học sinh được giữ riêng để tránh gán nhầm.":"");
  });
  const cancelStudentEdit=root.querySelector("#cancelStudentEdit");
  if(cancelStudentEdit)cancelStudentEdit.addEventListener("click",()=>renderTeacherAssignments(root));
  root.querySelectorAll("[data-delete-student]").forEach(button=>button.addEventListener("click",()=>{
    if(!confirm("Xóa học sinh khỏi danh sách quản lý? Kết quả đã chấm vẫn được giữ nguyên."))return;
    if(deleteRosterStudent(button.dataset.deleteStudent))renderTeacherAssignments(root);
    else if(rosterStatus)rosterStatus.textContent="Không thể xóa học sinh.";
  }));
  const rosterFile=root.querySelector("#rosterCSVFile");
  if(rosterFile)rosterFile.addEventListener("change",async()=>{
    const file=rosterFile.files?.[0];if(!file)return;
    if(file.size>1024*1024){rosterStatus.textContent="Tệp CSV vượt quá 1 MB.";rosterFile.value="";return;}
    let parsed;
    try{parsed=parseRosterCSV(await file.text());}catch{rosterStatus.textContent="Không thể đọc tệp CSV.";return;}
    if(parsed.errors.length&&!parsed.students.length){rosterStatus.textContent=parsed.errors.join(" ");return;}
    const preview=previewRosterImport(parsed.students).map(row=>({...row,student:row.student}));
    const eligible=preview.filter(row=>!row.duplicate);
    rosterStatus.innerHTML='<div class="roster-import-preview"><p><strong>Xem trước danh sách nhập</strong></p><p>'+preview.length+' hợp lệ · '+eligible.length+' có thể nhập · '+(preview.length-eligible.length)+' trùng trong tệp hoặc danh sách hiện tại · '+parsed.errors.length+' bản ghi lỗi.</p><div class="roster-import-preview-list">'+preview.map(row=>'<label><input type="checkbox" data-roster-import="'+row.index+'" '+(row.duplicate?'disabled':'checked')+'><span>'+escapeHtml(row.student.name)+' · '+escapeHtml(row.student.className)+' · '+escapeHtml(row.student.grade)+(row.duplicate?' — Trùng':'')+'</span></label>').join('')+'</div><button type="button" class="primary" id="confirmRosterImport" '+(eligible.length?'':'disabled')+'>Nhập các học sinh đã chọn</button><button type="button" class="secondary" id="cancelRosterImport">Hủy xem trước</button></div>';
    const confirm=root.querySelector("#confirmRosterImport");
    confirm?.addEventListener("click",()=>{
      const selected=[...root.querySelectorAll("[data-roster-import]:checked")].map(input=>preview[Number(input.dataset.rosterImport)]).filter(Boolean);
      let added=0,failed=0;
      for(const row of selected){const result=addRosterStudent(row.student);if(result.ok)added++;else failed++;}
      if(added)renderTeacherAssignments(root);
      const status=root.querySelector("#rosterStatus");
      if(status)status.textContent="Đã nhập "+added+" học sinh."+(failed?" "+failed+" bản ghi không thể lưu.":"")+(parsed.errors.length?" "+parsed.errors.length+" bản ghi lỗi đã bỏ qua.":"");
    });
    root.querySelector("#cancelRosterImport")?.addEventListener("click",()=>{rosterStatus.textContent="Đã hủy nhập CSV.";rosterFile.value="";});
    if(parsed.errors.length)rosterStatus.insertAdjacentHTML("beforeend",'<p class="exam-muted">'+parsed.errors.map(escapeHtml).join('<br>')+'</p>');
  });
  const rosterExport=root.querySelector("#exportStudentRoster");
  if(rosterExport)rosterExport.addEventListener("click",()=>{
    const rows=readStudentRoster(),cell=value=>{let text=String(value??"");if(/^[=+\\-@\\t\\r]/.test(text))text="\'"+text;return '"' + text.replace(/"/g,'""') + '"' ;};
    const csv="\\uFEFF"+[["hoten","lop","khoi"],...rows.map(row=>[row.name,row.className,row.grade])].map(row=>row.map(cell).join(",")).join("\\r\\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url;link.download="danh-sach-hoc-sinh.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });

  const gradebookFilters=["#gradebookSearch","#gradebookGrade","#gradebookClass","#gradebookTopic"].map(selector=>root.querySelector(selector)).filter(Boolean);
  const applyGradebookFilters=()=>{
    const criteria={query:root.querySelector("#gradebookSearch")?.value||"",grade:root.querySelector("#gradebookGrade")?.value||"",className:root.querySelector("#gradebookClass")?.value||"",topic:root.querySelector("#gradebookTopic")?.value||""};
    const visible=new Set(filterTeacherGradebookRows(buildTeacherGradebook(readAnswerResults(),readStudentRoster()),criteria).map(row=>row.className+"|"+row.studentName.normalize("NFKC").toLocaleLowerCase("vi")));
    root.querySelectorAll(".gradebook-student-row").forEach(row=>{
      const key=row.dataset.class+"|"+row.cells[0].textContent.normalize("NFKC").toLocaleLowerCase("vi");
      const show=visible.has(key);row.hidden=!show;
      const detail=row.nextElementSibling;if(detail?.classList.contains("gradebook-detail-row"))detail.hidden=!show;
    });
  };
  gradebookFilters.forEach(control=>control.addEventListener("input",applyGradebookFilters));
  gradebookFilters.forEach(control=>control.addEventListener("change",applyGradebookFilters));
  root.querySelectorAll("[data-export-student]").forEach(button=>button.addEventListener("click",()=>{
    const profile=buildStudentAcademicProfile(readAnswerResults(),button.dataset.exportStudent,button.dataset.exportClass,button.dataset.exportStudentId,readStudentRoster());
    const csv=buildStudentProgressCSV(profile);
    if(!csv)return;
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;
    const safeName=(profile.studentName+"-"+profile.className).normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase();
    link.download="tien-do-hoc-tap-"+(safeName||"hoc-sinh")+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }));
  const gradebookButton=root.querySelector("#exportTeacherGradebook");
  if(gradebookButton)gradebookButton.addEventListener("click",()=>{
    const rows=buildTeacherGradebook(readAnswerResults(),readStudentRoster());
    const cell=value=>{let text=String(value??"");if(/^[=+\\-@\\t\\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
    const data=[["Họ tên","Lớp","Khối","Trạng thái danh sách","Số bài","Điểm trung bình /10","Tỷ lệ trung bình %","Tỷ lệ cao nhất %","Lần gần nhất","Các bài kiểm tra"],...rows.map(row=>[row.studentName,row.className,row.grade,row.registered?"Đã đăng ký":"Chưa đăng ký",row.count,row.count?row.averageScore:"",row.count?row.averagePercent:"",row.count?row.bestPercent:"",row.latestAt,row.assignments.join("; ")])];
    const csv="\\uFEFF"+data.map(row=>row.map(cell).join(",")).join("\\r\\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;link.download="so-diem-tong-hop.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });

  const reportScope=root.querySelector("#teacherReportScope"),reportStatus=root.querySelector("#teacherReportStatus");
  const getReportData=()=>({rows:buildTeacherGradebook(readAnswerResults(),readStudentRoster()),insights:buildTeacherInsights(readAnswerResults(),readStudentRoster()),scope:reportScope?.value||"all"});
  const printReport=root.querySelector("#printTeacherReport");
  if(printReport)printReport.addEventListener("click",()=>{
    const data=getReportData(),popup=window.open("","_blank");
    if(!popup){if(reportStatus)reportStatus.textContent="Trình duyệt đã chặn cửa sổ in. Hãy cho phép cửa sổ bật lên để in hoặc lưu PDF.";return;}
    popup.document.open();popup.document.write(buildPrintableTeacherReport(data));popup.document.close();
    if(reportStatus)reportStatus.textContent="Đã mở báo cáo. Chọn máy in “Save as PDF” để lưu thành tệp PDF.";
  });
  const exportReport=root.querySelector("#exportTeacherReportCSV");
  if(exportReport)exportReport.addEventListener("click",()=>{
    const data=getReportData(),csv=buildTeacherReportCSV(data.rows,data.scope);
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;link.download="bao-cao-hoc-tap-"+(data.scope==="all"?"toan-bo":data.scope.toLowerCase().replace(/\s+/g,"-"))+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    if(reportStatus)reportStatus.textContent="Đã xuất "+data.rows.filter(row=>data.scope==="all"||row.grade===data.scope||row.className===data.scope).length+" học sinh.";
  });
  const gradeEl=root.querySelector("#assignmentGrade"),topicEl=root.querySelector("#assignmentTopic"),countEl=root.querySelector("#assignmentCount");
  function refreshOptions(){
    const pool=all.filter(q=>q.grade===gradeEl.value&&(topicEl.value==="Tất cả chủ đề"||q.topic===topicEl.value));
    const sizes=[5,10,15,20,30,40].filter(n=>n<pool.length);
    if(pool.length)sizes.push(pool.length);
    if(editing&&editing.questions?.length<=pool.length&&!sizes.includes(editing.questions.length))sizes.push(editing.questions.length);
    sizes.sort((a,b)=>a-b);
    const available=sizes.length?sizes:[pool.length];
    countEl.innerHTML=available.map((n,i)=>`<option value="${n}" ${n===(editing?.questions?.length||available[0])?"selected":i===0?"selected":""}>${n===pool.length?"Toàn bộ ("+n+" câu)":n+" câu"}</option>`).join("");
    countEl.disabled=!pool.length;
    root.querySelector("#assignmentPoolCount").textContent=pool.length?`${pool.length} câu phù hợp với lựa chọn`:"Chưa có câu hỏi phù hợp";
    root.querySelector("#assignmentForm button[type=submit]").disabled=!pool.length;
  }
  function refreshTopics(){
    const nextTopics=[...new Set(all.filter(q=>q.grade===gradeEl.value).map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi"));
    topicEl.innerHTML='<option>Tất cả chủ đề</option>'+nextTopics.map(t=>`<option>${escapeHtml(t)}</option>`).join("");
    refreshOptions();
  }
  const assignmentClassInput=root.querySelector("#assignmentClass"),recipientBox=root.querySelector("#assignmentRecipients");
  const renderAssignmentRecipients=()=>{
    if(!recipientBox)return;
    const className=assignmentClassInput.value.trim(),roster=readStudentRoster().filter(row=>row.className===className&&row.grade===gradeEl.value),prior=new Set(editing?.assignedStudentIds||[]);
    recipientBox.innerHTML=roster.length?roster.map(row=>'<label class="assignment-recipient"><input type="checkbox" data-assignment-student value="'+escapeHtml(row.id)+'" '+(prior.has(row.id)?"checked":"")+'><span>'+escapeHtml(row.name)+' <small>'+escapeHtml(row.id)+'</small></span></label>').join(""):'<p class="exam-muted">Chưa có học sinh trong lớp này. Bài sẽ được lưu cho cả lớp nếu không chọn cá nhân.</p>';
  };
  assignmentClassInput.addEventListener("change",renderAssignmentRecipients);
  gradeEl.addEventListener("change",()=>{refreshTopics();renderAssignmentRecipients();});
  topicEl.addEventListener("change",refreshOptions);refreshOptions();renderAssignmentRecipients();

  root.querySelector("#assignmentForm").addEventListener("submit",event=>{
    event.preventDefault();
    const title=root.querySelector("#assignmentTitle").value.trim(),className=root.querySelector("#assignmentClass").value.trim();
    const dueAt=root.querySelector("#assignmentDue").value;
    if(!title||!className)return;
    if(dueAt&&new Date(dueAt).getTime()<=Date.now()){window.alert("Hạn hoàn thành phải ở thời điểm trong tương lai.");return;}
    const pool=all.filter(q=>q.grade===gradeEl.value&&(topicEl.value==="Tất cả chủ đề"||q.topic===topicEl.value));
    const matrixMode=root.querySelector("#assignmentMatrix").value;
    const questions=matrixMode==="cognitive"?selectQuestionsByMatrix(pool,Number(countEl.value)):selectQuestions(pool,Number(countEl.value));
    if(matrixMode==="cognitive"&&questions.length<Number(countEl.value)){window.alert("Ma trận nhận thức chưa đủ câu đã phân loại. Hãy phân loại thêm câu hỏi hoặc chọn chế độ ngẫu nhiên.");return;}
    if(!questions.length)return;
    const existing=editing?readAssignments().find(item=>item.id===editing.id):null;
    const unchangedPool=existing&&existing.grade===gradeEl.value&&existing.topic===topicEl.value&&existing.questions.length===Number(countEl.value)&&(existing.matrix?.type||"random")===matrixMode;
    const chosen=unchangedPool?existing.questions:questions;
    const assignedStudentIds=[...root.querySelectorAll("[data-assignment-student]:checked")].map(input=>input.value);const assignment={id:existing?.id||makeId(),title,className,grade:gradeEl.value,topic:topicEl.value,duration:Number(root.querySelector("#assignmentDuration").value),dueAt:dueAt||null,assignedStudentIds,createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:existing?new Date().toISOString():null,status:"draft",questionIds:chosen.map(q=>q.id),matrix:matrixMode==="cognitive"?{type:"cognitive",distribution:LEVELS.map(level=>({level,count:chosen.filter(q=>q.cognitiveLevel===level).length}))}:null,questions:chosen.map(q=>({...q,options:[...q.options]}))};
    const next=existing?readAssignments().map(item=>item.id===existing.id?assignment:item):[assignment,...readAssignments()].slice(0,100);
    if(!writeAssignments(next)){window.alert("Không thể lưu bản nháp. Bộ nhớ trình duyệt có thể đã đầy.");return;}
    renderTeacherAssignments(root,assignment.id);
  });



  const bankList=root.querySelector("#bankList"),bankSearch=root.querySelector("#bankSearch"),bankGrade=root.querySelector("#bankGrade"),bankTopic=root.querySelector("#bankTopic"),bankLevel=root.querySelector("#bankLevel"),bankDifficulty=root.querySelector("#bankDifficulty");
  function renderQualityStats(){
    const countBy=(items,key,labels)=>labels.map(label=>({label,count:items.filter(q=>(q[key]||"Chưa phân loại")===label).length})).filter(row=>row.count>0);
    const gradeRows=countBy(all,"grade",grades);
    const levelRows=countBy(all,"cognitiveLevel",LEVELS.concat("Chưa phân loại"));
    const difficultyRows=countBy(all,"difficulty",DIFFICULTIES.concat("Chưa phân loại"));
    const topicCounts=new Map();
    all.forEach(q=>{const topic=q.topic||"Chưa có chủ đề";topicCounts.set(topic,(topicCounts.get(topic)||0)+1);});
    const topics=[...topicCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"vi"));
    const topicRows=topics.slice(0,8);
    if(topics.length>8)topicRows.push(["Các chủ đề khác",topics.slice(8).reduce((sum,row)=>sum+row[1],0)]);
    const classified=all.filter(q=>LEVELS.includes(q.cognitiveLevel)).length;
    const difficultyTagged=all.filter(q=>DIFFICULTIES.includes(q.difficulty)).length;
    const bars=(rows,total)=>rows.map(row=>'<div class="quality-row"><span>'+escapeHtml(row.label)+'</span><i><b style="width:'+Math.round(row.count/Math.max(total,1)*100)+'%"></b></i><strong>'+row.count+'</strong></div>').join("")||'<p class="exam-muted">Chưa có dữ liệu.</p>';
    root.querySelector("#questionQualityStats").innerHTML='<div class="quality-summary"><article><b>'+all.length+'</b><small>Tổng số câu</small></article><article><b>'+classified+'</b><small>Đã phân mức nhận thức</small></article><article><b>'+(all.length-classified)+'</b><small>Chưa phân mức</small></article><article><b>'+difficultyTagged+'</b><small>Đã xác định độ khó</small></article></div><div class="quality-breakdowns"><article><h3>Theo khối lớp</h3>'+bars(gradeRows,all.length)+'</article><article><h3>Theo mức nhận thức</h3>'+bars(levelRows,all.length)+'</article><article><h3>Theo độ khó</h3>'+bars(difficultyRows,all.length)+'</article><article><h3>Theo chủ đề · '+topics.length+' chủ đề</h3>'+bars(topicRows,all.length)+'</article></div><p class="exam-muted quality-note">Thống kê gồm câu hỏi gốc và câu tự thêm trên trình duyệt này. Phân loại do giáo viên lưu cục bộ; câu chưa được gán mức sẽ hiển thị ở nhóm “Chưa phân loại”.</p>';
  }
  renderQualityStats();
  function renderQuestionAudit(){
    const audit=auditQuestionBank(all);
    const rows=[["Thiếu giải thích",audit.missingExplanation.length],["Chưa phân loại mức nhận thức",audit.missingCognitiveLevel.length],["Chưa phân loại độ khó",audit.missingDifficulty.length],["Cấu trúc chưa hợp lệ",audit.invalidStructure.length],["Câu trùng lặp cần kiểm tra",audit.duplicateCount]];
    const issues=rows.filter(row=>row[1]>0);
    const duplicateDetails=audit.duplicateGroups.slice(0,3).map((group,index)=>"<li>Nhóm "+(index+1)+": "+group.map(escapeHtml).join(", ")+"</li>").join("");
    root.querySelector("#questionAudit").innerHTML="<div class=\"audit-heading\"><div><p class=\"eyebrow\">KIỂM SOÁT CHẤT LƯỢNG</p><h3>Rà soát ngân hàng câu hỏi</h3><p class=\"exam-muted\">Kiểm tra tự động cấu trúc, phân loại, giải thích và nội dung trùng trong ngân hàng hiện tại.</p></div><span class=\"audit-total\">"+issues.length+" nhóm cần chú ý</span></div>"+(issues.length?"<div class=\"audit-grid\">"+issues.map(row=>"<article><b>"+row[1]+"</b><small>"+row[0]+"</small></article>").join("")+"</div>":"<p class=\"audit-clean\">✓ Chưa phát hiện vấn đề trong các tiêu chí kiểm tra.</p>")+(duplicateDetails?"<details><summary>Xem nhóm câu có nội dung trùng</summary><ul>"+duplicateDetails+"</ul></details>":"")+"<p class=\"exam-muted quality-note\">Đây là gợi ý rà soát tự động, không thay thế việc thẩm định kiến thức chuyên môn. Câu hỏi gốc không bị tự động chỉnh sửa.</p>";
  }
  renderQuestionAudit();
  function renderBank(){
    const term=bankSearch.value.trim().toLocaleLowerCase("vi");
    const filtered=all.filter(q=>(!bankGrade.value||q.grade===bankGrade.value)&&(!bankTopic.value||q.topic===bankTopic.value)&&(!bankLevel.value||q.cognitiveLevel===bankLevel.value)&&(!bankDifficulty.value||q.difficulty===bankDifficulty.value)&&(!term||(q.question+" "+q.topic+" "+q.grade).toLocaleLowerCase("vi").includes(term)));
    root.querySelector("#bankCount").textContent="Hiển thị "+Math.min(filtered.length,80)+" / "+filtered.length+" câu phù hợp";
    bankList.innerHTML=filtered.slice(0,80).map(q=>'<article class="question-bank-item"><div><b>'+escapeHtml(q.question)+'</b><small>'+escapeHtml(q.grade)+' · '+escapeHtml(q.topic)+(q.id.startsWith("CUSTOM-")?' · Câu tự thêm':' · Câu hỏi gốc')+' · '+(q.cognitiveLevel||"Chưa phân loại")+' · '+(q.difficulty||"Chưa rõ độ khó")+'</small><div class="question-meta-editor"><select data-level-for="'+escapeHtml(q.id)+'" aria-label="Mức nhận thức"><option value="">Chưa phân loại</option>'+LEVELS.map(x=>'<option '+(q.cognitiveLevel===x?"selected":"")+' value="'+x+'">'+x+'</option>').join("")+'</select><select data-difficulty-for="'+escapeHtml(q.id)+'" aria-label="Độ khó"><option value="">Chưa phân loại</option>'+DIFFICULTIES.map(x=>'<option '+(q.difficulty===x?"selected":"")+' value="'+x+'">'+x+'</option>').join("")+'</select><button type="button" class="secondary" data-save-meta="'+escapeHtml(q.id)+'">Lưu phân loại</button></div></div><div class="question-bank-actions"><button type="button" class="secondary" data-question-preview="'+escapeHtml(q.id)+'">Xem đáp án</button>'+(q.id.startsWith("CUSTOM-")?'<button type="button" class="secondary" data-question-edit="'+escapeHtml(q.id)+'">Sửa</button>':'')+'</div></article>').join("")||'<p class="exam-muted">Không tìm thấy câu hỏi phù hợp.</p>';
    bankList.querySelectorAll("[data-question-preview]").forEach(button=>button.addEventListener("click",()=>{
      const q=all.find(item=>item.id===button.dataset.questionPreview);if(!q)return;
      let detail=root.querySelector("#questionDetail");if(!detail){detail=document.createElement("article");detail.id="questionDetail";detail.className="question-detail";bankList.prepend(detail);}
      detail.innerHTML='<b>'+escapeHtml(q.question)+'</b><ol type="A">'+q.options.map(option=>'<li>'+escapeHtml(option)+'</li>').join("")+'</ol><p><strong>Đáp án:</strong> '+String.fromCharCode(65+q.correctIndex)+'. '+escapeHtml(q.options[q.correctIndex])+'</p><p>'+escapeHtml(q.explanation||"Chưa có giải thích.")+'</p>';
    }));
    bankList.querySelectorAll("[data-question-edit]").forEach(button=>button.addEventListener("click",()=>renderTeacherAssignments(root,null,null,button.dataset.questionEdit)));
    bankList.querySelectorAll("[data-save-meta]").forEach(button=>button.addEventListener("click",()=>{
      const id=button.dataset.saveMeta,level=bankList.querySelector('[data-level-for="'+id+'"]').value,difficulty=bankList.querySelector('[data-difficulty-for="'+id+'"]').value;
      const meta=readQuestionMeta();meta[id]={cognitiveLevel:level||null,difficulty:difficulty||null};
      try{localStorage.setItem(META_STORAGE_KEY,JSON.stringify(meta));}catch{window.alert("Không thể lưu phân loại. Bộ nhớ trình duyệt có thể đã đầy.");return;}
      renderTeacherAssignments(root);
    }));
  }
  [bankSearch,bankGrade,bankTopic,bankLevel,bankDifficulty].forEach(el=>el.addEventListener(el===bankSearch?"input":"change",renderBank));renderBank();
  let pendingQuestionImport=null;
  const importPreview=root.querySelector("#questionImportPreview"),confirmImport=root.querySelector("#confirmQuestionImport"),csvInput=root.querySelector("#questionCSVFile");
  root.querySelector("#exportQuestionBankCSV").addEventListener("click",()=>{
    const fields=["grade","topic","question","optionA","optionB","optionC","optionD","correctAnswer","difficulty","cognitiveLevel","explanation"];
    const safe=value=>{let text=String(value??"");if(["=","+","@","-","\\t","\\r"].includes(text[0]))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
    const rows=[fields,...all.map(q=>[q.grade,q.topic,q.question,...q.options,String.fromCharCode(65+q.correctIndex),q.difficulty||"",q.cognitiveLevel||"",q.explanation||""])];
    const csv="\\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\\r\\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;link.download="ngan-hang-cau-hoi-sinh-hoc.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  root.querySelector("#downloadQuestionTemplate").addEventListener("click",()=>{
    const header=["grade","topic","question","optionA","optionB","optionC","optionD","correctAnswer","difficulty","cognitiveLevel","explanation"];
    const example=["10","Cấu trúc tế bào","Bào quan nào tham gia tổng hợp protein?","Ribosome","Lysosome","Không bào","Lục lạp","A","Trung bình","Thông hiểu","Ribosome là nơi tổng hợp protein."];
    const csv="\\uFEFF"+[header,example].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(",")).join("\\r\\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;link.download="mau-ngan-hang-cau-hoi-sinh-hoc.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  csvInput.addEventListener("change",async()=>{
    pendingQuestionImport=null;confirmImport.disabled=true;
    const file=csvInput.files?.[0];if(!file){importPreview.textContent="Chưa chọn tệp.";return;}
    if(file.size>2*1024*1024){importPreview.textContent="Tệp vượt quá 2 MB. Vui lòng chia nhỏ dữ liệu.";return;}
    try{
      const result=parseQuestionCSV(await file.text(),all);
      pendingQuestionImport=result;
      const room=Math.max(0,300-readCustomQuestions().length);
      const accepted=result.records.slice(0,room);
      const overflow=result.records.length-accepted.length;
      pendingQuestionImport.records=accepted;
      importPreview.innerHTML='<strong>'+result.total+' dòng dữ liệu</strong><p>'+accepted.length+' câu hợp lệ để nhập · '+result.duplicates+' câu trùng được bỏ qua · '+result.errors.length+' dòng lỗi'+(overflow?' · '+overflow+' câu vượt giới hạn 300 câu tự thêm':'')+'</p>'+(result.errors.length?'<ul>'+result.errors.slice(0,8).map(error=>'<li>'+escapeHtml(error)+'</li>').join("")+'</ul>':"")+(result.errors.length>8?'<small>Còn '+(result.errors.length-8)+' dòng lỗi khác.</small>':"");
      confirmImport.disabled=!accepted.length;
    }catch(error){importPreview.textContent=error.message||"Không thể đọc tệp CSV.";pendingQuestionImport=null;}
  });
  confirmImport.addEventListener("click",()=>{
    if(!pendingQuestionImport?.records?.length)return;
    const saved=readCustomQuestions(),next=[...pendingQuestionImport.records,...saved].slice(0,300);
    try{localStorage.setItem(QUESTION_STORAGE_KEY,JSON.stringify(next));}
    catch{window.alert("Không thể nhập dữ liệu. Bộ nhớ trình duyệt có thể đã đầy.");return;}
    window.alert("Đã nhập "+pendingQuestionImport.records.length+" câu hỏi vào ngân hàng trên trình duyệt này.");
    pendingQuestionImport=null;renderTeacherAssignments(root);
  });
  root.querySelector("#customQuestionForm").addEventListener("submit",event=>{
    event.preventDefault();
    const question=root.querySelector("#customStem").value.trim(),topic=root.querySelector("#customTopic").value.trim();
    const options=[0,1,2,3].map(i=>root.querySelector("#customOption"+i).value.trim());
    if(!question||!topic||options.some(option=>!option))return;
    const saved=readCustomQuestions(),prior=saved.find(q=>q.id===editingQuestion?.id);
    const record={id:prior?.id||"CUSTOM-"+Date.now().toString(36).toUpperCase(),grade:root.querySelector("#customGrade").value,topic,question,options,correctIndex:Number(root.querySelector("#customCorrect").value),explanation:root.querySelector("#customExplanation").value.trim(),difficulty:root.querySelector("#customDifficulty").value,cognitiveLevel:root.querySelector("#customCognitive").value,schemaVersion:1};
    const next=prior?saved.map(q=>q.id===prior.id?record:q):[record,...saved].slice(0,300);
    try{localStorage.setItem(QUESTION_STORAGE_KEY,JSON.stringify(next));}catch{window.alert("Không thể lưu câu hỏi. Bộ nhớ trình duyệt có thể đã đầy.");return;}
    renderTeacherAssignments(root);
  });
  const cancelQuestionEdit=root.querySelector("#cancelQuestionEdit");
  if(cancelQuestionEdit)cancelQuestionEdit.addEventListener("click",()=>renderTeacherAssignments(root));
  const reportButton=root.querySelector("#exportTeacherReport");
  if(reportButton)reportButton.addEventListener("click",()=>{
    const safe=value=>{
      let text=String(value??"");
      if(["=","+","@","-","\t","\r"].includes(text[0]))text="'"+text;
      return '"'+text.replace(/"/g,'""')+'"';
    };
    const rows=[["Thời gian","Hoạt động","Khối lớp","Điểm","Tổng số câu","Tỷ lệ","Loại"]];
    reportRows.forEach(row=>rows.push([new Date(row.date).toLocaleString("vi-VN"),row.title,row.grade,row.score,row.total,row.percent+"%",row.type]));
    const csv="\\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\\r\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="bao-cao-hoat-dong-hoc-tap.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });

  root.querySelectorAll("[data-toggle-assignment]").forEach(button=>button.addEventListener("click",()=>{
    const id=button.dataset.toggleAssignment,items=readAssignments(),target=items.find(item=>item.id===id);if(!target)return;
    const publish=target.status!=="published";
    const updated=items.map(item=>item.id===id?{...item,status:publish?"published":"draft",publishedAt:publish?new Date().toISOString():null}:item);
    if(!writeAssignments(updated)){window.alert("Không thể cập nhật trạng thái bài giao; bộ nhớ trình duyệt có thể đã đầy.");return;}
    renderTeacherAssignments(root);
  }));
  root.querySelectorAll("[data-preview]").forEach(button=>button.addEventListener("click",()=>renderTeacherAssignments(root,button.dataset.preview)));
  root.querySelectorAll("[data-edit]").forEach(button=>button.addEventListener("click",()=>{root.scrollTo?.({top:0,behavior:"smooth"});renderTeacherAssignments(root,null,button.dataset.edit);}));
  const cancelEdit=root.querySelector("#cancelAssignmentEdit");
  if(cancelEdit)cancelEdit.addEventListener("click",()=>renderTeacherAssignments(root));
  root.querySelectorAll("[data-delete]").forEach(button=>button.addEventListener("click",()=>{
    if(!window.confirm("Xóa bản nháp này khỏi trình duyệt?"))return;
    writeAssignments(readAssignments().filter(item=>item.id!==button.dataset.delete));
    renderTeacherAssignments(root);
  }));
  root.querySelectorAll("[data-export]").forEach(button=>button.addEventListener("click",()=>{
    const item=readAssignments().find(entry=>entry.id===button.dataset.export);if(!item)return;
    const blob=new Blob([JSON.stringify(item,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download=(item.id+".json");link.click();URL.revokeObjectURL(url);
  }));

  const openPrintable=html=>{
    if(!html){window.alert("Không tạo được nội dung in. Vui lòng kiểm tra lại đề.");return;}
    const printWindow=window.open("","_blank");
    if(!printWindow){window.alert("Trình duyệt đã chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.");return;}
    printWindow.document.open();printWindow.document.write(html);printWindow.document.close();printWindow.focus();
  };
  if(selected){
    const progressFilter=root.querySelector("#assignmentProgressFilter");
    if(progressFilter)progressFilter.addEventListener("change",()=>root.querySelectorAll("[data-progress-status]").forEach(row=>{row.hidden=progressFilter.value!=="all"&&row.dataset.progressStatus!==progressFilter.value;}));
    const progressExport=root.querySelector("#exportAssignmentProgress");
    if(progressExport)progressExport.addEventListener("click",()=>{
      const roster=readStudentRoster().filter(row=>row.grade===selected.grade&&row.className===selected.className),ids=Array.isArray(selected.assignedStudentIds)&&selected.assignedStudentIds.length?new Set(selected.assignedStudentIds):null,recipients=ids?roster.filter(row=>ids.has(row.id)):roster,results=readAnswerResults().filter(row=>row.assignmentId===selected.id),done=new Set(results.map(row=>row.studentId).filter(Boolean));
      const quote=value=>{let text=String(value??"");if(/^[=+\\-@\\t\\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
      const data=[["Mã học sinh","Họ tên","Lớp","Khối","Tiến độ"],...recipients.map(row=>[row.id,row.name,row.className,row.grade,done.has(row.id)?"Đã có kết quả chấm":"Chưa có kết quả chấm"])];
      const csv="\\uFEFF"+data.map(row=>row.map(quote).join(",")).join("\\r\\n"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url;link.download="tien-do-"+selected.id+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    const studentButton=root.querySelector("#printStudentPaper");
    if(studentButton)studentButton.addEventListener("click",()=>openPrintable(buildPrintableAssignmentHtml(selected,false)));
    const teacherButton=root.querySelector("#printTeacherKey");
    if(teacherButton)teacherButton.addEventListener("click",()=>openPrintable(buildPrintableAssignmentHtml(selected,true)));
    const versionButtons=root.querySelector("#printExamVersions"),keyButtons=root.querySelector("#printVersionKeys"),sheetButton=root.querySelector("#printAnswerSheets");
    const versions=buildExamVersions(selected);
    if(versionButtons)versionButtons.addEventListener("click",()=>openPrintable(buildPrintableVersionsHtml(versions)));
    if(keyButtons)keyButtons.addEventListener("click",()=>openPrintable(buildPrintableVersionAnswerKey(versions)));
    if(sheetButton)sheetButton.addEventListener("click",()=>openPrintable(buildPrintableAnswerSheetsHtml(versions)));
    const form=root.querySelector("#answerGradingForm"),status=root.querySelector("#answerGradingStatus"),summaryBox=root.querySelector("#answerGradingSummary"),rowsBox=root.querySelector("#answerGradingRows");
    root.querySelector("#gradingClassName").value=selected.className||"";
    const renderResults=()=>{
      const allRows=readAnswerResults().filter(row=>row.assignmentId===selected.id);
      const filter=root.querySelector("#answerClassFilter"),prior=filter.value;
      const classes=[...new Set(allRows.map(row=>row.className).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
      filter.innerHTML='<option value="">Tất cả lớp</option>'+classes.map(name=>'<option value="'+escapeHtml(name)+'">'+escapeHtml(name)+'</option>').join("");
      filter.value=classes.includes(prior)?prior:"";
      const rows=allRows.filter(row=>!filter.value||row.className===filter.value),summary=summarizeAnswerResults(rows);
      summaryBox.innerHTML=rows.length?'<div class="answer-summary-stats"><article><b>'+summary.count+'</b><small>Bài đã chấm</small></article><article><b>'+summary.average+'%</b><small>Điểm trung bình</small></article><article><b>'+summary.passed+'</b><small>Đạt từ 50%</small></article></div><p class="exam-muted">'+summary.byClass.map(item=>escapeHtml(item.className)+': '+item.count+' bài · TB '+item.average+'%').join(" | ")+'</p>':"";
      rowsBox.innerHTML=rows.slice().reverse().map(row=>'<article class="answer-result-row"><div class="answer-result-heading"><span><b>'+escapeHtml(row.studentName)+'</b><small>'+escapeHtml(row.className)+' · Mã '+escapeHtml(row.versionCode)+'</small></span><strong>'+row.score+'/10 ('+row.correct+'/'+row.total+')</strong></div><details><summary>Xem chi tiết từng câu</summary><div class="answer-detail-grid">'+(row.details||[]).map(item=>'<span class="'+(item.isCorrect?"is-correct":item.answer?"is-wrong":"is-blank")+'">C'+item.number+': '+(item.answer||"Bỏ trống")+' · ĐA '+item.correctAnswer+'</span>').join("")+'</div></details><button class="danger-button answer-delete" type="button" data-delete-answer="'+escapeHtml(row.id)+'">Xóa kết quả</button></article>').join("");
      rowsBox.querySelectorAll("[data-delete-answer]").forEach(button=>button.addEventListener("click",()=>{if(!window.confirm("Xóa kết quả chấm của học sinh này?"))return;writeAnswerResults(readAnswerResults().filter(item=>item.id!==button.dataset.deleteAnswer));renderResults();}));
    };
    filter.addEventListener("change",renderResults);
    renderResults();
    form.addEventListener("submit",event=>{event.preventDefault();const code=root.querySelector("#gradingVersion").value,version=versions.find(item=>item.versionCode===code),result=gradeAnswerSequence(version.questions,root.querySelector("#gradingAnswers").value);if(!result.ok){status.textContent=result.error;return;}const record={id:"RESULT-"+Date.now().toString(36),assignmentId:selected.id,assignmentTitle:selected.title,studentName:root.querySelector("#gradingStudentName").value.trim(),className:root.querySelector("#gradingClassName").value.trim(),studentId:resolveStudentId(root.querySelector("#gradingStudentName").value.trim(),root.querySelector("#gradingClassName").value.trim()),grade:selected.grade||"",topic:selected.topic||"",versionCode:code,...result,createdAt:new Date().toISOString()};if(!record.studentName||!record.className){status.textContent="Vui lòng nhập họ tên và lớp.";return;}if(!writeAnswerResults([...readAnswerResults(),record])){status.textContent="Không thể lưu kết quả; bộ nhớ trình duyệt có thể đã đầy.";return;}status.textContent="Đã chấm "+record.correct+"/"+record.total+" câu đúng · "+record.score+"/10.";root.querySelector("#gradingAnswers").value="";renderResults();});
    root.querySelector("#answerCSVFile").addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;if(file.size>2*1024*1024){status.textContent="Tệp CSV vượt quá 2 MB.";return;}const parsed=parseAnswerCSV(await file.text());if(parsed.errors.length){status.textContent=parsed.errors.join(" ");return;}const existing=readAnswerResults(),added=[],errors=[];parsed.records.forEach((row,index)=>{const version=versions.find(item=>item.versionCode===row.versionCode);if(!version){errors.push("Dòng "+(index+2)+": mã đề không hợp lệ.");return;}const result=gradeAnswerSequence(version.questions,row.answers);if(!result.ok){errors.push("Dòng "+(index+2)+": "+result.error);return;}added.push({id:"RESULT-"+Date.now().toString(36)+"-"+index,assignmentId:selected.id,assignmentTitle:selected.title,studentName:row.studentName,className:row.className,studentId:resolveStudentId(row.studentName,row.className),grade:selected.grade||"",topic:selected.topic||"",versionCode:row.versionCode,...result,createdAt:new Date().toISOString()});});if(added.length&&!writeAnswerResults([...existing,...added])){status.textContent="Không thể lưu dữ liệu CSV.";return;}status.textContent="Đã chấm "+added.length+" bài."+(errors.length?" Lỗi: "+errors.slice(0,5).join(" "):"");renderResults();});
    root.querySelector("#downloadAnswerTemplate").addEventListener("click",()=>{
      const csv="\\uFEFFhoten,lop,made,dapan\\r\\n";
      const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url;link.download="mau-nhap-dap-an.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    root.querySelector("#exportAnswerResults").addEventListener("click",()=>{
      const rows=readAnswerResults().filter(row=>row.assignmentId===selected.id);
      if(!rows.length){status.textContent="Chưa có kết quả để xuất.";return;}
      const quote=value=>{let text=String(value??"");if(/^[=+\-@\t\r]/.test(text))text="\'"+text;return '"' + text.replace(/"/g,'""') + '"' ;};
      const data=[["Họ tên","Lớp","Mã đề","Số câu đúng","Tổng câu","Điểm /10","Tỷ lệ %","Câu bỏ trống","Dãy đáp án","Câu sai/bỏ trống"],...rows.map(row=>[row.studentName,row.className,row.versionCode,row.correct,row.total,row.score,row.percent,row.unanswered,(row.details||[]).map(item=>item.answer||"-").join(""),(row.details||[]).filter(item=>!item.isCorrect).map(item=>item.number+":"+item.correctAnswer).join("; ")])];
      const csv="\\uFEFF"+data.map(row=>row.map(quote).join(",")).join("\\r\\n");
      const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url;link.download="ket-qua-"+selected.id+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }

  const close=root.querySelector("#closeAssignmentPreview");
  if(close)close.addEventListener("click",()=>renderTeacherAssignments(root));
}
