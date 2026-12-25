"""Amber • build the stepped ranges in native metres. Local facade faces -Y."""
from pathlib import Path
from math import pi,cos,sin,radians,hypot,atan2,degrees
import re, shutil
root=Path(__file__).resolve().parent
prior=root.parent/'code-first-phase-05-8f/assets'
out=root/'assets'
lines=[]
mat=dict(base='0.65,0.49,0.32',ochre='0.82,0.62,0.36',cream='0.91,0.82,0.67',dressed='0.84,0.71,0.52',roof='0.64,0.56,0.48',fresco='0.77,0.49,0.29',red='0.59,0.30,0.20',green_inlay='0.36,0.47,0.36')
def f(x):
    if isinstance(x,(list,tuple)):return '('+','.join(map(f,x))+')'
    return str(round(x,5))
def at(x,y,z=0,a=0):
    return (f' | rot(0,0,{f(a)})' if a else '')+f' | move{f((x,y,z))}'
def box(w,d,h,x=0,y=0,z=0):return 'box'+f((w,d,h)) + at(x,y,z+h/2)
def arc(w,h,s,b,d):return 'arch_cut'+f((w,h,s,b,d))
def cut(body,tools):return body+' | cut(['+','.join(tools)+'])'
def emit(name,expr,m='ochre',smooth=False):
    lines.append(f'{name} = {expr} | mat("{m}",color=({mat[m]}),roughness=.87) | '+('smooth(35)' if smooth else 'flat()')+f' | group("amber/{region}")')
def rep(name,expr,m,pts):
    if not pts:return
    lines.append(f'_{name} = {expr} | mat("{m}",color=({mat[m]}),roughness=.87) | flat()')
    lines.append(f'inst(_{name},at=[{",".join(map(f,pts))}],group="amber/{region}",name="{name}")')
def centers(w,n):return [(i+.5)*w/n-w/2 for i in range(n)]
def cylinder(r,R,h,n=12):return f'cone({f(r)},{f(R)},{f(h)},segs={n},z0=0)'
def revolve(p,n=24):return 'revolve(['+','.join(map(f,p))+f'],segs={n})'
def ring(w,h,s,b,t,d):return arc(w+t,h+t,s,b,d)+' | cut('+arc(w,h,s,b-.25,d+.25)+')'
def loc(x,y,z,a):
    c,s=cos(radians(a)),sin(radians(a))
    return lambda u,v,w:(x+c*u-s*v,y+s*u+c*v,z+w)
def col(h,r):
    return revolve([(0,0),(1.48*r,0),(1.48*r,.15),(r,.29),(.77*r,h-.43),(1.26*r,h-.28),(1.26*r,h-.16),(1.72*r,h-.13),(1.72*r,h),(0,h)],10)
def pavilion(name,x,y,z,r,h):
    # Octagonal chhatri with neck, ribbed lotus cap and a kalash.
    emit(name+'_foot',cylinder(r*1.08,r*1.08,.27,8)+at(x,y,z-.04),'dressed')
    rep(name+'_shaft',col(h,r*.074),'cream',[(x+.77*r*cos(i*pi/4),y+.77*r*sin(i*pi/4),z+.22) for i in range(8)])
    emit(name+'_eaves',cylinder(r*1.26,r*.98,.27,8)+at(x,y,z+h+.21),'cream')
    emit(name+'_drum',cylinder(r*.88,r*.88,.32,16)+at(x,y,z+h+.47),'ochre')
    profile=[(0,0),(1,0),(1,.08),(.96,.11),(.96,.22),(.915,.38),(.83,.54),(.69,.69),(.48,.81),(.26,.90),(.17,.98),(.23,1.01),(.23,1.07),(.11,1.10),(.105,1.19),(.16,1.23),(.11,1.32),(.04,1.39),(0,1.59)]
    emit(name+'_cupola',revolve([(u*r*.93,v*r*.92) for u,v in profile],32)+at(x,y,z+h+.78),'cream',True)
