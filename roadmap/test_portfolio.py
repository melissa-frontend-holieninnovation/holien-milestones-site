import json
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

import portfolio

HERE = Path(__file__).resolve().parent
BASELINE = HERE.parent / 'v1.5' / 'jira-milestones.svg'


class PortfolioTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = json.loads((HERE / 'schedule.json').read_text())
        cls.svg = ET.fromstring(portfolio.render(cls.model, BASELINE, inline=True))

    def test_historical_bars_retain_geometry_labels_and_stages(self):
        original = ET.parse(BASELINE)
        baseline = self.svg.find(".//{*}svg[@id='portfolio-baseline']")
        old = original.findall('.//{*}g[@data-tip]')
        new = baseline.findall('.//{*}g[@data-tip]')
        self.assertEqual(len(old), len(new))
        for before, after in zip(old, new):
            self.assertEqual(before.get('data-tip'), after.get('data-tip'))
            original_shapes = [(e.tag, e.attrib, e.text) for e in before]
            actual_shapes = [(e.tag, e.attrib, e.text) for e in after if not e.tag.endswith('title')]
            self.assertEqual(original_shapes, actual_shapes)
            self.assertIsNotNone(after.find('{*}title'))
        self.assertIn('Snapshot · 3 Sep 2026', list(baseline.itertext()))
        self.assertIn('As of ', self.svg.find(".//{*}g[@id='portfolio-today']/{*}text").text)

    def test_links_calendar_lanes_and_painted_labels(self):
        groups = self.svg.findall('.//{*}g[@data-portfolio-lane]')
        self.assertEqual(self.model['lanes'], [g.get('data-portfolio-lane') for g in groups])
        scope = self.svg.find(".//{*}g[@id='current-scope']")
        self.assertIn('Apr 2027', list(scope.itertext()))
        self.assertIn('May 2027', list(scope.itertext()))
        self.assertEqual(len(scope.findall('.//{*}polygon')), len(self.model['markers']))
        expected = {f['id'] for f in self.model['features'] if f['start'] and f['finish'] >= '2026-08-01'
                    and f['start'] <= self.model['end']}
        rendered = {a.get('data-feature-id') for a in scope.findall('.//{*}a[@data-feature-id]')}
        self.assertEqual(expected, rendered)
        for group in groups:
            tracks = {}
            for link in group.findall('{*}a[@data-feature-id]'):
                self.assertEqual(link.get('href'), '#' + link.get('data-feature-id'))
                self.assertTrue(link.findtext('{*}title'))
                bar = link.find('{*}rect')
                text = link.find('{*}text')
                left, right = int(bar.get('x')), int(bar.get('x')) + int(bar.get('width'))
                text_left = int(text.get('x'))
                footprint = (min(left, text_left), max(right, text_left + int(text.get('textLength'))))
                tracks.setdefault(bar.get('y'), []).append(footprint)
            for track in tracks.values():
                ordered = sorted(track)
                self.assertTrue(all(ordered[i-1][1] < ordered[i][0] for i in range(1,len(ordered))))

    def test_export_links_target_the_neighbouring_page(self):
        standalone = ET.fromstring(portfolio.render(self.model, BASELINE))
        links = standalone.findall('.//{*}a[@data-feature-id]')
        self.assertTrue(all(a.get('href') == 'index.html#' + a.get('data-feature-id') for a in links))


if __name__ == '__main__':
    unittest.main()
