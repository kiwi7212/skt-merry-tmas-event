#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Assemble the SKT Merry T-mas prototype: index.html + assets."""
import json, os, sys, re, html

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(BASE, '..'))

# ------------------------------------------------------------------ markers
ACC = {'i': 0}
CLOVER = {'i': 0}
PICK = {'i': 0}


def ancestor_named(node, name, width=None):
    cur = node
    for _ in range(8):
        p = cur.get('parentIndex')
        if not p:
            return False
        cur = gen.NODES.get(gen.gid(p['guid']))
        if not cur:
            return False
        if cur.get('name') == name:
            if width is None:
                return True
            sz = cur.get('size') or {}
            if abs(sz.get('x', 0) - width) < 2:
                return True
    return False


def marker_main(node):
    n = node.get('name') or ''
    t = node.get('type')
    sz = node.get('size') or {}
    w, h = sz.get('x', 0), sz.get('y', 0)
    if t in ('FRAME', 'SECTION'):
        if n == 'kv':
            return 'id="hero"'
        if n == 'info':
            return 'data-reveal="1"'
        if n == '미션+경품':
            return 'data-reveal="1"'
        if n == 'Frame 2085665719' and abs(h - 1400) < 2:
            return 'data-reveal="1" id="prize"'
        if n == 'Frame 2085665725':
            return 'data-reveal="1" id="mission1"'
        if n == 'share':
            return 'data-reveal="1" id="share"'
        if n == '#유의사항' and abs(h - 512) < 2:
            return 'data-reveal="1" id="notice"'
        if n == '#유의사항' and abs(h - 128) < 2:
            ACC['i'] += 1
            return 'data-role="acc" data-acc="%d" tabindex="0" role="button" aria-expanded="false"' % (ACC['i'] - 1)
        if n == '+FOOTER':
            return 'data-role="footer"'
        if n == 'mission_01' and abs(w - 309) < 2:
            return 'data-role="card-m1" tabindex="0" role="button"'
        if n == 'mission_02' and abs(w - 309) < 2:
            return 'data-role="card-m2" tabindex="0" role="button"'
        if n == 'BTN_Default  / Large' and abs(w - 740) < 2:
            return 'data-role="cta"'
        if n == 'Frame 2085665702':
            return 'data-role="kakao" tabindex="0" role="button" aria-label="카카오톡으로 공유"'
        if n == 'Frame 2085665703':
            return 'data-role="copy" tabindex="0" role="button" aria-label="링크 복사"'
        if n == '공유하기':
            return 'data-role="share"'

    if n == 'Rectangle 151158499':
        return 'data-role="dim"'
    if n != 'BTN_Default  / Large' and ancestor_named(node, 'BTN_Default  / Large', 740):
        return 'data-cta-child="1"'
    if t == 'ROUNDED_RECTANGLE' and n.startswith('four-leaf-clover'):
        CLOVER['i'] += 1
        return 'data-role="clover" data-clover="%d" tabindex="0" role="button" aria-label="숨은 선물 %d 찾기"' % (CLOVER['i'], CLOVER['i'])
    return ''


def marker_auth(node):
    n = node.get('name') or ''
    t = node.get('type')
    sz = node.get('size') or {}
    w = sz.get('x', 0)
    if n == 'icon_x':
        return 'data-role="close"'
    if n == 'BTN_Default  / Large':
        return 'data-role="auth-submit"'
    if n == 'txtbox_01':
        return 'data-role="field" data-field="name"'
    if n == 'txtbox_02':
        return 'data-role="field" data-field="phone"'
    if n == 'btn_check':
        return 'data-role="agree" tabindex="0" role="switch" aria-checked="false"'
    if t == 'FRAME' and n in ('Frame 2085665649', 'Frame 2085665651', 'Frame 2085665652', 'Frame 2085665653'):
        return 'data-role="term"'
    return ''


def marker_m2(node):
    n = node.get('name') or ''
    sz = node.get('size') or {}
    w, h = sz.get('x', 0), sz.get('y', 0)
    if n == 'icon_x':
        return 'data-role="close"'
    if n == 'BUBBLE' and abs(w - 250) < 2:
        PICK['i'] += 1
        return 'data-role="pick" data-idx="%d" tabindex="0" role="button"' % (PICK['i'] - 1)
    return ''


def marker_m2b(node):
    n = node.get('name') or ''
    sz = node.get('size') or {}
    if n == 'icon_x':
        return 'data-role="close"'
    if n == 'BUBBLE' and abs(sz.get('y', 0) - 90) < 2:
        return 'data-role="m2-make" tabindex="0" role="button"'
    if n.startswith('image') and abs(sz.get('y', 0) - 580) < 2:
        return 'data-role="m2-photo"'
    if n.startswith('원하는 여행지'):
        return 'data-role="m2-caption"'
    return ''


