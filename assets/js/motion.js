/* Animate the portfolio's content and interaction states, not decorative objects. */
(() => {
 "use strict";
 const root=document.documentElement;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const motionButton=document.querySelector(".motion-toggle");
 let preference=null;
 try { const saved=localStorage.getItem("portfolio-motion"); if(saved) preference=saved==="paused"; } catch {}
 let paused=preference??reduced.matches;
 function applyMotion(){
  paused=preference??reduced.matches;root.dataset.motion=paused?"paused":"running";
  motionButton?.setAttribute("aria-pressed",String(paused));
  motionButton?.setAttribute("aria-label",paused?"Enable interface animations":"Pause interface animations");
  if(motionButton){motionButton.querySelector(".motion-label").textContent=paused?"Motion off":"Motion on";motionButton.querySelector(".motion-icon").textContent=paused?"▷":"Ⅱ";}
  if(paused){document.querySelectorAll(".is-pending").forEach(e=>e.classList.remove("is-pending"));document.getAnimations().forEach(a=>a.cancel());}
 }
 motionButton?.addEventListener("click",()=>{preference=!paused;try{localStorage.setItem("portfolio-motion",preference?"paused":"running");}catch{}applyMotion();});
 reduced.addEventListener("change",applyMotion);applyMotion();
 const cards=[...document.querySelectorAll(".portfolio-item")];
 const filters=[...document.querySelectorAll(".portfolio-filters [data-filter]")];
 filters.forEach(filter=>{
  filter.setAttribute("aria-pressed",String(filter.classList.contains("filter-active")));
  filter.addEventListener("click",()=>{
   const before=new Map(cards.filter(c=>!c.hidden).map(c=>[c,c.getBoundingClientRect()]));
   filters.forEach(f=>{f.classList.toggle("filter-active",f===filter);f.setAttribute("aria-pressed",String(f===filter));});
   cards.forEach(c=>{c.getAnimations().forEach(a=>a.cancel());c.hidden=filter.dataset.filter!=="*"&&!c.matches(filter.dataset.filter);c.classList.remove("is-pending");});
   const visible=cards.filter(c=>!c.hidden);
   document.querySelector(".work-count").textContent=visible.length+" projects";
   if(!paused)visible.forEach((card,i)=>{
    const to=card.getBoundingClientRect(),from=before.get(card);
    card.animate(from?[{transform:"translate("+ (from.left-to.left)+"px,"+(from.top-to.top)+"px)",opacity:.65},{transform:"none",opacity:1}]:[{transform:"translateY(20px)",opacity:0},{transform:"none",opacity:1}],{duration:440,delay:Math.min(i*35,140),easing:"cubic-bezier(.2,.7,.2,1)"});
   });
  });
 });
 if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove("is-pending");observer.unobserve(entry.target);}}),{threshold:.06,rootMargin:"0px 0px 20px 0px"});
  document.querySelectorAll(".section-title,.portfolio-item,.skills-column,.resume-item,.about .content,.contact .php-email-form").forEach((el,i)=>{
   el.classList.add("reveal");el.style.transitionDelay=(i%2)*70+"ms";
   if(!paused&&el.getBoundingClientRect().top>innerHeight)el.classList.add("is-pending");
   observer.observe(el);
  });
 }
 document.addEventListener("keydown",event=>{
  const header=document.querySelector(".header-show");
  if(event.key==="Escape"&&header){const button=header.querySelector(".header-toggle");button.click();button.focus();}
 });
})();
