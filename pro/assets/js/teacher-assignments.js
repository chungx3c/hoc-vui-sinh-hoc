import { selectQuestions } from "./exam-core.mjs";
import { getProgressSummary } from "./progress-store.js";

const STORAGE_KEY="bioTeacherAssignments";
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const getRecords=()=>Array.isArray(window.bioQuestionRecords)?window.bioQuestionRecords:[];
const readAssignments=()=>{
  try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(data)?data:[];}
  catch{return [];}
};
const writeAssignments=items=>{
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items));return true;}
  catch{return false;}
};
const makeId=()=> "DRAFT-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();

export function renderTeacherAssignments(root,previewId=null,editId=null){
  const all=getRecords(), assignments=readAssignments();
  const grades=["Lớp 10","Lớp 11","Lớp 12"];
  const progress=getProgressSummary();
  const reportRows=progress.items.map(item=>({date:item.completedAt,title:item.title,grade:item.grade,score:item.score,total:item.total,percent:item.percent,type:item.type}));
  const selected=assignments.find(item=>item.id===previewId);
  const editing=assignments.find(item=>item.id===editId);
  const grade=editing?.grade||"Lớp 10";
  const topics=[...new Set(all.filter(q=>q.grade===grade).map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi"));
  root.innerHTML=`
    <div class="welcome-row exam-hero"><div><p class="eyebrow">KHÔNG GIAN GIÁO VIÊN</p><h1>Soạn bài kiểm tra và bài giao</h1><p class="subheading">Tạo trước các đề kiểm tra theo lớp, chủ đề và thời lượng; quản lý bản nháp ngay trên thiết bị.</p></div><div class="welcome-art" aria-hidden="true">👩‍🏫</div></div>
    <div class="notice"><span>ⓘ</span><div><strong>Chế độ bản nháp cục bộ.</strong> Bài giao hiện chỉ lưu trên trình duyệt này. Chưa có tài khoản giáo viên, lớp học trực tuyến, mã tham gia hoặc đồng bộ cho học sinh ở thiết bị khác. Không nhập tên hay thông tin cá nhân của học sinh. Bản JSON xuất ra có đáp án và giải thích, chỉ dành cho giáo viên.</div></div>
    <section class="panel exam-builder">
      <div class="panel-title"><div><p class="eyebrow">TẠO BẢN NHÁP</p><h2>${editing?"Chỉnh sửa bản nháp":"Thông tin bài kiểm tra"}</h2></div><span class="tag">NGÂN HÀNG ${all.length} CÂU</span></div>
      <form id="assignmentForm" class="exam-form teacher-form">
        <label>Tên bài kiểm tra<input id="assignmentTitle" required maxlength="100" value="${escapeHtml(editing?.title||"")}" placeholder="Ví dụ: Kiểm tra chương Tế bào"></label>
        <label>Lớp học<input id="assignmentClass" required maxlength="40" value="${escapeHtml(editing?.className||"")}" placeholder="Ví dụ: 10A1"></label>
        <label>Khối lớp<select id="assignmentGrade">${grades.map(g=>`<option ${g===grade?"selected":""}>${g}</option>`).join("")}</select></label>
        <label>Chủ đề<select id="assignmentTopic"><option>Tất cả chủ đề</option>${topics.map(t=>`<option ${editing?.topic===t?"selected":""}>${escapeHtml(t)}</option>`).join("")}</select></label>
        <label>Số câu<select id="assignmentCount"></select></label>
        <label>Thời gian<select id="assignmentDuration">${[10,15,20,30,45,60].map(n=>`<option value="${n}" ${n===(editing?.duration||20)?"selected":""}>${n} phút</option>`).join("")}</select></label>
        <label>Hạn hoàn thành (không bắt buộc)<input id="assignmentDue" type="datetime-local" value="${editing?.dueAt?escapeHtml(new Date(new Date(editing.dueAt).getTime()-new Date(editing.dueAt).getTimezoneOffset()*60000).toISOString().slice(0,16)):""}"></label>
        <div class="exam-form-actions"><span id="assignmentPoolCount"></span><div class="assignment-edit-actions">${editing?'<button class="secondary" type="button" id="cancelAssignmentEdit">Hủy sửa</button>':""}<button class="primary" type="submit">${editing?"Cập nhật bản nháp":"Lưu bản nháp →"}</button></div></div>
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
          <div class="assignment-main"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.className)} · ${escapeHtml(item.grade)} · ${item.questions.length} câu · ${item.duration} phút</small><small>${item.dueAt?"Hạn: "+escapeHtml(new Date(item.dueAt).toLocaleString("vi-VN")):"Chưa đặt hạn"} · Tạo lúc ${escapeHtml(new Date(item.createdAt).toLocaleString("vi-VN"))}</small></div>
          <div class="assignment-actions"><button class="secondary" data-preview="${escapeHtml(item.id)}">Xem đề</button><button class="secondary" data-edit="${escapeHtml(item.id)}">Sửa</button><button class="secondary" data-export="${escapeHtml(item.id)}">Lưu JSON</button><button class="danger-button" data-delete="${escapeHtml(item.id)}" aria-label="Xóa bản nháp">×</button></div>
        </article>`).join("")}</div>`:'<p class="exam-muted">Chưa có bản nháp nào. Tạo bản nháp đầu tiên ở biểu mẫu phía trên.</p>'}
    </section>
    ${selected?`<section class="panel assignment-preview"><div class="panel-title"><div><p class="eyebrow">XEM TRƯỚC CHO GIÁO VIÊN</p><h2>${escapeHtml(selected.title)}</h2></div><button class="secondary" id="closeAssignmentPreview">Đóng</button></div><p class="exam-muted">${escapeHtml(selected.className)} · ${escapeHtml(selected.grade)} · ${selected.questions.length} câu · ${selected.duration} phút</p><div class="assignment-question-list">${selected.questions.map((q,i)=>`<article><b>Câu ${i+1}. ${escapeHtml(q.question)}</b><ol type="A">${q.options.map(option=>`<li>${escapeHtml(option)}</li>`).join("")}</ol><p><strong>Đáp án:</strong> ${String.fromCharCode(65+q.correctIndex)}. ${escapeHtml(q.options[q.correctIndex])}</p><small>${escapeHtml(q.explanation||"Chưa có giải thích.")}</small></article>`).join("")}</div><p class="notice"><span>⚠</span><span>File JSON xuất ra có chứa đáp án và giải thích. Chỉ lưu trữ hoặc chuyển cho giáo viên; không gửi nguyên file này cho học sinh.</span></p></section>`:""}
    <footer>© ${new Date().getFullYear()} Học Vui Sinh Học PRO • Công cụ soạn bài bản thử nghiệm</footer>`;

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
  gradeEl.addEventListener("change",refreshTopics);topicEl.addEventListener("change",refreshOptions);refreshOptions();

  root.querySelector("#assignmentForm").addEventListener("submit",event=>{
    event.preventDefault();
    const title=root.querySelector("#assignmentTitle").value.trim(),className=root.querySelector("#assignmentClass").value.trim();
    const dueAt=root.querySelector("#assignmentDue").value;
    if(!title||!className)return;
    if(dueAt&&new Date(dueAt).getTime()<=Date.now()){window.alert("Hạn hoàn thành phải ở thời điểm trong tương lai.");return;}
    const pool=all.filter(q=>q.grade===gradeEl.value&&(topicEl.value==="Tất cả chủ đề"||q.topic===topicEl.value));
    const questions=selectQuestions(pool,Number(countEl.value));
    if(!questions.length)return;
    const existing=editing?readAssignments().find(item=>item.id===editing.id):null;
    const unchangedPool=existing&&existing.grade===gradeEl.value&&existing.topic===topicEl.value&&existing.questions.length===Number(countEl.value);
    const chosen=unchangedPool?existing.questions:questions;
    const assignment={id:existing?.id||makeId(),title,className,grade:gradeEl.value,topic:topicEl.value,duration:Number(root.querySelector("#assignmentDuration").value),dueAt:dueAt||null,createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:existing?new Date().toISOString():null,status:"draft",questionIds:chosen.map(q=>q.id),questions:chosen.map(q=>({...q,options:[...q.options]}))};
    const next=existing?readAssignments().map(item=>item.id===existing.id?assignment:item):[assignment,...readAssignments()].slice(0,100);
    if(!writeAssignments(next)){window.alert("Không thể lưu bản nháp. Bộ nhớ trình duyệt có thể đã đầy.");return;}
    renderTeacherAssignments(root,assignment.id);
  });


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
  const close=root.querySelector("#closeAssignmentPreview");
  if(close)close.addEventListener("click",()=>renderTeacherAssignments(root));
}
