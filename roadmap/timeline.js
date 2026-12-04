'use strict';
const tx = value => window.roadmapLocale?.tx(value) ?? String(value ?? '');
const roadmap = JSON.parse(document.getElementById('data').textContent);
const features = roadmap.features;
const byId = new Map(features.map(item => [item.id, item]));
const planning = item => item.planning || {};
const stageLabels = [['start','Start'],['decisionReview','Decision review'],['designReady','Design / scope ready'],['apiReady','API ready'],['apiNeededBy','API required by'],['implementationStart','Implementation start'],['webAppReady','Web/App ready'],['testingFinish','Testing finish'],['release','Planned release'],['targetRelease','Agreed release target']];
const relatedOwners = new Map();
for (const item of features) if (item.timeline?.visibility === 'active') {
  for (const id of item.timeline.relatedIds || []) {
    if (!relatedOwners.has(id)) relatedOwners.set(id, new Set());
    relatedOwners.get(id).add(item.id);
  }
}
const pointDate = point => point?.date || (point?.confidence === 'Not required' ? 'Not required' : 'Not dated');
const hasStages = item => item.timeline && (item.timeline.visibility === 'active' || stageLabels.some(([key]) => item.timeline[key]));
const searchable = item => {
  const source = [item.title,item.id,item.lane,item.group,item.status,item.scope,...item.surfaces,...Object.values(planning(item)),JSON.stringify(item.timeline || {}),typeof hooks.linkedSearch === 'function' ? hooks.linkedSearch(item.id) : ''].join(' ');
  return (source+' '+(window.roadmapLocale?.zh(source) || '')).toLowerCase();
};
const reportedTime = item => {
  const value = Date.parse(planning(item).reportedAt || '');
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
};
const reportedLabel = item => {
  const value = reportedTime(item);
  return value === Number.MAX_SAFE_INTEGER ? '' : new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(value)+' Taipei';
};
const historical = item => /^(released|resolved|historical|archived|cancelled|complete|done)$/i.test(item.status);
function scheduledItem(item) {
  if (hasStages(item)) return item;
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
const chartRange = document.querySelector('#portfolio-chart svg');
const first = parseDate(chartRange.getAttribute('data-begin'));
const last = parseDate(chartRange.getAttribute('data-end')) + day;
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
function node(tag, content, cls) {
  const el = document.createElement(tag);
  if (content !== undefined) el.textContent = tx(content);
  if (cls) el.className = cls;
  return el;
}
function options(id, values, label) {
  select(id).add(new Option(tx(label), ''));
  for (const value of values) select(id).add(new Option(tx(value), value));
}
options('lane', roadmap.lanes, 'All workstreams');
options('surface', [...new Set(features.flatMap(x => x.surfaces))].sort(), 'All platforms');
options('status', [...new Set(features.map(x => x.status))].sort(), 'All statuses');
function releaseWindow(item) {
  if (item.timeline?.targetRelease?.date) return item.timeline.targetRelease.date;
  if (item.timeline?.release?.date) return item.timeline.release.date;
  if (!item.release) return 'Unscheduled';
  if (item.release.startsWith('May 2027')) return 'May 2027';
  return item.release.slice(0,10);
}
function releaseWindows(item) {
  const owners = [...(relatedOwners.get(item.id) || [])].map(id => byId.get(id));
  const rows = [item, scheduledItem(item), ...owners];
  return [...new Set(rows.flatMap(row => [releaseWindow(row), row.timeline?.release?.date, row.timeline?.targetRelease?.date]).filter(Boolean))];
}
options('release', [...new Set([...roadmap.cycles.map(cycle=>cycle[0].slice(0,10)),...features.flatMap(releaseWindows)])].sort(), 'All releases');
const portfolioChart = get('portfolio-chart');
const chartSvg = /** @type {SVGSVGElement} */ (portfolioChart.querySelector('svg'));
const chartIds = new Set(Array.from(chartSvg.querySelectorAll('[data-feature-id]')).map(el => el.getAttribute('data-feature-id')));
function recordKind(item) {
  if (item.timeline?.visibility) return item.timeline.visibility;
  if (historical(item)) return 'history';
  if (chartIds.has(item.id)) return 'active';
  if (planning(item).scheduledVia || /^(QA|Review|Release)$/.test(planning(item).workType)) return 'supporting';
  return 'deferred';
}
const axisLeft = Number(chartSvg.getAttribute('data-axis-left'));
const pixelsPerDay = Number(chartSvg.getAttribute('data-day-width'));
const tip = get('portfolio-tip');
const dayMarker = portfolioChart.querySelector('#portfolio-today');
if (dayMarker) {
  if (today >= first && today < last) {
    dayMarker.setAttribute('transform', 'translate('+(axisLeft+(today-first)/day*pixelsPerDay)+' 0)');
    dayMarker.setAttribute('display', 'inline');
    dayMarker.querySelector('text').textContent = tx('Today · '+shortDate(today));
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
  const filtered = select('release').value || queryBox.value || select('lane').value || select('surface').value || select('status').value;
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
    const stageKey = event.target.closest('[data-stage-key]')?.getAttribute('data-stage-key');
    const point = item.timeline?.[stageKey];
    if (point) lines=[item.title, (stageLabels.find(([key])=>key===stageKey)?.[1] || stageKey)+': '+pointDate(point),point.confidence,point.note];
    else if (hasStages(item)) lines=[item.title,
      item.status,
      ...stageLabels.filter(([key])=>key!=='targetRelease'||item.timeline[key]?.date!==item.timeline.release?.date).map(([key,label])=>label+': '+pointDate(item.timeline[key])+(item.timeline[key]?.confidence ? ' · '+item.timeline[key].confidence : '')),
      item.timeline.note,plan.readiness,item.scope];
    else lines=[item.title,
      item.status,
      'Recorded work/checkpoint: '+workWindow(item)+' · '+item.confidence,
      'Release candidate: '+(item.release || 'Not assigned'),
      plan.checkpoint ? 'Next checkpoint: '+plan.checkpoint : '',
      plan.resourcePool ? 'Capacity: '+plan.resourcePool : '',
      plan.workType ? 'Stage: '+plan.workType : '',
      plan.readiness,plan.estimateBasis,item.scope];
  }
  else lines=[feature.getAttribute('data-marker-title'),feature.getAttribute('data-day'),feature.getAttribute('data-note')];
  if (describedFeature && describedFeature!==feature) describedFeature.removeAttribute('aria-describedby');
  describedFeature=feature;
  const text=tx(lines.filter(Boolean).join('\n'));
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
    get('selected-milestone').textContent=tx(feature.getAttribute('data-day')+' · '+marker+' · '+feature.getAttribute('data-note'));
  }
  const href=feature.getAttribute('href') || '';
  const targetId=feature.getAttribute('data-feature-id') || href.split('#')[1];
  if (byId.has(targetId)) {
    if (feature.hasAttribute('data-notion-direct')) { hideTooltip(); return; }
    if (internalTicketLinks) { event.preventDefault(); hideTooltip(); ticketStatus.textContent=ticketText('Ticket link missing. Load the current internal map.','缺少工單連結，請載入最新版。'); return; }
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
  get('period').textContent=tx('Visible: '+shortDate(start)+' – '+shortDate(end-day));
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
  else dd.textContent = tx(value);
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
  if (/blocked|awaiting|decision/i.test(item.status)) name.append(node('span',item.status,'flag'));
  const dateText = workWindow(item);
  const dates = node('span',undefined,'feature-date');
  if (hasStages(item)) {
    dates.append(node('span','Start: '+pointDate(item.timeline.start)));
    dates.append(node('span',(item.timeline.release?.confidence || 'Forecast')+' release: '+pointDate(item.timeline.release),'release-date'));
    if (item.timeline.targetRelease?.date && item.timeline.targetRelease.date!==item.timeline.release?.date) dates.append(node('span','Agreed target: '+item.timeline.targetRelease.date,'release-date'));
  } else {
    dates.append(node('span','Recorded window: '+dateText));
    if (work.release) dates.append(node('span','Delivery reference: '+work.release,'release-date'));
  }
  summary.append(name,dates);
  const block = disclosure('feature',item.id,openFeatures,summary,false);
  block.id = item.id;
  const panel = node('div',undefined,'panel');
  panel.append(node('h3',item.title));
  if (hasStages(item)) {
    if (item.timeline.note) panel.append(node('p',item.timeline.note,'timeline-assumption'));
    const wrap=node('div',undefined,'stage-table-wrap');
    const table=node('table',undefined,'stage-table');
    const head=node('thead');const heading=node('tr');
    for (const title of ['Stage','Date','Confidence','Condition']) heading.append(node('th',title));
    head.append(heading);table.append(head);const body=node('tbody');
    for (const [key,title] of stageLabels) {
      const point=item.timeline[key] || {};
      if (key==='targetRelease' && (!point.date || point.date===item.timeline.release?.date)) continue;
      if (['apiNeededBy','decisionReview'].includes(key) && !item.timeline[key]) continue;
      const row=node('tr',undefined,key==='targetRelease'?'target-row':undefined);
      row.append(node('td',title),node('td',pointDate(point)),node('td',point.confidence || 'TBD'),node('td',point.note || ''));
      body.append(row);
    }
    table.append(body);wrap.append(table);panel.append(wrap);
  }
  const dl = node('dl');
  detail(dl,'Roadmap ID',item.id);
  detail(dl,'Surface',item.surfaces.join(' · '));
  detail(dl,'Status',item.status);
  if (!hasStages(item)) {
    detail(dl,'Concurrent stream slots',workPlan.capacityUnits == null ? '' : String(workPlan.capacityUnits));
    detail(dl,'Recorded work stage',workPlan.workType);
  }
  detail(dl,'Readiness',plan.readiness || workPlan.readiness);
  if (work.start) detail(dl,hasStages(item)?'Planned feature window':'Recorded work window',dateText);
  if (!hasStages(item)) detail(dl,'Recorded date confidence',work.confidence);
  detail(dl,'Scheduling basis',workPlan.estimateBasis);
  if (!hasStages(item)) detail(dl,'Delivery reference',work.release || 'Not assigned');
  detail(dl,'Next checkpoint',plan.checkpoint || workPlan.checkpoint);
  if (work.id !== item.id) {
    const a = node('a',work.title);
    a.href = '#'+work.id;
    detail(dl,'Scheduled through',a);
  }
  detail(dl,'Actual date',item.actual);
  detail(dl,'Scope',item.scope);
  if (item.timeline?.relatedIds?.length) {
    const links=node('span');
    for (const id of item.timeline.relatedIds) {
      const a=node('a',byId.get(id).title);a.href='#'+id;links.append(a);
    }
    detail(dl,'Supporting records',links);
  }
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
  const visible = features.filter(x => (!select('release').value || releaseWindows(x).includes(select('release').value)) && (!select('lane').value || x.lane===select('lane').value) &&
    (!select('surface').value || x.surfaces.includes(select('surface').value)) &&
    (!select('status').value || x.status===select('status').value) &&
    (!query || searchable(x).includes(query)));
  showUndatedScope(visible);
  const visibleIds = new Set(visible.flatMap(x=>[x.id,scheduledItem(x).id,...(relatedOwners.get(x.id)||[])]));
  portfolioChart.classList.toggle('week-grid',weekly);
  let chartItems=0;
  for (const bar of portfolioChart.querySelectorAll('[data-feature-id]')) {
    const show=visibleIds.has(bar.getAttribute('data-feature-id'));
    bar.toggleAttribute('data-filtered-out',!show);
    if (show) chartItems++;
  }
  get('count').textContent = tx(chartItems+' delivery '+(chartItems===1?'feature':'features')+' · '+visible.length+' of '+features.length+' records');
  get('chart-empty').hidden=chartItems>0;
  const filtered = visible.length!==features.length;
  if (filtered && visible.length && !chartItems) register.open=true;
  const timeline = get('timeline');
  timeline.replaceChildren();
  const categories=[['active','Current delivery features'],['deferred','Deferred or undated scope'],['supporting','Supporting evidence and checks'],['history','Completed and historical records']];
  categories.forEach(([kind,title],index) => {
    const items = visible.filter(x=>recordKind(x)===kind);
    const groupTitle = x => x.lane+' · '+x.group;
    if (!items.length) return;
    const summary = node('summary',title,'lane-summary');
    summary.append(node('small',String(items.length)));
    const group = disclosure('group',kind,openGroups,summary,filtered || kind==='active');
    group.style.setProperty('--ink',roadmap.colors[index%roadmap.colors.length]);
    for (const title of new Set(items.map(groupTitle))) {
      const rows = items.filter(x=>groupTitle(x)===title);
      const sub = node('summary',title);
      sub.append(node('small',String(rows.length)));
      const pack = disclosure('pack',kind+' / '+title,openPackages,sub,filtered || items.length<5);
      for (const item of rows) pack.append(drawFeature(item));
      group.append(pack);
    }
    timeline.append(group);
  });
  if (!visible.length) timeline.append(node('p','No records match these filters.','empty'));
  applyInternalTicketLinks();
}
function navigateToFeature(id,updateHash=true) {
  if (!byId.has(id)) return;
  const item=byId.get(id);
  openFeatures.add(id);
  if (!get(id)) {
    if (select('lane').value && select('lane').value!==item.lane) select('lane').value='';
    if (select('surface').value && !item.surfaces.includes(select('surface').value)) select('surface').value='';
    if (select('status').value && select('status').value!==item.status) select('status').value='';
    if (select('release').value && !releaseWindows(item).includes(select('release').value)) select('release').value='';
    const search=searchable(item);
    if (queryBox.value && !search.includes(queryBox.value.toLowerCase().trim())) queryBox.value='';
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
  const ids = features.filter(x=>!hasStages(x)).map(x=>x.id);
  const visibleIds = new Set(visible.map(item=>item.id));
  const items = ids.map(id=>byId.get(id)).filter(item=>item && visibleIds.has(item.id) && recordKind(item)==='deferred' && !historical(item));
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
    if (plan.workType === 'Decision') scope.append(node('span','Decision','scope-priority'));
    const delivery = node('td',item.release ? item.release.slice(0,10) : 'Not assigned','checkpoint-cell');
    const checkpoint = node('td',plan.checkpoint || 'Not booked');
    checkpoint.className = 'checkpoint-cell';
    const readiness = plan.readiness || item.scope || item.status;
    const next = node('td',readiness.length>210 ? readiness.slice(0,207).replace(/\s+\S*$/,'')+'…' : readiness);
    next.title = tx(readiness);
    row.append(scope,delivery,checkpoint,next);
    body.append(row);
  }
}
filters.addEventListener('input',render);
filters.addEventListener('reset',()=>{select('release').value='';queueMicrotask(render);});
get('monthly').onclick = () => {weekly=false;render();scrollPortfolio(0,0);};
get('weekly').onclick = () => {weekly=true;render();jumpToWeek();};
get('previous').onclick = () => jumpToWeek(windowBounds()[0]-28*day);
get('next').onclick = () => jumpToWeek(windowBounds()[0]+28*day);
get('previous').setAttribute('aria-label',tx('Previous four weeks'));
get('next').setAttribute('aria-label',tx('Next four weeks'));
window.addEventListener('resize',updatePeriod);
window.addEventListener('hashchange',reveal);
// Internal ticket links: a local, user-selected map, never public roadmap data.
let internalTicketLinks = null;
let internalChartUrl = null;
const ticketSessionKey = 'holien-roadmap-internal-links-v1';
const ticketZh = document.documentElement.lang === 'zh-TW';
const ticketText = (en,zh) => ticketZh ? zh : en;
const ticketControls = document.createElement('div');
ticketControls.setAttribute('data-no-translate','');
ticketControls.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0;font-size:12px';
const ticketLoad = document.createElement('button');
ticketLoad.type='button';
ticketLoad.textContent=ticketText('Load internal ticket links','載入內部工單連結');
const ticketFile = document.createElement('input');
ticketFile.type='file';ticketFile.accept='.json,application/json';ticketFile.hidden=true;
const ticketClear = document.createElement('button');
ticketClear.type='button';ticketClear.textContent=ticketText('Clear links','清除連結');ticketClear.hidden=true;
const ticketStatus = document.createElement('span');ticketStatus.setAttribute('role','status');
ticketStatus.textContent=ticketText('Public view','公開版本');
ticketControls.append(ticketLoad,ticketFile,ticketClear,ticketStatus);
filters.insertAdjacentElement('beforebegin',ticketControls);
const originalChartHref=get('full-size-chart').getAttribute('href');
const originalChartTarget=get('full-size-chart').getAttribute('target');
const originalChartRel=get('full-size-chart').getAttribute('rel');
function validateInternalTicketMap(input){
  if(!input || input.version!==1 || !input.links || typeof input.links!=='object' || Array.isArray(input.links))throw Error('Invalid ticket map');
  const result=Object.create(null);
  for(const [id,url] of Object.entries(input.links)){
    if(!byId.has(id))continue;
    if(typeof url!=='string' || !/^https:\/\/app\.notion\.com\/p\/[a-f0-9]{32}$/i.test(url))throw Error('Invalid ticket destination');
    result[id]=url;
  }
  if(!Object.keys(result).length)throw Error('No matching features');
  return result;
}
function setTicketAnchor(anchor,id){
  const destination=internalTicketLinks?.[id];
  anchor.setAttribute('data-ticket-feature',id);
  if(destination){anchor.setAttribute('href',destination);anchor.setAttribute('target','_blank');anchor.setAttribute('rel','noopener noreferrer');anchor.setAttribute('data-notion-direct','true');}
  else{anchor.setAttribute('href','#'+id);anchor.removeAttribute('target');anchor.removeAttribute('rel');anchor.removeAttribute('data-notion-direct');}
}
function applyInternalTicketLinks(){
  for(const anchor of portfolioChart.querySelectorAll('a[data-feature-id]'))setTicketAnchor(anchor,anchor.getAttribute('data-feature-id'));
  for(const anchor of document.querySelectorAll('a[href^="#"],a[data-ticket-feature]')){
    if(anchor.closest('#portfolio-chart'))continue;
    const id=anchor.getAttribute('data-ticket-feature') || anchor.getAttribute('href').slice(1);
    if(byId.has(id))setTicketAnchor(anchor,id);
  }
  ticketClear.hidden=!internalTicketLinks;
  if(internalTicketLinks){
    const count=[...chartIds].filter(id=>internalTicketLinks[id]).length;
    const missing=chartIds.size-count;
    ticketStatus.textContent=ticketText('Internal links: '+count+'/'+chartIds.size+' dated features'+(missing?' · missing links: '+missing:''),'內部工單連結：'+count+'/'+chartIds.size+' 項已排程功能'+(missing?'・缺少連結：'+missing:''));
  }else ticketStatus.textContent=ticketText('Public view','公開版本');
}
function setInternalChartLink(){
  const full=get('full-size-chart');
  if(internalChartUrl){URL.revokeObjectURL(internalChartUrl);internalChartUrl=null;}
  if(internalTicketLinks){
    const snapshot=chartSvg.cloneNode(true);
    snapshot.setAttribute('xmlns','http://www.w3.org/2000/svg');
    for(const bar of snapshot.querySelectorAll('[data-filtered-out]'))bar.removeAttribute('data-filtered-out');
    internalChartUrl=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(snapshot)],{type:'image/svg+xml;charset=utf-8'}));
    full.setAttribute('href',internalChartUrl);full.setAttribute('target','_blank');full.setAttribute('rel','noopener noreferrer');
  }else{
    full.setAttribute('href',originalChartHref);
    for(const [name,value] of [['target',originalChartTarget],['rel',originalChartRel]]){if(value===null)full.removeAttribute(name);else full.setAttribute(name,value);}
  }
}
function activateInternalTicketMap(input,save=true){
  internalTicketLinks=validateInternalTicketMap(input);
  if(save){try{sessionStorage.setItem(ticketSessionKey,JSON.stringify({version:1,links:internalTicketLinks}));}catch{}}
  applyInternalTicketLinks();setInternalChartLink();
}
ticketLoad.addEventListener('click',()=>ticketFile.click());
ticketFile.addEventListener('change',async()=>{
  try{const file=ticketFile.files?.[0];if(!file)return;if(file.size>100000)throw Error('Ticket map too large');activateInternalTicketMap(JSON.parse(await file.text()));}
  catch{ticketStatus.textContent=ticketText('Invalid map. Existing links unchanged.','工單連結檔無效，保留原有連結。');}
  finally{ticketFile.value='';}
});
ticketClear.addEventListener('click',()=>{internalTicketLinks=null;try{sessionStorage.removeItem(ticketSessionKey);}catch{}applyInternalTicketLinks();setInternalChartLink();});
// A private standalone copy may contain a validated map; the public build never does.
try{
  const embedded=get('internal-ticket-map');
  const saved=embedded ? embedded.textContent : sessionStorage.getItem(ticketSessionKey);
  if(saved)activateInternalTicketMap(JSON.parse(saved),false);
}catch{}

weekly = window.roadmapLocale?.restore() || false;
render();
reveal();
