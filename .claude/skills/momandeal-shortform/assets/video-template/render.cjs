const {chromium}=require('playwright');(async()=>{
const dir=process.argv[2];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+dir+'/index.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const fps=30,N=Math.round((+process.env.SEC||13)*fps);require('fs').mkdirSync(dir+'/frames',{recursive:true});
for(let i=0;i<N;i++){await p.evaluate(t=>setT(t),i/fps);await p.screenshot({path:`${dir}/frames/f${String(i).padStart(4,'0')}.png`});}
await b.close();})();
