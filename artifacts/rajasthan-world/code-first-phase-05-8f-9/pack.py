from pathlib import Path
import numpy as np
import sys
map_only="--map-only" in sys.argv
for p in sorted((Path(__file__).parent/'lod').glob('*-[12].bin')):
 if map_only:continue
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

# Pre-compress the published paths only. Verify each representation against the
# same decoded bytes that the client consumes.
import subprocess
for p in sorted((Path(__file__).parent/'lod').glob('*')):
 if not (p.suffix=='.pack' or p.name.endswith(('-0.bin','-3.bin','-4.bin'))):continue
 overview=p.name.endswith(('-0.bin','-2.pack','-3.bin'))
 if map_only and not overview:continue
 target=str(p)+'.br'
 subprocess.run(['brotli','-q','10' if overview else '6','-f','-o',target,str(p)],check=True,timeout=20)
 assert subprocess.check_output(['brotli','-dc',target],timeout=20)==p.read_bytes()
