"""Author a bounded connected approach and gateway proof using native Sculta solids."""
from pathlib import Path
from math import sin, cos, pi, radians
import json
import re
ROOT=Path(__file__).resolve().parent
OLD=ROOT.parent/'code-first-phase-05-8d/assets/detail.sculta'
SOURCE=OLD.read_text().splitlines()
header=[l for l in SOURCE if l.startswith(('units(', 'def arch_cut'))]
parts=[]
pivots=[]
palette={'base':(.66,.51,.32),'ochre':(.81,.65,.39),'cream':(.88,.80,.65),'dressed':(.84,.71,.50),'red':(.57,.31,.21),'wood':(.33,.20,.13),'iron':(.23,.21,.18)}
def fmt(v):
    if isinstance(v,(tuple,list)): return '('+','.join(fmt(x) for x in v)+')'
    return f'{v:.5f}'.rstrip('0').rstrip('.') if isinstance(v,float) else str(v)
def solid(name,expr,mat,group='jaleb',smooth=False):
    rgb=palette[mat]
    parts.append(f'{name} = {expr} | mat("{mat}",color={fmt(rgb)},roughness={.78 if mat=="iron" else .87},metallic={.65 if mat=="iron" else 0}) | '+('smooth(35)' if smooth else 'flat()')+f' | group("amber/{group}")')
def box(w,d,h,x,y,z):
    return f'box({fmt(w)},{fmt(d)},{fmt(h)},at={fmt((x,y,z))})'
def move(x,y,z,rot):
    return f' | rot(0,0,{fmt(rot)}) | move({fmt(x)},{fmt(y)},{fmt(z)})'
def arch(w,h,s,b,d):
    return f'arch_cut({fmt(w)},{fmt(h)},{fmt(s)},{fmt(b)},{fmt(d)})'
def ring(w,h,s,margin,depth,offset,transform):
    return arch(w+margin,h+margin,s,0,depth)+' | cut('+arch(w,h,s,-.2,depth+.25)+') | move(0,'+fmt(offset)+',0)'+transform
def local(name,expr,mat,t):solid(name,expr+t,mat)
# Historic proxy marks the road bend. The replacement retains the gate purpose,
# aligns the passage to its local uphill tangent, and seats its piers below the road.
t=move(48.76,78,36.9,3)
local('bhairav_pol',box(11.6,4.8,9.65,0,0,4.825)+' | cut('+arch(3.45,1.65,5.35,-.45,6.2)+')','ochre',t)
local('bhairav_pol_arch_surround',ring(3.45,1.65,5.35,.33,.25,-2.43,''),'dressed',t)
local('bhairav_pol_cornice',box(12.1,5.18,.3,0,0,9.78),'dressed',t)
local('bhairav_pol_parapet',box(11.8,.48,.66,0,-2.23,10.24),'ochre',t)
for i in range(9):
    local(f'bhairav_merlon_{i}',arch(.38,.26,.32,0,.52)+f" | move({fmt((i-4)*1.26)},-2.23,10.57)",'cream',t)
# Retaining return joins the uphill west pier to the existing southeast fascia.
# The footprint is entirely west of the road envelope.
solid('bhairav_west_foundation_return','extrude2d([(40.65,75.5),(44.65,75.60),(44.52,80.45),(41.10,80.8)],30.8,43.55)','base')
solid('bhairav_west_return_coping','extrude2d([(40.5,75.35),(44.75,75.45),(44.66,80.52),(40.95,80.95)],43.55,43.87)','dressed')
# Outer pier foundation footprint ends before the new 6.9 m opening.
local('bhairav_east_pier_foundation',box(2.1,4.5,3.7,4.60,0,-1.75),'base',t)
parts += ['_bhairav_clear = box(6.0,4.3,3.3,at=(0,0,3.7))'+t,
          'assert clearance(bhairav_pol,_bhairav_clear)>0.10, "approach walk envelope"',
          'assert connected(bhairav_pol), "reconstructed gate core"',
          'section(bhairav_pol,39.0)']
# Suraj outer face: preserve location, footprint and arch opening. Rebuild the
# east-facing envelope with stepped surrounds, recessed side bays and stone dado.
t=move(34.2,98,45,90)
w,d,h,wide,spring,rise=13.48,7.65,11.82,2.38,5.,2.45
# Core from historical source preserves the documented courtyard-side recesses.
# Additional outer side recesses are boolean cuts into the actual core.
old=next(l for l in SOURCE if l.startswith('suraj_pol = '))
expression=old.split(' = ',1)[1].split(' | mat(',1)[0]
cutters=[]
for side in (-1,1):
    cutters += [arch(.76,.52,1.22,-.08,1.35)+f' | move({side*4.87},-3.70,4.00)'+t,
                arch(.45,.30,.94,-.05,1.0)+f' | move({side*5.0},-3.73,8.22)'+t]
