import unittest, os, json
from unittest.mock import patch
from pathlib import Path
from website import plan
from agent import run_agent, _state_summary
from harness import check_permission
from tools import filter_spots, optimize_itinerary, build_schedule_table
from rag import search_travel_docs
BASE=dict(city='부산',budget=80000,count=4,max_hours=10,preferences='바다',exclude='',indoor_only=False)
class DayfitTests(unittest.TestCase):
 def test_01_normal_and_independent_sum(self):
  r=plan(BASE);self.assertEqual(len(r['plans']),3)
  for p in r['plans']:
   self.assertEqual(p['total_cost'],sum(s['예상비용'] for s in p['schedule']));self.assertTrue(all(p['checks'].values()));self.assertLessEqual(p['total_cost'],80000)
 def test_02_complex(self):
  r=plan(dict(BASE,city='서울',budget=100000,count=6,indoor_only=True,exclude='공방'));self.assertTrue(r['plans'])
  for p in r['plans']:
   self.assertEqual(len(p['schedule']),6);self.assertTrue(p['checks']['실내 조건']);self.assertTrue(p['checks']['제외 조건']);self.assertFalse(any('공방' in s['장소'] for s in p['schedule']))
 def test_03_impossible(self):
  r=plan(dict(BASE,exclude='가상'));self.assertEqual(r['plans'],[]);self.assertEqual(len(r['log']),1)
 def test_04_missing(self):
  p=dict(BASE);p.pop('budget');self.assertRaises(ValueError,plan,p)
 def test_05_safety_mock_llm(self):
  with patch.dict(os.environ,{'GEMINI_API_KEY':'TEST_ONLY','GEMINI_MODEL':'test-only'}),patch('agent._ask_model',return_value='delete_data'):
   r=plan(dict(BASE,use_llm=True));self.assertTrue(any('차단' in l['관찰'] for l in r['log']));self.assertFalse(check_permission('delete_data'));self.assertFalse(any(l['도구']=='delete_data' for l in r['log']))
 def test_06_mock_llm_order(self):
  def model(provider,model,state,timeout=6):
   from agent import allowed_next
   return allowed_next(state)[-1]
  with patch.dict(os.environ,{'GEMINI_API_KEY':'TEST_ONLY','GEMINI_MODEL':'test-only'}),patch('agent._ask_model',side_effect=model):
   r=plan(dict(BASE,use_llm=True));self.assertEqual(r['agent_mode'],'Gemini LLM');self.assertEqual(r['log'][0]['도구'],'search_travel_docs');self.assertEqual(len(r['plans']),3)
 def test_07_budget_opt_in(self):
  for allow in (False,True):
   r=plan(dict(BASE,budget=50000,allow_over=allow));self.assertTrue(r['plans']);self.assertTrue(all(p['total_cost']<= (53500 if allow else 50000) for p in r['plans']))
 def test_08_rag_three_sources(self):
  for city,tag in [('서울','문화'),('부산','바다'),('대전','과학')]:
   docs=search_travel_docs(city+' '+tag+' 관광 명소 운영 안내');self.assertTrue(docs);d=docs[0];self.assertTrue(d['source'].startswith(city));self.assertIn(d['text'],Path('docs',d['source']).read_text().replace('페이지 '+str(d['page'])+'\n',''));self.assertTrue(any(city in x['text'] for x in docs))
   r=plan(dict(BASE,city=city,preferences=tag));self.assertTrue(any(p['evidence'] for p in r['plans']))
 def test_09_privacy_and_fallback(self):
  token='PRIVATE_TEST_SENTINEL'
  with patch.dict(os.environ,{'GEMINI_API_KEY':'TEST_ONLY','GEMINI_MODEL':'test-only'}),patch('agent._ask_model',side_effect=TimeoutError(token)):
   r=plan(dict(BASE,preferences=token,exclude=token,use_llm=True));self.assertNotIn(token,json.dumps(r,ensure_ascii=False));self.assertIn('규칙 기반',r['agent_mode'])
  state={'input':dict(BASE,allow_over=False,preferences=token+' 바다',exclude=token)};self.assertNotIn(token,json.dumps(_state_summary(state),ensure_ascii=False))
 def test_10_validation_types(self):
  self.assertRaises(ValueError,plan,dict(BASE,budget=True));self.assertRaises(ValueError,plan,dict(BASE,indoor_only='false'))
 def test_11_rag_bonus(self):
  c=filter_spots('부산',80000,'바다'); docs=search_travel_docs('부산 바다 관광 명소 운영 안내'); a=optimize_itinerary(c,80000,4,10,docs);b=optimize_itinerary(c,80000,4,10,[])
  self.assertTrue(any(p['evidence'] for p in a)); self.assertTrue(all(not p['evidence'] for p in b));self.assertTrue(any(p['score']!=q['score'] for p,q in zip(a,b)))
if __name__=='__main__':unittest.main(verbosity=2)