def turret(name,x,y,b,top,r,cap=False,n=12):
    h=top-b
    emit(name+'_buttress',cylinder(r*1.17,r*.92,h,n)+at(x,y,b),'base' if top<50 else 'ochre')
    for i,(k,rad,depth) in enumerate([(.64,1.057,.21),(.91,1.005,.29),(1,1.09,.37)]):
        emit(name+f'_table{i}',cylinder(r*rad,r*(rad+.032),depth,n)+at(x,y,b+h*k-.07),'dressed')
    emit(name+'_breast',f'pipe({f(r*.98)},{f(r*.98-.43)},.76,segs={n})'+at(x,y,top+.27),'ochre')
    if cap:pavilion(name+'_kiosk',x,y,top+.27,r*.72,2.5 if r>2.6 else 2.1)
def rangehouse(name,x,y,z,a,w,d,h,n,m='ochre',openway=False,crest=False):
    # Origin on façade, inner wall retreats behind the open arcade.
    t=at(x,y,z,a); P=loc(x,y,z,a)
    pitch=w/n; us=centers(w,n)
    aw=min(1.68,pitch*(.393 if openway else .228)); spring=h*(.62 if openway else .60)
    rise=min(.30*h,aw*.99); sill=-.28 if openway else h*.36
    thick=.79 if openway else d
    cuts=[arc(aw,rise,spring,sill,2.46)+at(u,.21) for u in us]
    emit(name,cut(box(w,thick,h,0,thick/2),cuts)+t,m)
    if openway:
        back=min(3.4,d-.55)
        emit(name+'_rooms',cut(box(w,d-back,h,0,(d+back)/2),[arc(aw*.7,rise*.7,spring*.87,.10,1.04)+at(u,back) for u in us])+t,m)
        for i,q in enumerate([-1,1]):
            emit(name+f'_cheek{i}',box(.43,back-.77,h,q*(w/2-.215),(.79+back)/2)+t,m)
        rep(name+'_shaft',col(spring,.18)+f' | rot(0,0,{a})','dressed',[P(-w/2+i*pitch,-.065,0) for i in range(1,n)])
    else:
        rep(name+'_ledge',box(aw*2+.5,.63,.19,0,0,-.12)+f' | rot(0,0,{a})','dressed',[P(u,-.15,sill) for u in us])
    rep(name+'_archivolt',ring(aw,rise,spring,max(0,sill),.14,.19)+f' | rot(0,0,{a})','cream' if m!='cream' else 'dressed',[P(u,-.072,0) for u in us])
    # Roof is carried across the gallery, with a moulded drip and parapet.
    emit(name+'_drip',box(w+.38,d+.65,.21,0,d/2-.22,h-.19)+t,'dressed')
    emit(name+'_terrace',box(w+.18,d+.32,.22,0,d/2-.10,h+.02)+t,'roof')
    emit(name+'_parapet',box(w,.44,.72,0,.24,h+.23)+t,m)
    emit(name+'_crown',box(w+.12,.57,.13,0,.24,h+.94)+t,'cream')
    if crest:rep(name+'_merlon',arc(.39,.28,.34,0,.42)+f' | rot(0,0,{a})','ochre',[P(u,.24,h+1.06) for u in centers(w,int(w/1.07))])
    rep(name+'_corbel','extrude2d([(0,0),(.24,0),(.24,.67),(-.57,.67),(-.57,.5),(-.28,.4)],-.10,.10) | rot(90,0,90)'+f' | rot(0,0,{a})','dressed',[P(u,0,h-.84) for u in centers(w,n*3)])
