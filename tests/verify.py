"""Browser integration and file verification. See tests/README.md for optional developer dependencies."""
import os, sys, json, time, io, zipfile, tempfile, threading, hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote
from contextlib import contextmanager
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent.parent
fixtures=root/'tests'/'fixtures'
out=Path(tempfile.mkdtemp(prefix='rdc-test-'))
results={'checks':[],'timing_seconds':{},'errors':[],'warnings':[]}
def ok(label):
 results['checks'].append(label)
 print('PASS',label,flush=True)
def mm(pts):return pts*25.4/72
def near(a,b):return abs(a-b)<.025
def physical(rect,w,h):return near(mm(rect.width),w) and near(mm(rect.height),h)
class Server(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,path):
  # Emulate a project site with an arbitrary repository prefix.
  if not path.startswith('/workspace/'):return str(root/'not-found')
  return super().translate_path(path[len('/workspace'):])
@contextmanager
def timer(label):
 start=time.perf_counter()
 yield
 results['timing_seconds'][label]=round(time.perf_counter()-start,3)
def check_files():
 for line in (root/'docs/SHA256SUMS').read_text().splitlines():
  digest,f=line.split('  ')
  assert hashlib.sha256((root/f).read_bytes()).hexdigest()==digest,f
 cfg=json.loads((root/'offline.json').read_text())
 for p in cfg['paths']:assert (root/p).is_file(),p
 doc=fitz.open(root/'docs/calibration.pdf')
 p=doc[0];assert physical(p.rect,210,297)
 for w,h in [(85.6,53.98),(35,45),(100,0),(0,100)]:
  assert any(physical(shape['rect'],w,h) for shape in p.get_drawings()),(w,h)
 ok('Asset checksums, offline paths, A4 calibration, axes and reference outlines')
def goto(studio):
 q.goto(base+'index.html?qa='+studio+'#'+studio)
 q.wait_for_selector('#fields section')
 assert q.locator('[aria-current=page]').get_attribute('data-studio')==studio
def wait(delay=0):
 if delay:q.wait_for_timeout(delay)
 q.wait_for_function("()=>document.querySelector('#busy').hidden && (document.querySelector('#viewport').hidden || !document.querySelector('#export').disabled)",timeout=90000)
def click(id,delay=0):
 q.click('#'+id)
 wait(delay)
def file(*paths):
 q.set_input_files('#files',[str(p) for p in paths])
 wait(120)
def loaded():
 q.wait_for_selector('#viewport:not([hidden])',timeout=12000)
 wait()
def select(id,value):
 q.select_option('#'+id,value);wait(320)
def fill(id,value):
 q.fill('#'+id,str(value));q.locator('#'+id).blur();wait(330)
def change(id,value):
 q.eval_on_selector('#'+id,"(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",str(value));wait(330)
def dl(button,name):
 with q.expect_download(timeout=90000) as event:q.click('#'+button)
 path=out/name
 event.value.save_as(path)
 wait()
 assert path.stat().st_size>0
 return path
def export(name,fmt=None,scope=None,layout=None):
 click('export')
 if fmt:q.select_option('#format',fmt)
 if scope:q.select_option('#scope',scope)
 if layout:q.select_option('#output',layout)
 return dl('save',name)
def reset():
 q.click('#clear');q.click('#yes')
 q.wait_for_selector('#empty:not([hidden])')
 wait(140)
def details(text):
 summary=q.locator('summary').filter(has_text=text)
 if not summary.evaluate('s=>s.parentNode.open'):summary.click()
def drag(x1,y1,x2,y2):
 r=q.locator('#handles').bounding_box()
 q.mouse.move(r['x']+r['width']*x1,r['y']+r['height']*y1)
 q.mouse.down();q.mouse.move(r['x']+r['width']*x2,r['y']+r['height']*y2,steps=9);q.mouse.up()
 wait(250)
def read(id):return q.locator('#'+id).text_content()
def text(id):return q.locator('#'+id).input_value()
def pages(path,n):
 doc=fitz.open(path)
 assert len(doc)==n,(path,len(doc))
 return doc
