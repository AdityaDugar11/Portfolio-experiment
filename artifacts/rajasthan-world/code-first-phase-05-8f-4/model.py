"""Garden-only Sculta generator. Metres, east / north / up. See 05.8F.3 KESAR_KYARI_REFERENCES.md."""
import json, math
from pathlib import Path
from shapely.geometry import Polygon, box
from shapely.geometry.polygon import orient

here=Path(__file__).resolve().parent
base=here.parent/'code-first-phase-05-8f-2/assets'
ring=json.loads((here.parent/'code-first-phase-05-8d/assets/osm-outlines.json').read_text())['island']
island=Polygon(ring)
code=[]
palette={'quay':(.83,.59,.34),'toe':(.56,.46,.33),'lime':(.95,.86,.70),'path':(.89,.78,.64),
         'jali':(.54,.23,.15),'earth':(.38,.24,.15),
         'court':(.87,.62,.35),'pool':(.34,.38,.29)}
def point(p):return '('+','.join(str(round(t,5)) for t in p)+')'
def points(ps):return '['+','.join(map(point,ps))+']'
def path(poly):return points(list(orient(poly).exterior.coords)[:-1])
def solid(poly,z,h,holes=()):
    inner=',holes=['+','.join(path(p) for p in holes)+']' if holes else ''
    return f'extrude2d({path(poly)},{z:.5f},{h:.5f}{inner})'
def emit(name,body,mat):
    if name in ('walk','promenade','string','marble','landing','cap0','cap1','portal_drip'):
        body+=' | bevel(top_rim,.016,segs=1)'
    if name.startswith(('lip','border')):
        body+=' | bevel(between(top,sides),.009,segs=1)'
    code.append(f'ky_{name} = {body} | mat("{mat}",color={point(palette[mat])},roughness=.88) | flat() | group("amber/lake_gardens")')
def repeat(name,body,mat,locs):
    code.append(f'_ky_{name} = {body} | mat("{mat}",color={point(palette[mat])},roughness=.88) | flat()')
    for i in range(0,len(locs),500):
        code.append(f'inst(_ky_{name},at={points(locs[i:i+500])},group="amber/lake_gardens",name="ky_i_{name}_{i}")')
def block(name,a,b,c,d,z,h,m):
    emit(name,solid(box(a,b,c,d),z,h),m)
def inset(p,d):return p.buffer(-d,join_style='mitre')
# Exact cut at the water. Broad submerged spread, stepped water table, inset rendered walls.
emit('spread',solid(inset(island,-.56),-4.86,-.64),'toe')
emit('plinth',solid(island,-.69,.56),'toe')
emit('string',solid(inset(island,.08),.54,.73),'lime')
emit('lower',solid(inset(island,.41),.70,3.28),'quay')
emit('promenade',solid(inset(island,.32),3.25,3.41),'path')
middle=inset(island,.44).intersection(box(180,-100,270,8))
emit('middle',solid(middle,3.39,4.83),'quay')
emit('walk',solid(inset(middle,-.07),4.81,4.98),'path')
block('high',209.3,-57.7,247.1,-8.6,4.94,7.04,'court')
block('marble',209.15,-57.83,247.25,-8.48,7.02,7.22,'lime')
# One segmental masonry span at the west face of the return. Both feet are full depth.
arc=[(232+4.5*math.cos(t*math.pi/20),.67+3.10*math.sin(t*math.pi/20)) for t in range(21)]
bridge=Polygon([(224,-4.76),(227.5,-4.76),*arc[::-1],(236.5,-4.76),(240,-4.76),(240,4.94),(224,4.94)])
emit('span',solid(bridge,-2.55,2.55)+' | rot(90,0,0) | move(0,-78,0)','quay')
block('landing',223.96,-80.6,240.25,-75.4,4.91,4.98,'path')
for i,y in enumerate([-80.44,-75.56]):
    block(f'cheek{i}',224,y-.19,239.5,y+.19,4.95,5.98,'court')
    block(f'cap{i}',223.94,y-.23,239.56,y+.23,5.95,6.08,'lime')
def stairs(name,x,y,z,h,n,w,step,angle=-90):
    profile=[(0,z-.04),(step*n+.04,z-.04),(step*n+.04,h)]
    for i in range(n-1,-1,-1):
        top=z+(h-z)*(i+1)/n
        profile.extend([(i*step+.014,top),(i*step,top-.014),(i*step,z+(h-z)*i/n)])
    body=solid(Polygon(profile),-w/2,w/2)+f' | rot(90,0,{angle}) | move({x},{y},0)'
    emit(name,body,'lime')
