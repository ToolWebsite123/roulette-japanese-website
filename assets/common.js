// Shared helpers. Randomness: crypto.getRandomValues (fair, unbiased via rejection sampling).
function randInt(maxExclusive){ // 0 <= n < maxExclusive
  if(maxExclusive<=0) throw new Error('bad range');
  const limit = Math.floor(0x100000000/maxExclusive)*maxExclusive;
  const buf = new Uint32Array(1);
  do{ crypto.getRandomValues(buf); }while(buf[0]>=limit);
  return buf[0]%maxExclusive;
}
function shuffle(arr){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=randInt(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function toast(msg){
  let t=document.querySelector('.toast');
  if(!t){ t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t); }
  t.textContent=msg; t.classList.add('show');
  clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),2600);
}
async function copyText(text, okMsg){
  try{ await navigator.clipboard.writeText(text); toast(okMsg||'コピーしました'); return true; }
  catch(e){
    const ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta);
    ta.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){}
    ta.remove(); toast(ok?(okMsg||'コピーしました'):'コピーできませんでした'); return ok;
  }
}
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function timeNow(){ const d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Theme toggle: dark crimson default, light option saved per device
(function(){
  try{ const t=localStorage.getItem('theme'); document.documentElement.dataset.theme=t||'light'; }catch(e){ document.documentElement.dataset.theme='light'; }
  document.addEventListener('DOMContentLoaded',()=>{
    const bar=document.querySelector('header.site .bar'); if(!bar)return;
    const b=document.createElement('button');
    b.type='button'; b.className='btn sub small theme-toggle'; b.id='themeToggle';
    const label=()=>document.documentElement.dataset.theme==='light'?'ダークにする':'ライトにする';
    b.textContent=label();
    b.onclick=()=>{
      const next=document.documentElement.dataset.theme==='light'?'dark':'light';
      document.documentElement.dataset.theme=next;
      try{localStorage.setItem('theme',next);}catch(e){}
      b.textContent=label();
    };
    bar.appendChild(b);
  });
})();
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));}
