"""Emit strict Sculta-Pipe architecture from named, metre-scale site assemblies."""
from math import atan2, cos, degrees, hypot, pi, sin
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
STAGE = sys.argv[1]
assert STAGE in ("clay", "detail")
DETAIL = STAGE == "detail"
RECORD = json.loads((ROOT/"assets/amber-relief.json").read_text())
OUTLINES = json.loads((ROOT/"assets/osm-outlines.json").read_text())
LINES = [
    "# Generated from model.py. Editable Sculta-Pipe in architectural metres.",
    'units("m")',
    "def arch_cut(w,h,s,b,d) = extrude2d([(-w,b),(w,b)," +
    ",".join(f"({sign*(2*cos(i*pi/48)-1):.8f}*w,s+{sin(i*pi/48)/sin(pi/3):.8f}*h)"
             for sign, indices in ((1,range(17)),(-1,range(15,-1,-1))) for i in indices) +
    "],-d/2,d/2) | rot(90,0,0)",
]
PALETTE = {
    "base":(.66,.51,.32), "ochre":(.81,.65,.39), "cream":(.88,.80,.65),
    "dressed":(.84,.71,.50), "red":(.57,.31,.21), "roof":(.61,.54,.43),
    "paving":(.67,.59,.48), "wood":(.33,.20,.13), "garden":(.32,.39,.18),
    "fresco":(.64,.49,.32), "green_inlay":(.22,.33,.29),
}
REGION = "north"


def fmt(value):
    if isinstance(value, (tuple,list)):
        return "(" + ",".join(fmt(v) for v in value) + ")"
    return f"{value:.5f}".rstrip("0").rstrip(".") if isinstance(value,float) else str(value)


def elevation(x,y):
    x0,y0=RECORD["origin"]
    nx,n=(x-x0)/RECORD["step"],(y-y0)/RECORD["step"]
    i,j=int(nx),int(n)
    c=RECORD["columns"]
    get=lambda u,v: RECORD["values"][v*c+u]-424
    dx,dy=nx-i,n-j
    return (1-dy)*((1-dx)*get(i,j)+dx*get(i+1,j))+dy*((1-dx)*get(i,j+1)+dx*get(i+1,j+1))


def paint(material):
    rgb=(.72,.69,.65) if not DETAIL else PALETTE[material]
    return f'mat("{material}",color={fmt(rgb)},roughness=0.87)'


def materialize(name, expr, material, finish="flat()"):
    LINES.append(f'{name} = {expr} | {paint(material)} | {finish} | group("amber/{REGION}")')


def cuboid(w,d,h,x,y,z,rot=0):
    return f"box({fmt(w)},{fmt(d)},{fmt(h)},at={fmt((x,y,z))},rot={fmt((0,0,rot))})"


def block(name,w,d,bottom,top,x,y,mat="ochre",rot=0):
    materialize(name,cuboid(w,d,top-bottom,x,y,(bottom+top)/2,rot),mat)


def polygon(name,points,bottom,top,mat="base"):
    materialize(name,f"extrude2d([{','.join(fmt(p) for p in points)}],{fmt(bottom)},{fmt(top)})",mat)


def cylinder(name,x,y,bottom,top,r1,r2,mat="dressed",facets=16):
    materialize(name,f"cone({fmt(r1)},{fmt(r2)},{fmt(top-bottom)},at={fmt((x,y,(bottom+top)/2))},segs={facets})",mat)


def line(name,a,b,bottom,top,width,mat="dressed",pad=0):
    x,y = a
    u,v = b
    block(name,hypot(u-x,v-y)+pad,width,bottom,top,(x+u)/2,(y+v)/2,mat,degrees(atan2(v-y,u-x)))


def run_members(name, expr, poses, mat, finish="flat()"):
    if not poses:
        return
    LINES.append(f'_{name} = {expr} | {paint(mat)} | {finish}')
    LINES.append(f'inst(_{name},at=[{",".join(fmt(v) for v in poses)}],group="amber/{REGION}",name="{name}")')


def roof(name,w,d,x,y,z,mat="dressed",rot=0):
    block(name+"_rim",w+.42,d+.42,z-.16,z+.16,x,y,mat,rot)
    block(name+"_cap",w+.74,d+.67,z+.16,z+.36,x,y,mat,rot)


def merlons(name,a,b,z,gap=1.45,rot=0):
    if not DETAIL:
        return
    x,y=a
    u,v=b
    count=int(hypot(u-x,v-y)/gap)
    template="arch_cut(0.43,0.33,0.55,0,0.42)"
    if rot:
        template+=f" | rot(0,0,{rot})"
    run_members(name,template,[(x+(u-x)*(i+.5)/count,y+(v-y)*(i+.5)/count,z)
                                for i in range(count)],"dressed")


def dome(name,x,y,z,r,h):
    profile=[(0,0),(.95*r,0),(r,.09*h),(.88*r,.21*h),(.79*r,.47*h),
             (.60*r,.68*h),(.36*r,.84*h),(.13*r,.93*h),(.045*r,h),(0,1.09*h)]
    materialize(name,f'revolve([{",".join(fmt(p) for p in profile)}],segs=28) | move({fmt(x)},{fmt(y)},{fmt(z)})',
                "dressed","smooth(38)")


