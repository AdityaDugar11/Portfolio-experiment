from pathlib import Path
import numpy as np
for p in sorted((Path(__file__).parent/'lod').glob('*-[12].bin')):
 a=np.fromfile(p,dtype='<u4')
 n=int(a[0])
 b=a.copy()
 b[4:1+n*3]-=a[1:n*3-2]
 b[2+n*4:]-=a[1+n*4:-1]
 dest=p.with_suffix('.pack')
 b.view('u1').reshape(-1,4).T.tofile(dest)
 c=np.fromfile(dest,'u1').reshape(4,-1).T.copy().view('<u4').ravel()
 np.cumsum(c[1+4*n:],out=c[1+4*n:])
 u=c[1:1+3*n].reshape(-1,3)
 np.cumsum(u,axis=0,out=u)
 assert np.array_equal(a,c)
 print(dest.name,'lossless round-trip',n)
