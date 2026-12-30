const clean=value=>String(value??"").trim();
const numeric=value=>Number.isFinite(Number(value))?Number(value):0;
const keyOf=(name,className)=>clean(className).normalize("NFKC").toLocaleLowerCase("vi")+"|"+clean(name).normalize("NFKC").toLocaleLowerCase("vi");

function normalizedKey(value){return clean(value).normalize("NFKC").toLocaleLowerCase("vi");}
function uniqueRosterId(roster,name,className){
  const targetName=normalizedKey(name),targetClass=normalizedKey(className);
  if(!targetName||!targetClass)return "";
  const matches=(Array.isArray(roster)?roster:[]).filter(row=>normalizedKey(row?.name)===targetName&&normalizedKey(row?.className)===targetClass&&clean(row?.id));
  return matches.length===1?clean(matches[0].id):"";
}

export function buildTeacherGradebook(results,roster=[]){
  const groups=new Map(),rosterById=new Map();
  (Array.isArray(roster)?roster:[]).forEach(student=>{
    const studentName=clean(student?.name),className=clean(student?.className),id=clean(student?.id);
    if(!studentName||!className)return;
    const key=id?"id:"+id:"legacy:"+keyOf(studentName,className);
    if(id)rosterById.set(id,student);
    if(!groups.has(key))groups.set(key,{studentName,className,grade:clean(student.grade),rosterStudentId:id,registered:!!id,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set(),topics:new Set()});
  });
  (Array.isArray(results)?results:[]).forEach(row=>{
    const studentName=clean(row?.studentName),className=clean(row?.className),id=clean(row?.studentId);
    if(!id&&(!studentName||!className))return;
    const matchedId=id||uniqueRosterId(roster,studentName,className);
    const key=matchedId?"id:"+matchedId:"legacy:"+keyOf(studentName,className);
    const registeredStudent=rosterById.get(matchedId);
    const item=groups.get(key)||{studentName:clean(registeredStudent?.name)||studentName,className:clean(registeredStudent?.className)||className,grade:clean(registeredStudent?.grade)||clean(row.grade),rosterStudentId:matchedId,registered:!!registeredStudent,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set(),topics:new Set()};
    if(registeredStudent){item.studentName=clean(registeredStudent.name);item.className=clean(registeredStudent.className);item.grade=clean(registeredStudent.grade)||item.grade;item.rosterStudentId=matchedId;item.registered=true;}
    const percent=Math.max(0,Math.min(100,numeric(row.percent)));
    item.count++;item.totalPercent+=percent;item.totalScore+=numeric(row.score);
    item.bestPercent=Math.max(item.bestPercent,percent);
    if(row.createdAt&&(!item.latestAt||String(row.createdAt)>item.latestAt))item.latestAt=String(row.createdAt);
    if(clean(row.assignmentTitle))item.assignments.add(clean(row.assignmentTitle));
    if(clean(row.topic))item.topics.add(clean(row.topic));
    if(!item.grade&&clean(row.grade))item.grade=clean(row.grade);
    groups.set(key,item);
  });
  return [...groups.values()].map(item=>({
    studentName:item.studentName,className:item.className,grade:item.grade,rosterStudentId:item.rosterStudentId,
    registered:item.registered,count:item.count,
    averagePercent:item.count?Math.round(item.totalPercent/item.count):0,
    averageScore:item.count?Number((item.totalScore/item.count).toFixed(2)):0,
    bestPercent:item.bestPercent,latestAt:item.latestAt,
    assignments:[...item.assignments].sort((a,b)=>a.localeCompare(b,"vi")),
    topics:[...item.topics].sort((a,b)=>a.localeCompare(b,"vi"))
  })).sort((a,b)=>a.className.localeCompare(b.className,"vi")||a.studentName.localeCompare(b.studentName,"vi")||a.rosterStudentId.localeCompare(b.rosterStudentId));
}

