"""Offline regression model for source selector semantics; not a WASM host test."""
import unittest
from html.parser import HTMLParser
class Meta(HTMLParser):
 def __init__(self,html):super().__init__();self.rows=[];self.feed(html)
 def handle_starttag(self,tag,attrs):
  if tag=='meta':self.rows.append(dict(attrs))
 def get(self,key):
  return next((r['content'] for attr in ['name','property'] for r in self.rows if r.get(attr)==key and r.get('content','').strip()),None)
 def update(self,old):
  return {k:self.get(v) or old.get(k) for k,v in {'title':'og:novel:book_name','cover':'og:image','description':'og:description'}.items()}
class Fixture(unittest.TestCase):
 def test_property(self):
  m=Meta('<meta property="og:novel:book_name" content="Synthetic"><meta property="og:image" content="https://example.invalid/cover.jpg"><meta property="og:description" content="Synthetic description">')
  self.assertEqual(m.update({}),{'title':'Synthetic','cover':'https://example.invalid/cover.jpg','description':'Synthetic description'})
 def test_name_priority_preserve(self):
  m=Meta('<meta name="og:novel:book_name" content="Title"><meta property="og:novel:book_name" content="Other"><meta name="og:image" content="">')
  self.assertEqual(m.update({'cover':'old','description':'existing'}),{'title':'Title','cover':'old','description':'existing'})
 def test_empty_name_falls_back(self):
  self.assertEqual(Meta('<meta name="og:novel:book_name" content=" "><meta property="og:novel:book_name" content="Fallback">').get('og:novel:book_name'),'Fallback')
if __name__=='__main__':unittest.main()
