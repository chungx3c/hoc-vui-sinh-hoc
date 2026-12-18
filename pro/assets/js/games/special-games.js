/* Trò chơi PRO độc lập: ghép cặp, ô chữ và câu cá.
 * Không phụ thuộc biến/global của ứng dụng legacy; chỉ đọc dữ liệu bioCatalog.
 */
(() => {
  "use strict";
  const root = () => document.querySelector("#appContent");
  const esc = value => String(value ?? "").replace(/[&<>"]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
  let session = null;
  let timer = null;
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  const backButton = '<button class="pro-button" data-special-back>← Thư viện trò chơi</button>';
  function frame(game, body) {
    root().innerHTML = '<div class="welcome-row"><div><p class="eyebrow">HỌC VUI SINH HỌC PRO · TRÒ CHƠI</p><h1>'+esc(game.icon||"🎮")+' '+esc(game.title)+'</h1><p class="subheading">'+esc(game.grade)+' · '+esc(game.topic)+'</p></div><div class="welcome-art" aria-hidden="true">🧬</div></div>'+body;
  }
  function result(game, score, total, unit) {
    stopTimer();
    window.bioProgressStore?.recordActivity({type:"game",title:game.title,grade:game.grade,score,total});
    frame(game, '<section class="panel special-result"><div class="game-icon">🏆</div><h2>Hoàn thành lượt chơi!</h2><p class="special-score">'+score+' / '+total+' '+unit+'</p><p>Kết quả được lưu trên trình duyệt này; chưa đồng bộ tài khoản.</p><div class="special-actions"><button class="pro-button primary" data-special-replay="'+esc(game.id)+'">Chơi lại</button>'+backButton+'</div></section>');
  }
  function startMatching(game) {
    const pairs = game.pairs.slice().sort(() => Math.random()-.5).slice(0, Math.min(8, game.pairs.length));
    session = {type:"matching",game,pairs,order:pairs.map((_,i)=>i).sort(()=>Math.random()-.5),left:-1,found:new Set(),score:0,locked:false};
    drawMatching();
  }
  function drawMatching() {
    const s=session,g=s.game;
    frame(g, '<section class="panel special-panel"><p class="special-instruction">Chọn một thuật ngữ bên trái, sau đó chọn nội dung tương ứng bên phải.</p><div class="matching-columns"><div><h3>'+esc(g.leftTitle||"THUẬT NGỮ")+'</h3>'+s.pairs.map((p,i)=>'<button class="match-tile '+(s.found.has(i)?"is-found ":"")+(s.left===i?"is-selected":"")+'" data-match-left="'+i+'" '+(s.found.has(i)?"disabled":"")+'>'+esc(p[0])+'</button>').join("")+'</div><div><h3>'+esc(g.rightTitle||"ĐỊNH NGHĨA")+'</h3>'+s.order.map(i=>'<button class="match-tile '+(s.found.has(i)?"is-found":"")+'" data-match-right="'+i+'" '+(s.found.has(i)?"disabled":"")+'>'+esc(s.pairs[i][1])+'</button>').join("")+'</div></div><div class="special-status" aria-live="polite">Đã ghép đúng: '+s.score+'/'+s.pairs.length+'</div><div class="special-actions">'+backButton+'</div></section>');
  }
  function startCrossword(game) {
    session={type:"crossword",game,letters:Array(121).fill(""),active:{index:0,pos:0},locked:false};
    drawCrossword();
  }
  function crosswordCells() {
    const cells=new Map();
    session.game.entries.forEach((entry,ei)=>[...entry.answer].forEach((letter,k)=>{
      const r=entry.r+(entry.dir==="down"?k:0),c=entry.c+(entry.dir==="across"?k:0),key=r+","+c;
      const cell=cells.get(key)||{entries:[]};cell.entries.push({ei,k,dir:entry.dir});cells.set(key,cell);
    }));
    return cells;
  }
  function drawCrossword() {
    const s=session,g=s.game,cells=crosswordCells(),entry=g.entries[s.active.index];
    const board=Array.from({length:121},(_,n)=>{
      const r=Math.floor(n/11),c=n%11,key=r+","+c,cell=cells.get(key);
      if(!cell)return '<span class="cross-tile is-black"></span>';
      const active=cell.entries.some(x=>x.ei===s.active.index);
      return '<button class="cross-tile '+(active?"is-active":"")+'" data-cross-cell="'+n+'" aria-label="Hàng '+(r+1)+', cột '+(c+1)+'">'+esc(s.letters[n])+'</button>';
    }).join("");
    const clues=g.entries.map((e,i)=>'<button class="cross-clue '+(i===s.active.index?"is-selected":"")+'" data-cross-clue="'+i+'"><b>'+(e.dir==="across"?"Ngang":"Dọc")+' '+(g.entries.slice(0,i+1).filter(x=>x.dir===e.dir).length)+'</b> · '+esc(e.clue)+'</button>').join("");
    frame(g,'<section class="panel special-panel"><p class="special-instruction">Chọn gợi ý hoặc ô chữ, sau đó nhập chữ cái không dấu. Trên điện thoại, chạm ô chữ để mở bàn phím.</p><div class="cross-active-clue"><b>'+(entry.dir==="across"?"Hàng ngang":"Hàng dọc")+'</b><p>'+esc(entry.clue)+'</p></div><div class="cross-layout"><div><div class="cross-board" role="grid">'+board+'</div><label class="cross-input-label">Nhập chữ cái <input id="crossInput" maxlength="1" autocomplete="off" autocapitalize="characters" aria-label="Nhập chữ cái vào ô đang chọn"></label></div><div class="cross-clues">'+clues+'</div></div><div class="special-status" id="crossStatus" aria-live="polite">Đã điền '+s.letters.filter(Boolean).length+' ô.</div><div class="special-actions"><button class="pro-button primary" data-cross-check>Kiểm tra ô chữ</button>'+backButton+'</div></section>');
  }
  function setCrossCell(index) {
    const cell=crosswordCells().get(Math.floor(index/11)+","+(index%11));if(!cell)return;
    const match=cell.entries.find(x=>x.ei===session.active.index)||cell.entries[0];
    session.active={index:match.ei,pos:match.k};drawCrossword();
    const input=root().querySelector("#crossInput");if(input)input.focus();
  }
  function addCrossLetter(value) {
    if(!session||session.type!=="crossword")return;
    const ch=String(value||"").toUpperCase().replace(/[^A-Z]/g,"").slice(0,1);if(!ch)return;
    const e=session.game.entries[session.active.index],r=e.r+(e.dir==="down"?session.active.pos:0),c=e.c+(e.dir==="across"?session.active.pos:0);
    session.letters[r*11+c]=ch;if(session.active.pos<e.answer.length-1)session.active.pos++;
    drawCrossword();const input=root().querySelector("#crossInput");if(input)input.focus();
  }
  function checkCrossword() {
    const s=session;let score=0;
    s.game.entries.forEach(e=>{const word=[...e.answer].map((_,k)=>s.letters[(e.r+(e.dir==="down"?k:0))*11+e.c+(e.dir==="across"?k:0)]||"").join("");if(word===e.answer)score++;});
    if(score===s.game.entries.length)result(s.game,score,s.game.entries.length,"từ đúng");
    else {const status=root().querySelector("#crossStatus");status.textContent="Đúng "+score+"/"+s.game.entries.length+" từ. Hãy tiếp tục chỉnh sửa các ô.";status.classList.add("is-warning");}
  }
  function startFishing(game) {
    const questions=game.questions.slice().sort(()=>Math.random()-.5);
    session={type:"fishing",game,questions,index:0,score:0,seconds:60,locked:false};
    drawFishing();timer=setInterval(()=>{if(!session||session.type!=="fishing")return;session.seconds--;const clock=root().querySelector("#fishClock");if(clock)clock.textContent=session.seconds+" giây";if(session.seconds<=0)result(session.game,session.score,session.questions.length,"câu đúng");},1000);
  }
  function drawFishing() {
    const s=session,q=s.questions[s.index];
    if(!q){result(s.game,s.score,s.questions.length,"câu đúng");return;}
    const answers=q[1].map((answer,i)=>({answer,i})).sort(()=>Math.random()-.5);
    s.answerOrder=answers;
    frame(s.game,'<section class="panel special-panel fishing-panel"><div class="fish-score-row"><span>🐟 Cá đã câu: <b>'+s.score+'</b></span><span>⏱ <b id="fishClock">'+s.seconds+' giây</b></span><span>Câu '+(s.index+1)+'/'+s.questions.length+'</span></div><div class="fishing-pond"><div class="pond-sun">☀️</div><div class="pond-water">🌊　🐠　🌊　🐟　🌊</div><div class="fishing-prompt">'+esc(q[0])+'</div><p>Chọn chú cá mang đáp án đúng để kéo cá lên bờ!</p><div class="fish-options">'+answers.map((a,i)=>'<button class="fish-choice" data-fish-choice="'+i+'"><span>🐟</span><b>'+String.fromCharCode(65+i)+'. '+esc(a.answer)+'</b></button>').join("")+'</div></div><div class="special-status" id="fishFeedback" aria-live="polite">Mỗi câu đúng giúp bạn câu được một chú cá.</div><div class="special-actions">'+backButton+'</div></section>');
  }
  document.addEventListener("click",e=>{
    const play=e.target.closest("[data-play-game]");
    if(play){
      const game=window.bioCatalog?.games?.find(g=>g.id===play.dataset.playGame);
      if(game&&["matching","crossword","fishing"].includes(game.mode)){
        e.preventDefault();e.stopImmediatePropagation();stopTimer();
        if(game.mode==="matching"&&game.pairs?.length)startMatching(game);
        else if(game.mode==="crossword"&&game.entries?.length)startCrossword(game);
        else if(game.mode==="fishing"&&game.questions?.length)startFishing(game);
      }
      return;
    }
    const navLink=e.target.closest("[data-view]");if(navLink&&session){stopTimer();session=null;return;}
    if(!session)return;
    if(e.target.closest("[data-special-back]")){stopTimer();session=null;const nav=document.querySelector('[data-view="tro-choi"]');if(nav)nav.click();return;}
    if(e.target.closest("[data-special-replay]")){const game=window.bioCatalog.games.find(g=>g.id===e.target.closest("[data-special-replay]").dataset.specialReplay);if(game){stopTimer();if(game.mode==="matching")startMatching(game);else if(game.mode==="crossword")startCrossword(game);else startFishing(game);}return;}
    const left=e.target.closest("[data-match-left]");if(left){const i=Number(left.dataset.matchLeft);if(!session.found.has(i)){session.left=i;drawMatching();}return;}
    const right=e.target.closest("[data-match-right]");if(right){const i=Number(right.dataset.matchRight);if(session.left<0)return;if(session.left===i){session.found.add(i);session.score++;if(session.found.size===session.pairs.length)result(session.game,session.score,session.pairs.length,"cặp đúng");else{session.left=-1;drawMatching();}}else{const status=root().querySelector(".special-status");status.textContent="Chưa đúng cặp. Hãy thử lại!";status.classList.add("is-warning");session.left=-1;}return;}
    const clue=e.target.closest("[data-cross-clue]");if(clue){session.active={index:Number(clue.dataset.crossClue),pos:0};drawCrossword();root().querySelector("#crossInput")?.focus();return;}
    const cell=e.target.closest("[data-cross-cell]");if(cell){setCrossCell(Number(cell.dataset.crossCell));return;}
    if(e.target.closest("[data-cross-check]")){checkCrossword();return;}
    const fish=e.target.closest("[data-fish-choice]");if(fish&&session.type==="fishing"&&!session.locked){
      session.locked=true;const choice=session.answerOrder[Number(fish.dataset.fishChoice)],q=session.questions[session.index];
      if(choice.i===q[2]){session.score++;fish.classList.add("is-caught");root().querySelector("#fishFeedback").textContent="🎉 Câu đúng! Bạn đã câu được cá. Chuẩn bị câu tiếp theo...";}
      else{fish.classList.add("is-missed");root().querySelector("#fishFeedback").textContent="Cá đã tuột mất! Đáp án đúng: "+q[1][q[2]]+".";}
      root().querySelectorAll("[data-fish-choice]").forEach(b=>b.disabled=true);
      setTimeout(()=>{if(!session||session.type!=="fishing")return;session.index++;session.locked=false;drawFishing();},650);
    }
  },true);
  document.addEventListener("input",e=>{if(e.target.id==="crossInput"&&session?.type==="crossword"){const value=e.target.value;e.target.value="";addCrossLetter(value);}});
  document.addEventListener("keydown",e=>{if(session?.type!=="crossword"||e.target.id==="crossInput")return;if(/^[a-z]$/i.test(e.key)){e.preventDefault();addCrossLetter(e.key);}else if(e.key==="Backspace"){const entry=session.game.entries[session.active.index];if(session.active.pos>0)session.active.pos--;const r=entry.r+(entry.dir==="down"?session.active.pos:0),c=entry.c+(entry.dir==="across"?session.active.pos:0);session.letters[r*11+c]="";drawCrossword();}});
})();
