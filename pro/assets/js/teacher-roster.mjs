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
export function parseRosterCSV(text){
  const lines=String(text??"").replace(/^\uFEFF/,"").split(/\r?\n/).filter(line=>line.trim());
  if(!lines.length)return {students:[],errors:["Tệp CSV trống."]};
  const parse=line=>{let cells=[],value="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(ch===","&&!quoted){cells.push(value.trim());value="";}else value+=ch;}if(quoted)throw Error("Dấu ngoặc kép chưa đóng.");cells.push(value.trim());return cells;};
  let header;try{header=parse(lines[0]).map(x=>x.toLowerCase().replace(/\s+/g,""));}catch(e){return {students:[],errors:[e.message]};}
  const find=aliases=>header.findIndex(x=>aliases.includes(x));
  const name=find(["hoten","ten","name"]),cls=find(["lop","class","classname"]),grade=find(["khoi","khoilop","grade"]);
  if(name<0||cls<0||grade<0)return {students:[],errors:["CSV cần đủ cột: hoten, lop, khoi."]};
  const students=[],errors=[];
  lines.slice(1).forEach((line,index)=>{try{const row=parse(line),g=row[grade];const normalized=/^10$/.test(g)?"Lớp 10":/^11$/.test(g)?"Lớp 11":/^12$/.test(g)?"Lớp 12":g;if(!row[name]||!row[cls]||!validGrade(normalized))throw Error("Thiếu họ tên/lớp hoặc khối không hợp lệ (10, 11, 12).");students.push({name:row[name],className:row[cls],grade:normalized});}catch(e){errors.push("Dòng "+(index+2)+": "+e.message);}});
  return {students,errors};
}
