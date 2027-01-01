import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseCSV, parseQuestionCSV } from "../pro/assets/js/question-import.mjs";
import { auditQuestionBank } from "../pro/assets/js/question-audit.mjs";
import { addStudyTask, readStudyPlan, completeStudyTask, deleteStudyTask, getStudyPlanSummary, saveWeeklyTarget } from "../pro/assets/js/study-plan.mjs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  shuffle,
  selectQuestions,
  formatTime,
  scoreQuestions,
  buildAttemptResult,
  selectQuestionsByMatrix
} from "../pro/assets/js/exam-core.mjs";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("shuffle preserves all items and does not mutate the source", () => {
  const source = [1, 2, 3, 4, 5];
  const copy = [...source];
  const result = shuffle(source, () => 0);
  assert.deepEqual([...result].sort(), copy);
  assert.deepEqual(source, copy);
});

test("selectQuestions handles invalid counts and caps at pool size", () => {
  const pool = ["a", "b", "c"];
  assert.deepEqual(selectQuestions(pool, 0), []);
  assert.deepEqual(selectQuestions(pool, -1), []);
  assert.equal(selectQuestions(pool, 2, () => 0).length, 2);
  assert.equal(selectQuestions(pool, 20, () => 0).length, 3);
});


test("cognitive matrix selects classified questions in target proportions", () => {
  const levels=["Nhận biết","Thông hiểu","Vận dụng","Vận dụng cao"];
  const pool=levels.flatMap((level,index)=>Array.from({length:10},(_,n)=>({id:level+"-"+n,cognitiveLevel:level})));
  const selected=selectQuestionsByMatrix(pool,10,()=>0);
  assert.equal(selected.length,10);
  const counts=Object.fromEntries(levels.map(level=>[level,selected.filter(q=>q.cognitiveLevel===level).length]));
  assert.deepEqual(counts,{"Nhận biết":2,"Thông hiểu":3,"Vận dụng":3,"Vận dụng cao":2});
});

test("cognitive matrix excludes unclassified questions and caps to classified pool", () => {
  const pool=[{id:"a",cognitiveLevel:"Nhận biết"},{id:"b",cognitiveLevel:null},{id:"c",cognitiveLevel:"Vận dụng"}];
  const selected=selectQuestionsByMatrix(pool,5,()=>0);
  assert.equal(selected.length,2);
  assert.ok(selected.every(q=>q.cognitiveLevel));
});

test("formatTime returns a non-negative mm:ss value", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(65), "01:05");
  assert.equal(formatTime(-4), "00:00");
});

test("scoreQuestions counts correct, answered and unanswered separately", () => {
  const questions = [
    { options: ["A", "B"], correctIndex: 1 },
    { options: ["A", "B"], correctIndex: 0 },
    { options: ["A", "B", "C"], correctIndex: 2 }
  ];
  const result = scoreQuestions(questions, { "q-0": 1, "q-1": 0, "q-2": 9 });
  assert.deepEqual(result, { correct: 2, answered: 2, total: 3, unanswered: 1 });
});

test("buildAttemptResult preserves timeout and attempt metadata", () => {
  const result = buildAttemptResult({
    title: "Ôn tập tế bào", grade: "Lớp 10", topic: "Tế bào",
    duration: 15, startedAt: "2026-12-18T02:00:00.000Z",
    questions: [{ options: ["Sai", "Đúng"], correctIndex: 1 }],
    answers: { "q-0": 1 }
  }, true, "2026-12-18T02:15:00.000Z");
  assert.equal(result.score, 1);
  assert.equal(result.total, 1);
  assert.equal(result.timeout, true);
  assert.equal(result.title, "Ôn tập tế bào");
});

test("progress store rejects invalid attempts and retains only 50 recent records", async () => {
  const source = (await read("../pro/assets/js/progress-store.js"))
    .replace(/export\s+/g, "");
  const values = new Map();
  const localStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };
  const context = { localStorage };
  vm.runInNewContext(source + "\nglobalThis.api={recordActivity,getProgressSummary,getStudentProfile,saveStudentProfile};", context);
  const api = context.api;
  assert.equal(api.getStudentProfile().grade, "Lớp 10");
  assert.equal(api.saveStudentProfile({name:"Học sinh thử",grade:"Lớp 12",goal:"Ôn tập mỗi ngày"}), true);
  assert.equal(api.getStudentProfile().name, "Học sinh thử");
  assert.equal(api.getStudentProfile().grade, "Lớp 12");
  assert.equal(api.saveStudentProfile({name:"  "+"A".repeat(80)+"  ",grade:"Lớp 99",goal:"G".repeat(130)}), true);
  assert.equal(api.getStudentProfile().name.length, 60);
  assert.equal(api.getStudentProfile().grade, "Lớp 10");
  assert.equal(api.getStudentProfile().goal.length, 100);
  assert.equal(api.saveStudentProfile({name:"Học sinh thử",grade:"Lớp 12",goal:"Ôn tập mỗi ngày"}), true);
  const failingStorage = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
  const failingContext = { localStorage: failingStorage };
  vm.runInNewContext(source + "\nglobalThis.failureApi={recordActivity,getStudentProfile,saveStudentProfile};", failingContext);
  assert.equal(failingContext.failureApi.getStudentProfile().name, "");
  assert.equal(failingContext.failureApi.saveStudentProfile({ name: "Lan", grade: "Lớp 11", goal: "Ôn tập" }), false);
  assert.equal(failingContext.failureApi.recordActivity({ score: 5, total: 10 }), false);
  const malformedProfileStorage = { getItem: () => "{bad json", setItem: () => {} };
  const malformedContext = { localStorage: malformedProfileStorage };
  vm.runInNewContext(source + "\nglobalThis.malformedApi={getStudentProfile};", malformedContext);
  assert.deepEqual({ ...malformedContext.malformedApi.getStudentProfile() }, { name: "", grade: "Lớp 10", goal: "Học đều mỗi ngày" });
  assert.equal(api.recordActivity({ score: 1, total: 0 }), false);
  assert.equal(api.recordActivity({ score: 8, total: 10, grade: "10", completedAt: new Date().toISOString() }), true);
  const normalized = api.getProgressSummary();
  assert.equal(normalized.gradeStats["Lớp 10"].attempts, 1);
  assert.equal(normalized.dailyStats.length, 7);
  assert.equal(normalized.lessonStats[0].title, "Hoạt động học tập");
  assert.ok(normalized.dailyStats.some(day => day.attempts === 1));

  for (let i = 0; i < 55; i++) {
    assert.equal(api.recordActivity({ type: "game", title: "Lượt " + i, score: i, total: 10 }), true);
  }
  const summary = api.getProgressSummary();
  assert.equal(summary.attempts, 50);
  assert.equal(summary.recent.length, 4);
  assert.equal(summary.recent[0].title, "Lượt 54");
  assert.equal(summary.items.length, 50);
  assert.equal(summary.items[0].title, "Lượt 54");
  assert.equal(summary.badges.length, 4);
  assert.equal(summary.unlockedBadges, 4);
  assert.equal(summary.gradeStats["Chưa phân loại"].attempts, 50);
  assert.ok(summary.gradeStats["Chưa phân loại"].average >= 80);
});



