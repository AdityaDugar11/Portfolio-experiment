// Native metres. The map origin is the Chapter 05 Wikidata point, not a gate.
// © OpenStreetMap contributors, ODbL 1.0. See RESEARCH.md and geography.json.
import geo from './geography.json' with {type:'json'}
export const sites = {
  vijay:[-183,0,-68], kirti:[297,0,-543], rana:[-334,0,-510],
  padmini:[-160,0,882], island:[-117,-3,944], fateh:[-9,0,-524],
  meera:[-202,0,-352], shyam:[-187,0,-385], kalika:[-271,0,676],
  samadhishvara:[-249,0,-9],
}
export const shores = {
  gaumukh:geo.water['Gomukh Kund'], padmini:geo.water['549591132'],
  bhim:geo.water['Bhimlat Kund'], ratan:geo.water['Ratan Singh Tank'],
}
export const basins = {
  gaumukh:[-241,75,29,58,-13],padmini:[-117,976,63,79,-3],
  ratan:[-154,-1388,80,65,-3],bhim:[174,660,29,52,-4],
}
// The administrative outline also encloses the ascent. Recess the summit
// curtain east of the switchbacks, returning to Ram Pol at the crest.
export const rim = [
  [-361,-975],...geo.rim.slice(8,52),[-287,115],[-288,54],[-305,-22],
  [-336,-121],[-365,-243],[-374,-358],[-399,-463],[-403,-571],
  [-385,-674],[-379,-787],[-365,-865],[-348,-935],
]
export const gates = [1,8,13,19,22,29,34]
export const names = ['Padan','Bhairon','Hanuman','Ganesh','Jorla','Lakshman','Ram']
const stations=[0]
geo.ascent.slice(1).forEach(([x,z],i)=>{
  const [a,b]=geo.ascent[i]
  stations.push(stations[i]+Math.hypot(x-a,z-b))
})
// Grade follows chainage. The final landing is horizontal through the portal.
export const road=geo.ascent.map(([x,z],i)=>[x,z,-165*Math.max(0,1-stations[i]/(stations[34]-8))])
// A shoaling approach in the local valley, clear of the regional map mesh.
road.unshift([-586,181,-180],[-553,170,-179.8],[-520,149,-179],[-449,93,-173])
for(let j=0;j<gates.length;j++)gates[j]+=4
road.push([-348,-973,-.287])
const routes=geo.roads
// x,z at the outward edge, finished height above crest, optional mouth width.
// Temple courts face east in model space. Vijay and Kirti face south.
export const landings={
  ram:[-348,-973,.053,6],vijay:[-183,-54,.053],rear:[-183,-82,.053],
  kirti:[297,-534.5,.06],jain:[318.2,-543,.06],
  meera:[-188.35,-352,.053],shyam:[-168.35,-385,.053],
  kalika:[-254.35,676,.053],samadh:[-232.35,-9,.053],
  north:[-245.49,-21,.053],south:[-245.49,3,.053],
  rana:[-332,-473.1,.053,6],fateh:[-9,-487.3,.053,5],
  padmini:[-194,899.75,.08,3.6],gaumukh:[-245,15,.08],
}
const toe=name=>landings[name].slice(0,2)
export const paths=[
  [toe('ram'),[-340,-972],[-324,-959],[-335,-835],[-374,-595],[-361,-569],[-278,-556],[-181,-497],[-118,-494],[-113,-408]],
  [[-340,-972],[-283,-1106],[-338,-1358],[-331,-1432],[-293,-1519],[-211,-1600],[-116,-1670],[-84,-1668.5],[-7,-1665],[134,-1595],[169,-1538],[234,-1150],[282,-590],[280,-544],[292,-521],[306,-456]],
  [[-118,-494],[-93,-1120],[-43,-1348],[-84,-1668.5]],
  routes['549608902'],routes['1240474593'],
  [[-227,354],[-191,457],[-184,511],[-211.18,676],[-226,766],[-216,873],[-204,1044],...routes['549608904'].slice(5,20),[266,829],[239,648],[257,490],[259,313],[306,72],[303,-59],[330,-205],[336,-356],[306,-456]],
  [[-113,-408],[-142,-369],[-206,-299],[-188,-107],[-165,-85],[-165,-67],[-183,-25],[-218,-28],[-219,-9],[-219,10],[-216,25],[-198,79],[-118,203]],
  [[-142,-369],[-158,-369],[-170,-352],toe('meera')],
  [[-158,-369],[-158,-385],toe('shyam')],
  [[-118,-494],[-48,-478],[-9,-478],toe('fateh')],
  [[-374,-595],[-389,-558],[-389,-474],[-380,-464],[-332,-464],toe('rana')],
  [[-216,873],[-208,894],[-202,899.75],toe('padmini')],
  [[-211.18,676],toe('kalika')],
  [[292,-521],[297,-526],toe('kirti')],
  [[297,-526],[319,-526],[325,-532],[325,-543],toe('jain')],
  [[-219,-9],toe('samadh')],[[-218,-28],[-245.49,-28],toe('north')],
  [toe('south'),[-245,10],toe('gaumukh')],[[-219,10],[-245,10]],
  [[-183,-25],toe('vijay')],[[-188,-107],[-183,-95],toe('rear')],
]
