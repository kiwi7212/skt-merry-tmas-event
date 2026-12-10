#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Render one Figma frame to a standalone HTML (for visual QA)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, '..')

HEAD = """<!doctype html><html><head><meta charset="utf-8">
<style>
@font-face{font-family:'NanumSquareNeo';font-weight:400;src:url(assets/fonts/NanumSquareNeo-bRg.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:700;src:url(assets/fonts/NanumSquareNeo-cBd.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:800;src:url(assets/fonts/NanumSquareNeo-dEb.woff2) format('woff2')}
@font-face{font-family:'NanumSquareNeo';font-weight:900;src:url(assets/fonts/NanumSquareNeo-eHv.woff2) format('woff2')}
@font-face{font-family:'Hakgyoansim Edge';font-weight:400;src:url(assets/fonts/hakgyoansim-edge.woff2) format('woff2')}
@import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.6/dist/web/variable/pretendardvariable-dynamic-subset.css");
:root{--u:calc(min(100vw,840px)/840)}
*{margin:0;padding:0;box-sizing:border-box}
body{background:#8a93a8;font-family:'Pretendard Variable',sans-serif}
.stage{position:relative;width:calc(var(--u)*__W__);height:calc(var(--u)*__H__);margin:0 auto;overflow:hidden;background:#fff}
</style></head><body><div class="stage">__HTML__</div></body></html>"""


def render(name, idx=0, prefix='n'):
    fr = gen.frame_by_name(name, idx)
    b = gen.Builder(fr, prefix)
    w, h, html = b.render()
    doc = HEAD.replace('__W__', str(w)).replace('__H__', str(h)).replace('__HTML__', html).replace('</style>', '\n'.join(b.css) + '\n</style>')
    return doc, w, h


if __name__ == '__main__':
    name = sys.argv[1]
    idx = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    doc, w, h = render(name, idx)
    safe = ''.join(ch if ch.isalnum() or ch in '-_' else '_' for ch in name)[:40]
    p = os.path.join(OUT, '_f_%s.html' % safe)
    open(p, 'w').write(doc)
    print(p, w, h, len(doc))
