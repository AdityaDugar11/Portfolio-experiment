# Architectural connectivity

The site file defines socket positions once. The fortification builder uses the same ends for curtain decks, bastions, palace returns and approach abutments. Each polyline is sampled at intervals no longer than 1.9 m. Adjacent spans share a section across direction changes. Terrain samples under both faces determine footing depths and control visible wall height.

| Sequence | Main junctions |
| --- | --- |
| Southwest ridge | Southern palace edge → east bastion → ridge turn bastion → roofed terminal watchtower |
| Northern shoulder | Jaleb Chowk’s northwestern corner → hillside bastion → roofed terminal watchtower |
| Maota side | Southeast palace tower → bend above the lake → forward bastion → south approach parapet |
| North approach return | North approach parapet → northeastern Jaleb range |

The two approach endpoints sit on opposite sides of the ascending passage. The eastern and western gate arches, the double Singh Pol and Ganesh Pol preserve openings. The terminal watchtowers define where the standalone scene stops showing the ridge defenses. These routes and endpoints are modeled interpretations of the immediate setting.

The verifier reads sampled wall-deck heights, minimum footing burial and terrain clearance, casts a downward ray on rendered socket meshes, checks a sight ray through each gate opening and measures paving at the approaches and interior stair landings. It also checks the four buried terrace plinths. The diagnostic overlay shows gold sockets and coloured ridge paths on the hardware render. [Wall diagnostic](review/wall-connectivity-diagnostics.jpg) · [Matched ridge comparison](review/wall-junction-before-after.jpg)
