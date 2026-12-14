# RASD-360 prototype v2 (real data)
Run: `python3 rasd360.py` → results_v2.json + dashboard.html (234 real RSS headlines).
Tests: `python3 -c "import sys;sys.path.insert(0,'tests');sys.path.insert(0,'.');import test_rasd360 as t;[getattr(t,n)() for n in dir(t) if n.startswith('test_')];print('ALL PASS')"` (5 tests, stdlib only; pytest optional).
Legacy synthetic demo.py kept labelled illustrative; v2 is the real-data path.
