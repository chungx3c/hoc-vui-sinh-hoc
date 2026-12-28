export const ROSTER_STORAGE_KEY="bioTeacherStudentRoster";
const clean=value=>String(value??"").trim();
const validGrade=value=>["Lớp 10","Lớp 11","Lớp 12"].includes(value);
export function readStudentRoster(storage=globalThis.localStorage){
  try{const rows=JSON.parse(storage?.getItem(ROSTER_STORAGE_KEY)||"[]");return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==="string"&&clean(row.name)&&clean(row.className)&&validGrade(row.grade)).slice(0,2000):[];}catch{return [];}
}
export function addRosterStudent(input,storage=globalThis.localStorage){
  const name=clean(input?.name),className=clean(input?.className),grade=clean(input?.grade);
  if(!name||name.length>80)return {ok:false,error:"Họ tên phải có từ 1 đến 80 ký tự."};
  if(!className||className.length>40)return {ok:false,error:"Tên lớp phải có từ 1 đến 40 ký tự."};
  if(!validGrade(grade))return {ok:false,error:"Khối lớp không hợp lệ."};
  const rows=readStudentRoster(storage);
  if(rows.length>=2000)return {ok:false,error:"Danh sách đã đạt giới hạn 2.000 học sinh."};
  if(rows.some(row=>row.name.toLocaleLowerCase("vi")===name.toLocaleLowerCase("vi")&&row.className.toLocaleLowerCase("vi")===className.toLocaleLowerCase("vi")))return {ok:false,error:"Học sinh này đã có trong lớp."};
  const row={id:"STU-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7),name,className,grade,createdAt:new Date().toISOString()};
  try{storage.setItem(ROSTER_STORAGE_KEY,JSON.stringify([...rows,row]));return {ok:true,student:row};}catch{return {ok:false,error:"Không thể lưu. Hãy kiểm tra dung lượng trình duyệt."};}
}
export function deleteRosterStudent(id,storage=globalThis.localStorage){
  const rows=readStudentRoster(storage),next=rows.filter(row=>row.id!==id);
  if(next.length===rows.length)return false;
  try{storage.setItem(ROSTER_STORAGE_KEY,JSON.stringify(next));return true;}catch{return false;}
}

export function updateRosterStudent(id,input,storage=globalThis.localStorage){
  const name=clean(input?.name),className=clean(input?.className),grade=clean(input?.grade);
  if(!name||name.length>80)return {ok:false,error:"Họ tên phải có từ 1 đến 80 ký tự."};
  if(!className||className.length>40)return {ok:false,error:"Tên lớp phải có từ 1 đến 40 ký tự."};
  if(!validGrade(grade))return {ok:false,error:"Khối lớp không hợp lệ."};
  const rows=readStudentRoster(storage),index=rows.findIndex(row=>row.id===id);
  if(index<0)return {ok:false,error:"Không tìm thấy học sinh cần sửa."};
  if(rows.some(row=>row.id!==id&&row.name.toLocaleLowerCase("vi")===name.toLocaleLowerCase("vi")&&row.className.toLocaleLowerCase("vi")===className.toLocaleLowerCase("vi")))return {ok:false,error:"Đã có học sinh trùng họ tên trong lớp này."};
  const previous=rows[index],updated={...previous,name,className,grade,updatedAt:new Date().toISOString()};
  const next=rows.slice();next[index]=updated;
  try{storage.setItem(ROSTER_STORAGE_KEY,JSON.stringify(next));return {ok:true,student:updated,previous};}
  catch{return {ok:false,error:"Không thể lưu thay đổi. Dữ liệu cũ vẫn được giữ nguyên."};}
}


// RFC-4180-style CSV reader: commas, escaped quotes and line breaks inside
// quoted cells are kept together instead of being mistaken for new records.
function parseCsvRecords(source){
  const records=[];let record=[],cell="",quoted=false,closedQuote=false;
  const pushCell=()=>{record.push(cell.trim());cell="";closedQuote=false;};
  const pushRecord=()=>{pushCell();if(record.some(value=>value!==""))records.push(record);record=[];};
  for(let i=0;i<source.length;i++){
    const ch=source[i];
    if(quoted){
      if(ch==='"'){
        if(source[i+1]==='"'){cell+='"';i++;}
        else{quoted=false;closedQuote=true;}
      }else if(ch==="\r"&&source[i+1]==="\n"){cell+="\n";i++;}
      else cell+=ch;
      continue;
    }
    if(closedQuote&&ch!==","&&ch!=="\r"&&ch!=="\n"&&!/\s/.test(ch))throw new Error("Có ký tự không hợp lệ sau dấu ngoặc kép.");
    if(ch==='"'){
      if(cell.trim()||closedQuote)throw new Error("Dấu ngoặc kép xuất hiện sai vị trí.");
      quoted=true;
    }else if(ch===",")pushCell();
    else if(ch==="\r"||ch==="\n"){
      if(ch==="\r"&&source[i+1]==="\n")i++;
      pushRecord();
    }else if(!closedQuote)cell+=ch;
  }
  if(quoted)throw new Error("Dấu ngoặc kép chưa đóng.");
  if(cell.length||record.length||closedQuote)pushRecord();
  return records;
}
export function parseRosterCSV(text){
  const source=String(text??"").replace(/^\uFEFF/,"");
  if(!source.trim())return {students:[],errors:["Tệp CSV trống."]};
  let records;
  try{records=parseCsvRecords(source);}catch(error){return {students:[],errors:[error.message]};}
  if(!records.length)return {students:[],errors:["Tệp CSV không có dữ liệu."]};
  const header=records[0].map(value=>value.toLocaleLowerCase("vi").replace(/\s+/g,""));
  const find=aliases=>header.findIndex(value=>aliases.includes(value));
  const name=find(["hoten","ten","name"]),cls=find(["lop","class","classname"]),grade=find(["khoi","khoilop","grade"]);
  if(name<0||cls<0||grade<0)return {students:[],errors:["CSV cần đủ cột: hoten, lop, khoi."]};
  const students=[],errors=[];
  records.slice(1).forEach((row,index)=>{
    try{
      const rawGrade=clean(row[grade]);
      const normalized=/^10$/.test(rawGrade)?"Lớp 10":/^11$/.test(rawGrade)?"Lớp 11":/^12$/.test(rawGrade)?"Lớp 12":rawGrade;
      const studentName=clean(row[name]),className=clean(row[cls]);
      if(!studentName||studentName.length>80||!className||className.length>40||!validGrade(normalized))throw new Error("Thiếu họ tên/lớp, vượt giới hạn ký tự hoặc khối không hợp lệ (10, 11, 12).");
      students.push({name:studentName,className,grade:normalized});
    }catch(error){errors.push("Bản ghi "+(index+2)+": "+error.message);}
  });
  return {students,errors};
}

export function previewRosterImport(students,existing=readStudentRoster()){
  const seen=new Set(existing.map(row=>(clean(row.name)+"\\u0000"+clean(row.className)).toLocaleLowerCase("vi")));
  return (Array.isArray(students)?students:[]).map((student,index)=>{
    const key=(clean(student.name)+"\\u0000"+clean(student.className)).toLocaleLowerCase("vi");
    const duplicate=seen.has(key);
    if(!duplicate)seen.add(key);
    return {index,student,duplicate,selected:!duplicate};
  });
}

export function resolveRosterStudentId(roster,name,className){
  const normalize=value=>String(value??"").trim().normalize("NFKC").toLocaleLowerCase("vi");
  const matches=(Array.isArray(roster)?roster:[]).filter(row=>normalize(row?.name)===normalize(name)&&normalize(row?.className)===normalize(className)&&typeof row?.id==="string"&&row.id);
  return matches.length===1?matches[0].id:"";
}
