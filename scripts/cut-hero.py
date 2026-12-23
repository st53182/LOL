# Кадры роликов (scripts/cut-frames.js) → листы движений без фона: public/art/heroes/<герой>-<движение>.webp и разметка public/js/hero-data.js
# Запуск: python scripts/cut-hero.py <папка кадров> [герой,…]. Герой попадает в игру, когда готовы все четыре движения.
import sys,os,json,re
import numpy as np
from PIL import Image,ImageFilter
from concurrent.futures import ThreadPoolExecutor
SRC=sys.argv[1];ROOT=os.path.join(os.path.dirname(__file__),'..');OUT=os.path.join(ROOT,'public','art','heroes');os.makedirs(OUT,exist_ok=True)
MV=['idle','attack','cast','hit','ult'];BIG={'elder':.76}  # ult — приём, есть только у хозяев; BIG — хозяева и во сколько раз уменьшать их кадры: листы держим в памяти телефона
# откуда начинать, миг удара, где закончить (секунды ролика) и сколько кадров оставить
CUT=json.load(open(os.path.join(ROOT,'art','hero','cut.json'),encoding='utf8'))
def load(p,fire=0,K=.86):
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
    r,g,b=a[...,0],a[...,1],a[...,2];m=np.maximum(r,b);al=1-np.clip((g-m-.07)/.24,0,1);al=al*al*(3-2*al)
    # снять зелёный отсвет, вернуть краю его собственный цвет
    bg=np.median(a[:40].reshape(-1,3),0);c=np.where(al[...,None]>.02,(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.02),0);c=np.clip(c,0,1)
    c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2])*1.03+.004)
    # fire — пламя на зелёном фоне выходит лимонным: жёлтому возвращаем оранжевый, белую середину не трогаем
    if fire:
        y=np.clip((np.minimum(c[...,0],c[...,1])-.6)/.2,0,1)*np.clip((c[...,1]/np.maximum(c[...,0],.01)-.72)/.16,0,1)*np.clip((.95-c[...,2])/.35,0,1);c[...,1]*=1-.36*y;c[...,2]*=1-.3*y
    c=np.clip(c**.86*1.06,0,1)  # арены тёмные — фигуру чуть светлее
    im=Image.fromarray((np.dstack([c,al])*255+.5).astype(np.uint8),'RGBA');A=im.getchannel('A').filter(ImageFilter.MinFilter(3));A=Image.blend(im.getchannel('A'),A,.55);A=A.point(lambda v:0 if v<14 else v);near=np.asarray(A.filter(ImageFilter.GaussianBlur(14)));A=Image.fromarray(np.where(near>9,np.asarray(A),0).astype(np.uint8));im.putalpha(A)
    W,H=im.size;return im.convert('RGBa').resize((round(W*K),round(H*K)),Image.LANCZOS).convert('RGBA')
def pick(F,i0,i1,n,key):
    # кадров больше там, где движение быстрее
    S=[np.asarray(F[i].convert('RGBa').resize((F[i].width//4,F[i].height//4))).astype(np.float32) for i in range(i0,i1+1)]
    d=[0]+[float(np.abs(S[i]-S[i-1]).mean()) for i in range(1,len(S))];m=max(np.mean(d),1e-6);c=np.cumsum([x+.35*m for x in d]);c-=c[0];ix={int(np.searchsorted(c,c[-1]*q/(n-1))) for q in range(n)}|{0}
    if key is not None: ix.add(key-i0)
    return sorted(i0+min(i,i1-i0) for i in ix)
def hero(k):
    D={};base=None
    for m in MV:
        dr=os.path.join(SRC,f'{k}-{m}')
        if not os.path.isdir(dr):
            if m=='ult':continue
            return None
        fs=sorted(os.listdir(dr))
        c=CUT.get(k,{}).get(m,CUT['*'][m])
        with ThreadPoolExecutor(6) as ex:F=list(ex.map(lambda f:load(os.path.join(dr,f),c.get('fire'),BIG.get(k,.86)),fs))
        N=len(F)
        if m=='idle':
            x0,y0,x1,y1=F[0].getbbox();a=np.asarray(F[0].getchannel('A'));foot=a[y1-int((y1-y0)*.07):y1];xs=np.nonzero(foot.max(0)>120)[0];base=(int((xs[0]+xs[-1])/2),y1);D['H']=y1-y0
            ix=[round(i*N/c['n']) for i in range(c['n'])];M={'len':round(N/24,3)}
        else:
            i0,ii,i1=[min(N-1,round(c[q]*24)) for q in('s0','imp','s1')];ix=pick(F,i0,i1,c['n'],ii);M={'s0':c['s0'],'imp':round(ii/24,3),'s1':round(i1/24,3)}
            # back — доиграть до s1 и вернуться теми же кадрами в стойку
            if c.get('back'):M.update(s1=round((2*i1-i0)/24,3),back=1)
        # осколки и вспышки хозяев летят на весь кадр: оставляем место вокруг фигуры, края гасим плавно
        if k in BIG:
            H=D['H'];l,r,t=base[0]-.8*H,base[0]+1.12*H,base[1]-1.45*H;xs=np.arange(F[0].width);e=(np.clip((xs-l)/46,0,1)*np.clip((r-xs)/46,0,1))[None,:]*np.clip((np.arange(F[0].height)-t)/46,0,1)[:,None]
            for i in set(ix):F[i].putalpha(Image.fromarray((np.asarray(F[i].getchannel('A'))*e).astype(np.uint8)))
        B=[F[i].getbbox() for i in ix];x0=max(0,min(b[0] for b in B)-2);y0=max(0,min(b[1] for b in B)-2);x1=max(b[2] for b in B)+2;y1=max(b[3] for b in B)+2;w,h=x1-x0,y1-y0;n=len(ix);cols=max(1,min(n,3800//w));S=Image.new('RGBA',(cols*w,-(-n//cols)*h))
        for q,i in enumerate(ix):S.paste(F[i].crop((x0,y0,x1,y1)),(q%cols*w,q//cols*h))
        f=os.path.join(OUT,f'{k}-{m}.webp');S.save(f,quality=74,alpha_quality=80,method=5)
        M.update(c=cols,w=w,h=h,ox=x0-base[0],oy=y0-base[1],t=[round(i/24,3) for i in ix]);D[m]=M;print(k,m,n,'кадров',S.size,os.path.getsize(f)//1024,'КБ',flush=True)
    return D
from concurrent.futures import ProcessPoolExecutor
def main():
    L=['blade','ranger','seer','bard','keeper','elder']
    J=os.path.join(ROOT,'public','js','hero-data.js');only=sys.argv[2].split(',') if len(sys.argv)>2 else L
    R=json.loads(re.search(r'HLD=(.*);',open(J,encoding='utf8').read()).group(1)) if only is not L else {}
    with ProcessPoolExecutor(3) as ex:R.update({k:d for k,d in zip(only,ex.map(hero,only)) if d})
    open(J,'w',encoding='utf8',newline='\n').write('// Разметка листов живых героев. Делает scripts/cut-hero.py, руками не править\nconst HLD='+json.dumps(R,separators=(',',':'))+';\n')
    print('готовы:',', '.join(R))
if __name__=='__main__':main()
