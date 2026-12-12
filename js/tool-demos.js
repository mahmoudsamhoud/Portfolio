/* Small, deterministic browser demonstrations. These are not design checks. */
function prepareCanvas(canvas, render) {
  const context = canvas.getContext('2d');
  if (!context) return { redraw() {}, size: () => ({ width: 0, height: 0 }) };
  let width = 0, height = 0, visible = false, frame = 0;
  function colors() { const s=getComputedStyle(canvas); return Object.fromEntries(['ink','muted','line','accent','surface','mono','amber','teal'].map(key=>[key,s.getPropertyValue(`--${key}`).trim()])); }
  function draw() { frame=0; if(!visible || !width || document.hidden) return; context.clearRect(0,0,width,height);render(context,width,height,colors()); }
  function redraw() { if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(draw); }
  function stop() { if(frame){cancelAnimationFrame(frame);frame=0;} }
  function resize() { const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);width=Math.max(r.width,240);height=Math.max(r.height,240);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);context.setTransform(dpr,0,0,dpr,0,0);redraw(); }
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)redraw();else stop();},{rootMargin:'100px'}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else redraw();});
  document.fonts?.ready.then(redraw);
  resize(); return {redraw, size:()=>({width,height})};
}

const nozzleCanvas=document.querySelector('#nozzle-demo');
const nozzleRange=document.querySelector('#nozzle-position');
if(nozzleCanvas&&nozzleRange){
  let clearance=Number.isFinite(Number(nozzleRange.value))?Number(nozzleRange.value):95, dragging=false;
  const value=document.querySelector('#clearance-value'),status=document.querySelector('#clearance-status');
  const metrics=(w,h)=>{const margin=w<420?24:36,scale=(w-margin*2)/320;return {margin,scale,radius:40*scale,fixedX:margin+40*scale,activeX:margin+(120+clearance)*scale,y:h*.48};};
  const drawing=prepareCanvas(nozzleCanvas,(ctx,w,h,c)=>{
    const m=metrics(w,h),pass=clearance>=40,accent=c.accent||'#4FC3F7',line=c.line||'#354457',ink=c.ink||'#E8EDF2',muted=c.muted||'#7A8FA6';
    ctx.font=`12px ${c.mono||'monospace'}`;ctx.fillStyle=muted;ctx.fillText('PLAN / TWO NOZZLES',m.margin,22);
    ctx.strokeStyle=line;ctx.lineWidth=1;ctx.strokeRect(m.margin-12,h*.22,w-m.margin*2+24,h*.52);
    ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(m.margin-12,m.y);ctx.lineTo(w-m.margin+12,m.y);ctx.stroke();ctx.setLineDash([]);
    function nozzle(x,color){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,m.y,m.radius,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,m.y,m.radius*.68,0,Math.PI*2);ctx.stroke();for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;ctx.beginPath();ctx.arc(x+Math.cos(a)*m.radius*.84,m.y+Math.sin(a)*m.radius*.84,Math.max(1.5,m.radius*.055),0,Math.PI*2);ctx.stroke();}}
    nozzle(m.fixedX,muted);nozzle(m.activeX,accent);
    // Dashed locus indicates the illustrative minimum clearance.
    const limit=m.margin+(120+40)*m.scale;
    ctx.strokeStyle=muted;ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(limit,m.y-m.radius-12);ctx.lineTo(limit,m.y+m.radius+12);ctx.stroke();ctx.setLineDash([]);
    const left=m.fixedX+m.radius,right=m.activeX-m.radius,dimY=h*.81;
    ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,m.y+m.radius+8);ctx.lineTo(left,dimY+6);ctx.moveTo(right,m.y+m.radius+8);ctx.lineTo(right,dimY+6);ctx.moveTo(left,dimY);ctx.lineTo(right,dimY);ctx.stroke();
    const arrow=Math.min(5,Math.max(2,(right-left)/5));
    ctx.beginPath();ctx.moveTo(left+arrow,dimY-arrow);ctx.lineTo(left,dimY);ctx.lineTo(left+arrow,dimY+arrow);ctx.moveTo(right-arrow,dimY-arrow);ctx.lineTo(right,dimY);ctx.lineTo(right-arrow,dimY+arrow);ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle=ink;ctx.font=`14px ${c.mono||'monospace'}`;ctx.fillText(`${clearance.toFixed(0)} mm`,(left+right)/2,dimY+26);
    ctx.textAlign='left';ctx.font=`12px ${c.mono||'monospace'}`;ctx.fillStyle=muted;ctx.fillText('A / FIXED',m.margin,h*.16);ctx.textAlign='right';ctx.fillStyle=accent;ctx.fillText('B / DRAG',w-m.margin,h*.16);ctx.textAlign='left';
    if(!pass){ctx.fillStyle=ink;ctx.fillText('SPACING < 40 mm',m.margin,h-12);}
  });
  function update(next){clearance=Math.round(Math.max(0,Math.min(160,next)));nozzleRange.value=String(clearance);if(value)value.textContent=`${clearance} mm`;if(status){status.textContent=clearance>=40?'At or above the 40 mm criterion':'Below the 40 mm criterion';status.dataset.pass=String(clearance>=40);}nozzleRange.setAttribute('aria-valuetext',`${clearance} millimeters edge to edge`);nozzleCanvas.setAttribute('aria-label',`Illustrative nozzle clearance drawing. Edge spacing ${clearance} millimeters. Use the spacing slider for keyboard adjustment.`);drawing.redraw();}
  nozzleRange.addEventListener('input',()=>update(Number(nozzleRange.value)));
  function move(event){const rect=nozzleCanvas.getBoundingClientRect(),size=drawing.size(),m=metrics(size.width,size.height),x=(event.clientX-rect.left)*size.width/rect.width;update((x-m.margin)/m.scale-120);}
  nozzleCanvas.addEventListener('pointerdown',event=>{if(event.button!==0||!event.isPrimary)return;const rect=nozzleCanvas.getBoundingClientRect(),size=drawing.size();if(!rect.width||!rect.height||!size.width)return;const m=metrics(size.width,size.height),x=(event.clientX-rect.left)*size.width/rect.width,y=(event.clientY-rect.top)*size.height/rect.height;if(Math.hypot(x-m.activeX,y-m.y)>Math.max(m.radius+20,40))return;dragging=true;nozzleCanvas.setPointerCapture(event.pointerId);nozzleCanvas.classList.add('is-dragging');move(event);});
  nozzleCanvas.addEventListener('pointermove',event=>{if(dragging)move(event);});
  const end=()=>{dragging=false;nozzleCanvas.classList.remove('is-dragging');};
  nozzleCanvas.addEventListener('pointerup',end);nozzleCanvas.addEventListener('pointercancel',end);nozzleCanvas.addEventListener('lostpointercapture',end);update(clearance);
}