def chhatri(name,x,y,z,r,variant="square"):
    if not DETAIL:
        block(name+"_base",r*2.05,r*2.05,z,z+.30,x,y,"dressed")
        run_members(name+"_piers",cuboid(.30,.30,1.68,0,0,.84),[(x+a*r,y+b*r,z+.26) for a,b in ((-.7,-.7),(.7,-.7),(-.7,.7),(.7,.7))],"cream")
        dome(name+"_hood",x,y,z+1.9,r,.78*r)
        return
    block(name+"_base",2.15*r,2.15*r,z,z+.22,x,y,"dressed")
    post=[(0,0),(.18,0),(.18,.12),(.125,.20),(.115,1.75),(.16,1.87),(.19,1.99),(0,1.99)]
    poses=[(x+a*r,y+b*r,z+.18) for a,b in
           ([(-.73,-.73),(.73,-.73),(-.73,.73),(.73,.73)] if variant=="square"
            else [(-.76,0),(.76,0),(0,-.76),(0,.76),(-.54,-.54),(.54,-.54),(-.54,.54),(.54,.54)])]
    run_members(name+"_pillars",f'revolve([{",".join(fmt(p) for p in post)}],segs=10)',poses,"cream","smooth(30)")
    roof(name+"_eave",2.28*r,2.28*r,x,y,z+2.16)
    cylinder(name+"_drum",x,y,z+2.4,z+2.72,r*.87,r*.91,"dressed",20)
    dome(name+"_hood",x,y,z+2.68,r,.95*r)


def jharokha(name,x,y,z,w,facade="east"):
    rotation=90 if facade=="east" else 0
    # Porch runs across local X before rotation. Negative Y is the façade side.
    def place(part,w,d,h,dx,dy,base,mat):
        xx,yy=(x-dy,y+dx) if rotation else (x+dx,y+dy)
        block(name+"_"+part,w,d,z+base,z+base+h,xx,yy,mat,rotation)
    place("sill",w,1.36,.27,0,-.56,0,"dressed")
    place("screen_rail",w,.14,.56,0,-1.17,.24,"red")
    for i,f in enumerate((-.39,-.13,.13,.39)):
        place(f"pier_{i}",.17,.19,1.64,w*f,-1.05,.3,"cream")
        if DETAIL:
            xx,yy=(x,y+w*f) if rotation else (x+w*f,y)
            bracket=f"loft([(0,[(-.11,-.21),(.11,-.21),(.11,.19),(-.11,.19)]),(.86,[(-.21,-1.22),(.21,-1.22),(.21,.19),(-.21,.19)])])"
            if rotation:
                bracket+=" | rot(0,0,90)"
            materialize(f"{name}_corbel_{i}",bracket+f" | move({fmt(xx)},{fmt(yy)},{fmt(z-.8)})","dressed")
    place("eave",w+.5,1.54,.21,0,-.62,2.0,"dressed")
    place("cap",w+.15,1.35,.28,0,-.53,2.2,"ochre")


def gallery(name,x,y,bottom,w,d,h,bays,rot=0,material="ochre",open_depth=False):
    # Offset the cutters toward one face for blind bays, or through for a freestanding arcade.
    count=len(bays)
    rise=h*.25
    spring=h*.44
    faces=[]
    for i,offset in enumerate(bays):
        width=(w/(count+1))*(.30 if h>10 else .33)
        faces.append(f"arch_cut({fmt(width)},{fmt(rise)},{fmt(spring)},0.48,{fmt(d+1 if open_depth else 1.2)}) | move({fmt(offset)},{fmt(0 if open_depth else -d/2+.22)},0)")
    expression=cuboid(w,d,h,0,0,h/2)
    if DETAIL:
        expression+=" | cut(["+",".join(faces)+"])"
    if rot:
        expression+=f" | rot(0,0,{rot})"
    expression+=f" | move({fmt(x)},{fmt(y)},{fmt(bottom)})"
    materialize(name,expression,material)
    roof(name,w,d,x,y,bottom+h,"dressed",rot)


def retaining_fascia(name,x,y,z,width,depth,h,bays,rot,material='base'):
    gallery(name,x,y,z,width,depth,h,[(i+.5)*width/bays-width/2 for i in range(bays)],rot,material)
    if DETAIL:
        side=abs(rot)==90
        for i in range(bays+1):
            q=(i/bays-.5)*(width-.8)
            dx,dy=((depth/2+.05)*(1 if rot>0 else -1),q) if side else (q,-depth/2-.05)
            block(f"{name}_pilaster_{i}",.61,1.25,z+.32,z+h+.04,x+dx,y+dy,"dressed",rot)


