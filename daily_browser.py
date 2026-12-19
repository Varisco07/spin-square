from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(__file__).parent)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport=dict(width=320,height=568),has_touch=True)
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(f'http://127.0.0.1:{server.server_port}/')
    p.wait_for_selector('html[data-offline="ready"]')
    p.tap('#skip')
    p.context.set_offline(True)
    def db():return p.evaluate("JSON.parse(localStorage['spin-square-v1'])")
    def shot(name):
        p.wait_for_timeout(450)
        p.screenshot(path='/tmp/'+name+'.png')
        print(name,p.evaluate("Array.from(document.querySelectorAll('button,.panel,.home')).filter(e=>e.getBoundingClientRect().bottom>innerHeight+1||e.scrollHeight>e.clientHeight+1).map(e=>[e.id,e.className,e.scrollHeight,e.clientHeight])"))
    p.tap('#play');p.tap('#pause');p.tap('#settings');p.tap('#reduce');p.tap('#back')
    p.tap('#resume');p.tap('.lever');p.wait_for_selector('.row')
    arcade=db()
    p.tap('#pause');p.tap('#menu')
    shot('daily-home')
    p.tap('#daily');shot('daily-menu')
    p.tap('#challenge');p.tap('.lever');p.wait_for_selector('.row')
    run=db()['daily']['g']
    p.tap('#pause');p.tap('#menu');p.tap('#stats');p.tap('#stat1')
    assert p.get_attribute('#stat1','aria-pressed') == 'true'
    p.tap('#back');p.tap('#daily');p.tap('#challenge')
    assert db()['daily']['g']==run
    p.reload();p.tap('#daily');p.tap('#challenge')
    assert db()['daily']['g']==run
    p.tap('.row')
    p.wait_for_selector('.board .cell img')
    p.evaluate("""()=>{const d=JSON.parse(localStorage['spin-square-v1']);Object.assign(d.daily.g,{phase:'full',n:5,rounds:[100,0,400,0],score:500,wins:2,lives:1,rows:[[0,1,0],[1,1,1],[2,1,3]]});localStorage['spin-square-v1']=JSON.stringify(d)}""")
    p.reload();p.tap('#daily');p.tap('#challenge')
    p.wait_for_selector('#share')
    shot('daily-over')
    p.tap('#share');p.wait_for_selector('#preview a')
    shot('daily-share')
    with p.expect_download() as download:p.click('#preview a')
    download.value.save_as('/tmp/spin-card.png')
    p.tap('#back');p.tap('#menu')
    p.tap('#daily');p.tap('#challenge')
    assert db()['daily']['s']['games']==1
    assert db()['daily']['history'][0]['score']==4100
    p.tap('#menu');p.tap('#resume')
    assert db()['arcade']==arcade['arcade']
    assert not errors,errors
    print('Daily offline, image export, arcade restore OK')
    b.close()
    server.shutdown()
