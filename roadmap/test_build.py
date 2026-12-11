import copy
import json
import re
import unittest
from graphlib import CycleError
from xml.etree import ElementTree
import build

NEW_FORECASTS = {'APP-WAREHOUSE-RETURN': '2026-12-24', 'APP-SHIFT-SESSION': '2026-12-24', 'APP-ORDER-ELIGIBILITY': '2027-01-08', 'APP-SIGNOFF-RECOVERY': '2027-02-19', 'APP-MULTI-ORDER-REPORTING': '2027-04-16'}

class RoadmapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model=json.loads((build.SOURCE/'schedule.json').read_text())

    def test_published_bytes_match_the_single_source(self):
        build.validate(self.model)
        self.assertEqual((build.ROOT/'index.html').read_text(),build.page(self.model))
        self.assertEqual((build.ROOT/'jira-milestones.svg').read_text(),build.chart(self.model))
        ElementTree.parse(build.ROOT/'jira-milestones.svg')

    def test_owner_targets_and_forecasts_are_distinct(self):
        rows={r['id']:r for r in self.model['features']}
        expected={'WEB-SKIN-SWITCH':'2026-12-11','ASSIGN-DATE':'2026-12-11',
                  'FLEET-NOTIFICATIONS':'2026-12-11','ANALYTICS':'2026-12-11',
                  'WEB-SKIN-PAGES':'2026-12-24','OM-WORKFLOW':'2027-01-08',
                  'ORDER-PROOF':'2027-01-08','ORDER-CREATE':'2027-01-22',
                  'DISPATCH-PAIR':'2027-01-22','V2-RELEASE':'2027-04-30'}
        for ident,day in expected.items():
            self.assertEqual(day,rows[ident]['timeline']['targetRelease']['date'],ident)
        self.assertEqual('2027-04-30',rows['V2-RELEASE']['timeline']['release']['date'])

    def test_april_target_plan_keeps_forecast_and_marks_proposals(self):
        self.assertEqual('2027-04-30', next(m['day'] for m in self.model['markers'] if m['title']=='April completion target'))
        self.assertEqual('2027-04-30 · Completion target', next(c[0] for c in self.model['cycles'] if c[0].startswith('2027-04-30')))
        self.assertEqual(5, len([c for c in self.model['cycles'] if c[0].endswith(' · Proposed target')]))
        self.assertIn('Target delivery plan · December to April', build.page(self.model))
        self.assertIn('V2 completion target: 30 Apr 2027.', build.page(self.model))
        self.assertNotIn('May business target', build.chart(self.model))

    def test_all_active_v2_stage_dates_end_by_april(self):
        deadline = '2027-04-30'
        self.assertEqual(deadline, self.model['end'])
        for row in self.model['features']:
            timeline = row.get('timeline', {})
            if timeline.get('visibility') != 'active' or row['id'].startswith('SITE-'):
                continue
            for point in timeline.values():
                if isinstance(point, dict) and point.get('date'):
                    self.assertLessEqual(point['date'], deadline, row['id'])
            if timeline.get('release', {}).get('date'):
                if row['id'] in NEW_FORECASTS:
                    self.assertEqual(NEW_FORECASTS[row['id']], timeline['release']['date'])
                    self.assertEqual('Forecast', timeline['release']['confidence'])
                    self.assertEqual('2026-12-11' if row['id']=='APP-WAREHOUSE-RETURN' else '', timeline.get('targetRelease', {}).get('date', ''))
                    self.assertEqual('', row['actual'])
                else:
                    self.assertEqual(timeline['release']['date'], timeline['targetRelease']['date'])
                    self.assertEqual('Target', timeline['release']['confidence'])
        self.assertNotIn('2027-07-09', json.dumps(self.model))

    def test_fortnightly_calendar_keeps_the_december_exception(self):
        dates=build.delivery_dates(self.model)
        self.assertEqual('2026-12-11',dates[0].isoformat())
        self.assertEqual('2026-12-24',dates[1].isoformat())
        self.assertEqual('2027-04-30',dates[-1].isoformat())
        self.assertTrue(all(day.weekday()==4 for i,day in enumerate(dates) if i!=1))
        self.assertEqual([13,15]+[14]*(len(dates)-3),[(b-a).days for a,b in zip(dates,dates[1:])])
        model=copy.deepcopy(self.model);model['cycles'].pop(1)
        with self.assertRaisesRegex(ValueError,'every fortnightly window'):build.validate(model)

    def test_public_export_contains_only_generic_feature_schedule(self):
        self.assertEqual(44,len(self.model['features']))
        self.assertEqual(35,sum(r.get('timeline',{}).get('visibility')=='active' and not r['id'].startswith('SITE-') for r in self.model['features']))
        self.assertEqual(36,sum(r.get('timeline',{}).get('visibility')=='active' for r in self.model['features']))
        self.assertTrue(set(NEW_FORECASTS) <= {r['id'] for r in self.model['features']})
        for row in self.model['features']:
            self.assertTrue(set(row)<=build.FIELDS|{'timeline'})
            self.assertFalse(re.match(r'(AU|QA)-\d',row['id']))
            for key in ('planning','priority','engineeringPriority','urgency'):
                self.assertNotIn(key,row)
            self.assertEqual([],row.get('timeline',{}).get('relatedIds',[]))
        self.assertNotRegex(json.dumps(self.model),r'https?://|\b(?:Main|Web|API|ticket|report)\s*#[0-9]+|\bAU[ -]?[0-9]+\b|agent.days|resourcePool|queueRank')

    def test_website_live_and_parked_scope_distinct(self):
        rows={r['id']:r for r in self.model['features']}
        self.assertEqual('2026-12-02',rows['SITE-DEV']['actual'])
        launch=rows['SITE-LAUNCH']
        self.assertEqual('2026-12-03',launch['actual'])
        self.assertEqual('2026-12-03',launch['timeline']['release']['date'])
        self.assertEqual('Actual',launch['timeline']['release']['confidence'])
        self.assertEqual('2026-12-04',launch['timeline']['decisionReview']['date'])
        for ident in ('SITE-DEV','SITE-COPY','SITE-PRIVACY','SITE-ENQUIRY'):
            self.assertEqual('supporting',rows[ident]['timeline']['visibility'])
        for ident in ('SITE-DISCOVERY','SITE-TRACKING','SITE-PORTALS','SITE-CUSTOMER'):
            row=rows[ident]
            self.assertEqual('deferred',row['timeline']['visibility'])
            self.assertEqual('',row['release'])
            self.assertEqual('',row['start'])
            self.assertEqual('',row['actual'])
        for ident in ('SITE-TRACKING','SITE-PORTALS','SITE-CUSTOMER'):
            self.assertEqual('Parked',rows[ident]['status'])

    def test_validation_rejects_fabricated_readiness_and_reversed_dates(self):
        model=copy.deepcopy(self.model);row=next(r for r in model['features'] if r['id']=='OM-WORKFLOW')
        row['timeline']['apiReady']={'date':'','confidence':'Actual','note':'No date'}
        with self.assertRaisesRegex(ValueError,'needs a date'):build.validate(model)
        row['timeline']['apiReady']={'date':'','confidence':'TBD','note':'Open'}
        row['timeline']['testingFinish']['date']='2027-08-01'
        with self.assertRaisesRegex(ValueError,'Reversed feature stage'):build.validate(model)

    def test_unknown_api_and_earlier_target_remain_valid(self):
        row=next(r for r in self.model['features'] if r['id']=='OM-WORKFLOW')
        self.assertEqual('',row['timeline']['apiReady']['date'])
        self.assertEqual('TBD',row['timeline']['apiReady']['confidence'])
        self.assertTrue(row['timeline']['apiNeededBy']['date'])
        self.assertEqual(row['timeline']['targetRelease']['date'],row['timeline']['release']['date'])
        build.validate(self.model)

    def test_old_versions_are_archived_and_redirects_stay_lightweight(self):
        self.assertIn('archive/index.html',(build.ROOT/'index.html').read_text())
        for version in ['v1.2','v1.3','v1.4','v1.5','v1.6','v1.7','v1.8','v1.9','v1.10','v3']:
            self.assertTrue((build.ROOT/'archive'/version/'index.html').is_file())
            alias=(build.ROOT/version/'index.html').read_text()
            self.assertIn('http-equiv="refresh"',alias)
            self.assertNotIn('id="data"',alias)

    def test_duplicate_cycle_and_private_fields_are_rejected(self):
        model=copy.deepcopy(self.model);model['features'].append(model['features'][0])
        with self.assertRaises(ValueError):build.validate(model)
        model['features'].pop();model['features'][0]['dependencies']=[model['features'][0]['id']]
        with self.assertRaises(CycleError):build.validate(model)
        model=copy.deepcopy(self.model);model['features'][0]['planning']={'queueRank':1}
        with self.assertRaises(ValueError):build.validate(model)
        model=copy.deepcopy(self.model);model['features'][0]['scope']='https://example.invalid/private'
        with self.assertRaises(ValueError):build.validate(model)
        model=copy.deepcopy(self.model);model['features'][0]['timeline']['start']['sourceUrl']='private'
        with self.assertRaisesRegex(ValueError,'Invalid timeline checkpoint'):build.validate(model)

if __name__=='__main__':unittest.main()
