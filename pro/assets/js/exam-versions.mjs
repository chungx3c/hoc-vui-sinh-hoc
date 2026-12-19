const hashSeed=value=>{let hash=2166136261;for(const char of String(value)){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return hash>>>0;};
const seededRandom=seed=>()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
const shuffled=(items,random)=>{const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;};
export function buildExamVersions(assignment,codes=["A","B","C","D"]){
 if(!assignment||!Array.isArray(assignment.questions)||!assignment.questions.length||!Array.isArray(codes)||!codes.length)return [];
 return codes.map(code=>{
  const random=seededRandom(hashSeed(String(assignment.id||assignment.title||"exam")+"|"+code));
  const questions=shuffled(assignment.questions,random).map(question=>{
   if(!question||!Array.isArray(question.options)||question.options.length!==4||!Number.isInteger(question.correctIndex)||question.correctIndex<0||question.correctIndex>3)return null;
   const optionOrder=shuffled([0,1,2,3],random);
   return {...question,options:optionOrder.map(index=>question.options[index]),correctIndex:optionOrder.indexOf(question.correctIndex)};
  });
  if(questions.some(question=>!question))return null;
  return {...assignment,versionCode:String(code),questions};
 }).filter(Boolean);
}
export function buildVersionAnswerRows(versions){
 return Array.isArray(versions)?versions.map(version=>({code:String(version.versionCode||""),answers:(version.questions||[]).map((question,index)=>({number:index+1,answer:Number.isInteger(question.correctIndex)?String.fromCharCode(65+question.correctIndex):"—"}))})).filter(row=>row.code&&row.answers.length):[];
}