def test_initial():
 with timer('initial studio ready'):
  goto('passport')
 assert not q.evaluate("performance.getEntriesByType('resource').some(r=>/libraries|models/.test(r.name))")
 click('collapse',350);click('collapse',350)
 click('sound');click('sound');click('theme');assert q.locator('html').get_attribute('data-theme')=='dark'
 click('theme');click('full');click('full')
 click('guide');q.keyboard.press('Escape');q.wait_for_timeout(200)
 assert not q.locator('#dialog').is_visible()
 q.click('#browse',no_wait_after=True)
 ok('Subpath launch, lazy loading, theme, rail, sound toggle, fullscreen control, help and Escape')
 for studio in ['pvc','scanner','pdf','resize','passport']:
  q.click('[data-studio='+studio+']')
  q.wait_for_selector('[data-studio='+studio+'][aria-current]')
  q.wait_for_selector('#fields section')
 ok('All five studio navigation buttons')
 if os.getenv('RDC_CAMERA','1')=='1':
  q.click('#camera');q.wait_for_selector('#snap:enabled',timeout=9000)
  click('snap');loaded();reset();ok('Camera dialog and capture with simulated browser camera')
 bad=out/'bad.jpg';bad.write_bytes(b'<html>bad</html>')
 file(bad);assert q.locator('#viewport').is_hidden() and 'readable' in read('toast')
 oversize=out/'huge.png';buf=bytearray((fixtures/'ink.png').read_bytes());buf[16:20]=(20000).to_bytes(4,'big');oversize.write_bytes(buf)
 file(oversize);assert 'megapixel' in read('toast')
 oversized_file=out/'too-big.jpg'
 with oversized_file.open('wb') as f:f.truncate(26*1048576)
 file(oversized_file);assert 'limit' in read('toast')
 ok('Invalid format, oversized image dimensions and excessive file size rejected')
def test_passport():
 portrait=os.getenv('RDC_PORTRAIT')
 file(portrait or fixtures/'page.png');loaded()
 if portrait:
  with timer('face alignment'):click('align')
  assert float(text('zoom'))!=100,read('toast')
  q.click('#removeBG');q.click('#cancel');wait();assert 'cancelled' in read('toast')
  with timer('segmentation and edge refinement after cancellation'):click('removeBG')
  assert 'Mask active' in read('bgHint'),read('toast')
  q.click('[data-color="#db293e"]')
  red=Image.open(export('red.png','png'))
  assert red.size==(413,531) and red.getpixel((0,0))[:3]==(219,41,62),red.getpixel((0,0))
  ok('YuNet alignment, cancel/retry PP-HumanSeg, red background, exported corner pixel')
 click('before');assert 'Original' in read('readout');click('before')
 drag(.5,.5,.565,.55);assert float(text('panX'))>0
 click('undo');click('redo')
 details('Mask correction');select('brush','erase');drag(.4,.5,.6,.6)
 assert 'Mask active' in read('bgHint')
 select('brush','restore');drag(.4,.5,.6,.6);click('originalMask')
 details('Crop & position');click('turnLeft');click('turnRight');click('centre')
 details('Light & contrast')
 for id,v in [('light',10),('contrast',5),('exposure',.2),('angle',6),('zoom',125)]:change(id,v)
 click('reset')
 select('preset','small');select('units','cm');assert float(text('width'))==2.5
 select('dpi','200')
 im=Image.open(export('portrait.jpg','jpeg'))
 assert im.size==(197,236) and im.info['dpi']==(200,200),im.info
 select('dpi','600')
 im=Image.open(export('portrait.png','png'))
 assert im.size==(591,709) and near(im.info['dpi'][0],600)
 click('sheet');details('Paper & layout')
 select('paper','a5');fill('copies',3);fill('gap',4);fill('margin',9)
 doc=pages(export('photos.pdf','pdf'),1)
 assert physical(doc[0].rect,148,210)
 assert len(doc[0].get_image_info())==3
 assert all(physical(fitz.Rect(o['bbox']),25,30) for o in doc[0].get_image_info())
 select('paper','photo');select('dpi','300')
 im=Image.open(export('print.png','png'));assert im.size==(1200,1800)
 select('paper','custom');fill('paperW',198);fill('paperH',264)
 doc=pages(export('paper.pdf','pdf'),1);assert physical(doc[0].rect,198,264)
 ok('Portrait drag, brush, history, comparison, tone controls, dpi tags, A5 / 4x6 / custom layout and PDF image sizes')
 q.click('[data-studio=pvc]');q.click('#no');assert 'Passport' in read('title')
 q.click('[data-studio=pvc]');q.click('#yes');q.wait_for_selector('#cardW')
 ok('Cancel and confirm discard on switch')
