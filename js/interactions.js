const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const rows = [...document.querySelectorAll('.project-row')];
const filters = [...document.querySelectorAll('[data-filter]')];
for (const button of filters) button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  rows.forEach(row => {row.hidden = button.dataset.filter !== 'All' && !row.dataset.category.split('|').includes(button.dataset.filter);});
  const count = rows.filter(row => !row.hidden).length;
  document.querySelector('#project-count').textContent = `${count} project${count === 1 ? '' : 's'}`;
});
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
if (header && menu && nav) {
  menu.hidden = false; header.dataset.menuReady = '';
  const close = () => {header.removeAttribute('data-open');menu.setAttribute('aria-expanded','false');};
  menu.addEventListener('click', () => {const open = menu.getAttribute('aria-expanded') !== 'true';header.toggleAttribute('data-open',open);menu.setAttribute('aria-expanded',String(open));});
  nav.addEventListener('click', event => {if(event.target.closest('a')) close();});
  document.addEventListener('keydown', event => {if(event.key === 'Escape' && header.hasAttribute('data-open')){close();menu.focus();}});
  document.addEventListener('click', event => {if(!header.contains(event.target)) close();});
  matchMedia('(min-width:761px)').addEventListener('change',close);
}
// Load interactive examples as they approach the viewport; content stays readable without JS.
const modules = [['#materials','./material-story.js'],['#tools','./tool-demos.js']];
for (const [selector,source] of modules) {
  const target = document.querySelector(selector);
  if(!target) continue;
  if('IntersectionObserver' in window){const observer = new IntersectionObserver(entries => {if(entries.some(e=>e.isIntersecting)){observer.disconnect();import(source);}}, {rootMargin:'400px'});observer.observe(target);}
  else import(source);
}
const disclosure = document.querySelector('.mesh-disclosure');
if(disclosure) disclosure.addEventListener('toggle',()=>{if(disclosure.open) import('./hero-mesh.js');});
