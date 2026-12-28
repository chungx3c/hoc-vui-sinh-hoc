const clean=value=>String(value??"").trim();
const clamp=value=>Math.max(0,Math.min(100,Number.isFinite(Number(value))?Number(value):0));
const dateKey=value=>{const text=clean(value);return /^\d{4}-\d{2}-\d{2}/.test(text)?text.slice(0,10):"";};
const localKey=(name,className)=>clean(className).normalize("NFKC").toLocaleLowerCase("vi")+"|"+clean(name).normalize("NFKC").toLocaleLowerCase("vi");

function normalizedStudentKey(value){return clean(value).normalize("NFKC").toLocaleLowerCase("vi");}
function uniqueRosterStudent(roster,name,className){
  const targetName=normalizedStudentKey(name),targetClass=normalizedStudentKey(className);
  if(!targetName||!targetClass)return null;
  const matches=(Array.isArray(roster)?roster:[]).filter(row=>normalizedStudentKey(row?.name)===targetName&&normalizedStudentKey(row?.className)===targetClass);
  return matches.length===1?matches[0]:null;
}
function studentKey(row){
  const id=clean(row?.studentId);
  return id?"id:"+id:"legacy:"+localKey(row?.studentName,row?.className);
}

export function buildTeacherInsights(results,roster=[],days=14){
  const rosterRows=(Array.isArray(roster)?roster:[]).filter(row=>clean(row?.name)&&clean(row?.className));
  const rosterById=new Map(rosterRows.filter(row=>clean(row.id)).map(row=>[clean(row.id),row]));
  const rows=(Array.isArray(results)?results:[]).filter(row=>(clean(row?.studentName)&&clean(row?.className)||clean(row?.studentId))&&dateKey(row?.createdAt))
    .map(row=>{
      const id=clean(row?.studentId),registered=id?rosterById.get(id):uniqueRosterStudent(rosterRows,row?.studentName,row?.className);
      return {...row,studentId:id||clean(registered?.id),studentName:clean(registered?.name)||clean(row?.studentName),className:clean(registered?.className)||clean(row?.className),day:dateKey(row.createdAt),percent:clamp(row.percent)};
    });
  const dayCount=Math.max(7,Math.min(60,Math.floor(Number(days)||14)));
  const latestDay=rows.reduce((latest,row)=>row.day>latest?row.day:latest,"")||new Date().toISOString().slice(0,10);
  const end=new Date(latestDay+"T00:00:00Z");
  const trend=Array.from({length:dayCount},(_,index)=>{
    const date=new Date(end);date.setUTCDate(end.getUTCDate()-dayCount+1+index);
    const day=date.toISOString().slice(0,10),items=rows.filter(row=>row.day===day);
    return {date:day,attempts:items.length,average:items.length?Math.round(items.reduce((sum,row)=>sum+row.percent,0)/items.length):0};
  });
  const grouped=new Map();
  rows.forEach(row=>{
    const key=studentKey(row),item=grouped.get(key)||{studentId:clean(row.studentId),studentName:clean(row.studentName),className:clean(row.className),attempts:[]};
    item.attempts.push(row);grouped.set(key,item);
  });
  const alerts=[];
  rosterRows.forEach(student=>{
    const key=clean(student.id)?"id:"+clean(student.id):"legacy:"+localKey(student.name,student.className),item=grouped.get(key);
    if(!item?.attempts.length){alerts.push({type:"missing",studentId:clean(student.id),studentName:clean(student.name),className:clean(student.className),message:"Chưa có kết quả được ghi nhận"});return;}
    const attempts=[...item.attempts].sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
    const average=Math.round(attempts.reduce((sum,row)=>sum+row.percent,0)/attempts.length);
    if(average<50)alerts.push({type:"low",studentId:clean(student.id),studentName:clean(student.name),className:clean(student.className),average,message:"Điểm trung bình dưới 50%"});
    if(attempts.length>=2){
      const previous=attempts.at(-2).percent,last=attempts.at(-1).percent,drop=previous-last;
      if(drop>=15)alerts.push({type:"decline",studentId:clean(student.id),studentName:clean(student.name),className:clean(student.className),drop,previous,last,message:"Kết quả gần nhất giảm "+drop+" điểm phần trăm"});
    }
  });
  const allStudents=new Map();
  rosterRows.forEach(row=>allStudents.set(clean(row.id)?"id:"+clean(row.id):"legacy:"+localKey(row.name,row.className),{studentName:clean(row.name),className:clean(row.className),grade:clean(row.grade)}));
  grouped.forEach((row,key)=>{if(!allStudents.has(key))allStudents.set(key,{studentName:row.studentName,className:row.className,grade:""});});
  const classMap=new Map();
  allStudents.forEach((student,key)=>{
    const classKey=student.className,item=classMap.get(classKey)||{className:classKey,students:0,withResults:0,totalPercent:0,attempts:0};
    item.students++;
    const result=grouped.get(key);
    if(result?.attempts.length){item.withResults++;item.attempts+=result.attempts.length;item.totalPercent+=result.attempts.reduce((sum,row)=>sum+row.percent,0);}
    classMap.set(classKey,item);
  });
  const classes=[...classMap.values()].map(item=>({...item,averagePercent:item.attempts?Math.round(item.totalPercent/item.attempts):0,coveragePercent:item.students?Math.round(item.withResults/item.students*100):0})).sort((a,b)=>a.className.localeCompare(b.className,"vi"));
  return {trend,alerts,classes,totalAttempts:rows.length,students:allStudents.size,studentsWithResults:grouped.size};
}
