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
        self.assertEqual((build.ROOT/'index.html').read_text(), build.page(self.model))
        self.assertEqual((build.ROOT/'jira-milestones.svg').read_text(), build.chart(self.model))
        ElementTree.parse(build.ROOT/'jira-milestones.svg')

    def test_current_scope_and_review_sequence(self):
        rows = {r['id']: r for r in self.model['features']}
        self.assertLess(rows['WEB-UT']['finish'], rows['APP-IA']['start'])
        self.assertEqual(rows['APP-IA']['dependencies'], ['WEB-UT'])
        self.assertEqual(rows['APP-UT']['start'], '')
        self.assertEqual(rows['APP-UT']['finish'], '')
        self.assertEqual(rows['APP-REWARDS']['start'], '')
        self.assertIn('Deferred', rows['APP-REWARDS']['scope'])
        self.assertIn('scope decision', rows['APP-REDISTRIBUTION']['title'])
        self.assertEqual(rows['APP-REDISTRIBUTION']['planning']['scheduledVia'], 'APP-IA')
        self.assertNotIn('DEC-DEFINITION', rows['ORDER-PROOF']['dependencies'])

    def test_delivery_calendar_preserves_every_fortnight(self):
        dates = build.delivery_dates(self.model)
        self.assertEqual('2026-12-11', dates[0].isoformat())
        self.assertEqual('2027-05-28', dates[-1].isoformat())
        self.assertEqual(13, len(dates))
        self.assertEqual('2026-12-24', dates[1].isoformat())
        self.assertTrue(all(day.weekday() == 4 for i,day in enumerate(dates) if i != 1))
        self.assertEqual([13,15]+[14]*10, [(b-a).days for a,b in zip(dates, dates[1:])])
        self.assertNotIn('2027-05-31', [row[0][:10] for row in self.model['cycles']])
        rows = {row['id']: row for row in self.model['features']}
        self.assertEqual('2026-12-24', rows['HOLIDAY-CYCLE']['release'])
        self.assertTrue(rows['V1-OM-RETEST']['release'].startswith('2027-01-08'))
        self.assertEqual('', rows['AU-12']['release'])
        self.assertEqual('', rows['AU-135']['release'])
        model = copy.deepcopy(self.model)
        model['cycles'].pop(1)
        with self.assertRaisesRegex(ValueError, 'every fortnightly window'):
            build.validate(model)

    def test_current_bookings_do_not_claim_all_au_acceptance(self):
        rows = {r['id']: r for r in self.model['features']}
        self.assertEqual('Booked', rows['QA-AU-GAPS']['confidence'])
        self.assertEqual('QA-AU-GAPS', rows['AU-92']['planning']['scheduledVia'])
        self.assertEqual('QA-AU-GAPS', rows['AU-83']['planning']['scheduledVia'])
        self.assertEqual('AM', rows['QA-AU-GAPS']['planning']['endSession'])
        self.assertEqual('PM', rows['QA-GA4']['planning']['startSession'])
        self.assertEqual('Reservation', rows['V1-OM-RETEST']['confidence'])
        self.assertGreater(rows['V1-OM-RETEST']['start'], rows['DEC-RC']['finish'])
        self.assertEqual('', rows['QA-REGRESSION']['start'])
        self.assertEqual('P2', rows['AU-160']['urgency'])
        self.assertEqual('P0', rows['AU-142']['engineeringPriority'])

    def test_shared_capacity_and_unallocated_scope_are_honest(self):
        rows = {r['id']: r for r in self.model['features']}
        for id in ('APP-CORE', 'APP-PROOF', 'APP-TUTORIAL', 'V2-INTEGRATION', 'V2-UAT', 'WEB-LIST-SORT'):
            self.assertEqual('', rows[id]['start'], id)
        self.assertEqual('', rows['WEB-SKIN-PARITY']['finish'])
        self.assertTrue(rows['WEB-SKIN-PARITY']['release'].startswith('2026-12-24'))
        self.assertTrue(rows['OM-WORKFLOW']['release'].startswith('2027-01-08'))
        self.assertEqual('', rows['OM-WORKFLOW']['start'])
        self.assertIn('OM-V2-ACCEPT', rows['ROUTE-ROSTER']['dependencies'])
        for id in ('ORDER-CASH-DECISION','ORDER-SAMPLE-DECISION','ORDER-SKU-DECISION'):
            self.assertEqual('', rows[id]['start'])
            self.assertEqual('Decision', rows[id]['planning']['workType'])
        model = copy.deepcopy(self.model)
        by_id = {r['id']: r for r in model['features']}
        by_id['AU-135']['start'] = '2026-12-15'
        with self.assertRaisesRegex(ValueError, 'Double-booked'):
            build.validate(model)

    def test_older_versions_are_archived_not_parallel_live_plans(self):
        active = (build.ROOT/'index.html').read_text()
        self.assertIn('archive/index.html', active)
        self.assertNotIn('snapshot-jump', active)
        for version in ['v1.2','v1.3','v1.4','v1.5','v1.6','v1.7','v1.8','v1.9','v1.10','v3']:
            self.assertTrue((build.ROOT/'archive'/version/'index.html').is_file())
            alias = (build.ROOT/version/'index.html').read_text()
            self.assertIn('http-equiv="refresh"', alias)
            self.assertNotIn('id="data"', alias)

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