def east_eyebrow(name, x, a, b, z, span, count, face_material):
    if not DETAIL:
        return
    # Separate the pattern of small deep upper windows from larger lower galleries.
    slots=[(i+.5)*(b-a)/count-(b-a)/2 for i in range(count)]
    gallery(name,x,(a+b)/2,z,b-a,.53,span,slots,90,face_material,True)
    for line_no,height in enumerate((z-.62,z+span+.32)):
        line(f"{name}_string_{line_no}",(x+.02,a),(x+.02,b),height-.14,height+.08,1.0)
    points=[(x+.18,(a+b)/2+y,z+.43) for y in slots]
    run_members(name+"_sills",cuboid(1.0,.77,.17,0,0,.04),points,"dressed")


def gate(name,x,y,z,w,d,h,opening,rotation,style):
    core = cuboid(w,d,h,0,0,h/2)
    wide=opening*.5
    spring={"suraj":5.0,"chand":4.5,"ganesh":3.05,"singh":3.65,"bhairav":3.9}[style]
    rise = {"suraj":2.45,"chand":1.9,"ganesh":1.72,"singh":1.82,"bhairav":1.55}[style]
    core += f" | cut(arch_cut({fmt(wide)},{rise},{spring},-0.4,{d+2}))"
    if DETAIL and style in ("suraj","chand","ganesh"):
        core += f" | cut(arch_cut({fmt(wide+.40)},{fmt(rise+.28)},{spring},-0.42,1.40) | move(0,{fmt(-d/2+.25)},0))"
    if DETAIL and style=="suraj":
        # Courtyard arcade is inset into the enceinte rather than overlaid on
        # the core's blind face. Keep the spandrel and the web above the vault.
        courts=[f"arch_cut(.49,.37,1.22,0,1.84) | move({fmt(q)},{fmt(d/2-.22)},8.15)"
                for q in (-5.1,-3.4,-1.7,0,1.7,3.4,5.1)]
        flanks=[f"arch_cut(.96,.71,1.25,0,1.01) | move({fmt(q)},{fmt(d/2-.21)},4.44)"
                for q in (-4.15,4.15)]
        base=[f"arch_cut(.64,.50,1.36,0,.55) | move({fmt(q)},{fmt(d/2-.02)},.26)"
              for q in (-4.23,4.23)]
        core+=" | cut(["+",".join(courts+flanks+base)+"])"
    move=f" | rot(0,0,{rotation}) | move({fmt(x)},{fmt(y)},{fmt(z)})"
    materialize(name,core+move,"cream" if style in ("suraj","ganesh") else "ochre")
    roof(name,w,d,x,y,z+h,"dressed",rotation)
    if not DETAIL:
        return
    # Contract tests use an interior rectangular envelope away from the spring.
    envelope=cuboid(opening-.4,d-.35,spring-.35,0,0,spring/2)+move
    LINES.append(f'_{name}_envelope = {envelope}')
    LINES.append(f'assert clearance({name},_{name}_envelope)>0.12, "{name} walk envelope"')
    LINES.append(f'assert connected({name}), "{name} core"')
    LINES.append(f'section({name},{fmt(z+2)})')
    if style in ("suraj","ganesh","chand"):
        front=-d/2-.02
        arch_w=wide+.43
        margin=.37 if style!="ganesh" else .62
        surround=f"arch_cut({fmt(arch_w+margin)},{fmt(rise+margin+.2)},{spring},0.10,0.41) | cut(arch_cut({fmt(arch_w)},{fmt(rise+.32)},{spring},-0.12,0.65)) | move(0,{fmt(front)},0)"
        materialize(name+"_outer_arch",surround+move,"red" if style=="ganesh" else "dressed")
        layer=f"arch_cut({fmt(wide+.42)},{fmt(rise+.32)},{spring},.10,.38) | cut(arch_cut({fmt(wide+.15)},{fmt(rise+.08)},{spring},-.12,.65)) | move(0,{fmt(front+.29)},0)"
        materialize(name+"_reveal",layer+move,"dressed")
    if style in ("suraj","chand"):
        # Open timber leaves remain independent named components for a future controller.
        for i,direction in enumerate((-1,1)):
            xx=direction*(wide-.055)
            leaf=cuboid(.17,2.07,4.28,xx,-.12,2.30)
            materialize(f"{name}_open_timber_leaf_{i}",leaf+move,"wood")
            for j,zz in enumerate((.78,2.11,3.54)):
                strap=cuboid(.21,2.07,.09,xx,-.12,zz)
                materialize(f"{name}_timber_tie_{i}_{j}",strap+move,"wood")
    if style=="suraj":
        gallery(name+"_gallery_court",x-d/2-.21,y,z+7.86,w-.42,1.06,2.54,
                [-5.1,-3.4,-1.7,0,1.7,3.4,5.1],-90,"dressed",True)
        block(name+"_hood",w+1.45,1.64,z+10.25,z+10.52,x-d/2-.68,y,"red",-90)
        # Courtyard side faces west. Turn the jharokha geometry as a small local assembly.
        for i,offset in enumerate((-w*.41,w*.41)):
            pos=y+offset
            block(f"{name}_court_balcony_{i}",1.65,1.24,z+6.35,z+6.59,x-d/2-.61,pos,"red")
            block(f"{name}_court_hood_{i}",1.68,1.48,z+8.90,z+9.09,x-d/2-.56,pos,"dressed")
            for j,dy in enumerate((-.51,.51)):
                cylinder(f"{name}_court_pier_{i}_{j}",x-d/2-1.09,pos+dy,z+6.55,z+8.94,.10,.09,"cream",10)
                section="loft([(0,[(-.19,-.10),(.22,-.10),(.22,.10),(-.19,.10)]),(1.02,[(-1.36,-.18),(.22,-.18),(.22,.18),(-1.36,.18)])])"
                materialize(f"{name}_court_corbel_{i}_{j}",section+f" | move({fmt(x-d/2)},{fmt(pos+dy)},{fmt(z+5.35)})","red")
        for i,offset in enumerate((-4.15,4.15)):
            front=x-d/2-.17
            ring="arch_cut(1.13,.88,1.25,0,.35) | cut(arch_cut(.96,.71,1.25,-.09,.61)) | rot(0,0,-90)"
            materialize(f"{name}_court_blind_arch_{i}",ring+f" | move({fmt(front)},{fmt(y+offset)},{fmt(z+4.44)})","dressed")
            block(f"{name}_court_sill_{i}",.52,2.25,z+4.18,z+4.42,front,y+offset,"dressed")
        ring="arch_cut(2.94,2.79,5.0,.06,.44) | cut(arch_cut(2.40,2.45,5.0,-.24,.71)) | rot(0,0,-90)"
        materialize(name+"_court_portal_arch",ring+f" | move({fmt(x-d/2-.16)},{fmt(y)},{fmt(z)})","dressed")
        for i,offset in enumerate((-2.78,2.78)):
            cylinder(f"{name}_court_medallion_{i}",x-d/2-.21,y+offset,z+7.75,z+8.0,.16,.15,"red",12)
        # Hexagonal perforations are deliberately shared, confined to the gallery centre.
        holes="[(i*.145+j%2*.072,0,j*.142+.18) for i in range(-2,3) for j in range(11)]"
        tile=f"box(0.93,.16,1.85,z0=0) | cut(cyl(.053,.47,segs=6,axis=y),at={holes}) | rot(0,0,-90)"
        run_members(name+"_jali",tile,[(x-d/2+.17,y+i*1.7,z+8.31) for i in range(-2,3)],"cream")
        for i,q in enumerate((-3.26,3.26)):
            chhatri(f"{name}_chhatri_{i}",x,y+q,z+h+.24,1.05)
        merlons(name+"_parapet", (x-d/2+.43,y-w/2+.10),(x-d/2+.43,y+w/2-.10),z+h+.34,1.14,90)
    if style=="chand":
        for i,q in enumerate((-1,1)):
            cylinder(f"{name}_octagon_{i}",x+.20,y+q*w*.43,z-.18,z+h+.15,1.12,.88,"ochre",8)
        block(name+"_front_ledge",w-.7,1.12,z+7.8,z+8.02,x-d/2-.21,y,"dressed",90)
        merlons(name+"_parapet",(x-d/2+.28,y-w/2+.12),(x-d/2+.28,y+w/2-.12),z+h+.33,1.09,90)
    if style=="ganesh":
        for i,q in enumerate((-1,1)):
            xx=x+q*w*.31
            gallery(f"{name}_inset_{i}",xx,y+3.1,z+1.06,3.4,.36,6.4,[-.65,.65],180,"fresco",True)
            block(f"{name}_dado_{i}",2.85,.14,z+.94,z+1.84,xx,y+3.32,"green_inlay")
            dome(f"{name}_flank_{i}",xx,y+.41,z+h+.24,2.01,1.35)
        gallery(name+"_jali_facade",x,y+3.06,z+7.67,w+.03,.38,3.64,[-4.1,-2.05,0,2.05,4.1],180,"cream",True)
        # Dressed inner gate frame. The taller ornamental arch reads independently
        # from the low doorway and reaches the horizontal gallery belt.
        main_ring="arch_cut(3.83,2.60,3.78,.55,.38) | cut(arch_cut(3.42,2.32,3.78,.34,.65)) | move(0,-3.21,0)"
        materialize(name+"_ceremonial_outer",main_ring+move,"fresco")
        trim_ring="arch_cut(3.49,2.42,3.78,.55,.32) | cut(arch_cut(3.38,2.31,3.78,.33,.55)) | move(0,-3.44,0)"
        materialize(name+"_ceremonial_dressed",trim_ring+move,"red")
        for i,offset in enumerate((-8.4,-4.1,4.1,8.4)):
            block(f"{name}_pilaster_{i}",.47,.56,z+.57,z+10.8,x+offset,y+3.12,"fresco")
        block(name+"_frieze",w+.86,.43,z+7.08,z+7.41,x,y+3.10,"red")
        block(name+"_marble_plinth",w+.78,.56,z+.12,z+.43,x,y+3.32,"cream")
        bezels="box(.17,.14,.17,rot=(0,45,0))"
        run_members(name+"_frieze_ornament",bezels,[(x+i*.315,y+3.32,z+7.23) for i in range(-28,29)],"cream")
        ganesh_screen="box(.87,.14,1.32,z0=0) | cut(cyl(.050,.50,segs=6,axis=y),at=[(i*.14+.078*(j%2),0,j*.142+.14) for i in range(-2,3) for j in range(8)])"
        run_members(name+"_screen",ganesh_screen,[(x+q,y+3.02,z+8.16) for q in (-4.1,-2.05,0,2.05,4.1)],"fresco")
        dome(name+"_crest",x,y+.55,z+h+.22,2.4,1.43)

