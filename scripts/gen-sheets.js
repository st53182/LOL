// Картинки листами: одна картинка нейросети — сетка из нескольких, потом нарезаем. В 9–16 раз дешевле, чем по одной.
// Запуск: node scripts/gen-sheets.js <items|cards|cards2|spells|foes|scenes|bosses> [--only=0,1] [--force] [--max=5] [--slice]
// --pre=t_ — только карты с таким началом, своими листами; --only — номера листов, --slice — только нарезать уже полученные листы, --max — остановиться, потратив столько долларов.
// Описания берутся из самой игры (public/js/pack.js и public/js/dun-data.js). Ключ — из .env, как в gen-art.js. Готовое не перерисовывается.
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),sharp=require('sharp'),{execFile}=require('child_process');
const ROOT=path.join(__dirname,'..');
for(const l of fs.readFileSync(path.join(ROOT,'.env'),'utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}
const KEY=process.env.OPENROUTER_API_KEY,MODEL='google/gemini-3.1-flash-image';
const kind=process.argv[2],args=process.argv.slice(3),arg=k=>(args.find(a=>a.startsWith('--'+k+'='))||'').slice(k.length+3);
const only=arg('only').split(',').filter(Boolean).map(Number),force=args.includes('--force'),sliceOnly=args.includes('--slice'),MAX=+arg('max')||3;
const ctx={console,localStorage:{getItem:()=>null},document:{querySelector(){}}};vm.createContext(ctx);
const src=f=>{const p=path.join(ROOT,'public/js',f);return fs.existsSync(p)?fs.readFileSync(p,'utf8')+'\n':''};
vm.runInContext(src('data.js')+src('pack.js')+src('dun-data.js')+`;globalThis.X={items:PACK_IT.map(id=>({id:'item-'+id,p:IT[id].en})),cards:PACK_CD.map(id=>({id:'card-'+id,p:CARDS[id].en})),cards2:typeof PACK_CD2==='object'?PACK_CD2.filter(id=>!/^e_[a-z][0-9][0-9]$/.test(id)).map(id=>({id:'card-'+id,p:CARDS[id].en})):null,spells:typeof PACK_CD2==='object'?PACK_CD2.filter(id=>/^e_[a-z][0-9][0-9]$/.test(id)).map(id=>({id:'card-'+id,p:CARDS[id].en})):null,
 ...(typeof DUN_ART==='object'?DUN_ART:{})}`,ctx);
const STYLE='Style: painterly gouache illustration for a premium cooperative adventure board game, bold readable shapes, warm faded 1970s film colours (ochre, teal, rust, olive) with eerie green accents in the mysterious parts, soft atmospheric fog, cinematic light.';
const WORLD='Setting: an alternate-history late 1970s in a parallel universe; expeditions explore an uncharted land beyond a wall of perpetual fog: canvas tents, khaki field clothes, kerosene lamps, cyclopean ruins of a non-human civilization with spiral sigils. Adventure and wonder with quiet cosmic dread, no gore. No flags, no national symbols, no Soviet, Russian or Eastern-bloc vehicles, uniforms or insignia. Original world and original creatures.';
const NO='Absolutely no text, no letters, no numbers, no captions, no logos, no watermark.';
const K={items:{c:4,r:4,asp:'1:1',w:256,q:80,inset:.035,head:'item icons for a game inventory. Every cell: ONE object, centered, filling about 75% of the cell, on a plain softly lit warm cream background, slight drop shadow'},
 cards:{c:3,r:3,asp:'4:3',w:360,q:78,inset:.03,head:'separate small illustrations for combat cards. Every cell: one dynamic scene readable at small size, filling its cell completely'},
 foes:{c:2,r:2,asp:'4:3',w:640,q:78,inset:.025,head:'separate illustrations of monsters met in an underground labyrinth. Every cell: one menacing creature or group, centered, facing the viewer, dramatic light, filling its cell completely'},
 scenes:{c:2,r:2,asp:'4:3',w:640,q:78,inset:.025,head:'separate scene illustrations for an adventure game. Every cell fills completely'},
 bosses:{c:1,r:1,asp:'4:3',w:720,q:80,inset:.03,head:''}}[kind==='cards2'||kind==='spells'?'cards':kind];
if(!K||!ctx.X[kind]){console.error('Нет набора '+kind);process.exit(1)}
const one=arg('one').split(',').filter(Boolean);if(one.length)Object.assign(K,{c:1,r:1});
const pre=arg('pre'),L=one.length?ctx.X[kind].filter(x=>one.includes(x.id)):pre?ctx.X[kind].filter(x=>x.id.startsWith('card-'+pre)):ctx.X[kind],per=K.c*K.r,sheets=[];for(let i=0;i<L.length;i+=per)sheets.push(L.slice(i,i+per));
const raw=path.join(ROOT,'art/raw/sheets'),out=path.join(ROOT,'public/art/world');fs.mkdirSync(raw,{recursive:true});
const prompt=S=>one.length&&kind!=='bosses'?`${kind==='items'?'Item icon for a game inventory, one object centered on a plain softly lit warm cream background, slight drop shadow':'Illustration for an adventure card game, dynamic, readable at small size'}: ${S[0].p}. ${kind==='items'?'':WORLD+' '}${STYLE} ${NO} No speech bubbles, no question marks. No border, no frame, image fills the canvas edge to edge.`:per===1?`Illustration of a boss creature for an adventure board game: ${S[0].p}. Imposing, centered, facing the viewer, dramatic light. ${WORLD} ${STYLE} ${NO} No border, no frame, image fills the canvas edge to edge.`:
 `A single image that is a strict grid of ${K.c} columns by ${K.r} rows, exactly ${per} equal cells, separated by thin straight pure white lines. It is a contact sheet of ${K.head}. No object crosses a cell border. Cells in reading order, left to right, top to bottom: ${S.map((x,i)=>(i+1)+') '+x.p).join('; ')}. ${kind==='items'?'':WORLD+' '}${STYLE} ${NO} All cells share the same style and light.`;
function post(body){return new Promise((ok,no)=>{const t=fs.mkdtempSync(path.join(os.tmpdir(),'tk-sh-')),h=path.join(t,'h'),b=path.join(t,'b');
 fs.writeFileSync(h,`Authorization: Bearer ${KEY}\nContent-Type: application/json\n`);fs.writeFileSync(b,JSON.stringify(body));
 execFile('curl',['-sS','-X','POST','https://openrouter.ai/api/v1/chat/completions','-H','@'+h,'--data-binary','@'+b,'--max-time','280'],{maxBuffer:96*1024*1024},(e,so,se)=>{fs.rmSync(t,{recursive:true,force:true});if(e)return no(new Error('curl: '+se));try{ok(JSON.parse(so))}catch(x){no(new Error('не JSON'))}})})}
// белые линии стоят не идеально ровно: ищем у каждой ожидаемой границы самую светлую полосу
async function lines(buf,W,H,n,vert){const {data,info}=await sharp(buf).greyscale().raw().toBuffer({resolveWithObject:true});const N=vert?W:H,M=vert?H:W,res=[0];
 for(let k=1;k<n;k++){const mid=N*k/n,rad=Math.round(N/n*.09);let best=mid,bv=-1;for(let p=Math.round(mid-rad);p<=mid+rad;p++){let mn=0;for(let q=0;q<M;q+=3)mn+=data[(vert?q*W+p:p*W+q)*info.channels]>225?1:0;if(mn>bv||(mn===bv&&Math.abs(p-mid)<Math.abs(best-mid))){bv=mn;best=p}}res.push(bv>M/3*.45?best:mid)}
 res.push(N);return res}
// модель иногда рисует у клетки широкую белую кайму: срезаем с каждой стороны, пока край почти весь белый
async function trim(buf,b){const {data,info}=await sharp(buf).extract(b).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height,wh=(x,y)=>{const o=(y*W+x)*3;return data[o]>222&&data[o+1]>218&&data[o+2]>208},m=[0,0,0,0],lim=[H*.16,W*.16,H*.16,W*.16];
 const share=(s,k)=>{let n=0,t=0;const L=s%2?H:W;for(let q=Math.round(L*.2);q<L*.8;q+=2){t++;if(s===0?wh(q,k):s===2?wh(q,H-1-k):s===3?wh(k,q):wh(W-1-k,q))n++}return n/t};
 for(let s=0;s<4;s++){let last=-1;for(let k=0;k<lim[s];k++)if(share(s,k)>.85)last=k;else if(last<0&&k>W*.03)break;else if(last>=0&&k>last+4)break;m[s]=last<0?0:last+4}
 return{left:b.left+m[3],top:b.top+m[0],width:b.width-m[1]-m[3],height:b.height-m[0]-m[2]}}
async function slice(f,S){const buf=fs.readFileSync(f),{width:W,height:H}=await sharp(buf).metadata(),X=await lines(buf,W,H,K.c,true),Y=await lines(buf,W,H,K.r,false);
 for(let i=0;i<S.length;i++){if(per>1&&fs.existsSync(path.join(raw,S[i].id+'.png')))continue; // перерисована отдельно
  const c=i%K.c,r=Math.floor(i/K.c),w=X[c+1]-X[c],h=Y[r+1]-Y[r],iw=w*K.inset,ih=h*K.inset;
  let box={left:Math.round(X[c]+iw),top:Math.round(Y[r]+ih),width:Math.round(w-2*iw),height:Math.round(h-2*ih)};if(kind!=='items')box=await trim(buf,box);
  await sharp(buf).extract(box).resize(K.w,K.asp==='1:1'?K.w:Math.round(K.w*3/4),{fit:'cover'}).webp({quality:K.q}).toFile(path.join(out,S[i].id+'.webp'))}}
(async()=>{let spent=0,done=0,bad=[];const Q=sheets.map((S,i)=>({S,i})).filter(x=>!only.length||only.includes(x.i));console.log(kind+': листов',sheets.length,'· к работе',Q.length);
 const work=async()=>{for(let j;(j=Q.shift());){const f=path.join(raw,one.length?j.S[0].id+'.png':kind+'-'+pre+j.i+'.png');
  try{if(!sliceOnly&&(force||!fs.existsSync(f))){if(spent>=MAX){bad.push(j.i+' (предел)');continue}
    let img=null;for(let a=0;a<2&&!img;a++){const r=await post({model:MODEL,modalities:['image','text'],image_config:{aspect_ratio:K.asp},messages:[{role:'user',content:prompt(j.S)}]});
     if(r.error){if(r.error.code===402)throw new Error('402: на OpenRouter кончились деньги');console.warn(j.i,String(r.error.message).slice(0,120));continue}
     spent+=+(r.usage&&r.usage.cost)||0;const u=r.choices?.[0]?.message?.images?.[0]?.image_url?.url;if(u)img=Buffer.from(u.slice(u.indexOf(',')+1),'base64')}
    if(!img)throw new Error('нет картинки');if(fs.existsSync(f))fs.renameSync(f,f.replace('.png','-old'+Date.now()+'.png'));fs.writeFileSync(f,img)}
   if(fs.existsSync(f)){await slice(f,j.S);done++;console.log('+ лист',j.i,j.S.map(x=>x.id).join(' ').slice(0,110))}}catch(e){bad.push(j.i);console.error('! лист',j.i,e.message)}}};
 await Promise.all([work(),work(),work()]);console.log(`Готово листов: ${done}, потрачено $${spent.toFixed(3)}${bad.length?'. Не вышло: '+bad.join(', '):''}`)})();