def curtain(name,pts,depth,down,m='base'):
    for i,((x,y,z),(u,v,t)) in enumerate(zip(pts,pts[1:])):
        length=hypot(u-x,v-y); a=degrees(atan2(v-y,u-x))
        def slope(low,high,d):
            return 'extrude2d(['+','.join(f(p) for p in [(-.08,z+low),(length+.08,t+low),(length+.08,t+high),(-.08,z+high)])+f'],{f(-d/2)},{f(d/2)}) | rot(90,0,0)'+at(x,y,0,a)
        emit(f'{name}_{i}_retaining',slope(-down,0,depth),m)
        emit(f'{name}_{i}_walk',slope(-.025,.19,depth+.22),'dressed')
        emit(f'{name}_{i}_parapet',slope(.18,.91,.64),'ochre')
        rep(f'{name}_{i}_merlon',arc(.45,.31,.43,0,.56)+f' | rot(0,0,{f(a)})','ochre',[(x+k*(u-x),y+k*(v-y),z+k*(t-z)+.72) for k in [(j+.5)/max(1,int(length/1.06)) for j in range(max(1,int(length/1.06)))]])
region='residential'
# South apartments wrap the original internal partitions. Set the upper floors back.
rangehouse('zenith_south',-7,-134,64,0,64,16,9.1,13,'ochre',True)
rangehouse('zenith_west',-44,-96,64,-90,54,19,8.35,11,'ochre',True)
rangehouse('zenith_east',34,-91.5,64,90,53,17,8.6,12,'ochre',False)
for i,(u,v,hh) in enumerate([(-38,-22,6.62),(-22,5,4.2),(5,25,6.95)]):
    rangehouse(f'res_south_{i}',(u+v)/2,-132.6,73.34,0,v-u,12,hh,round((v-u)/4),'cream' if i==1 else 'ochre',i==1)
for i,(b,e,h) in enumerate([(-118,-100,6.7),(-100,-85,4.35),(-85,-65,6.3)]):
    rangehouse(f'res_east_{i}',32.6,(b+e)/2,72.84,90,e-b,14.5,h,round((e-b)/3.5),'cream' if i==1 else 'ochre',True)
rangehouse('res_upper_west',-42,-99,72.59,-90,44,13,5.85,10,'ochre',True)
for i,(x,y,r,h) in enumerate([(31,-117,4.2,80.45),(33,-74,3.84,79.65),(-39,-130,3.55,80.25),(-42,-75,3.17,78.48)]):
    turret(f'zenith_corner_{i}',x,y,46,h,r,True,8)
curtain('south_toe',[(-44,-118,62),(-39,-136,62),(-27,-141,62),(17,-139,62),(32,-126,62),(37,-111,62),(38,-76,62),(33,-63,62)],2.5,25)
region='private'
rangehouse('sheesh_piano',36,-30,59,90,36,27.3,11.35,9,'ochre',True)
rangehouse('jas_recess',32.5,-28,70.59,90,27,17.5,7.6,7,'cream',True)
rangehouse('jas_baradari',24,-27,78.43,90,13,8,3.14,5,'ochre',True)
for i,n in enumerate([-44,-15.5]):
    turret('jas_oriel'+str(i),34.5,n,45,78.74,3.15,True,8)
rangehouse('garden_west',-25,-27.5,59,90,37,18,10.85,8,'cream',True)
rangehouse('garden_upper',-41.8,-29,70.09,-90,24,10,3.55,6,'ochre')
curtain('private_toe',[(34,-63,57),(42,-50,57),(43,-10,57),(38,0,57)],2.45,23)
region='public'
rangehouse('tall_loggia',44,32,38,90,36,15,15.78,9,'base')
rangehouse('kacheri',42.7,32,54,90,35,14,8.94,9,'ochre',True)
rangehouse('kacheri_attic',39.2,23,63.18,90,15,9.5,3.45,5,'cream')
for i,n in enumerate([15.5,48.5]):turret('audience_pier'+str(i),42,n,34,63.12,2.3,False,8)
rangehouse('gallery_of_state',-40,26.5,54,90,45,14,9.15,10,'ochre',True)
rangehouse('state_penthouse',-52,17,63.39,-90,24,9,3.87,6,'cream')
region='jaleb'
# Split the service belt into deep wings with court-facing galleries.
for i,(b,e,h) in enumerate([(59,72,8.6),(72,91.27,6.6),(104.73,132,6.1),(132,151,8.25)]):
    n=(b+e)/2
    rangehouse(f'stable_{i}',40.55,n,45,90,e-b,6.3,h,round((e-b)/3.25),'ochre',i==3,True)
    rangehouse(f'jaleb_arcade_{i}',29.2,n,45,-90,e-b,5.05,h-.52,round((e-b)/4),'ochre',True)
