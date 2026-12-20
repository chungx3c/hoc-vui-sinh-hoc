const clean=value=>String(value??"").trim();
const numeric=value=>Number.isFinite(Number(value))?Number(value):0;
const keyOf=(name,className)=>clean(className).normalize("NFKC").toLocaleLowerCase("vi")+"|"+clean(name).normalize("NFKC").toLocaleLowerCase("vi");

export function buildTeacherGradebook(results,roster=[]){
  const groups=new Map();
  (Array.isArray(roster)?roster:[]).forEach(student=>{
    const studentName=clean(student?.name),className=clean(student?.className);
    if(!studentName||!className)return;
    groups.set(keyOf(studentName,className),{studentName,className,grade:clean(student.grade),rosterStudentId:clean(student.id),registered:true,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set(),topics:new Set()});
  });
  (Array.isArray(results)?results:[]).forEach(row=>{
    const studentName=clean(row?.studentName),className=clean(row?.className);
    if(!studentName||!className)return;
    const key=keyOf(studentName,className);
    const item=groups.get(key)||{studentName,className,grade:"",rosterStudentId:"",registered:false,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set(),topics:new Set()};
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
  })).sort((a,b)=>a.className.localeCompare(b.className,"vi")||a.studentName.localeCompare(b.studentName,"vi"));
}

export function buildStudentAcademicProfile(results,studentName,className){
  const target=keyOf(studentName,className);
  const attempts=(Array.isArray(results)?results:[]).filter(row=>keyOf(row?.studentName,row?.className)===target)
    .map(row=>({assignmentTitle:clean(row.assignmentTitle)||"Bài kiểm tra",topic:clean(row.topic)||"Chưa phân loại",score:numeric(row.score),percent:Math.max(0,Math.min(100,numeric(row.percent))),correct:numeric(row.correct),total:numeric(row.total),createdAt:clean(row.createdAt),versionCode:clean(row.versionCode)}))
    .sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const byAssignment=new Map(),byTopic=new Map();
  attempts.forEach(row=>{const key=row.assignmentTitle;const item=byAssignment.get(key)||{title:key,count:0,totalPercent:0,bestPercent:0};item.count++;item.totalPercent+=row.percent;item.bestPercent=Math.max(item.bestPercent,row.percent);byAssignment.set(key,item);const topicKey=row.topic,topic=byTopic.get(topicKey)||{title:topicKey,count:0,totalPercent:0,bestPercent:0};topic.count++;topic.totalPercent+=row.percent;topic.bestPercent=Math.max(topic.bestPercent,row.percent);byTopic.set(topicKey,topic);});
  return {
    studentName:clean(studentName),className:clean(className),attempts:attempts.length,
    averagePercent:attempts.length?Math.round(attempts.reduce((sum,row)=>sum+row.percent,0)/attempts.length):0,
    latestAt:attempts.at(-1)?.createdAt||"",
    history:attempts,
    subjects:[...byAssignment.values()].map(item=>({...item,averagePercent:Math.round(item.totalPercent/item.count)})).sort((a,b)=>a.title.localeCompare(b.title,"vi")),
    topics:[...byTopic.values()].map(item=>({...item,averagePercent:Math.round(item.totalPercent/item.count)})).sort((a,b)=>a.title.localeCompare(b.title,"vi"))
  };
}
