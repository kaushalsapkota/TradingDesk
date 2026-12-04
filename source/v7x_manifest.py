import os
if not os.path.isdir('audio') and os.path.isdir('../public/audio'): os.symlink('../public/audio','audio')
import json,os
stale=set()
if os.path.exists('CAPTIONS_CHANGED.txt'):
    stale={l.strip() for l in open('CAPTIONS_CHANGED.txt') if l.strip()}
regen=json.load(open('audio/regenerated.json')) if os.path.exists('audio/regenerated.json') else {}
def load(mfile,sub):
    m=json.load(open(mfile)) if os.path.exists(mfile) else {}
    out={}
    for k,v in m.items():
        p=f'audio/{sub}{k}.mp3'
        if not os.path.exists(p): continue
        if k in stale and not regen.get(sub+k): continue   # script changed, recording out of date
        out[k]={'ch':v['ch'],'total':v['total']}
    return out
A={'f':load('audio/manifest.json',''),'m1':load('audio/manifest_m1.json','m1/'),'m2':load('audio/manifest_m2.json','m2/')}
open('v7xm.js','w').write("/* recorded narration available per narrator (generated) */\nwindow.TD_AUDIO="+json.dumps(A,separators=(',',':'))+";\n")
print('recorded lessons  female:',len(A['f']),' male1:',len(A['m1']),' male2:',len(A['m2']))