SITE = json.loads((ROOT/"site.json").read_text())


def route(name,record):
    path=record["points"]
    width=record["width"]
    # Build a watertight mitered ribbon. Widen near the inner curve only
    # enough to share the directed centreline at turns.
    stations=[]
    for i,(x,y,z) in enumerate(path):
        a,b,_=path[max(0,i-1)]
        c,d,_=path[min(i+1,len(path)-1)]
        dx,dy=c-a,d-b
        length=hypot(dx,dy)
        ox,oy=-dy/length*width/2,dx/length*width/2
        stations.append([(x+ox,y+oy,z),(x-ox,y-oy,z)])
    ribs="["+",".join("["+",".join(fmt(p) for p in station)+"]" for station in stations)+"]"
    materialize(name+"_route",f"sheet({ribs},t=.24)","paving")
    if DETAIL and name in ("suraj","chand"):
        for i in range(len(stations)-1):
            if name=="suraj" and i>=7 or name=="chand" and i>=3:
                break
            a=stations[i][0]
            b=stations[i+1][0]
            dx,dy=b[0]-a[0],b[1]-a[1]
            distance=hypot(dx,dy)
            points=[(0,a[2]-.28),(distance,b[2]-.28),(distance,b[2]+1.02),(0,a[2]+1.02)]
            outline="["+",".join(fmt(p) for p in points)+"]"
            materialize(f"{name}_route_coping_{i}",f"extrude2d({outline},-.26,.26) | rot(90,0,0) | rot(0,0,{fmt(degrees(atan2(dy,dx)))}) | move({fmt(a[0])},{fmt(a[1])},0)","dressed")


