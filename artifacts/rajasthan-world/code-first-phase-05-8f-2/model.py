"""Patch only defensive courses and approach beds in the approved-for-review source."""
from pathlib import Path
import ast, json, math, re, shutil
import numpy as np

here=Path(__file__).resolve().parent
old=here.parent/'code-first-phase-05-8f-1/assets'
out=here/'assets'
src=(old/'proof.sculta').read_text().splitlines()
grid=np.fromfile(here/'private-review/grid.bin',dtype='<f4').reshape(369,329,3)[:,:,1]
site=json.loads((here.parent/'code-first-phase-05-8d/site.json').read_text())
def ground(x,y):
    u,v=(x+360)/2.5,(y+570)/2.5
    i,j=int(u),int(v)
    a,b=u-i,v-j
    p,q=grid[j:j+2,i:i+2]
    return float(p[0]*(1-a-b)+p[1]*a+q[0]*b if a+b<=1 else q[1]*(a+b-1)+q[0]*(1-a)+p[1]*(1-b))
def fmt(p):return '('+','.join(str(round(float(v),5)) for v in p)+')'
def points(p):return '['+','.join(fmt(v) for v in p)+']'
def emit(name,body,mat='base',region='approaches'):
    color={'base':'.65,.49,.32','ochre':'.82,.62,.36','dressed':'.84,.71,.52','paving':'.67,.59,.48'}[mat]
    parts.append(f'{name} = {body} | mat("{mat}",color=({color}),roughness=.87) | flat() | group("amber/{region}")')
def vertical(name,path,width,lo,hi,mat='base',group='approaches'):
    # Vertical rulings keep the Sculta sheet thickness horizontal even on steep rises.
    rows=[points([(x,y,z+a),(x,y,z+b)]) for (x,y,z),a,b in zip(path,lo,hi)]
    emit(name,'sheet(['+','.join(rows)+f'],t={round(width,4)})',mat,group)
def stations(p,step):
    for a,b in zip(p,p[1:]):
        n=math.ceil(math.dist(a[:2],b[:2])/step)
        for i in range(n):yield tuple(x+(y-x)*i/n for x,y in zip(a,b))
    yield p[-1]
parts=[]; paths={}; seats=[]
def seat(a,b):seats.append((a,b))
def course(name,path,w,crenels=True,group='jaleb'):
    paths[name]=dict(width=w,stations=path)
    lower=[min(-3.5,min(ground(x+dx*w*.58,y+dy*w*.58) for dx,dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1)])-z-3.1) for x,y,z in path]
    zeros=[0]*len(path)
    vertical(name+'_retaining',path,w,lower,zeros,'base',group)
    vertical(name+'_walk',path,w+.19,[-.024]*len(path),[.19]*len(path),'dressed',group)
    vertical(name+'_parapet',path,min(.66,w*.65),[.17]*len(path),[.90]*len(path),'ochre',group)
    seat(name+'_retaining',name+'_walk');seat(name+'_walk',name+'_parapet')
    if not crenels:return
    # One pitch along the chain. Leave tower caps free of interpenetrating merlons.
    at=0; phase=.56
    for i,(a,b) in enumerate(zip(path,path[1:])):
        size=math.dist(a[:2],b[:2]); line=[]
        while phase<at+size:
            t=(phase-at)/size; phase+=1.09
            x,y,z=(u+(v-u)*t for u,v in zip(a,b))
            if any(math.hypot(x-u,y-v)<r for u,v,r in [(55.65,78.4,3.34),(52.85,94.65,2.59),(100,84.25,2.04),(40,146,4.2),(39.2,62,4.1),(-41,156,4.1),(48.76,78,6.2)]):continue
            line.append((x,y,z+.73))
        at+=size
        if line:
            az=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))
            key=f'{name}_{i}_merlon'
            parts.extend([f'_{key} = arch_cut(.425,.31,.43,0,.55) | rot(0,0,{az:.5f}) | mat("ochre",color=(.82,.62,.36),roughness=.87) | flat()',f'inst(_{key},at={points(line)},group="amber/{group}",name="{key}")'])
def drum(key,x,y,z,r):
    h=min(z-2,ground(x,y)-4)
    emit(key,f'cone({r*1.16:.4f},{r},{z-h:.5f},segs=16,z0=0) | move'+fmt((x,y,h)))
    emit(key+'_rim',f'cyl({r+.18},.26,segs=16) | move'+fmt((x,y,z+.08)),'dressed')
    emit(key+'_crown',f'pipe({r+.06},{r-.42},.91,segs=16) | move'+fmt((x,y,z+.64)),'ochre')
    seat(key,key+'_rim');seat(key+'_rim',key+'_crown')
# Use the existing F.1 alignment data without rerunning its authoring program.
tree=ast.parse((old.parent/'model.py').read_text())
runs={a[0]:a[1:3] for node in tree.body if isinstance(node,ast.Expr) and isinstance(node.value,ast.Call) and getattr(node.value.func,'id','')=='curtain' for a in [[ast.literal_eval(e) for e in node.value.args[:3]]]}
# Retaining toes finish just below their terrace datum. At these runs the
# rendered hillside used to swallow the coping, even on the centre line.
for k,h in [('south_toe',64.12),('apartment_toe',64.12),('private_toe',58.7)]:
    runs[k][0][:]=[(x,y,max(z,h)) for x,y,z in runs[k][0]]