def test_card():
 file(fixtures/'page.png',fixtures/'ink.png');loaded()
 click('detect');drag(.08,.09,.095,.095)
 click('result');click('turn');click('turn');click('turn');click('turn')
 click('next');click('prev');click('sheet')
 doc=pages(export('cards.pdf','pdf'),1);p=doc[0]
 assert physical(p.rect,210,297) and len(p.get_image_info())==8
 assert all(physical(fitz.Rect(i['bbox']),85.6,53.98) for i in p.get_image_info())
 select('arrange','duplex');details('Paper & layout');fill('copies',3)
 doc=pages(export('duplex.pdf','pdf'),2)
 a,b=[[fitz.Rect(i['bbox']) for i in page.get_image_info()] for page in doc]
 assert len(a)==len(b)==3
 for u,v in zip(a,b):
  assert near(u.y0,v.y0) and near(mm(u.x0+v.x1),210)
 select('direction','v');select('dpi','600');fill('calibrate',101)
 doc=pages(export('scaled.pdf','pdf'),2)
 assert physical(fitz.Rect(doc[0].get_image_info()[0]['bbox']),53.98*1.01,85.6*1.01)
 select('cardPreset','custom');fill('cardW',64);fill('cardH',44);select('dpi','300')
 select('arrange','across');click('guides',350)
 im=Image.open(export('sheet.png','png'));assert im.size==(2480,3508)
 click('removePage');click('whole');click('reset');reset()
 ok('Two-sided CR80, corner editing, rotation, duplex mirror, 600 DPI vertical scaling, custom A4 PNG and removal')
def test_scan():
 goto('scanner')
 file(fixtures/'page.png',fixtures/'rotated.jpg');loaded();click('detect');click('result')
 select('mode','gray');click('shadow',350);change('clarity',35)
 im=Image.open(export('gray.png','png','current'))
 assert im.getchannel('R').tobytes()==im.getchannel('G').tobytes()==im.getchannel('B').tobytes()
 select('mode','bw');change('threshold',13)
 im=Image.open(export('bw.png','png','current'))
 assert set(im.getchannel('R').tobytes())=={0,255}
 click('reset');click('detect');click('result')
 with timer('bilingual OCR current page'):click('ocr')
 assert 'RAJIB' in text('recognized') and 'বাংলা' in text('recognized'),text('recognized')
 assert 'বাংলা' in dl('saveText','read.txt').read_text()
 q.click('#strip button:nth-child(2)');wait(200)
 with timer('orientation four directions'):click('orient')
 assert 'Rotated' in read('toast'),read('toast')
 click('prev');click('next')
 details('PDF page size');select('pageSize','a4');fill('edge',10)
 doc=pages(export('scan.pdf','pdf'),2)
 assert all(physical(p.rect,210,297) for p in doc)
 with timer('searchable PDF single page'):
  doc=pages(export('search.pdf','search','current'),1)
 extracted=doc[0].get_text()
 assert 'RAJIB' in extracted and 'বাংলা' in extracted,extracted
 with zipfile.ZipFile(export('scan.zip','jpeg')) as z:
  assert len(z.namelist())==2 and z.testzip() is None
 ok('Scanner edge detection, grayscale, adaptive B&W pixels, text orientation, bilingual OCR, TXT, searchable A4 PDF and batch JPEG')
