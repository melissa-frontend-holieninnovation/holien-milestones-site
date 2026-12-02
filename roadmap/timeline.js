'use strict';
const roadmap = JSON.parse(document.getElementById('data').textContent);
const features = roadmap.features;
const byId = new Map(features.map(item => [item.id, item]));
const planning = item => item.planning || {};
const reportedTime = item => {
  const value = Date.parse(planning(item).reportedAt || '');
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
};
const reportedLabel = item => {
  const value = reportedTime(item);
  return value === Number.MAX_SAFE_INTEGER ? '' : new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(value)+' Taipei';
};
const hasRankedQueue = features.some(item => Number.isInteger(planning(item).queueRank));
const historical = item => /^(released|resolved|historical|archived|cancelled|complete|done)$/i.test(item.status);
function scheduledItem(item) {
  const seen = new Set([item.id]);
  while (planning(item).scheduledVia && byId.has(planning(item).scheduledVia) && !seen.has(planning(item).scheduledVia)) {
    item = byId.get(planning(item).scheduledVia);
    seen.add(item.id);
  }
  return item;
}
function workWindow(item) {
  const work = scheduledItem(item);
  if (!work.start) return 'Not scheduled';
  const plan = planning(work);
  const startSession = plan.startSession || 'AM';
  const endSession = plan.endSession || 'PM';
  if (startSession === 'PM' || endSession === 'AM') {
    if (work.start === work.finish && startSession === endSession) return work.start+' '+startSession;
    return work.start+' '+startSession+' – '+work.finish+' '+endSession;
  }
  return work.start + (work.finish !== work.start ? ' – '+work.finish : '');
}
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
const register = /** @type {HTMLDetailsElement} */ (get('feature-register'));
const hooks = /** @type {{linkedTitle?: (id:string)=>string, linkedSearch?: (id:string)=>string, appendLinkedDetails?: (id:string, dl:HTMLElement)=>void}} */ (window);
const openGroups = new Set(roadmap.lanes.slice(0, 2));
const openPackages = new Set();
const openFeatures = new Set();
let weekly = false;
let queueOrder = false;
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
options('lane', roadmap.lanes, 'All workstreams');
options('surface', [...new Set(features.flatMap(x => x.surfaces))].sort(), 'All platforms');
options('priority', [...new Set(features.map(x => x.priority))].sort(), 'All priorities');
options('engineering', ['P0','P1','P2','Unrated'], 'All priorities');
options('status', [...new Set(features.map(x => x.status))].sort(), 'All statuses');
function releaseWindow(item) {
  if (!item.release) return 'Unscheduled';
  if (item.release.startsWith('May 2027')) return 'May 2027';
  return item.release.slice(0,10);
}
options('release', [...new Set([...roadmap.cycles.map(cycle=>cycle[0].slice(0,10)),...features.map(releaseWindow)])].sort(), 'All releases');
const portfolioChart = get('portfolio-chart');
const chartSvg = /** @type {SVGSVGElement} */ (portfolioChart.querySelector('svg'));
const axisLeft = Number(chartSvg.getAttribute('data-axis-left'));
const pixelsPerDay = Number(chartSvg.getAttribute('data-day-width'));
const tip = get('portfolio-tip');
const dayMarker = portfolioChart.querySelector('#portfolio-today');
if (dayMarker) {
  if (today >= first && today < last) {
    dayMarker.setAttribute('transform', 'translate('+(axisLeft+(today-first)/day*pixelsPerDay)+' 0)');
    dayMarker.setAttribute('display', 'inline');
    dayMarker.querySelector('text').textContent = 'Today · '+shortDate(today);
  } else dayMarker.setAttribute('display','none');
}
function scrollPortfolio(x, y) {
  const scale = chartSvg.getBoundingClientRect().width / chartSvg.viewBox.baseVal.width;
  portfolioChart.scrollTo({left:Math.max(0,x*scale-12),top:Math.max(0,y*scale-8)});
  updatePeriod();
}
function setFit(fit) {
  portfolioChart.classList.toggle('fit',fit);
  get('fit').setAttribute('aria-pressed',String(fit));
  updatePeriod();
}
function jumpToScope() {
  const matches = Array.from(portfolioChart.querySelectorAll('[data-feature-id]:not([data-filtered-out])'));
  if (!matches.length) {
    register.open=true;
    get('chart-title').focus();
    get('chart-title').scrollIntoView({block:'start'});
    return;
  }
  const filtered = select('release').value || queryBox.value || select('lane').value || select('surface').value || select('priority').value || select('engineering').value || select('status').value || queueOrder;
  if (filtered) {
    const svgRect = chartSvg.getBoundingClientRect();
    const mark = matches[0].getBoundingClientRect();
    portfolioChart.scrollTo({left:Math.max(0,mark.left-svgRect.left-32),top:Math.max(0,mark.top-svgRect.top-65)});
  } else scrollPortfolio(Math.max(0,(Math.min(Math.max(today,first),last-day)-first)/day*pixelsPerDay),0);
}
get('scope-jump').onclick=jumpToScope;
get('fit').onclick=()=>{
  const fit=!portfolioChart.classList.contains('fit');
  setFit(fit);
  if (fit) scrollPortfolio(0,0);
};
get('details-link').onclick=()=>{register.open=true;};
let describedFeature = null;
function hideTooltip() {
  tip.hidden=true;
  if (describedFeature) describedFeature.removeAttribute('aria-describedby');
  describedFeature=null;
}
function tooltip(event) {
  if (!(event.target instanceof Element)) return;
  const feature = event.target.closest('[data-feature-id],[data-marker-title]');
  if (!feature) {hideTooltip();return;}
  const item = byId.get(feature.getAttribute('data-feature-id'));
  let lines;
  if (item) {
    const plan = planning(item);
    lines=[item.title,
      (plan.queueRank ? 'Queue #'+plan.queueRank+' · ' : '')+'Planning '+item.priority+' · '+item.status,
      'Work window: '+workWindow(item)+' · '+item.confidence,
      'Release candidate: '+(item.release || 'Not assigned'),
      plan.checkpoint ? 'Next checkpoint: '+plan.checkpoint : '',
      plan.resourcePool ? 'Capacity: '+plan.resourcePool : '',
      plan.workType ? 'Stage: '+plan.workType : '',
      plan.readiness,plan.estimateBasis,item.scope];
  }
  else lines=[feature.getAttribute('data-marker-title'),feature.getAttribute('data-day'),feature.getAttribute('data-note')];
  if (describedFeature && describedFeature!==feature) describedFeature.removeAttribute('aria-describedby');
  describedFeature=feature;
  const text=lines.filter(Boolean).join('\n');
  if (tip.textContent!==text) tip.textContent=text;
  tip.hidden=false;
  feature.setAttribute('aria-describedby','portfolio-tip');
  const bounds=feature.getBoundingClientRect();
  const x=event.clientX ?? Math.max(0,bounds.left);
  const y=event.clientY ?? Math.max(0,bounds.top);
  tip.style.left=Math.max(8,Math.min(x+14,innerWidth-tip.offsetWidth-8))+'px';
  tip.style.top=Math.max(8,Math.min(y+14,innerHeight-tip.offsetHeight-8))+'px';
}
portfolioChart.addEventListener('pointermove',tooltip);
portfolioChart.addEventListener('focusin',tooltip);
portfolioChart.addEventListener('pointerleave',hideTooltip);
portfolioChart.addEventListener('focusout',hideTooltip);
portfolioChart.addEventListener('scroll',hideTooltip);
portfolioChart.addEventListener('scroll',updatePeriod);
portfolioChart.addEventListener('click',event=>{
  if (!(event.target instanceof Element)) return;
  const feature=event.target.closest('[data-feature-id],[data-marker-title]');
  if (!feature) return;
  const marker=feature.getAttribute('data-marker-title');
  if (marker) {
    get('selected-milestone').hidden=false;
    get('selected-milestone').textContent=feature.getAttribute('data-day')+' · '+marker+' · '+feature.getAttribute('data-note');
  }
  const href=feature.getAttribute('href') || '';
  const targetId=feature.getAttribute('data-feature-id') || href.split('#')[1];
  if (byId.has(targetId)) {
    event.preventDefault();
    hideTooltip();
    navigateToFeature(targetId);
  } else tooltip(event);
});
document.addEventListener('click',event=>{
  if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
  const anchor=event.target.closest('a[href^="#"]');
  const id=anchor?.getAttribute('href')?.slice(1);
  if (!byId.has(id)) return;
  event.preventDefault();
  navigateToFeature(id);
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')hideTooltip();});
select('release').addEventListener('change',()=>{render();if(select('release').value)jumpToScope();});
function windowBounds() {
  const scale = chartSvg.getBoundingClientRect().width / chartSvg.viewBox.baseVal.width || 1;
  const left = portfolioChart.scrollLeft / scale;
  const right = (portfolioChart.scrollLeft+portfolioChart.clientWidth) / scale;
  const start = Math.max(first,Math.min(last-day,first+Math.floor((left-axisLeft)/pixelsPerDay+1e-7)*day));
  const end = Math.max(start+day,Math.min(last,first+Math.ceil((right-axisLeft)/pixelsPerDay-1e-7)*day));
  return [start,end];
}
function updatePeriod() {
  const [start,end]=windowBounds();
  get('pager').hidden=!weekly;
  get('previous').disabled=start<=first;
  get('next').disabled=end>=last;
  get('period').textContent='Visible: '+shortDate(start)+' – '+shortDate(end-day);
}
function jumpToWeek(start=first+Math.max(0,Math.floor((today-first)/(28*day)))*28*day) {
  setFit(false);
  const scale=chartSvg.getBoundingClientRect().width/chartSvg.viewBox.baseVal.width || 1;
  const target=Math.min(last-day,Math.max(first,start));
  portfolioChart.scrollTo({left:target===first?0:(axisLeft+(target-first)/day*pixelsPerDay)*scale,top:0});
  updatePeriod();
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
function drawFeature(item) {
  const plan = planning(item);
  const work = scheduledItem(item);
  const workPlan = planning(work);
  const summary = node('summary',undefined,'row');
  const name = node('span',typeof hooks.linkedTitle === 'function' ? hooks.linkedTitle(item.id) : item.title,'name');
  if (plan.queueRank) name.prepend(node('span','#'+String(plan.queueRank).padStart(2,'0')+' · '+item.priority,'queue-rank'));
  if (/blocked|awaiting|decision/i.test(item.status)) name.append(node('span',item.status,'flag'));
  const dateText = workWindow(item);
  const dates = node('span',undefined,'feature-date');
  dates.append(node('span','Work: '+dateText));
  if (work.release) dates.append(node('span','Release candidate: '+work.release,'release-date'));
  summary.append(name,dates);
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
  detail(dl,'Reported',reportedLabel(item));
  detail(dl,'Queue position',workPlan.queueRank ? '#'+workPlan.queueRank : '');
  detail(dl,'Resource pool',workPlan.resourcePool);
  detail(dl,'Concurrent stream slots',workPlan.capacityUnits == null ? '' : String(workPlan.capacityUnits));
  detail(dl,'Work stage',workPlan.workType);
  detail(dl,'Readiness',plan.readiness || workPlan.readiness);
  detail(dl,'Work window',dateText);
  detail(dl,'Date confidence',work.confidence);
  detail(dl,'Scheduling basis',workPlan.estimateBasis);
  detail(dl,'Release candidate',work.release || 'Not assigned');
  detail(dl,'Next checkpoint',plan.checkpoint || workPlan.checkpoint);
  if (work.id !== item.id) {
    const a = node('a',work.title);
    a.href = '#'+work.id;
    detail(dl,'Scheduled through',a);
  }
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
  updatePeriod();
  get('monthly').setAttribute('aria-pressed',String(!weekly));
  get('weekly').setAttribute('aria-pressed',String(weekly));
  const query = queryBox.value.toLowerCase().trim();
  const inQueue = x => hasRankedQueue ? Number.isInteger(planning(x).queueRank) : x.id.startsWith('AU-') && !historical(x) && !planning(x).scheduledVia;
  const visible = features.filter(x => (!select('release').value || releaseWindow(scheduledItem(x))===select('release').value) && (!queueOrder || inQueue(x)) && (!select('lane').value || x.lane===select('lane').value) &&
    (!select('surface').value || x.surfaces.includes(select('surface').value)) &&
    (!select('priority').value || x.priority===select('priority').value) &&
    (!select('engineering').value || x.engineeringPriority.split(', ').includes(select('engineering').value)) &&
    (!select('status').value || x.status===select('status').value) &&
    (!query || (x.title+' '+x.id+' '+x.group+' '+Object.values(planning(x)).join(' ')+' '+(typeof hooks.linkedSearch === 'function' ? hooks.linkedSearch(x.id) : '')).toLowerCase().includes(query)));
  if (queueOrder) {
    const rank = value => ['P0','P1','P2','Unrated'].indexOf(value);
    visible.sort((a,b)=>(planning(a).queueRank || 9999)-(planning(b).queueRank || 9999) || rank(a.priority)-rank(b.priority) || reportedTime(a)-reportedTime(b) || a.id.localeCompare(b.id));
  }
  showUndatedScope(visible);
  const visibleIds = new Set(visible.flatMap(x=>[x.id,scheduledItem(x).id]));
  portfolioChart.classList.toggle('week-grid',weekly);
  let chartItems=0;
  for (const bar of portfolioChart.querySelectorAll('[data-feature-id]')) {
    const show=visibleIds.has(bar.getAttribute('data-feature-id'));
    bar.toggleAttribute('data-filtered-out',!show);
    if (show) chartItems++;
  }
  get('count').textContent = chartItems+' scheduled '+(chartItems===1?'package':'packages')+' · '+visible.length+' of '+features.length+' records';
  get('chart-empty').hidden=chartItems>0;
  const filtered = visible.length!==features.length;
  if (filtered && visible.length && !chartItems) register.open=true;
  get('queue').setAttribute('aria-pressed',String(queueOrder));
  const timeline = get('timeline');
  timeline.replaceChildren();
  if (queueOrder && visible.length) {
    const summary = node('summary','Proposed delivery order','lane-summary');
    summary.append(node('small',String(visible.length)+' work packages'));
    const queue = disclosure('group','delivery-queue',openGroups,summary,true);
    queue.style.setProperty('--ink','#3563b0');
    for (const item of visible) queue.append(drawFeature(item));
    timeline.append(queue);
    return;
  }
  roadmap.lanes.forEach((lane,index) => {
    const items = visible.filter(x=>x.lane===lane);
    const groupTitle = x => queueOrder ? (planning(x).resourcePool || x.priority+' · priority order') : x.group;
    if (!items.length) return;
    const summary = node('summary',lane,'lane-summary');
    summary.append(node('small',String(items.length)));
    const group = disclosure('group',lane,openGroups,summary,filtered);
    group.style.setProperty('--ink',roadmap.colors[index%roadmap.colors.length]);
    for (const title of new Set(items.map(groupTitle))) {
      const rows = items.filter(x=>groupTitle(x)===title);
      const sub = node('summary',title);
      sub.append(node('small',String(rows.length)));
      const pack = disclosure('pack',lane+' / '+title,openPackages,sub,filtered || items.length<5);
      for (const item of rows) pack.append(drawFeature(item));
      group.append(pack);
    }
    timeline.append(group);
  });
  if (!visible.length) timeline.append(node('p','No records match these filters.','empty'));
}
function navigateToFeature(id,updateHash=true) {
  if (!byId.has(id)) return;
  const item=byId.get(id);
  openFeatures.add(id);
  if (!get(id)) {
    if (select('lane').value && select('lane').value!==item.lane) select('lane').value='';
    if (select('surface').value && !item.surfaces.includes(select('surface').value)) select('surface').value='';
    if (select('priority').value && select('priority').value!==item.priority) select('priority').value='';
    if (select('engineering').value && !item.engineeringPriority.split(', ').includes(select('engineering').value)) select('engineering').value='';
    if (select('status').value && select('status').value!==item.status) select('status').value='';
    if (select('release').value && select('release').value!==releaseWindow(scheduledItem(item))) select('release').value='';
    const search=(item.title+' '+item.id+' '+item.group+' '+Object.values(planning(item)).join(' ')+' '+(typeof hooks.linkedSearch==='function'?hooks.linkedSearch(item.id):'')).toLowerCase();
    if (queryBox.value && !search.includes(queryBox.value.toLowerCase().trim())) queryBox.value='';
    const eligible=hasRankedQueue?Number.isInteger(planning(item).queueRank):item.id.startsWith('AU-')&&!historical(item)&&!planning(item).scheduledVia;
    if (queueOrder && !eligible) queueOrder=false;
    render();
  }
  const feature = get(id);
  if (!feature) return;
  register.open=true;
  for(let el=feature;el;el=el.parentElement) if (el instanceof HTMLDetailsElement) el.open=true;
  if (updateHash && location.hash!=='#'+id) history.pushState(null,'','#'+id);
  feature.scrollIntoView({block:'center'});
}
function reveal() {navigateToFeature(location.hash.slice(1),false);}
function showUndatedScope(visible) {
  const ids = ['WEB-SKIN-CORE','WEB-SKIN-PAGES','WEB-SKIN-PARITY','OM-WORKFLOW','OM-V2-ACCEPT','DISPATCH-PAIR','AU-120','ORDER-PROOF','OM-LIST-BEHAVIOUR','ROUTE-ROSTER','APP-UT','APP-CORE','APP-PROOF','APP-TUTORIAL','V2-INTEGRATION','V2-UAT','ORDER-CASH-DECISION','ORDER-SAMPLE-DECISION','ORDER-SKU-DECISION'];
  const visibleIds = new Set(visible.map(item=>item.id));
  const items = ids.map(id=>byId.get(id)).filter(item=>item && visibleIds.has(item.id) && !scheduledItem(item).start && !historical(item));
  const section = get('undated-scope');
  const body = get('undated-scope-rows');
  section.hidden = !items.length;
  body.replaceChildren();
  for (const item of items) {
    const plan = planning(item);
    const row = node('tr');
    const scope = node('td');
    const a = node('a',item.title);
    a.href = '#'+item.id;
    scope.append(a);
    if (item.priority !== 'Unrated') scope.append(node('span',item.priority,'scope-priority'));
    if (plan.workType === 'Decision') scope.append(node('span','Decision','scope-priority'));
    const delivery = node('td',item.release ? item.release.slice(0,10) : 'Not assigned','checkpoint-cell');
    const checkpoint = node('td',plan.checkpoint || 'Not booked');
    checkpoint.className = 'checkpoint-cell';
    const readiness = plan.readiness || item.scope || item.status;
    const next = node('td',readiness.length>210 ? readiness.slice(0,207).replace(/\s+\S*$/,'')+'…' : readiness);
    next.title = readiness;
    row.append(scope,delivery,checkpoint,next);
    body.append(row);
  }
}
filters.addEventListener('input',render);
filters.addEventListener('reset',()=>{queueOrder=false;select('release').value='';queueMicrotask(render);});
get('queue').onclick=()=>{queueOrder=!queueOrder;render();register.open=true;};
get('monthly').onclick = () => {weekly=false;render();scrollPortfolio(0,0);};
get('weekly').onclick = () => {weekly=true;render();jumpToWeek();};
get('previous').onclick = () => jumpToWeek(windowBounds()[0]-28*day);
get('next').onclick = () => jumpToWeek(windowBounds()[0]+28*day);
get('previous').setAttribute('aria-label','Previous four weeks');
get('next').setAttribute('aria-label','Next four weeks');
window.addEventListener('resize',updatePeriod);
window.addEventListener('hashchange',reveal);
render();
reveal();
