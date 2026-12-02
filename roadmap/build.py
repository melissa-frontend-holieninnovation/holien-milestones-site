"""Render stakeholder data into the root roadmap and its dated permalink."""
import json
import re
from datetime import date
from graphlib import TopologicalSorter
from html import escape
from pathlib import Path

from portfolio import render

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


def page(model, archive='v1.5/index.html', private='', svg='jira-milestones.svg', baseline=None):
    template = (SOURCE/'template.html').read_text()
    replacements = {
        'portfolio_chart': chart(model, baseline, inline=True),
        'css': (SOURCE/'style.css').read_text(), 'js': (SOURCE/'timeline.js').read_text(),
        'cycles': cards(model['cycles']), 'outlook': cards(model['outlook']), 'milestones': cards(model['milestones']),
        'path': ''.join('<p>'+escape(s)+'</p>' for s in model['path']),
        'updated': escape(model['updated']), 'data': safe_json(model), 'private': private, 'svg': svg,
        'portfolio': f'<a href="{archive}">Portfolio archive ↗</a>' if archive else '<a href="tickets.html">Private ticket register</a>',
        'archive': f'<a href="{archive}">Earlier project timelines</a>' if archive else '',
    }
    return re.sub(r'\{\{(\w+)\}\}', lambda m: replacements[m.group(1)], template)


def chart(model, baseline=None, *, inline=False):
    source = baseline or ROOT/'v1.5'/'jira-milestones.svg'
    return render(model, source, inline=inline)


def build():
    model = json.loads((SOURCE/'schedule.json').read_text())
    validate(model)
    svg = chart(model)
    for destination, prefix in ((ROOT,''),(ROOT/'v1.10','../')):
        destination.mkdir(exist_ok=True)
        (destination/'index.html').write_text(page(model, prefix+'v1.5/index.html'))
        (destination/'jira-milestones.svg').write_text(svg)


if __name__ == '__main__':
    build()
