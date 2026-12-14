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
