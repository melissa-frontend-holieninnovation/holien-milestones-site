"""One feature per row, retaining the V1.5 colours and 11-pixels-per-day scale."""
import unicodedata
from datetime import date, datetime, timedelta
from xml.etree import ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
AXIS_LEFT = 510
DAY = 11
HISTORY_STATUSES = {'released', 'resolved', 'historical', 'archived', 'cancelled', 'complete', 'done'}
ET.register_namespace('', NS)
STAGES = (
    ('start', 'Start', 'Start', '#64748B'),
    ('decisionReview', 'Decision review', 'Review', '#64748B'),
    ('designReady', 'Design / scope ready', 'Design', '#7C65A8'),
    ('apiReady', 'API ready', 'API', '#168B89'),
    ('apiNeededBy', 'API required by', 'API due', '#168B89'),
    ('implementationStart', 'Implementation start', 'Build starts', '#3563B0'),
    ('webAppReady', 'Web/App ready', 'Web/App ready', '#3563B0'),
    ('testingFinish', 'Testing finish', 'Tests finish', '#B7791F'),
    ('release', 'Release', 'Release', '#BE123C'),
    ('targetRelease', 'Agreed release target', 'Target', '#BE123C'),
)
SEGMENTS = (
    ('start', 'designReady', 'Design / scope', '#7C65A8'),
    ('designReady', 'apiReady', 'API readiness', '#168B89'),
    ('implementationStart', 'webAppReady', 'Implementation', '#3563B0'),
    ('webAppReady', 'testingFinish', 'Testing', '#B7791F'),
)
MILESTONE_FEATURES = {'April completion target':'V2-RELEASE','Full V2 forecast':'V2-RELEASE'}


def x(day, origin):
    return AXIS_LEFT + (day-origin).days*DAY


def node(parent, tag, **attributes):
    return ET.SubElement(parent, tag, {k.replace('_', '-'): str(v) for k, v in attributes.items()})


def label(parent, left, y, value, size=12, **attributes):
    result = node(parent, 'text', x=left, y=y, font_size=size, **attributes)
    result.text = value
    return result


def description(parent, value):
    node(parent, 'title').text = value


def units(value):
    return sum(2 if unicodedata.east_asian_width(c) in ('W', 'F') else 1 for c in value)


def short_label(value, limit):
    if units(value) <= limit:
        return value
    result = ''
    for c in value:
        if units(result+c) > limit-1:
            break
        result += c
    return result.rstrip()+'…'


def wrap_label(value, width=35):
    if units(value) <= width:
        return [value]
    first = short_label(value, width+1).removesuffix('…')
    boundary = first.rfind(' ')
    if boundary > len(first)*.6:
        first = first[:boundary]
    return [first, short_label(value[len(first):].lstrip(), width)]


def months(begin, until):
    month = begin.replace(day=1)
    while month <= until:
        yield month
        month = (month.replace(day=28)+timedelta(days=4)).replace(day=1)


def feature_label(row):
    return row['title']


def checkpoint(timeline, key):
    return timeline.get(key, {})


def checkpoint_date(timeline, key):
    value = checkpoint(timeline, key).get('date')
    return date.fromisoformat(value) if value else None


def date_text(point):
    if point.get('date'):
        return date.fromisoformat(point['date']).strftime('%d %b %Y')
    return 'Not required' if point.get('confidence') == 'Not required' else 'Not dated'


def verified(point):
    return point.get('confidence') in {'Actual', 'Confirmed'}


def current_dated(row, begin, until):
    """Preserve existing website review checkpoints, without fabricating a lifecycle."""
    return (row['status'].casefold() not in HISTORY_STATUSES
            and row['lane'] == 'Official Website'
            and bool(row['start']) and bool(row['finish'])
            and date.fromisoformat(row['finish']) >= begin
            and date.fromisoformat(row['start']) <= until)