rangehouse('north_stables',0,151,45,0,72,9,7.1,16,'ochre',True,True)
rangehouse('north_watch',-35,151.5,45,90,17,10,12,4,'ochre')
rangehouse('west_court',-33,88.13,45,90,50.26,15,9.5,10,'ochre',True)
rangehouse('west_setback',-47,81,54.74,-90,35,10,6.36,7,'ochre')
rangehouse('west_court_return',-33,137.7,45,90,14,14,8.83,3,'ochre',True)
turret('watch_ne',40,146,33,53.7,3.99,True)
turret('watch_se',39.2,62,32,53.84,3.86,True)
turret('watch_nw',-41,156,35,57.2,3.76,False,8)
curtain('north_apron',[(-47,142,46),(-51,154,46),(-37,165,46),(31,164,46),(42,152,46),(42,143,46)],2.45,17)
curtain('west_apron',[(-48,65,48),(-51,84,48),(-51,106,47),(-48,113,46)],2.4,17)
curtain('north_lake',[(41.8,147,46),(42.8,122,46),(42.6,105.3,46),(39,104.85,46)],2,16)
curtain('south_lake',[(41.3,62,46),(42.1,77,46),(42.2,90.6,46),(39,91.2,46)],2,16)
# Junctions, not a single ring dropped across the slope.
region='approaches'
curtain('bend_rampart',[(53.76,77.6,43.9),(53.25,87,45.0),(52.6,94,46),(46,102.8,46),(42.3,104.55,46)],2.05,14)
curtain('ascent_cheek',[(53.8,78,43.45),(54.8,74.1,41.1),(65,76,38.6),(78,79.3,35.5),(89,82,33),(100,84.2,30.4)],1.65,12)
turret('bend_guard',55.65,78.4,26,45.25,2.88,False,10)
turret('turn_bastion',52.85,94.65,29,46.22,2.29,False,10)
# Reuse only traceable complete assemblies. Replaced ranges lose all old trims.
def retain(l):
    key=l.removeprefix('inst(').lstrip('_').split(' =')[0]
    return (l.startswith(('units(','def arch_cut','assert clearance(suraj_pol','assert clearance(chand_pol','assert connected(bhairav','assert clearance(bhairav','section(bhairav'))
        or key=='ganesh_route' or key.startswith(('suraj_','chand_','bhairav_','singh_','shila_','kesar_','north_spur','west_spur','south_spur','north_lower_enclosure','aram_bagh','diwan_i_aam','zenana_','private_terrace_return','private_south_apartments','rear_route','audience_east_gate'))
        or key.endswith(('_court_paving','_retaining_base')))
