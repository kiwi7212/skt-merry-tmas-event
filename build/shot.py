import sys, os
from playwright.sync_api import sync_playwright

url = sys.argv[1]
out = sys.argv[2]
width = int(sys.argv[3]) if len(sys.argv) > 3 else 840
full = (sys.argv[4] != 'clip') if len(sys.argv) > 4 else True

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome')
    pg = b.new_page(viewport={'width': width, 'height': 1100}, device_scale_factor=1)
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(url)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=out, full_page=full)
    print('console:', errs[:10])
    print('height', pg.evaluate('document.body.scrollHeight'))
    b.close()