runs['north_apron'][0][:1]=[(-44.9,131.4,46),(-47,134,46),(-47,142,46)]
runs['west_apron'][0].append((-44.8,112.6,46))
runs['north_lake'][0][-1]=(37.5,105.6,46)
runs['south_lake'][0][-1]=(37.4,90.4,46)
runs['bend_rampart'][0][:]=[(55.25,79.92,45.24),(53.25,87,45.55),(52.85,94.65,46.21),(46,102.8,46.08),(42.55,105.3,45.97)]
runs['ascent_cheek'][0][:2]=[(55.7,76.6,45.18),(57.35,74.36,42.34),(60.3,74.86,40.54)]
runs['descent'][0][-1]=(110.1,88.15,24.64)
for name,(path,width) in runs.items():
    course(name,path,width,True,'approaches' if name in ('ascent_cheek','descent','bend_rampart') else 'residential' if name=='south_toe' else 'jaleb')
for a,b in [('north_apron','moon_return1'),('west_apron','moon_return0'),('north_lake','sun_link1'),('south_lake','sun_link0'),('bend_rampart','north_lake_retaining'),('bend_rampart','turn_bastion_buttress'),('bend_rampart','bend_guard_buttress'),('ascent_cheek','bend_guard_buttress'),('ascent_cheek','ascent_end_buttress'),('descent','ascent_end_buttress'),('north_apron','watch_ne_buttress'),('north_lake','watch_ne_buttress'),('south_lake','watch_se_buttress'),('south_lake','bhairav_west_foundation_return'),('south_toe','residential_retaining_base')]:seat(a+'_retaining',b)
def gridFor(key):
    line=next(l for l in src if l.startswith(key+' = sheet('))
    return np.array(ast.literal_eval(line.split('sheet(')[1].split(',t=')[0]))
# A low northern return lies under the Chand road. Stop either side of the carriageway.
ridge={**site['ridge'],'north_lower_enclosure':gridFor('north_lower_enclosure').mean(axis=1)[:,:2].tolist()}
ridge['north_lower_enclosure']=[[-68.3,145.4],*ridge['north_lower_enclosure'][3:]]
ridge['north_spur'][0]=[-45,151]
ridge['west_spur'][0]=[-44,-118]
for key,p in ridge.items():
    xy=list(stations(p,3.2))
    z=[max(ground(x+u,y+v) for u,v in [(0,0),(1,0),(-1,0),(0,1),(0,-1)])+2.75 for x,y in xy]
    path=[(x,y,round(max(h-.59,(z[max(0,i-1)]+2*h+z[min(i+1,len(z)-1)])/4),4)) for i,((x,y),h) in enumerate(zip(xy,z))]
    course(key,path,2,False,'ridge')
    for j,(x,y) in enumerate(p):
        if j==0 and key!='north_lower_enclosure' or j%2 and j!=len(p)-1 or j==len(p)-1 and key=='north_lower_enclosure':continue
        z=next(v for a,b,v in path if (a,b)==(x,y))
        label=key+'_drum_'+str(j)
        drum(label,x,y,z+.28,1.72 if j in (0,len(p)-1) else 2.14)
        seat(key+'_retaining',label)
