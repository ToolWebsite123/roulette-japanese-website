(function(){
const $=id=>document.getElementById(id);
let history=[],count=0,heads=0,tails=0,flipping=false;
function flip(){
  if(flipping)return;
  const n=Math.min(10,Math.max(1,parseInt($('coinCount').value,10)||1));
  const results=Array.from({length:n},()=>randInt(2)===0?'表':'裏');
  flipping=true;$('flipBtn').disabled=true;
  const coin=$('coin'); coin.classList.remove('flip'); void coin.offsetWidth;
  if(!reducedMotion) coin.classList.add('flip');
  setTimeout(()=>{
    flipping=false;$('flipBtn').disabled=false;count++;
    results.forEach(r=>r==='表'?heads++:tails++);
    coin.textContent=results[0];
    $('result').innerHTML=results.join('、')+'<div class="note">これまで 表 '+heads+'回 ／ 裏 '+tails+'回</div>';
    history.push({n:count,text:results.join('、'),time:timeNow()}); renderHistory();
  },reducedMotion?0:800);
}
function renderHistory(){
  $('history').innerHTML=history.slice().reverse().map(h=>'<li><span>'+h.n+'回目：'+esc(h.text)+'</span><span>'+h.time+'</span></li>').join('')||'<li>まだ結果がありません</li>';
}
document.addEventListener('DOMContentLoaded',()=>{
  renderHistory(); $('flipBtn').onclick=flip; $('coin').addEventListener('click',flip);
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)){e.preventDefault();flip();}
  });
  $('copyBtn').onclick=()=>history.length?copyText(history.map(h=>h.n+'回目：'+h.text).join('\n'),'履歴をコピーしました'):toast('履歴がありません');
  $('clearBtn').onclick=()=>{history=[];count=0;heads=0;tails=0;renderHistory();};
});
})();
