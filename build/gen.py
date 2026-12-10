#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Figma (.fig) node tree -> HTML/CSS renderer for the SKT Merry T-mas prototype."""
import json, math, os, re, struct, shutil, sys

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, '..', '..', 'skt-figma')

data = json.load(open(os.path.join(SRC, 'nodes.json')))
BLOBS = data['blobs']
NC = data['nodeChanges']

def gid(g):
    return "%s_%s" % (g.get('sessionID', 0), g.get('localID', 0))

NODES = {gid(n['guid']): n for n in NC}
CHILDREN = {}
for n in NC:
    p = n.get('parentIndex')
    if p:
        CHILDREN.setdefault(gid(p['guid']), []).append((str(p.get('position', '')), n))
for k in CHILDREN:
    CHILDREN[k].sort(key=lambda t: t[0])

SYMBOLS = {gid(n['guid']): n for n in NC if n.get('type') == 'SYMBOL'}

# ---------------------------------------------------------------- assets
IMAGE_DIR = os.path.join(SRC, 'images')

IMG_MAXSIZE = {}
NAME_OVERRIDE = {
    'clover (1)': 'clover',
    'four-leaf-clover': 'clover_four',
    'colver_black': 'clover_black',
    'img_deco_01': 'deco_01',
    'img_deco_02': 'deco_02',
    'img_deco_03': 'deco_03',
    'img_deco_04': 'deco_04',
    'snow': 'snow',
    '눈꽃@2x': 'snowflake',
    'phone_fold': 'phone_fold',
    '앞쪽@2x': 'front',
    '중간@2x': 'mid',
    '하늘 복사@2x': 'sky',
    'gallery-image': 'gallery',
    'magic-stick': 'magic_stick',
    'magnifier': 'magnifier',
    'pet-house': 'pet_house',
    'airplane (9)': 'airplane',
    'money (1)': 'money',
    'kakao logo': 'kakao',
    'SK텔레콤-로고': 'skt_logo',
    '배경': 'bg',
    '앞쪽': 'front2',
    'icon': 'icon_photo',
    '빨강 리본과 하트 선물 상자': 'gift_box',
}


def collect_images():
    out = {}
    used = {}
    for n in NC:
        for p in (n.get('fillPaints') or []):
            if p.get('type') == 'IMAGE' and isinstance(p.get('image', {}).get('hash'), str):
                h = p['image']['hash']
                sz = n.get('size') or {}
                cur = IMG_MAXSIZE.get(h, (0, 0))
                IMG_MAXSIZE[h] = (max(cur[0], sz.get('x', 0)), max(cur[1], sz.get('y', 0)))
                if h in out:
                    continue
                raw = (p['image'].get('name') or 'image').strip()
                if raw in NAME_OVERRIDE:
                    stem = NAME_OVERRIDE[raw]
                else:
                    stem = re.sub(r'[^A-Za-z0-9가-힣_-]+', '_', raw).strip('_') or 'image'
                    if stem.startswith('12월'):
                        stem = 'og_' + re.sub(r'[^A-Za-z0-9]+', '', raw)[-8:]
                name = stem
                i = 2
                while name in used:
                    name = '%s_%d' % (stem, i)
                    i += 1
                used[name] = h
                out[h] = name + '.webp'
    return out


IMAGES = collect_images()


def export_images(dest, scale=2.0):
    from PIL import Image
    os.makedirs(dest, exist_ok=True)
    missing = []
    for h, fn in list(IMAGES.items()):
        src = os.path.join(IMAGE_DIR, h)
        if not os.path.exists(src):
            missing.append(h)
            continue
        stem = os.path.splitext(fn)[0]
        dw, dh = IMG_MAXSIZE.get(h, (0, 0))
        im = Image.open(src)
        if dw and dh and (im.width > dw * scale or im.height > dh * scale):
            k = max(dw * scale / im.width, dh * scale / im.height)
            nw, nh = max(1, int(round(im.width * k))), max(1, int(round(im.height * k)))
            im = im.resize((nw, nh), Image.LANCZOS)
        if im.mode not in ('RGBA', 'RGB'):
            im = im.convert('RGBA' if ('A' in im.mode or 'transparency' in im.info) else 'RGB')
        target = os.path.join(dest, stem + '.webp')
        im.save(target, 'WEBP', quality=90, method=6)
        IMAGES[h] = stem + '.webp'
    return missing


