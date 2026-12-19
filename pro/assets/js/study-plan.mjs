const PLAN_KEY="bioProStudyPlan";
const TARGET_KEY="bioProWeeklyTarget";
const MAX_TASKS=50;
const GRADES=["Lớp 10","Lớp 11","Lớp 12"];
function readJSON(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??fallback;}catch{return fallback;}}
export function readStudyPlan(){
 const value=readJSON(PLAN_KEY,[]);
 if(!Array.isArray(value))return [];
 return value.filter(item=>item&&typeof item.id==="string"&&typeof item.title==="string"&&GRADES.includes(item.grade)&&typeof item.dueDate==="string"&&Number.isInteger(item.minutes)&&item.minutes>=5&&item.minutes<=240&&typeof item.completed==="boolean").slice(0,MAX_TASKS);
}
export function addStudyTask(input){
 const title=String(input?.title??"").trim().slice(0,100),grade=String(input?.grade??""),dueDate=String(input?.dueDate??""),minutes=Number(input?.minutes);
 const parsedDate=new Date(dueDate+"T00:00:00");
 if(!title||!GRADES.includes(grade)||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)||Number.isNaN(parsedDate.getTime())||parsedDate.toISOString().slice(0,10)!==dueDate||!Number.isInteger(minutes)||minutes<5||minutes>240)return {ok:false,error:"Vui lòng kiểm tra tên nội dung, khối lớp, ngày học và thời lượng (5–240 phút)."};
 const tasks=readStudyPlan();if(tasks.length>=MAX_TASKS)return {ok:false,error:"Kế hoạch đã đạt giới hạn 50 nhiệm vụ. Hãy hoàn thành hoặc xóa nhiệm vụ cũ."};
 const task={id:"PLAN-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7),title,grade,dueDate,minutes,completed:false,createdAt:new Date().toISOString(),completedAt:null};
 try{localStorage.setItem(PLAN_KEY,JSON.stringify([task,...tasks]));return {ok:true,task};}catch{return {ok:false,error:"Không thể lưu kế hoạch. Bộ nhớ trình duyệt có thể đã đầy."};}
}
export function completeStudyTask(id){
 const tasks=readStudyPlan();if(!tasks.some(task=>task.id===id))return false;
 const next=tasks.map(task=>task.id===id?{...task,completed:!task.completed,completedAt:task.completed?null:new Date().toISOString()}:task);
 try{localStorage.setItem(PLAN_KEY,JSON.stringify(next));return true;}catch{return false;}
}
export function deleteStudyTask(id){
 const tasks=readStudyPlan(),next=tasks.filter(task=>task.id!==id);if(next.length===tasks.length)return false;
 try{localStorage.setItem(PLAN_KEY,JSON.stringify(next));return true;}catch{return false;}
}
export function getWeeklyTarget(){const value=Number(readJSON(TARGET_KEY,120));return Number.isInteger(value)&&value>=30&&value<=1200?value:120;}
export function saveWeeklyTarget(value){const target=Number(value);if(!Number.isInteger(target)||target<30||target>1200)return false;try{localStorage.setItem(TARGET_KEY,JSON.stringify(target));return true;}catch{return false;}}
export function getStudyPlanSummary(now=new Date()){
 const tasks=readStudyPlan(),monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
 const weeklyMinutes=tasks.filter(task=>task.completed&&task.completedAt&&new Date(task.completedAt)>=monday&&new Date(task.completedAt)<=now).reduce((sum,task)=>sum+task.minutes,0);
 return {total:tasks.length,completed:tasks.filter(task=>task.completed).length,weeklyMinutes,target:getWeeklyTarget(),tasks};
}
