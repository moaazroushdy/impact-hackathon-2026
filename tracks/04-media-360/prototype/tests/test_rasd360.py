import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__),".."))
from rasd360 import sentiment, topic_of, numbers
def test_negation(): assert sentiment("مش كويس خالص")[0]=="negative"
def test_positive_evidence(): l,s,p,n=sentiment("الخدمة كويسة وشكرًا"); assert l=="positive" and p
def test_topic(): assert topic_of("وزير المالية يتحدث عن الضرائب") in ("taxes","minister")
def test_numbers(): assert numbers("النسبة 14% و38.5%")==[14.0,38.5]
def test_neutral(): assert sentiment("اجتماع اليوم في القاهرة")[0]=="neutral"