stairs('shore',216.8,-78,1,4.98,20,4.28,.36,0)
block('shore_seat',216.6,-80.15,224.2,-75.85,-1.1,1.07,'toe')
for i,x in enumerate([196.3,228.2,262.15]):stairs('first'+str(i),x,11.2,3.41,4.98,9,1.85,.36)
for i,x in enumerate([210.55,245.85,228.2]):stairs('second'+str(i),x,-4.2,4.98,7.22,13,2.1,.35)
# Vaulted arcade, crenellated parapet and the small red threshold seen from the upper landing.
def arcade(name,x,y,width,depth,h,z,n,rot,mat):
    spacing=width/n
    r=spacing*.39
    cuts=[]
    for i in range(n):
        cx=(i+.5)*spacing-width/2
        top=[(cx+r*math.cos(j*math.pi/16),h*.49+h*.36*math.sin(j*math.pi/16)) for j in range(17)]
        cuts.append(solid(Polygon([(cx-r,-.25),(cx+r,-.25),*top]),-depth,depth)+' | rot(90,0,0)')
    emit(name,f'box({width},{depth},{h},z0=0) | cut(['+','.join(cuts)+f']) | rot(0,0,{rot}) | move({x},{y},{z})',mat)
arcade('arcade',254.2,-73.5,27,1.35,4.25,4.96,7,90,'court')
block('gallery_back',260.7,-88.1,261.54,-58.5,4.96,9.25,'court')
block('gallery_roof',253.25,-87.4,261.8,-59.7,9.17,9.53,'path')
block('end_wall',239.4,-88.26,261.7,-87.15,4.96,9.5,'court')
block('return',239.3,-87.6,240.2,-80.52,4.96,8.2,'court')
block('wing',239.32,-75.5,240.23,-58.5,4.96,8.19,'court')
stairs('gallery',244.4,-78.88,4.98,9.5,24,2,.35)
block('gallery_landing',243.36,-87.54,253.6,-86.55,4.96,9.5,'court')
crown=Polygon([(-.57,0),(.57,0),(.57,.68),(.44,1.02),(0,1.36),(-.44,1.02),(-.57,.68)])
for i,(x,y,z,n,angle) in enumerate([(240,-87.73,9.48,19,0),(253.84,-86.7,9.51,23,90),(261.14,-86.7,9.51,23,90),(239.8,-74.9,8.17,14,90),(239.8,-86.8,8.18,5,90)]):
    repeat(f'merlon{i}',solid(crown,-.29,.29)+f' | rot(90,0,{angle})','court',[(x+(0 if angle else k*1.18),y+(k*1.18 if angle else 0),z) for k in range(n)])
arcade('portal',243.4,-57.15,3.84,1.38,3.64,7.20,1,0,'jali')
block('portal_drip',241.19,-58.14,245.61,-56.16,10.8,11.04,'jali')
stairs('entry',243.4,-62.1,4.98,7.22,13,2.96,.35,90)
block('gate_wing',246.55,-59.52,261.5,-58.46,4.96,9.23,'court')
repeat('gate_merlon',solid(crown,-.29,.29)+' | rot(90,0,0)','court',[(247.1+1.18*i,-59,9.18) for i in range(12)])
structure=code.copy()
# Raised curbs, fluted central depression and pale intersecting axes.
cx,cy=228.2,-33.25
def rosette(r,k=.085,n=96):
    return Polygon([(cx+r*(1+k*math.cos(t*12))*math.cos(t),cy+r*(1+k*math.cos(t*12))*math.sin(t)) for t in (math.tau*i/n for i in range(n))])
emit('basin',solid(rosette(2.48),7.20,7.48,[rosette(2.20)]),'lime')
emit('basin_floor',solid(rosette(2.23),7.21,7.27),'pool')
# Dry channels end at the basin. Thin red inlaid margins.
for i,(x,y,a,b) in enumerate([(210,-33.25,225.8,-33.25),(230.6,-33.25,246.5,-33.25),(228.2,-56.7,228.2,-35.7),(228.2,-30.8,228.2,-9.1)]):
    dx,dy=(.61,0) if x==a else (0,.61)
    block('channel'+str(i),x-dx,y-dy,a+dx,b+dy,7.21,7.235,'path')
    for j,k in enumerate([-1,1]):
        block(f'inlay{i}_{j}',x+k*dx-.045,y+k*dy-.045,a+k*dx+.045,b+k*dy+.045,7.215,7.27,'jali')
