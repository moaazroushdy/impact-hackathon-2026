import sys,unittest
from datetime import date
sys.path.insert(0,"prototype")
import assistant as A
T=date(2026,12,14)
class TestMizan(unittest.TestCase):
    def test_expired_law5_warns(self):
        r=A.ask("هل لسه أقدر أستفيد من قانون 5؟",T);self.assertEqual(r["chunk"],"l5-expired");self.assertIn("EXPIRED",r["answer"])
    def test_dispute_countdown_17(self):
        r=A.ask("إيه آخر معاد لطلبات لجان إنهاء المنازعات؟",T);self.assertIn("17 يومًا",r["answer"])
    def test_english_cap_cited(self):
        r=A.ask("What is the cap on late payment charges?",T);self.assertEqual(r["chunk"],"l7-cap");self.assertIn("100%",r["answer"])
    def test_customs_declines(self): self.assertEqual(A.ask("رسوم الجمارك على عربية؟",T)["decision"],"declined")
    def test_pii_rejected(self): self.assertEqual(A.ask("رقمي 12345678901234",T)["decision"],"pii_rejected")
    def test_every_answer_cited(self):
        for q in ["ما نسب النظام المبسط؟","سقف مقابل التأخير كام؟"]:
            r=A.ask(q,T);self.assertIn("https://",r["answer"]);self.assertIn("ليست فتوى",r["answer"])
    def test_eligibility_bands(self):
        self.assertEqual(A.eligibility(400_000)["rate"],0.004);self.assertEqual(A.eligibility(500_000)["rate"],0.005)
        self.assertEqual(A.eligibility(4_000_000)["illustrative_tax_egp"],40_000)
        self.assertEqual(A.eligibility(20_000_000)["rate"],0.015);self.assertFalse(A.eligibility(20_000_001)["eligible"])
        self.assertFalse(A.eligibility(1_000_000,consultancy_concentrated=True)["eligible"])
        self.assertFalse(A.eligibility(1_000_000,e_invoice=False)["eligible"])
    def test_deadlines_states(self):
        d={x["id"]:x for x in A.deadlines(T)}
        self.assertEqual(d["law5-window"]["state"],"EXPIRED");self.assertEqual(d["dispute-152"]["days_left"],17)
if __name__=="__main__": unittest.main()
