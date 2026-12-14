#!/usr/bin/env python3
"""Smoke tests (stdlib unittest). Run: python3 -m unittest -v"""
import unittest
import compass

class TestCompass(unittest.TestCase):
    def test_scenario_zero(self):
        self.assertEqual(compass.scenario(0, 0, 0)["total_pp_gdp"], 0.0)
    def test_scenario_direction(self):
        s = compass.scenario(10, 100, 10)
        self.assertGreater(s["total_pp_gdp"], 0)
        self.assertAlmostEqual(s["total_pp_gdp"],
            s["oil_pp_gdp"] + s["rates_pp_gdp"] + s["fx_pp_gdp"], places=2)
    def test_brief_bilingual_and_labelled(self):
        md = compass.brief_md(compass.FALLBACK, "FALLBACK test", compass.scenario())
        self.assertIn("بوصلة القرار", md); self.assertIn("ILLUSTRATIVE", md)
        self.assertIn("FALLBACK", md)
    def test_html_escapes(self):
        self.assertNotIn("<script>", compass.brief_html("<script>x</script>"))

if __name__ == "__main__":
    unittest.main()

import analytics as A, demo, pathlib
class TestAnalytics(unittest.TestCase):
    def test_backtest_no_lookahead(self):
        # Future spike must not change earlier forecasts
        base=[(2000+i,float(i%5)) for i in range(15)]
        spiked=base[:-1]+[(2014,999.0)]
        b1=A.backtest(base); b2=A.backtest(spiked)
        for m in b1:
            self.assertEqual([r["forecast"] for r in b1[m]["rows"][:-1]],
                             [r["forecast"] for r in b2[m]["rows"][:-1]])
    def test_backtest_metrics(self):
        bt=A.backtest([(2000+i,10.0) for i in range(15)])
        self.assertEqual(bt["naive_last"]["mae"],0.0); self.assertEqual(bt["naive_last"]["n"],7)
    def test_ols_recovers_line(self):
        f=A.ols([1,2,3,4,5,6],[3,5,7,9,11,13])
        self.assertAlmostEqual(f["slope"],2.0); self.assertAlmostEqual(f["r2"],1.0)
    def test_real_data_present(self):
        wb=A.load_rows("egypt_worldbank"); s=A.series(wb,"FP.CPI.TOTL.ZG")
        self.assertGreaterEqual(len(s),25); self.assertEqual(s[-1][0],2025)
        imf=A.load_rows("egypt_imf_weo"); self.assertTrue(A.series(imf,"GGXWDG_NGDP"))
    def test_demo_builds_with_real_data(self):
        p=demo.build("out"); t=pathlib.Path(p).read_text(encoding="utf-8")
        self.assertIn("Forecast accountability",t); self.assertIn("GGXWDG_NGDP",t)
        self.assertIn("illustrative",t.lower())
        log=pathlib.Path("out/forecast_accountability.csv").read_text()
        self.assertIn("expanding-window",log); self.assertGreater(len(log.splitlines()),100)