def chart_entry(row, begin, until):
    timeline = row.get('timeline')
    if timeline is not None:
        return timeline if timeline.get('visibility') == 'active' else None
    if current_dated(row, begin, until):
        return {'visibility': 'active', 'note': row['scope'], 'relatedIds': [],
                'recordedCheckpoint': {'date': row['start'], 'confidence': row['confidence'],
                    'note': 'Existing website review checkpoint; no start or launch date inferred.'}}
    return None


def marker_labels(timeline, begin, until):
    """Pack labels in their feature row; labels never extend a date interval."""
    groups = {}
    for key, full, short, color in STAGES:
        point = checkpoint(timeline, key)
        if not point.get('date'):
            continue
        if key == 'targetRelease' and point['date'] == checkpoint(timeline, 'release').get('date'):
            continue
        day = date.fromisoformat(point['date'])
        if begin <= day <= until:
            groups.setdefault(day, []).append((key, full, short, color, point))
    recorded = timeline.get('recordedCheckpoint')
    if recorded and begin <= date.fromisoformat(recorded['date']) <= until:
        groups[date.fromisoformat(recorded['date'])] = [('recordedCheckpoint', 'Recorded review', 'Review', '#64748B', recorded)]
    edges, packed = [], []
    calendar_right = x(until+timedelta(days=1), begin)
    for day, points in sorted(groups.items()):
        title = short_label(' / '.join(p[2] for p in points), 32)
        text = title+' · '+day.strftime('%-d %b')
        width = max(30, round(units(text)*5.4))
        left = max(AXIS_LEFT+3, min(x(day, begin)-4, calendar_right-width-3))
        track = next((i for i, edge in enumerate(edges) if edge+8 < left), len(edges))
        if track == len(edges):
            edges.append(left+width)
        else:
            edges[track] = left+width
        packed.append((day, points, text, left, width, track))
    return packed, len(edges)


def diamond(parent, left, center, size=5, color='#BE123C', solid=False):
    return node(parent, 'polygon',
                points=f'{left},{center-size} {left+size},{center} {left},{center+size} {left-size},{center}',
                fill=color if solid else '#FFFFFF', stroke=color, stroke_width=1.6)


