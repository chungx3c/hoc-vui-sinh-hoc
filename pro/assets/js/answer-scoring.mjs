const LETTERS=["A","B","C","D"];
export function normalizeAnswerSequence(value,total){
 const raw=Array.isArray(value)?value.join(""):String(value??"");
 const answers=raw.toUpperCase().replace(/[^A-DX0-9-]/g,"").split("").map(ch=>ch==="X"||ch==="0"||ch==="-"?"":ch);
 if(!Number.isInteger(total)||total<1||total>300)return {ok:false,error:"Số câu không hợp lệ."};
 if(answers.length!==total)return {ok:false,error:"Cần nhập đúng "+total+" đáp án; hiện có "+answers.length+"."};
 return {ok:true,answers};
}
export function gradeAnswerSequence(questions,sequence){
 if(!Array.isArray(questions)||!questions.length)return {ok:false,error:"Đề thi không có câu hỏi."};
 const normalized=normalizeAnswerSequence(sequence,questions.length);
 if(!normalized.ok)return normalized;
 let correct=0,answered=0;
 const details=questions.map((question,index)=>{
  const answer=normalized.answers[index],key=Number(question.correctIndex);
  if(answer)answered++;
  const isCorrect=!!answer&&LETTERS[key]===answer;
  if(isCorrect)correct++;
  return {number:index+1,answer:answer||"",correctAnswer:LETTERS[key]||"",isCorrect};
 });
 return {ok:true,correct,answered,unanswered:questions.length-answered,total:questions.length,percent:Math.round(correct/questions.length*100),score:Number((correct/questions.length*10).toFixed(2)),details};
}
export function parseAnswerCSV(text){
 const source=String(text??"").replace(/^\uFEFF/,"");
 const lines=source.split(/\r?\n/).filter(line=>line.trim());
 if(!lines.length)return {records:[],errors:["Tệp CSV trống."]};
 const parseLine=line=>{const cells=[];let value="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(ch===","&&!quoted){cells.push(value.trim());value="";}else value+=ch;}if(quoted)throw new Error("Dấu ngoặc kép chưa đóng.");cells.push(value.trim());return cells;};
 let header;try{header=parseLine(lines[0]).map(x=>x.toLowerCase().replace(/\s+/g,""));}catch(e){return {records:[],errors:[e.message]};}
 const index=names=>header.findIndex(x=>names.includes(x));
 const name=index(["hoten","ten","name"]),classIndex=index(["lop","class","classname"]),version=index(["made","version","versioncode"]),answers=index(["dapan","answers","cautraloi"]);
 const missing=[["Họ tên",name],["Lớp",classIndex],["Mã đề",version],["Đáp án",answers]].filter(x=>x[1]<0).map(x=>x[0]);
 if(missing.length)return {records:[],errors:["Thiếu cột: "+missing.join(", ")]};
 const records=[],errors=[];
 lines.slice(1).forEach((line,i)=>{try{const row=parseLine(line);const record={studentName:row[name]||"",className:row[classIndex]||"",versionCode:(row[version]||"").toUpperCase(),answers:(row[answers]||"").toUpperCase()};if(!record.studentName||!record.className||!record.versionCode||!record.answers)throw new Error("Thiếu dữ liệu bắt buộc.");records.push(record);}catch(e){errors.push("Dòng "+(i+2)+": "+e.message);}});
 return {records,errors};
}
export function summarizeAnswerResults(results){
 const rows=Array.isArray(results)?results:[];
 if(!rows.length)return {count:0,average:0,passed:0,byClass:[]};
 const byClass=new Map();
 rows.forEach(row=>{const key=row.className||"Chưa rõ lớp";const item=byClass.get(key)||{className:key,count:0,total:0,passed:0};item.count++;item.total+=Number(row.percent)||0;if((Number(row.percent)||0)>=50)item.passed++;byClass.set(key,item);});
 return {count:rows.length,average:Math.round(rows.reduce((sum,row)=>sum+(Number(row.percent)||0),0)/rows.length),passed:rows.filter(row=>(Number(row.percent)||0)>=50).length,byClass:[...byClass.values()].map(item=>({...item,average:Math.round(item.total/item.count)})).sort((a,b)=>a.className.localeCompare(b.className,"vi"))};
}
