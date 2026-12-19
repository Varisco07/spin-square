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
    p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(f'http://127.0.0.1:{server.server_port}/')
    def db():return p.evaluate("JSON.parse(localStorage['spin-square-v1'])")
    def shot(name):
        p.wait_for_timeout(320)
        p.screenshot(path='/tmp/arc-'+name+'.png')
        print(name,p.evaluate("Array.from(document.querySelectorAll('button,.panel,.home,.play')).filter(e=>e.getBoundingClientRect().bottom>innerHeight+1||e.getBoundingClientRect().top< -1||e.scrollHeight>e.clientHeight+1).map(e=>[e.id,e.className,e.scrollHeight,e.clientHeight])"))
    p.tap('#skip')
    shot("menu")
    p.touchscreen.tap(195,180);p.touchscreen.tap(195,180)
    assert p.evaluate("window.visualViewport.scale") == 1
    assert p.evaluate("!document.body.dispatchEvent(new MouseEvent('dblclick',{cancelable:true,bubbles:true}))")
    p.tap('#play');p.tap('#pause');p.tap('#settings');p.tap('#powerGuide');shot('info');p.tap('#back');p.tap('#back');p.tap('#resume');p.tap('#speed')
    p.tap('.lever');p.wait_for_selector('.row')
    p.tap('#life');assert db()['arcade']['g']['lives']==4
    p.tap('#reroll');p.wait_for_selector('.row')
    p.tap('#swap')
    p.tap('.edit')
    initial=db()['arcade']['g']['reels']
    index=next(i for i,v in enumerate(initial) if v!=initial[0])
    p.locator('.edit').nth(index%3*3+index//3).tap()
    assert db()['arcade']['g']['reels'][0]==initial[index]
    p.tap('#double');p.tap('.edit')
    p.tap('#wild');p.locator('.edit').nth(3).tap()
    p.locator('.row').first.hover()
    p.wait_for_selector('.preview')
    shot('mouse')
    p.mouse.move(0,0)
    cdp=p.context.new_cdp_session(p)
    rect=p.locator('.row').first.bounding_box()
    cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=rect['x']+45,y=rect['y']+30)]))
    p.wait_for_selector('.preview')
    cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    p.wait_for_timeout(300)
    assert db()['arcade']['g']['phase']=='choose'
    assert not p.locator('.preview').count()
    p.tap('.row')
    p.wait_for_selector('.lever.live')
    assert db()['arcade']['g']['rows'][1][1]==18
    for w,h in [(320,568),(412,915),(844,390),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h));shot(str(w))
        box=p.locator('.lever').bounding_box()
        assert 0<=box['x'] and box['x']+box['width']<=w
    p.set_viewport_size(dict(width=390,height=844))
    p.tap('.lever');p.tap('.row');p.wait_for_selector('.lever.live')
    p.tap('.lever');p.tap('.row');p.wait_for_selector('.lever.live')
    assert db()['arcade']['s']['total']==1 and db()['s']['total']==0
    p.tap('#pause');p.tap('#review');shot('review')
    p.tap('#back');p.tap('#stats')
    assert p.get_attribute('#stat0','aria-pressed') == 'true'
    p.tap('#back');p.tap('#progress');shot('goals')
    p.evaluate("""()=>{let d=JSON.parse(localStorage['spin-square-v1']); d.progress.balance=3000;localStorage['spin-square-v1']=JSON.stringify(d)}""")
    p.reload();p.tap('#resume');p.tap('#pause');p.tap('#progress');p.tap('#themes');p.tap('#theme1');p.tap('#buy')
    assert db()['progress']['balance']==500
    p.reload();p.tap('#resume');shot('theme')
    assert db()['progress']['theme']==1
    assert not errors,errors
    print('Arcade touch and desktop OK')
    b.close()
    server.shutdown()
