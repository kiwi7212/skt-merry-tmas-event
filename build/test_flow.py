import os, threading, functools, http.server, socketserver, sys
from playwright.sync_api import sync_playwright

CHROME = '/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'
ROOT = '/workspace/work/skt-merry-tmas'
OUT = os.path.join(ROOT, 'shots')

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
httpd = socketserver.TCPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % port

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    pg = b.new_page(viewport={'width': 840, 'height': 1100}, device_scale_factor=1)
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(URL, wait_until='networkidle')
    pg.wait_for_timeout(1200)

    # 1. CTA -> auth popup
    pg.click('[data-role="cta"]')
    pg.wait_for_timeout(600)
    pg.screenshot(path=os.path.join(OUT, 'i1-auth.png'))
    print('auth open:', pg.is_visible('#ov-auth'))

    # 2. fill
    pg.fill('[data-role="field"][data-field="name"] input', '윤보한')
    pg.fill('[data-role="field"][data-field="phone"] input', '01071337287')
    pg.click('[data-role="agree"]')
    pg.wait_for_timeout(200)
    pg.screenshot(path=os.path.join(OUT, 'i2-auth-filled.png'))
    pg.click('[data-role="auth-submit"]')
    pg.wait_for_timeout(1400)
    pg.screenshot(path=os.path.join(OUT, 'i3-lit.png'))
    print('dim lit:', pg.eval_on_selector('[data-role="dim"]', 'el => el.classList.contains("is-lit")'))
    print('dots:', pg.eval_on_selector_all('.clover-step .dot', 'els => els.length'))

    # 3. clovers
    for i in range(3):
        pg.eval_on_selector('[data-role="clover"][data-clover="%d"]' % (i + 1), 'el => el.click()')
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(OUT, 'i4-clover-%d.png' % (i + 1)))
    pg.wait_for_timeout(1400)
    pg.screenshot(path=os.path.join(OUT, 'i5-m1done.png'))
    print('m1done open:', pg.is_visible('#ov-m1done'))

    # 4. mission 2
    pg.click('#ov-m1done [data-role="popup-primary"]')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'i6-m2.png'))
    print('m2 open:', pg.is_visible('#ov-m2'))
    pg.click('#ov-m2 [data-role="pick"][data-idx="0"]')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'i7-m2b.png'))
    print('m2b open:', pg.is_visible('#ov-m2b'))
    pg.click('#ov-m2b [data-role="m2-make"]')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, 'i8-m2c.png'))
    print('m2c open:', pg.is_visible('#ov-m2c'))
    pg.click('#ov-m2c [data-role="m2-done"]')
    pg.wait_for_timeout(1400)
    pg.screenshot(path=os.path.join(OUT, 'i9-done.png'))
    print('done open:', pg.is_visible('#ov-done'))

    # close and check accordion
    pg.click('#ov-done [data-role="popup-primary"]')
    pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('notice').scrollIntoView()")
    pg.wait_for_timeout(700)
    pg.click('[data-role="acc"][data-acc="0"]')
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.path.join(OUT, 'i10-acc.png'))
    print('errors:', errs[:8])
    b.close()
