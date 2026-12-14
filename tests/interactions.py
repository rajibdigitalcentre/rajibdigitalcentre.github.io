"""Additional checks through the supplied loopback launcher. Set RDC_BROWSER if needed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import tempfile,os,sys,subprocess,re,io,zipfile,json,hashlib
root=Path(__file__).resolve().parents[1]
tmp=Path(tempfile.mkdtemp(prefix='rdc-interactions-'))
testimg=root/'tests/fixtures/page.png'
other=root/'tests/fixtures/ink.png'
server=subprocess.Popen([sys.executable,'-u',str(root/'run_local.py')],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env={**os.environ,'BROWSER':'true'},text=True)
results=[]
def passed(key):
 print('PASS',key,flush=True)
 results.append(key)
try:
 base=server.stdout.readline().strip().split()[-1]
 assert base.startswith('http:')
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('RDC_BROWSER'),headless=True,args=['--disable-gpu','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
  q=browser.new_page(viewport={'width':1280,'height':760})
  errors=[]
  q.on('pageerror',lambda e:errors.append(str(e)[:170]))
  q.on('console',lambda m:errors.append(m.text[:170]) if m.type=='error' else None)
  q.set_default_timeout(30000)
  def wait(t=150):
   q.wait_for_timeout(t)
   q.wait_for_function("()=>document.querySelector('#busy').hidden && (document.querySelector('#viewport').hidden || !document.querySelector('#export').disabled)")
  def click(id):q.click('#'+id);wait()
  def studio(id):
   q.goto(base+'index.html?open='+id+'#'+id)
   q.wait_for_selector('[data-studio='+id+'][aria-current]')
   q.wait_for_selector('#fields section')
  def get(name):
   with q.expect_download(timeout=60000) as req:q.click('#save')
   req.value.save_as(tmp/name)
   wait()
   return tmp/name
  try:
   studio('passport')
   with q.expect_file_chooser() as choice:q.keyboard.press('Control+o')
   choice.value.set_files(str(testimg));wait(400)
   assert q.locator('#preview').is_visible()
   q.keyboard.press('Control+s');q.wait_for_selector('#save')
   click('close');assert not q.locator('#dialog').is_visible()
   q.keyboard.press('f');q.wait_for_timeout(300);q.keyboard.press('f');q.wait_for_timeout(200)
   click('plus');q.keyboard.press('0');assert q.text_content('#fit')=='Fit'
   with q.expect_file_chooser() as choice:q.click('#add')
   choice.value.set_files(str(testimg));wait(400)
   q.click('[data-color="#ffffff"]');assert q.input_value('#bg')=='#ffffff'
   q.keyboard.press('Control+z');assert q.input_value('#bg')!='#ffffff'
   q.keyboard.press('Control+y');assert q.input_value('#bg')=='#ffffff'
   passed('Launcher, Add file, Ctrl O, Ctrl S, close button, F, 0, Ctrl Z, Ctrl Y and white swatch')
   q.select_option('#units','in');q.select_option('#preset','square');q.select_option('#dpi','600')
   q.click('summary:has-text("Paper & layout")')
   q.fill('#copies','1');q.locator('#copies').blur();wait(350)
   click('export');q.select_option('#output','print');q.select_option('#format','jpeg')
   sheet=Image.open(get('large.jpg'));assert sheet.size==(4961,7016) and sheet.info['dpi']==(600,600)
   passed('A4 600 DPI raster at 4961 by 7016 pixels using a 2 inch portrait')
   studio('scanner');click('camera')
   with q.expect_file_chooser() as chooser:q.click('#pickCamera')
   chooser.value.set_files(str(testimg));wait(450)
   click('whole');click('result');click('removePage')
   assert q.locator('#empty').is_visible()
   passed('Camera file picker fallback, full-frame scan and removal')
   studio('resize')
   q.evaluate("""async()=>{const f=await fetch('./tests/fixtures/ink.png').then(r=>r.blob());const d=new DataTransfer();d.items.add(new File([f],'ink.png',{type:'image/png'}));const s=document.querySelector('#stage');for(const e of ['dragover','drop'])s.dispatchEvent(new DragEvent(e,{dataTransfer:d,bubbles:true,cancelable:true}))}""")
   wait(420);q.wait_for_selector('#viewport:not([hidden])')
   q.select_option('#preset','sign');wait(500)
   q.select_option('#fitMode','cover');wait(450)
   click('turnRight');click('turnLeft');click('centre')
   q.fill('#minKB','600');q.locator('#minKB').blur();wait(400)
   click('export');q.click('#save');q.wait_for_selector('#yes')
   assert 'Outside' in q.text_content('#dialogTitle')
   with q.expect_download() as ev:q.click('#yes')
   ev.value.save_as(tmp/'fallback.jpg')
   assert Image.open(tmp/'fallback.jpg').size==(140,60)
   passed('File drop, signature preset, crop, rotate and explicit out-of-range download')
   studio('pdf')
   q.set_input_files('#files',str(root/'tests/fixtures/sheets.pdf'));wait(550)
   q.fill('#selection','3,1');q.click('#only');click('yes')
   assert q.locator('#strip button').count()==2
   click('export');q.select_option('#format','compress')
   q.click('#save');q.wait_for_selector('#no');click('no')
   assert not q.locator('#dialog').is_visible()
   passed('PDF selection reorder, compression comparison and cancel')
   assert not errors,errors
   passed('No uncaught page or console errors during supplementary tests')
  except Exception:
   q.screenshot(path=tmp/'failure.png')
   print('Failure',q.evaluate('document.body.innerText.slice(-300)'),errors,tmp)
   raise
  finally:
   (tmp/'extra.json').write_text(json.dumps({'browser':browser.version,'checks':results,'errors':errors},indent=2)+'\n')
   print('Results',tmp,flush=True)
   browser.close()
finally:
 server.terminate();server.wait(timeout=6)
