// Report enhancements retain the source engineering content.
const root=document.documentElement;
const body=document.body;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(body.classList.contains('material-report')) {
  const cover=document.querySelector('.project-cover img');
  const projectKey=location.pathname.match(/Pr(\d+)-/)?.[1];
  if(cover&&projectKey) cover.style.viewTransitionName='project-'+projectKey;
  document.querySelectorAll('figure').forEach((figure,index)=>{
    const caption=figure.querySelector('figcaption');
    if(!caption)return;
    const tag=document.createElement('span');tag.className='figure-number';tag.textContent='Fig. '+String(index+1).padStart(2,'0')+' / ';caption.prepend(tag);
  });
  const toc=document.querySelector('.case-toc nav');
  if(toc&&!toc.querySelector('[href="#report-open-items"]')) {
    const link=document.createElement('a');link.href='#report-open-items';link.textContent='Limitations and open items';toc.prepend(link);
  }
  const tracked=[...document.querySelectorAll('.case-section[id]')];
  if(toc&&'IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){toc.querySelectorAll('a').forEach(a=>{if(a.hash==='#'+entry.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
    },{rootMargin:'-15% 0px -65% 0px'});tracked.forEach(e=>observer.observe(e));
  }
  const progress=document.querySelector('.reading-progress-bar');
  let queued=false;
  const draw=()=>{queued=false;if(progress){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/(max||1)))+')';}};
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(draw);}},{passive:true});draw();
  addEventListener('pageswap',()=>{if(reduced.matches)return;try{sessionStorage.setItem('material-report-return',projectKey||'');}catch{}});
}