# Bed rectangles are interior to separate walks on each terrace. Eight-pointed cells
# alternate with connecting diagonal squares. Sample plants only in the exposed soil.
beds=[]
def bed(x,y,w,d,z,n,m,kind):
    b=len(beds)
    frame=box(x,y,x+w,y+d)
    emit(f'border{b}',solid(frame,z-.02,z+.26,[inset(frame,.23)]),'lime')
    emit(f'lip{b}',solid(inset(frame,.027),z+.24,z+.295,[inset(frame,.16)]),'path')
    emit(f'soil{b}',solid(inset(frame,.23),z-.02,z+.065),'earth')
    sx,sy=(w-.6)/n,(d-.6)/m
    cells=[]
    for i in range(n):
        for j in range(m):
            cells.append((x+.3+sx*(i+.5),y+.3+sy*(j+.5),z+.052))
    # Interlocking octagons on secondary beds, concave eight-point stars in the flower courts.
    def pattern(scale):
        if kind=='red' or kind=='dark':
            return Polygon([(sx*scale*r*math.cos(t*math.pi/8),sy*scale*r*math.sin(t*math.pi/8)) for t in range(16) for r in [.50 if t%2==0 else .326]])
        return Polygon([(sx*scale*u,sy*scale*v) for u,v in [(-.22,-.50),(.22,-.50),(.50,-.22),(.50,.22),(.22,.50),(-.22,.50),(-.50,.22),(-.50,-.22)]])
    repeat(f'lace{b}',solid(pattern(1.0),0,.192,[pattern(1-.46/min(sx,sy))]),'lime',cells)
    if kind in ('dark','red'):
        # Inner diamonds tie adjoining points to the secondary planting pockets.
        inner=[(x+.3+sx*i,y+.3+sy*j,z+.05) for i in range(1,n) for j in range(1,m)]
        def diamond(r):return Polygon([(sx*r,0),(0,sy*r),(-sx*r,0),(0,-sy*r)])
        repeat(f'knot{b}',solid(diamond(.29),0,.183,[diamond(.227)]),'lime',inner)
    beds.append(dict(x=x+.3,y=y+.3,z=z+.063,sx=sx,sy=sy,n=n,m=m,kind=kind))
for x in [197.7,230.0]:bed(x,12.1,30,10.95,3.41,7,3,'dark')
for x,k in [(196.7,'gold'),(211.95,'sage'),(230,'sage'),(248.65,'gold')]:
    bed(x,-7.93,11.8 if k=='gold' else 14.68,14.13,4.98,3 if k=='gold' else 4,4,k)
for x in [196.2,248.8]:
    for y,d,k in [(-56.4,19.4,'gold'),(-35.7,25.9,'dark')]:
        bed(x,y,11.6,d,4.98,3,5 if k=='gold' else 6,k)
for x in [211.2,230.45]:
    for y in [-54.78,-30.85]:bed(x,y,14.02,19.22,7.22,3,4,'red')
# Sandstone fretwork: seated sill, cap, square piers and a row of pointed voids.
def rail(i,a,b,z):
    x,y=a;u,v=b;length=math.hypot(u-x,v-y);theta=math.degrees(math.atan2(v-y,u-x))
    count=round(length/2.18);w=length/count
    for j,(d,lo,hi,m) in enumerate([(.40,-.035,.11,'lime'),(.155,.90,.997,'jali')]):
        emit(f'rail{i}_{j}',f'box({length+.15},{d},{hi-lo}) | bevel(top_rim,.012,segs=1) | rot(0,0,{theta}) | move({(x+u)/2},{(y+v)/2},{z+(hi+lo)/2})',m)
    # The head and flared seat are cut in one profile, spanning the cap and sill.
    def pier(half,d):
        shape=Polygon(half+[(-u,v) for u,v in reversed(half)])
        return solid(shape,-d,d)+f' | rot(90,0,{theta})'
    post=pier([(.114,.08),(.114,.19),(.083,.225),(.083,.91),(.111,.95),(.111,1.045),(.079,1.072),(.046,1.072),(.024,1.135)],.104)
    repeat(f'post{i}',post,'jali',[(x+(u-x)*j/count,y+(v-y)*j/count,z) for j in range(count+1)])
    fret=pier([(.052,.092),(.052,.166),(.027,.207),(.027,.685),(.046,.738),(.04,.784),(w/14,.914)],.041)
    repeat(f'fret{i}',fret,'jali',[(x+(u-x)*j/(count*7),y+(v-y)*j/(count*7),z) for j in range(count*7) if j%7])
runs=[((195.87,24.64),(262.95,23.9)),((195.87,24.64),(195.6,8.15)),((262.95,23.9),(262.7,8.15)),
      ((195.6,7.83),(194.54,-57.18)),((262.7,7.83),(261.71,-58.5)),((194.54,-57.18),(239.65,-57.73)),
      ((197.4,7.75),(227.09,7.75)),((229.31,7.75),(261,7.75)),
      ((209.55,-8.84),(209.55,-57.4)),((246.86,-8.84),(246.86,-57.4)),
      ((211.65,-8.84),(227,-8.84)),((229.4,-8.84),(244.75,-8.84)),
      ((209.55,-57.38),(241.41,-57.38)),((245.39,-57.38),(246.86,-57.38))]
for i,(a,b) in enumerate(runs):rail(i,a,b,3.41 if i<3 else 4.98 if i<8 else 7.22)
# Native structural extraction and complete door variants use the same garden declarations.
def write(s,lines): (here/'assets'/s).write_text('\n'.join(lines)+'\n')
write('structure.sculta',['units("m")',*structure])
write('garden.sculta',['units("m")',*code])
for pose in ['proof','closed']:
    src=(base/(pose+'.sculta')).read_text().splitlines()
    assert sum('kesar' in l for l in src)==34
    write(pose+'.sculta',[l for l in src if 'kesar' not in l]+code)
(here/'assets/beds.json').write_text(json.dumps(beds,indent=1)+'\n')
