#!/usr/bin/env python3
"""Eval: answered questions must cite expected chunk; uncovered must decline."""
import json,sys
from datetime import date
sys.path.insert(0,"prototype")
import assistant as A
rows=[json.loads(l) for l in open("prototype/eval_set.jsonl",encoding="utf-8")]
ok=0
for r in rows:
    res=A.ask(r["q"],date(2026,12,14))
    got=res.get("chunk") or res["decision"]
    good=got==r["expect"]; ok+=good
    print(("PASS" if good else "FAIL"),r["expect"],"->",got,"|",r["q"][:60])
print(f"\n{ok}/{len(rows)} = {ok/len(rows):.1%}")
sys.exit(0 if ok==len(rows) else 1)
