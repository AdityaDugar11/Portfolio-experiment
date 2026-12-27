# Development camera

Select a fort and wait for its footer controls. **Wall** chooses a visible near-vertical surface from the authored view. Double-click visible architecture to focus a different detail. Drag to orbit, right-drag or use two fingers to pan, and wheel or pinch to zoom. **Esc**, **Detail** or choosing the current fort restores the authored view. Regional and Approach restore wider views. Amber also has Kesar Kyari. These controls apply only to this preview.

[Controller](main.js) · [Ray tests](inspection.js) · [Paired inspection views](evidence/inspection.jpg) · [Measurements](evidence/contacts.json) · [Continuous recording](evidence/navigation.mp4)

F.7 prevented panning and constrained the orbit to at least 94% of the authored distance. F.8 keeps a 0.95× lower limit while detail is unavailable, then permits a 1 m target radius using the selected scale and 10 m per unit at Junagarh. Maximum orbit is 4.5× the authored radius. Map limits are 0.65× to 1.5×. Manual zoom enters native below 1.45×, medium between 1.75× and 3.12× and regional above 3.45×, retaining the previous tier in between. Presets set their own tier. Poses convert through the inverse site transform. The native near plane is 0.026 scene units inside 12 units and 0.048 at Junagarh or 0.18 elsewhere outside. Far planes remain 1,800, 15,000, 15,000 and 1,600 respectively. Regional clipping is 0.1 to 10,000.

| Site | Selected mesh | Focus | After wheel and pan | Reset |
|---|---|---|---|---|
| Junagarh | Rounded merlon | [2.40 m](evidence/wall-0.png) | [2.15 m](evidence/pan-0.png) | [Detail](evidence/reset-0.png) |
| Mehrangarh | Carving | [2.40 m](evidence/wall-1.png) | [2.15 m](evidence/pan-1.png) | [Detail](evidence/reset-1.png) |
| Kumbhalgarh | Trim | [2.40 m](evidence/wall-2.png) | [2.15 m](evidence/pan-2.png) | [Detail](evidence/reset-2.png) |
| Amber | Ochre wall | [2.40 m](evidence/wall-3.png) | [2.15 m](evidence/pan-3.png) | [Detail](evidence/reset-3.png) |

The selected surface is the initial aim. The wheel changes eye-to-target distance to 2.151 m, with a measured pan of 0.256 m at each site. This is not the nearest distance to every adjacent surface. Touch tests moved both [Kumbhalgarh](evidence/pinch-2.png) and [Amber](evidence/pinch-3.png) under emulation.

Close manual motion checks a ray along the eye displacement with 0.26 m padding, a downward terrain ray with 0.38 m clearance and an Amber water floor. An invalid step restores the previous pose. Focus checks the destination and snaps to the selected sight line. The regional floor yields at close range. These tests do not sweep the whole camera frustum or cover every preset jump, shallow angle or rapid movement. A recessed detail can fill the frame with a single stone. Reset and pick another exposed face. No walk mode or production interaction is implied.
