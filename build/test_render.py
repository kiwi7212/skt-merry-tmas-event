#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, '..')


def render_frame(frame, prefix):
    b = gen.Builder(frame, prefix)
    w, h, html = b.render()
    return {'w': w, 'h': h, 'css': '\n'.join(b.css), 'html': html}


if __name__ == '__main__':
    name = sys.argv[1] if len(sys.argv) > 1 else 'main'
    fr = gen.frame_by_name(name)
    r = render_frame(fr, 'n')
    doc = """<!doctype html><html><head><meta charset="utf-8">
<style>
@font-face{font-family:'NanumSquareNeo';font-weight:400;src:url(assets/fonts/NanumSquareNeo-bRg.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:700;src:url(assets/fonts/NanumSquareNeo-cBd.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:800;src:url(assets/fonts/NanumSquareNeo-dEb.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:900;src:url(assets/fonts/NanumSquareNeo-eHv.woff2) format('woff2')}
@font-face{font-family:'Hakgyoansim Edge';font-weight:400;src:url(assets/fonts/hakgyoansim-edge.woff2) format('woff2')}
@import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.6/dist/web/variable/pretendardvariable-dynamic-subset.css");
:root{--u:calc(min(100vw,840px)/840)}
*{margin:0;padding:0;box-sizing:border-box}
body{background:#cad6f7;font-family:'Pretendard Variable',sans-serif}
.stage{position:relative;width:calc(var(--u)*%(w)s);height:calc(var(--u)*%(h)s);margin:0 auto;overflow:hidden;background:#cad6f7}
</style></head><body><div class="stage">%(html)s</div></body></html>""" % {'w': r['w'], 'h': r['h'], 'html': r['html']}
    doc = doc.replace('</style>', r['css'] + '\n</style>')
    p = os.path.join(OUT, '_test.html')
    open(p, 'w').write(doc)
    print('wrote', p, r['w'], r['h'], len(doc))