# ---------------------------------------------------------------- paths
ARITY = {0: 0, 1: 2, 2: 2, 3: 4, 4: 6}


def blob_bytes(idx):
    b = BLOBS[idx]
    if isinstance(b, dict):
        h = b.get('bytes', '')
        return bytes.fromhex(h) if isinstance(h, str) else bytes(h)
    return bytes(b)


def path_d(idx):
    buf = blob_bytes(idx)
    o = 0
    parts = []
    minx, miny, maxx, maxy = 1e9, 1e9, -1e9, -1e9
    while o < len(buf):
        tag = buf[o]; o += 1
        n = ARITY[tag]
        a = struct.unpack_from('<%df' % n, buf, o) if n else ()
        o += n * 4
        for i in range(0, n, 2):
            minx = min(minx, a[i]); maxx = max(maxx, a[i])
            miny = min(miny, a[i + 1]); maxy = max(maxy, a[i + 1])
        if tag == 0:
            parts.append('Z')
        elif tag == 1:
            parts.append('M%.2f %.2f' % (a[0], a[1]))
        elif tag == 2:
            parts.append('L%.2f %.2f' % (a[0], a[1]))
        elif tag == 3:
            parts.append('Q%.2f %.2f %.2f %.2f' % a)
        elif tag == 4:
            parts.append('C%.2f %.2f %.2f %.2f %.2f %.2f' % a)
    if minx > maxx:
        minx = miny = maxx = maxy = 0.0
    return ''.join(parts), (minx, miny, maxx, maxy)


# ---------------------------------------------------------------- helpers
def rgba(c, extra=1.0):
    if not c:
        return 'rgba(0,0,0,0)'
    r, g, b = c.get('r', 0), c.get('g', 0), c.get('b', 0)
    a = c.get('a', 1) * extra
    def ch(v):
        return max(0, min(255, round(v * 255)))
    if a >= 0.999:
        return '#%02x%02x%02x' % (ch(r), ch(g), ch(b))
    return 'rgba(%d,%d,%d,%.3f)' % (ch(r), ch(g), ch(b), a)


def u(v):
    v = round(float(v), 3)
    if abs(v) < 0.001:
        return '0'
    return 'calc(var(--u) * %s)' % ('%g' % v)


IDENT = {'m00': 1, 'm01': 0, 'm02': 0, 'm10': 0, 'm11': 1, 'm12': 0}


def compose(a, b):
    return {
        'm00': a['m00'] * b['m00'] + a['m01'] * b['m10'],
        'm01': a['m00'] * b['m01'] + a['m01'] * b['m11'],
        'm02': a['m00'] * b['m02'] + a['m01'] * b['m12'] + a['m02'],
        'm10': a['m10'] * b['m00'] + a['m11'] * b['m10'],
        'm11': a['m10'] * b['m01'] + a['m11'] * b['m11'],
        'm12': a['m10'] * b['m02'] + a['m11'] * b['m12'] + a['m12'],
    }


def bbox(m, w, h):
    pts = [(0, 0), (w, 0), (0, h), (w, h)]
    xs, ys = [], []
    for x, y in pts:
        xs.append(m['m00'] * x + m['m01'] * y + m['m02'])
        ys.append(m['m10'] * x + m['m11'] * y + m['m12'])
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def scale_m(s):
    return {'m00': s, 'm01': 0, 'm02': 0, 'm10': 0, 'm11': s, 'm12': 0}


