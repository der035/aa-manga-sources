#!/usr/bin/env python3
"""Summarize local diagnostic events without echoing private input fields."""
import json, sys, re
from collections import Counter
STAGES={'search','listing','details','detail','chapters','pages','index_http','cover','image','page','page_descriptor','metadata','request','chapter','catalog','http','feed','at_home','download'}
REASONS={'network','timeout','invalid','invalid_response','invalid_json','schema','malformed','http','not_found','forbidden','rate_limit','unauthorized','unavailable','empty','blocked','unknown','auth','success','error','ok','invalid_input','http_error','no_chapters','no_pages','invalid_status','transport','invalid_payload'}
def summarize(lines):
    counts=Counter(); failures=Counter(); durations={}
    for raw in lines:
        if len(raw)>65536: continue
        # iOS Logs may prefix a JSON event with timestamp/level/source.
        start=raw.find('{')
        if start<0: continue
        try: event,_=json.JSONDecoder().raw_decode(raw[start:])
        except (ValueError,TypeError): continue
        if not isinstance(event,dict): continue
        stage=event.get('stage'); source=event.get('source','unknown')
        if not isinstance(stage,str) or stage not in STAGES: continue
        if not isinstance(source,str) or not re.fullmatch(r'[a-zA-Z0-9._-]{1,100}',source): source='unknown'
        status=event.get('status'); result=event.get('result',event.get('outcome'))
        reason=event.get('reason',event.get('code'))
        if type(status) is int and 100<=status<=599 and status>=400: code=f'HTTP {status}'
        elif isinstance(result,str) and result in {'error','failed','failure'}: code=reason if isinstance(reason,str) and reason in REASONS else 'error'
        else: code=None
        key=(source,stage); counts[key]+=1
        if code: failures[(*key,code)]+=1
        elapsed=event.get('elapsed_ms',event.get('duration_ms'))
        if type(elapsed) in (int,float) and 0<=elapsed<=600000:
            prev=durations.get(key,(0,0));durations[key]=(prev[0]+1,prev[1]+elapsed)
    return [{'source':s,'stage':stage,'events':n,'errors':{k[2]:v for k,v in failures.items() if k[:2]==(s,stage)},'mean_ms':round(durations[(s,stage)][1]/durations[(s,stage)][0]) if (s,stage) in durations else None} for (s,stage),n in sorted(counts.items())]
if __name__=='__main__':
    print(json.dumps(summarize(sys.stdin),ensure_ascii=False,indent=2))
