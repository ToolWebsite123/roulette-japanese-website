(function(){
const $=id=>document.getElementById(id);
const COLORS=['#e4572e','#2a9d8f','#4361ee','#9b5de5','#ef476f','#06d6a0','#118ab2','#f15bb5','#8ac926','#f2a03d','#00bbf9','#fee440'];
let names=[],goals=[],rungs=[],rows=10,revealed=new Set();
function lines(t){ return t.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,12); }
function build(){
  names=lines($('names').value); goals=lines($('goals').value);
  if(names.length<2){ toast('参加者を2人以上入れてください'); return false; }
  while(goals.length<names.length) goals.push('はずれ');
  goals=shuffle(goals.slice(0,names.length)); // goal positions shuffled: each person equally likely to reach any goal
  rows=Math.max(6,names.length*2);
  rungs=[];
  for(let r=0;r<rows;r++){
    const row=[]; let c=0;
    while(c<names.length-1){
      if(randInt(100)<45){ row.push(c); c+=2; } else c+=1;
    }
    rungs.push(row);
  }
  revealed=new Set();
  draw(); renderResults();
  try{ localStorage.setItem('amida',JSON.stringify({n:$('names').value,g:$('goals').value})); }catch(e){}
  return true;
}
function trace(start){
  let col=start; const path=[col];
  for(let r=0;r<rows;r++){
    if(rungs[r].includes(col)) col+=1;
    else if(rungs[r].includes(col-1)) col-=1;
    path.push(col);
  }
  return {end:col,path};
}
function geom(){
  const w=Math.max(320,names.length*90), h=rows*36+90;
  const x=i=>40+i*(w-80)/Math.max(1,names.length-1);
  const y=r=>50+r*36;
  return {w,h,x,y};
}
function draw(){
  const {w,h,x,y}=geom();
  let s='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="あみだくじの図">';
  names.forEach((n,i)=>{ s+='<text x="'+x(i)+'" y="28" text-anchor="middle" font-size="15" font-weight="700" fill="#f6e8ea">'+esc(n)+'</text>'; });
  goals.forEach((g,i)=>{
    const shown=[...revealed].some(si=>trace(si).end===i);
    s+='<text x="'+x(i)+'" y="'+(h-12)+'" text-anchor="middle" font-size="15" font-weight="700" fill="'+(shown?'#ff8fa3':'#d69ba3')+'">'+esc($('hideGoals').checked&&!shown?'？':g)+'</text>';
  });
  names.forEach((n,i)=>{ s+='<line x1="'+x(i)+'" y1="40" x2="'+x(i)+'" y2="'+y(rows-1)+'" stroke="#7a2438" stroke-width="3"/>'; });
  rungs.forEach((row,r)=>row.forEach(c=>{
    s+='<line x1="'+x(c)+'" y1="'+y(r)+'" x2="'+x(c+1)+'" y2="'+y(r)+'" stroke="#7a2438" stroke-width="3"/>';
  }));
  revealed.forEach(si=>{
    const {path}=trace(si);
    let d='M '+x(path[0])+' 40';
    for(let r=0;r<rows;r++){ d+=' L '+x(path[r])+' '+y(r)+' L '+x(path[r+1])+' '+y(r); }
    d+=' L '+x(path[rows])+' '+(h-34);
    s+='<path d="'+d+'" fill="none" stroke="'+COLORS[si%COLORS.length]+'" stroke-width="4" stroke-linejoin="round"/>';
  });
  s+='</svg>';
  $('board').innerHTML=s;
  // name buttons
  $('nameBtns').innerHTML=names.map((n,i)=>
    '<button type="button" class="btn sub small" data-i="'+i+'" '+(revealed.has(i)?'disabled':'')+'>'+esc(n)+' の線をたどる</button>').join(' ');
  $('nameBtns').querySelectorAll('button').forEach(b=>b.onclick=()=>{ revealed.add(+b.dataset.i); draw(); renderResults(); });
}
function renderResults(){
  const done=[...revealed].sort((a,b)=>a-b);
  $('results').innerHTML=done.length? done.map(i=>'<li><span>'+esc(names[i])+'</span><b>'+esc(goals[trace(i).end])+'</b></li>').join('')
    : '<li>名前のボタンを押すと結果が出ます</li>';
}
function init(){
  if(location.hash.length>1){
    try{ const d=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(1)))));
      if(Array.isArray(d.n)&&Array.isArray(d.r)){
        $('names').value=d.n.join('\n'); $('goals').value=(d.g||[]).join('\n');
        setTimeout(()=>{ names=d.n; goals=d.g; rungs=d.r; rows=rungs.length; revealed=new Set(); draw(); renderResults();
          $('fingerprint').textContent='固定リンクで開いています。線とゴールは作った時点のままです。自分の名前のボタンを自分で押してください。';
        },0);
      } else { $('names').value=d.n||''; $('goals').value=d.g||''; }
    }catch(e){}
  }
  if(!$('names').value){
    try{ const d=JSON.parse(localStorage.getItem('amida')||'null');
      if(d){ $('names').value=d.n; $('goals').value=d.g; } }catch(e){}
  }
  if(!$('names').value){ $('names').value='田中\n佐藤\n鈴木\n高橋'; $('goals').value='当たり\nはずれ\nはずれ\nはずれ'; }
  build();
  $('makeBtn').onclick=()=>{ if(build()) toast('あみだくじを作りました'); };
  $('allBtn').onclick=()=>{ names.forEach((_,i)=>revealed.add(i)); draw(); renderResults(); };
  $('hideGoals').onchange=draw;
  $('copyBtn').onclick=()=>{
    if(!revealed.size){ toast('先に結果を出してください'); return; }
    copyText([...revealed].sort((a,b)=>a-b).map(i=>names[i]+' → '+goals[trace(i).end]).join('\n'),'結果をコピーしました');
  };
  $('shareBtn').onclick=async()=>{
    // fixed ladder: rungs+goals frozen in link, fingerprint proves no later change
    const payload=JSON.stringify({n:names,g:goals,r:rungs});
    const data=btoa(unescape(encodeURIComponent(payload)));
    copyText(location.origin+location.pathname+'#'+data,'固定リンクをコピーしました（線とゴールは変更できません）');
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
    const fp=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
    $('fingerprint').textContent='このくじの指紋（ハッシュ）：'+fp.slice(0,24)+'… リンクを送ったあとに線やゴールを変えると指紋が変わります。参加者は自分の名前のボタンを自分で押してください。';
  };
  document.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{
    const t=b.dataset.tpl;
    if(t==='junban'){ $('goals').value=lines($('names').value).map((_,i)=>(i+1)+'番').join('\n'); }
    if(t==='atari'){ $('goals').value=lines($('names').value).map((_,i)=>i===0?'当たり':'はずれ').join('\n'); }
    if(t==='touban'){ $('goals').value=lines($('names').value).map((_,i)=>i===0?'当番':'お休み').join('\n'); }
    build();
  });
}
document.addEventListener('DOMContentLoaded',init);
})();

document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  if(!$('amidaTeamBtn'))return;
  $('amidaTeamBtn').onclick=()=>{
    const names=$('teamNames').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,100);
    const n=Math.min(20,Math.max(2,parseInt($('amidaTeamCount').value,10)||2));
    if(names.length<n){toast('名前がチーム数より少ないです');return;}
    const shuffled=shuffle(names),teams=Array.from({length:n},()=>[]);
    shuffled.forEach((name,i)=>teams[i%n].push(name));
    const label=i=>i<26?String.fromCharCode(65+i):String(i+1);
    $('amidaTeamResult').innerHTML=teams.map((t,i)=>'<li><span>チーム'+label(i)+'</span><b>'+esc(t.join('、'))+'</b></li>').join('');
    $('amidaTeamResult').dataset.text=teams.map((t,i)=>'チーム'+label(i)+'：'+t.join('、')).join('\n');
  };
  $('amidaTeamCopyBtn').onclick=()=>{
    const t=$('amidaTeamResult').dataset.text; if(!t){toast('先にチーム分けしてください');return;}
    copyText(t,'チーム分けをコピーしました');
  };
});
