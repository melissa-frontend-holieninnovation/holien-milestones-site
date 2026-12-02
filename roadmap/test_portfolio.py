import copy
import json
import unittest
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET

import portfolio

HERE = Path(__file__).resolve().parent


class PortfolioTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = json.loads((HERE / 'schedule.json').read_text())
        cls.svg_text = portfolio.render(cls.model, HERE / 'missing-legacy-snapshot.svg', inline=True)
        cls.svg = ET.fromstring(cls.svg_text)

    def test_current_scope_never_embeds_a_historical_snapshot(self):
        self.assertNotIn('portfolio-baseline', self.svg_text)
        self.assertNotIn('Snapshot · 3 Sep 2026', self.svg_text)
        self.assertNotIn('Today 3 Sep', self.svg_text)
        self.assertEqual([], self.svg.findall('.//{*}svg'))
        self.assertIn('SenditGo · Current roadmap', list(self.svg.itertext()))
        self.assertEqual(self.model['begin'], self.svg.get('data-begin'))
        self.assertEqual(self.model['end'], self.svg.get('data-end'))
        day_marker = self.svg.find(".//{*}g[@id='portfolio-today']")
        self.assertEqual(self.model['begin'], day_marker.get('data-origin'))

    def test_axis_and_clipping_follow_the_model_not_a_fixed_origin(self):
        model = copy.deepcopy(self.model)
        model['begin'], model['end'] = '2027-01-10', '2027-02-12'
        row = copy.deepcopy(model['features'][0])
        row.update(id='CURRENT-EDGE', title='Current edge work', status='Planned',
                   start='2027-01-09', finish='2027-01-12')
        model['features'] = [row]
        model['markers'] = []
        svg = ET.fromstring(portfolio.render(model, inline=True))
        bar = svg.find(".//{*}a[@data-feature-id='CURRENT-EDGE']/{*}rect")
        self.assertEqual(portfolio.AXIS_LEFT, int(bar.get('x')))
        self.assertEqual(3 * portfolio.DAY, int(bar.get('width')))
        span = (date.fromisoformat(model['end']) - date.fromisoformat(model['begin'])).days + 1
        self.assertEqual(portfolio.AXIS_LEFT + span * portfolio.DAY + 24, int(svg.get('width')))
        labels = list(svg.itertext())
        self.assertIn('Jan 2027', labels)
        self.assertIn('Feb 2027', labels)
        self.assertNotIn('Aug 2026', labels)
        self.assertNotIn('Sep 2026', labels)

    def test_history_is_not_reintroduced_as_current_work(self):
        model = copy.deepcopy(self.model)
        source = copy.deepcopy(model['features'][0])
        source.update(start=model['begin'], finish=model['begin'])
        model['features'] = []
        for status in ('Released', 'Resolved', 'Historical', 'Archived', 'Planned'):
            row = dict(source, id=status.upper(), status=status)
            model['features'].append(row)
        model['features'].append(dict(source, id='UNDATED', status='Awaiting decision', start='', finish=''))
        before = copy.deepcopy(model)
        svg = ET.fromstring(portfolio.render(model, inline=True))
        rendered = {a.get('data-feature-id') for a in svg.findall('.//{*}a[@data-feature-id]')}
        self.assertEqual({'PLANNED'}, rendered)
        self.assertEqual(before, model, 'Rendering must preserve every source record for the register')

    def test_links_lanes_and_painted_labels_are_valid_and_do_not_overlap(self):
        groups = self.svg.findall('.//{*}g[@data-portfolio-lane]')
        self.assertEqual(self.model['lanes'], [g.get('data-portfolio-lane') for g in groups])
        begin, end = date.fromisoformat(self.model['begin']), date.fromisoformat(self.model['end'])
        expected = {f['id'] for f in self.model['features']
                    if portfolio.current_dated(f, begin, end)}
        links = self.svg.findall('.//{*}a[@data-feature-id]')
        self.assertEqual(expected, {a.get('data-feature-id') for a in links})
        self.assertEqual(len(expected), len(links))
        for group in groups:
            tracks = {}
            for link in group.findall('{*}a[@data-feature-id]'):
                self.assertEqual(link.get('href'), '#' + link.get('data-feature-id'))
                self.assertEqual('0', link.get('tabindex'))
                self.assertTrue(link.findtext('{*}title'))
                bar = link.find('{*}rect')
                left = int(bar.get('x'))
                right = left + int(bar.get('width'))
                self.assertGreaterEqual(left, portfolio.AXIS_LEFT)
                extent_left, extent_right = int(link.get('data-extent-left')), int(link.get('data-extent-right'))
                self.assertLessEqual(extent_left, left)
                self.assertGreaterEqual(extent_right, right)
                texts = link.findall('{*}text')
                self.assertTrue(texts, 'Even a one-day bar must have a readable label')
                for text in texts:
                    text_left = int(text.get('x'))
                    text_right = text_left + int(text.get('textLength'))
                    self.assertGreaterEqual(text_left, extent_left)
                    self.assertLessEqual(text_right, extent_right)
                tracks.setdefault(bar.get('y'), []).append((extent_left, extent_right))
            for track in tracks.values():
                ordered = sorted(track)
                self.assertTrue(all(ordered[i-1][1] < ordered[i][0] for i in range(1, len(ordered))))

    def test_short_work_windows_keep_their_dates_and_have_readable_priority_labels(self):
        model = copy.deepcopy(self.model)
        source = copy.deepcopy(model['features'][0])
        source.update(id='AU-999', title='Confirm unallocated order assignment', status='Planned',
                      priority='P1', start=model['begin'], finish=model['begin'],
                      release='2026-12-11', planning={'queueRank': 3, 'resourcePool': 'Web maintenance'})
        model['features'] = [source]
        svg = ET.fromstring(portfolio.render(model, inline=True))
        link = svg.find(".//{*}a[@data-feature-id='AU-999']")
        bar = link.find('{*}rect')
        self.assertEqual(portfolio.DAY, int(bar.get('width')))
        text = ' '.join(t.text for t in link.findall('{*}text'))
        self.assertIn('#03 · P1', text)
        self.assertIn('Confirm unallocated order assignment', text)
        self.assertIn('Release candidate: 2026-12-11', link.get('aria-label'))
        self.assertGreater(int(link.get('data-extent-right')), int(bar.get('x')) + int(bar.get('width')))

    def test_source_reports_do_not_duplicate_their_scheduled_package(self):
        model = copy.deepcopy(self.model)
        source = copy.deepcopy(model['features'][0])
        source.update(id='AU-SOURCE', status='Planned', start=model['begin'], finish=model['begin'],
                      planning={'scheduledVia': 'QA-PACKAGE'})
        package = copy.deepcopy(source)
        package.update(id='QA-PACKAGE', planning={'scheduledVia': ''})
        model['features'] = [source, package]
        before = copy.deepcopy(model)
        svg = ET.fromstring(portfolio.render(model, inline=True))
        self.assertEqual({'QA-PACKAGE'}, {a.get('data-feature-id') for a in svg.findall('.//{*}a[@data-feature-id]')})
        self.assertEqual(before, model)

    def test_booked_work_and_unconfirmed_windows_are_visually_distinct(self):
        model = copy.deepcopy(self.model)
        source = copy.deepcopy(model['features'][0])
        source.update(status='Planned', start=model['begin'], finish=model['begin'], planning={})
        confidence_values = ['Booked', 'Confirmed', 'Actual', 'Reservation', 'Forecast', 'Target', 'TBD']
        model['features'] = [dict(source, id=c.upper(), confidence=c) for c in confidence_values]
        svg = ET.fromstring(portfolio.render(model, inline=True))
        for value in confidence_values:
            link = svg.find(f".//{{*}}a[@data-feature-id='{value.upper()}']")
            bar = link.find('{*}rect')
            self.assertEqual(value, link.get('data-confidence'))
            if value in ('Booked', 'Confirmed', 'Actual'):
                self.assertIsNone(bar.get('stroke-dasharray'))
                self.assertIsNone(bar.get('fill-opacity'))
            else:
                self.assertTrue(bar.get('stroke-dasharray'))
                self.assertLess(float(bar.get('fill-opacity')), 1)
        self.assertIn('End of a reserved test window does not imply completion.', list(svg.itertext()))

    def test_equal_priority_ties_use_reported_timestamp_instead_of_au_number(self):
        model = copy.deepcopy(self.model)
        source = copy.deepcopy(model['features'][0])
        source.update(status='Planned', priority='P1', start=model['begin'], finish=model['begin'])
        older = dict(source, id='AU-999', planning={'reportedAt': '2026-11-01T09:00:00+08:00'})
        newer = dict(source, id='AU-001', planning={'reportedAt': '2026-11-01T02:00:00Z'})
        missing = dict(source, id='AU-000', planning={})
        model['features'] = [newer, missing, older]
        svg = ET.fromstring(portfolio.render(model, inline=True))
        order = [a.get('data-feature-id') for a in svg.findall('.//{*}a[@data-feature-id]')]
        self.assertEqual(['AU-999', 'AU-001', 'AU-000'], order)

    def test_milestone_links_and_standalone_export_target_real_records(self):
        ids = {f['id'] for f in self.model['features']}
        expected_markers = [m for m in self.model['markers']
                            if self.model['begin'] <= m['day'] <= self.model['end']]
        markers = self.svg.findall('.//*[@data-marker-title]')
        self.assertEqual(len(expected_markers), len(markers))
        for marker in markers:
            self.assertTrue(marker.findtext('{*}title'))
            if marker.get('href'):
                target = marker.get('href').removeprefix('#')
                self.assertIn(target, ids)
                self.assertEqual(portfolio.MILESTONE_FEATURES[marker.get('data-marker-title')], target)
        standalone = ET.fromstring(portfolio.render(self.model))
        links = standalone.findall('.//{*}a')
        self.assertTrue(links)
        for link in links:
            self.assertTrue(link.get('href').startswith('index.html#'))
            self.assertIn(link.get('href').removeprefix('index.html#'), ids)


if __name__ == '__main__':
    unittest.main()