"""Additional native forms, evaluated inside model.py's authoring context."""
def bay(name,x,y,z,a,w=3.6,n=3):
    # Triple projected jarokha. Bracket tails enter the host's spring course.
    t=at(x,y,z,a); P=loc(x,y,z,a)
    emit(name+'_platform',box(w+.28,1.96,.24,0,-.8,0)+t,'dressed')
    emit(name+'_drip',box(w+.49,2.06,.14,0,-.83,.23)+t,'cream')
    rep(name+'_corbel','extrude2d([(-.23,0),(.29,0),(.29,1.32),(-1.62,1.32),(-1.62,1.02),(-1.11,.89),(-1.05,.65),(-.57,.48)],-.145,.145) | rot(90,0,90)'+f' | rot(0,0,{a})','dressed',[P(q,0,-1.29) for q in centers(w,n+1)])
    xs=[w*(i/n-.5) for i in range(n+1)]
    rep(name+'_shaft',col(1.85,.112),'cream',[P(q,-1.56,.36) for q in xs])
    emit(name+'_spandrel',cut(box(w+.29,.31,1.02,0,-1.56,1.83),[arc(.413*w/n,.5,.3,-.24,.72)+at(u,-1.56,1.82) for u in centers(w,n)])+t,'cream')
    for i,q in enumerate([-1,1]):
        emit(name+f'_side{i}',cut(box(.22,1.72,2.45,q*w/2,-.77,.36),[arc(.52,.41,1.35,.5,.6)+at(q*w/2,-.76,.36,90)])+t,'ochre')
    emit(name+'_rail',box(w,.22,.15,0,-1.56,.92)+t,'cream')
    rep(name+'_baluster',revolve([(0,0),(.09,0),(.09,.09),(.05,.18),(.085,.35),(.054,.5),(.083,.56),(.083,.61),(0,.61)],8),'dressed',[P(u,-1.56,.34) for u in centers(w,int(w/.24))])
    emit(name+'_canopy',box(w+.85,2.21,.19,0,-.9,2.83)+t,'dressed')
    emit(name+'_cap',box(w+.49,2.03,.14,0,-.86,3.01)+t,'cream')
def bangla(name,x,y,z,a,w,d,h):
    # Curved profile spanning the short direction, vertical ends at the eaves.
    pts=[(-d*.55,0),(d*.55,0)]+[(d*(.55-i*.055),h*(.11+.89*sin(i*pi/20)**.72)) for i in range(21)]
    emit(name,'extrude2d(['+','.join(map(f,pts))+f'],{f(-w/2)},{f(w/2)}) | rot(90,0,90)'+at(x,y,z,a),'dressed')
    emit(name+'_ridge',box(w+.12,.28,.19,0,0,h-.05)+at(x,y,z,a),'cream')
def slitstorey(name,x,y,z,a,w,n,h,m='ochre'):
    t=at(x,y,z,a);P=loc(x,y,z,a)
    us=centers(w,n)
    emit(name,cut(box(w,1.15,h,0,.575),[arc(.37,.34,.68,-.01,1.55)+at(q,.32,.51) for q in us])+t,m)
    rep(name+'_slit_casing',ring(.37,.34,.68,0,.092,.18)+f' | rot(0,0,{a})','cream',[P(u,-.07,.51) for u in us])
    emit(name+'_sill',box(w+.15,1.45,.19,0,.51,h-.04)+t,'dressed')
    emit(name+'_belt',box(w+.08,1.42,.17,0,.51,-.015)+t,'cream')
def lattice(name,pts,a=0):
    tile='box(1.12,.15,1.64,z0=0) | cut(cyl(.067,.52,segs=6,axis=y),at=[(i*.155+.076*(j%2),0,j*.15+.14) for i in range(-3,3) for j in range(10)])'
    rep(name+'_jali',tile+f' | rot(0,0,{a})','cream',pts)
region='public'
# Ganesh gateway faces the public court (+north). Vault remains aligned over the existing ascent.
t=at(0,.7,54,180)
tools=[arc(1.78,1.72,3.05,-.5,9),arc(3.34,2.68,4.38,-.2,3.38)+at(0,-3.24)]
for q in [-6.49,6.49]:
    tools.extend([arc(1.49,1.2,3.49,.62,2.43)+at(q,-3.22),arc(.88,.54,1.1,0,1.78)+at(q,-3.14,5.44)])