const signalCanvas=document.querySelector('#signal-demo');
const cutoffRange=document.querySelector('#signal-cutoff');
if(signalCanvas&&cutoffRange){
  const rate=200,count=800,raw=Array.from({length:count},(_,i)=>{const t=i/rate;return .72*Math.sin(2*Math.PI*3*t)+.18*Math.sin(2*Math.PI*9*t)+.26*Math.sin(2*Math.PI*31*t+.8)+.1*Math.sin(2*Math.PI*47*t+1.2);});
  let filtered=[],cutoff=Number(cutoffRange.value)||12;
  function filter(){const alpha=1-Math.exp(-2*Math.PI*cutoff/rate);let previous=raw[0];filtered=raw.map(x=>{previous+=alpha*(x-previous);return previous;});}
  filter();
  const drawing=prepareCanvas(signalCanvas,(ctx,w,h,c)=>{
    const left=w<420?32:42,right=20,top=50,bottom=42,pw=w-left-right,ph=h-top-bottom;
    const px=i=>left+i/(count-1)*pw,py=y=>top+ph*.5-y*ph*.34;
    ctx.strokeStyle=c.line||'#354457';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<=4;i++){const x=left+pw*i/4;ctx.moveTo(x,top);ctx.lineTo(x,h-bottom);}[-1,0,1].forEach(y=>{ctx.moveTo(left,py(y));ctx.lineTo(w-right,py(y));});ctx.stroke();
    ctx.font=`12px ${c.mono||'monospace'}`;ctx.fillStyle=c.muted||'#7A8FA6';ctx.textAlign='center';for(let i=0;i<=4;i++)ctx.fillText(String(i),left+pw*i/4,h-22);ctx.fillText('Time / s',left+pw/2,h-4);ctx.textAlign='left';ctx.fillText('SYNTHETIC SIGNAL',left,20);
    function line(values,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();values.forEach((v,i)=>{if(!i)ctx.moveTo(px(i),py(v));else ctx.lineTo(px(i),py(v));});ctx.stroke();}
    ctx.save();ctx.beginPath();ctx.rect(left,top,pw,ph);ctx.clip();line(raw,c.muted||'#7A8FA6',1);line(filtered,c.accent||'#4FC3F7',2.2);ctx.restore();
    ctx.textAlign='right';ctx.fillStyle=c.accent||'#4FC3F7';ctx.fillText(`LP / ${cutoff} Hz`,w-right,20);ctx.textAlign='left';
  });
  function update(){cutoff=Number(cutoffRange.value);filter();const value=document.querySelector('#cutoff-value');if(value)value.textContent=`${cutoff} Hz`;cutoffRange.setAttribute('aria-valuetext',`${cutoff} hertz low-pass cutoff`);signalCanvas.setAttribute('aria-label',`Synthetic time signal before and after a one-pole low-pass filter at ${cutoff} hertz. Use the cutoff slider to adjust the filter.`);drawing.redraw();}
  cutoffRange.addEventListener('input',update);update();
}
