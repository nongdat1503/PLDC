(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const data = window.PLDCDATA || {};
  const bank = Array.from({length:7}, (_,i) => data[i+1] || []).flat();
  const byId = new Map(bank.map(q => [q.id,q]));
  const CHAPTERS = [
    'Nhà nước và pháp luật',
    'Quy phạm và quan hệ pháp luật',
    'Vi phạm pháp luật và trách nhiệm pháp lý',
    'Luật Hiến pháp và bộ máy nhà nước',
    'Luật Hành chính',
    'Luật Hình sự và tố tụng hình sự',
    'Luật Dân sự và tố tụng dân sự'
  ];
  const KEY = 'pldc_tong_hop_v1';
  const COUNT = 50, DURATION = 60 * 60 * 1000, PAGE_SIZE = 15;
  const letters = ['A','B','C','D'];
  let session = null, screen = 'home', reviewFilter='all', bankPage=0, bankReveal=false;
  const storage = {
    read(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}},
    save(){try{localStorage.setItem(KEY,JSON.stringify(session))}catch{}}
  };
  function shuffle(items) {
    const arr = [...items];
    for(let i=arr.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [arr[i],arr[j]]=[arr[j],arr[i]];
    }
    return arr;
  }
  function getValidSession(saved) {
    if(!saved || !['active','finished'].includes(saved.status) || !Number.isFinite(saved.start) ||
      !Number.isFinite(saved.deadline) || saved.deadline !== saved.start+DURATION ||
      !Array.isArray(saved.paper) || saved.paper.length!==COUNT || !Array.isArray(saved.answers) ||
      saved.answers.length!==COUNT || !Array.isArray(saved.flags) || saved.flags.length!==COUNT ||
      !Number.isInteger(saved.index) || saved.index<0 || saved.index>=COUNT) return null;
    const ids=new Set();
    for(const q of saved.paper){
      if(!q || !byId.has(q.id)||ids.has(q.id)||!Array.isArray(q.order)||q.order.length!==4||new Set(q.order).size!==4||q.order.some(x=>!Number.isInteger(x)||x<0||x>3))return null;
      ids.add(q.id);
    }
    if(saved.answers.some(a=>a!==null&&(!Number.isInteger(a)||a<0||a>3)))return null;
    if(saved.status==='finished'&&!Number.isFinite(saved.end))return null;
    return saved;
  }
  function createPaper(){
    const extra=1+Math.floor(Math.random()*7);
    const selected=[];
    for(let ch=1;ch<=7;ch++){
      const pool=data[ch];
      if(!Array.isArray(pool)||pool.length<8)throw Error('Chương '+ch+' không đủ dữ liệu.');
      for(const q of shuffle(pool).slice(0,7+(ch===extra?1:0))){
        // Giữ nguyên thứ tự phương án nếu có nội dung phụ thuộc vị trí lựa chọn.
        const positional = /(?:tất cả|cả hai|cả ba)\s+(?:đáp án|phương án|lựa chọn)\s+(?:trên|dưới|còn lại)|(?:đáp án|phương án|lựa chọn)\s+[A-D](?![\p{L}\p{N}])/iu;
        const order=positional.test([q.question,...q.options,q.explanation].join(' '))?[0,1,2,3]:shuffle([0,1,2,3]);
        selected.push({id:q.id,order});
      }
    }
    return shuffle(selected);
  }
  function el(tag,cls,value){
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(value!==undefined)e.textContent=value;
    return e;
  }
  function dateTime(ms){return new Date(ms).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})}
  function timeFormat(ms){
    const seconds=Math.max(0,Math.ceil(ms/1000));
    return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  }
  function show(name){
    screen=name;
    document.querySelectorAll('.screen').forEach(section=>section.hidden=section.id!==name);
    $('nav-home').classList.toggle('active',name!=='bank');
    $('nav-bank').classList.toggle('active',name==='bank');
    $('nav-home').setAttribute('aria-current',name!=='bank'?'page':'false');
    $('nav-bank').setAttribute('aria-current',name==='bank'?'page':'false');
    window.scrollTo({top:0,behavior:'instant'});
    if(name==='home')renderHome();
    if(name==='exam')renderExam();
    if(name==='result')renderResult();
    if(name==='bank')renderBank();
  }
  function ask(title,message,ok='Xác nhận'){
    const dlg=$('confirm');
    $('confirm-title').textContent=title;$('confirm-message').textContent=message;$('confirm-ok').textContent=ok;
    if(!dlg.showModal)return Promise.resolve(window.confirm(message));
    return new Promise(resolve=>{
      dlg.returnValue='cancel';
      function close(){dlg.removeEventListener('close',close);resolve(dlg.returnValue==='ok')}
      dlg.addEventListener('close',close);
      dlg.showModal();
    });
  }
  function startExam(){
    if(bank.length<COUNT||CHAPTERS.some((_,i)=>!data[i+1]||data[i+1].length<8)){
      alert('Không đủ dữ liệu 7 chương. Vui lòng giải nén đầy đủ các file trong thư mục.');return;
    }
    const start=Date.now();
    session={status:'active',start,deadline:start+DURATION,paper:createPaper(),answers:Array(COUNT).fill(null),flags:Array(COUNT).fill(false),index:0};
    storage.save();reviewFilter='all';show('exam');
  }
  async function requestStart(){
    if(session?.status==='active' && !(await ask('Tạo đề mới?','Bài đang làm sẽ bị thay thế và tiến độ cũ sẽ không còn.', 'Tạo đề mới')))return;
    startExam();
  }
  function renderHome(){
    const container=$('chapters');container.replaceChildren();
    $('bank-total').textContent=bank.length.toLocaleString('vi-VN')+' câu hỏi · Mỗi chương xuất hiện trong mọi đề thi';
    CHAPTERS.forEach((name,i)=>{
      const row=el('div','chapter-row');
      row.append(el('div','chapter-number',String(i+1).padStart(2,'0')));
      const body=el('div');body.append(el('div','chapter-name',name),el('div','chapter-meta',(data[i+1]?.length||0)+' câu hỏi · 7–8 câu/đề'));
      const open=el('button','chapter-action','Ôn tập →');open.type='button';open.addEventListener('click',()=>openBank(i+1));
      row.append(body,open);container.append(row);
    });
    const resume=$('resume');resume.hidden=!session;
    if(session?.status==='active'){
      $('resume-title').textContent='Bạn có bài thi đang làm';
      $('resume-text').textContent=session.answers.filter(a=>a!==null).length+'/50 câu đã trả lời · '+timeFormat(session.deadline-Date.now())+' còn lại';
      $('resume-btn').textContent='Tiếp tục';
    }else if(session?.status==='finished'){
      $('resume-title').textContent='Kết quả bài thi gần nhất';
      $('resume-text').textContent=dateTime(session.end)+' · '+(evaluate().right*.2).toFixed(1)+'/10 điểm';
      $('resume-btn').textContent='Xem kết quả';
    }
  }
  function activeQuestion(){const paper=session.paper[session.index];return {paper,q:byId.get(paper.id)}}
  function renderExam(focus=false){
    if(session?.status!=='active'){show('home');return}
    if(Date.now()>=session.deadline){finish(true);return}
    const {paper,q}=activeQuestion(), i=session.index;
    $('q-chapter').textContent='Chương '+q.chapter;
    $('q-topic').textContent=q.topic;
    $('q-num').textContent='CÂU '+(i+1)+' / '+COUNT;
    $('q-text').textContent=q.question;
    $('flag').setAttribute('aria-pressed',String(session.flags[i]));
    $('flag').textContent=session.flags[i]?'⚑ Đã đánh dấu':'⚑ Đánh dấu';
    const opts=$('options');opts.replaceChildren();
    paper.order.forEach((original,displayIndex)=>{
      const selected=session.answers[i]===displayIndex;
      const button=el('button','option'+(selected?' selected':''));
      button.type='button';
      button.setAttribute('aria-pressed',String(selected));
      button.append(el('span','option-letter',letters[displayIndex]),el('span','option-text',q.options[original]));
      button.addEventListener('click',()=>{
        if(Date.now()>=session.deadline){finish(true);return}
        session.answers[i]=displayIndex;storage.save();renderExam();opts.children[displayIndex]?.focus({preventScroll:true});
      });
      opts.append(button);
    });
    $('prev').disabled=i===0;
    $('clear-answer').disabled=session.answers[i]===null;
    $('next').textContent=i===COUNT-1?'Nộp bài →':'Câu tiếp →';
    const answered=session.answers.filter(a=>a!==null).length;
    $('answered-count').textContent=answered+'/'+COUNT+' câu đã trả lời';
    $('progress-bar').style.width=answered/COUNT*100+'%';
    $('progress').setAttribute('aria-valuenow',String(answered));
    const grid=$('question-grid');grid.replaceChildren();
    session.paper.forEach((_,n)=>{
      const cell=el('button','q-cell'+(n===i?' current':'')+(session.answers[n]!==null?' done':'')+(session.flags[n]?' marked':''),String(n+1));
      cell.type='button';cell.setAttribute('aria-label','Câu '+(n+1)+(session.answers[n]!==null?', đã trả lời':', chưa trả lời')+(session.flags[n]?', đã đánh dấu':''));
      if(n===i)cell.setAttribute('aria-current','true');
      cell.addEventListener('click',()=>jump(n));grid.append(cell);
    });
    tick();
    if(focus)$('q-text').focus({preventScroll:true});
  }
  function jump(index){
    if(!session||session.status!=='active'||index<0||index>=COUNT)return;
    session.index=index;storage.save();renderExam(true);
    if(window.innerWidth<=820)window.scrollTo({top:0,behavior:'smooth'});
  }
  function evaluate(){
    const result={right:0,wrong:0,blank:0,chapters:CHAPTERS.map(()=>({right:0,total:0})),items:[]};
    session.paper.forEach((paper,i)=>{
      const q=byId.get(paper.id),selected=session.answers[i];
      const correct=paper.order.indexOf(q.correct);
      const status=selected===null?'blank':selected===correct?'right':'wrong';
      result[status]++;
      result.chapters[q.chapter-1].total++;
      if(status==='right')result.chapters[q.chapter-1].right++;
      result.items.push({paper,q,i,selected,correct,status,flagged:session.flags[i]});
    });
    return result;
  }
  function finish(expired=false){
    if(session?.status!=='active')return;
    session.status='finished';session.end=Math.min(Date.now(),session.deadline);session.expired=expired;storage.save();
    if($('confirm').open)$('confirm').close('cancel');
    reviewFilter='all';show('result');
  }
  async function requestSubmit(){
    if(session?.status!=='active')return;
    const done=session.answers.filter(a=>a!==null).length;
    if(await ask('Nộp bài thi?',done===COUNT?'Bạn đã trả lời đủ 50 câu. Sau khi nộp, bạn không thể sửa đáp án.':'Bạn đã trả lời '+done+'/50 câu, còn '+(COUNT-done)+' câu bỏ trống. Bạn muốn nộp bài ngay?','Nộp bài'))finish();
  }
  function tick(){
    if(session?.status!=='active')return;
    const left=session.deadline-Date.now();
    if(left<=0){finish(true);return;}
    $('timer').textContent=timeFormat(left);$('timer-box').classList.toggle('warning',left<=5*60*1000);
    if(screen==='home')$('resume-text').textContent=session.answers.filter(a=>a!==null).length+'/50 câu đã trả lời · '+timeFormat(left)+' còn lại';
  }
  function renderResult(){
    if(session?.status!=='finished'){show('home');return}
    const result=evaluate();
    $('score').textContent=(result.right*.2).toFixed(1).replace('.',',');
    const stats=$('result-stats');stats.replaceChildren();
    const values=[['Trả lời đúng',result.right+'/50'],['Trả lời sai',String(result.wrong)],['Bỏ trống',String(result.blank)],['Thời gian đã dùng',timeFormat(session.end-session.start)]];
    for(const [title,value] of values){const a=el('div','result-stat');a.append(el('span','',title),el('strong','',value));stats.append(a)}
    const breakdown=$('breakdown-list');breakdown.replaceChildren();
    result.chapters.forEach((c,i)=>{
      const row=el('div','break-row');const bar=el('div','break-track');const fill=el('div');fill.style.width=(c.right/c.total*100)+'%';bar.append(fill);
      row.append(el('div','','Chương '+(i+1)),bar,el('div','break-n',c.right+'/'+c.total));breakdown.append(row)
    });
    renderReviews();
  }
  function solution(q,answerText){
    const s=el('div','solution');
    if(answerText){const p=el('p');p.append(el('strong','','Đáp án đúng: '),document.createTextNode(answerText));s.append(p);}
    const p=el('p');p.append(el('strong','','Giải thích: '),document.createTextNode(q.explanation));s.append(p);
    if(q.basis){const basis=el('p');basis.append(el('strong','','Căn cứ nguồn: '),document.createTextNode(q.basis));s.append(basis);}
    return s;
  }
  function makeOption(text,index,status=''){
    const opt=el('div','review-option'+(status?' '+status:''));
    opt.append(el('b','',letters[index]+'.'),el('span','',text));
    return opt;
  }
  function renderReviews(){
    const result=evaluate(), list=$('reviews');list.replaceChildren();
    $('review-filters').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.filter===reviewFilter);b.setAttribute('aria-pressed',String(b.dataset.filter===reviewFilter))});
    const items=result.items.filter(r=>reviewFilter==='all'||(reviewFilter==='wrong'&&r.status!=='right')||(reviewFilter==='flagged'&&r.flagged));
    if(!items.length){list.append(el('div','panel empty','Không có câu nào trong nhóm này.'));return}
    for(const r of items){
      const card=el('article','panel review-card');
      const meta=el('div','review-meta');
      meta.append(el('span','pill','Câu '+(r.i+1)+' · Chương '+r.q.chapter),el('span','status '+r.status,r.status==='right'?'Đúng':r.status==='wrong'?'Sai':'Bỏ trống'));
      const opts=el('div','review-options');
      r.paper.order.forEach((original,j)=>opts.append(makeOption(r.q.options[original],j,j===r.correct?'right':j===r.selected?'wrong':'')));
      const answer=solution(r.q,letters[r.correct]+'. '+r.q.options[r.q.correct]);
      if(r.selected!==null&&r.selected!==r.correct)answer.prepend(el('p','','Bạn chọn: '+letters[r.selected]+'. '+r.q.options[r.paper.order[r.selected]]));
      card.append(meta,el('h3','',r.q.question),opts,answer);
      list.append(card);
    }
  }
  async function openBank(chapter=0){
    if(session?.status==='active'){
      if(!(await ask('Rời màn hình thi?','Đồng hồ vẫn tiếp tục chạy khi bạn xem ngân hàng câu hỏi. Bạn có thể trở về bài đang làm bằng nút Thi thử.','Mở ngân hàng')))return;
    }
    $('chapter-select').value=String(chapter);$('search').value='';bankPage=0;bankReveal=false;show('bank');
  }
  function normalize(s){return s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
  function renderBank(){
    const chapter=Number($('chapter-select').value);
    const term=normalize($('search').value.trim());
    const found=bank.filter(q=>(!chapter||q.chapter===chapter)&&(!term||normalize([q.id,q.question,q.topic,...q.options,q.explanation].join(' ')).includes(term)));
    const pages=Math.max(1,Math.ceil(found.length/PAGE_SIZE));
    bankPage=Math.min(pages-1,Math.max(0,bankPage));
    const list=$('bank-questions');list.replaceChildren();
    $('bank-count').textContent='Tìm thấy '+found.length+' câu hỏi';
    $('bank-page').textContent='Trang '+(bankPage+1)+' / '+pages;
    $('bank-prev').disabled=bankPage===0;$('bank-next').disabled=bankPage>=pages-1;
    $('toggle-solutions').textContent=bankReveal?'Ẩn đáp án trang này':'Hiện đáp án trang này';
    if(!found.length){list.append(el('div','panel empty','Không tìm thấy câu hỏi phù hợp.'));return}
    for(const q of found.slice(bankPage*PAGE_SIZE,(bankPage+1)*PAGE_SIZE)){
      const card=el('article','panel review-card bank-card');
      const meta=el('div','review-meta');meta.append(el('span','pill',q.id+' · Chương '+q.chapter),el('span','subtle',q.topic));
      const opts=el('div','review-options');
      q.options.forEach((text,i)=>opts.append(makeOption(text,i)));
      const details=el('details');details.open=bankReveal;
      details.append(el('summary','','Xem đáp án và lời giải'),solution(q,letters[q.correct]+'. '+q.options[q.correct]));
      card.append(meta,el('h3','',q.question),opts,details);list.append(card);
    }
  }
  function homeOrExam(){
    if(session?.status==='active')show('exam');
    else show('home');
  }
  CHAPTERS.forEach((name,i)=>{const opt=el('option','','Chương '+(i+1)+': '+name);opt.value=String(i+1);$('chapter-select').append(opt)});
  $('start').addEventListener('click',requestStart);
  $('new-paper').addEventListener('click',requestStart);
  $('resume-btn').addEventListener('click',()=>show(session?.status==='active'?'exam':'result'));
  $('brand').addEventListener('click',e=>{e.preventDefault();show('home')});
  $('nav-home').addEventListener('click',homeOrExam);
  $('nav-bank').addEventListener('click',()=>openBank());
  $('browse-bank').addEventListener('click',()=>openBank());
  $('flag').addEventListener('click',()=>{if(session?.status!=='active')return;session.flags[session.index]=!session.flags[session.index];storage.save();renderExam()});
  $('clear-answer').addEventListener('click',()=>{if(session?.status!=='active')return;session.answers[session.index]=null;storage.save();renderExam()});
  $('prev').addEventListener('click',()=>jump(session.index-1));
  $('next').addEventListener('click',()=>session.index===COUNT-1?requestSubmit():jump(session.index+1));
  $('submit').addEventListener('click',requestSubmit);
  $('review-filters').addEventListener('click',e=>{const btn=e.target.closest('button[data-filter]');if(btn){reviewFilter=btn.dataset.filter;renderReviews()}});
  $('chapter-select').addEventListener('change',()=>{bankPage=0;renderBank()});
  $('search').addEventListener('input',()=>{bankPage=0;renderBank()});
  $('toggle-solutions').addEventListener('click',()=>{bankReveal=!bankReveal;renderBank()});
  $('bank-prev').addEventListener('click',()=>{bankPage--;renderBank();window.scrollTo({top:0,behavior:'smooth'})});
  $('bank-next').addEventListener('click',()=>{bankPage++;renderBank();window.scrollTo({top:0,behavior:'smooth'})});
  session=getValidSession(storage.read());
  if(session?.status==='active'&&Date.now()>=session.deadline)finish(true);
  else show('home');
  setInterval(tick,500);
})();
