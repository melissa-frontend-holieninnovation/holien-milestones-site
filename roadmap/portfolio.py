"""Extend the published portfolio snapshot on its original 11-pixels-per-day axis."""
import json
import textwrap
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path
from xml.etree import ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
ORIGIN = date(2026, 8, 1)
AXIS_LEFT = 168
DAY = 11
TRACK = 34
ET.register_namespace('', NS)

MILESTONE_FEATURES = {
    'Readiness review': 'DEC-READY',
    'Roadmap delivery': 'ROADMAP-UPDATE',
    'QA and scope freeze': 'DEC-FREEZE',
    'Release candidate': 'DEC-RC',
    'Fleet Web usability': 'WEB-UT',
    'Contract review': 'OM-CONTRACT',
    'Driver prototype tests': 'APP-UT',
    'Holiday window': 'HOLIDAY-CYCLE',
    'Product definition': 'DEC-DEFINITION',
    'January window': 'JAN-CYCLE',
    'Visual parity': 'WEB-SKIN-PARITY',
    'Dispatch and driver pilot': 'OM-WORKFLOW',
    'Route and roster': 'ROUTE-ROSTER',
    'Independent UAT': 'V2-UAT',
    'V2 release target': 'V2-RELEASE',
}


def x(day):
    return AXIS_LEFT + (day - ORIGIN).days * DAY


def node(parent, tag, **attributes):
    return ET.SubElement(parent, tag, {k.replace('_', '-'): str(v) for k, v in attributes.items()})


def label(parent, left, y, value, size=12, **attributes):
    result = node(parent, 'text', x=left, y=y, font_size=size, **attributes)
    result.text = value
    return result


def description(parent, value):
    node(parent, 'title').text = value


def snapshot(path):
    baseline = ET.parse(path).getroot()
    for element in baseline.iter():
        for key, value in element.attrib.items():
            name = key.rsplit('}', 1)[-1]
            if name.startswith('on') or (name in ('href', 'data-url') and value):
                raise ValueError('Use the published, sanitized portfolio baseline')
        if element.tag.rsplit('}', 1)[-1] in ('script', 'foreignObject', 'image'):
            raise ValueError('Unexpected active content in portfolio baseline')
    baseline.set('id', 'portfolio-baseline')
    for feature in baseline.findall('.//{*}g[@data-tip]'):
        tip = json.loads(feature.get('data-tip'))
        lines = [tip['name'], tip['span'], *(' · '.join(row) for row in tip['rows'])]
        title = ET.Element('title')
        title.text = '\n'.join(lines)
        feature.insert(0, title)
        feature.set('tabindex', '0')
        feature.set('role', 'img')
        feature.set('aria-label', f"{tip['name']} · {tip['span']}")
    for text in baseline.findall('.//{*}text'):
        if text.text == 'Today 3 Sep':
            text.text = 'Snapshot · 3 Sep 2026'
    return baseline


def months(until):
    month = ORIGIN
    while month <= until:
        yield month
        month = (month.replace(day=28) + timedelta(days=4)).replace(day=1)


def month_header(group, start_y, until, first_month=ORIGIN):
    for month in months(until):
        if month >= first_month:
            left = x(month)
            node(group, 'line', x1=left, x2=left, y1=start_y, y2=start_y + 46, stroke='#CBD5E1')
            label(group, left + 8, start_y + 22, month.strftime('%b %Y'), font_weight=600, fill='#374151')


def short_label(value):
    # Reserve the actual painted footprint, including East Asian glyphs.
    units = 0
    for i, ch in enumerate(value):
        units += 2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1
        if units > 46:
            return value[:i].rstrip() + '…', 47
    return value, units


def row_layout(rows, until):
    placements = []
    for row in rows:
        if not row['start'] or not row['finish']:
            continue
        start = max(ORIGIN, date.fromisoformat(row['start']))
        finish = min(until, date.fromisoformat(row['finish']))
        if finish < start:
            continue
        left = x(start)
        right = x(finish + timedelta(days=1))
        title, units = short_label(row['title'])
        # textLength fixes the label's painted width. Reserve that same width for packing.
        text_width = max(8, round(units * 6.2))
        inside = right - left >= text_width + 18
        text_x = left + 9 if inside else right + 7
        if text_x + text_width > x(until + timedelta(days=1)):
            text_x = left - 7 - text_width
        placements.append((min(left, text_x), max(right, text_x + text_width), row,
                           left, right, title, text_x, text_width, inside))
    tracks = []
    packed = []
    for item in sorted(placements, key=lambda r: (r[0], r[1], r[2]['id'])):
        index = next((i for i, edge in enumerate(tracks) if edge + 12 <= item[0]), len(tracks))
        if index == len(tracks):
            tracks.append(item[1])
        else:
            tracks[index] = item[1]
        packed.append((index, *item[2:]))
    return packed, len(tracks)


