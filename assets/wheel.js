(function(){
const $=id=>document.getElementById(id);
const pageKey=document.body.dataset.page||'home';
const PALETTES={
 vivid:['#c2183f','#4361ee','#f2a03d','#2a9d8f','#9b5de5','#ef476f','#118ab2','#06d6a0','#f15bb5','#00bbf9','#fee440','#8ac926'],
 pastel:['#ffb4a2','#ffcdb2','#b7e4c7','#a2d2ff','#cdb4db','#ffc8dd','#bde0fe','#caffbf','#fdffb6','#ffadad','#a0c4ff','#d0f4de'],
 wafu:['#c73e3a','#e8a13a','#5a7d4f','#3a5a7c','#7c4a6e','#b5654d','#8a9a5b','#4a6e6e','#a63d40','#d9a441','#6e7c4a','#5c4a7c'],
 mono:['#222','#555','#888','#aaa','#333','#666','#999','#bbb','#444','#777','#9a9a9a','#ccc']};
let COLORS=PALETTES.vivid; let textScale=1; const imgCache={};
let items=[]; // {name, weight, excluded}
let history=[]; let spinCount=0; let spinning=false; let rotation=0; let lastRemoved=null;
const PRESETS={
 gohan:['ラーメン','カレー','寿司','うどん','焼肉','パスタ','丼もの','サラダ'],
 touban:['田中','佐藤','鈴木','高橋','伊藤','渡辺'],
 yesno:['はい','いいえ'],
 junban:['1番','2番','3番','4番','5番','6番']
};
function parseText(text){
  const prev={}; items.forEach(i=>{prev[i.name]={color:i.color,img:i.img};});
  const out=[];
  text.split('\n').forEach(line=>{
    const t=line.trim(); if(!t) return; // blank lines ignored
    const m=t.match(/^(.*?)\s*\*\s*(\d+(?:\.\d+)?)$/);
    if(m&&m[1].trim()) out.push({name:m[1].trim(),weight:Math.min(99,Math.max(0.1,parseFloat(m[2]))),excluded:false,...(prev[m[1].trim()]||{})});
    else out.push({name:t,weight:1,excluded:false,...(prev[t]||{})});
  });
  return out.slice(0,100);
}
function active(){ return items.filter(i=>!i.excluded); }
function totalWeight(list){ return list.reduce((s,i)=>s+i.weight,0); }
function pct(i){ const t=totalWeight(active()); return t? (i.weight/t*100):0; }
function save(){ try{ localStorage.setItem('wheel-'+pageKey, JSON.stringify({items,history,spinCount})); }catch(e){} }
function load(){
  // share link first
  if(location.hash.length>1){
    try{ const d=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(1)))));
      if(Array.isArray(d.items)&&d.items.length){ items=d.items.map(x=>({name:String(x[0]),weight:+x[1]||1,excluded:false})); return; }
    }catch(e){}
  }
  try{ const d=JSON.parse(localStorage.getItem('wheel-'+pageKey)||'null');
    if(d&&d.items&&d.items.length){ items=d.items; history=d.history||[]; spinCount=d.spinCount||0; return; }
  }catch(e){}
  const preset=document.body.dataset.preset||'gohan';
  items=(PRESETS[preset]||PRESETS.gohan).map(n=>({name:n,weight:1,excluded:false}));
}
function syncTextarea(){ $('items').value=items.map(i=>i.weight!==1? i.name+' *'+i.weight : i.name).join('\n'); }
function renderList(){
  const el=$('itemList'); el.innerHTML='';
  items.forEach((it,idx)=>{
    const row=document.createElement('div'); row.className='item-row'+(it.excluded?' excluded':'');
    row.innerHTML='<span class="dot" style="background:'+(it.color||COLORS[idx%COLORS.length])+'"></span>'+
      '<span class="nm">'+esc(it.name)+(it.excluded?'（除外中）':'')+'</span>'+
      '<span class="pct">'+(it.excluded?'—':pct(it).toFixed(1)+'%')+'</span>'+
      '<button type="button" class="btn sub small" data-act="minus" aria-label="当たりやすさを下げる">−</button>'+
      '<span class="w">×'+it.weight+'</span>'+
      '<button type="button" class="btn sub small" data-act="plus" aria-label="当たりやすさを上げる">＋</button>'+
      '<button type="button" class="btn sub small" data-act="toggle">'+(it.excluded?'戻す':'外す')+'</button>'+
      '<input type="color" value="'+(it.color||COLORS[idx%COLORS.length])+'" aria-label="色を選ぶ" style="width:34px;height:30px;padding:0;border:0;background:none;cursor:pointer">'+
      '<label class="btn sub small" style="cursor:pointer">画像<input type="file" accept="image/*" hidden></label>';
    const colorIn=row.querySelector('input[type=color]');
    colorIn.oninput=()=>{it.color=colorIn.value;draw();row.querySelector('.dot').style.background=it.color;save();};
    const fileIn=row.querySelector('input[type=file]');
    fileIn.onchange=()=>{const f=fileIn.files[0];if(!f)return;const rd=new FileReader();
      rd.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=96;
        const x=c.getContext('2d');const sc=Math.max(96/im.width,96/im.height);
        x.drawImage(im,(96-im.width*sc)/2,(96-im.height*sc)/2,im.width*sc,im.height*sc);
        it.img=c.toDataURL('image/jpeg',0.8);imgCache[it.name]=null;renderAll();save();toast('画像を入れました');};
        im.src=rd.result;};rd.readAsDataURL(f);};
    row.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      const a=b.dataset.act;
      if(a==='plus') it.weight=Math.min(99,+(it.weight+ (it.weight>=1?1:0.1)).toFixed(1));
      if(a==='minus') it.weight=Math.max(0.1,+(it.weight-(it.weight>1?1:0.1)).toFixed(1));
      if(a==='toggle') it.excluded=!it.excluded;
      syncTextarea(); renderAll(); save();
    });
    el.appendChild(row);
  });
  $('countNote').textContent='項目 '+active().length+' 件（除外中 '+items.filter(i=>i.excluded).length+' 件）';
  $('spinBtn').disabled = active().length<2 || spinning;
}
function draw(){
  const cv=$('wheel'); const ctx=cv.getContext('2d');
  const size=cv.width, cx=size/2, cy=size/2, r=size/2-8;
  ctx.clearRect(0,0,size,size);
  const list=active(); const t=totalWeight(list);
  if(!list.length||!t){ ctx.fillStyle='#d69ba3'; ctx.font='28px sans-serif'; ctx.textAlign='center'; ctx.fillText('項目を入れてください',cx,cy); return; }
  let start=rotation-Math.PI/2;
  list.forEach((it)=>{
    const idx=items.indexOf(it);
    const sweep=it.weight/t*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,start,start+sweep); ctx.closePath();
    ctx.fillStyle=it.color||COLORS[idx%COLORS.length]; ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.stroke();
    // label
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(start+sweep/2);
    ctx.fillStyle='#fff'; ctx.font='bold '+(Math.max(15,Math.min(30,340/Math.max(6,list.length)))*textScale)+'px sans-serif';
    ctx.textAlign='right'; ctx.textBaseline='middle';
    let label=it.name; if(label.length>12) label=label.slice(0,11)+'…';
    ctx.fillText(label,r-(it.img?86:16),0); ctx.restore();
    if(it.img){ let im=imgCache[it.name];
      if(!im){ im=new Image(); im.onload=()=>draw(); im.src=it.img; imgCache[it.name]=im; }
      if(im.complete&&im.naturalWidth){ const mid=start+sweep/2, ix=cx+Math.cos(mid)*(r-42), iy=cy+Math.sin(mid)*(r-42);
        ctx.save(); ctx.beginPath(); ctx.arc(ix,iy,30,0,Math.PI*2); ctx.clip();
        ctx.drawImage(im,ix-30,iy-30,60,60); ctx.restore();
        ctx.beginPath(); ctx.arc(ix,iy,30,0,Math.PI*2); ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.stroke(); } }
    start+=sweep;
  });
  ctx.beginPath(); ctx.arc(cx,cy,r*0.16,0,Math.PI*2); ctx.fillStyle='#fff'; ctx.fill();
  ctx.strokeStyle='#5c1224'; ctx.stroke();
}
function renderHistory(){
  const el=$('history'); el.innerHTML=history.slice().reverse().map(h=>
    '<li><span>'+h.n+'回目：<b>'+esc(h.name)+'</b>（'+h.pct+'%）</span><span>'+h.time+'</span></li>').join('')||'<li>まだ結果がありません</li>';
}
function renderAll(){ renderList(); draw(); renderHistory(); }
let audioCtx=null;
function tick(freq){
  if(!$('sound').checked) return;
  try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.frequency.value=freq||900; g.gain.setValueAtTime(0.06,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.05);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+0.06);
  }catch(e){}
}
function pickByFraction(list,frac){ const t=totalWeight(list); let x=frac*t;
  for(const it of list){ x-=it.weight; if(x<0) return it; } return list[list.length-1]; }
