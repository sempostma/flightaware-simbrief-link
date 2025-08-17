#!/usr/bin/env node
// Simplified screenshot script:
// - Fixed viewport 1280x800
// - Clicks explicit cookie accept button by id if present
// - 100ms wait BEFORE adding highlight ring
// - Captures one viewport PNG per URL
// - After first screenshot, produces a 440x280 cropped variant (zoom) using sharp
// - Minimal logic only

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'screenshots');
if (!fs.existsSync(distDir)) { console.error('dist/ missing. Run build first.'); process.exit(1); }
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

const urls = (process.argv.slice(2).filter(u => /^https?:\/\//i.test(u))).length
  ? process.argv.slice(2).filter(u => /^https?:\/\//i.test(u))
  : [
      'https://flightaware.com/live/flight/DAL993',
      'https://www.flightaware.com/live/flight/FGXLH',
      'https://flightaware.com/live/flight/MBU6441'
    ];
const sanitize = s => s.replace(/[^a-z0-9]+/gi,'_').replace(/^_+|_+$/g,'').slice(0,80);

async function addHighlight(page){
  await page.evaluate(() => {
    const btn = document.querySelector('.fa-sb-button');
    if(!btn) return;
    if(document.getElementById('fa-sb-highlight-overlay')) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width,r.height)+24;
    const cx = r.left + r.width/2;
    const cy = r.top + r.height/2;
    const ring = document.createElement('div');
    ring.id='fa-sb-highlight-overlay';
    Object.assign(ring.style,{
      position:'fixed',left:(cx-size/2)+'px',top:(cy-size/2)+'px',width:size+'px',height:size+'px',
      border:'6px solid #FFB400',borderRadius:'50%',background:'rgba(255,180,0,0.10)',
      boxShadow:'0 0 10px 4px rgba(255,180,0,0.6)',pointerEvents:'none',zIndex:2147483647
    });
    document.documentElement.appendChild(ring);
  });
}

async function run(){
  const browser = await puppeteer.launch({
    headless:false,
    args:[`--disable-extensions-except=${distDir}`,`--load-extension=${distDir}`],
    defaultViewport:{width:1280,height:800}
  });
  const screenshots=[]; // { file, ring?: {x,y,width,height} }
  for(const url of urls){
    const page = await browser.newPage();
    console.log('> Navigate', url);
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
    // Robust cookie accept: poll up to 10s, then wait 1.1s after click for animation removal
    const accepted = await (async () => {
      const deadline = Date.now() + 2000; // reduced from 10s -> 2s
      while(Date.now() < deadline){
        const clicked = await page.evaluate(()=>{ const b = document.getElementById('onetrust-accept-btn-handler'); if(b){ b.click(); return true;} return false; });
        if(clicked){
          await new Promise(r=>setTimeout(r,1100)); // allow banner hide animation (~1s)
          return true;
        }
        await new Promise(r=>setTimeout(r,250));
      }
      return false;
    })();
    if(accepted) console.log('> Cookie banner accepted'); else console.log('> Cookie banner not found');
    // Wait up to 20s for our button
    let found=null; const start=Date.now();
    while(Date.now()-start<20000){
      found = await page.$('.fa-sb-button');
      if(found) break; await new Promise(r=>setTimeout(r,500));
    }
    if(!found){ console.warn('! Button not found', url); await page.close(); continue; }
    await new Promise(r=>setTimeout(r,100)); // pre-highlight wait
    await addHighlight(page);
    await new Promise(r=>setTimeout(r,200)); // paint
    // Get ring position (after paint)
    const ring = await page.evaluate(()=>{
      const el=document.getElementById('fa-sb-highlight-overlay');
      if(!el) return null; const r=el.getBoundingClientRect();
      return {x:Math.round(r.left), y:Math.round(r.top), width:Math.round(r.width), height:Math.round(r.height)};
    });
    const file = path.join(outDir, sanitize(url)+'.png');
    await page.screenshot({path:file});
    console.log('Saved', file, ring?`(ring at ${ring.x},${ring.y} ${ring.width}x${ring.height})`:'' );
    screenshots.push({file, ring});
    await page.close();
  }
  await browser.close();
  // Create cropped variant (440x280) from first screenshot if available
  if(screenshots.length){
    const first = screenshots[0];
    const cropOut = first.file.replace(/\.png$/, '_crop_440x280.png');
    try{
      const image = sharp(first.file);
      const meta = await image.metadata();
      const W = meta.width||1280, H= meta.height||800;
      const cw=440,ch=280;
      let left, top;
      if(first.ring){
        const cx = first.ring.x + first.ring.width/2;
        const cy = first.ring.y + first.ring.height/2;
        left = Math.round(cx - cw/2);
        top = Math.round(cy - ch/2);
      } else {
        left = Math.round((W-cw)/2);
        top = Math.round((H-ch)/2);
      }
      // Clamp within bounds
      left = Math.min(Math.max(0,left), Math.max(0, W - cw));
      top = Math.min(Math.max(0,top), Math.max(0, H - ch));
      await image.extract({left,top,width:cw,height:ch}).toFile(cropOut);
      console.log('Cropped variant', cropOut, `(from ${left},${top})`);
    }catch(e){ console.warn('Crop failed', e.message); }
  }
  console.log('Done');
}

run().catch(e=>{ console.error(e); process.exit(1); });
