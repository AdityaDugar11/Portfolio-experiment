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
road.unshift([-520,149,-179],[-449,93,-173])
for(let j=0;j<gates.length;j++)gates[j]+=2
road.push([-340,-972,0],[-324,-959,0])
const routes=geo.roads
export const paths=[
  [[-324,-959],[-335,-835],[-374,-595],[-361,-569],[-278,-556],[-181,-497],[-118,-494],[-113,-408]],
  [[-340,-972],[-283,-1106],[-338,-1358],[-331,-1432],[-293,-1519],[-211,-1600],[-116,-1670],[-7,-1665],[134,-1595],[169,-1538],[234,-1150],[282,-590],[280,-544],[292,-521],[306,-456]],
  [[-118,-494],[-93,-1120],[-43,-1348],[-84,-1672]],
  routes['549608902'],routes['1240474593'],
  [[-227,354],[-191,457],[-184,511],[-226,766],[-204,1044],...routes['549608904'].slice(5,20),[266,829],[239,648],[257,490],[259,313],[306,72],[303,-59],[330,-205],[336,-356],[306,-456]],
  [[-113,-408],[-142,-369],[-206,-299],[-188,-107],[-165,-67],[-183,-25],[-222,-22],[-216,25],[-198,79],[-118,203]],
  [[-142,-369],[-171,-352],[-185,-352]],[[-142,-369],[-163,-385]],
  [[-118,-494],[-42,-484],[-9,-484],[-9,-497]],
  [[-374,-595],[-389,-558],[-389,-464],[-334,-464],[-334,-471]],
  [[-226,766],[-211,849],[-199,881],[-190,881]], [[-211,675],[-254,676]],
  [[292,-521],[297,-533]], [[-222,-22],[-229,-9]], [[-183,-25],[-183,-55]],
]
