"""Render the current roadmap using the original compact, 11-pixels-per-day style."""
import textwrap
import unicodedata
from datetime import date, datetime, timedelta
from xml.etree import ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
AXIS_LEFT = 168
DAY = 11
TRACK = 34
HISTORY_STATUSES = {'released', 'resolved', 'historical', 'archived'}
ET.register_namespace('', NS)

MILESTONE_FEATURES = {
    'Readiness review': 'DEC-READY',
    'Roadmap delivery': 'ROADMAP-UPDATE',
    'QA and scope freeze': 'DEC-FREEZE',
    'Release candidate': 'DEC-RC',
    'Next delivery · 11 Dec': 'DEC-RC',
    'Delivery · 24 Dec': 'HOLIDAY-CYCLE',
    'Delivery · 8 Jan': 'JAN-CYCLE',
    'Individual prototype reviews': 'WEB-UT',
    'App IA review': 'APP-IA',
    'Contract review': 'OM-CONTRACT',
    'Holiday window': 'HOLIDAY-CYCLE',
    'Prototype readiness target': 'DEC-DEFINITION',
    'January window': 'JAN-CYCLE',
    'Visual parity': 'WEB-SKIN-PARITY',
    'Dispatch and driver pilot': 'OM-WORKFLOW',
    'Route and roster': 'ROUTE-ROSTER',
    'Independent UAT': 'V2-UAT',
    'V2 release target': 'V2-RELEASE',
    'Visual parity reservation': 'WEB-SKIN-PARITY',
    'OM acceptance reservation': 'OM-V2-ACCEPT',
    'Route / Roster acceptance reservation': 'ROUTE-V2-ACCEPT',
    'May scope review': 'V2-RELEASE',
    'May business target': 'V2-RELEASE',
}


def x(day, origin):
    return AXIS_LEFT + (day - origin).days * DAY


def node(parent, tag, **attributes):
    return ET.SubElement(parent, tag, {k.replace('_', '-'): str(v) for k, v in attributes.items()})


def label(parent, left, y, value, size=12, **attributes):
    result = node(parent, 'text', x=left, y=y, font_size=size, **attributes)
    result.text = value
    return result


def description(parent, value):
    node(parent, 'title').text = value


def months(begin, until):
    month = begin.replace(day=1)
    while month <= until:
        yield month
        month = (month.replace(day=28) + timedelta(days=4)).replace(day=1)


def month_header(group, start_y, begin, until):
    for month in months(begin, until):
        left = max(AXIS_LEFT, x(month, begin))
        node(group, 'line', x1=left, x2=left, y1=start_y, y2=start_y + 46, stroke='#CBD5E1')
        label(group, left + 8, start_y + 22, month.strftime('%b %Y'), font_weight=600, fill='#374151')


def current_dated(row, begin, until):
    """History stays in the register, never in the current work chart."""
    return (row['status'].casefold() not in HISTORY_STATUSES
            and not row.get('planning', {}).get('scheduledVia')
            and bool(row['start']) and bool(row['finish'])
            and date.fromisoformat(row['finish']) >= begin
            and date.fromisoformat(row['start']) <= until)


def short_label(value, max_units):
    """Fit the painted label inside its actual duration bar, including CJK glyphs."""
    if max_units < 2:
        return '', 0
    units = sum(2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1 for ch in value)
    if units <= max_units:
        return value, units
    used = 0
    for i, ch in enumerate(value):
        step = 2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1
        if used + step > max_units - 1:
            return value[:i].rstrip() + '…', used + 1
        used += step
    return value, used


def units(value):
    return sum(2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1 for ch in value)


def feature_label(row):
    plan = row.get('planning', {})
    rank = plan.get('queueRank')
    prefix = []
    if rank is not None:
        prefix.append(f'#{rank:02d}')
    if row['id'].startswith('AU-') or rank is not None:
        prefix.append(row['priority'])
    return ' · '.join(prefix + [row['title']])


