"""Render the single current roadmap; historical snapshots stay in archive/."""
import json
import re
from datetime import date, timedelta
from graphlib import TopologicalSorter
from html import escape
from pathlib import Path

from portfolio import render

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
FIELDS = {'id', 'title', 'lane', 'group', 'surfaces', 'priority', 'engineeringPriority', 'urgency', 'status', 'start', 'finish', 'confidence', 'release', 'actual', 'scope', 'dependencies'}
PLAN_FIELDS = {'queueRank', 'resourcePool', 'workType', 'estimateBasis', 'readiness', 'scheduledVia', 'reportedAt', 'checkpoint', 'startSession', 'endSession', 'capacityUnits'}


def delivery_dates(model):
    day = date.fromisoformat(model['delivery']['next'])
    end = date.fromisoformat(model['end'])
    dates = []
    while day <= end:
        dates.append(date.fromisoformat(model['delivery']['exceptions'].get(day.isoformat(), day.isoformat())))
        day += timedelta(days=model['delivery']['cadenceDays'])
    return dates


def validate(model):
    keys = {'updated', 'begin', 'end', 'delivery', 'lanes', 'colors', 'outlook', 'cycles', 'milestones', 'markers', 'path', 'features'}
    if set(model) != keys:
        raise ValueError('Unexpected stakeholder model fields')
    if re.search(r'https?://|www\.|(?:^|/)Users/|[\w.+-]+@[\w.-]+\.\w+|\b[a-f0-9]{32}\b', json.dumps(model), re.IGNORECASE):
        raise ValueError('External identifier in stakeholder data')
    if len(model['lanes']) != len(model['colors']):
        raise ValueError('Every lane needs a colour')
    delivery = model['delivery']
    if set(delivery) != {'next', 'cadenceDays', 'exceptions'} or delivery['cadenceDays'] != 14:
        raise ValueError('Delivery cadence must be every 14 days')
    expected = [day.isoformat() for day in delivery_dates(model)]
    if expected != sorted(set(expected)):
        raise ValueError('Delivery exceptions must preserve distinct ordered windows')
    if not expected or [cycle[0][:10] for cycle in model['cycles']] != expected:
        raise ValueError('Delivery calendar must contain every fortnightly window')
    items = model['features']
    by_id = {row['id']: row for row in items}
    if len(by_id) != len(items):
        raise ValueError('Duplicate roadmap ID')
    for row in items:
        if not FIELDS <= set(row) <= FIELDS | {'planning'} or not re.fullmatch(r'[A-Z0-9-]+', row['id']):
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
        plan = row.get('planning', {})
        if plan and set(plan) != PLAN_FIELDS:
            raise ValueError(f'Unexpected planning fields: {row["id"]}')
        if plan:
            if plan['queueRank'] is not None and (not isinstance(plan['queueRank'], int) or plan['queueRank'] < 1):
                raise ValueError(f'Invalid queue position: {row["id"]}')
            if plan['scheduledVia'] and plan['scheduledVia'] not in by_id:
                raise ValueError(f'Unknown shared package: {row["id"]}')
            if plan['startSession'] not in ('AM', 'PM') or plan['endSession'] not in ('AM', 'PM'):
                raise ValueError(f'Invalid work session: {row["id"]}')
            if plan['capacityUnits'] not in (0, 1):
                raise ValueError(f'Invalid concurrent-stream allocation: {row["id"]}')
            if plan['checkpoint']:
                date.fromisoformat(plan['checkpoint'])
    tuple(TopologicalSorter({k: v['dependencies'] for k, v in by_id.items()}).static_order())
    tuple(TopologicalSorter({k: [v['planning']['scheduledVia']] if v.get('planning', {}).get('scheduledVia') else [] for k, v in by_id.items()}).static_order())
    # A stream is a capacity reservation, not another person or a duration estimate.
    # Half-day precision preserves the actual Web handover on 7 December.
    pools = {}
    for row in items:
        plan = row.get('planning', {})
        if not row['start'] or not plan.get('capacityUnits') or plan.get('scheduledVia'):
            continue
        begin = date.fromisoformat(row['start']).toordinal() * 2 + (plan['startSession'] == 'PM')
        end = date.fromisoformat(row['finish']).toordinal() * 2 + (1 if plan['endSession'] == 'AM' else 2)
        if end <= begin or not plan['resourcePool']:
            raise ValueError(f'Invalid reserved capacity: {row["id"]}')
        pools.setdefault(plan['resourcePool'], []).append((begin, end, row['id']))
    for pool, windows in pools.items():
        ordered = sorted(windows)
        for previous, current in zip(ordered, ordered[1:]):
            if previous[1] > current[0]:
                raise ValueError(f'Double-booked {pool}: {previous[2]} / {current[2]}')


def safe_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def cards(entries):
    return ''.join('<article><small>'+escape(label)+'</small><h3>'+escape(title)+'</h3><p>'+escape(note)+'</p></article>'
                   for label, title, note in entries)


def page(model, archive='archive/index.html', private='', svg='jira-milestones.svg', baseline=None):
    template = (SOURCE/'template.html').read_text()
    dates = delivery_dates(model)
    replacements = {
        'portfolio_chart': chart(model, baseline, inline=True),
        'css': (SOURCE/'style.css').read_text(), 'js': (SOURCE/'timeline.js').read_text(),
        'cycles': cards(model['cycles']), 'outlook': cards(model['outlook']), 'milestones': cards(model['milestones']),
        'path': ''.join('<p>'+escape(s)+'</p>' for s in model['path']),
        'updated': escape(model['updated']), 'data': safe_json(model), 'private': private, 'svg': svg,
        'next_delivery_iso': dates[0].isoformat(),
        'next_delivery': dates[0].strftime('%a, %d %b %Y'),
        'following_deliveries': ' · '.join(day.strftime('%d %b') for day in dates[1:4]),
        'next_delivery_scope': escape(model['cycles'][0][1]),
        'following_delivery_scopes': ''.join('<p><b>'+day.strftime('%d %b')+'</b> — '+escape(cycle[1])+'</p>' for day, cycle in zip(dates[1:4], model['cycles'][1:4])),
        'portfolio': '' if archive else '<a href="tickets.html">Private ticket register</a>',
        'archive': f'<a href="{archive}">Archived roadmaps</a>' if archive else '',
    }
    return re.sub(r'\{\{(\w+)\}\}', lambda m: replacements[m.group(1)], template)


def chart(model, baseline=None, *, inline=False):
    return render(model, baseline, inline=inline)


def build():
    model = json.loads((SOURCE/'schedule.json').read_text())
    validate(model)
    svg = chart(model)
    (ROOT/'index.html').write_text(page(model))
    (ROOT/'jira-milestones.svg').write_text(svg)


if __name__ == '__main__':
    build()
