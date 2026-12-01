import sys
src=open('orig.html').read()
parts=[p for p in sys.argv[1:]]
import os
css=open('v5.css').read()+('<style>'+open('v5e.css').read()+'</style>' if os.path.exists('v5e.css') else '')+(open('v5f.css').read() if os.path.exists('v5f.css') else '')+''.join(open(f).read() for f in ['v6v.css','v6d.css','v6g.css','v6p.css','v6s.css','v7m.css','v7r.css','v7s.css','v7v.css','v8a.css','v8v.css','v8g.css','v9y.css','v9u.css','v9m.css','v9t.css'] if os.path.exists(f))
js="\n".join(open(p).read() for p in parts)
marker='<script>\n"use strict";\n/* ---------------- init ---------------- */'
i=src.rindex(marker)
out=src[:i]+css+"\n<script>\n"+js+"\n</script>\n"+src[i:]
open('desk.html','w').write(out)
print(len(out))