def column_hall(name,x,y,z,w,d,h,angle=0,style="cream"):
    block(name+"_plinth",w+.9,d+.8,z-.20,z+.37,x,y,"dressed",angle)
    for layer,delta in enumerate((0,.18,.42)):
        block(f"{name}_chajja_{layer}",w+1.6+delta,d+1.1+delta,z+h+delta,z+h+delta+.25,x,y,"dressed",angle)
    block(name+"_hip",w+.10,d+.13,z+h+.52,z+h+1.16,x,y,"roof",angle)
    n=7 if w>=20 else 3
    positions=[(x+(i-(n-1)/2)*w/n,y+sy*d*.36,z+.34) for i in range(n) for sy in (-1,1)]
    if DETAIL:
        profile=[(0,0),(.38,0),(.38,.25),(.25,.39),(.23,h-.82),
                 (.32,h-.67),(.38,h-.42),(.38,h-.32),(0,h-.32)]
        run_members(name+"_post",f'revolve([{",".join(fmt(p) for p in profile)}],segs=12)',positions,style)
        trim="loft([(0,[(-.20,-.16),(.20,-.16),(.20,.16),(-.20,.16)]),(.65,[(-.67,-.27),(.67,-.27),(.67,.27),(-.67,.27)])])"
        run_members(name+"_capital",trim,[(px,py,z+h-.63) for px,py,_ in positions],style)
    else:
        run_members(name+"_post",cuboid(.56,.56,h-.30,0,0,(h-.30)/2),positions,style)


def wing(name,x1,x2,y1,y2,z,roof_z,facade="south",material="ochre",bays=0):
    w=x2-x1
    d=y2-y1
    x=(x1+x2)/2
    y=(y1+y2)/2
    if bays:
        broad=facade in ("south","north")
        span=w if broad else d
        rotation={"south":0,"north":180,"east":90,"west":-90}[facade]
        offsets=[(i+.5)*span/bays-span/2 for i in range(bays)]
        gallery(name,x,y,z,span,d if broad else w,roof_z-z,offsets,rotation,material)
    else:
        block(name,w,d,z,roof_z,x,y,material)
        roof(name,w,d,x,y,roof_z)


# Podia are masonry retaining structures. Bottom levels vary by district.
# A small east projection is the dressed retaining fascia, not a terrain block.
for court,foot in zip(SITE["courts"],(25,27,30,32)):
    REGION=court["id"]
    pts=court["points"]
    floor=court["floor"]
    skirt=f"extrude2d([{','.join(fmt(p) for p in pts)}],{fmt(foot)},{fmt(floor-.33)})"
    cap=f"extrude2d([{','.join(fmt(p) for p in pts)}],{fmt(floor-.33)},{fmt(floor)})"
    if DETAIL and REGION in ("public","private","residential"):
        # Trim the upslope receiving edge where connecting stairs enter the next podium.
        slots={"public":(-23.2,50.8,8.1,12.5,45.4),"private":(0,-5.2,5.12,11.8,54.5),
               "residential":(-13,-63.1,4.45,8.5,59.2)}
        sx,sy,sw,sd,b=slots[REGION]
        slot=cuboid(sw,sd,floor-b+2,sx,sy,(b+floor+2)/2)
        skirt+=" | cut("+slot+")"
        cap+=" | cut("+slot+")"
    materialize(f"{REGION}_retaining_base",skirt,"base")
    materialize(f"{REGION}_court_paving",cap,"paving")
    LINES.append(f'assert connected({REGION}_retaining_base), "{REGION} masonry podium"')


