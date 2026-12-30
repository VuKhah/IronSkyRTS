# Gói các ảnh vân gốc thành vài tấm gọn cho game (một tấm = nhiều ô 512). Chạy: python art/van.py
from PIL import Image
import os
N='art/nguon/'; O='src/assets/tex/'
def tam(ds,cot,ra,phap=False,q=82):
    h=-(-len(ds)//cot); im=Image.new('RGB',(cot*512,h*512),(128,128,255) if phap else (0,0,0))
    for i,k in enumerate(ds):
        f=N+k+('_n' if phap else '')+'.webp'
        if os.path.exists(f): im.paste(Image.open(f).convert('RGB').resize((512,512),Image.LANCZOS),(i%cot*512,i//cot*512))
    im.save(O+ra,quality=q,method=6); print(ra,os.path.getsize(O+ra)//1024,'KB')
S=['bt','thep','go','votthong','betong','tuong','xay','ngoi','ton','cua','gach','reu']
tam(S,4,'surf.webp'); tam(S,4,'surf_n.webp',True,86)
G=['co','coxanh','rung','dat','bt','la','cokho','gach']
tam(G,4,'ground.webp'); tam(G,4,'ground_n.webp',True,86)
Image.open(N+'nhieu.webp').save(O+'noise.webp',quality=88,method=6); Image.open(N+'khoi.webp').resize((512,512),Image.LANCZOS).save(O+'smoke.webp',quality=80,method=6)
for f in ('noise.webp','smoke.webp'): print(f,os.path.getsize(O+f)//1024,'KB')
