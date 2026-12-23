# Кадры роликов (scripts/cut-frames.js) → листы движений без фона: public/art/heroes/<герой>-<движение>.webp и разметка public/js/hero-data.js
# Запуск: python scripts/cut-hero.py <папка кадров>. Герой попадает в игру, когда готовы все четыре движения.
import sys,os,json
import numpy as np
from PIL import Image,ImageFilter
from concurrent.futures import ThreadPoolExecutor
SRC=sys.argv[1];ROOT=os.path.join(os.path.dirname(__file__),'..');OUT=os.path.join(ROOT,'public','art','heroes');os.makedirs(OUT,exist_ok=True)
MV=['idle','attack','cast','hit'];K=.86
# откуда начинать, миг удара, где закончить (секунды ролика) и сколько кадров оставить
CUT=json.load(open(os.path.join(ROOT,'art','hero','cut.json'),encoding='utf8'))
def load(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
    r,g,b=a[...,0],a[...,1],a[...,2];m=np.maximum(r,b);al=1-np.clip((g-m-.07)/.24,0,1);al=al*al*(3-2*al)
    # снять зелёный отсвет, вернуть краю его собственный цвет
    bg=np.median(a[:40].reshape(-1,3),0);c=np.where(al[...,None]>.02,(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.02),0);c=np.clip(c,0,1)
    c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2])*1.03+.004)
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
        if not os.path.isdir(dr):return None
        fs=sorted(os.listdir(dr))
        with ThreadPoolExecutor(6) as ex:F=list(ex.map(lambda f:load(os.path.join(dr,f)),fs))
        c=CUT.get(k,{}).get(m,CUT['*'][m]);N=len(F)
        if m=='idle':
            x0,y0,x1,y1=F[0].getbbox();a=np.asarray(F[0].getchannel('A'));foot=a[y1-int((y1-y0)*.07):y1];xs=np.nonzero(foot.max(0)>120)[0];base=(int((xs[0]+xs[-1])/2),y1);D['H']=y1-y0
            ix=[round(i*N/c['n']) for i in range(c['n'])];M={'len':round(N/24,3)}
        else:
            i0,ii,i1=[min(N-1,round(c[q]*24)) for q in('s0','imp','s1')];ix=pick(F,i0,i1,c['n'],ii);M={'s0':c['s0'],'imp':round(ii/24,3),'s1':round(i1/24,3)}
        B=[F[i].getbbox() for i in ix];x0=max(0,min(b[0] for b in B)-2);y0=max(0,min(b[1] for b in B)-2);x1=max(b[2] for b in B)+2;y1=max(b[3] for b in B)+2;w,h=x1-x0,y1-y0;n=len(ix);cols=max(1,min(n,3800//w));S=Image.new('RGBA',(cols*w,-(-n//cols)*h))
        for q,i in enumerate(ix):S.paste(F[i].crop((x0,y0,x1,y1)),(q%cols*w,q//cols*h))
        f=os.path.join(OUT,f'{k}-{m}.webp');S.save(f,quality=74,alpha_quality=80,method=5)
        M.update(c=cols,w=w,h=h,ox=x0-base[0],oy=y0-base[1],t=[round(i/24,3) for i in ix]);D[m]=M;print(k,m,n,'кадров',S.size,os.path.getsize(f)//1024,'КБ',flush=True)
    return D
from concurrent.futures import ProcessPoolExecutor
def main():
    L=['blade','ranger','seer','bard','keeper']
    with ProcessPoolExecutor(3) as ex:R={k:d for k,d in zip(L,ex.map(hero,L)) if d}
    open(os.path.join(ROOT,'public','js','hero-data.js'),'w',encoding='utf8',newline='\n').write('// Разметка листов живых героев. Делает scripts/cut-hero.py, руками не править\nconst HLD='+json.dumps(R,separators=(',',':'))+';\n')
    print('готовы:',', '.join(R))
if __name__=='__main__':main()
