export function auditQuestionBank(records=[]){
  const items=Array.isArray(records)?records:[];
  const normalize=value=>String(value??"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLocaleLowerCase("vi").replace(/[^\\p{L}\\p{N}]+/gu," ").trim();
  const missingExplanation=[],missingCognitiveLevel=[],missingDifficulty=[],invalidStructure=[];
  const duplicates=new Map();
  items.forEach((q,index)=>{
    const label="Câu "+(index+1)+(q?.id?" ("+q.id+")":"");
    if(!String(q?.explanation??"").trim())missingExplanation.push(label);
    if(!["Nhận biết","Thông hiểu","Vận dụng","Vận dụng cao"].includes(q?.cognitiveLevel))missingCognitiveLevel.push(label);
    if(!["Dễ","Trung bình","Khó"].includes(q?.difficulty))missingDifficulty.push(label);
    if(!String(q?.question??"").trim()||!Array.isArray(q?.options)||q.options.length!==4||q.options.some(option=>!String(option??"").trim())||new Set((q?.options||[]).map(normalize)).size!==4||!Number.isInteger(q?.correctIndex)||q.correctIndex<0||q.correctIndex>3)invalidStructure.push(label);
    const key=[normalize(q?.grade),normalize(q?.topic),normalize(q?.question)].join("|");
    if(normalize(q?.question)){if(!duplicates.has(key))duplicates.set(key,[]);duplicates.get(key).push(label);}
  });
  const duplicateGroups=[...duplicates.values()].filter(group=>group.length>1);
  return {total:items.length,missingExplanation,missingCognitiveLevel,missingDifficulty,invalidStructure,duplicateGroups,duplicateCount:duplicateGroups.reduce((sum,group)=>sum+group.length-1,0)};
}