REGION="jaleb"
# Separate north service bands and stepped west wings.
wing("jaleb_east_south",30,41,59,91.28,45,55,"west","ochre",7)
wing("jaleb_east_north",29,40,104.72,150.8,45,54.6,"west","ochre",8)
wing("jaleb_north_stable",-38,36,151,160,45,53.8,"south","ochre",13)
wing("jaleb_north_record",-42,-25,143,160,45,60.0,"east","ochre",4)
wing("jaleb_west_lower",-48,-33,63,113.32,45,57.2,"east","base",9)
wing("jaleb_west_upper",-47,-33,130.67,144,45,54.4,"east","ochre",3)
wing("jaleb_museum",-47,-37,65,94,57.25,62.9,"east","cream",4)
gate("suraj_pol",34.2,98,45,13.48,7.65,11.82,4.76,90,"suraj")
gate("chand_pol",-40.1,122,44.42,17.48,8.08,10.2,5.2,-90,"chand")
gate("bhairav_pol",48.7,73.6,37.70,10.8,4.1,7.8,5.7,180,"bhairav")
gate("singh_pol",-24,51,45,10.2,4.3,8.2,4.2,180,"singh")
wing("shila_mata_outer",-44,-30,52,67,45,56.3,"east","cream",4)
block("shila_lantern",5.6,5.45,56.3,57.3,-36.9,59.3,"cream")
dome("shila_canopy",-36.9,59.3,57.3,2.5,2.4)
for i,(x,y,r,z) in enumerate(((31,147,1.55,54.6),(-37,154,1.5,59.9),(36,65,1.47,55.0))):
    chhatri(f"jaleb_pavilion_{i}",x,y,z,r)
merlons("north_court_merlons",(-23,159),(35,159),53.92)
merlons("outer_east_merlons",(39,106),(39,148),54.66,1.65,90)
merlons("outer_west_merlons",(-47,69),(-47,111),57.3,1.45,90)
if DETAIL:
    retaining_fascia("jaleb_northeast_skirt",40.8,126,31.6,44.2,3.3,13.3,6,90)
    retaining_fascia("jaleb_southeast_skirt",40.95,76,31.8,31,3.0,12.1,5,90)
    retaining_fascia("jaleb_west_lower_walk", -48.2,89,32,50.5,2.05,12.7,7,-90)
    east_eyebrow("jaleb_northeast_loophole_belt",40.2,106.3,149.9,50.85,2.82,17,"ochre")
    east_eyebrow("jaleb_southeast_loophole_belt",41.2,59.8,90.8,51.01,2.82,13,"ochre")
    retaining_fascia("west_access_lower_terrace",-47.8,135.4,35.4,25.4,2.8,7.0,6,-90)
    block("north_west_return",9.4,12.5,37.7,48.15,-47,154.7,"base",-18)
    merlons("west_return_coping",(-50,149),(-50,158.7),48.01,1.14,90)

REGION="public"
wing("kacheri_east_skirt",28,43,13,51,38,54,"east","base",8)
wing("kacheri_east_gallery",28.8,42.5,15,49.5,54,63.8,"east","ochre",9)
wing("public_west_loggia",-54,-40,4,49,54,65,"east","ochre",8)
column_hall("diwan_i_aam",14.6,34.7,54,25.0,16.2,7.8)
wing("ganesh_west_range",-44,-9.56,-5,6,54,66.5,"north","cream",7)
wing("ganesh_east_range",9.56,34,-4,7,54,67.2,"north","cream",6)
gate("ganesh_pol",0,.7,54.0,19.15,6.1,11.75,3.5,180,"ganesh")
gate("audience_east_gate",36.8,50.5,46.0,9.0,5.0,10.0,4.3,180,"singh")
dome("public_roof_lantern",33.4,18,63.8,2.2,1.9)
if DETAIL:
    # The public hall's east side remains open above the long recessed support.
    retaining_fascia("public_lower_east_loggia",43.8,32.0,36.2,33.2,1.9,16.6,8,90)
    line("public_upper_terrace_coping",(43.6,16),(43.6,48),53.0,54.4,1.25)
    east_eyebrow("public_small_upper_openings",42.72,15.3,48.9,60.8,2.81,12,"cream")
    for i,y in enumerate((18,34,47)):
        jharokha(f"public_east_projecting_{i}",42.5,y,59.0,3.65)

