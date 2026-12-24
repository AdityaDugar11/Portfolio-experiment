"""Resample cached Mapzen Terrarium tiles into a local metre grid."""
import json
import math
from pathlib import Path
import sys
from PIL import Image

ASSETS = Path(__file__).resolve().parent / "assets"
TILES = Path(sys.argv[1])
LAT, LON = 26.986094, 75.850590
C, S = math.cos(math.pi/6), math.sin(math.pi/6)
ZOOM = 15
SIZE = 256*2**ZOOM
CACHE = {}


def pixel(x, y):
    tile = (x//256, y//256)
    if tile not in CACHE:
        with Image.open(TILES / f"{tile[0]}-{tile[1]}.png") as image:
            CACHE[tile] = image.convert("RGB")
    r,g,b = CACHE[tile].getpixel((x%256,y%256))
    return r*256+g+b/256-32768


def elevation(x, north):
    lon = LON + (C*x+S*north)/99150
    lat = LAT + (-S*x+C*north)/110800
    tx = (lon+180)/360*SIZE - .5
    ty = (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*SIZE - .5
    i,j = math.floor(tx),math.floor(ty)
    a,b = tx-i,ty-j
    return (1-b)*((1-a)*pixel(i,j)+a*pixel(i+1,j))+b*((1-a)*pixel(i,j+1)+a*pixel(i+1,j+1))


if __name__ == "__main__":
    x0,n0,x1,n1,step = -360,-570,460,350,5
    values = [round(elevation(x,n),2) for n in range(n0,n1+1,step) for x in range(x0,x1+1,step)]
    (ASSETS/"amber-relief.json").write_text(json.dumps({"origin":[x0,n0],"step":step,"columns":(x1-x0)//step+1,
                                                       "rows":(n1-n0)//step+1,"values":values},separators=(",",":"))+"\n")
    for name,point in {"lake":(190,15),"suraj":(31,98),"chand":(-39,122),"ganesh":(0,0),
                       "private":(-8,-28),"rear":(-4,-100),"audience":(17,35),
                       "jaleb":(0,115),"ridge_west":(-105,-95),"chand_ramp":(-65,135)}.items():
        print(name,round(elevation(*point),2))
    print("range", min(values),max(values),"tile ids",sorted(CACHE))