async function sha256hex(text){ const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join(''); }
let verifySeed=null,verifyCommit='';
async function newCommitment(){
  verifySeed=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  verifyCommit=await sha256hex(verifySeed+'|'+$('items').value);
  const el=$('commitNote');
  if(el)el.textContent='回す前の約束（ハッシュ）：'+verifyCommit.slice(0,24)+'… 結果はこの種から決まります。結果のあとで種明かしを表示するので、誰でも同じ計算で確かめられます。';
}
async function seedFractions(n){
  if(!($('verifyMode')&&$('verifyMode').checked&&verifySeed)) return null;
  const fracs=[];
  for(let k=0;k<n;k++){ const h=await sha256hex(verifySeed+'|'+$('items').value+'|'+k);
    fracs.push(parseInt(h.slice(0,12),16)/0x1000000000000); }
  return fracs;
}
function pickWeighted(list){
  const t=totalWeight(list); let x=randInt(1000000)/1000000*t;
  for(const it of list){ x-=it.weight; if(x<0) return it; }
  return list[list.length-1];
}
async function spin(){
  const list=active(); if(list.length<2||spinning) return;
  if($('countdown')&&$('countdown').checked&&!reducedMotion&&!spin._counted){
    spin._counted=true; spinning=true; renderList();
    let n=3; $('result').textContent=n;
    const iv=setInterval(()=>{ n--; if(n>0){$('result').textContent=n;}
      else{ clearInterval(iv); spinning=false; spin(); spin._counted=false; } },650);
    return;
  }
  spinning=true; renderList();
  const pickN=Math.min(parseInt($('pickN').value,10)||1, list.length);
  // fair ordered winners without replacement
  const pool=list.slice(); const winners=[];
  const seedFracs=await seedFractions(pickN);
  for(let k=0;k<pickN;k++){ const w=seedFracs?pickByFraction(pool,seedFracs[k]):pickWeighted(pool); winners.push(w); pool.splice(pool.indexOf(w),1); }
  const winner=winners[0];
  const t=totalWeight(list);
  let acc=0; for(const it of list){ if(it===winner) break; acc+=it.weight; }
  const centerFrac=(acc+winner.weight/2)/t;
  const target= -centerFrac*Math.PI*2; // rotation so winner center at pointer (top)
  const dur=reducedMotion?0:parseInt($('duration').value,10);
  const startRot=rotation;
  const turns=Math.PI*2*5;
  let endRot=startRot+turns+(((target-startRot)%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const t0=performance.now(); let lastTickSeg=-1;
  $('result').textContent='回っています…';
  let drum=null;
  if($('sound').checked&&dur>0){ let beat=0; drum=setInterval(()=>{tick(160+beat*8);beat++;},120); }
  function frame(now){
    const p=dur?Math.min(1,(now-t0)/dur):1;
    const ease=1-Math.pow(1-p,4);
    rotation=startRot+(endRot-startRot)*ease;
    draw();
    const seg=Math.floor(rotation/(Math.PI*2/list.length));
    if(seg!==lastTickSeg){ lastTickSeg=seg; if(p<1) tick(); }
    if(p<1) requestAnimationFrame(frame);
    else { if(drum)clearInterval(drum); finish(winners); }
  }
  requestAnimationFrame(frame);
}
function finish(winners){
  spinning=false; spinCount++;
  const w=winners[0];
  const p=pct(w).toFixed(1);
  history.push({n:spinCount,name:winners.map(x=>x.name).join('、'),pct:p,time:timeNow()});
  $('result').innerHTML=winners.length>1
    ? winners.map((x,i)=>(i+1)+'位：'+esc(x.name)).join('<br>')
    : '「'+esc(w.name)+'」に決まりました！<div class="note">当たる確率は '+p+'% でした</div>';
  $('result').setAttribute('aria-live','polite');
  if($('verifyMode')&&$('verifyMode').checked&&verifySeed){
    $('result').innerHTML+='<div class="note">種明かし：'+verifySeed+'<br>回す前のハッシュ：'+verifyCommit.slice(0,24)+'…<br>確かめ方：SHA-256（種＋「|」＋項目テキスト＋「|0」）の先頭12桁を割合にして、確率の幅に当てはめると同じ結果になります。</div>';
    verifySeed=null; newCommitment();
  }
  if($('survival')&&$('survival').checked){
    winners.forEach(x=>x.excluded=true); lastRemoved=winners.slice();
    $('undoBtn').style.display='';
    const left=active();
    if(left.length===1){ $('result').innerHTML='最後まで残ったのは「'+esc(left[0].name)+'」です！';
      history.push({n:spinCount,name:'生存：'+left[0].name,pct:p,time:timeNow()}); }
    else if(left.length>1){ $('result').innerHTML='「'+esc(w.name)+'」が脱落しました。残り'+left.length+'件です。もう一回回してください。'; }
  } else if($('autoExclude').checked){
    winners.forEach(x=>x.excluded=true); lastRemoved=winners.slice();
    $('undoBtn').style.display='';
  }
  renderAll(); save();
  if($('voice')&&$('voice').checked&&'speechSynthesis' in window){
    try{ const u=new SpeechSynthesisUtterance(winners.map(x=>x.name).join('、')+'に決まりました');
      u.lang='ja-JP'; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){}
  }
  if($('confetti')&&$('confetti').checked&&!reducedMotion) confettiBurst();
}
function confettiBurst(){
  const cv=document.createElement('canvas'); cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60';
  cv.width=innerWidth; cv.height=innerHeight; document.body.appendChild(cv);
  const ctx=cv.getContext('2d');
  const parts=Array.from({length:120},()=>({x:randInt(cv.width),y:-20-randInt(200),s:5+randInt(7),vy:2+randInt(4),vx:-2+randInt(5),c:COLORS[randInt(COLORS.length)],r:randInt(360)}));
  const t0=performance.now();
  (function frame(now){
    ctx.clearRect(0,0,cv.width,cv.height);
    parts.forEach(p=>{ p.y+=p.vy; p.x+=p.vx; p.r+=4;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r*Math.PI/180); ctx.fillStyle=p.c; ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.6); ctx.restore(); });
    if(now-t0<2600) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}
function init(){
  load(); syncTextarea(); renderAll();
  $('items').addEventListener('input',e=>{ items=parseText(e.target.value); renderAll(); save(); });
  $('spinBtn').onclick=spin;
  $('wheel').addEventListener('click',spin);
  document.addEventListener('keydown',e=>{
    if((e.code==='Space'||e.code==='Enter')&&!/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); spin(); }
  });
  document.querySelectorAll('button[data-preset]').forEach(b=>b.onclick=()=>{
    items=PRESETS[b.dataset.preset].map(n=>({name:n,weight:1,excluded:false}));
    syncTextarea(); renderAll(); save(); toast('セットを入れました');
  });
  $('shuffleBtn').onclick=()=>{ items=shuffle(items); syncTextarea(); renderAll(); save(); };
  $('sortBtn').onclick=()=>{ items.sort((a,b)=>a.name.localeCompare(b.name,'ja')); syncTextarea(); renderAll(); save(); };
  $('clearBtn').onclick=()=>{ items=[]; syncTextarea(); renderAll(); save(); };
  $('restoreBtn').onclick=()=>{ items.forEach(i=>i.excluded=false); renderAll(); save(); toast('全ての項目を戻しました'); };
  $('undoBtn').onclick=()=>{ if(lastRemoved){ lastRemoved.forEach(i=>i.excluded=false); lastRemoved=null; $('undoBtn').style.display='none'; renderAll(); save(); toast('元に戻しました'); } };
  $('removeRespinBtn').onclick=()=>{
    const last=history[history.length-1]; if(!last){ toast('先に1回回してください'); return; }
    const names=last.name.split('、');
    lastRemoved=items.filter(i=>names.includes(i.name)&&!i.excluded);
    lastRemoved.forEach(i=>i.excluded=true); $('undoBtn').style.display='';
    renderAll(); save(); spin();
  };
  $('shareBtn').onclick=()=>{
    const data=btoa(unescape(encodeURIComponent(JSON.stringify({items:items.map(i=>[i.name,i.weight])}))));
    copyText(location.origin+location.pathname+'#'+data,'共有リンクをコピーしました');
  };
  $('copyHistoryBtn').onclick=()=>{
    if(!history.length){ toast('履歴がありません'); return; }
    copyText(history.map(h=>h.n+'回目：'+h.name+'（'+h.pct+'%）'+h.time).join('\n'),'履歴をコピーしました');
  };
  if($('palette')) $('palette').onchange=e=>{ COLORS=PALETTES[e.target.value]||PALETTES.vivid; renderAll(); };
  if($('textSize')) $('textSize').oninput=e=>{ textScale=parseFloat(e.target.value); draw(); };
  if($('verifyMode')){ $('verifyMode').addEventListener('change',e=>{ if(e.target.checked)newCommitment(); else $('commitNote').textContent=''; });
    $('items').addEventListener('input',()=>{ if($('verifyMode').checked)newCommitment(); }); }
  $('clearHistoryBtn').onclick=()=>{ history=[]; spinCount=0; renderHistory(); save(); };
  if($('csvBtn')) $('csvBtn').onclick=()=>{
    if(!history.length){ toast('履歴がありません'); return; }
    const csv='\ufeff回数,結果,確率%,時刻\n'+history.map(h=>[h.n,'"'+String(h.name).replace(/"/g,'""')+'"',h.pct,h.time].join(',')).join('\n');
    const a=document.createElement('a'); a.download='roulette-history.csv';
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('CSVを保存しました');
  };
  function resultText(){ const last=history[history.length-1];
    return last? 'ルーレットの結果：「'+last.name+'」に決まりました' : 'ルーレットで公平に決めよう'; }
  if($('lineBtn')) $('lineBtn').onclick=()=>{
    window.open('https://line.me/R/msg/text/?'+encodeURIComponent(resultText()+' '+location.origin+location.pathname),'_blank','noopener'); };
  if($('xBtn')) $('xBtn').onclick=()=>{
    window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(resultText())+'&url='+encodeURIComponent(location.origin+location.pathname),'_blank','noopener'); };
  if($('embedBtn')) $('embedBtn').onclick=()=>{
    copyText('<iframe src="'+location.origin+location.pathname+'?embed=1" width="100%" height="720" style="border:0" loading="lazy" title="ルーレット"></iframe>','埋め込みコードをコピーしました'); };
}
document.addEventListener('DOMContentLoaded',init);
})();
// --- v2 gaps (appended module, runs after main init) ---
document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  if(!$('items')) return;
  // duplicate warning
  function dupCheck(){
    const names=$('items').value.split('\n').map(s=>s.trim().replace(/\s*\*\s*[\d.]+$/,'')).filter(Boolean);
    const seen={},dups=[];
    names.forEach(n=>{ seen[n]=(seen[n]||0)+1; if(seen[n]===2)dups.push(n); });
    const el=$('dupNote');
    if(el) el.textContent=dups.length? '注意：「'+dups.join('」「')+'」が重複しています。同じ名前が2行あると当たる確率が2倍になります。同姓同名の別人は「田中（1組）」のように書き分けてください。':'';
  }
  $('items').addEventListener('input',dupCheck); dupCheck();
  const merge=$('mergeDupBtn');
  if(merge) merge.onclick=()=>{
    const seen=new Set(),out=[];
    $('items').value.split('\n').forEach(l=>{ const t=l.trim(); if(!t)return;
      const key=t.replace(/\s*\*\s*[\d.]+$/,''); if(seen.has(key))return; seen.add(key); out.push(t); });
    $('items').value=out.join('\n'); $('items').dispatchEvent(new Event('input')); toast('重複をまとめました');
  };
  // number range input
  const numBtn=$('numRangeBtn');
  if(numBtn) numBtn.onclick=()=>{
    let a=parseInt($('numFrom').value,10),b=parseInt($('numTo').value,10);
    if(isNaN(a)||isNaN(b)){toast('番号の範囲を入れてください');return;}
    if(a>b)[a,b]=[b,a]; if(b-a>99){toast('番号は100個までです');b=a+99;}
    const arr=[]; for(let i=a;i<=b;i++)arr.push(String(i));
    $('items').value=arr.join('\n'); $('items').dispatchEvent(new Event('input')); toast('番号を入れました');
  };
  // table paste: first column only
  $('items').addEventListener('paste',e=>{
    const text=(e.clipboardData||window.clipboardData).getData('text');
    if(text.includes('\t')){
      e.preventDefault();
      const first=text.split('\n').map(l=>l.split('\t')[0].trim()).filter(Boolean).join('\n');
      $('items').value=first; $('items').dispatchEvent(new Event('input'));
      toast('表の1列目だけを取り込みました');
    }
  });
  // named templates (my lists)
  const TKEY='wheel-templates';
  function templates(){ try{return JSON.parse(localStorage.getItem(TKEY)||'{}')}catch(e){return{}} }
  function refreshTpl(){
    const sel=$('tplSelect'); if(!sel)return;
    sel.innerHTML=Object.keys(templates()).map(n=>'<option>'+esc(n)+'</option>').join('')||'<option value="">（保存済みなし）</option>';
  }
  refreshTpl();
  if($('tplSaveBtn')) $('tplSaveBtn').onclick=()=>{
    const name=$('tplName').value.trim(); if(!name){toast('保存名を入れてください');return;}
    const t=templates(); t[name]=$('items').value;
    try{localStorage.setItem(TKEY,JSON.stringify(t));}catch(e){}
    refreshTpl(); toast('「'+name+'」を保存しました');
  };
  if($('tplLoadBtn')) $('tplLoadBtn').onclick=()=>{
    const t=templates(),name=$('tplSelect').value;
    if(!name||!(name in t)){toast('保存済みリストがありません');return;}
    $('items').value=t[name]; $('items').dispatchEvent(new Event('input')); toast('「'+name+'」を読み込みました');
  };
  if($('tplDeleteBtn')) $('tplDeleteBtn').onclick=()=>{
    const t=templates(),name=$('tplSelect').value; if(!name)return;
    delete t[name]; try{localStorage.setItem(TKEY,JSON.stringify(t));}catch(e){}
    refreshTpl(); toast('削除しました');
  };
  // fullscreen / projector
  if($('fsBtn')) $('fsBtn').onclick=()=>{
    const card=$('wheelCard');
    if(document.fullscreenElement) document.exitFullscreen();
    else if(card.requestFullscreen) card.requestFullscreen().catch(()=>toast('全画面にできませんでした'));
  };
  // QR of share link (generated locally, nothing sent out)
  if($('qrBtn')) $('qrBtn').onclick=()=>{
    const items=$('items').value.split('\n').map(s=>s.trim()).filter(Boolean).map(l=>{
      const m=l.match(/^(.*?)\s*\*\s*([\d.]+)$/); return m?[m[1].trim(),parseFloat(m[2])]:[l,1]; });
    const data=btoa(unescape(encodeURIComponent(JSON.stringify({items}))));
    const url=location.origin+location.pathname+'#'+data;
    const box=$('qrBox');
    try{
      const qr=qrcode(0,'M'); qr.addData(url); qr.make();
      box.innerHTML=qr.createSvgTag({cellSize:5,margin:10,scalable:true})+
        '<p class="note">このQRコードを読み取ると、同じ項目のルーレットが開きます（QRはこの端末で作られ、外部に送られません）。</p>';
      box.style.display='';
    }catch(e){ toast('項目が多すぎてQRコードにできません。共有リンクを使ってください'); }
  };
  // fairness audit: 10,000 simulated spins
  if($('auditBtn')) $('auditBtn').onclick=()=>{
    const lines=$('items').value.split('\n').map(s=>s.trim()).filter(Boolean).map(l=>{
      const m=l.match(/^(.*?)\s*\*\s*([\d.]+)$/); return m?{name:m[1].trim(),w:parseFloat(m[2])}:{name:l,w:1}; });
    if(lines.length<2){toast('項目を2つ以上入れてください');return;}
    const total=lines.reduce((s,x)=>s+x.w,0), counts=lines.map(()=>0), N=10000;
    for(let i=0;i<N;i++){ let x=randInt(1000000)/1000000*total;
      for(let j=0;j<lines.length;j++){ x-=lines[j].w; if(x<0){counts[j]++;break;} } }
    $('auditResult').innerHTML='<p class="note">10,000回まわしたシミュレーション（実際の抽選と同じ乱数・同じ確率）</p>'+
      lines.map((l,j)=>'<div class="item-row"><span class="nm">'+esc(l.name)+'</span><span class="pct">期待 '+(l.w/total*100).toFixed(1)+'%</span><span class="pct">結果 '+(counts[j]/N*100).toFixed(1)+'%（'+counts[j]+'回）</span></div>').join('');
  };
  // team split
  if($('teamBtn')) $('teamBtn').onclick=()=>{
    const names=$('items').value.split('\n').map(s=>s.trim().replace(/\s*\*\s*[\d.]+$/,'')).filter(Boolean);
    const n=Math.min(20,Math.max(2,parseInt($('teamCount').value,10)||2));
    if(names.length<n){toast('項目がチーム数より少ないです');return;}
    const shuffled=shuffle(names), teams=Array.from({length:n},()=>[]);
    shuffled.forEach((name,i)=>teams[i%n].push(name));
    const text=teams.map((t,i)=>'チーム'+(i+1)+'：'+t.join('、')).join('\n');
    $('teamResult').innerHTML=teams.map((t,i)=>'<li><span>チーム'+(i+1)+'</span><b>'+esc(t.join('、'))+'</b></li>').join('');
    $('teamResult').dataset.text=text;
  };
  if($('teamCopyBtn')) $('teamCopyBtn').onclick=()=>{
    const t=$('teamResult').dataset.text; if(!t){toast('先にチーム分けしてください');return;}
    copyText(t,'チーム分けをコピーしました');
  };
});
// --- v3 trust gaps: verifiable mode, result image, OBS mode ---
document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  if(!$('items'))return;
  const _q=new URLSearchParams(location.search); if(_q.get('obs')==='1'||_q.get('embed')==='1'){
    document.body.classList.add('obs');
    const st=document.createElement('style');
    st.textContent='body.obs{background:transparent}body.obs header,body.obs footer,body.obs .lead,body.obs h1{display:none}body.obs main{padding:0}body.obs .grid2{grid-template-columns:1fr}body.obs section[aria-label="項目の編集"],body.obs section[aria-label="結果の履歴"],body.obs section[aria-label="公平さチェックとチーム分け"],body.obs .tools{display:none}body.obs .card{border:0;background:transparent}';
    document.head.appendChild(st);
  }
  async function sha256(text){
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  let seed=null,commitment='';
  async function newCommitment(){
    seed=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
    commitment=await sha256(seed+'|'+$('items').value);
    const el=$('commitNote');
    if(el)el.textContent='回す前の約束（ハッシュ）：'+commitment.slice(0,24)+'… 結果のあとで種明かしを表示します。あとから結果を変えるとハッシュが合わなくなります。';
  }
  if(false){
    $('items').addEventListener('input',()=>{ if($('verifyMode').checked)newCommitment(); });
    // intercept spin result reveal: watch result text change
    const obs=new MutationObserver(async()=>{
      const t=$('result').textContent;
      if($('verifyMode').checked&&seed&&t.includes('決まりました')&&!t.includes('種明かし')){
        const s=seed,c=commitment;
        $('result').innerHTML+='<div class="note">種明かし：'+s+'<br>回す前のハッシュ：'+c.slice(0,24)+'…</div>';
        seed=null; newCommitment();
      }
    });
    obs.observe($('result'),{childList:true,subtree:true});
  }
  if($('imgBtn'))$('imgBtn').onclick=()=>{
    const cv=document.createElement('canvas');cv.width=1200;cv.height=630;
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#1d060c';ctx.fillRect(0,0,1200,630);
    ctx.fillStyle='#ff8fa3';ctx.font='bold 44px sans-serif';ctx.textAlign='center';
    ctx.fillText('ルーレットの結果',600,110);
    ctx.fillStyle='#f6e8ea';ctx.font='bold 72px sans-serif';
    const text=$('result').textContent.replace(/\s+/g,' ').slice(0,40);
    ctx.fillText(text,600,320,1100);
    ctx.font='30px sans-serif';ctx.fillStyle='#7a6a5c';
    ctx.fillText(new Date().toLocaleString('ja-JP'),600,520);
    const a=document.createElement('a');a.download='roulette-result.png';a.href=cv.toDataURL('image/png');a.click();
    toast('結果画像を保存しました');
  };
});