export function buildStudentAcademicProfile(results,studentName,className,studentId="",roster=[]){
  const target=keyOf(studentName,className),id=clean(studentId);
  const attempts=(Array.isArray(results)?results:[]).filter(row=>{
    if(id){
      if(clean(row?.studentId))return clean(row.studentId)===id;
      return uniqueRosterId(roster,row?.studentName,row?.className)===id;
    }
    return !clean(row?.studentId)&&keyOf(row?.studentName,row?.className)===target;
  })
    .map(row=>({assignmentTitle:clean(row.assignmentTitle)||"Bài kiểm tra",topic:clean(row.topic)||"Chưa phân loại",score:numeric(row.score),percent:Math.max(0,Math.min(100,numeric(row.percent))),correct:numeric(row.correct),total:numeric(row.total),createdAt:clean(row.createdAt),versionCode:clean(row.versionCode)}))
    .sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const byAssignment=new Map(),byTopic=new Map();
  attempts.forEach(row=>{const key=row.assignmentTitle;const item=byAssignment.get(key)||{title:key,count:0,totalPercent:0,bestPercent:0};item.count++;item.totalPercent+=row.percent;item.bestPercent=Math.max(item.bestPercent,row.percent);byAssignment.set(key,item);const topicKey=row.topic,topic=byTopic.get(topicKey)||{title:topicKey,count:0,totalPercent:0,bestPercent:0};topic.count++;topic.totalPercent+=row.percent;topic.bestPercent=Math.max(topic.bestPercent,row.percent);byTopic.set(topicKey,topic);});
  return {
    studentId:id,studentName:clean(studentName),className:clean(className),attempts:attempts.length,
    averagePercent:attempts.length?Math.round(attempts.reduce((sum,row)=>sum+row.percent,0)/attempts.length):0,
    latestAt:attempts.at(-1)?.createdAt||"",
    history:attempts,
    subjects:[...byAssignment.values()].map(item=>({...item,averagePercent:Math.round(item.totalPercent/item.count)})).sort((a,b)=>a.title.localeCompare(b.title,"vi")),
    topics:[...byTopic.values()].map(item=>({...item,averagePercent:Math.round(item.totalPercent/item.count)})).sort((a,b)=>a.title.localeCompare(b.title,"vi"))
  };
}

export function filterTeacherGradebookRows(rows,{grade="",className="",topic="",query=""}={}){
  const search=clean(query).normalize("NFKC").toLocaleLowerCase("vi");
  return (Array.isArray(rows)?rows:[]).filter(row=>{
    if(grade&&clean(row.grade)!==grade)return false;
    if(className&&clean(row.className)!==className)return false;
    if(topic&&!(Array.isArray(row.topics)?row.topics:[]).includes(topic))return false;
    if(search&&!clean(row.studentName).normalize("NFKC").toLocaleLowerCase("vi").includes(search))return false;
    return true;
  });
}

export function summarizeProgressPeriods(results,days=30,now=new Date()){
  const span=Math.max(1,Math.min(365,Number(days)||30));
  const end=now instanceof Date?now.getTime():new Date(now).getTime();
  const start=end-span*86400000,previousStart=start-span*86400000;
  const rows=(Array.isArray(results)?results:[]).filter(row=>{
    const time=Date.parse(row?.createdAt||"");
    return Number.isFinite(time)&&time>=previousStart&&time<=end;
  });
  const summarize=list=>({
    count:list.length,
    averagePercent:list.length?Math.round(list.reduce((sum,row)=>sum+Math.max(0,Math.min(100,numeric(row.percent))),0)/list.length):0
  });
  const current=summarize(rows.filter(row=>Date.parse(row.createdAt)>=start));
  const previous=summarize(rows.filter(row=>Date.parse(row.createdAt)<start));
  return {
    days:span,current,previous,
    difference:current.count&&previous.count?current.averagePercent-previous.averagePercent:null,
    hasComparison:current.count>0&&previous.count>0
  };
}


const csvCell=value=>{let text=String(value??"");if(/^[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
export function buildStudentProgressCSV(profile,generatedAt=new Date().toISOString()){
  if(!profile||!profile.studentName||!profile.className)return "";
  const rows=[
    ["BÁO CÁO TIẾN BỘ HỌC TẬP",""],
    ["Học sinh",profile.studentName],["Lớp",profile.className],
    ["Số lượt kiểm tra",profile.attempts],["Điểm trung bình (%)",profile.averagePercent],
    ["Ngày xuất",generatedAt],[],
    ["TỔNG HỢP THEO CHỦ ĐỀ"],["Chủ đề","Số lượt","Điểm trung bình (%)","Cao nhất (%)"],
    ...(profile.topics||[]).map(item=>[item.title,item.count,item.averagePercent,item.bestPercent]),
    [],["LỊCH SỬ KIỂM TRA"],["Ngày","Bài kiểm tra","Chủ đề","Mã đề","Điểm /10","Tỷ lệ (%)","Đúng","Tổng câu"],
    ...(profile.history||[]).map(item=>[item.createdAt,item.assignmentTitle,item.topic,item.versionCode,item.score,item.percent,item.correct,item.total])
  ];
  return "\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n");
}