for q in range(-4,5):tools.append(arc(.715,.65,1.56,-.02,2.86)+at(q*2.05,-3.08,8.32))
emit('ganesh_pol',cut(box(19.15,6.1,11.75),tools)+t,'fresco')
lines.extend(['_ganesh_probe = box(3.04,7,2.7,at=(0,.7,55.6))','assert clearance(ganesh_pol,_ganesh_probe)>.1, "Ganesh central walking volume"','assert connected(ganesh_pol), "ceremonial arch"','section(ganesh_pol,56)'])
for i,(w,h,s,v,d,m) in enumerate([(1.78,1.72,3.05,-1.61,.17,'cream'),(1.98,1.93,3.05,-1.64,.19,'red'),(3.34,2.68,4.38,-3.13,.21,'cream'),(3.58,2.92,4.38,-3.10,.13,'green_inlay'),(3.76,3.10,4.38,-3.18,.18,'cream')]):
    emit('ganesh_band_'+str(i),ring(w,h,s,0,d,.32)+at(0,v)+t,m)
for i,q in enumerate([-6.49,6.49]):
    emit('ganesh_niche'+str(i),ring(1.49,1.2,3.49,.62,.24,.35)+at(q,-3.15)+t,'cream')
    emit('ganesh_reveal'+str(i),ring(1.20,1.02,3.39,.8,.14,.24)+at(q,-2.10)+t,'green_inlay')
    emit('ganesh_sill'+str(i),box(3.57,1.82,.25,q,-2.98,.45)+t,'dressed')
    bay('ganesh_oriel'+str(i),q,3.74,58.81,180,3.45,3)
for i,q in enumerate([-9.15,-4.32,4.32,9.15]):
    emit('ganesh_pier'+str(i),box(.56,.74,11.55,q,-3.18)+t,'cream')
    emit('ganesh_inset'+str(i),box(.23,.128,10.96,q,-3.56,.26)+t,'red')
for i,(z,d,m) in enumerate([(7.83,1.02,'cream'),(8.04,.89,'green_inlay'),(11.04,1.04,'red'),(11.26,2.28,'cream')]):
    emit('ganesh_eave'+str(i),box(19.57,d,.23,0,-3.2,z)+t,m)
rep('ganesh_frieze_ornament','box(.18,.12,.18,rot=(0,45,0))','red',[(q,4.43,61.95) for q in centers(18.85,57)])
rep('ganesh_clerestory',ring(.715,.65,1.56,0,.125,.21),'cream',[(q*2.05,3.82,62.32) for q in range(-4,5)])
lattice('ganesh_royal',[(q*2.05,3.52,62.32) for q in range(-4,5)])
emit('ganesh_roof',box(20.14,7.1,.29,0,.89,65.72),'roof')
bangla('ganesh_crown',0,1.05,65.99,0,8.6,5.54,1.69)
for i,q in enumerate([-6.76,6.76]):pavilion('ganesh_flank'+str(i),q,1,66,1.83,1.93)
for i,(x,w) in enumerate([(-26.79,34.46),(21.79,24.46)]):
    rangehouse('ceremony_wing'+str(i),x,4.46,54,180,w,8.4,8.8,round(w/4.1),'ochre',True)
    slitstorey('ceremony_attic'+str(i),x,3.65,63.04,180,w-.7,round(w/2.55),2.19,'cream')
