import { chromium } from 'playwright';
import { createServer } from 'node:http';
import fs from 'node:fs';
import { cameraAt } from '../src/lib/descent/path.ts';
const port=3120;
const srv=createServer((req,res)=>{
 if(req.url==='/map.js'){res.setHeader('Content-Type','application/javascript');res.end(fs.readFileSync('node_modules/maplibre-gl/dist/maplibre-gl.js'));return;}
 res.setHeader('Content-Type','text/html');res.end(`<html><body style="margin:0"><div id="map" style="width:100vw;height:100vh"></div><script src="/map.js"></script><script>
 window.requests={};window.progress=0;
 window.map=new maplibregl.Map({container:'map',interactive:false,attributionControl:false,pixelRatio:1,fadeDuration:0,center:[34.55,1.42],zoom:1.1,style:{version:8,projection:{type:'globe'},sources:{usgs:{type:'raster',bounds:[-125,-30,65,55],tiles:['http://127.0.0.1:${port}/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:16}},layers:[{id:'r',type:'raster',source:'usgs',paint:{'raster-fade-duration':0}}]},transformRequest:(url)=>{if(url.includes('/tile/'))window.requests[url.split('/tile/')[1]]=Math.min(window.requests[url.split('/tile/')[1]]??1,window.progress);return {url};}});
 </script></body></html>`);
}).listen(port,'127.0.0.1');
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=metal']});
const tiny=await (await import('sharp')).default({create:{width:256,height:256,channels:3,background:'#456758'}}).jpeg().toBuffer();
const output={};
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  await page.route('**/tile/**',r=>r.fulfill({contentType:'image/jpeg',body:tiny}));
  await page.goto(`http://127.0.0.1:${port}`);await page.waitForFunction(()=>window.map.isStyleLoaded());
  for(let i=0;i<=430;i++){
   const t=i/500;
   await page.evaluate(({p,c})=>{window.progress=p;window.map.jumpTo(c);}, {p:t,c:cameraAt(t,width,height)});
   await page.waitForTimeout(18);
  }
  output[width]=await page.evaluate(()=>window.requests);
  output[width]["0/0/0"]=0;
  console.log(width,Object.keys(output[width]).length);await page.close();
 }
 fs.mkdirSync('public/tiles',{recursive:true});fs.writeFileSync('public/tiles/path-manifest.json',JSON.stringify(output));
}finally{await browser.close();srv.close();}
