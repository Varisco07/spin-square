from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 p.on('pageerror',lambda e: print(e))
 p.goto('http://127.0.0.1:8081/')
 p.tap('#skip')
 p.context.set_offline(True)
 p.wait_for_timeout(500)
 p.screenshot(path='/tmp/home.jpg')
 p.click('#play',timeout=1500)
 p.wait_for_timeout(500)
 p.screenshot(path='/tmp/play.jpg')
 p.set_default_timeout(3500)
 def state():return p.evaluate("JSON.parse(localStorage['spin-square-v1'])")
 p.tap('.lever')
 before=state()["arcade"]['g']
 assert before['phase']=='rolling'
 p.evaluate("document.querySelector('.lever').click()")
 assert state()["arcade"]['g']==before
 p.context.set_offline(False)
 p.reload()
 p.context.set_offline(True)
 p.tap('#resume')
 assert state()["arcade"]['g']['reels']==before['reels']
 p.wait_for_timeout(450)
 p.screenshot(path='/tmp/choose.jpg')
 p.evaluate("document.querySelectorAll('.row').forEach(x=>x.click())")
 p.wait_for_timeout(500)
 assert state()["arcade"]['g']['rows']==[None,before['reels'][:3]]
 p.tap('#pause')
 p.tap('#settings')
 p.tap('#reduce')
 p.tap('#lang')
 p.tap('#back')
 p.tap('#resume')
 for i in range(2):
  p.tap('.lever')
  p.tap('.row:nth-last-child(2)')
 p.wait_for_selector(".lever.live")
 print(state())
 assert state()["arcade"]['s']['total']==1
 p.tap('#pause')
 p.tap('#menu');p.tap('#stats')
 assert p.get_attribute('#stat0','aria-pressed')=='true'
 p.tap('#back');p.tap('#resume');p.tap('#pause')
 p.tap('#settings')
 p.tap('#reset')
 p.tap('#yes')
 assert state()["arcade"]['g']==None
 for w,h in [(320,568),(412,915),(1366,768)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(450)
  p.screenshot(path='/tmp/menu%d.jpg'%w)
 p.set_viewport_size(dict(width=320,height=568))
 p.tap('#play')
 p.wait_for_timeout(450)
 p.screenshot(path='/tmp/short.jpg')
 def fixture(rows,lives):
  p.evaluate("""([rows,lives])=>{
   const d=JSON.parse(localStorage['spin-square-v1'])
   Object.assign(d.arcade.g,{rows,lives,phase:'full'})
   localStorage['spin-square-v1']=JSON.stringify(d)
  }""",[rows,lives])
  p.context.set_offline(False)
  p.reload()
  p.context.set_offline(True)
  p.tap('#resume')
 fixture([[0]*3]*3,3)
 p.wait_for_timeout(2050)
 assert state()["arcade"]['s']['record']==4800
 assert state()["arcade"]["g"]["lives"]==4
 assert 'PERFECT SQUARE' in p.inner_text('body')
 p.wait_for_selector(".lever.live",timeout=6000)
 fixture([[0,1,2],[1,2,3],[3,0,1]],1)
 p.wait_for_selector('#again')
 p.wait_for_timeout(400)
 p.screenshot(path='/tmp/end.jpg')
 p.tap('#again')
 assert state()["arcade"]['g']['score']==0 and state()["arcade"]['s']['record']==4800
 assert state()["arcade"]["g"]["lives"]==3
 print('OK')
 p.wait_for_timeout(500)
 box=p.locator('.lever').bounding_box()
 x,y=box['x']+box['width']/2,box['y']+25
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y+40,steps=6);p.mouse.up()
 p.wait_for_selector('.row')
 assert state()["arcade"]['g']['phase']=='choose'
 assert p.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
 print('drag and raster OK')