FONT_STACK = {
    'NanumSquare Neo': "'NanumSquareNeo', 'Pretendard Variable', sans-serif",
    'Hakgyoansim Edge': "'Hakgyoansim Edge', 'NanumSquareNeo', sans-serif",
    'KCC-Hanbit': "'KCC-Hanbit', 'NanumSquareNeo', sans-serif",
}
NANUM_WEIGHT = {'Regular': 400, 'Bold': 700, 'ExtraBold': 800, 'Heavy': 900}
PRET_WEIGHT = {'Regular': 400, 'Medium': 500, 'SemiBold': 600, 'Bold': 700, 'ExtraBold': 800}


def font_css(n):
    fn = n.get('fontName') or {}
    fam = fn.get('family', 'Pretendard')
    style = fn.get('style', 'Regular')
    if fam == 'NanumSquare Neo':
        family = FONT_STACK['NanumSquare Neo']
        weight = NANUM_WEIGHT.get(style, 700)
    elif fam.startswith('Pretendard'):
        family = "'Pretendard Variable', 'Pretendard', sans-serif"
        weight = PRET_WEIGHT.get(style, 400)
    else:
        family = FONT_STACK.get(fam, "'Pretendard Variable', sans-serif")
        weight = PRET_WEIGHT.get(style, 400)
    size = n.get('fontSize', 16)
    lh = n.get('lineHeight') or {}
    if lh.get('units') == 'PERCENT':
        lhv = u(size * lh.get('value', 100) / 100.0)
    elif lh.get('units') == 'PIXELS':
        lhv = u(lh.get('value', size))
    else:
        lhv = u(size * 1.4)
    ls = n.get('letterSpacing') or {}
    if ls.get('units') == 'PERCENT':
        lsv = '%gem' % (ls.get('value', 0) / 100.0)
    elif ls.get('units') == 'PIXELS':
        lsv = u(ls.get('value', 0))
    else:
        lsv = 'normal'
    al = {'LEFT': 'left', 'CENTER': 'center', 'RIGHT': 'right', 'JUSTIFIED': 'justify'}.get(n.get('textAlignHorizontal'), 'left')
    return "font-family:%s;font-weight:%s;font-size:%s;line-height:%s;letter-spacing:%s;text-align:%s" % (
        family, weight, u(size), lhv, lsv, al)


def top_paint(node):
    paints = [p for p in (node.get('fillPaints') or []) if p.get('visible', True)]
    if not paints:
        return None
    return paints[-1]


def gradient_css(p, w=100, h=100):
    stops = sorted(p.get('stops') or [], key=lambda s: s.get('position', 0))
    st = ', '.join('%s %s' % (rgba(s['color']), '%.2f%%' % (s.get('position', 0) * 100)) for s in stops)
    t = p.get('transform') or IDENT
    a, c, e = t.get('m00', 1), t.get('m01', 0), t.get('m02', 0)
    b, d, f = t.get('m10', 0), t.get('m11', 1), t.get('m12', 0)
    det = a * d - c * b
    if abs(det) < 1e-9:
        return 'linear-gradient(180deg, %s)' % st
    def inv(u, v):
        uu, vv = u - e, v - f
        return ((d * uu - c * vv) / det, (-b * uu + a * vv) / det)
    x0, y0 = inv(0, 0.5)
    x1, y1 = inv(1, 0.5)
    dx, dy = (x1 - x0) * w, (y1 - y0) * h
    ang = math.degrees(math.atan2(dx, -dy)) % 360
    return 'linear-gradient(%.2fdeg, %s)' % (ang, st)


