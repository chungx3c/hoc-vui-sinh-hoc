export function shuffle(items, random=Math.random) {
  const copy=Array.from(items || []);
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function selectQuestions(pool,count,random=Math.random) {
  if(!Array.isArray(pool)) throw new TypeError("Question pool must be an array");
  const requested=Number(count);
  if(!Number.isInteger(requested)||requested<1) return [];
  return shuffle(pool,random).slice(0,Math.min(requested,pool.length));
}

export function formatTime(seconds) {
  const safe=Math.max(0,Math.floor(Number(seconds)||0));
  return String(Math.floor(safe/60)).padStart(2,"0")+":"+String(safe%60).padStart(2,"0");
}

export function scoreQuestions(questions,answers) {
  if(!Array.isArray(questions)) throw new TypeError("Questions must be an array");
  const response=answers && typeof answers==="object"?answers:{};
  let correct=0,answered=0;
  questions.forEach((question,index)=>{
    const value=response["q-"+index];
    if(Number.isInteger(value)&&value>=0&&value<question.options.length) answered++;
    if(value===question.correctIndex) correct++;
  });
  return {correct,answered,total:questions.length,unanswered:questions.length-answered};
}

export function buildAttemptResult(attempt,timeout=false,completedAt=new Date().toISOString()) {
  const score=scoreQuestions(attempt.questions,attempt.answers);
  return {title:String(attempt.title||"Bài kiểm tra"),grade:String(attempt.grade||""),topic:String(attempt.topic||""),total:score.total,score:score.correct,answered:score.answered,unanswered:score.unanswered,duration:Number(attempt.duration)||0,startedAt:attempt.startedAt,completedAt,timeout:Boolean(timeout)};
}