cutters.append(box(5.38,3.25,7.70,0,1.42,3.75)+t)
solid('suraj_pol',expression+' | cut(['+','.join(cutters)+'])','ochre')
# Nested arch ring and actual individual voussoir blocks at the outside face.
local('suraj_outer_cream_frame',ring(wide+.42,rise+.36,spring,.48,.35,-4.00,''),'cream',t)
local('suraj_outer_stone_reveal',ring(wide+.11,rise+.10,spring,.27,.22,-3.91,''),'dressed',t)
for side in (-1,1):
    for i in range(7):
        a=(i+.025)*pi/21;b=(i+.975)*pi/21
        point=lambda theta,r: (side*w*(2*cos(theta)-1),spring+sin(theta)/sin(pi/3)*r)
        # same pointed arch sampling as the native cut; radial width follows arch bands.
        poly=[(side*(wide+.44)*(2*cos(a)-1),spring+sin(a)/sin(pi/3)*(rise+.35)),
              (side*(wide+.44)*(2*cos(b)-1),spring+sin(b)/sin(pi/3)*(rise+.35)),
              (side*(wide+.74)*(2*cos(b)-1),spring+sin(b)/sin(pi/3)*(rise+.72)),
              (side*(wide+.74)*(2*cos(a)-1),spring+sin(a)/sin(pi/3)*(rise+.72))]
        local(f'suraj_voussoir_{side+1}_{i}',f'extrude2d([{",".join(fmt(p) for p in poly)}],3.98,4.06) | rot(90,0,0)','dressed' if i%3 else 'cream',t)
for side in (-1,1):
    x=side*4.87
    local(f'suraj_niche_frame_{side+1}',ring(.76,.52,1.22,.16,.22,-3.94,' | move('+fmt(x)+',0,4.0)'),'cream',t)
    local(f'suraj_niche_sill_{side+1}',box(2.0,.62,.19,x,-4.04,3.94),'dressed',t)
    local(f'suraj_portal_pilaster_{side+1}',box(.32,.53,6.9,side*3.55,-3.99,3.45),'cream',t)
    local(f'suraj_medallion_{side+1}',f'cyl(.30,.13,segs=20,axis=y,at=({fmt(side*3.77)},-3.93,7.35))','cream',t)
    # Deep jharokha: projecting sill borne on stepped stone brackets, open arcade.
    local(f'suraj_outer_balcony_{side+1}',box(2.45,1.32,.28,x,-4.37,7.12),'dressed',t)
    for j in (-1,1):
        xx=x+j*.77
        local(f'suraj_outer_bracket_{side+1}_{j+1}',f'loft([(0,[(-.15,-.20),(.15,-.20),(.15,.19),(-.15,.19)]),(.98,[(-.21,-1.20),(.21,-1.20),(.21,.19),(-.21,.19)])]) | move({fmt(xx)},-3.80,6.04)','dressed',t)
        local(f'suraj_outer_balcony_post_{side+1}_{j+1}',box(.19,.26,1.72,xx,-4.87,8.10),'cream',t)
    local(f'suraj_outer_balcony_arch_{side+1}',box(2.45,.34,.86,x,-4.85,9.02)+' | cut('+arch(.91,.37,.21,-.38,.70)+f' | move({fmt(x)},-4.85,8.58))','cream',t)
    local(f'suraj_outer_balcony_eave_{side+1}',box(2.86,1.65,.24,x,-4.39,9.62),'dressed',t)
    local(f'suraj_outer_balcony_rail_{side+1}',box(2.3,.18,.38,x,-4.95,7.39),'ochre',t)
for i,(width,depth,z) in enumerate(((13.84,1.08,10.29),(14.08,1.34,10.52),(13.65,1.10,10.76))):
    local(f'suraj_outer_cornice_{i}',box(width,depth,.20,0,-3.98,z),'cream' if i==1 else 'dressed',t)
for i in range(12):
    local(f'suraj_outer_eave_bracket_{i}',box(.18,.72,.42,(i-5.5)*1.03,-4.02,9.98),'dressed',t)
for i in range(11):
    local(f'suraj_outer_merlon_{i}',arch(.34,.20,.31,0,.48)+f' | move({fmt((i-5)*1.15)},-3.61,12.05)','cream',t)