test("study plan validates, completes, deletes tasks and tracks weekly target", () => {
 const original=globalThis.localStorage,values=new Map();globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))};
 try{assert.equal(addStudyTask({title:"Ôn tế bào",grade:"Lớp 10",dueDate:"2026-12-20",minutes:30}).ok,true);assert.equal(addStudyTask({title:"",grade:"Lớp 10",dueDate:"2026-12-20",minutes:30}).ok,false);
  assert.equal(addStudyTask({title:"Ngày không hợp lệ",grade:"Lớp 10",dueDate:"2026-02-31",minutes:30}).ok,false);let tasks=readStudyPlan();assert.equal(tasks.length,1);assert.equal(completeStudyTask(tasks[0].id),true);assert.equal(readStudyPlan()[0].completed,true);assert.equal(saveWeeklyTarget(180),true);assert.equal(getStudyPlanSummary().target,180);assert.equal(deleteStudyTask(tasks[0].id),true);assert.equal(readStudyPlan().length,0);}finally{if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});

test("question bank audit identifies missing metadata, invalid options and duplicates", () => {
  const base={grade:"Lớp 10",topic:"Tế bào",question:"Vai trò của ribosome?",options:["A","B","C","D"],correctIndex:0,explanation:"Giải thích",difficulty:"Dễ",cognitiveLevel:"Nhận biết"};
  const result=auditQuestionBank([base,{...base,id:"duplicate",explanation:"",difficulty:null,cognitiveLevel:null,options:["A","A","C","D"],correctIndex:8}]);
  assert.equal(result.total,2);
  assert.equal(result.duplicateCount,1);
  assert.equal(result.missingExplanation.length,1);
  assert.equal(result.missingCognitiveLevel.length,1);
  assert.equal(result.missingDifficulty.length,1);
  assert.equal(result.invalidStructure.length,1);
});

test("question CSV parser handles quoted commas and escaped quotes", () => {
  const rows=parseCSV('grade,topic,question,optionA,optionB,optionC,optionD,correctAnswer\r\n10,"Tế bào, cơ thể","Câu hỏi có ""trích dẫn""",A,B,C,D,A');
  assert.equal(rows.length,2);
  assert.equal(rows[1][1],"Tế bào, cơ thể");
  assert.equal(rows[1][2],'Câu hỏi có "trích dẫn"');
});

test("question CSV import validates fields and skips duplicates", () => {
  const csv='grade,topic,question,optionA,optionB,optionC,optionD,correctAnswer,difficulty,cognitiveLevel,explanation\n10,Tế bào,Câu mới,A,B,C,D,B,Khó,Vận dụng,Giải thích\n11,Tế bào,Câu mới,A,B,C,D,A,Dễ,Nhận biết,Trùng';
  const result=parseQuestionCSV(csv,[]);
  assert.equal(result.records.length,1);
  assert.equal(result.duplicates,1);
  assert.equal(result.records[0].grade,"Lớp 10");
  assert.equal(result.records[0].correctIndex,1);
  assert.equal(result.records[0].difficulty,"Khó");
  const invalid=parseQuestionCSV('grade,topic,question\n10,Tế bào,Câu');
  assert.match(invalid.errors[0],/Thiếu cột bắt buộc/);
});

test("teacher assignments module passes the JavaScript syntax check", () => {
  const modulePath = fileURLToPath(new URL("../pro/assets/js/teacher-assignments.js", import.meta.url));
  execFileSync(process.execPath, ["--check", modulePath]);
});

test("teacher workspace explains local reporting and offers CSV export", async () => {
  const source = await read("../pro/assets/js/teacher-assignments.js");
  assert.match(source, /getProgressSummary/);
  assert.match(source, /exportTeacherReport/);
  assert.match(source, /không đại diện cho toàn bộ lớp/);
  assert.match(source, /text\/csv;charset=utf-8/);
  assert.match(source, /data-edit=/);
  assert.match(source, /cancelAssignmentEdit/);
  assert.match(source, /Cập nhật bản nháp/);
  assert.match(source, /bioTeacherCustomQuestions/);
  assert.match(source, /bankSearch/);
  assert.match(source, /bankGrade/);
  assert.match(source, /bankTopic/);
  assert.match(source, /bankLevel/);
  assert.match(source, /bankDifficulty/);
  assert.match(source, /questionQualityStats/);
  assert.match(source, /downloadQuestionTemplate/);
  assert.match(source, /exportQuestionBankCSV/);
  assert.match(source, /confirmQuestionImport/);
  assert.match(source, /parseQuestionCSV/);
  assert.match(source, /renderQualityStats/);
  assert.match(source, /auditQuestionBank/);
  assert.match(source, /Rà soát ngân hàng câu hỏi/);
  assert.match(source, /renderQualityStats\(\);\s*function renderQuestionAudit/);
  assert.match(source, /renderQuestionAudit\(\);/);
  assert.match(source, /Theo khối lớp/);
  assert.match(source, /Theo mức nhận thức/);
  assert.match(source, /Theo độ khó/);
  assert.match(source, /Theo chủ đề/);
  assert.match(source, /Chưa phân loại/);
  assert.match(source, /q\.cognitiveLevel===bankLevel\.value/);
  assert.match(source, /q\.difficulty===bankDifficulty\.value/);
  assert.match(source, /Xem đáp án/);
  assert.match(source, /Thêm vào ngân hàng/);
  assert.match(source, /Cập nhật câu hỏi/);
  assert.match(source, /assignmentMatrix/);
  assert.match(source, /Lưu phân loại/);
  assert.match(source, /bioTeacherQuestionMetadata/);
  assert.match(source, /selectQuestionsByMatrix/);
  assert.match(source, /Nhận biết 20%/);
});

