// Контактные листы готовых картинок: node scripts/sheet-check.js → art/raw/check-*.jpg
const sharp=require('sharp'),fs=require('fs');
(async()=>{const D='public/art/world/',all=fs.readdirSync(D);const pack=fs.readFileSync('public/js/pack.js','utf8');
 const it=[...pack.matchAll(/^([a-z_0-9]+)\|[^|]+\|(?:hd|bd|hn|of|nk|ft)\|/gm)].map(m=>'item-'+m[1]),cd=[...pack.matchAll(/^([sn]_[a-z0-9]+)\|[^|]+\|(?:atk|def|skl)\|/gm)].map(m=>'card-'+m[1]);
 const S={items1:[it.slice(16,72),8,150,150],items2:[it.slice(72),8,150,150],cards1:[cd.slice(0,45),7,200,150],cards2:[cd.slice(45),7,200,150],foes:[Array.from({length:24},(_,i)=>'df-'+i),6,240,180],scenes:[all.filter(f=>/^(dun|dr|who)-/.test(f)).map(f=>f.slice(0,-5)),6,240,180],bosses:[Array.from({length:8},(_,i)=>'db-'+i),4,340,255]};
 for(const[k,[L,c,w,h]]of Object.entries(S)){const miss=L.filter(x=>!all.includes(x+'.webp')),ok=L.filter(x=>all.includes(x+'.webp'));if(miss.length)console.log(k,'нет:',miss.join(' '));if(!ok.length)continue;
  const comp=await Promise.all(ok.map(async(x,i)=>({input:await sharp(D+x+'.webp').resize(w-4,h-4,{fit:'fill'}).toBuffer(),left:i%c*w+2,top:Math.floor(i/c)*h+2})));
  await sharp({create:{width:c*w,height:Math.ceil(ok.length/c)*h,channels:3,background:'#111'}}).composite(comp).jpeg({quality:80}).toFile('art/raw/check-'+k+'.jpg');console.log(k,ok.length)}})();