# The forecourt landing is seated into the exposed public podium.
rangehouse('lion_landing',6.7,56.2,45,180,48.4,4.14,8.66,11,'ochre',True)
slitstorey('lion_upper',6.7,55.5,53.9,180,48.25,18,2.08)
bay('public_ledger',42.7,32,58.66,90,5.05,4)
slitstorey('kacheri_roof',42.7,36.3,63.18,90,20,10,1.92)
region='private'
# Projecting bays and upper roof, with return arcade facing the garden.
rangehouse('mirror_court',3.5,-30,59,-90,36,5.2,7.59,9,'cream',True)
slitstorey('mirror_zenana',3.2,-30,66.83,-90,35.8,16,2.79)
for i,q in enumerate([-36,-26.5,-20.3]):bay('jas_overlook'+str(i),36,q,65.94,90,3.95 if i==1 else 3.2)
bay('jas_upper_jharokha',32.5,-27.95,74.34,90,4.82,4)
bangla('jas_bangla',20,-27,81.79,90,13.25,8,1.8)
slitstorey('west_retreat',-43.8,-27,65.5,-90,35,13,3.47)
curtain('west_garden_guard',[(-45,-64,60),(-48,-47,58.5),(-48,-8,58.5),(-53,6,55.5),(-56,44,55.5),(-48,66,49)],2.7,21)
region='residential'
for i,n in enumerate([-107.2,-92,-82]):bay('zenana_oriel'+str(i),34,n,68.44,90,4.2 if i==1 else 3.19)
for i,n in enumerate([-29,-8,13]):bay('zenana_south_oriel'+str(i),n,-134,68.87,0,3.65)
slitstorey('mansingh_lantern',32.8,-92,77.43,90,14.3,7,1.93)
rangehouse('zenana_return',26.2,-126.45,64,90,15.1,3,9.13,3,'ochre')
rangehouse('rear_watch',-38.4,-87,78.68,-90,12,6.8,3.16,4,'cream',True)
curtain('apartment_toe',[(-42,-127,62),(-46,-112,62),(-47,-82,62),(-44,-63,61)],2.66,22)
for i,(x,y) in enumerate([(37.6,-110),(38,-84),(-28,-141),(15,-139)]):turret(f'res_toe_{i}',x,y,38,62.1,2.53)
region='jaleb'
# Deep ties from gate blocks to the lower service roof. Keep 05.8F vaults and pivots.
for i,side in enumerate((-1,1)):
    n=98+side*8.08
    turret('sun_flank'+str(i),38.2,n,39.5,55.15,1.74,False,8)
    emit('sun_link'+str(i),box(7.94,3.12,9.97,34.12,n,44.98),'ochre')
    emit('sun_coping'+str(i),box(8.47,3.45,.28,34.12,n,54.94),'dressed')
    n=122+side*9.49
    turret('moon_flank'+str(i),-45.14,n,35,54.32,2.23,False,8)
    emit('moon_return'+str(i),box(10.65,1.9,9.72,-40.2,n,44.42))
    emit('moon_base'+str(i),box(4,6.1,8.55,-45.98,122+side*6.57,35.98),'base')
    emit('moon_lip'+str(i),box(4.15,6.24,.19,-45.98,122+side*6.57,44.52),'dressed')
rangehouse('moon_drum',-43.51,122,54.98,-90,11.2,6.75,3.04,5,'ochre',True)
bangla('moon_drum_roof',-40.14,122,58.24,-90,11.5,6.82,1.14)
slitstorey('sun_crown',38.1,98,57.15,90,6.6,5,1.78,'ochre')
rep('sun_jali','box(.48,.14,.89,z0=0) | cut(cyl(.044,.32,segs=6,axis=y),at=[(i*.107,0,j*.108+.10) for i in range(-1,2) for j in range(7)]) | rot(0,0,90)','cream',[(37.99,98+q,57.66) for q in centers(6.6,5)])
for i,(x,y,a,w,n) in enumerate([(-48.6,87,-90,44,12),(2,160.72,180,64,18),(-47.6,138,-90,12,4)]):
    slitstorey('enclosure_watch'+str(i),x,y,50.16,a,w,n,2.63)
for i,y in enumerate([72,92,106]):turret('west_buttress'+str(i),-49.1,y,33,52.91,2.58,False,8)
region='approaches'
# Reinforced downhill wing with a terminal turn, stepped curbs and deep ramp-side reveals.
turret('ascent_end',100,84.25,16,30.55,1.88)
curtain('descent',[(100,84,30.4),(107,86.2,26.2),(110,88.4,24.8)],1.2,9)
t=at(48.76,78,36.9,3)
emit('bend_archivolt',ring(3.8,2.0,5.35,0,.24,.32)+at(0,-2.47)+t,'cream')
emit('bend_back',ring(3.45,1.65,5.35,0,.35,.26)+at(0,2.46)+t,'dressed')
for j,q in enumerate([-4.88,4.88]):
    emit('bend_shoe'+str(j),box(1.67,5.73,5.96,q,0,-.31)+t,'base')
    emit('bend_abacus'+str(j),box(1.93,5.99,.31,q,0,5.63)+t,'dressed')
    emit('bend_spandrel'+str(j),'cyl(.42,.24,segs=16,axis=y)'+at(q,-2.45,7.64)+t,'dressed')