def feature_row(parent, row, timeline, top, height, begin, until, width, prefix, by_id):
    title = feature_label(row)
    start, release = checkpoint(timeline, 'start'), checkpoint(timeline, 'release')
    target = checkpoint(timeline, 'targetRelease')
    target_differs = bool(target.get('date')) and target.get('date') != release.get('date')
    info = f'{title} · Start: {date_text(start)} · Release: {date_text(release)}'
    if target_differs:
        info += f' · Agreed target: {date_text(target)}'
    dates = [date.fromisoformat(p['date']) for p in timeline.values() if isinstance(p, dict) and p.get('date')]
    left = x(max(begin, min(dates)), begin) if dates else AXIS_LEFT
    link = node(parent, 'a', href=f'{prefix}#{row["id"]}', data_feature_id=row['id'],
                data_date_x=left, data_start=start.get('date', ''), data_finish=release.get('date', ''),
                data_target=target.get('date', ''), data_timeline='feature',
                aria_label=info, tabindex=0, role='link', **{'class': 'feature-bar'})
    description(link, info+'\n'+row['scope']+'\n'+timeline.get('note', ''))
    node(link, 'rect', x=8, y=top, width=width-8, height=height, fill='#FFFFFF',
         fill_opacity='.74', **{'class': 'feature-row-background'})
    title_lines = wrap_label(title)
    for i, part in enumerate(title_lines):
        label(link, 20, top+21+i*14, part, 11, font_weight=600, fill='#21394B', **{'class': 'work-label'})
    label(link, 20, top+22+len(title_lines)*14, short_label(row['status'], 35), 10, fill='#64748B')
    if row['dependencies']:
        names = [by_id[d]['title'] for d in row['dependencies']]
        dep = label(link, 20, top+36+len(title_lines)*14,
                    short_label('Depends: '+', '.join(names), 37), 9, fill='#526779')
        description(dep, 'Depends on: '+'; '.join(names))
    label(link, 255, top+23, date_text(start), 10, font_weight=600, fill='#334155')
    if start.get('date'):
        label(link, 255, top+38, start.get('confidence', ''), 9, fill='#64748B')
    label(link, 365, top+23, date_text(release), 10, font_weight=600, fill='#9F1239')
    if release.get('date'):
        label(link, 365, top+38, release.get('confidence', ''), 9, fill='#64748B')
    if target_differs:
        label(link, 365, top+55, 'Target '+date_text(target), 9, fill='#9F1239')
    center = top+23
    start_day, release_day = checkpoint_date(timeline, 'start'), checkpoint_date(timeline, 'release')
    if start_day and release_day:
        lo, hi = max(begin, start_day), min(until, release_day)
        if lo <= hi:
            node(link, 'line', x1=x(lo, begin), x2=x(hi, begin), y1=center, y2=center,
                 stroke='#94A3B8', stroke_width=2, stroke_dasharray='3 4', **{'class': 'feature-span'})
    for before, after, name, ink in SEGMENTS:
        a, b = checkpoint_date(timeline, before), checkpoint_date(timeline, after)
        if not a or not b or b <= a or b < begin or a > until:
            continue
        lo, hi = max(a, begin), min(b, until)
        if hi <= lo:
            continue
        actual = verified(checkpoint(timeline, before)) and verified(checkpoint(timeline, after))
        attrs = {} if actual else {'stroke_dasharray': '4 3'}
        segment = node(link, 'rect', x=x(lo, begin), y=center-7,
                       width=x(hi, begin)-x(lo, begin), height=14, rx=3,
                       fill=ink, fill_opacity='.85' if actual else '.22', stroke=ink, stroke_width=1,
                       data_stage_segment=after, **attrs, **{'class': 'stage-segment'})
        description(segment, f'{name}: {a.isoformat()} – {b.isoformat()}. Provisional stage dates; release approval remains required.')
    packed, _ = marker_labels(timeline, begin, until)
    for day, points, text, text_left, text_width, track in packed:
        point_x = x(day, begin)
        for i, (key, full, short, ink, point) in enumerate(points):
            cy = center+(i-(len(points)-1)/2)*5
            mark = node(link, 'g', data_stage_key=key, data_day=point['date'])
            description(mark, f'{full}: {point["date"]} · {point.get("confidence", "TBD")}\n{point.get("note", "")}')
            if key in {'release', 'targetRelease'}:
                diamond(mark, point_x, cy, 5, ink, verified(point))
            else:
                node(mark, 'circle', cx=point_x, cy=cy, r=3.4,
                     fill=ink if verified(point) else '#FFFFFF', stroke=ink, stroke_width=1.5)
        text_y = top+49+track*14
        node(link, 'line', x1=point_x, x2=point_x, y1=center+10, y2=text_y-9, stroke='#CBD5E1', stroke_width=1)
        label(link, text_left, text_y, text, 9, fill='#475569', **{'class': 'stage-label'})
    if not packed:
        label(link, AXIS_LEFT+12, top+26, 'Dates not confirmed · see scope and dependencies', 11, fill='#64748B')
    node(parent, 'line', x1=8, x2=width, y1=top+height, y2=top+height, stroke='#D9E1E8')