test("teacher answer CSV template contains headers only and export guards spreadsheet formulas", async () => {
  const source=await read("../pro/assets/js/teacher-assignments.js");
  assert.match(source,/hoten,lop,made,dapan/);
  assert.doesNotMatch(source,/Nguyen Van A/);
  assert.match(source,/if\(\/\^\[=.*?\.test\(text\)\)/);
});

test("PRO app module passes the JavaScript syntax check", () => {
  const appPath = fileURLToPath(new URL("../pro/assets/js/app.js", import.meta.url));
  execFileSync(process.execPath, ["--check", appPath]);
});

test("PRO page loads catalog before game controller and app module", async () => {
  const html = await read("../pro/index.html");
  const catalog = html.indexOf("catalog-data.js");
  const controller = html.indexOf("special-games.js");
  const app = html.indexOf("assets/js/app.js");
  assert.ok(catalog >= 0 && controller > catalog && app > controller);
  assert.match(html, /id="appContent"/);
  assert.match(html, /aria-controls="sidebar"/);
});

test("homepage links to PRO and PRO supports keyboard/mobile navigation", async () => {
  const [home, app, css] = await Promise.all([
    read("../index.html"),
    read("../pro/assets/js/app.js"),
    read("../pro/assets/css/pro.css")
  ]);
  assert.match(home, /href="pro\//);
  assert.match(app, /event\.key==="Escape"/);
  assert.equal(app.includes('document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener'), false);
  assert.match(app, /data-export-progress="csv"/);
  assert.match(app, /data-export-progress="json"/);
  assert.match(app, /Huy hiệu thành tích/);
  assert.match(app, /Hồ sơ học sinh/);
  assert.match(app, /Kết quả theo nội dung/);
  assert.match(app, /studentProfileForm/);
  assert.match(css, /\.student-profile-form/);
  assert.match(css, /\.lesson-stat-meter/);
  assert.match(app, /Hoạt động theo khối lớp/);
  assert.match(app, /Tiến bộ trong 7 ngày/);
  assert.match(app, /trend-chart/);
  assert.match(css, /\.trend-chart/);
  assert.match(css, /\.achievement-grid/);
  assert.match(css, /\.grade-progress-track/);
  assert.match(app, /URL\.createObjectURL/);
  assert.ok(app.includes('mime="application/json;charset=utf-8"'));
  assert.ok(app.includes('mime="text/csv;charset=utf-8"'));
  assert.match(css, /@media\(max-width:650px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

import { createLocalBackup, restoreLocalBackup } from "../pro/assets/js/local-backup.mjs";
import { buildTeacherGradebook, buildStudentAcademicProfile, filterTeacherGradebookRows, summarizeProgressPeriods, buildStudentProgressCSV } from "../pro/assets/js/teacher-gradebook.mjs";
import { buildTeacherInsights } from "../pro/assets/js/teacher-insights.mjs";
import { readStudentRoster, addRosterStudent, deleteRosterStudent, parseRosterCSV, previewRosterImport, updateRosterStudent, resolveRosterStudentId } from "../pro/assets/js/teacher-roster.mjs";
import { buildPrintableAssignmentHtml, buildPrintableVersionsHtml, buildPrintableVersionAnswerKey, buildPrintableAnswerSheetsHtml } from "../pro/assets/js/print-assignment.mjs";
import { buildExamVersions, buildVersionAnswerRows } from "../pro/assets/js/exam-versions.mjs";

test("teacher gradebook groups results by student and class and calculates averages", () => {
  const rows=buildTeacherGradebook([
    {studentName:"An",className:"10A1",percent:80,score:8,assignmentTitle:"Bài 1",createdAt:"2026-12-01"},
    {studentName:"An",className:"10A1",percent:60,score:6,assignmentTitle:"Bài 2",createdAt:"2026-12-02"},
    {studentName:"Bình",className:"10A2",percent:90,score:9,assignmentTitle:"Bài 1",createdAt:"2026-12-03"},
    {studentName:"",className:"10A1",percent:100,score:10}
  ]);
  assert.equal(rows.length,2);
  assert.equal(rows[0].studentName,"An");
  assert.equal(rows[0].count,2);
  assert.equal(rows[0].averagePercent,70);
  assert.equal(rows[0].averageScore,7);
  assert.equal(rows[0].bestPercent,80);
  assert.deepEqual(rows[0].assignments,["Bài 1","Bài 2"]);
});
test("student academic profile summarizes chronological test history and assignment progress",()=>{
  const profile=buildStudentAcademicProfile([
    {studentName:"An",className:"10A1",assignmentTitle:"Tế bào",percent:80,score:8,correct:8,total:10,createdAt:"2026-12-02",versionCode:"A"},
    {studentName:"An",className:"10A1",assignmentTitle:"Tế bào",percent:60,score:6,correct:6,total:10,createdAt:"2026-12-01",versionCode:"B"},
    {studentName:"Bình",className:"10A1",assignmentTitle:"Di truyền",percent:100,score:10}
  ],"an","10a1");
  assert.equal(profile.attempts,2);
  assert.equal(profile.averagePercent,70);
  assert.equal(profile.history[0].percent,60);
  assert.equal(profile.subjects[0].bestPercent,80);
});
test("teacher gradebook includes roster students with no results and matches registered learners",()=>{
  const rows=buildTeacherGradebook([{studentName:"lan",className:"10a1",percent:80,score:8,assignmentTitle:"Ôn tập"}],[
    {id:"s1",name:"Lan",className:"10A1",grade:"Lớp 10"},
    {id:"s2",name:"Minh",className:"10A1",grade:"Lớp 10"}
  ]);
  assert.equal(rows.length,2);
  assert.equal(rows[0].registered,true);
  assert.equal(rows[0].rosterStudentId,"s1");
  assert.equal(rows[0].count,1);
  assert.equal(rows[1].studentName,"Minh");
  assert.equal(rows[1].count,0);
  assert.equal(rows[1].averageScore,0);
});

test("teacher roster validates, imports, deduplicates and deletes local students", () => {
  const values=new Map();
  const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
  const first=addRosterStudent({name:"Lan",className:"10A1",grade:"Lớp 10"},storage);
  assert.equal(first.ok,true);
  assert.equal(addRosterStudent({name:"lan",className:"10A1",grade:"Lớp 10"},storage).ok,false);
  assert.equal(readStudentRoster(storage).length,1);
  const parsed=parseRosterCSV("hoten,lop,khoi\nMinh,10A1,10\nHoa,11A2,11");
  assert.equal(parsed.students.length,2);
  assert.equal(parsed.students[0].grade,"Lớp 10");
  assert.equal(deleteRosterStudent(first.student.id,storage),true);
  assert.equal(readStudentRoster(storage).length,0);
});
test("teacher roster is included in local backup allowlist", async () => {
  const source=await read("../pro/assets/js/local-backup.mjs");
  assert.match(source,/bioTeacherStudentRoster: "array"/);
});

test("local backup exports supported stores and restores them without accepting unknown fields", () => {
  const original=globalThis.localStorage, values=new Map();
  globalThis.localStorage={
    getItem:key=>values.has(key)?values.get(key):null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key)
  };
  try {
    values.set("bioProActivity",JSON.stringify([{id:"a",score:2}]));
    values.set("bioProStudentProfile",JSON.stringify({name:"Bạn học",grade:"Lớp 10"}));
    values.set("bioTeacherAnswerResults",JSON.stringify([{id:"result-1",studentName:"Học sinh A",score:8}]));
    const backup=createLocalBackup();
    assert.equal(backup.ok,true);
    assert.equal(backup.keys,3);
    values.set("bioProActivity","[]");
    values.set("bioProStudentProfile","{}");
    values.set("bioTeacherAnswerResults","[]");
    const restored=restoreLocalBackup(backup.json);
    assert.equal(restored.ok,true);
    assert.deepEqual(JSON.parse(values.get("bioProActivity")),[{id:"a",score:2}]);
    assert.equal(JSON.parse(values.get("bioProStudentProfile")).name,"Bạn học");
    assert.equal(JSON.parse(values.get("bioTeacherAnswerResults"))[0].studentName,"Học sinh A");
    assert.equal(restoreLocalBackup("{bad json").ok,false);
    const invalid={app:"hoc-vui-sinh-hoc-pro",version:1,data:{unknownStore:[]}};
    assert.equal(restoreLocalBackup(JSON.stringify(invalid)).ok,false);
  } finally {
    if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;
  }
});

test("printable student paper hides answer key while teacher version includes it and escapes content", () => {
  const assignment={title:"Tế bào <script>",className:"10A1",grade:"Lớp 10",duration:20,questions:[{question:"Câu hỏi & nội dung",options:["A","B","C","D"],correctIndex:2,explanation:"Giải thích <an toàn>"}]};
  const student=buildPrintableAssignmentHtml(assignment,false);
  const teacher=buildPrintableAssignmentHtml(assignment,true);
  assert.match(student,/PHIẾU KIỂM TRA DÀNH CHO HỌC SINH/);
  assert.doesNotMatch(student,/Đáp án: C|Giải thích/);
  assert.match(teacher,/Đáp án: C/);
  assert.match(teacher,/Giải thích &lt;an toàn&gt;/);
  assert.match(student,/Tế bào &lt;script&gt;/);
  assert.equal(buildPrintableAssignmentHtml({questions:[]}),"");
});

test("exam versions are reproducible, reorder questions and options, and remap answer keys", () => {
  const assignment={id:"DRAFT-TEST",title:"Kiểm tra thử",questions:[
    {id:"q1",question:"Một?",options:["A","B","C","D"],correctIndex:2},
    {id:"q2",question:"Hai?",options:["E","F","G","H"],correctIndex:0},
    {id:"q3",question:"Ba?",options:["I","J","K","L"],correctIndex:3}
  ]};
  const versions=buildExamVersions(assignment);
  assert.equal(versions.length,4);
  assert.deepEqual(buildExamVersions(assignment),versions);
  assert.deepEqual(versions.map(v=>v.versionCode),["A","B","C","D"]);
  for(const version of versions){
    assert.equal(version.questions.length,3);
    for(const q of version.questions){
      const original=assignment.questions.find(item=>item.id===q.id);
      assert.deepEqual([...q.options].sort(),[...original.options].sort());
      assert.equal(q.options[q.correctIndex],original.options[original.correctIndex]);
    }
  }
  assert.deepEqual(buildVersionAnswerRows(versions)[0].answers.map(row=>row.number),[1,2,3]);
  assert.match(buildPrintableVersionsHtml(versions),/MÃ ĐỀ A/);
  assert.match(buildPrintableVersionAnswerKey(versions),/MÃ ĐỀ D/);
  assert.equal(buildExamVersions({questions:[]}).length,0);
});

test("printable answer sheets contain blank A-D bubbles for each version without answer keys", () => {
  const versions=buildExamVersions({id:"SHEET-TEST",title:"Bài kiểm tra",className:"10A1",duration:30,questions:[
    {id:"1",question:"Câu một",options:["A","B","C","D"],correctIndex:1},
    {id:"2",question:"Câu hai",options:["E","F","G","H"],correctIndex:3}
  ]});
  const html=buildPrintableAnswerSheetsHtml(versions);
  assert.match(html,/PHIẾU TRẢ LỜI TRẮC NGHIỆM/);
  assert.equal(html.includes("Mã đề: <strong>A</strong>"),true);
  assert.match(html,/aria-label="Chọn A"/);
  assert.match(html,/aria-label="Chọn D"/);
  assert.doesNotMatch(html,/Đáp án đúng|correctIndex|Giải thích/);
  assert.equal(buildPrintableAnswerSheetsHtml([]),"");
});

import { gradeAnswerSequence, normalizeAnswerSequence, parseAnswerCSV, summarizeAnswerResults } from "../pro/assets/js/answer-scoring.mjs";
test("answer grading validates sequences and scores answers",()=>{
 const questions=[{correctIndex:0},{correctIndex:2},{correctIndex:1},{correctIndex:3}];
 const result=gradeAnswerSequence(questions,"A C B -");
 assert.equal(result.ok,true);assert.equal(result.correct,3);assert.equal(result.unanswered,1);assert.equal(result.score,7.5);
 assert.equal(normalizeAnswerSequence("A B",4).ok,false);
});
test("answer CSV parser and class summary validate batch results",()=>{
 const parsed=parseAnswerCSV(`hoten,lop,made,dapan
Nguyen Van A,10A1,A,ABCD
Nguyen Van B,10A2,B,BCDA`);
 assert.equal(parsed.records.length,2);assert.equal(parsed.records[0].versionCode,"A");
 const summary=summarizeAnswerResults([{className:"10A1",percent:80},{className:"10A1",percent:40},{className:"10A2",percent:100}]);
 assert.equal(summary.count,3);assert.equal(summary.average,73);assert.equal(summary.passed,2);assert.equal(summary.byClass.length,2);
});
test("printable answer sheets use two columns for long exams",()=>{
 const versions=buildExamVersions({id:"SHEET-50",title:"Bài kiểm tra",questions:Array.from({length:50},(_,i)=>({id:String(i),question:"Câu "+i,options:["A","B","C","D"],correctIndex:0}))});
 const html=buildPrintableAnswerSheetsHtml(versions);
 assert.equal(html.includes("<th>50</th>"),true);
});

test("teacher grading workspace supports class filters, detailed review and CSV templates",async()=>{
 const source=await read("../pro/assets/js/teacher-assignments.js");
 assert.match(source,/answerClassFilter/);
 assert.match(source,/Xem chi tiết từng câu/);
 assert.match(source,/data-delete-answer/);
 assert.match(source,/downloadAnswerTemplate/);
 assert.match(source,/Câu sai\/bỏ trống/);
});

test("teacher insights build daily trends, class coverage and learning alerts",()=>{
 const insights=buildTeacherInsights([
  {studentName:"An",className:"10A1",percent:80,createdAt:"2026-12-01T08:00:00Z"},
  {studentName:"An",className:"10A1",percent:60,createdAt:"2026-12-02T08:00:00Z"},
  {studentName:"Bình",className:"10A1",percent:40,createdAt:"2026-12-02T09:00:00Z"},
  {studentName:"Ngoài danh sách",className:"10A2",percent:90,createdAt:"2026-12-02T10:00:00Z"}
 ],[
  {name:"An",className:"10A1",grade:"Lớp 10"},
  {name:"Bình",className:"10A1",grade:"Lớp 10"},
  {name:"Chi",className:"10A2",grade:"Lớp 10"}
 ],7);
 assert.equal(insights.trend.length,7);
 assert.equal(insights.trend.at(-1).attempts,3);
 assert.equal(insights.trend.at(-1).average,63);
 assert.equal(insights.alerts.some(row=>row.type==="decline"&&row.studentName==="An"),true);
 assert.equal(insights.alerts.some(row=>row.type==="low"&&row.studentName==="Bình"),true);
 assert.equal(insights.alerts.some(row=>row.type==="missing"&&row.studentName==="Chi"),true);
 assert.equal(insights.classes.find(row=>row.className==="10A1").students,2);
 assert.equal(insights.classes.find(row=>row.className==="10A1").withResults,2);
 assert.equal(insights.classes.find(row=>row.className==="10A2").coveragePercent,50);
});
test("teacher insights module passes JavaScript syntax check",()=>{
 const modulePath=fileURLToPath(new URL("../pro/assets/js/teacher-insights.mjs",import.meta.url));
 execFileSync(process.execPath,["--check",modulePath]);
});
test("teacher workspace exposes learning trend, alerts and class statistics",async()=>{
 const source=await read("../pro/assets/js/teacher-assignments.js");
 assert.match(source,/buildTeacherInsights/);
 assert.match(source,/Diễn biến kết quả và cảnh báo/);
 assert.match(source,/Cảnh báo học tập/);
 assert.match(source,/Thống kê theo lớp/);
});

import { filterTeacherReportRows, buildTeacherReportCSV, buildPrintableTeacherReport } from "../pro/assets/js/teacher-reports.mjs";
test("teacher reports filter by grade or class and export spreadsheet-safe CSV",()=>{
 const rows=[
  {studentName:"An",className:"10A1",grade:"Lớp 10",registered:true,count:2,averageScore:8,averagePercent:80,bestPercent:90,latestAt:"2026-12-01",assignments:["Bài 1"]},
  {studentName:"Bình",className:"11A1",grade:"Lớp 11",registered:true,count:1,averageScore:4,averagePercent:40,bestPercent:40,latestAt:"2026-12-02",assignments:["Bài 2"]},
  {studentName:"=CMD()",className:"10A2",grade:"Lớp 10",registered:true,count:0,assignments:[]}
 ];
 assert.equal(filterTeacherReportRows(rows,"Lớp 10").length,2);
 assert.equal(filterTeacherReportRows(rows,"11A1").length,1);
 const csv=buildTeacherReportCSV(rows,"Lớp 10","2026-12-20");
 assert.equal(csv.charCodeAt(0),0xFEFF);
 assert.match(csv,/'=CMD\(\)/);
 assert.doesNotMatch(csv,/Bình/);
});
test("printable teacher report contains A4 layout, class stats and scoped student results",()=>{
 const html=buildPrintableTeacherReport({
  rows:[{studentName:"An",className:"10A1",grade:"Lớp 10",count:1,averageScore:8,averagePercent:80,bestPercent:80,latestAt:"2026-12-01"}],
  insights:{classes:[{className:"10A1",students:1,withResults:1,coveragePercent:100,attempts:1,averagePercent:80}],alerts:[]},
  scope:"Lớp 10",generatedAt:"20/12/2026"
 });
 assert.match(html,/size:A4 portrait/);
 assert.match(html,/BÁO CÁO KẾT QUẢ HỌC TẬP/);
 assert.match(html,/An/);
 assert.match(html,/10A1/);
});
test("teacher workspace exposes A4 print and scoped report export",async()=>{
 const source=await read("../pro/assets/js/teacher-assignments.js");
 assert.match(source,/buildPrintableTeacherReport/);
 assert.match(source,/printTeacherReport/);
 assert.match(source,/exportTeacherReportCSV/);
 assert.match(source,/teacherReportScope/);
});

test("student academic profile tracks progress by biology topic",()=>{
 const profile=buildStudentAcademicProfile([
  {studentName:"An",className:"10A1",assignmentTitle:"Bài 1",topic:"Tế bào",percent:80,createdAt:"2026-12-01"},
  {studentName:"An",className:"10A1",assignmentTitle:"Bài 2",topic:"Tế bào",percent:60,createdAt:"2026-12-02"},
  {studentName:"An",className:"10A1",assignmentTitle:"Bài 3",topic:"Di truyền",percent:100,createdAt:"2026-12-03"}
 ],"An","10A1");
 assert.equal(profile.topics.length,2);
 assert.equal(profile.topics.find(row=>row.title==="Tế bào").averagePercent,70);
 assert.equal(profile.topics.find(row=>row.title==="Di truyền").bestPercent,100);
 assert.equal(profile.history[0].topic,"Tế bào");
});

test("teacher gradebook filters by grade, class, topic and student name",()=>{
 const rows=buildTeacherGradebook([
  {studentName:"An Bình",className:"10A1",grade:"Lớp 10",topic:"Tế bào",percent:80},
  {studentName:"Bình",className:"11A1",grade:"Lớp 11",topic:"Di truyền",percent:70}
 ]);
 assert.equal(filterTeacherGradebookRows(rows,{grade:"Lớp 10"}).length,1);
 assert.equal(filterTeacherGradebookRows(rows,{className:"11A1"}).length,1);
 assert.equal(filterTeacherGradebookRows(rows,{topic:"Tế bào"}).length,1);
 assert.equal(filterTeacherGradebookRows(rows,{query:"an b"}).length,1);
});
test("progress period comparison calculates current and previous windows",()=>{
 const now=new Date("2026-12-20T00:00:00Z");
 const summary=summarizeProgressPeriods([
  {percent:80,createdAt:"2026-12-10T00:00:00Z"},
  {percent:60,createdAt:"2026-12-15T00:00:00Z"},
  {percent:40,createdAt:"2026-12-05T00:00:00Z"}
 ],10,now);
 assert.equal(summary.current.count,2);
 assert.equal(summary.current.averagePercent,70);
 assert.equal(summary.previous.count,1);
 assert.equal(summary.previous.averagePercent,40);
 assert.equal(summary.difference,30);
});
test("teacher gradebook UI exposes responsive filters and period comparison",async()=>{
 const [source,css]=await Promise.all([read("../pro/assets/js/teacher-assignments.js"),read("../pro/assets/css/pro.css")]);
 assert.match(source,/gradebookGrade/);
 assert.match(source,/gradebookClass/);
 assert.match(source,/gradebookTopic/);
 assert.match(source,/gradebookSearch/);
 assert.match(source,/So sánh /);
 assert.match(css,/\.gradebook-filters/);
});


test("individual student progress CSV includes topic summaries and protects spreadsheet formulas",()=>{
 const profile=buildStudentAcademicProfile([
  {studentName:"=An",className:"10A1",assignmentTitle:"Bài 1",topic:"Tế bào",percent:80,score:8,correct:8,total:10,createdAt:"2026-12-01",versionCode:"A"},
  {studentName:"=An",className:"10A1",assignmentTitle:"Bài 2",topic:"Tế bào",percent:60,score:6,correct:6,total:10,createdAt:"2026-12-02",versionCode:"B"}
 ],"=An","10A1");
 const csv=buildStudentProgressCSV(profile,"2026-12-20");
 assert.equal(csv.charCodeAt(0),0xFEFF);
 assert.match(csv,/'=An/);
 assert.match(csv,/TỔNG HỢP THEO CHỦ ĐỀ/);
 assert.match(csv,/LỊCH SỬ KIỂM TRA/);
 assert.match(csv,/Tế bào/);
 assert.equal(buildStudentProgressCSV({}),"");
});
test("student profile exposes topic progress bars and individual CSV export",async()=>{
 const [source,style]=await Promise.all([read("../pro/assets/js/teacher-assignments.js"),read("../pro/assets/css/pro.css")]);
 assert.match(source,/data-export-student/);
 assert.match(source,/buildStudentProgressCSV/);
 assert.match(source,/student-topic-progress/);
 assert.match(style,/\.student-topic-track/);
});


test("teacher roster CSV supports quoted commas, escaped quotes and multiline names",()=>{
 const parsed=parseRosterCSV('\uFEFFhoten,lop,khoi\r\n"Doe, An","10A1",10\r\n"Lan ""Bé""\nNguyễn",11A2,11');
 assert.equal(parsed.errors.length,0);
 assert.equal(parsed.students.length,2);
 assert.equal(parsed.students[0].name,"Doe, An");
 assert.equal(parsed.students[0].className,"10A1");
 assert.equal(parsed.students[1].name,'Lan "Bé"\nNguyễn');
 assert.equal(parsed.students[1].grade,"Lớp 11");
});
test("teacher roster CSV rejects malformed quoting and validates field limits",()=>{
 const malformed=parseRosterCSV('hoten,lop,khoi\n"Lan,10A1,10');
 assert.equal(malformed.students.length,0);
 assert.match(malformed.errors[0],/chưa đóng/);
 const invalid=parseRosterCSV('hoten,lop,khoi\n'+("A".repeat(81))+",10A1,10\nMinh,11A1,13");
 assert.equal(invalid.students.length,0);
 assert.equal(invalid.errors.length,2);
});
test("teacher roster CSV skips blank records and accepts alternate header aliases",()=>{
 const parsed=parseRosterCSV('name,class,grade\n\nMinh,12A1,12\n');
 assert.deepEqual(parsed.students,[{name:"Minh",className:"12A1",grade:"Lớp 12"}]);
 assert.deepEqual(parseRosterCSV('hoten,lop\nLan,10A1').students,[]);
});

test("teacher roster import preview marks existing and within-file duplicates",()=>{
 const existing=[{id:"1",name:"Nguyễn An",className:"10A1",grade:"Lớp 10"}];
 const rows=previewRosterImport([
  {name:"Nguyễn An",className:"10A1",grade:"Lớp 10"},
  {name:"Trần Bình",className:"10A1",grade:"Lớp 10"},
  {name:"Trần Bình",className:"10A1",grade:"Lớp 10"}
 ],existing);
 assert.deepEqual(rows.map(row=>row.duplicate),[true,false,true]);
 assert.deepEqual(rows.map(row=>row.selected),[false,true,false]);
});
test("teacher roster screen previews CSV and requires confirmation before writing",async()=>{
 const source=await read("../pro/assets/js/teacher-assignments.js");
 assert.match(source,/Xem trước danh sách nhập/);
 assert.match(source,/confirmRosterImport/);
 assert.match(source,/previewRosterImport/);
 assert.match(source,/data-roster-import/);
});

test("teacher roster updates learner details, rejects duplicates and preserves stable id",()=>{
 const values=new Map();
 const store={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))};
 const first=addRosterStudent({name:"Nguyễn An",className:"10A1",grade:"Lớp 10"},store);
 addRosterStudent({name:"Trần Bình",className:"10A1",grade:"Lớp 10"},store);
 const updated=updateRosterStudent(first.student.id,{name:"Nguyễn An",className:"10A2",grade:"Lớp 10"},store);
 assert.equal(updated.ok,true);
 assert.equal(updated.student.id,first.student.id);
 assert.equal(readStudentRoster(store).find(row=>row.id===first.student.id).className,"10A2");
 assert.equal(updateRosterStudent(first.student.id,{name:"Trần Bình",className:"10A1",grade:"Lớp 10"},store).ok,false);
 assert.equal(readStudentRoster(store).length,2);
});
test("teacher roster update keeps the old record when storage write fails",()=>{
 const values=new Map();
 const readable={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))};
 const added=addRosterStudent({name:"Lê Minh",className:"10A1",grade:"Lớp 10"},readable);
 assert.equal(added.ok,true);
 const before=readStudentRoster(readable);
 const failing={getItem:key=>values.get(key)??null,setItem:()=>{throw new Error("quota");}};
 const result=updateRosterStudent(added.student.id,{name:"Lê Minh",className:"10A2",grade:"Lớp 10"},failing);
 assert.equal(result.ok,false);
 assert.deepEqual(readStudentRoster(readable),before);
});

test("teacher roster UI provides edit action and carries updated identity into saved results",async()=>{
 const source=await read("../pro/assets/js/teacher-assignments.js");
 assert.match(source,/id="rosterSearch"/);
 assert.match(source,/data-roster-row/);
 assert.match(source,/applyRosterSearch/);
 assert.match(source,/id="rosterGradeFilter"/);
 assert.match(source,/id="rosterClassFilter"/);
 assert.match(source,/data-toggle-assignment/);
 assert.match(source,/id="assignmentRecipients"/);
 assert.match(source,/data-assignment-student/);
 assert.match(source,/assignedStudentIds/);
 assert.match(source,/assignment-recipient-status/);
 assert.match(source,/assignmentId===selected.id/);
 assert.match(source,/done\.has\(row\.id\)/);
 assert.match(source,/Chưa có kết quả chấm/);
 assert.match(source,/Chỉ tính kết quả gắn đúng mã bài và mã học sinh/);
 assert.match(source,/id="assignmentProgressFilter"/);
 assert.match(source,/data-progress-status/);
 assert.match(source,/id="exportAssignmentProgress"/);
 assert.match(source,/tien-do-"\+selected\.id/);
 assert.match(source,/renderAssignmentRecipients/);
 assert.match(source,/học sinh được chọn/);
 assert.match(source,/item.status==="published"/);
 assert.match(source,/publishedAt:publish\?new Date\(\)\.toISOString\(\):null/);
 assert.match(source,/chưa gửi thông báo hoặc đồng bộ tới tài khoản học sinh/);
 assert.match(source,/data-grade=/);
 assert.match(source,/data-class=/);
 assert.match(source,/rosterGradeFilter\?\.addEventListener\("change",applyRosterSearch\)/);
 assert.match(source,/rosterClassFilter\?\.addEventListener\("change",applyRosterSearch\)/);
 assert.match(source,/data-edit-student/);
 assert.match(source,/updateRosterStudent/);
 assert.match(source,/row\.studentId===student\.id/);
 assert.match(source,/studentId:resolveStudentId\(/);
 assert.match(source,/legacyMatches/);
});

test("teacher roster resolves a stable id only for one exact normalized name and class match",()=>{
 const roster=[{id:"stu-1",name:"Nguyễn An",className:"10A1"},{id:"stu-2",name:"Trần Bình",className:"10A1"}];
 assert.equal(resolveRosterStudentId(roster," Nguyễn An ","10A1"),"stu-1");
 assert.equal(resolveRosterStudentId(roster,"Nguyễn An","10A2"),"");
 assert.equal(resolveRosterStudentId([...roster,{id:"stu-3",name:"Nguyễn An",className:"10A1"}],"Nguyễn An","10A1"),"");
});

test("gradebook separates stable student IDs and does not attach ambiguous legacy results",()=>{
 const roster=[
  {id:"stu-a",name:"Nguyễn An",className:"10A1",grade:"Lớp 10"},
  {id:"stu-b",name:"Nguyễn An",className:"10A1",grade:"Lớp 10"}
 ];
 const rows=buildTeacherGradebook([
  {studentId:"stu-a",studentName:"An cũ",className:"10A0",percent:80,score:8,assignmentTitle:"Bài A"},
  {studentId:"stu-b",studentName:"Nguyễn An",className:"10A1",percent:40,score:4,assignmentTitle:"Bài B"},
  {studentName:"Nguyễn An",className:"10A1",percent:100,score:10,assignmentTitle:"Kết quả cũ"}
 ],roster);
 assert.equal(rows.length,3);
 assert.equal(rows.find(row=>row.rosterStudentId==="stu-a").count,1);
 assert.equal(rows.find(row=>row.rosterStudentId==="stu-b").count,1);
 const legacy=rows.find(row=>!row.registered);
 assert.equal(legacy.count,1);
 assert.equal(legacy.rosterStudentId,"");
});

test("student profile selects stable ID history and only uniquely matched legacy history",()=>{
 const roster=[
  {id:"stu-a",name:"Nguyễn An",className:"10A1"},
  {id:"stu-b",name:"Nguyễn An",className:"10A1"}
 ];
 const results=[
  {studentId:"stu-a",studentName:"An cũ",className:"10A0",percent:80,assignmentTitle:"Theo ID"},
  {studentId:"stu-b",studentName:"Nguyễn An",className:"10A1",percent:20,assignmentTitle:"ID khác"},
  {studentName:"Nguyễn An",className:"10A1",percent:100,assignmentTitle:"Legacy mơ hồ"}
 ];
 const profile=buildStudentAcademicProfile(results,"Nguyễn An","10A1","stu-a",roster);
 assert.equal(profile.attempts,1);
 assert.equal(profile.history[0].assignmentTitle,"Theo ID");
 const uniqueRoster=[{id:"stu-a",name:"Nguyễn An",className:"10A1"}];
 const unique=buildStudentAcademicProfile(results,"Nguyễn An","10A1","stu-a",uniqueRoster);
 assert.equal(unique.attempts,2);
 assert.equal(unique.averagePercent,90);
});

test("teacher insights group results by stable ID and isolate ambiguous legacy records",()=>{
 const roster=[
  {id:"stu-a",name:"Nguyễn An",className:"10A1",grade:"Lớp 10"},
  {id:"stu-b",name:"Nguyễn An",className:"10A1",grade:"Lớp 10"}
 ];
 const insights=buildTeacherInsights([
  {studentId:"stu-a",studentName:"Tên cũ",className:"Lớp cũ",percent:80,createdAt:"2026-12-01T08:00:00Z"},
  {studentId:"stu-b",studentName:"Nguyễn An",className:"10A1",percent:30,createdAt:"2026-12-01T09:00:00Z"},
  {studentName:"Nguyễn An",className:"10A1",percent:100,createdAt:"2026-12-01T10:00:00Z"}
 ],roster,7);
 assert.equal(insights.students,3);
 assert.equal(insights.studentsWithResults,3);
 assert.equal(insights.alerts.some(row=>row.type==="low"&&row.studentId==="stu-b"),true);
 assert.equal(insights.alerts.some(row=>row.type==="low"&&row.studentId==="stu-a"),false);
 assert.equal(insights.classes.find(row=>row.className==="10A1").students,3);
 assert.equal(insights.classes.find(row=>row.className==="10A1").withResults,3);
});

test("teacher report exports stable student IDs and scopes duplicate-name alerts by ID",()=>{
 const rows=[
  {rosterStudentId:"stu-a",studentName:"Nguyễn An",className:"10A1",grade:"Lớp 10",registered:true,count:1,averageScore:8,averagePercent:80,bestPercent:80,assignments:[]},
  {rosterStudentId:"stu-b",studentName:"Nguyễn An",className:"10A1",grade:"Lớp 10",registered:true,count:1,averageScore:4,averagePercent:40,bestPercent:40,assignments:[]}
 ];
 const insights={classes:[{className:"10A1",students:2,withResults:2,coveragePercent:100,attempts:2,averagePercent:60}],alerts:[
  {studentId:"stu-a",studentName:"Nguyễn An",className:"10A1",message:"Cảnh báo A"},
  {studentId:"stu-b",studentName:"Nguyễn An",className:"10A1",message:"Cảnh báo B"}
 ]};
 const csv=buildTeacherReportCSV(rows,"Lớp 10","2026-12-28");
 assert.match(csv,/"Mã học sinh"/);
 assert.match(csv,/"stu-a"/);
 assert.match(csv,/"stu-b"/);
 const html=buildPrintableTeacherReport({rows,insights,scope:"10A1",generatedAt:"28/12/2026"});
 assert.match(html,/Mã học sinh/);
 assert.match(html,/stu-a/);
 assert.match(html,/stu-b/);
 assert.match(html,/Cảnh báo A/);
 assert.match(html,/Cảnh báo B/);
 const scoped=buildPrintableTeacherReport({rows:[rows[0]],insights,scope:"10A1",generatedAt:"28/12/2026"});
 assert.match(scoped,/Cảnh báo A/);
 assert.doesNotMatch(scoped,/Cảnh báo B/);
});
