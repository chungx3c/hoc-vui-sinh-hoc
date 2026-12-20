const clean=value=>String(value??"").trim();
const numeric=value=>Number.isFinite(Number(value))?Number(value):0;
const keyOf=(name,className)=>clean(className).normalize("NFKC").toLocaleLowerCase("vi")+"|"+clean(name).normalize("NFKC").toLocaleLowerCase("vi");

export function buildTeacherGradebook(results,roster=[]){
  const groups=new Map();
  (Array.isArray(roster)?roster:[]).forEach(student=>{
    const studentName=clean(student?.name),className=clean(student?.className);
    if(!studentName||!className)return;
    groups.set(keyOf(studentName,className),{studentName,className,grade:clean(student.grade),rosterStudentId:clean(student.id),registered:true,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set()});
  });
  (Array.isArray(results)?results:[]).forEach(row=>{
    const studentName=clean(row?.studentName),className=clean(row?.className);
    if(!studentName||!className)return;
    const key=keyOf(studentName,className);
    const item=groups.get(key)||{studentName,className,grade:"",rosterStudentId:"",registered:false,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set()};
    const percent=Math.max(0,Math.min(100,numeric(row.percent)));
    item.count++;item.totalPercent+=percent;item.totalScore+=numeric(row.score);
    item.bestPercent=Math.max(item.bestPercent,percent);
    if(row.createdAt&&(!item.latestAt||String(row.createdAt)>item.latestAt))item.latestAt=String(row.createdAt);
    if(clean(row.assignmentTitle))item.assignments.add(clean(row.assignmentTitle));
    groups.set(key,item);
  });
  return [...groups.values()].map(item=>({
    studentName:item.studentName,className:item.className,grade:item.grade,rosterStudentId:item.rosterStudentId,
    registered:item.registered,count:item.count,
    averagePercent:item.count?Math.round(item.totalPercent/item.count):0,
    averageScore:item.count?Number((item.totalScore/item.count).toFixed(2)):0,
    bestPercent:item.bestPercent,latestAt:item.latestAt,
    assignments:[...item.assignments].sort((a,b)=>a.localeCompare(b,"vi"))
  })).sort((a,b)=>a.className.localeCompare(b.className,"vi")||a.studentName.localeCompare(b.studentName,"vi"));
}
