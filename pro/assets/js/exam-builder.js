const STORAGE_KEY = "bioExamAttempts";
let activeTimer = null;
let activeAttempt = null;
let activeRoot = null;

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[ch]));
const shuffle = items => {
  const copy = items.slice();
  for (let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
};
const readHistory = () => {
  try {
    const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");
    return Array.isArray(value)?value:[];
  } catch { return []; }
};
const saveHistory = item => {
  try {
    const history=readHistory();
    history.unshift(item);
    localStorage.setItem(STORAGE_KEY,JSON.stringify(history.slice(0,50)));
    return true;
  } catch { return false; }
};
const stopTimer = () => {
  if(activeTimer) clearInterval(activeTimer);
  activeTimer=null;
};
const records = () => Array.isArray(window.bioQuestionRecords)?window.bioQuestionRecords:[];

export function renderExamView(root) {
  stopTimer();
  activeAttempt=null;
  activeRoot=root;
  const all=records();
  if(!all.length) {
    root.innerHTML='<div class="welcome-row"><div><p class="eyebrow">KIỂM TRA - ĐÁNH GIÁ</p><h1>Ngân hàng câu hỏi chưa sẵn sàng</h1><p class="subheading">Không tìm thấy dữ liệu câu hỏi chuẩn hóa. Vui lòng tải lại trang sau khi các module dữ liệu được nạp.</p></div></div>';
    return;
  }
  renderBuilder(root);
}

function renderBuilder(root, preset={}) {
  stopTimer();
  activeAttempt=null;
  const all=records();
  const grades=["Lớp 10","Lớp 11","Lớp 12"];
  const grade=preset.grade||grades[0];
  const topics=[...new Set(all.filter(q=>q.grade===grade).map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi"));
  const topic=preset.topic||"Tất cả chủ đề";
  const pool=all.filter(q=>q.grade===grade&&(topic==="Tất cả chủ đề"||q.topic===topic));
  const count=Math.min(Number(preset.count)||20,pool.length);
  const history=readHistory();
  root.innerHTML=`
    <div class="welcome-row exam-hero"><div><p class="eyebrow">KIỂM TRA - ĐÁNH GIÁ</p><h1>Tạo đề kiểm tra Sinh học</h1><p class="subheading">Chọn khối lớp, chủ đề, số câu và thời gian. Hệ thống rút câu hỏi ngẫu nhiên từ ngân hàng đã chuẩn hóa.</p></div><div class="welcome-art" aria-hidden="true">📝</div></div>
    <div class="notice"><span>ⓘ</span><div><strong>Bản thử nghiệm trên thiết bị.</strong> Đề và kết quả được lưu trong trình duyệt hiện tại; chưa có tài khoản, giao bài hoặc đồng bộ giữa các thiết bị.</div></div>
    <section class="panel exam-builder">
      <div class="panel-title"><div><p class="eyebrow">THIẾT LẬP ĐỀ</p><h2>Cấu hình bài kiểm tra</h2></div><span class="tag">NGÂN HÀNG ${all.length} CÂU</span></div>
      <form id="examConfigForm" class="exam-form">
        <label>Khối lớp<select id="examGrade">${grades.map(g=>`<option ${g===grade?"selected":""}>${g}</option>`).join("")}</select></label>
        <label>Chủ đề<select id="examTopic"><option>Tất cả chủ đề</option>${topics.map(t=>`<option ${t===topic?"selected":""}>${escapeHtml(t)}</option>`).join("")}</select></label>
        <label>Số câu hỏi<select id="examCount">${[5,10,15,20,30,40].filter(n=>n<=pool.length).map(n=>`<option value="${n}" ${n===count?"selected":""}>${n} câu</option>`).join("")}<option value="${pool.length}" ${count===pool.length?"selected":""}>Toàn bộ (${pool.length} câu)</option></select></label>
        <label>Thời gian<select id="examDuration">${[10,15,20,30,45,60].map(n=>`<option value="${n}" ${n===(Number(preset.duration)||20)?"selected":""}>${n} phút</option>`).join("")}</select></label>
        <div class="exam-form-actions"><span id="examPoolCount">${pool.length} câu phù hợp với lựa chọn</span><button class="primary" type="submit" ${pool.length===0?"disabled":""}>Tạo đề ngẫu nhiên →</button></div>
      </form>
    </section>
    <section class="panel exam-history"><div class="panel-title"><div><p class="eyebrow">THEO DÕI CÁ NHÂN</p><h2>Lịch sử làm bài trên thiết bị này</h2></div><span class="tag">${history.length} lượt gần đây</span></div>
      ${history.length? `<div class="exam-history-list">${history.slice(0,5).map(h=>`<div class="exam-history-row"><span><b>${escapeHtml(h.title)}</b><small>${escapeHtml(h.grade)} · ${new Date(h.completedAt).toLocaleString("vi-VN")}</small></span><strong>${h.score}/${h.total}</strong></div>`).join("")}</div>`:'<p class="exam-muted">Chưa có lượt làm bài nào được lưu trên trình duyệt này.</p>'}
    </section>`;
  const form=root.querySelector("#examConfigForm");
  const gradeEl=root.querySelector("#examGrade");
  const topicEl=root.querySelector("#examTopic");
  const countEl=root.querySelector("#examCount");
  const durationEl=root.querySelector("#examDuration");
  gradeEl.addEventListener("change",()=>{
    const next=gradeEl.value;
    const nextTopics=[...new Set(all.filter(q=>q.grade===next).map(q=>q.topic))].sort((a,b)=>a.localeCompare(b,"vi"));
    topicEl.innerHTML='<option>Tất cả chủ đề</option>'+nextTopics.map(t=>`<option>${escapeHtml(t)}</option>`).join("");
    refreshPool();
  });
  topicEl.addEventListener("change",refreshPool);
  function refreshPool(){
    const available=all.filter(q=>q.grade===gradeEl.value&&(topicEl.value==="Tất cả chủ đề"||q.topic===topicEl.value)).length;
    root.querySelector("#examPoolCount").textContent=`${available} câu phù hợp với lựa chọn`;
    const values=[5,10,15,20,30,40].filter(n=>n<=available);
    countEl.innerHTML=values.map(n=>`<option value="${n}">${n} câu</option>`).join("")+(available? `<option value="${available}">Toàn bộ (${available} câu)</option>`:"");
    countEl.disabled=!available;
    form.querySelector("button[type=submit]").disabled=!available;
  }
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const selectedGrade=gradeEl.value, selectedTopic=topicEl.value;
    const selectedPool=all.filter(q=>q.grade===selectedGrade&&(selectedTopic==="Tất cả chủ đề"||q.topic===selectedTopic));
    const requested=Math.min(Number(countEl.value)||0,selectedPool.length);
    if(!requested)return;
    const selected=shuffle(selectedPool).slice(0,requested);
    startAttempt(root,{grade:selectedGrade,topic:selectedTopic,count:requested,duration:Number(durationEl.value),questions:selected});
  });
}

function startAttempt(root,config) {
  stopTimer();
  const now=Date.now();
  activeAttempt={...config,title:`Đề ${config.grade} · ${config.topic}`,startedAt:new Date(now).toISOString(),deadline:now+config.duration*60000,answers:{},submitted:false};
  renderAttempt(root);
  activeTimer=setInterval(()=>{
    if(!activeAttempt||activeAttempt.submitted){stopTimer();return;}
    const left=Math.max(0,Math.ceil((activeAttempt.deadline-Date.now())/1000));
    const clock=root.querySelector("#examClock");
    if(clock)clock.textContent=formatTime(left);
    if(left<=0)submitAttempt(root,true);
  },500);
}
const formatTime=seconds=>String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");

function renderAttempt(root) {
  const a=activeAttempt;
  root.innerHTML=`
    <div class="exam-attempt-head"><div><p class="eyebrow">ĐANG LÀM BÀI</p><h1>${escapeHtml(a.title)}</h1><p class="exam-muted">${a.questions.length} câu hỏi · ${a.duration} phút · Chọn một đáp án cho mỗi câu.</p></div><div class="exam-clock-wrap"><small>THỜI GIAN CÒN LẠI</small><strong id="examClock">${formatTime(Math.max(0,Math.ceil((a.deadline-Date.now())/1000)))}</strong></div></div>
    <div class="exam-progress"><span id="examAnswered">0/${a.questions.length} câu đã trả lời</span><span id="examProgressBar"></span></div>
    <form id="examAnswerForm">
      <div class="exam-question-list">${a.questions.map((q,i)=>`<fieldset class="exam-question" data-question="${i}"><legend><span>CÂU ${i+1}</span>${escapeHtml(q.question)}</legend><div class="exam-options">${q.options.map((option,j)=>`<label class="exam-option"><input type="radio" name="q-${i}" value="${j}"><span><b>${String.fromCharCode(65+j)}.</b> ${escapeHtml(option)}</span></label>`).join("")}</div></fieldset>`).join("")}</div>
      <div class="exam-submit-bar"><span>Kiểm tra lại các câu trả lời trước khi nộp bài.</span><button type="submit" class="primary">Nộp bài và chấm điểm</button></div>
    </form>`;
  root.querySelectorAll('input[type="radio"]').forEach(input=>input.addEventListener("change",()=>{
    a.answers[input.name]=Number(input.value);
    const answered=Object.keys(a.answers).length;
    root.querySelector("#examAnswered").textContent=`${answered}/${a.questions.length} câu đã trả lời`;
    root.querySelector("#examProgressBar").style.width=`${answered/a.questions.length*100}%`;
  }));
  root.querySelector("#examAnswerForm").addEventListener("submit",event=>{
    event.preventDefault();
    const missing=a.questions.length-Object.keys(a.answers).length;
    if(missing&&!window.confirm(`Bạn còn ${missing} câu chưa trả lời. Vẫn nộp bài?`))return;
    submitAttempt(root,false);
  });
}

function submitAttempt(root,timeout) {
  const a=activeAttempt;
  if(!a||a.submitted)return;
  a.submitted=true;
  stopTimer();
  const correct=a.questions.reduce((n,q,i)=>n+(a.answers[`q-${i}`]===q.correctIndex?1:0),0);
  const completedAt=new Date().toISOString();
  const result={title:a.title,grade:a.grade,topic:a.topic,total:a.questions.length,score:correct,duration:a.duration,startedAt:a.startedAt,completedAt,timeout};
  const saved=saveHistory(result);
  renderResult(root,a,result,saved);
}

function renderResult(root,a,result,saved) {
  const percent=Math.round(result.score/result.total*100);
  root.innerHTML=`
    <div class="exam-result-hero"><div class="exam-result-icon">${percent>=80?"🏆":percent>=50?"🌱":"📚"}</div><p class="eyebrow">KẾT QUẢ KIỂM TRA</p><h1>${result.score}/${result.total} câu đúng</h1><p>${percent}% · ${result.timeout?"Đã tự động nộp khi hết giờ.":"Đã nộp bài thành công."}</p><div class="exam-result-actions"><button class="primary" id="newExam">Tạo đề khác</button><button class="secondary" id="printExam">In kết quả</button></div><small>${saved?"Kết quả đã lưu trên trình duyệt này.":"Không thể lưu lịch sử do bộ nhớ trình duyệt không khả dụng."}</small></div>
    <section class="panel exam-review"><div class="panel-title"><div><p class="eyebrow">ĐÁP ÁN VÀ GIẢI THÍCH</p><h2>Rà soát ${result.total} câu hỏi</h2></div><span class="tag">${result.score} đúng · ${result.total-result.score} chưa đúng</span></div>
    <div class="exam-review-list">${a.questions.map((q,i)=>{
      const chosen=a.answers[`q-${i}`], ok=chosen===q.correctIndex;
      return `<article class="exam-review-item ${ok?"is-correct":"is-wrong"}"><h3><span>Câu ${i+1} · ${ok?"Đúng":"Chưa đúng"}</span>${escapeHtml(q.question)}</h3><p><b>Đáp án đúng:</b> ${String.fromCharCode(65+q.correctIndex)}. ${escapeHtml(q.options[q.correctIndex])}</p>${chosen===undefined?'<p><b>Bạn chưa chọn đáp án.</b></p>':`<p><b>Bạn đã chọn:</b> ${String.fromCharCode(65+chosen)}. ${escapeHtml(q.options[chosen])}</p>`}<p class="exam-explanation"><b>Giải thích:</b> ${escapeHtml(q.explanation||"Chưa có giải thích cho câu hỏi này.")}</p></article>`;
    }).join("")}</div></section>`;
  root.querySelector("#newExam").addEventListener("click",()=>renderBuilder(root,{grade:a.grade,topic:a.topic,count:a.count,duration:a.duration}));
  root.querySelector("#printExam").addEventListener("click",()=>window.print());
}
