"""v7s: let Settings change the live-data refresh intervals at run time.
v6d declares its cache lifetimes as consts; turn the three TTLs into lets (same defaults) so v7s.js can assign them."""
import sys
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
a = "const ZQ_TTL=600,ZN_TTL=1800,ZP_TTL=1800,Z_MIN_FORCE=30;"
b = "let ZQ_TTL=600,ZN_TTL=1800,ZP_TTL=1800;const Z_MIN_FORCE=30;"
n = t.count(a)
t = t.replace(a, b)
open(F, "w").write(t)
print("v7s_post: refresh TTLs", "made adjustable" if n == 1 else f"left as is (found {n})")