for a,b in [('north_spur','north_apron'),('west_spur','south_toe'),('south_spur','south_toe'),('north_lower_enclosure','west_apron')]:seat(a+'_retaining',b+'_retaining')
# Keep the existing widths, centre stations, vault alignment and both independent door poses.
for gate,last in [('suraj',7),('chand',3)]:
    key=gate+'_route'
    rows=gridFor(key)
    # Tuck the final edge under the level court finish. Preserve outer sill levels.
    if gate=='chand':
        rows[4:7,:,2]=44.30
        rows[7,:,2]=44.87
        lane=rows[2:].copy()
        lane[:,:,:2]=lane[:,:,:2]*.978+lane.mean(axis=1)[:,None,:2]*.022
        throat=points([*lane[:,0,:2],*lane[::-1,1,:2]])
        cut=' | cut(extrude2d('+throat+',40.5,45.6))'
    else:
        rows[8:,:,2]=44.855
    dense=[]
    for a,b in zip(rows,rows[1:]):
        count=math.ceil(np.linalg.norm((b-a).mean(axis=0))/1.4)
        dense.extend(a+(b-a)*i/count for i in range(count))
    dense.append(rows[-1])
    emit(key,'sheet(['+','.join(points(row) for row in dense)+'],t=.24)','paving')
    for side in range(2):
        edge=rows[:last+1,side].tolist()
        k=gate+'_edge'+str(side)
        # The right side terminates into the existing uphill guard circuit.
        if side and gate=='suraj':edge=edge[:5]+[[61.3,73.28,34.94],[55.74,71.99,36.0],[52.17,73.95,37.7],[53.61,76.43,38.26]]
        if side and gate=='chand':edge.extend([[-52.03,127.2,43.96],[-50.32,121.01,44.3],[-46.8,119.55,44.3]])
        vertical(k,edge,.54,[-5.2]*len(edge),[.83]*len(edge),'base')
        vertical(k+'_coping',edge,.65,[.81]*len(edge),[1.02]*len(edge),'dressed')
        seat(k,k+'_coping');seat(k,key)
        paths[k]=dict(width=.54,stations=edge)
    center=rows[:last+2].mean(axis=1).tolist()
    # A conforming bedding layer follows the inclined paving. The deeper fill
    # stays below its soffit even at the swept turn.
    bedding=[row+np.array([0,0,-.41]) for row in dense]
    emit(gate+'_substrate','sheet(['+','.join(points(row) for row in bedding)+'],t=.8)')
    seat(key,gate+'_substrate')
    vertical(gate+'_roadbed',center,site['routes'][gate]['width']-.46,[-6.75]*len(center),[-.64]*len(center),'base')
    seat(gate+'_roadbed',gate+'_substrate')
    x,y,z=center[0]
    drum(gate+'_landing',*rows[0,0,:2],z+.02,1.04)
    seat(gate+'_edge0',gate+'_landing')
    drum(gate+'_far_landing',*rows[0,1,:2],z+.02,1.04)
    seat(gate+'_edge1',gate+'_far_landing')
    if gate=='suraj':
        # Descending shore landing, fitted between the two existing edge piers.
        for j in range(14):
            h=2.88-.192*j
            emit('shore_step_'+str(j),f'box(.47,4.86,{h+1.5:.4f},z0=-1.5) | rot(0,0,-9.16) | move'+fmt((181.05+.45*j,111-.0725*j,0)),'paving')
            seat('shore_step_'+str(j),'suraj_roadbed' if j==0 else 'shore_step_'+str(j-1))
# Feather lower breast into the road edge at its measured end.
# A rising breast at the wall end meets the uphill verge instead of dying on the bank.
drum('descent_heel',110.1,88.15,24.82,1.38)
seat('descent_retaining','descent_heel')
seat('bhairav_pol','bend_guard_buttress');seat('bhairav_pol','bhairav_west_foundation_return')
seat('north_apron_retaining','jaleb_retaining_base')
for a,b in [('south_toe','apartment_toe'),('apartment_toe','west_garden_guard'),('west_garden_guard','west_apron'),('south_toe','private_toe'),('private_toe','audience_link'),('forecourt_link','south_lake')]:
    seat(a+'_retaining',b+'_retaining')
seat('suraj_edge1','bend_shoe1')
def keep(line):
    key=line.split(' = ')[0].removeprefix('inst(').lstrip('_')
    return not (key.startswith(tuple(k+'_' for k in runs)) or key.startswith(tuple(ridge)) or key.startswith(('suraj_route','chand_route')) or line.startswith('assert') and 'seat ' in line and '_retaining' in line)
sweeps=[]
for pivot in json.loads((old/"hinge-pivots.json").read_text()):
    gate=pivot["gate"]; leaf=0 if pivot["leaf"]<0 else 2
    for line in (old/"closed.sculta").read_text().splitlines():
        if line.startswith(f"{gate}_door_closed_{leaf}_"):
            key=line.split(" = ")[0]
            partswing=f"assert swing_clear({key},{gate}_pol,origin={fmt(pivot['sculta_metres'])},axis=z,deg={pivot['open_degrees']},steps=22), \"sweep {key}\""
            sweeps.append(partswing)
checks=[f'assert clearance({a},{b})<.001, "bearing {a} {b}"' for a,b in seats]
for pose in ['proof','closed']:
    data=[l for l in (old/(pose+'.sculta')).read_text().splitlines() if keep(l)]
    # Shorten only the outward end of the northern lip, clear of the turning lane.
    data=[line.replace('box(4.15,6.24,0.19) | move(-45.98','box(3.69,6.24,0.19) | move(-45.75') if line.startswith('moon_lip1 =') else line for line in data]
    data=[line.replace(' | mat(',cut+' | mat(',1) if line.startswith(('jaleb_retaining_base =','jaleb_court_paving =')) else line for line in data]
    (out/(pose+'.sculta')).write_text('\n'.join(data+parts+checks+(sweeps if pose=='closed' else []))+'\n')
shutil.copyfile(old/'hinge-pivots.json',out/'hinge-pivots.json')
(out/'paths.json').write_text(json.dumps(paths,indent=1)+'\n')
subset=[l for l in (old/'junctions.sculta').read_text().splitlines() if keep(l)]
subset.extend(l for l in parts if l.split(' = ')[0] in ['bend_rampart_retaining','north_lake_retaining','south_lake_retaining','ascent_cheek_retaining','bend_rampart_walk','bend_rampart_parapet'])
(out/'junctions.sculta').write_text('\n'.join(subset)+'\n')
print(len(parts),'defensive statements,',len(checks),'seats')
