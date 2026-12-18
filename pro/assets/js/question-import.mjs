const normalize=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").trim().toLocaleLowerCase("vi");
const clean=value=>String(value??"").trim();
const gradeMap=new Map([["10","Lớp 10"],["lop 10","Lớp 10"],["sinh hoc 10","Lớp 10"],["11","Lớp 11"],["lop 11","Lớp 11"],["sinh hoc 11","Lớp 11"],["12","Lớp 12"],["lop 12","Lớp 12"],["sinh hoc 12","Lớp 12"]]);
const levelMap=new Map([["nhan biet","Nhận biết"],["thong hieu","Thông hiểu"],["van dung","Vận dụng"],["van dung cao","Vận dụng cao"]]);
const difficultyMap=new Map([["de","Dễ"],["trung binh","Trung bình"],["kho","Khó"]]);

export function parseCSV(text){
  const input=String(text??"").replace(/^\uFEFF/,"");
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(quoted){
      if(ch==='"'&&input[i+1]==='"'){cell+='"';i++;}
      else if(ch==='"')quoted=false;
      else cell+=ch;
    }else if(ch==='"'&&cell==="")quoted=true;
    else if(ch===","){row.push(cell);cell="";}
    else if(ch==="\n"||ch==="\r"){
      if(ch==="\r"&&input[i+1]==="\n")i++;
      row.push(cell);cell="";
      if(row.some(value=>value.trim()!==""))rows.push(row);
      row=[];
    }else cell+=ch;
  }
  if(quoted)throw new Error("Tệp CSV có dấu ngoặc kép chưa được đóng.");
  row.push(cell);if(row.some(value=>value.trim()!==""))rows.push(row);
  return rows;
}

export function parseQuestionCSV(text,existing=[]){
  const rows=parseCSV(text);
  if(rows.length<2)return {records:[],errors:["Tệp chưa có dòng dữ liệu."],duplicates:0,total:0};
  const headers=rows[0].map(value=>normalize(value));
  const aliases={
    grade:["grade","khoi lop","lop"],topic:["topic","chu de"],question:["question","cau hoi","noi dung cau hoi"],
    optionA:["optiona","phuong an a","a"],optionB:["optionb","phuong an b","b"],optionC:["optionc","phuong an c","c"],optionD:["optiond","phuong an d","d"],
    correctAnswer:["correctanswer","dap an","dap an dung"],difficulty:["difficulty","do kho"],cognitiveLevel:["cognitivelevel","muc nhan thuc"],explanation:["explanation","giai thich"]
  };
  const index={};
  for(const [key,names] of Object.entries(aliases))index[key]=headers.findIndex(header=>names.includes(header));
  const required=["grade","topic","question","optionA","optionB","optionC","optionD","correctAnswer"];
  const missing=required.filter(key=>index[key]<0);
  if(missing.length)return {records:[],errors:["Thiếu cột bắt buộc: "+missing.join(", ")+"."],duplicates:0,total:rows.length-1};
  const seen=new Set(existing.map(q=>normalize(q.question)));
  const records=[],errors=[];let duplicates=0;
  rows.slice(1).forEach((cells,offset)=>{
    const line=offset+2,read=key=>index[key]<0?"":clean(cells[index[key]]);
    const question=read("question"),gradeKey=normalize(read("grade")),grade=gradeMap.get(gradeKey);
    const options=["optionA","optionB","optionC","optionD"].map(read);
    const answer=normalize(read("correctAnswer"));
    const correctIndex=["a","b","c","d","1","2","3","4"].indexOf(answer);
    const topic=read("topic"),difficultyRaw=normalize(read("difficulty")),levelRaw=normalize(read("cognitiveLevel"));
    const problems=[];
    if(!grade)problems.push("khối lớp phải là 10, 11 hoặc 12");
    if(!topic||topic.length>80)problems.push("chủ đề trống hoặc quá 80 ký tự");
    if(!question||question.length>500)problems.push("nội dung câu hỏi trống hoặc quá 500 ký tự");
    if(options.some(value=>!value||value.length>250))problems.push("cần đủ 4 phương án, mỗi phương án tối đa 250 ký tự");
    if(correctIndex<0)problems.push("đáp án đúng phải là A/B/C/D hoặc 1/2/3/4");
    if(read("difficulty")&&!difficultyMap.has(difficultyRaw))problems.push("độ khó không hợp lệ");
    if(read("cognitiveLevel")&&!levelMap.has(levelRaw))problems.push("mức nhận thức không hợp lệ");
    if(problems.length){errors.push("Dòng "+line+": "+problems.join("; ")+".");return;}
    const key=normalize(question);
    if(seen.has(key)){duplicates++;return;}
    seen.add(key);
    records.push({id:"CUSTOM-IMPORT-"+Date.now().toString(36).toUpperCase()+"-"+line,grade,topic,question,options,correctIndex:correctIndex>3?correctIndex-4:correctIndex,explanation:read("explanation").slice(0,500),difficulty:difficultyMap.get(difficultyRaw)||"Trung bình",cognitiveLevel:levelMap.get(levelRaw)||"Nhận biết",schemaVersion:1});
  });
  return {records,errors,duplicates,total:rows.length-1};
}