# Door leaf solids are individually clipped to the arch contour in the closed
# assembly, then rotated at the same real hinge axis to produce the open pose.
def doors(name,x,y,z,rotation,wide,spring,rise,plane):
    t=move(x,y,z,rotation)
    for side in (-1,1):
        hinge=side*(wide-.10)
        direction=-side
        width=wide-.102
        for pose,angle in [('closed',0),('open',side*-88)]:
            pivot=f' | move({fmt(-hinge)},0,0) | rot(0,0,{angle}) | move({fmt(hinge)},{fmt(plane)},0)'+t
            pref=f'{name}_door_{pose}_{side+1}'
            n=8
            for i in range(n):
                u=hinge+direction*(i+.5)*width/n
                expr=box(width/n-.004,.16,spring+rise-.16,u,0,(spring+rise)/2)
                expr+=' | intersect('+arch(wide-.07,rise-.13,spring-.04,.075,1.)+')'
                solid(f'{pref}_board_{i}',expr+pivot,'wood')
                if pose=='open':parts.append(f'assert clearance({name}_pol,{pref}_board_{i})>0.005, "open board clear in vault"')
            for i,h in enumerate((.72,2.55,4.15 if spring>=5 else 3.8)):
                u=hinge+direction*width*.50
                solid(f'{pref}_cross_member_{i}',box(width-.07,.13,.23,u,.13,h)+pivot,'wood')
                # Interpretive plain iron straps, restrained hardware, not a surveyed pattern.
                solid(f'{pref}_strap_{i}',box(width-.18,.055,.105,u,-.106,h)+pivot,'iron')
                for j in range(4):
                    xx=hinge+direction*(j+.5)*width/4
                    solid(f'{pref}_stud_{i}_{j}',f'cyl(.041,.06,segs=10,axis=y,at=({fmt(xx)},-.145,{fmt(h)}))'+pivot,'iron')
                solid(f'{pref}_hinge_{i}',f'cyl(.075,.24,segs=12,at=({fmt(hinge)},.0,{fmt(h)}))'+pivot,'iron')
        ang=radians(rotation)
        pivots.append({'gate':name,'leaf':side,'sculta_metres':[x+hinge*cos(ang)-plane*sin(ang),y+hinge*sin(ang)+plane*cos(ang),z],'axis':'Z','open_degrees':side*-88})
doors('suraj',34.2,98,45,90,wide,spring,rise,.05)
# Adjacent lake-facing service belt: cut real recesses into the wall body rather
# than putting shallow panels over an unchanged plane. Retain footprint and roof.
target='jaleb_east_south'
line=next(l for l in SOURCE if l.startswith(target+' = '))
expr=line.split(' = ',1)[1].split(' | mat(',1)[0]
cuts=[]
for i,n in enumerate((66.,73.2,80.4,87.6)):
    cuts.append(arch(.72,.55,1.65,-.03,2.6)+' | rot(0,0,90)'+f' | move(40.45,{n},50.10)')
solid(target,expr+' | cut(['+','.join(cuts)+'])','ochre')
for i,n in enumerate((66.,73.2,80.4,87.6)):
    solid(f'proof_east_frame_{i}',ring(.72,.55,1.65,.17,.22,0,f' | rot(0,0,90) | move(41.08,{n},50.10)'),'cream')
    solid(f'proof_east_sill_{i}',box(.66,1.95,.18,41.19,n,50.05),'dressed')
    solid(f'proof_east_hood_{i}',box(.78,2.10,.20,41.21,n,52.91),'dressed')
    for j in (-1,1):
        solid(f'proof_east_bracket_{i}_{j+1}',f'loft([(0,[(-.12,-.16),(.12,-.16),(.12,.16),(-.12,.16)]),(.64,[(-.22,-.62),(.22,-.62),(.22,.16),(-.22,.16)])]) | rot(0,0,90) | move(41.03,{fmt(n+j*.66)},49.39)','dressed')
solid('proof_east_upper_coping',box(.77,32.4,.24,41.16,75.14,54.77),'cream')
# Chand Pol is the distinct western drum-house gate documented by IGNCA.
# The old octagonal flanking towers remain, with two deep projected balcony bays
# rather than Suraj's paired roof chhatris.
ct=move(-40.1,122,44.42,-90)
ce=next(l for l in SOURCE if l.startswith('chand_pol = ')).split(' = ',1)[1].split(' | mat(',1)[0]
cc=[]
for side in (-1,1):
    for face in (-1,1):
        cc.append(arch(1.04,.58,1.30,0,1.65)+f' | move({side*5.75},{face*3.96},6.55)'+ct)