def test_pdf():
 goto('pdf')
 corrupt=out/'broken.pdf';corrupt.write_bytes(b'%PDF-1.7\nbroken data\n')
 file(corrupt);assert 'could not be read' in read('toast'),read('toast')
 file(fixtures/'sheets.pdf',fixtures/'ink.png',fixtures/'rotated.jpg');loaded()
 assert q.locator('#strip button').count()==5
 click('plus');click('minus');click('fit');click('turn');click('next')
 doc=pages(export('combined.pdf','pdf'),5)
 assert 'Second' in doc[0].get_text() and 'First' in doc[1].get_text() and doc[1].rotation==90
 q.locator('#strip button').nth(1).drag_to(q.locator('#strip button').nth(0));wait(350)
 fill('selection','1,3-4')
 doc=pages(export('selected.pdf','pdf'),3)
 assert 'First' in doc[0].get_text() and 'Third' in doc[1].get_text(),doc[0].get_text()
 select('paper','custom');fill('pw',210);fill('ph',297);fill('margin',18)
 doc=pages(export('framed.pdf','pdf'),3)
 assert physical(doc[0].rect,210,297) and 'First' in doc[0].get_text()
 assert all(p.get_pixmap(matrix=fitz.Matrix(.5,.5)).samples.count(b'\xff')<len(p.get_pixmap(matrix=fitz.Matrix(.5,.5)).samples) for p in doc)
 fill('selection','1-2');select('dpi','144');change('quality',65)
 for kind in ['split','jpeg','png']:
  with zipfile.ZipFile(export(kind+'.zip',kind)) as z:
   assert len(z.namelist())==2 and z.testzip() is None
   b=z.read(z.namelist()[0])
   if kind=='split':assert len(fitz.open(stream=b,filetype='pdf'))==1
   else:assert Image.open(io.BytesIO(b)).size==(920,600)
 click('export');q.select_option('#format','compress')
 q.click('#save');q.wait_for_selector('#yes')
 assert 'Source files' in read('dialogBody')
 doc=pages(dl('yes','compressed.pdf'),2);assert len(doc[0].get_images())>0
 q.click('#only');click('yes',250);assert q.locator('#strip button').count()==2
 fill('selection','1');click('rotateRange')
 q.click('#deleteRange');click('yes',250);assert q.locator('#strip button').count()==1
 file(fixtures/'ink.png');q.click('#removePage');click('yes',250)
 fill('selection','99');click('export');assert 'range' in read('toast')
 click('reset')
 ok('Corrupt PDF rejection, thumbnails, drag/drop, move, mixed merge, extract, rotate, margins, text preservation, split, JPEG, PNG, compression comparison and delete')
def test_resize():
 goto('resize')
 file(fixtures/'ink.png',fixtures/'page.png');loaded()
 click('before');click('before');fill('width',300);assert text('height')=='400'
 click('lock',350);fill('height',150);select('format','png')
 details('Signature cleanup');click('cleanup',350)
 click('export');q.select_option('#batch','one')
 im=Image.open(dl('save','signature.png'))
 assert im.size==(300,150) and im.getchannel('A').getextrema()==(0,255)
 select('format','webp')
 with zipfile.ZipFile(export('batch.zip')) as z:
  assert len(z.namelist())==2
  for name in z.namelist():assert Image.open(io.BytesIO(z.read(name))).size==(300,150)
 q.click('#strip button:nth-child(2)');wait(400);click('deleteItem',350)
 select('format','jpeg');fill('maxKB',1);fill('minKB',.5)
 click('export');q.click('#save');q.wait_for_selector('#no')
 assert 'Outside' in read('dialogTitle');click('no')
 fill('minKB',0);fill('maxKB',18)
 im=Image.open(export('target.jpg'));assert im.size==(300,150) and (out/'target.jpg').stat().st_size<=18*1024
 click('reset');reset()
 # Reproduce clearing while a new native image decode is still outstanding.
 for attempt in range(3):
  file(fixtures/'ink.png');loaded()
  q.evaluate('''()=>{const original=window.createImageBitmap;
    window.createImageBitmap=async (...args)=>{window.createImageBitmap=original;
    await new Promise(r=>setTimeout(r,650));return original(...args)}}''')
  q.click('#reset')
  q.wait_for_function("()=>document.querySelector('#export').disabled")
  reset();wait(760)
  assert q.locator('#empty').is_visible() and q.locator('#viewport').is_hidden()
 ok('Reset then immediate clear while a delayed image decode is active, three cycles')
 large=out/'large.jpg';Image.new('RGB',(6000,4000),'#459cde').save(large)
 with timer('24 MP open, default resize and JPEG export'):
  file(large);loaded();im=Image.open(export('large-result.jpg'));assert im.size==(600,800)
 reset()
 ok('Aspect lock, transparency, batch WebP ZIP, warning for impossible KB limit, JPEG target and 24 MP input')
 mem=[]
 cdp=q.context.new_cdp_session(q)
 for i in range(4):
  file(fixtures/'page.png');loaded();reset()
  cdp.send('HeapProfiler.collectGarbage')
  mem.append(cdp.send('Runtime.getHeapUsage')['usedSize'])
  assert q.locator('#preview').evaluate('e=>e.width')==1 and q.locator('#strip button').count()==0
 results['js_heap_after_clear_bytes']=mem
 ok('Repeated import and clear, preview buffer release, strip cleared and JS heap sampled')
