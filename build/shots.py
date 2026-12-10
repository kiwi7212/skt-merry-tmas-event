import sys, os, subprocess
from playwright.sync_api import sync_playwright

CHROME = '/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'
jobs = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for job in jobs:
        src, out, w = job.split('|')
        pg = b.new_page(viewport={'width': int(w), 'height': 900}, device_scale_factor=1)
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto('file://' + os.path.abspath(src))
        pg.wait_for_timeout(1200)
        pg.screenshot(path=out, full_page=True)
        print(out, pg.evaluate('document.body.scrollHeight'), 'errors:', errs[:3])
        pg.close()
    b.close()