def feature_bar(group, placement, y, color, prefix):
    index, row, left, right, text, text_x, text_width, inside = placement
    top = y + 8 + index * TRACK
    info = f"{row['title']} · {row['start']} – {row['finish']} · {row['confidence']} · {row['status']}"
    link = node(group, 'a', href=f"{prefix}#{row['id']}", data_feature_id=row['id'],
                data_date_x=left, data_start=row['start'], aria_label=info)
    description(link, info + '\n' + row['scope'])
    node(link, 'rect', x=left, y=top, width=right-left, height=28,
         rx=min(8, (right-left)//2), fill=color)
    label(link, text_x, top+18, text, 11, textLength=text_width, lengthAdjust='spacingAndGlyphs',
          font_weight=600, fill='#FFFFFF' if inside else '#172B3A')


def diamond(parent, left, center, size=7):
    points = f'{left},{center-size} {left+size},{center} {left},{center+size} {left-size},{center}'
    node(parent, 'polygon', points=points, fill='#BE123C')


def render(model, baseline_path, *, inline=False):
    baseline = snapshot(Path(baseline_path))
    current_y = int(baseline.get('height'))
    until = date.fromisoformat(model['end'])
    width = x(until + timedelta(days=1)) + 24
    root = ET.Element(f'{{{NS}}}svg', {
        'width': str(width), 'role': 'group', 'aria-label': 'HOLIEN portfolio milestones and SenditGo roadmap',
        'font-family': baseline.get('font-family'),
    })
    description(root, 'HOLIEN portfolio milestones · frozen baseline and rolling SenditGo roadmap')
    node(root, 'rect', width='100%', height='100%', fill='#FFFFFF')
    root.append(baseline)
    month_header(root, 128, until, date(2027, 4, 1))
    scoped = node(root, 'g', id='current-scope')
    label(scoped, 24, current_y + 30, 'SenditGo · current delivery scope', 22, font_weight=700, fill='#111827')
    header_y = current_y + 45
    node(scoped, 'rect', x=AXIS_LEFT, y=header_y, width=width-AXIS_LEFT-24, height=48, fill='#F8FAFC')
    month_header(scoped, header_y, until)
    weeks = node(scoped, 'g', **{'class': 'portfolio-weeks', 'display': 'none'})
    week = ORIGIN + timedelta(days=(-ORIGIN.weekday()) % 7)
    while week <= until:
        left = x(week)
        node(weeks, 'line', x1=left, x2=left, y1=header_y+28, y2=header_y+47, stroke='#CBD5E1')
        label(weeks, left+4, header_y+42, week.strftime('%d %b'), 9, fill='#475569')
        week += timedelta(days=7)

    milestone_y = header_y + 48
    node(scoped, 'rect', x=0, y=milestone_y, width=width, height=62, fill='#F9FAFB')
    label(scoped, 20, milestone_y+36, '◆ Milestones', font_weight=700, fill='#111827')
    prefix = '' if inline else 'index.html'
    ids = {row['id'] for row in model['features']}
    previous_edge = [-1, -1]
    for marker in sorted(model['markers'], key=lambda m: m['day']):
        day = date.fromisoformat(marker['day'])
        if not ORIGIN <= day <= until:
            continue
        left = x(day)
        track = 0 if left-17 > previous_edge[0] else 1
        previous_edge[track] = left+17
        center = milestone_y+23+track*26
        target = MILESTONE_FEATURES.get(marker['title'])
        group = node(scoped, 'a', href=f'{prefix}#{target}') if target in ids else node(scoped, 'g')
        group.set('aria-label', f"{marker['day']} · {marker['title']}")
        description(group, f"{marker['day']} · {marker['title']}\n{marker['note']}")
        diamond(group, left, center, 6)
        label(group, left, center-9, day.strftime('%m/%d'), 9, text_anchor='middle', fill='#9F1239')
    y = milestone_y + 62
    for lane, color in zip(model['lanes'], model['colors']):
        rows = [r for r in model['features'] if r['lane'] == lane]
        placements, tracks = row_layout(rows, until)
        lines = textwrap.wrap(lane, width=22)
        height = max(16 + tracks*TRACK, 20 + len(lines)*16)
        band = node(scoped, 'g', data_portfolio_lane=lane)
        node(band, 'rect', x=0, y=y, width=width, height=height, fill='#FFFFFF')
        node(band, 'rect', x=0, y=y, width=width, height=height, fill=color, opacity='.085')
        node(band, 'rect', x=0, y=y, width=8, height=height, fill=color)
        for month in months(until):
            left = x(month)
            node(band, 'line', x1=left, x2=left, y1=y, y2=y+height, stroke='#CBD5E1', opacity='.65')
        for i, line in enumerate(lines):
            label(band, 20, y+height/2+(i-(len(lines)-1)/2)*16+4, line, 12,
                  font_weight=700, fill=color)
        for placement in placements:
            feature_bar(band, placement, y, color, prefix)
        y += height
    height = y + 20
    stamp = datetime.strptime(model['updated'].split(',')[0], '%d %b %Y').date()
    if ORIGIN <= stamp <= until:
        today = node(scoped, 'g', id='portfolio-today', transform=f'translate({x(stamp)} 0)',
                     data_origin=ORIGIN.isoformat(), data_axis_left=AXIS_LEFT, data_day_width=DAY,
                     pointer_events='none')
        node(today, 'line', x1=0, x2=0, y1=header_y, y2=y, stroke='#C2410C', stroke_dasharray='4 4')
        node(today, 'circle', cx=0, cy=header_y, r=4, fill='#C2410C')
        label(today, 6, header_y-7, f"As of {stamp.strftime('%d %b %Y')}", 11, fill='#9A3412', font_weight=700)
    root.set('height', str(height))
    root.set('viewBox', f'0 0 {width} {height}')
    return ET.tostring(root, encoding='unicode') + '\n'
