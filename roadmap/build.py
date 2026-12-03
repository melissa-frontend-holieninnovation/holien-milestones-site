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
FIELDS = {'id', 'title', 'lane', 'group', 'surfaces', 'status', 'start', 'finish', 'confidence', 'release', 'actual', 'scope', 'dependencies'}
TIMELINE_POINTS = {'start', 'decisionReview', 'designReady', 'apiReady', 'apiNeededBy', 'implementationStart', 'webAppReady', 'testingFinish', 'release', 'targetRelease'}
TIMELINE_CONFIDENCE = {'Actual', 'Confirmed', 'Target', 'Forecast', 'TBD', 'Not required'}


def validate_timeline(row, by_id):
    timeline = row.get('timeline')
    if timeline is None:
        return
    if not isinstance(timeline, dict) or set(timeline) - (TIMELINE_POINTS | {'visibility', 'relatedIds', 'note'}):
        raise ValueError(f'Unexpected feature timeline fields: {row["id"]}')
    if timeline.get('visibility') not in {'active', 'history', 'deferred', 'supporting'}:
        raise ValueError(f'Invalid timeline visibility: {row["id"]}')
    if not isinstance(timeline.get('note', ''), str) or not isinstance(timeline.get('relatedIds', []), list):
        raise ValueError(f'Invalid timeline evidence: {row["id"]}')
    for linked in timeline.get('relatedIds', []):
        if linked not in by_id:
            raise ValueError(f'Unknown timeline evidence: {row["id"]} → {linked}')
    for key in TIMELINE_POINTS & set(timeline):
        point = timeline[key]
        if not isinstance(point, dict) or set(point) != {'date', 'confidence', 'note'}:
            raise ValueError(f'Invalid timeline checkpoint: {row["id"]}.{key}')
        if point['confidence'] not in TIMELINE_CONFIDENCE or not isinstance(point['note'], str) or not isinstance(point['date'], str):
            raise ValueError(f'Invalid timeline confidence: {row["id"]}.{key}')
        if not point['date'] and point['confidence'] in {'Actual', 'Confirmed'}:
            raise ValueError(f'Evidenced checkpoint needs a date: {row["id"]}.{key}')
        if point['date']:
            date.fromisoformat(point['date'])
            if point['confidence'] in {'TBD', 'Not required'}:
                raise ValueError(f'Undated confidence has a date: {row["id"]}.{key}')
    # Design and API may proceed in parallel, or reuse an already-ready API.
    # The owner target is intentionally allowed to precede a later forecast.
    for earlier, later in [('start', 'release'), ('implementationStart', 'webAppReady'),
                           ('webAppReady', 'testingFinish'), ('testingFinish', 'release')]:
        a, b = timeline.get(earlier, {}).get('date'), timeline.get(later, {}).get('date')
        if a and b and a > b:
            raise ValueError(f'Reversed feature stage: {row["id"]} {earlier} → {later}')


def delivery_dates(model):
    day = date.fromisoformat(model['delivery']['next'])
    end = date.fromisoformat(model['end'])
    dates = []
    while day <= end:
        dates.append(date.fromisoformat(model['delivery']['exceptions'].get(day.isoformat(), day.isoformat())))
        day += timedelta(days=model['delivery']['cadenceDays'])
    return dates


def validate(model):
    # The public export permits generic feature dates, never internal intake or resource fields.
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
        if not FIELDS <= set(row) <= FIELDS | {'timeline'} or not re.fullmatch(r'[A-Z0-9-]+', row['id']):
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
            if start and prior and prior > start and not row.get('timeline') and not by_id[dep].get('timeline'):
                raise ValueError(f'Overlapping prerequisite: {dep} → {row["id"]}')
        validate_timeline(row, by_id)
    tuple(TopologicalSorter({k: v['dependencies'] for k, v in by_id.items()}).static_order())


def safe_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def cards(entries):
    return ''.join('<article><small>'+escape(label)+'</small><h3>'+escape(title)+'</h3><p>'+escape(note)+'</p></article>'
                   for label, title, note in entries)


def page(model, archive='archive/index.html', private='', svg='jira-milestones.svg', baseline=None):
    template = (SOURCE/'template.html').read_text()
    dates = delivery_dates(model)
    final = next((row.get('timeline', {}) for row in model['features'] if row['id'] == 'V2-RELEASE'), {})
    forecast, target = final.get('release', {}).get('date'), final.get('targetRelease', {}).get('date')
    forecast_summary = ''
    if forecast:
        forecast_summary = 'Full identified V2 scope: conditional base forecast '+date.fromisoformat(forecast).strftime('%-d %b %Y')+'.'
        if target and target != forecast:
            forecast_summary += ' The '+date.fromisoformat(target).strftime('%-d %b %Y')+' business target is unchanged.'
    replacements = {
        'portfolio_chart': chart(model, baseline, inline=True),
        'css': (SOURCE/'style.css').read_text(), 'js': (SOURCE/'timeline.js').read_text(), 'locale': (SOURCE/'locale.js').read_text(),
        'cycles': cards(model['cycles']), 'outlook': cards(model['outlook']), 'milestones': cards(model['milestones']),
        'path': ''.join('<p>'+escape(s)+'</p>' for s in model['path']),
        'updated': escape(model['updated']), 'data': safe_json(model), 'private': private, 'svg': svg,
        'next_delivery_iso': dates[0].isoformat(),
        'next_delivery': dates[0].strftime('%a, %d %b %Y'),
        'following_deliveries': ' · '.join(day.strftime('%d %b') for day in dates[1:4]),
        'next_delivery_scope': escape(model['cycles'][0][1]),
        'forecast_summary': escape(forecast_summary),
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