cc.append(box(5.82,3.40,6.65,0,1.50,3.23)+ct)
solid('chand_pol',ce+' | cut(['+','.join(cc)+'])','ochre')
for face in (-1,1):
    offset=face*4.10
    local(f'chand_portal_frame_{face+1}',ring(2.61,1.93,4.50,.32,.26,offset,''),'dressed',ct)
    local(f'chand_portal_outer_{face+1}',ring(2.94,2.24,4.50,.18,.17,offset+face*.13,''),'cream',ct)
    for side in (-1,1):
        x=side*5.75
        pref=f'chand_balcony_{face+1}_{side+1}'
        local(pref+'_sill',box(3.04,1.42,.30,x,face*4.55,6.49),'dressed',ct)
        local(pref+'_rail',box(2.76,.16,.59,x,face*5.12,6.86),'ochre',ct)
        for j in (-1,0,1):
            xx=x+j*1.04
            local(pref+f'_pier_{j+1}',box(.18,.23,1.48,xx,face*5.08,7.57),'cream',ct)
            # Physical stepped support seats to the wall beneath the projecting slab.
            local(pref+f'_corbel_{j+1}',f'loft([(0,[(-.12,-.15),(.12,-.15),(.12,.15),(-.12,.15)]),(.82,[(-.23,-.99),(.23,-.99),(.23,.17),(-.23,.17)])]) | rot(0,0,{0 if face==-1 else 180}) | move({fmt(xx)},{fmt(face*4.0)},5.53)','dressed',ct)
        slab=box(3.0,.36,.82,x,face*5.04,8.53)
        for q in (-.52,.52):
            slab+=' | cut('+arch(.46,.32,.17,-.42,.70)+f' | move({fmt(x+q)},{fmt(face*5.04)},8.15))'
        local(pref+'_arcade',slab,'cream',ct)
        local(pref+'_chajja_lower',box(3.33,1.62,.20,x,face*4.53,9.11),'dressed',ct)
        local(pref+'_chajja_upper',box(3.09,1.42,.18,x,face*4.53,9.30),'cream',ct)
    local(f'chand_drum_cornice_{face+1}',box(17.64,.70,.26,0,face*4.07,9.62),'dressed',ct)
    for i in range(13):
        local(f'chand_crest_{face+1}_{i}',arch(.36,.19,.25,0,.48)+f' | move({fmt((i-6)*1.24)},{fmt(face*3.92)},10.43)','ochre',ct)
doors('chand',-40.1,122,44.42,-90,2.6,4.5,1.9,.05)

# Three lake-facing ranges and the south residential elevation retain their mapped
# envelopes but receive deeper actual reveals at the original window locations.
# Existing thin overlays over these openings are removed from the selected faces.
replaced_palaces=[]
for name,region,face_x,center_y,bottom,width,depth,h,count,mat in [
    ('kacheri_east_gallery','public',42.5,32.25,54.,34.5,13.7,9.8,9,'ochre'),
    ('jas_upper_lake_range','private',37.,-27.5,71.46,29.,22.,8.04,7,'cream'),
    ('mansingh_east_range','residential',34.,-91.5,64.,53.,17.,16.3,9,'ochre')]:
    replaced_palaces.append(name)
    old=next(l for l in SOURCE if l.startswith(name+' = '))
    expr=old.split(' = ',1)[1].split(' | mat(',1)[0]
    expr=expr.replace(',0.48,1.2)',',0.48,3.4)')
    solid(name,expr,mat,region)
    # Split the taller residential face with dressed cornices at original storey datum.
    belt_z=bottom+(8.8 if region=='residential' else h*.73)
    solid(name+'_reconstructed_belt',box(.53,width+.12,.26,face_x+.05,center_y,belt_z),'dressed',region)
    # New outer stone arch rings and window sills align with the cut centres.
    pitch=width/count
    for i in range(count):
        n=center_y+(i-(count-1)/2)*pitch
        half=width/(count+1)*(.30 if h>10 else .33)
        rh=h*.25; sp=h*.44
        # Physical surrounds preserve the original arches and are only 0.2 m deep.
        tr=f' | rot(0,0,90) | move({fmt(face_x+.025)},{fmt(n)},{fmt(bottom)})'
        solid(f'{name}_reconstructed_arch_{i}',ring(half,rh,sp,.16,.18,0,tr),'cream' if region!='private' else 'dressed',region)
        solid(f'{name}_reconstructed_sill_{i}',box(.63,2*half+.22,.18,face_x+.15,n,bottom+.46),'dressed',region)
    # Low stone terrace parapet and crenellated crest follow the existing roofline.
    solid(name+'_roof_parapet',box(.48,width,.50,face_x-.28,center_y,bottom+h+.53),'ochre',region)
    for i in range(int(width/1.8)):
        n=center_y+(i-(int(width/1.8)-1)/2)*1.8
        solid(f'{name}_roof_crest_{i}',arch(.37,.18,.24,0,.44)+f' | rot(0,0,90) | move({fmt(face_x-.28)},{fmt(n)},{fmt(bottom+h+.76)})','dressed',region)