def render(model, baseline_path=None, *, inline=False):
    begin, until = date.fromisoformat(model['begin']), date.fromisoformat(model['end'])
    active = [r['timeline'] for r in model['features'] if r.get('timeline', {}).get('visibility') == 'active']
    starts = [date.fromisoformat(t['start']['date']) for t in active if t.get('start', {}).get('date')]
    releases = [date.fromisoformat(t[key]['date']) for t in active for key in ('release', 'targetRelease') if t.get(key, {}).get('date')]
    begin = min([begin] + starts)
    until = max([until] + releases)
    if until < begin:
        raise ValueError('The roadmap end precedes its beginning')
    width = x(until+timedelta(days=1), begin)+24
    by_id = {r['id']: r for r in model['features']}
    entries = [(r, chart_entry(r, begin, until)) for r in model['features']]
    entries = [(r, t) for r, t in entries if t is not None]
    root = ET.Element(f'{{{NS}}}svg', {
        'width': str(width), 'role': 'group', 'aria-label': 'SenditGo · Current roadmap',
        'font-family': 'ui-sans-serif, Inter, Helvetica, Arial, sans-serif',
        'data-begin': begin.isoformat(), 'data-end': until.isoformat(),
        'data-axis-left': str(AXIS_LEFT), 'data-day-width': str(DAY)})
    description(root, 'One row per delivery feature. Agreed targets and provisional stage dates are shown separately.')
    node(root, 'rect', width='100%', height='100%', fill='#FFFFFF')
    label(root, 24, 36, 'SenditGo · Current roadmap', 22, font_weight=700, fill='#111827')
    deliveries = ', '.join(date.fromisoformat(c[0][:10]).strftime('%-d %b') for c in model['cycles'][:4])
    label(root, 24, 58, f'{begin:%d %b %Y} – {until:%d %b %Y} · Agreed delivery targets: {deliveries}', 12, fill='#6B7280')
    label(root, 24, 77, 'One feature per row · Design / API / implementation / testing / release · Unknown dates stay open', 11, fill='#536777')
    label(root, 24, 94, 'Solid = evidenced / confirmed · Dashed = forecast · Agreed targets remain visible when the forecast differs', 11, fill='#536777')
    scoped = node(root, 'g', id='current-scope')
    header_y = 120
    node(scoped, 'rect', x=0, y=header_y, width=width, height=48, fill='#F8FAFC')
    for left, text in ((20, 'Feature'), (255, 'Start'), (365, 'Release / target')):
        label(scoped, left, header_y+26, text, 11, font_weight=700, fill='#334155')
    for month in months(begin, until):
        left = max(AXIS_LEFT, x(month, begin))
        node(scoped, 'line', x1=left, x2=left, y1=header_y, y2=header_y+46, stroke='#CBD5E1')
        label(scoped, left+8, header_y+22, month.strftime('%b %Y'), font_weight=600, fill='#374151')
    weeks = node(scoped, 'g', **{'class': 'portfolio-weeks', 'display': 'none'})
    week = begin+timedelta(days=(-begin.weekday()) % 7)
    while week <= until:
        left = x(week, begin)
        node(weeks, 'line', x1=left, x2=left, y1=header_y+28, y2=header_y+47, stroke='#CBD5E1')
        label(weeks, left+4, header_y+42, week.strftime('%d %b'), 9, fill='#475569')
        week += timedelta(days=7)
    prefix = '' if inline else 'index.html'
    marker_edges, markers = [], []
    for marker in sorted(model['markers'], key=lambda m: (m['day'], m['title'])):
        day = date.fromisoformat(marker['day'])
        if not begin <= day <= until:
            continue
        left = x(day, begin)
        title = short_label(marker['title'], 23)
        label_width = round(units(title)*5.2)
        text_left = max(AXIS_LEFT+3, min(left+9, width-label_width-25))
        edge = max(left+5, text_left+label_width)
        track = next((i for i, end in enumerate(marker_edges) if end+8 < min(left-5, text_left)), len(marker_edges))
        if track == len(marker_edges):
            marker_edges.append(edge)
        else:
            marker_edges[track] = edge
        markers.append((marker, day, left, track, title, text_left))
    milestone_y = header_y+48
    milestone_height = max(48, 18+len(marker_edges)*30)
    node(scoped, 'rect', x=0, y=milestone_y, width=width, height=milestone_height, fill='#F9FAFB')
    node(scoped, 'rect', x=0, y=milestone_y, width=8, height=milestone_height, fill='#111827')
    label(scoped, 20, milestone_y+26, '◆ Delivery and decision checkpoints', 12, font_weight=700, fill='#111827')
    for marker, day, left, track, title, text_left in markers:
        center = milestone_y+20+track*30
        target = MILESTONE_FEATURES.get(marker['title'])
        group = node(scoped, 'a', href=f'{prefix}#{target}') if target in by_id else node(scoped, 'g')
        for key, value in {
            'data-marker-title': marker['title'], 'data-day': marker['day'],
            'data-note': marker['note'], 'tabindex': '0',
            'role': 'link' if target in by_id else 'img',
            'aria-label': marker['day']+' · '+marker['title']}.items():
            group.set(key, value)
        description(group, marker['day']+' · '+marker['title']+'\n'+marker['note'])
        diamond(group, left, center, 5)
        label(group, text_left, center+3, title, 9, fill='#9F1239')
        label(group, text_left, center+14, day.strftime('%-d %b'), 8, fill='#64748B')
    y = milestone_y+milestone_height
    for lane, color in zip(model['lanes'], model['colors']):
        items = [(r, t) for r, t in entries if r['lane'] == lane]
        if not items:
            continue
        items.sort(key=lambda pair: (pair[1].get('start', {}).get('date') or pair[1].get('recordedCheckpoint', {}).get('date') or '9999-12-31', pair[0]['id']))
        band = node(scoped, 'g', data_portfolio_lane=lane)
        band_top, rows = y, []
        for row, timeline in items:
            _, tracks = marker_labels(timeline, begin, until)
            rows.append((row, timeline, max(84, 56+tracks*14)))
        band_height = 32+sum(h for _, _, h in rows)
        node(band, 'rect', x=0, y=y, width=width, height=band_height, fill=color, opacity='.10')
        node(band, 'rect', x=0, y=y, width=8, height=band_height, fill=color)
        label(band, 20, y+22, lane, 12, font_weight=700, fill=color)
        for month in months(begin, until):
            left = max(AXIS_LEFT, x(month, begin))
            node(band, 'line', x1=left, x2=left, y1=y, y2=y+band_height, stroke='#CBD5E1', opacity='.6')
        for marker, day, left, *_ in markers:
            node(band, 'line', x1=left, x2=left, y1=y, y2=y+band_height,
                 stroke='#E879A0', opacity='.3', stroke_dasharray='3 4', pointer_events='none')
        y += 32
        for row, timeline, height in rows:
            feature_row(band, row, timeline, y, height, begin, until, width, prefix, by_id)
            y += height
        for left in (245, 355, AXIS_LEFT-8):
            node(band, 'line', x1=left, x2=left, y1=band_top+32, y2=y,
                 stroke='#E2E8F0', pointer_events='none')
    if not entries:
        label(scoped, 24, y+32, 'No delivery feature dates have been supplied. Scope and history remain in the register.', 12, fill='#64748B')
        y += 60
    stamp = datetime.strptime(model['updated'].split(',')[0], '%d %b %Y').date()
    today = node(scoped, 'g', id='portfolio-today', transform=f'translate({x(stamp, begin)} 0)',
                 data_origin=begin.isoformat(), data_axis_left=AXIS_LEFT, data_day_width=DAY,
                 pointer_events='none', display='inline' if begin <= stamp <= until else 'none')
    node(today, 'line', x1=0, x2=0, y1=header_y, y2=y, stroke='#F97316', stroke_width=2)
    node(today, 'circle', cx=0, cy=header_y, r=4, fill='#F97316')
    label(today, 6, header_y-7, f'As of {stamp:%d %b %Y}', 10, fill='#EA580C', font_weight=600)
    root.set('height', str(y+20))
    root.set('viewBox', f'0 0 {width} {y+20}')
    return ET.tostring(root, encoding='unicode')+'\n'