emit('bend_back_breast',box(11.62,.49,.81,0,2.2,9.9)+t)
emit('bend_eave',box(12.03,.91,.21,0,-2.48,9.31)+t,'cream')
# Structural wall returns and buttresses. Each rib flares at the foot and ends at the table.
region='public'
for i,q in enumerate(centers(36,9)[:-1]):
    emit('audience_batter'+str(i),'loft([(0,[(-.8,-1.53),(.8,-1.53),(.8,.42),(-.8,.42)]),(14.7,[(-.39,-.49),(.39,-.49),(.39,.2),(-.39,.2)])])'+at(44,34+q,38.98,90),'dressed')
curtain('audience_link',[(42,15,52),(41,9,52),(39,4,52),(39,-3,54),(42,-10,56.9)],2.12,21)
curtain('forecourt_link',[(42,49,47.5),(43.6,55,46),(40,63,46)],1.86,16)
# A restrained stone rosette in each spandrel. No attempted recreation of the sacred painting.
for i,q in enumerate([-3.04,3.04]):
    emit('ganesh_boss'+str(i),'cyl(.44,.20,axis=y,segs=24)'+at(q,3.78,60.94),'green_inlay')
    rep(f'ganesh_{i}_frieze_ornament','cyl(.078,.095,axis=y,segs=10)','cream',[(q+.28*cos(k*pi/5),3.90,60.94+.28*sin(k*pi/5)) for k in range(10)])
region='residential'
# A stepped return, not a paper-thin corner where the two lower galleries meet.
emit('south_return_masonry',box(7.35,11.41,12.7,28.28,-122.95,58.1),'ochre')
slitstorey('south_return',32.72,-122.89,68.85,90,11.08,5,2.8)
region='jaleb'
# Narrow inward faces at the drum house landing frame the change of level.
for i,q in enumerate([-1,1]):
    emit('moon_threshold'+str(i),box(4.25,1.72,1.03,-45.73,122+q*4.56,44.67),'ochre')
    emit('moon_landing_cap'+str(i),box(4.45,1.89,.16,-45.73,122+q*4.56,45.69),'cream')

for pose in ['proof','closed']:
    src=(prior/(pose+'.sculta')).read_text().splitlines()
    keep=[l for l in src if retain(l)]
    # Check both endpoints of the ramp enclosure and the gate vaults in the final assembly.
    joins=[("bhairav_pol","bhairav_west_foundation_return"),("bhairav_west_foundation_return","south_lake_0_retaining"),("bhairav_pol","bend_guard_buttress"),("bend_guard_buttress","bend_rampart_0_retaining"),("turn_bastion_buttress","bend_rampart_2_retaining"),("bend_rampart_3_retaining","north_lake_2_retaining"),("sun_link0","suraj_pol"),("moon_return0","chand_pol"),("ganesh_pol","ceremony_wing0")]
    checks=[f'assert clearance({a},{b})<.001, "seat {a} to {b}"' for a,b in joins]
    keep=[l for l in keep if not l.startswith("assert clearance(") or "door_" not in l]
    checks.extend(f'assert clearance({l.split("_")[0]}_pol,{l.split(" = ")[0]})>.005, "open hardware and wood inside vault"' for l in keep if "_door_open_" in l and " = " in l)
    (out/(pose+'.sculta')).write_text('\n'.join(keep+lines+checks)+'\n')
    print(pose,len(keep),len(lines))
shutil.copyfile(prior/'hinge-pivots.json',out/'hinge-pivots.json')