def reported_time(row):
    value = row.get('planning', {}).get('reportedAt')
    if not value:
        return float('inf')
    try:
        return datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp()
    except (ValueError, TypeError):
        return float('inf')


def work_window(row):
    plan = row.get('planning', {})
    start_session, end_session = plan.get('startSession', 'AM'), plan.get('endSession', 'PM')
    if start_session == 'PM' or end_session == 'AM':
        if row['start'] == row['finish'] and start_session == end_session:
            return f"{row['start']} {start_session}"
        return f"{row['start']} {start_session} – {row['finish']} {end_session}"
    return row['start'] + (f" – {row['finish']}" if row['finish'] != row['start'] else '')


def wrap_label(value, width=48):
    """Keep short work windows readable without stretching their date bars."""
    if units(value) <= width:
        return [value]
    used = 0
    end = 0
    for i, char in enumerate(value):
        step = 2 if unicodedata.east_asian_width(char) in ('W', 'F') else 1
        if used + step > width:
            break
        end, used = i + 1, used + step
    boundary = value.rfind(' ', 0, end + 1)
    if boundary > end * .6:
        end = boundary
    remainder, _ = short_label(value[end:].lstrip(), width)
    return [value[:end].rstrip(), remainder]


def row_layout(rows, begin, until):
    placements = []
    calendar_right = x(until + timedelta(days=1), begin)
    for row in rows:
        if not current_dated(row, begin, until):
            continue
        start = max(begin, date.fromisoformat(row['start']))
        finish = min(until, date.fromisoformat(row['finish']))
        left = x(start, begin)
        right = x(finish + timedelta(days=1), begin)
        title = feature_label(row)
        inside = units(title) * 6.2 + 18 <= right - left
        lines = [title] if inside else wrap_label(title)
        text_width = max(round(units(line) * 6.2) for line in lines)
        text_left = left + 9 if inside else right + 8
        if not inside and text_left + text_width > calendar_right and left - text_width - 8 >= AXIS_LEFT:
            text_left = left - text_width - 8
        extent_left = min(left, text_left)
        extent_right = max(right, text_left + text_width)
        placements.append((left, right, row, lines, text_left, text_width, extent_left, extent_right, inside))
    tracks = []
    packed = []
    priority_order = {'P0': 0, 'P1': 1, 'P2': 2, 'Unrated': 3}
    for placement in sorted(placements, key=lambda r: (r[0], r[2].get('planning', {}).get('queueRank') or 9999,
                                                     priority_order.get(r[2]['priority'], 3), reported_time(r[2]), r[1], r[2]['id'])):
        left, right, row, lines, text_left, text_width, extent_left, extent_right, inside = placement
        index = next((i for i, edge in enumerate(tracks) if edge + 12 <= extent_left), len(tracks))
        if index == len(tracks):
            tracks.append(extent_right)
        else:
            tracks[index] = extent_right
        packed.append((index, row, left, right, lines, text_left, text_width, extent_left, extent_right, inside))
    return packed, len(tracks)