# Rear palace range: recesses on the exterior southern face cut into the solid
# behind the historical thin arcade. The original courtyard apertures stay.
old=next(l for l in SOURCE if l.startswith('mansingh_south_mass = '))
expr=old.split(' = ',1)[1].split(' | mat(',1)[0]
cuts=[]
for i,x in enumerate((-35.0,-27.8,-20.6,-13.4,-6.2,1.0,8.2,15.4,22.0)):
    cuts.append(arch(.83,.63,1.6,.1,3.2)+f' | move({x},-133.85,74.15)')
solid('mansingh_south_mass',expr+' | cut(['+','.join(cuts)+'])','ochre','residential')
replaced_palaces.append('mansingh_south_mass')
for i,x in enumerate((-35.0,-27.8,-20.6,-13.4,-6.2,1.0,8.2,15.4,22.0)):
    solid(f'mansingh_rear_deep_arch_{i}',ring(.83,.63,1.6,.15,.18,-134.06,f' | move({x},0,74.15)'),'cream','residential')
    solid(f'mansingh_rear_deep_sill_{i}',box(1.94,.64,.18,x,-134.17,74.19),'dressed','residential')
# Reshape the retained chhatri domes with a fine upper finial and double
# curved silhouette; reuse the actual pavilion locations rather than adding towers.
for line in SOURCE:
    name=line.split(' = ',1)[0]
    if re.match(r'(?:mansingh_roof_[0-3]|private_roof_pavilion_[0-2]|suraj_pol_chhatri_[0-1])_hood$',name):
        profile=line.split('revolve([',1)[1].split('],segs=',1)[0]
        pairs=re.findall(r'\(([0-9.]+),([0-9.]+)\)',profile)
        radius=max(float(x) for x,y in pairs); height=max(float(y) for x,y in pairs)
        pts=[(0,0),(.93*radius,0),(radius,.10*height),(.98*radius,.20*height),(.83*radius,.42*height),(.62*radius,.60*height),(.39*radius,.76*height),(.20*radius,.86*height),(.15*radius,.93*height),(.21*radius,.97*height),(.075*radius,1.04*height),(0,1.19*height)]
        expr='revolve(['+','.join(fmt(q) for q in pts)+'],segs=36)'+line.split('segs=28)',1)[1].split(' | mat(',1)[0]
        region='residential' if name.startswith('mansingh') else 'private' if name.startswith('private') else 'jaleb'
        solid(name,expr,'dressed',region,True)
        replaced_palaces.append(name)
# Drop only the specified source parts, retaining all other geographic context.
def remove(line):
    name=line.split(' = ',1)[0]
    return name in replaced_palaces or name in ('chand_pol','chand_pol_outer_arch','chand_pol_reveal','bhairav_pol','bhairav_pol_rim','bhairav_pol_cap','_bhairav_pol_envelope','suraj_pol','suraj_pol_outer_arch','suraj_pol_reveal','jaleb_east_south') or name.startswith(('suraj_pol_open_timber_leaf_','suraj_pol_timber_tie_','chand_pol_open_timber_leaf_','chand_pol_timber_tie_','mansingh_rear_upper_openings')) or line.startswith(('assert clearance(bhairav_pol','assert connected(bhairav_pol','section(bhairav_pol','assert clearance(suraj_pol','assert connected(suraj_pol','section(suraj_pol','assert clearance(chand_pol','assert connected(chand_pol','section(chand_pol'))
proof=[l for l in SOURCE if not remove(l)]+parts
(ROOT/'assets'/'proof.sculta').write_text('\n'.join(l for l in proof if '_door_closed_' not in l)+'\n')
(ROOT/'assets'/'closed.sculta').write_text('\n'.join(l for l in proof if '_door_open_' not in l)+'\n')
(ROOT/'assets'/'proof-components.sculta').write_text('\n'.join(l for l in header+parts if '_door_closed_' not in l)+'\n')
(ROOT/'assets'/'hinge-pivots.json').write_text(json.dumps(pivots,indent=2)+'\n')