def marker_m2c(node):
    n = node.get('name') or ''
    sz = node.get('size') or {}
    if n == 'icon_x':
        return 'data-role="close"'
    if n == 'BTN_Default  / Large':
        return 'data-role="m2-done"'
    if n.startswith('image') and abs(sz.get('y', 0) - 580) < 2:
        return 'data-role="m2-photo"'
    if n.startswith('원하는 여행지'):
        return 'data-role="m2-caption"'
    return ''


def marker_popup(node):
    n = node.get('name') or ''
    if n == 'icon_x':
        return 'data-role="close"'
    if n == 'BTN_Default  / Large':
        kids = [c for _, c in gen.CHILDREN.get(gen.gid(node['guid']), [])]
        label = ''
        for k in kids:
            label += ((k.get('textData') or {}).get('characters') or '')
        if '닫기' in label:
            return 'data-role="close"'
        return 'data-role="popup-primary"'
    return ''


# ------------------------------------------------------------------ render
def render(name, marker, idx=0, prefix='n'):
    fr = gen.frame_by_name(name, idx)
    b = gen.Builder(fr, prefix, marker)
    ACC['i'] = 0
    CLOVER['i'] = 0
    PICK['i'] = 0
    w, h, body = b.render()
    return {'w': w, 'h': h, 'css': '\n'.join(b.css), 'html': body}


def photo_href(frame, role_node_prefix='image'):
    """return the background-image url of the photo node inside a mission-2 frame"""
    fr = gen.frame_by_name(frame)
    found = {}


def find_image_in(frame_name, holder='Frame 2147238553', key='image'):
    fr = gen.frame_by_name(frame_name)
    out = []

    def walk(n):
        for _, c in gen.CHILDREN.get(gen.gid(n['guid']), []):
            if c.get('name') == holder:
                for _, g in gen.CHILDREN.get(gen.gid(c['guid']), []):
                    if (g.get('name') or '').startswith(key):
                        for p in (g.get('fillPaints') or []):
                            if p.get('type') == 'IMAGE':
                                out.append(gen.IMAGES[p['image']['hash']])
            walk(c)
    walk(fr)
    return out[0] if out else None


def main():
    landing = render('main', marker_main, prefix='n')
    auth = render('popup_본인증하고 참여하기', marker_auth, prefix='a')
    done = render('popup_응모완료', marker_popup, prefix='d')
    m1done = render('popup_응모완료-1만원', marker_popup, prefix='p')
    m2 = render('mission-02_사진선택하기', marker_m2, prefix='m')
    m2b = render('mission-02-2_사진 선택 후_01', marker_m2b, prefix='b')
    m2c = render('mission-02-3_만들기버튼클릭후_01', marker_m2c, prefix='c')

    captions = ['원하는 여행지를 여행하는 나', '돈 걱정 없이 플렉스 하는 나', '귀여운 반려동물과 함께하는 나']
    opts = []
    for i, frame in enumerate(['mission-02-2_사진 선택 후_01', 'mission-02-2_사진 선택 후_02', 'mission-02-2_사진 선택 후_03']):
        opts.append({'src': find_image_in(frame), 'caption': captions[i]})
    results = []
    for frame in ['mission-02-3_만들기버튼클릭후_01', 'mission-02-3_만들기버튼클릭후_02', 'mission-02-3_만들기버튼클릭후_03']:
        results.append(find_image_in(frame))

    css = '\n'.join([landing['css'], auth['css'], done['css'], m1done['css'], m2['css'], m2b['css'], m2c['css']])

    css_src = open(os.path.join(BASE, 'app.css.tpl')).read().replace('__H_MAIN__', str(landing['h']))
    open(os.path.join(ROOT, 'assets', 'css', 'app.css'), 'w').write(css_src)

    tpl = open(os.path.join(BASE, 'template.html')).read()
    out = (tpl
           .replace('/*__LAYOUT_CSS__*/', css)
           .replace('<!--__LANDING__-->', landing['html'])
           .replace('<!--__AUTH__-->', auth['html'])
           .replace('<!--__DONE__-->', done['html'])
           .replace('<!--__M1DONE__-->', m1done['html'])
           .replace('<!--__M2__-->', m2['html'])
           .replace('<!--__M2B__-->', m2b['html'])
           .replace('<!--__M2C__-->', m2c['html'])
           .replace('__H_MAIN__', str(landing['h']))
           .replace('__H_AUTH__', str(auth['h']))
           .replace('__H_DONE__', str(done['h']))
           .replace('__H_M1DONE__', str(m1done['h']))
           .replace('__H_M2__', str(m2['h']))
           .replace('__H_M2B__', str(m2b['h']))
           .replace('__H_M2C__', str(m2c['h']))
           .replace('__OPTS_JSON__', json.dumps(opts, ensure_ascii=False))
           .replace('__RESULTS_JSON__', json.dumps(results, ensure_ascii=False))
           )
    open(os.path.join(ROOT, 'index.html'), 'w').write(out)
    print('index.html', len(out))
    print('m2 photo options', opts)
    print('m2 results', results)


if __name__ == '__main__':
    main()
