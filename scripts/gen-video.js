// Видео-заставка через OpenRouter (Google Gemini Omni): сцены по 11 секунд, 9:16, 720p.
// Запуск: node scripts/gen-video.js [--only=1,2] [--force]. Ключ — из .env, в вывод и командную строку не попадает.
// Готовые ролики — public/video/intro-<n>.mp4, тексты рассказчика — в public/js/intro.js.
const fs=require('fs'),path=require('path'),os=require('os'),{execFile}=require('child_process'),sharp=require('sharp');
const ROOT=path.join(__dirname,'..');
for(const l of fs.readFileSync(path.join(ROOT,'.env'),'utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}
const KEY=process.env.OPENROUTER_API_KEY;if(!KEY){console.error('Нет OPENROUTER_API_KEY');process.exit(1)}
const args=process.argv.slice(2),only=((args.find(a=>a.startsWith('--only='))||'').slice(7)).split(',').filter(Boolean).map(Number),force=args.includes('--force');
// --job=1:gen-vid-… — забрать уже запущенное задание сцены 1, не отправляя новое (не платить дважды)
const JOBS=Object.fromEntries(args.filter(a=>a.startsWith('--job=')).map(a=>a.slice(6).split(':')).map(([n,id])=>[+n,id]));
const MODEL='google/gemini-omni-1.2-flash',DUR=11;
const STYLE=' Style: painterly gouache illustration come to life, warm faded 1970s film colours (ochre, teal, rust, olive) with eerie green accents, soft atmospheric fog, cinematic light, slow graceful camera movement. Alternate-history late 1970s, original world: no text, no letters, no logos, no flags, no national symbols, no Soviet or Eastern-bloc vehicles or uniforms. Sound: ambient atmosphere and a soft cinematic score, absolutely no speech, no voices, no narration.';
const A=n=>path.join(ROOT,'public','art','world',n+'.webp');
const SCENES=[
 {n:1,ref:['cover'],p:'A small 1970s expedition convoy of boxy off-road trucks with round headlights drives along a dirt track across a wild valley toward a towering, endless wall of white fog that rises to the sky; a single-engine seaplane flies low overhead into the fog. Golden hour. Slow push-in toward the fog wall.'},
 {n:2,ref:['tile-gate','dil-0'],p:'Inside the fog: a vast wild valley revealed as the mist parts, cyclopean ruins of a non-human civilization with enormous grey stone blocks carved with spiral sigils, colours of the grass subtly shifting in the fog, a distant mountain carved like a giant sleeping face. Slow aerial glide over the ruins.'},
 {n:3,ref:['dil-9'],p:'A corporate expedition base camp at dusk: men in grey raincoats unload plain wooden crates from a seaplane at a wooden pier, a tall radio antenna mast with blinking light, a man in a grey raincoat studies a map in a canvas tent lit by a kerosene lamp. Ominous, efficient. Slow tracking shot.'},
 {n:4,ref:['pl-seer-0'],p:'Close-up of an old leather expedition diary from 1931 lying open on a rock by a kerosene lantern in fog, pages filled with hand-drawn sketches of a colossal stone figure and spiral sigils (drawings only, no readable writing), the wind slowly turns the pages. Then the camera rises to reveal the fog beyond.'},
 {n:5,ref:['dil-11','pl-blade-2'],p:'Night. Tall faceless figures in tattered 1930s storm jackets, their faces smooth like river stones, stand motionless in a wide ring around a small expedition camp of canvas tents with a campfire, all of them facing outward into the fog like sentries. Slow orbit around the ring. Eerie but protective, not menacing.'},
 {n:6,ref:['arch-keeper'],p:'EXACTLY FIVE people and nobody else in the whole frame: a small expedition team of five sits in a tight circle around one small campfire at night, fog and stars around, wide empty dark wilderness behind them with no other people or tents. Left to right: a bearded broad-shouldered wilderness guide with a machete on his belt; a pilot in a leather flight jacket with goggles on her forehead; a scientist with round glasses holding a field notebook; a reporter with a film camera around his neck; a calm grey-bearded former lighthouse keeper in a navy pea coat and knitted cap holding a brass storm lantern (like the reference). They lean together over one hand-drawn map, then all five look up toward the fog. Slow push-in, warm firelight, intimate.'},
 {n:7,ref:['tile-gate'],p:'A colossal ancient stone gate set into a cliff, part of a giant sleeping stone figure whose head and folded hands are carved into the mountain, three empty stone seal sockets glowing faintly green, fog breathing slowly in and out of the gate like breath. Tiny expedition members with lanterns stand at its foot for scale. Slow crane up to the sleeping face; at the very end its eyelids twitch.'}];
const tmpd=()=>fs.mkdtempSync(path.join(os.tmpdir(),'tk-vid-'));
function curl(argv,body){return new Promise((res,rej)=>{const t=tmpd(),hf=path.join(t,'h'),bf=path.join(t,'b'),of=path.join(t,'o');
 fs.writeFileSync(hf,`Authorization: Bearer ${KEY}\nContent-Type: application/json\nX-Title: Tumanny Kompas intro\n`);const a=['-sS','-H','@'+hf,'-o',of,'-w','%{http_code}','--max-time','300',...argv];if(body){fs.writeFileSync(bf,JSON.stringify(body));a.push('--data-binary','@'+bf)}
 execFile('curl',a,{maxBuffer:1e8},(e,so)=>{let buf=null;try{buf=fs.readFileSync(of)}catch(x){}fs.rmSync(t,{recursive:true,force:true});if(e&&!buf)return rej(e);res({code:+so,buf})})})}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ref(n){const b=await sharp(A(n)).resize({width:512,withoutEnlargement:true}).jpeg({quality:82}).toBuffer();return{type:'image_url',image_url:{url:'data:image/jpeg;base64,'+b.toString('base64')}}}
async function one(S){const out=path.join(ROOT,'public','video','intro-'+S.n+'.mp4');if(fs.existsSync(out)&&!force){console.log(S.n,'уже есть');return 0}
 let j;if(JOBS[S.n])j={id:JOBS[S.n],status:'resume'};else{
 const body={model:MODEL,prompt:S.p+STYLE,duration:DUR,resolution:'720p',aspect_ratio:'9:16',input_references:await Promise.all(S.ref.filter(r=>fs.existsSync(A(r))).map(ref))};
 const r=await curl(['-X','POST','https://openrouter.ai/api/v1/videos'],body);j=JSON.parse(r.buf.toString('utf8')||'{}');
 if(r.code>=300||!j.id){console.log(S.n,'отказ',r.code,JSON.stringify(j).slice(0,400));return 0}}
 console.log(S.n,'задание',j.id,j.status);const poll=j.polling_url?(j.polling_url.startsWith('http')?j.polling_url:'https://openrouter.ai'+j.polling_url):'https://openrouter.ai/api/v1/videos/'+j.id;
 for(let k=0;k<90;k++){await sleep(20000);let p;try{p=await curl([poll])}catch(e){console.log(S.n,'сеть, повторю');continue}let s={};try{s=JSON.parse(p.buf.toString('utf8'))}catch(e){}
  if(['failed','cancelled','expired'].includes(s.status)){console.log(S.n,s.status,String(s.error||'').slice(0,300));return 0}
  if(s.status==='completed'){const u=(s.unsigned_urls||[])[0]||'https://openrouter.ai/api/v1/videos/'+j.id+'/content';let d;for(let q=0;q<5;q++){try{d=await curl([u]);break}catch(e){await sleep(5000)}}if(!d){console.log(S.n,'не скачалось');return 0}
   if(d.code>=300||!d.buf||d.buf.length<10000){console.log(S.n,'не скачалось',d.code);return 0}
   fs.writeFileSync(out,d.buf);const c=s.usage&&s.usage.cost||0;console.log(S.n,'готово',Math.round(d.buf.length/1024)+' КБ','$'+c);return c}}
 console.log(S.n,'не дождались');return 0}
(async()=>{fs.mkdirSync(path.join(ROOT,'public','video'),{recursive:true});const list=SCENES.filter(s=>!only.length||only.includes(s.n));
 const costs=await Promise.all(list.map((s,i)=>sleep(i*1500).then(()=>one(s).catch(e=>{console.log(s.n,'ошибка',e.message);return 0}))));
 console.log('Итого ≈ $'+costs.reduce((a,b)=>a+(+b||0),0).toFixed(2))})();
