const clean=value=>String(value??"").trim();
const numeric=value=>Number.isFinite(Number(value))?Number(value):0;

export function buildTeacherGradebook(results){
  const groups=new Map();
  (Array.isArray(results)?results:[]).forEach(row=>{
    const studentName=clean(row?.studentName),className=clean(row?.className);
    if(!studentName||!className)return;
    const key=className.normalize("NFKC").toLocaleLowerCase("vi")+"|"+studentName.normalize("NFKC").toLocaleLowerCase("vi");
    const item=groups.get(key)||{studentName,className,count:0,totalPercent:0,totalScore:0,bestPercent:0,latestAt:"",assignments:new Set()};
    const percent=Math.max(0,Math.min(100,numeric(row.percent)));
    item.count++;item.totalPercent+=percent;item.totalScore+=numeric(row.score);
    item.bestPercent=Math.max(item.bestPercent,percent);
    if(row.createdAt&&(!item.latestAt||String(row.createdAt)>item.latestAt))item.latestAt=String(row.createdAt);
    if(clean(row.assignmentTitle))item.assignments.add(clean(row.assignmentTitle));
    groups.set(key,item);
  });
  return [...groups.values()].map(item=>({
    studentName:item.studentName,className:item.className,count:item.count,
    averagePercent:Math.round(item.totalPercent/item.count),
    averageScore:Number((item.totalScore/item.count).toFixed(2)),
    bestPercent:item.bestPercent,latestAt:item.latestAt,
    assignments:[...item.assignments].sort((a,b)=>a.localeCompare(b,"vi"))
  })).sort((a,b)=>a.className.localeCompare(b.className,"vi")||a.studentName.localeCompare(b.studentName,"vi"));
}