def test_offline():
 q.goto(base);q.wait_for_selector('#fields section')
 q.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 click('offline')
 assert 'Offline files ready' in read('toast'),read('toast')
 q.context.set_offline(True)
 try:
  q.reload();q.wait_for_selector('#align')
  if os.getenv('RDC_PORTRAIT'):
   file(os.environ['RDC_PORTRAIT']);loaded();click('removeBG')
   assert 'Mask active' in read('bgHint'),read('toast')
   reset()
  q.click('[data-studio=scanner]');q.wait_for_selector('#ocr')
  file(fixtures/'page.png');loaded();click('ocr')
  assert 'বাংলা' in text('recognized')
  click('close',190);reset()
  q.click('[data-studio=pdf]');q.wait_for_selector('#selection')
  file(fixtures/'sheets.pdf');loaded();pages(export('offline.pdf','pdf'),3)
  ok('Offline save, disconnected reload, local model inference when supplied, OCR and PDF read/export')
 finally:q.context.set_offline(False)
def test_mobile():
 q.emulate_media(reduced_motion='reduce')
 for w,h in [(360,760),(390,844),(810,1080)]:
  q.set_viewport_size({'width':w,'height':h})
  for name in ['passport','pvc','scanner','pdf','resize']:
   goto(name)
   assert q.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,name)
   click('collapse')
   assert q.locator('#nav').is_visible()
   q.keyboard.press('Escape')
   assert not q.locator('#nav').is_visible()
   assert q.locator('#empty').evaluate("e=>getComputedStyle(e).animationName")=='none'
   if w==390:
    file(fixtures/'ink.png');loaded();assert q.locator('#preview').bounding_box()['width']>30
    assert q.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,name,'loaded')
    q.screenshot(path=out/(name+'-mobile.png'))
 ok('Five studios at 360, 390 and 810 CSS px, reduced motion, mobile drawer and 390 px loaded previews')
def main():
 global q,base
 os.chdir(root)
 check_files()
 server=ThreadingHTTPServer(('127.0.0.1',0),Server)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base='http://127.0.0.1:'+str(server.server_port)+'/workspace/'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,executable_path=os.getenv('RDC_BROWSER'),args=['--disable-dev-shm-usage','--disable-gpu','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
  results['browser']=browser.version
  q=browser.new_page(viewport={'width':1366,'height':820})
  q.set_default_timeout(20000)
  q.on('pageerror',lambda e:results['errors'].append(str(e)[:240]))
  q.on('console',lambda m:results['errors' if m.type=='error' else 'warnings'].append(m.text[:160]) if m.type in ['error','warning'] else None)
  q.on('request',lambda r:results['errors'].append('Unexpected destination: '+r.url[:80]) if not r.url.startswith((base,'data:','blob:')) else None)
  try:
   test_initial()
   results['raf_sample_ms']=q.evaluate("""async()=>{let start=performance.now();document.querySelector('#collapse').click();
   for(let i=0;i<45;i++)await new Promise(requestAnimationFrame);
   document.querySelector('#collapse').click();return Math.round(performance.now()-start)}""")
   wait(330)
   test_passport();test_card();test_scan();test_pdf();test_resize();test_offline();test_mobile()
   assert not results['errors'],results['errors']
   ok('No unhandled page errors, console errors or unexpected network destinations in the page trace')
   results['status']='passed'
  except Exception:
   print('Last UI:',q.url,q.evaluate("document.body?.innerText.slice(-360)"),results['errors'][:4])
   q.screenshot(path=out/'failure.png')
   results['status']='failed';raise
  finally:
   results['warnings']=sorted(set(results['warnings']))
   (out/'events.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
   print('Results',out,flush=True);browser.close();server.shutdown()
if __name__=='__main__':main()
