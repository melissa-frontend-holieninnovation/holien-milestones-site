import copy
import json
import unittest
from graphlib import CycleError
from xml.etree import ElementTree

import build


class RoadmapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = json.loads((build.SOURCE / 'schedule.json').read_text())

    def test_published_bytes(self):
        build.validate(self.model)
        for root, prefix in [(build.ROOT, ''), (build.ROOT/'v1.10', '../')]:
            self.assertEqual((root/'index.html').read_text(), build.page(self.model, prefix+'v1.5/index.html'))
            self.assertEqual((root/'jira-milestones.svg').read_text(), build.chart(self.model))
            ElementTree.parse(root/'jira-milestones.svg')

    def test_rejects_duplicate_and_cycle(self):
        model = copy.deepcopy(self.model)
        first = model['features'][0]
        model['features'].append(first)
        with self.assertRaises(ValueError):
            build.validate(model)
        model['features'].pop()
        first.update(start='', finish='', dependencies=[first['id']])
        with self.assertRaises(CycleError):
            build.validate(model)

    def test_rejects_extra_fields_and_reversed_dates(self):
        model = copy.deepcopy(self.model)
        row = model['features'][0]
        row['extra'] = 'unexpected'
        with self.assertRaises(ValueError):
            build.validate(model)
        del row['extra']
        row.update(start='2027-02-01', finish='2027-01-01')
        with self.assertRaises(ValueError):
            build.validate(model)

    def test_rejects_impossible_dependency(self):
        model = copy.deepcopy(self.model)
        a, b = model['features'][:2]
        a.update(start='2027-01-02', finish='2027-01-05', dependencies=[])
        b.update(start='2027-01-01', finish='2027-01-03', dependencies=[a['id']])
        with self.assertRaises(ValueError):
            build.validate(model)

    def test_stakeholder_data_rejects_unknown_fields_and_urls(self):
        model = copy.deepcopy(self.model)
        model['sources'] = []
        with self.assertRaises(ValueError):
            build.validate(model)
        del model['sources']
        model['features'][0]['scope'] = 'See https://' + 'example.invalid/resource'
        with self.assertRaises(ValueError):
            build.validate(model)