REGION="private"
wing("sukh_niwas",-43,-25,-46,-9,59,70.7,"east","cream",6)
wing("sheesh_lower",3.5,35,-48,-12,59,71.1,"west","cream",8)
wing("jas_upper_lake_range",15,37,-42,-13,71.46,79.5,"east","ochre",7)
wing("private_terrace_return",0,39,-59,-49,59,68.7,"north","ochre",6)
wing("private_south_apartments",-41,-18,-61,-48,59,69.2,"north","ochre",5)
block("aram_bagh_lipped_basin",25,38,58.98,59.25,-11.8,-30.1,"dressed")
for i,x in enumerate((-18.0,-5.9)):
    for j,y in enumerate((-39.3,-21.1)):
        block(f"aram_bagh_bed_{i}_{j}",10.2,15.9,59.24,59.53,x,y,"garden")
block("aram_bagh_axis",1.05,35.1,59.22,59.62,-11.9,-30.2,"cream")
block("aram_bagh_water_channel",22,1.0,59.22,59.61,-11.9,-30.2,"cream")
for i,(x,y,z,r) in enumerate(((34,-15,79.7,1.43),(34,-42,79.7,1.53),(-39,-50,69.50,1.35))):
    chhatri(f"private_roof_pavilion_{i}",x,y,z,r)
if DETAIL:
    retaining_fascia("private_east_buttressed_range",40.2,-30.4,36.0,45,2.8,21.8,7,90)
    line("private_terrace_east_belt",(40.8,-50.5),(40.8,-7.4),57.3,58.0,1.16)
    east_eyebrow("private_lower_tall_arcade",35.3,-47.4,-13.0,62.9,5.65,10,"cream")
    east_eyebrow("private_upper_screen_course",37.24,-40.8,-14.0,77.2,2.28,11,"dressed")
    for i,y in enumerate((-16.4,-25.4,-34.2,-43.0)):
        jharokha(f"private_lakeside_balcony_{i}",37.0,y,74.2,3.7)
    for i,y in enumerate((-15.6,-26.2,-37.5)):
        jharokha(f"sukh_court_balcony_{i}",-25.0,y,65.4,2.73)

REGION="residential"
wing("mansingh_south_mass",-41,25,-134,-118,64,80.6,"north","ochre",12)
wing("mansingh_west_range",-44,-25,-123,-69,64,78.7,"east","ochre",8)
wing("mansingh_east_range",17,34,-118,-65,64,80.3,"east","ochre",9)
wing("zenana_north_return",-36,-17,-76,-62,64,74.9,"south","cream",4)
wing("zenana_north_east",3,25,-74,-62,64,73.7,"south","ochre",5)
wing("zenana_partition_west",-25,-15,-108,-80,64,73.3,"east","ochre",4)
wing("zenana_partition_east",6,17,-115,-85,64,74.5,"west","cream",5)
wing("zenana_southern_court",-25,18,-118,-108,64,75.8,"north","cream",7)
column_hall("zenana_baradari",-1,-95,64,10.6,9.8,5.7)
for i,(x,y,lo,hi,r) in enumerate(((29,-116,56,80.9,3.55),(33,-77,56,80.45,3.70),
                                    (-38,-130,60,80.73,2.63),(-40,-77,61,79.2,2.48))):
    cylinder(f"mansingh_corner_{i}",x,y,lo,hi,r,r*.86,"ochre",8 if i!=1 else 12)
    cylinder(f"mansingh_corner_band_{i}",x,y,hi-.45,hi+.13,r*.91,r*.91,"dressed",12)
    chhatri(f"mansingh_roof_{i}",x,y,hi+.12,r*.58,"octagonal")
if DETAIL:
    retaining_fascia("mansingh_east_massive_retainer",33.1,-92.4,40.3,50.6,3.8,24.0,6,90)
    retaining_fascia("mansingh_south_knee_wall",-5.0,-131.8,48.5,50,4.2,13.0,6,0)
    line("mansingh_panel_base_line",(34.4,-119),(34.4,-67.5),64.1,64.65,1.7)
    line("mansingh_roof_rhythm",(34.45,-118),(34.45,-67),73.0,73.5,1.1)
    east_eyebrow("mansingh_upper_screen_belt",34.13,-115.3,-67.0,77.45,2.61,14,"ochre")
    east_eyebrow("mansingh_lower_reveals",34.20,-116,-69,67.9,3.4,9,"cream")
    for i,y in enumerate((-112,-100,-89,-73)):
        jharokha(f"mansingh_lakeside_balcony_{i}",34,y,75.1,3.4)
    merlons("mansingh_south_parapet",(-33,-133),(21,-133),80.66,1.28)
    merlons("mansingh_east_parapet",(33,-113),(33,-70),80.62,1.33,90)

