import copy
import json
import unittest
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET

import portfolio

HERE = Path(__file__).resolve().parent


def point(day='', confidence='Forecast', note='Conditional planning date'):
    return {'date': day, 'confidence': confidence, 'note': note}


class PortfolioTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = json.loads((HERE / 'schedule.json').read_text())
        cls.svg_text = portfolio.render(cls.model, inline=True)
        cls.svg = ET.fromstring(cls.svg_text)

    def example(self):
        model = copy.deepcopy(self.model)
        row = copy.deepcopy(next(r for r in model['features'] if r['id']=='WEB-SKIN-CORE'))
        row.update(id='EXAMPLE', title='Reusable feature controls', status='In progress', dependencies=[], planning={})
        row['timeline'] = {'visibility':'active','relatedIds':[],'note':'Unbooked conditional forecast',
            'start':point('2026-12-03'), 'designReady':point('2026-12-04'),
            'apiReady':point('', 'TBD', 'API decision is still open'),
            'apiNeededBy':point('2026-12-07'), 'implementationStart':point('2026-12-08'),
            'webAppReady':point('2026-12-16'), 'testingFinish':point('2026-12-18'),
            'release':point('2027-01-08'), 'targetRelease':point('2026-12-24','Confirmed')}
        model['features']=[row]; model['markers']=[]
        model['begin'],model['end']='2026-12-01','2027-05-31'
        return model,row

    def test_one_active_feature_per_row_and_model_is_not_mutated(self):
        before=copy.deepcopy(self.model)
        portfolio.render(self.model)
        self.assertEqual(before,self.model)
        links=self.svg.findall('.//{*}a[@data-feature-id]')
        expected={r['id'] for r in self.model['features'] if r.get('timeline',{}).get('visibility')=='active'}
        self.assertEqual(expected,{a.get('data-feature-id') for a in links})
        self.assertEqual(len(expected),len(links))
        for old in ('QA-AU-GAPS','QA-RETEST','QA-IOS-GA4','V1-OM-RETEST','V2-UAT'):
            self.assertNotIn(old,expected)
        self.assertIn('ANALYTICS',expected)
        self.assertNotIn('portfolio-baseline',self.svg_text)
        self.assertEqual([],self.svg.findall('.//{*}svg'))

    def test_stage_positions_are_dates_not_label_lengths(self):
        model,row=self.example();svg=ET.fromstring(portfolio.render(model,inline=True))
        link=svg.find(".//{*}a[@data-feature-id='EXAMPLE']")
        segment=link.find(".//{*}rect[@data-stage-segment='webAppReady']")
        self.assertEqual(8*portfolio.DAY,int(segment.get('width')))
        self.assertTrue(segment.get('stroke-dasharray'))
        self.assertEqual('2026-12-03',link.get('data-start'))
        self.assertEqual('2027-01-08',link.get('data-finish'))
        text=' '.join(link.itertext())
        for expected in ('Reusable feature controls','03 Dec 2026','08 Jan 2027','Target 24 Dec 2026'):
            self.assertIn(expected,text)
        self.assertIn('Provisional stage dates; release approval remains required.',text)

    def test_unknown_api_ready_and_required_by_are_distinct(self):
        model,row=self.example();svg=ET.fromstring(portfolio.render(model,inline=True))
        link=svg.find(".//{*}a[@data-feature-id='EXAMPLE']")
        self.assertIsNone(link.find(".//*[@data-stage-key='apiReady']"))
        due=link.find(".//*[@data-stage-key='apiNeededBy']")
        self.assertEqual('2026-12-07',due.get('data-day'))
        self.assertIsNone(link.find(".//*[@data-stage-segment='apiReady']"))
        self.assertIn('API due',' '.join(link.itertext()))

    def test_target_remains_visible_when_forecast_differs_and_deduplicates_when_equal(self):
        model,row=self.example();svg=ET.fromstring(portfolio.render(model,inline=True))
        self.assertIsNotNone(svg.find(".//*[@data-stage-key='targetRelease']"))
        self.assertIsNotNone(svg.find(".//*[@data-stage-key='release']"))
        row['timeline']['targetRelease']['date']='2027-01-08'
        svg=ET.fromstring(portfolio.render(model,inline=True))
        self.assertIsNone(svg.find(".//*[@data-stage-key='targetRelease']"))
        self.assertIsNotNone(svg.find(".//*[@data-stage-key='release']"))

    def test_domain_expands_for_forecasts_without_changing_owner_target(self):
        model,row=self.example()
        row['timeline']['release']['date']='2027-07-09'
        row['timeline']['start']['date']='2026-11-30'
        svg=ET.fromstring(portfolio.render(model,inline=True))
        self.assertEqual('2026-11-30',svg.get('data-begin'))
        self.assertEqual('2027-07-09',svg.get('data-end'))
        span=(date(2027,7,9)-date(2026,11,30)).days+1
        self.assertEqual(portfolio.AXIS_LEFT+span*portfolio.DAY+24,int(svg.get('width')))
        self.assertEqual('2026-12-24',row['timeline']['targetRelease']['date'])
        self.assertIn('Jul 2027',list(svg.itertext()))

    def test_undated_active_feature_keeps_a_row_without_a_fabricated_bar(self):
        model,row=self.example()
        row['timeline']={'visibility':'active','relatedIds':[],'note':'Awaiting decision'}
        svg=ET.fromstring(portfolio.render(model,inline=True))
        link=svg.find(".//{*}a[@data-feature-id='EXAMPLE']")
        self.assertIsNotNone(link)
        self.assertEqual([],link.findall(".//*[@data-stage-segment]"))
        self.assertEqual('',link.get('data-start'))
        self.assertEqual('',link.get('data-finish'))
        self.assertIn('Not dated',' '.join(link.itertext()))

    def test_website_publication_preserves_actual_and_review_dates(self):
        link=self.svg.find(".//{*}a[@data-feature-id='SITE-LAUNCH']")
        self.assertEqual('',link.get('data-start'))
        self.assertEqual('2026-12-03',link.get('data-finish'))
        self.assertEqual('2026-12-04',link.find(".//*[@data-stage-key='decisionReview']").get('data-day'))
        self.assertEqual('2026-12-03',link.find(".//*[@data-stage-key='release']").get('data-day'))
        self.assertEqual([],link.findall('.//{*}rect[@data-stage-segment]'))
        for ident in ('SITE-DEV','SITE-COPY','SITE-PRIVACY','SITE-ENQUIRY','SITE-DISCOVERY','SITE-TRACKING','SITE-PORTALS','SITE-CUSTOMER'):
            self.assertIsNone(self.svg.find(f".//{{*}}a[@data-feature-id='{ident}']"))

    def test_feature_order_uses_stage_start_and_stable_id(self):
        model,row=self.example()
        first=copy.deepcopy(row);first.update(id='FIRST')
        second=copy.deepcopy(row);second.update(id='SECOND')
        second['timeline']['start']['date']='2026-12-04'
        model['features']=[second,first]
        svg=ET.fromstring(portfolio.render(model,inline=True))
        self.assertEqual(['FIRST','SECOND'],[a.get('data-feature-id') for a in svg.findall('.//{*}a[@data-feature-id]')])

    def test_shared_evidence_and_export_links_resolve_to_existing_records(self):
        ids={r['id'] for r in self.model['features']}
        for row in self.model['features']:
            self.assertTrue(set(row.get('timeline',{}).get('relatedIds',[]))<=ids)
        standalone=ET.fromstring(portfolio.render(self.model))
        for link in standalone.findall('.//{*}a'):
            self.assertTrue(link.get('href').startswith('index.html#'))
            self.assertIn(link.get('href').removeprefix('index.html#'),ids)
        for marker in self.svg.findall('.//*[@data-marker-title]'):
            self.assertTrue(marker.findtext('{*}title'))



if __name__=='__main__':
    unittest.main()
