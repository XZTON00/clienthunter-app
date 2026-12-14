/* Effects ported from React Bits (count-up, blur text, spotlight card) to dependency-free vanilla JS.
   The app has no React/Vite build step, so we reuse the ideas rather than the React components. */
const FX=(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let PREV={};
  const easeOutExpo=t=>t>=1?1:1-Math.pow(2,-10*t);
  const fmt=n=>Math.round(n).toLocaleString('en-IN');

  /* CountUp: <span data-cu="42" data-k="key"> animates from the last shown value (or 0) to 42 */
  function count(root){
    root.querySelectorAll('[data-cu]').forEach(el=>{
      const to=+el.dataset.cu,k=el.dataset.k||'',from=reduce?to:(PREV[k]||0);
      PREV[k]=to;
      if(from===to){el.textContent=fmt(to);return}
      const t0=performance.now(),D=900;
      (function f(t){const p=Math.min(1,(t-t0)/D);el.textContent=fmt(from+(to-from)*easeOutExpo(p));if(p<1)requestAnimationFrame(f)})(t0);
    });
  }
  const reset=()=>{PREV={}};

  /* BlurText: words fade/blur in one after another (animation itself lives in CSS) */
  function blur(root){
    root.querySelectorAll('.bt').forEach(el=>{
      if(el.dataset.done)return;el.dataset.done=1;
      const words=el.textContent.split(' ');el.setAttribute('aria-label',el.textContent);
      el.innerHTML=words.map((w,i)=>'<span aria-hidden="true" style="--w:'+i+'">'+w+(i<words.length-1?' ':'')+'</span>').join('');
    });
  }

  /* SpotlightCard: soft light follows the finger/pointer on any .tile */
  function spotlight(){
    let cur=null,tm;
    const set=e=>{
      const t=e.target.closest&&e.target.closest('.tile');
      if(!t){if(cur&&e.pointerType==='mouse'){cur.classList.remove('lit');cur=null}return}
      const r=t.getBoundingClientRect();
      t.style.setProperty('--mx',(e.clientX-r.left)+'px');t.style.setProperty('--my',(e.clientY-r.top)+'px');
      if(cur&&cur!==t)cur.classList.remove('lit');
      clearTimeout(tm);cur=t;t.classList.add('lit');
    };
    const off=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(cur){cur.classList.remove('lit');cur=null}},450)};
    addEventListener('pointerdown',set,{passive:true});
    addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||cur)set(e)},{passive:true});
    addEventListener('pointerup',off);addEventListener('pointercancel',off);
  }
  return{count,blur,reset,spotlight};
})();