def shadow_css(node, as_filter=False):
    box, filt, blur = [], [], []
    for e in (node.get('effects') or []):
        if not e.get('visible', True):
            continue
        if e.get('type') == 'DROP_SHADOW':
            c = e.get('color') or {}
            off = e.get('offset') or {}
            dx, dy, r = u(off.get('x', 0)), u(off.get('y', 0)), u(e.get('radius', 0))
            col = rgba(c, c.get('a', 1))
            box.append('%s %s %s %s' % (dx, dy, r, col))
            filt.append('%s %s %s %s' % (dx, dy, r, col))
        elif e.get('type') == 'FOREGROUND_BLUR':
            blur.append(u(e.get('radius', 10)))
    out = ''
    if filt:
        if as_filter:
            out += ';filter:' + ' '.join('drop-shadow(%s)' % f for f in filt)
        else:
            out += ';box-shadow:' + ','.join(box)
    if blur:
        out += ';backdrop-filter:blur(%s);-webkit-backdrop-filter:blur(%s)' % (blur[0], blur[0])
    return out


def radius_css(node):
    corners = [node.get('rectangleTopLeftCornerRadius'), node.get('rectangleTopRightCornerRadius'),
               node.get('rectangleBottomRightCornerRadius'), node.get('rectangleBottomLeftCornerRadius')]
    if all(c is not None for c in corners):
        if len(set([round(c, 2) for c in corners])) == 1:
            return u(corners[0])
        return ' '.join(u(c or 0) for c in corners)
    r = node.get('cornerRadius')
    if r:
        return u(r)
    return '0'


