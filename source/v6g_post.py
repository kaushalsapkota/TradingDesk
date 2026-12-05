"""v6g: build-time fix for a load race in the original page.
Synced data (db onSnapshot) can arrive while the page is still parsing and call render() before the
later script that defines nowbar() has run ("nowbar is not defined"). Defer those early renders until it exists."""
import sys
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
a = "function render(){\n"
b = 'function render(){if(typeof nowbar!=="function"){clearTimeout(window.__rq);window.__rq=setTimeout(()=>render(),40);return;}\n'
n = t.count(a)
t = t.replace(a, b)
open(F, "w").write(t)
print("v6g_post: render guard", "applied" if n == 1 else f"MISSED (found {n})")
