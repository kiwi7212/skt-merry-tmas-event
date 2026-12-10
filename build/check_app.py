import sys, os, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

CHROME = '/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'
ROOT = '/workspace/work/skt-merry-tmas'
OUT = os.path.join(ROOT, 'shots')

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
httpd = socketserver.TCPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % port


def shot(width, name, full=True, steps=None, height=1100):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME)
        pg = b.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.goto(URL, wait_until='networkidle')
        pg.wait_for_timeout(1400)
        if steps:
            steps(pg)
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, name), full_page=full)
        print(name, 'err:', errs[:6])
        b.close()


if __name__ == '__main__':
    shot(840, 'app-840.png', True)
    shot(390, 'app-390.png', True, height=844)
