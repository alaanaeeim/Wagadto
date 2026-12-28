import {execFileSync} from 'child_process';
const PORT=+(process.env.PORT||8138), OIDN=process.env.OIDN;
function denoise(buf,w,h){const d=fs.mkdtempSync(path.join(os.tmpdir(),'oidn-')),N=w*h,lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
 const pfm=(off,name,f)=>{const a=new Float32Array(N*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<3;k++)a[((h-1-y)*w+x)*3+k]=f(buf[off+(y*w+x)*4+k]/255);fs.writeFileSync(d+'/'+name,Buffer.concat([Buffer.from(`PF\n${w} ${h}\n-1.0\n`),Buffer.from(a.buffer)]))};
 pfm(0,'c.pfm',v=>v);pfm(N*4,'a.pfm',lin);pfm(N*8,'n.pfm',v=>v*2-1);

 execFileSync(OIDN+'/bin/oidnDenoise',['--ldr',d+'/c.pfm','--srgb','--alb',d+'/a.pfm','--nrm',d+'/n.pfm','--clean_aux','-o',d+'/o.pfm'],{stdio:'pipe'});
 const o=fs.readFileSync(d+'/o.pfm');let p=0;for(let l=0;l<3;p++)if(o[p]===10)l++;const f=new Float32Array(o.buffer.slice(o.byteOffset+p,o.byteOffset+p+N*12)),r=Buffer.alloc(N*4,255);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<3;k++)r[(y*w+x)*4+k]=Math.max(0,Math.min(255,Math.round(f[((h-1-y)*w+x)*3+k]*255)));fs.rmSync(d,{recursive:true,force:true});return r}
import http from 'http'; import fs from 'fs'; import path from 'path'; import {spawn} from 'child_process'; import os from 'os';
const query=process.argv[2]||''; const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json','.wasm':'application/wasm','.png':'image/png'};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'card3d-')); let ch; const end=(c)=>{ch?.kill();setTimeout(()=>{fs.rmSync(dir,{recursive:true,force:true});process.exit(c)},400)};
http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]); if(q.method==='POST'){const b=[];if(u==='/denoise'){const Q=new URL(q.url,'http://x').searchParams;return q.on('data',d=>b.push(d)).on('end',()=>{try{s.end(denoise(Buffer.concat(b),+Q.get('w'),+Q.get('h')))}catch(e){console.log('ERR',e);end(1)}})}q.on('data',d=>b.push(d)).on('end',()=>{s.end();const n=path.basename(u);const d=Buffer.concat(b);if(n==='done'){console.log('done',d+'ms');end(0)}else if(n==='error'){console.log('ERR',d+'');end(1)}else fs.writeFileSync('out/'+n,d)});return}
 const f='.'+(u==='/'?'/index.html':u); if(!fs.existsSync(f)){s.statusCode=404;return s.end()} s.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s)}).listen(PORT,'127.0.0.1',()=>{
 ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-angle=metal','--enable-gpu','--no-first-run','--user-data-dir='+dir,'--disable-background-timer-throttling','http://127.0.0.1:'+PORT+'/'+query],{stdio:'ignore'})});
setTimeout(()=>{console.log('timeout');end(1)},+(process.argv[3]||55)*1000);
