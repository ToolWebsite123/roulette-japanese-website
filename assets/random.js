(function(){
const $=id=>document.getElementById(id);
let history=[],count=0,excludedPool=new Set();
function generate(){
  let min=parseInt($('min').value,10), max=parseInt($('max').value,10);
  let n=Math.min(1000,Math.max(1,parseInt($('numCount').value,10)||1));
  if(isNaN(min)||isNaN(max)){ toast('最小と最大を入れてください'); return; }
  if(min>max){ [min,max]=[max,min]; $('min').value=min; $('max').value=max; }
  const range=max-min+1;
  const unique=$('unique').checked;
  if(unique&&n>range){ toast('重複なしでは最大 '+range+' 個までです'); n=range; }
  let pool=null;
  if($('excludeDrawn').checked){
    pool=[]; for(let v=min;v<=max;v++) if(!excludedPool.has(v)) pool.push(v);
    if(pool.length<n){ toast('残りが足りません（残り '+pool.length+' 個）。リセットしてください'); return; }
  }
  let results=[];
  if(pool){ results=shuffle(pool).slice(0,n); }
  else if(unique){
    if(range<=100000){ const all=[]; for(let v=min;v<=max;v++) all.push(v); results=shuffle(all).slice(0,n); }
    else{ const set=new Set(); while(set.size<n) set.add(min+randInt(range)); results=[...set]; }
  } else {
    results=Array.from({length:n},()=>min+randInt(range));
  }
  if($('decimals')&&$('decimals').checked){
    results=results.map(v=>+(v+randInt(100)/100).toFixed(2));
    if(unique) results=[...new Set(results)];
  }
  if($('sort').checked) results.sort((a,b)=>a-b);
  if($('excludeDrawn').checked){ results.forEach(v=>excludedPool.add(v)); updatePool(min,max); }
  count++;
  $('result').textContent=results.join('、');
  history.push({n:count,text:results.join(', '),time:timeNow()});
  renderHistory();
}
function updatePool(min,max){
  const total=max-min+1;
  $('poolNote').textContent='出た数字を除外中：残り '+(total-excludedPool.size)+' / '+total+' 個';
}
function renderHistory(){
  $('history').innerHTML=history.slice().reverse().map(h=>'<li><span>'+h.n+'回目：'+esc(h.text)+'</span><span>'+h.time+'</span></li>').join('')||'<li>まだ結果がありません</li>';
}
document.addEventListener('DOMContentLoaded',()=>{
  renderHistory();
  $('genBtn').onclick=generate;
  document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{
    const [a,c]=b.dataset.range.split('-'); $('min').value=a; $('max').value=c;
  });
  $('resetPoolBtn').onclick=()=>{ excludedPool.clear(); $('poolNote').textContent=''; toast('除外をリセットしました'); };
  $('copyBtn').onclick=()=>{
    const t=$('result').textContent.trim();
    if(!t||t==='ボタンを押してください'){ toast('先に数字を出してください'); return; }
    copyText(t.replace(/、/g,', '),'数字をコピーしました');
  };
  $('copyHistoryBtn').onclick=()=>history.length?copyText(history.map(h=>h.n+'回目：'+h.text).join('\n'),'履歴をコピーしました'):toast('履歴がありません');
  $('clearBtn').onclick=()=>{ history=[]; count=0; renderHistory(); };
});
})();
