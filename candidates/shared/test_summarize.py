import unittest, json
from summarize import summarize
class Test(unittest.TestCase):
    def test_mixed(self):
        inp=['prefix {"source":"zh-hans.aapeppercarrot","stage":"pages","result":"ok","elapsed_ms":100}', '{"source":"zh-hans.aapeppercarrot","stage":"pages","result":"error","elapsed_ms":300,"reason":"timeout","query":"PRIVATE_SECRET"}', '{"source":"zh-hans.aapeppercarrot","stage":"pages","status":429,"url":"PRIVATE_SECRET"}', '{"source":"zh-hans.aapeppercarrot","stage":"pages","result":"error","reason":"PRIVATE_SECRET"}', 'bad json','{"stage":"PRIVATE_SECRET"}']
        result=summarize(inp); self.assertEqual(result,[{'source':'zh-hans.aapeppercarrot','stage':'pages','events':4,'errors':{'timeout':1,'HTTP 429':1,'error':1},'mean_ms':200}]); self.assertNotIn('PRIVATE_SECRET',json.dumps(result))
    def test_malformed(self):
        self.assertEqual(summarize(['{}','[]','{"stage":null}','{"stage":[]}']),[])
if __name__=='__main__': unittest.main()
