#!/bin/sh
cd "$(dirname "$0")"
python3 v7x_manifest.py >/dev/null || exit 1; L="v5a.js v5b.js v5c.js v5d.js v5e.js v5f.js"
for f in v6v.js v6d.js v6g.js v6p.js v6s.js v7m.js v7r.js v7s.js v7v.js v7w.js v7xm.js v7x.js v8a.js v8v.js v8g.js v9y.js v9u.js v9m.js v9t.js v10m.js v11t.js v12s.js v13c.js; do [ -f $f ] && L="$L $f"; done
python3 build.py $L v5z.js && python3 polish.py desk.html && { [ ! -f v6d_post.py ] || python3 v6d_post.py desk.html; } && { [ ! -f v6g_post.py ] || python3 v6g_post.py desk.html; } || exit 1
for p in v7m_post.py v7r_post.py v7s_post.py v7v_post.py; do [ -f $p ] && { python3 $p desk.html || exit 1; }; done
exit 0