if DETAIL:
    # Outer-facing surfaces are independent from their courtyard elevations.
    # Build narrow, seated dressed layers so the elevations retain depth from the west.
    REGION="jaleb"
    gallery("jaleb_west_observation_storey",-48.08,87.0,52.8,47.3,.71,3.4,
            [-19.5,-14.4,-9.0,-4.0,2.1,6.8,12.2,17.4],-90,"ochre",True)
    line("jaleb_west_storey_belt",(-48.2,64.0),(-48.2,110.0),52.4,52.7,.75)
    gallery("jaleb_north_exterior_gallery",-4.0,160.12,47.8,68.9,.58,4.74,
            [-30,-26,-19,-14,-7,-2,4.2,9.5,14.5,21.1,28.3],180,"ochre",True)
    for i,(x,n,b,t,d) in enumerate(((-48,70,38,52.4,4.8),(-47.9,94,38,52.3,4.1),
                                     (-48.3,108,39,52.7,4.0),(-42,151.5,41,56.3,4.7))):
        block(f"jaleb_outer_angled_buttress_{i}",d,3.42,b,t,x-.87,n,"base",6 if i==3 else 0)
    REGION="residential"
    gallery("mansingh_rear_upper_openings",-8.4,-134.12,74.7,62.4,.70,4.0,
            [-27,-19.7,-13.6,-8.1,-2.3,4.2,9.4,15.4,21.5,27.5],0,"ochre",True)
    line("mansingh_rear_base_course",(-38.5,-134.18),(22.4,-134.18),67.3,67.66,1.13)
    line("mansingh_rear_lintel_course",(-38.5,-134.18),(22.4,-134.18),73.25,73.59,.90)
    gallery("mansingh_west_upper_reveal",-44.12,-96.0,73.55,51.9,.65,3.60,
            [-23,-16,-8,1,7.6,13.4,20.4],-90,"cream",True)
    for i,x in enumerate((-35.8,-20.1,-5.4,11.9,22.8)):
        block(f"mansingh_rear_projection_{i}",2.12,2.55,63.0,74.4,x,-133.42,"ochre")
        block(f"mansingh_rear_projection_cap_{i}",2.72,3.06,74.26,74.62,x,-133.58,"dressed")
    REGION="private"
    gallery("sukh_west_upper",-43.20,-27.5,65.1,35.1,.79,4.2,[-14,-8.5,-2.8,4.1,9.0,14.8],-90,"cream",True)
    line("sukh_west_floor_coping",(-43.11,-45.2),(-43.11,-9.8),64.72,65.20,.83)

REGION="approaches"
for name,record in SITE["routes"].items():
    route(name,record)

REGION="ridge"
ridge_paths=SITE["ridge"].copy()
if DETAIL:
    ridge_paths["north_lower_enclosure"]=[(-47,155),(-51,157),(-63,152),(-69,143),
        (-67,130),(-66,117),(-63,110),(-57,102),(-47,93)]
for family,points in ridge_paths.items():
    # One continuous solid curtain per ridge, avoiding abutting segmented faces.
    ribs = []
    for i,(x,y) in enumerate(points):
        a,b=points[max(0,i-1)]
        c,d=points[min(i+1,len(points)-1)]
        dx,dy=c-a,d-b
        length=hypot(dx,dy)
        z=elevation(x,y)+1.6
        ribs.append([(x+dy/length,y-dx/length,z),(x-dy/length,y+dx/length,z)])
    tilted="["+",".join("["+",".join(fmt(p) for p in r)+"]" for r in ribs)+"]"
    materialize(family,f"sheet({tilted},t=4.2)","base")
    if DETAIL:
        for index,((x,y),(u,v)) in enumerate(zip(points,points[1:])):
            span=hypot(u-x,v-y)
            if span<3:
                continue
            count=int(span/2.35)
            poses=[]
            for at in range(count):
                t=(at+.5)/count
                xx,yy=x+(u-x)*t,y+(v-y)*t
                # Interpolate from the same curtain control heights; seats every coping.
                zz=(1-t)*elevation(x,y)+t*elevation(u,v)+1.58
                poses.append((xx,yy,zz))
            run_members(f"{family}_merlon_{index}",f"arch_cut(.39,.24,.47,0,.45) | rot(0,0,{fmt(degrees(atan2(v-y,u-x)))})",poses,"dressed")
        for i,(x,y) in enumerate(points[2:-1:2]):
            z=elevation(x,y)
            cylinder(f"{family}_turn_{i}",x,y,z-2.7,z+2.65,2.34,2.05,"ochre",8)

REGION="lake_gardens"
island=OUTLINES["island"]
polygon("kesar_kyari_platform",island,-2.3,3.1,"base")
block("kesar_kyari_parterre",62,81,3.06,3.41,228,-15.8,"dressed")
block("kesar_kyari_north_bridge",4.6,20,2.53,3.49,252,28,"dressed")
for i,x in enumerate((209,225.6,244)):
    for j,y in enumerate((-44,-25,-6,13)):
        width=13 if i!=1 else 12.4
        polygon(f"kesar_kyari_bed_{i}_{j}",[(x-width/2,y-5.2),(x-3.5,y-7.1),(x+3.5,y-7.1),
                 (x+width/2,y-5.2),(x+width/2,y+5.2),(x+3.5,y+7.1),(x-3.5,y+7.1),(x-width/2,y+5.2)],3.40,3.65,"garden")
        if DETAIL:
            block(f"kesar_bed_center_{i}_{j}",3.25,3.25,3.64,3.83,x,y,"cream",45)
chhatri("kesar_terminal",253,20,3.41,1.73)

(ROOT/"assets"/f"{STAGE}.sculta").write_text("\n".join(LINES)+"\n")
