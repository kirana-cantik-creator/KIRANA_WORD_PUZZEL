"""Uji alur di Chromium ponsel.  python3 tests/e2e.py  (butuh playwright)"""
import asyncio, subprocess, sys, json, os, time
from playwright.async_api import async_playwright
OUT=os.environ.get('SHOTS','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
fails=[]
def check(c,m):
    print(('OK   ' if c else 'GAGAL'),m)
    if not c: fails.append(m)
async def drag(pg,path):
    pts=[]
    for i in path:
        b=await pg.locator(f'.cell[data-i="{i}"]').bounding_box(); pts.append((b['x']+b['width']/2,b['y']+b['height']/2))
    await pg.mouse.move(*pts[0]); await pg.mouse.down()
    for p in pts[1:]: await pg.mouse.move(*p,steps=6)
    await pg.mouse.up()
async def solve(pg):
    for _ in range(40):
        p=await pg.evaluate('(()=>{const P=Game.puzzle;if(!P)return null;const i=P.words.findIndex((w,i)=>!P.found.some(f=>f.i===i));return i<0?null:P.paths[i]})()')
        if p is None: return
        await drag(pg,p)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8765'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
    async with async_playwright() as pw:
        br=await pw.chromium.launch()
        ctx=await br.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,accept_downloads=True,reduced_motion='reduce')
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        url='http://localhost:8765/index.html'
        await pg.goto(url); await pg.wait_for_selector('.logo'); await pg.screenshot(path=f'{OUT}/1menu.png')
        await pg.click('[data-a=login]'); await pg.click('#modal [data-a=close]')
        check(await pg.evaluate('Store.state.coins')==120,'hadiah login')
        await pg.click('[data-a=play]'); await solve(pg)
        await pg.wait_for_selector('.win'); await pg.screenshot(path=f'{OUT}/2win.png')
        check(await pg.evaluate('Store.state.stars[1]===3 && Store.state.unlocked===2'),'level 1 selesai dengan geser')
        await pg.click('[data-g=next]'); 
        # satu kata, lalu reload
        await drag(pg,await pg.evaluate('Game.puzzle.paths[0]'))
        await pg.wait_for_timeout(300); coins=await pg.evaluate('Store.state.coins')
        await pg.reload(); await pg.wait_for_selector('.logo')
        check(await pg.evaluate('Store.state.resume.found.length===1 && Store.state.unlocked===2') and await pg.evaluate('Store.state.coins')==coins,'progres bertahan setelah reload')
        await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_selector('.logo')
        check(await pg.evaluate('Store.state.unlocked')==2,'pulih dari IndexedDB saat localStorage kosong')
        await pg.click('[data-a=resume]')
        # petunjuk
        await pg.click('[data-g=letter]'); check(await pg.locator('.cell.mark').count()==1,'petunjuk huruf')
        await pg.click('[data-g=locate]'); check(await pg.locator('.cell.mark').count()>=2,'petunjuk lokasi')
        await pg.click('[data-g=reset]'); check(await pg.evaluate('Game.puzzle.found.length')==0,'reset')
        await pg.click('[data-g=shuffle]')
        check(await pg.evaluate('(()=>{const P=Game.puzzle;return LEVELS.validate(P.grid,P.size,P.words,P.paths)})()'),'acak tetap bisa diselesaikan')
        # geser balik
        p=await pg.evaluate('Game.puzzle.paths[0]')
        await drag(pg,[p[0],p[1],p[0]]); check(await pg.evaluate('Game.puzzle.found.length')==0,'geser balik membatalkan')
        await pg.click('[data-g=clear]') if await pg.locator('[data-g=clear]').is_visible() else None
        # keyboard
        await pg.keyboard.type(await pg.evaluate('Game.puzzle.words[0]')); await pg.keyboard.press('Enter')
        check(await pg.evaluate('Game.puzzle.found.length')==1,'input keyboard')
        await pg.click('[data-g=pause]'); check(await pg.locator('#modal .card').is_visible(),'jeda'); await pg.click('[data-g=resume]')
        await pg.evaluate('Store.state.coins=0'); await pg.click('[data-g=solve]'); check(await pg.evaluate('Game.puzzle.found.length')==1 and await pg.evaluate('Store.state.coins')==0,'koin kurang: bantuan ditolak')
        await pg.evaluate('Store.state.coins=500'); await pg.click('[data-g=solve]'); await pg.wait_for_selector('.win'); check(True,'buka kata sampai selesai')
        await pg.click('[data-g=exit]'); await pg.screenshot(path=f'{OUT}/3map.png')
        await pg.go_back(); await pg.wait_for_selector('.logo'); check(True,'tombol Back ke menu')
        # papan besar & semua mode
        await pg.evaluate('Store.state.unlocked=2000; Game.classic(1990)'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/4big.png')
        await solve(pg); await pg.wait_for_selector('.win'); check(True,'level 1990 (8x8) selesai dengan geser')
        for name,call in [('harian','Game.daily()'),('kategori',"Game.category('hewan')"),('santai','Game.zen(3)'),('otak','Game.brain()'),('tanpa batas','Game.endless()')]:
            await pg.evaluate('UI.close();'+call); await solve(pg); await pg.wait_for_selector('.win'); check(True,'mode '+name)
        await pg.evaluate('UI.close();Game.time(60)'); await solve(pg); await pg.wait_for_timeout(1000)
        check(await pg.evaluate('Game.puzzle.solved')==1,'mode waktu lanjut puzzle')
        await pg.evaluate('Game.puzzle.left=100'); await pg.wait_for_selector('[data-g=again]'); check(True,'waktu habis')
        await pg.click('[data-g=exit]')
        await pg.goto(url); await pg.wait_for_selector('.logo')
        for v in ['categories','time','zen','achievements','shop','ranking','settings','about']:
            sel=f'[data-a=nav][data-v={v}]'
            await pg.click(sel); n=len((await pg.inner_text('#app')).strip())
            await pg.screenshot(path=f'{OUT}/s-{v}.png'); check(n>40,'layar '+v)
            if v=='shop':
                await pg.click('[data-a=buy][data-v=letter5]'); await pg.click('#yes'); check(await pg.evaluate('Store.state.inventory.letter')>=5,'beli di toko')
            if v=='settings':
                async with pg.expect_download() as d: await pg.click('[data-a=backup]')
                f=await (await d.value).path(); u=await pg.evaluate('Store.state.unlocked')
                await pg.click('[data-a=reset]'); await pg.click('#yes'); check(await pg.evaluate('Store.state.unlocked')==1,'reset progres')
                await pg.set_input_files('#file',f); await pg.wait_for_timeout(400); check(await pg.evaluate('Store.state.unlocked')==u,'restore backup')
                await pg.set_input_files('#file',{'name':'x.json','mimeType':'application/json','buffer':b'{rusak'}); await pg.wait_for_timeout(300)
                check(await pg.evaluate('Store.state.unlocked')==u,'file rusak ditolak')
            await pg.click('[data-a=back]'); await pg.wait_for_selector('.logo')
        for w,h in [(320,568),(360,640),(412,915),(800,1280),(780,390)]:
            await pg.set_viewport_size({'width':w,'height':h}); await pg.evaluate('UI.close();Game.zen(8)'); await pg.wait_for_timeout(300)
            r=await pg.evaluate('(()=>{const b=document.querySelector(".board").getBoundingClientRect(),t=document.querySelector(".tools").getBoundingClientRect();return [b.left,b.top,b.right,b.bottom,t.top,t.bottom,t.right,b.width]})()')
            ok=r[0]>=0 and r[1]>=0 and r[2]<=w and r[3]<=h and r[5]<=h+1 and r[6]<=w and (w>h or r[3]<=r[4]+1)
            await pg.screenshot(path=f'{OUT}/v{w}x{h}.png'); check(ok,f'tampilan {w}x{h} papan {r[7]:.0f}px')
        await pg.set_viewport_size({'width':390,'height':780}); await pg.goto(url); await pg.evaluate('navigator.serviceWorker.ready'); await pg.wait_for_timeout(800)
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_selector('.logo'); await pg.click('[data-a=play]')
        check(await pg.locator('.cell').count()>0,'berjalan offline')
        check(not errs,'tanpa error JavaScript '+str(errs[:5]))
        await br.close()
    srv.kill(); print('GAGAL:',fails); sys.exit(1 if fails else 0)
asyncio.run(main())