def feature_bar(group, placement, y, color, prefix):
    index, row, left, right, lines, text_left, text_width, extent_left, extent_right, inside = placement
    top = y + 8 + index * TRACK
    plan = row.get('planning', {})
    booked = row['confidence'].casefold() in {'booked', 'confirmed', 'actual'}
    info = f"{feature_label(row)} · Work: {work_window(row)} · {row['confidence']} · {row['status']}"
    if row.get('release'):
        info += f" · Release candidate: {row['release']}"
    if plan.get('resourcePool'):
        info += f" · {plan['resourcePool']}"
    link = node(group, 'a', href=f"{prefix}#{row['id']}", data_feature_id=row['id'],
                data_date_x=left, data_start=row['start'], data_finish=row['finish'],
                data_confidence=row['confidence'],
                data_extent_left=extent_left, data_extent_right=extent_right,
                aria_label=info, tabindex=0, role='link', **{'class': 'feature-bar'})
    description(link, info + '\n' + row['scope'])
    attrs = {} if booked else {'fill_opacity': '.36', 'stroke': color, 'stroke_width': 1.4, 'stroke_dasharray': '5 3'}
    node(link, 'rect', x=left, y=top, width=right-left, height=28,
         rx=min(8, (right-left)//2), fill=color, **attrs, **{'class': 'work'})
    for i, text in enumerate(lines):
        text_y = top + 18 if len(lines) == 1 else top + 11 + i * 13
        label(link, text_left, text_y, text, 11, textLength=round(units(text)*6.2),
              lengthAdjust='spacingAndGlyphs', font_weight=600,
              fill='#FFFFFF' if inside and booked else '#21394B', **{'class': 'work-label'})


def diamond(parent, left, center, size=6):
    points = f'{left},{center-size} {left+size},{center} {left},{center+size} {left-size},{center}'
    node(parent, 'polygon', points=points, fill='#BE123C')


def render(model, baseline_path=None, *, inline=False):
    """Render only the current model. The legacy baseline argument is ignored."""
    begin = date.fromisoformat(model['begin'])
    until = date.fromisoformat(model['end'])
    if until < begin:
        raise ValueError('The roadmap end precedes its beginning')
    layouts = {lane: row_layout([r for r in model['features'] if r['lane'] == lane], begin, until)
               for lane in model['lanes']}
    calendar_right = x(until + timedelta(days=1), begin)
    width = max([calendar_right] + [p[8] for placements, _ in layouts.values() for p in placements]) + 24
    root = ET.Element(f'{{{NS}}}svg', {
        'width': str(width), 'role': 'group', 'aria-label': 'SenditGo · Current roadmap',
        'font-family': 'ui-sans-serif, Inter, Helvetica, Arial, sans-serif',
        'data-begin': begin.isoformat(), 'data-end': until.isoformat(),
        'data-axis-left': str(AXIS_LEFT), 'data-day-width': str(DAY),
    })
    description(root, 'SenditGo current roadmap. Completed and historical records are available in the feature register.')
    node(root, 'rect', width='100%', height='100%', fill='#FFFFFF')
    label(root, 24, 36, 'SenditGo · Current roadmap', 22, font_weight=700, fill='#111827')
    next_deliveries = ', '.join(date.fromisoformat(cycle[0][:10]).strftime('%-d %b') for cycle in model['cycles'][:4])
    label(root, 24, 58, f"{begin.strftime('%d %b %Y')} – {until.strftime('%d %b %Y')} · Next deliveries: {next_deliveries} · Bars = work windows", 12, fill='#6B7280')
    label(root, 24, 77, 'Solid = booked / confirmed work · Dashed = proposed / forecast · Diamonds = checkpoints', 11, fill='#536777')
    label(root, 24, 94, 'End of a reserved test window does not imply completion.', 11, fill='#536777')
    scoped = node(root, 'g', id='current-scope')
    header_y = 120
    node(scoped, 'rect', x=AXIS_LEFT, y=header_y, width=width-AXIS_LEFT-24, height=48, fill='#F8FAFC')
    month_header(scoped, header_y, begin, until)
    weeks = node(scoped, 'g', **{'class': 'portfolio-weeks', 'display': 'none'})
    week = begin + timedelta(days=(-begin.weekday()) % 7)
    while week <= until:
        left = x(week, begin)
        node(weeks, 'line', x1=left, x2=left, y1=header_y+28, y2=header_y+47, stroke='#CBD5E1')
        label(weeks, left+4, header_y+42, week.strftime('%d %b'), 9, fill='#475569')
        week += timedelta(days=7)

    markers = []
    marker_edges = []
    for marker in sorted(model['markers'], key=lambda m: (m['day'], m['title'])):
        day = date.fromisoformat(marker['day'])
        if not begin <= day <= until:
            continue
        left = x(day, begin)
        track = next((i for i, edge in enumerate(marker_edges) if edge + 8 <= left - 19), len(marker_edges))
        if track == len(marker_edges):
            marker_edges.append(left + 19)
        else:
            marker_edges[track] = left + 19
        markers.append((marker, day, left, track))

    milestone_y = header_y + 48
    milestone_height = max(48, 18 + len(marker_edges) * 26)
    node(scoped, 'rect', x=0, y=milestone_y, width=width, height=milestone_height, fill='#F9FAFB')
    node(scoped, 'rect', x=0, y=milestone_y, width=8, height=milestone_height, fill='#111827')
    label(scoped, 20, milestone_y+milestone_height/2+4, '◆ Milestones', font_weight=700, fill='#111827')
    prefix = '' if inline else 'index.html'
    ids = {row['id'] for row in model['features']}
    for marker, day, left, track in markers:
        center = milestone_y+23+track*26
        target = MILESTONE_FEATURES.get(marker['title'])
        group = node(scoped, 'a', href=f'{prefix}#{target}') if target in ids else node(scoped, 'g')
        group.set('data-marker-title', marker['title'])
        group.set('data-day', marker['day'])
        group.set('data-note', marker['note'])
        group.set('tabindex', '0')
        group.set('role', 'link' if target in ids else 'img')
        group.set('aria-label', f"{marker['day']} · {marker['title']}")
        description(group, f"{marker['day']} · {marker['title']}\n{marker['note']}")
        diamond(group, left, center)
        label(group, left, center-9, day.strftime('%m/%d'), 9, text_anchor='middle', fill='#9F1239')

    y = milestone_y + milestone_height
    for lane, color in zip(model['lanes'], model['colors']):
        placements, tracks = layouts[lane]
        lines = textwrap.wrap(lane, width=22)
        height = max(16 + tracks*TRACK, 20 + len(lines)*16)
        band = node(scoped, 'g', data_portfolio_lane=lane)
        node(band, 'rect', x=0, y=y, width=width, height=height, fill='#FFFFFF')
        node(band, 'rect', x=0, y=y, width=width, height=height, fill=color, opacity='.13')
        node(band, 'rect', x=0, y=y, width=8, height=height, fill=color)
        for month in months(begin, until):
            left = max(AXIS_LEFT, x(month, begin))
            node(band, 'line', x1=left, x2=left, y1=y, y2=y+height, stroke='#CBD5E1', opacity='.65')
        for marker, day, left, track in markers:
            node(band, 'line', x1=left, x2=left, y1=y, y2=y+height,
                 stroke='#E879A0', opacity='.4', stroke_dasharray='3 4', pointer_events='none')
        for i, line in enumerate(lines):
            label(band, 20, y+height/2+(i-(len(lines)-1)/2)*16+4, line, 12,
                  font_weight=700, fill=color)
        for placement in placements:
            feature_bar(band, placement, y, color, prefix)
        node(band, 'line', x1=0, x2=width, y1=y+height, y2=y+height, stroke='#D9E1E8')
        y += height

    stamp = datetime.strptime(model['updated'].split(',')[0], '%d %b %Y').date()
    today = node(scoped, 'g', id='portfolio-today', transform=f'translate({x(stamp, begin)} 0)',
                 data_origin=begin.isoformat(), data_axis_left=AXIS_LEFT, data_day_width=DAY,
                 pointer_events='none', display='inline' if begin <= stamp <= until else 'none')
    node(today, 'line', x1=0, x2=0, y1=header_y, y2=y, stroke='#F97316', stroke_width=2)
    node(today, 'circle', cx=0, cy=header_y, r=4, fill='#F97316')
    label(today, 6, header_y-7, f"As of {stamp.strftime('%d %b %Y')}", 10, fill='#EA580C', font_weight=600)
    root.set('height', str(y + 20))
    root.set('viewBox', f'0 0 {width} {y + 20}')
    return ET.tostring(root, encoding='unicode') + '\n'
