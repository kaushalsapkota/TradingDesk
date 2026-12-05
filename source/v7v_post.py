"""v7v: classic candle lessons are now drawn through sc.draw (v7v.js), so the page labels that used
sc.draw to mean "illustration" also check sc.sim (simulated chart)."""
import sys
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
a = 'sc&&sc.draw?"Illustration'
n = t.count(a)
t = t.replace(a, 'sc&&sc.draw&&!sc.sim?"Illustration')
b = '${sc&&sc.draw?"Illustration: the drawings'
open(F, "w").write(t)
print("v7v_post: label checks", n, "(want >=1)")
if n < 1: sys.exit(1)
