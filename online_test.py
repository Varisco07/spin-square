import os
from playwright.sync_api import sync_playwright
import subprocess,time
server=subprocess.Popen(['python','-m','http.server','8080','--bind','127.0.0.1'],stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--no-proxy-server','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
  url='http://127.0.0.1:8080/'
  def page():
   p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
   p.set_default_timeout(34000)
   p.on('pageerror',lambda e: print(e))
   return p
  a=page();z=page()
  a.goto(url);a.tap('#skip');a.tap('#friends');a.tap('#create')
  code=a.input_value('#roomCode');assert len(code)==6
  z.goto(url);z.tap('#skip');z.tap('#friends');z.fill('#code',code);z.tap('#join')
  for p in (a,z):p.tap('#ready')
  for p in (a,z):p.tap('#speed')
  for i in range(15):
   for p in (a,z):p.wait_for_selector('.play:has(#pause:enabled) .row')
   def reels(p):return p.eval_on_selector_all('.col img','els=>els.map(e=>e.src)')
   assert len(reels(a))==9 and reels(a)==reels(z)
   a.locator('.row').nth(i%3).tap()
   if i==14:a.wait_for_timeout(2700);print(a.inner_text('main'));a.wait_for_selector('#leave')
   z.locator('.row').nth(1).tap()
   print(i,flush=True)
  for p in (a,z):
   p.wait_for_selector('#again');print(p.inner_text('main'));p.tap('#again')
  for p in (a,z):p.wait_for_selector('.play:has(#pause:enabled) .row')
  assert reels(a)==reels(z)
  third=page();third.goto(url);third.tap('#skip');third.tap('#friends');third.fill('#code',code);third.tap('#join')
  third.get_by_text('Lobby piena',exact=False).wait_for()
  print('OK')
finally:server.terminate()