# ---------------------------------------------------------------- renderer
class Builder:
    def __init__(self, root_frame, prefix='n', marker=None):
        self.root = root_frame
        self.marker = marker
        self.css = []
        self.out = []      # stack of html lists (containers)
        self.n = 0
        self.prefix = prefix

    def cls(self):
        self.n += 1
        return '%s%d' % (self.prefix, self.n)

    def emit(self, css, html):
        self.css.append(css)
        self.out[-1].append(html)

    def render(self):
        root = self.root
        w, h = root['size']['x'], root['size']['y']
        self.out.append([])
        saved = root.get('transform')
        root['transform'] = dict(IDENT)
        self.walk(root, IDENT, 1.0)
        root['transform'] = saved
        return w, h, '\n'.join(self.out[0])

    def walk(self, node, parent_m, parent_op):
        if not node.get('visible', True):
            return
        t = node.get('transform') or IDENT
        m = compose(parent_m, t)
        op = parent_op * node.get('opacity', 1.0)
        typ = node.get('type')
        w, h = node.get('size', {}).get('x', 0), node.get('size', {}).get('y', 0)
        attrs = (self.marker(node) if self.marker else '') or ''
        will_wrap = ('data-reveal' in attrs) or (typ in ('FRAME', 'SYMBOL') and node.get('frameMaskDisabled') is False and bool(CHILDREN.get(gid(node['guid']), [])))
        box_attrs = attrs if not will_wrap else ''

        if typ == 'TEXT' and node.get('textData'):
            self.emit_text(node, m, w, h, op, attrs)
            return

        if typ == 'INSTANCE':
            self.emit_instance(node, m, op)
            return

        paint = top_paint(node)
        is_box = typ in ('FRAME', 'ROUNDED_RECTANGLE', 'RECTANGLE', 'ELLIPSE', 'SECTION', 'GROUP', 'BOOLEAN_OPERATION')
        has_stroke = bool([p for p in (node.get('strokePaints') or []) if p.get('visible', True)]) and (node.get('strokeWeight') or 0) > 0
        emitted = False
        if is_box and (paint or has_stroke):
            self.emit_paint_box(node, m, w, h, op, paint, box_attrs)
            emitted = True
        elif node.get('fillGeometry') or node.get('strokeGeometry'):
            self.emit_vector(node, m, w, h, op, paint, box_attrs)
            emitted = True
        if attrs and not emitted and not will_wrap:
            c = self.cls()
            self.css.append('.%s{%s}' % (c, self.box_css(m, w, h, op)))
            self.emit('', '<div class="%s" %s></div>' % (c, attrs))

        kids = CHILDREN.get(gid(node['guid']), [])
        if not kids:
            return
        if 'data-reveal' in attrs:
            c = self.cls()
            self.css.append('.%s{position:absolute;left:0;top:0;width:100%%;height:100%%;pointer-events:none}' % c)
            self.out[-1].append('')
            idx = len(self.out[-1]) - 1
            self.out.append([])
            for _, k in kids:
                self.walk(k, m, op)
            inner_parts = self.out.pop()
            self.out[-1][idx] = '<div class="%s" %s><div style="position:absolute;left:0;top:0;width:100%%;height:100%%;pointer-events:none">%s</div></div>' % (
                c, attrs, ''.join(inner_parts))
            return
        if typ in ('FRAME', 'SYMBOL') and node.get('frameMaskDisabled') is False:
            c = self.cls()
            rad = radius_css(node)
            bx, by, bw, bh = bbox(m, w, h)
            tf = ''  # children already carry the composed matrix
            self.css.append('.%s{position:absolute;left:%s;top:%s;width:%s;height:%s;overflow:hidden;%s%s}' % (
                c, u(bx), u(by), u(bw), u(bh),
                ('border-radius:%s;' % rad) if rad != '0' else '', tf))
            self.out[-1].append('')
            idx = len(self.out[-1]) - 1
            ic = self.cls()
            self.css.append('.%s{position:absolute;left:%s;top:%s}' % (
                ic, u(-bx) if abs(bx) > 1e-6 else '0', u(-by) if abs(by) > 1e-6 else '0'))
            self.out.append([])
            for _, k in kids:
                self.walk(k, m, op)
            inner_parts = self.out.pop()
            self.out[-1][idx] = '<div class="%s"%s><div class="%s">%s</div></div>' % (c, (' ' + attrs) if attrs else '', ic, ''.join(inner_parts))
            return

        for _, k in kids:
            self.walk(k, m, op)

    # ---- primitives
    def box_css(self, m, w, h, op):
        s = 'position:absolute;left:%s;top:%s;width:%s;height:%s;' % (u(m['m02']), u(m['m12']), u(w), u(h))
        if abs(m['m00'] - 1) > 1e-6 or abs(m['m11'] - 1) > 1e-6 or abs(m['m01']) > 1e-6 or abs(m['m10']) > 1e-6:
            s += 'transform-origin:0 0;transform:matrix(%f,%f,%f,%f,0,0);' % (m['m00'], m['m10'], m['m01'], m['m11'])
        if op < 0.999:
            s += 'opacity:%.3f;' % op
        return s

    def emit_paint_box(self, node, m, w, h, op, paint, attrs=''):
        c = self.cls()
        css = '.%s{%s' % (c, self.box_css(m, w, h, op))
        if paint is None:
            paint = {'type': 'NONE'}
        if paint['type'] == 'NONE':
            pass
        elif paint['type'] == 'IMAGE':
            fn = IMAGES.get(paint['image']['hash'], 'missing.webp')
            t = paint.get('transform') or IDENT
            sx, sy = t.get('m00', 1), t.get('m11', 1)
            if paint.get('imageScaleMode') == 'STRETCH' and 0.02 < sx <= 1.001 and 0.02 < sy <= 1.001 and (
                    abs(sx - 1) > 1e-4 or abs(sy - 1) > 1e-4 or abs(t.get('m02', 0)) > 1e-4 or abs(t.get('m12', 0)) > 1e-4):
                css += "background-image:url(assets/img/%s);background-size:%s %s;background-position:%s %s;background-repeat:no-repeat;" % (
                    fn, u(w / sx), u(h / sy), u(-t.get('m02', 0) / sx * w), u(-t.get('m12', 0) / sy * h))
            else:
                css += "background-image:url(assets/img/%s);background-size:%s;background-position:center;background-repeat:no-repeat;" % (
                    fn, '100% 100%' if paint.get('imageScaleMode') == 'STRETCH' else 'cover')
        elif paint['type'] == 'SOLID':
            css += 'background-color:%s;' % rgba(paint['color'], paint.get('opacity', 1))
        elif paint['type'].startswith('GRADIENT'):
            css += 'background-image:%s;' % gradient_css(paint, w, h)
        else:
            return
        if node.get('type') == 'ELLIPSE':
            css += 'border-radius:50%;'
        else:
            r = radius_css(node)
            if r and r != '0':
                css += 'border-radius:%s;' % r
        sp = [p for p in (node.get('strokePaints') or []) if p.get('visible', True)]
        sw = node.get('strokeWeight') or 0
        if sp and sw and sp[-1]['type'] == 'SOLID':
            css += 'box-sizing:border-box;border:%s solid %s;' % (u(sw), rgba(sp[-1]['color'], sp[-1].get('opacity', 1)))
        css += shadow_css(node, as_filter=(paint['type'] == 'IMAGE'))
        css += '}'
        self.emit(css, '<div class="%s"%s></div>' % (c, (' ' + attrs) if attrs else ''))

    def emit_vector(self, node, m, w, h, op, paint, attrs=''):
        c = self.cls()
        body = []
        bounds = [1e9, 1e9, -1e9, -1e9]
        overrides = {}
        vd = node.get('vectorData') or {}
        for so in (vd.get('styleOverrideTable') or []):
            overrides[so.get('styleID')] = so
        for geom in (node.get('fillGeometry') or []):
            sid = geom.get('styleID', 0) or 0
            ov = overrides.get(sid) or {}
            paints = ov.get('fillPaints') if ov.get('fillPaints') is not None else node.get('fillPaints')
            paints = [p for p in (paints or []) if p.get('visible', True)]
            if not paints:
                continue
            p = paints[-1]
            fill = 'none'
            if p['type'] == 'SOLID':
                fill = rgba(p['color'], p.get('opacity', 1))
            elif p['type'] == 'IMAGE':
                fn = IMAGES.get(p['image']['hash'], 'missing.webp')
                pid = 'p%d' % self.n
                body.append('<defs><pattern id="%s" patternUnits="userSpaceOnUse" width="%g" height="%g"><image href="assets/img/%s" width="%g" height="%g" preserveAspectRatio="xMidYMid slice"/></pattern></defs>' % (pid, w or 1, h or 1, fn, w or 1, h or 1))
                fill = 'url(#%s)' % pid
            elif p['type'].startswith('GRADIENT'):
                gid_ = 'g%d' % self.n
                stops = sorted(p.get('stops') or [], key=lambda s: s.get('position', 0))
                st = ''.join('<stop offset="%.3f" stop-color="#%02x%02x%02x" stop-opacity="%s"/>' % (
                    s.get('position', 0), round(s['color']['r'] * 255), round(s['color']['g'] * 255),
                    round(s['color']['b'] * 255), s['color'].get('a', 1)) for s in stops)
                body.append('<defs><linearGradient id="%s" x1="0" y1="0" x2="1" y2="0">%s</linearGradient></defs>' % (gid_, st))
                fill = 'url(#%s)' % gid_
            rule = 'evenodd' if geom.get('windingRule') == 'EVENODD' else 'nonzero'
            d, bb = path_d(geom['commandsBlob'])
            bounds[0] = min(bounds[0], bb[0]); bounds[1] = min(bounds[1], bb[1])
            bounds[2] = max(bounds[2], bb[2]); bounds[3] = max(bounds[3], bb[3])
            body.append('<path d="%s" fill="%s" fill-rule="%s"/>' % (d, fill, rule))
        sp = [p for p in (node.get('strokePaints') or []) if p.get('visible', True)]
        if sp and sp[-1]['type'] == 'SOLID':
            scol = rgba(sp[-1]['color'], sp[-1].get('opacity', 1))
            for geom in (node.get('strokeGeometry') or []):
                d, bb = path_d(geom['commandsBlob'])
                bounds[0] = min(bounds[0], bb[0]); bounds[1] = min(bounds[1], bb[1])
                bounds[2] = max(bounds[2], bb[2]); bounds[3] = max(bounds[3], bb[3])
                body.append('<path d="%s" fill="%s"/>' % (d, scol))
        if not body:
            return
        bx, by = min(bounds[0], 0), min(bounds[1], 0)
        bw = max(bounds[2], w) - bx
        bh = max(bounds[3], h) - by
        # place the svg so that its local (0,0) stays where the node's box starts
        em = dict(m)
        if m['m11'] < 0:
            em['m12'] = m['m12'] - by
        else:
            em['m12'] = m['m12'] + by
        if m['m00'] < 0:
            em['m02'] = m['m02'] - bx
        else:
            em['m02'] = m['m02'] + bx
        css = '.%s{%s}' % (c, self.box_css(em, bw, bh, op))
        svg = '<svg class="%s"%s viewBox="%g %g %g %g" preserveAspectRatio="none" aria-hidden="true">%s</svg>' % (
            c, (' ' + attrs) if attrs else '', bx, by, bw, bh, ''.join(body))
        self.emit(css, svg)

    def emit_text(self, node, m, w, h, op, attrs=''):
        c = self.cls()
        chars = node['textData'].get('characters', '').replace('\u2028', '\n').replace('\u2029', '\n')
        multiline = '\n' in chars or node.get('textAutoResize') == 'WIDTH_AND_HEIGHT'
        txt = (chars.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
               .replace('\n', '<br>').replace('\u200b', '').replace('\u00a0', '&nbsp;'))
        css = '.%s{%s%s;word-break:keep-all;%s' % (
            c, self.box_css(m, w, h, op), font_css(node), 'white-space:nowrap;' if multiline else 'white-space:pre-wrap;')
        paint = top_paint(node)
        if paint:
            if paint['type'] == 'SOLID':
                css += 'color:%s;' % rgba(paint['color'], paint.get('opacity', 1))
            elif paint['type'].startswith('GRADIENT'):
                css += 'color:transparent;background-image:%s;-webkit-background-clip:text;background-clip:text;' % gradient_css(paint)
        va = node.get('textAlignVertical')
        if va == 'CENTER':
            css += 'display:flex;flex-direction:column;justify-content:center;'
        elif va == 'BOTTOM':
            css += 'display:flex;flex-direction:column;justify-content:flex-end;'
        css += '}'
        self.emit(css, '<div class="%s"%s>%s</div>' % (c, (' ' + attrs) if attrs else '', txt))

    def emit_instance(self, node, m, op):
        sd = node.get('symbolData') or {}
        sym = SYMBOLS.get(gid(sd.get('symbolID', {}))) if sd.get('symbolID') else None
        if not sym:
            return
        s = sd.get('uniformScaleFactor') or 1
        ssize = sym.get('size') or {}
        isz = node.get('size') or {}
        if ssize.get('x') and abs(s * ssize['x'] - isz.get('x', 0)) > 0.6:
            s = isz.get('x', 1) / ssize['x']
        m2 = compose(m, scale_m(s))
        for _, c in CHILDREN.get(gid(sym['guid']), []):
            self.walk(c, m2, op)


def frame_by_name(name, idx=0):
    hits = [n for n in NC if n.get('name') == name and n.get('type') in ('FRAME', 'SECTION')]
    if not hits:
        raise SystemExit('frame not found: ' + name)
    return hits[idx]


if __name__ == '__main__':
    missing = export_images(os.path.join(BASE, '..', 'assets', 'img'))
    print('missing images:', missing, 'exported:', len(IMAGES))
