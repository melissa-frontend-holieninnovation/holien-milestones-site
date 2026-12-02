'use strict';
const roadmap = JSON.parse(document.getElementById('data').textContent);
const features = roadmap.features;
const byId = new Map(features.map(item => [item.id, item]));
const day = 86400000;
const parseDate = value => Date.parse(value + 'T00:00:00Z');

const first = parseDate(roadmap.begin);
const last = parseDate(roadmap.end) + day;
const today = parseDate(new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Taipei'}).format(new Date()));
const shortDate = value => new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short',timeZone:'UTC'}).format(value);
const get = id => document.getElementById(id);
const select = id => /** @type {HTMLSelectElement} */ (get(id));
const queryBox = /** @type {HTMLInputElement} */ (get('query'));
const filters = /** @type {HTMLFormElement} */ (get('filters'));
const hooks = /** @type {{linkedTitle?: (id:string)=>string, linkedSearch?: (id:string)=>string, appendLinkedDetails?: (id:string, dl:HTMLElement)=>void}} */ (window);
const openGroups = new Set(roadmap.lanes.slice(0, 2));
const openPackages = new Set();
const openFeatures = new Set();
let weekly = false;
let queueOrder = false;
let weekPage = Math.max(0, Math.min(Math.ceil((last-first)/(28*day))-1, Math.floor((today-first)/(28*day))));
function node(tag, content, cls) {
  const el = document.createElement(tag);
  if (content !== undefined) el.textContent = content;
  if (cls) el.className = cls;
  return el;
}
function options(id, values, label) {
  select(id).add(new Option(label, ''));
  for (const value of values) select(id).add(new Option(value, value));
}
options('lane', roadmap.lanes, 'All products');
options('surface', [...new Set(features.flatMap(x => x.surfaces))].sort(), 'All platforms');
options('priority', [...new Set(features.map(x => x.priority))].sort(), 'All priorities');
options('engineering', ['P0','P1','P2','Unrated'], 'All priorities');
options('status', [...new Set(features.map(x => x.status))].sort(), 'All statuses');
function releaseWindow(item) {
  if (!item.release) return 'Unscheduled';
  if (item.release.startsWith('May 2027')) return 'May 2027';
  return item.release.slice(0,10);
}
options('release', [...new Set(features.map(releaseWindow))].sort(), 'All releases');
const portfolioChart = get('portfolio-chart');
const tip = get('portfolio-tip');
const dayMarker = portfolioChart.querySelector('#portfolio-today');
if (dayMarker) {
  const origin = parseDate(dayMarker.getAttribute('data-origin'));
  const pixelsPerDay = Number(dayMarker.getAttribute('data-day-width'));
  const left = Number(dayMarker.getAttribute('data-axis-left'));
  if (today >= origin && today < last) {
    dayMarker.setAttribute('transform', 'translate('+(left+(today-origin)/day*pixelsPerDay)+' 0)');
    dayMarker.querySelector('text').textContent = 'Today · '+shortDate(today);
  } else {
    dayMarker.setAttribute('display','none');
  }
}
for (const feature of portfolioChart.querySelectorAll('[data-tip]')) {
  feature.setAttribute('tabindex','0');
  feature.setAttribute('aria-label',JSON.parse(feature.getAttribute('data-tip')).name);
}
function scrollPortfolio(x, y) {
  const svg = portfolioChart.querySelector('svg');
  const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  portfolioChart.scrollTo({left:Math.max(0,x*scale-12),top:Math.max(0,y*scale-8)});
}
function jumpToScope() {
  const group = portfolioChart.querySelector('#current-scope');
  if (!(group instanceof SVGGraphicsElement)) return;
  const matches = Array.from(portfolioChart.querySelectorAll('[data-feature-id]:not([data-filtered-out])'));
  if (!matches.length) {
    get('chart-title').focus();
    return;
  }
  const filtered = select('release').value || queryBox.value || select('lane').value || select('surface').value || select('priority').value || select('engineering').value || select('status').value || queueOrder;
  const svgRect = portfolioChart.querySelector('svg').getBoundingClientRect();
  const mark = matches[0].getBoundingClientRect();
  if (filtered) {
    portfolioChart.scrollTo({left:Math.max(0,mark.left-svgRect.left-32),top:Math.max(0,mark.top-svgRect.top-65)});
  } else {
    const origin = dayMarker ? parseDate(dayMarker.getAttribute('data-origin')) : first;
    const left = dayMarker ? Number(dayMarker.getAttribute('data-axis-left')) + (first-origin)/day*Number(dayMarker.getAttribute('data-day-width')) : 0;
    scrollPortfolio(left-40,group.getBBox().y);
  }
}
get('scope-jump').onclick=jumpToScope;
get('snapshot-jump').onclick=()=>scrollPortfolio(0,0);
get('fit').onclick=()=>{
  const fit=portfolioChart.classList.toggle('fit');
  get('fit').setAttribute('aria-pressed',String(fit));
  if (fit) scrollPortfolio(0,0);
};
function tooltip(event) {
  if (!(event.target instanceof Element)) return;
  const feature = event.target.closest('[data-tip],[data-feature-id]');
  if (!feature) {tip.hidden=true;return;}
  const id = feature.getAttribute('data-feature-id');
  const item = byId.get(id);
  const raw = feature.getAttribute('data-tip');
  let description;
  if (item) {
    description = [item.title, item.start+' – '+item.finish, item.status+' · '+item.confidence, item.scope];
  } else if (raw) {
    const archive = JSON.parse(raw);
    description = [archive.name, 'v1.5 · '+archive.span, ...(archive.rows||[]).map(r=>r.join(' · '))];
  } else return;
  tip.textContent=description.filter(Boolean).join('\n');
  tip.hidden=false;
  const bounds=feature.getBoundingClientRect();
  const x=event.clientX ?? Math.max(0,bounds.left);
  const y=event.clientY ?? Math.max(0,bounds.top);
  tip.style.left=Math.max(8,Math.min(x+14,innerWidth-tip.offsetWidth-8))+'px';
  tip.style.top=Math.max(8,Math.min(y+14,innerHeight-tip.offsetHeight-8))+'px';
}
portfolioChart.addEventListener('pointermove',tooltip);
portfolioChart.addEventListener('focusin',tooltip);
portfolioChart.addEventListener('pointerleave',()=>{tip.hidden=true;});
portfolioChart.addEventListener('focusout',()=>{tip.hidden=true;});
portfolioChart.addEventListener('scroll',()=>{tip.hidden=true;});
portfolioChart.addEventListener('click',event=>{
  if (!(event.target instanceof Element)) return;
  const feature=event.target.closest('[data-feature-id]');
  if (feature) {
    tip.hidden=true;
    const id=feature.getAttribute('data-feature-id');
    if (location.hash==='#'+id) reveal();
    return;
  }
  tooltip(event);
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')tip.hidden=true;});
select('release').addEventListener('change',()=>{render();if(select('release').value)jumpToScope();});
function windowBounds() {
  const start = weekly ? first + weekPage*28*day : first;
  return [start, weekly ? Math.min(last,start+28*day) : last];
}
function todayMarker(parent, start, end, label) {
  if (today < start || today >= end) return;
  const el = node('span',label ? 'Today' : '', 'today');
  el.style.left = ((today-start)/(end-start)*100) + '%';
  parent.append(el);
}
function drawAxis(start,end) {
  const ticks = get('ticks');
  ticks.replaceChildren();
  for (let date = start; date < end;) {
    const instant = new Date(date);
    const text = weekly ? shortDate(date) : instant.toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'});
    const tick = node('span',text,'tick');
    tick.style.left = ((date-start)/(end-start)*100) + '%';
    ticks.append(tick);
    date = weekly ? date+7*day : Date.UTC(instant.getUTCFullYear(),instant.getUTCMonth()+1,1);
  }
  todayMarker(ticks,start,end,true);
  const markers = get('markers');
  markers.replaceChildren();
  const ends = [];
  const width = Math.max(100,ticks.getBoundingClientRect().width);
  for (const mark of roadmap.markers) {
    const date = parseDate(mark.day);
    if (date < start || date >= end) continue;
    const position = (date-start)/(end-start)*100;
    let level = ends.findIndex(x => position-x > 1800/width);
    if (level < 0) level=ends.length;
    ends[level]=position;
    const button = node('button','◆','diamond');
    button.title = shortDate(date)+' · '+mark.title;
    button.setAttribute('aria-label',button.title);
    button.style.left = 'clamp(0px, '+position+'%, calc(100% - 16px))';
    button.style.top = level*19+'px';
    button.onclick = () => {
      get('selected-milestone').hidden = false;
      get('selected-milestone').textContent = button.title+' · '+mark.note;
    };
    markers.append(button);
  }
  markers.style.height = Math.max(1,ends.length)*19+'px';
}
function detail(dl, label, value) {
  if (!value) return;
  const dd = node('dd');
  if (value instanceof Node) dd.append(value);
  else dd.textContent = value;
  dl.append(node('dt',label),dd);
}
function disclosure(cls, key, openSet, summary, initiallyOpen) {
  const details = node('details',undefined,cls);
  details.open = initiallyOpen || openSet.has(key);
  details.append(summary);
  details.addEventListener('toggle', () => {
    if (details.open) openSet.add(key);
    else openSet.delete(key);
  });
  return details;
}
function drawFeature(item,start,end) {
  const summary = node('summary',undefined,'row');
  const name = node('span',typeof hooks.linkedTitle === 'function' ? hooks.linkedTitle(item.id) : item.title,'name');
  if (/blocked|awaiting|decision/i.test(item.status)) name.append(node('span',item.status,'flag'));
  const dateText = item.start ? item.start + (item.finish !== item.start ? ' – '+item.finish : '') : 'Unscheduled';
  name.append(node('span', dateText,'date-range'));
  const track = node('span',undefined,'track');
  const a = item.start && parseDate(item.start);
  const b = item.finish && parseDate(item.finish)+day;
  if (a && b && b>start && a<end) {
    const bar = node('span',undefined,'range'+(item.confidence==='Forecast'?' forecast':''));
    bar.style.left = ((Math.max(a,start)-start)/(end-start)*100)+'%';
    bar.style.width = ((Math.min(b,end)-Math.max(a,start))/(end-start)*100)+'%';
    bar.title = dateText;
    track.append(bar);
  } else track.append(node('span',a?'Outside view':'Unscheduled','undated'));
  todayMarker(track,start,end,false);
  summary.append(name,track);
  const block = disclosure('feature',item.id,openFeatures,summary,false);
  block.id = item.id;
  const panel = node('div',undefined,'panel');
  panel.append(node('h3',item.title));
  const dl = node('dl');
  detail(dl,'Roadmap ID',item.id);
  detail(dl,'Surface',item.surfaces.join(' · '));
  detail(dl,'Status',item.status);
  detail(dl,'Planning priority',item.priority);
  detail(dl,'Engineering priority',item.engineeringPriority);
  detail(dl,'AU urgency',item.urgency);
  detail(dl,'Planned work',dateText);
  detail(dl,'Date confidence',item.confidence);
  detail(dl,'Release window',item.release || 'TBD');
  detail(dl,'Actual date',item.actual);
  detail(dl,'Scope',item.scope);
  if (item.dependencies.length) {
    const list = node('span');
    for (const id of item.dependencies) {
      const a = node('a', byId.get(id).title);
      a.href = '#'+id;
      list.append(a);
    }
    detail(dl,'Depends on',list);
  }
  if (typeof hooks.appendLinkedDetails === 'function') hooks.appendLinkedDetails(item.id,dl);
  panel.append(dl);block.append(panel);
  return block;
}
function render() {
  const [start,end] = windowBounds();
  drawAxis(start,end);
  get('pager').hidden = !weekly;
  (/** @type {HTMLButtonElement} */ (get('previous'))).disabled = weekPage===0;
  (/** @type {HTMLButtonElement} */ (get('next'))).disabled = end===last;
  get('period').textContent = shortDate(start)+' – '+shortDate(end-day);
  get('monthly').setAttribute('aria-pressed',String(!weekly));
  get('weekly').setAttribute('aria-pressed',String(weekly));
  const query = queryBox.value.toLowerCase().trim();
  const visible = features.filter(x => (!select('release').value || releaseWindow(x)===select('release').value) && (!queueOrder || x.id.startsWith('AU-')) && (!select('lane').value || x.lane===select('lane').value) &&
    (!select('surface').value || x.surfaces.includes(select('surface').value)) &&
    (!select('priority').value || x.priority===select('priority').value) &&
    (!select('engineering').value || x.engineeringPriority.split(', ').includes(select('engineering').value)) &&
    (!select('status').value || x.status===select('status').value) &&
    (!query || (x.title+' '+x.id+' '+x.group+' '+(typeof hooks.linkedSearch === 'function' ? hooks.linkedSearch(x.id) : '')).toLowerCase().includes(query)));
  get('count').textContent = visible.length+' of '+features.length+' records';
  const visibleIds = new Set(visible.map(x=>x.id));
  portfolioChart.classList.toggle('week-grid',weekly);
  for (const bar of portfolioChart.querySelectorAll('[data-feature-id]')) {
    bar.toggleAttribute('data-filtered-out',!visibleIds.has(bar.getAttribute('data-feature-id')));
  }
  const filtered = visible.length!==features.length;
  get('queue').setAttribute('aria-pressed',String(queueOrder));
  const timeline = get('timeline');
  timeline.replaceChildren();
  roadmap.lanes.forEach((lane,index) => {
    const items = visible.filter(x=>x.lane===lane);
    const groupTitle = x => queueOrder ? x.priority+' · submission order' : x.group;
    if (!items.length) return;
    const summary = node('summary',undefined,'lane-summary');
    const label = node('span',lane);
    label.append(node('small',String(items.length)));
    const laneTrack = node('span',undefined,'track');
    for (const item of items) {
      if (!item.start) continue;
      const a = Math.max(start,parseDate(item.start));
      const b = Math.min(end,parseDate(item.finish)+day);
      if (a>=b) continue;
      const bar = node('span',undefined,'range');
      bar.style.left = ((a-start)/(end-start)*100)+'%';
      bar.style.width = ((b-a)/(end-start)*100)+'%';
      laneTrack.append(bar);
    }
    todayMarker(laneTrack,start,end,false);
    summary.append(label,laneTrack);
    const group = disclosure('group',lane,openGroups,summary,filtered);
    group.style.setProperty('--ink',roadmap.colors[index%roadmap.colors.length]);
    for (const title of new Set(items.map(groupTitle))) {
      const rows = items.filter(x=>groupTitle(x)===title);
      const sub = node('summary',title);
      sub.append(node('small',String(rows.length)));
      const pack = disclosure('pack',lane+' / '+title,openPackages,sub,filtered || items.length<5);
      for (const item of rows) pack.append(drawFeature(item,start,end));
      group.append(pack);
    }
    timeline.append(group);
  });
  if (!visible.length) timeline.append(node('p','No features match these filters.','empty'));
}
function reveal() {
  const id = location.hash.slice(1);
  if (!byId.has(id)) return;
  if (!get(id)) {filters.reset();render();}
  const feature = get(id);
  for(let el=feature;el;el=el.parentElement) if (el instanceof HTMLDetailsElement) el.open=true;
  feature.scrollIntoView({block:'center'});
}
filters.addEventListener('input',render);
filters.addEventListener('reset',()=>{queueOrder=false;select('release').value='';queueMicrotask(render);});
get('queue').onclick=()=>{queueOrder=!queueOrder;render();};
get('monthly').onclick = () => {weekly=false;render();};
get('weekly').onclick = () => {weekly=true;render();};
get('previous').onclick = () => {weekPage--;render();};
get('next').onclick = () => {weekPage++;render();};
window.addEventListener('hashchange',reveal);
render();
reveal();
