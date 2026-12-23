(function(){
const $=id=>document.getElementById(id);
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
let history=[],count=0,rolling=false;
function faceHTML(v,faces){
  if(faces===6&&PIPS[v]){
    let cells='';
    for(let i=0;i<9;i++) cells+='<span class="pip'+(PIPS[v].includes(i)?' on':'')+'"></span>';
    return '<div class="die pips" aria-label="'+v+'">'+cells+'</div>';
  }
  return '<div class="die num" aria-label="'+v+'">'+v+'</div>';
}
function roll(){
  if(rolling) return;
  const n=Math.min(10,Math.max(1,parseInt($('diceCount').value,10)||1));
  let faces=parseInt($('faces').value,10)||6;
  if(faces===0){ faces=Math.min(1000,Math.max(2,parseInt($('customFaces').value,10)||6)); }
  const results=Array.from({length:n},()=>randInt(faces)+1);
  rolling=true; $('rollBtn').disabled=true;
  if($('diceSound')&&$('diceSound').checked){ try{
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    for(let i=0;i<3;i++){ const o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.value=300+randInt(300); const t=ctx.currentTime+i*0.12;
      g.gain.setValueAtTime(0.08,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.07);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+0.08); }
  }catch(e){} }
  const dur=reducedMotion?0:700; const t0=performance.now();
  function frame(now){
    if(now-t0<dur){
      $('dice').innerHTML=Array.from({length:n},()=>faceHTML(randInt(faces)+1,faces)).join('');
      requestAnimationFrame(frame); return;
    }
    rolling=false; $('rollBtn').disabled=false; count++;
    $('dice').innerHTML=results.map(v=>faceHTML(v,faces)).join('');
    const sum=results.reduce((a,b)=>a+b,0);
    $('result').innerHTML='合計 '+sum+'<div class="note">平均 '+(sum/n).toFixed(1)+' ／ '+n+'個・'+faces+'面</div>';
    history.push({n:count,text:results.join(' + ')+' = '+sum,time:timeNow()});
    renderHistory();
  }
  requestAnimationFrame(frame);
}
function renderHistory(){
  $('history').innerHTML=history.slice().reverse().map(h=>'<li><span>'+h.n+'回目：'+esc(h.text)+'</span><span>'+h.time+'</span></li>').join('')||'<li>まだ結果がありません</li>';
}
document.addEventListener('DOMContentLoaded',()=>{
  $('dice').innerHTML=faceHTML(6,6)+faceHTML(1,6);
  renderHistory();
  $('faces').onchange=()=>{ $('customWrap').style.display=$('faces').value==='0'?'':'none'; };
  $('rollBtn').onclick=roll;
  $('dice').addEventListener('click',roll);
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); roll(); }
  });
  $('copyBtn').onclick=()=>history.length?copyText(history.map(h=>h.n+'回目：'+h.text).join('\n'),'履歴をコピーしました'):toast('履歴がありません');
  $('clearBtn').onclick=()=>{ history=[]; count=0; renderHistory(); };
});
})();
