"""Render stakeholder data into the root roadmap and its dated permalink."""
import json
import re
from datetime import date, timedelta
from graphlib import TopologicalSorter
from html import escape
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
FIELDS = {'id', 'title', 'lane', 'group', 'surfaces', 'priority', 'engineeringPriority', 'urgency', 'status', 'start', 'finish', 'confidence', 'release', 'actual', 'scope', 'dependencies'}


def validate(model):
    keys = {'updated', 'begin', 'end', 'lanes', 'colors', 'outlook', 'cycles', 'milestones', 'markers', 'path', 'features'}
    if set(model) != keys:
        raise ValueError('Unexpected stakeholder model fields')
    if re.search(r'https?://|www\.|(?:^|/)Users/|[\w.+-]+@[\w.-]+\.\w+|\b[a-f0-9]{32}\b', json.dumps(model), re.IGNORECASE):
        raise ValueError('External identifier in stakeholder data')
    if len(model['lanes']) != len(model['colors']):
        raise ValueError('Every lane needs a colour')
    items = model['features']
    by_id = {row['id']: row for row in items}
    if len(by_id) != len(items):
        raise ValueError('Duplicate roadmap ID')
    for row in items:
        if set(row) != FIELDS or not re.fullmatch(r'[A-Z0-9-]+', row['id']):
            raise ValueError(f'Unexpected fields or ID: {row["id"]}')
        if row['lane'] not in model['lanes'] or not row['title'] or not row['group']:
            raise ValueError(f'Missing label: {row["id"]}')
        start, end = row['start'], row['finish']
        if bool(start) != bool(end) or (start and date.fromisoformat(start) > date.fromisoformat(end)):
            raise ValueError(f'Invalid range: {row["id"]}')
        for dep in row['dependencies']:
            if dep not in by_id:
                raise ValueError(f'Unknown predecessor: {dep}')
            prior = by_id[dep]['finish']
            if start and prior and prior > start:
                raise ValueError(f'Overlapping prerequisite: {dep} → {row["id"]}')
    tuple(TopologicalSorter({k: v['dependencies'] for k, v in by_id.items()}).static_order())


def safe_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def cards(entries):
    return ''.join('<article><small>'+escape(label)+'</small><h3>'+escape(title)+'</h3><p>'+escape(note)+'</p></article>'
                   for label, title, note in entries)


def page(model, archive='v1.5/index.html', private='', svg='jira-milestones.svg'):
    template = (SOURCE/'template.html').read_text()
    replacements = {
        'css': (SOURCE/'style.css').read_text(), 'js': (SOURCE/'timeline.js').read_text(),
        'cycles': cards(model['cycles']), 'outlook': cards(model['outlook']), 'milestones': cards(model['milestones']),
        'path': ''.join('<p>'+escape(s)+'</p>' for s in model['path']),
        'updated': escape(model['updated']), 'data': safe_json(model), 'private': private, 'svg': svg,
        'portfolio': f'<a href="{archive}">Portfolio archive ↗</a>' if archive else '',
        'archive': f'<a href="{archive}">Earlier project timelines</a>' if archive else '',
    }
    return re.sub(r'\{\{(\w+)\}\}', lambda m: replacements[m.group(1)], template)


def chart(model):
    begin, end = map(date.fromisoformat, (model['begin'], model['end']))
    days = (end-begin).days+1

    def position(d):
        return 410 + (d-begin).days/days*916

    def text_at(x, y, label, size=12):
        return f'<text x="{x:.1f}" y="{y}" font-size="{size}">{escape(label)}</text>'

    parts = [text_at(12,26,'HOLIEN milestones · SenditGo delivery roadmap',19)]
    y = 65
    for lane, color in zip(model['lanes'],model['colors']):
        items = [r for r in model['features'] if r['lane']==lane]
        parts.append(f'<rect x="0" y="{y-16}" width="1340" height="23" fill="#e8f1f7"/>')
        parts.append(text_at(12,y,lane,14))
        month = begin.replace(day=1)
        while month <= end:
            x = position(max(month, begin))
            parts.append(text_at(x+2,y,month.strftime('%b'),10))
            month = (month.replace(day=28)+timedelta(days=4)).replace(day=1)
        y += 26
        for row in items:
            title = row['title']
            short = title[:54]+'…' if len(title)>55 else title
            parts += [f'<a href="index.html#{row["id"]}"><title>{escape(title)}</title>',text_at(12,y,short)]
            if row['start'] and row['finish'] >= model['begin'] and row['start'] <= model['end']:
                left = position(max(begin,date.fromisoformat(row['start'])))
                right = position(min(end,date.fromisoformat(row['finish']))+timedelta(days=1))
                parts.append(f'<rect x="{left:.1f}" y="{y-9}" width="{max(2,right-left):.1f}" height="10" rx="3" fill="{color}"/>')
            else:
                parts.append(text_at(412,y,'Unscheduled' if not row['start'] else 'Outside planning window',10))
            parts.append('</a>')
            y += 20
        y += 16
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1340" height="{y}" role="img" '
            'aria-labelledby="chart-title" font-family="Arial,sans-serif" fill="#17374b">'
            '<title id="chart-title">SenditGo delivery roadmap</title><rect width="100%" height="100%" fill="white"/>'
            + ''.join(parts)+'</svg>\n')


def build():
    model = json.loads((SOURCE/'schedule.json').read_text())
    validate(model)
    svg = chart(model)
    for destination, prefix in ((ROOT,''),(ROOT/'v1.9','../')):
        destination.mkdir(exist_ok=True)
        (destination/'index.html').write_text(page(model, prefix+'v1.5/index.html'))
        (destination/'jira-milestones.svg').write_text(svg)


if __name__ == '__main__':
    build()
