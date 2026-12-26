# Owner feedback and reproduction

The supplied screenshot shows the upper palace in shade and dark outer walls against bright green vegetation. The local 181.2 s recording was sampled with system FFmpeg. Around 8 s the enclosure has wide exposed paving, around 23 s the camera is near the entrance and ground, around 68 s the Mehrangarh side and cliff appear, and around 158 s a dark Kumbhalgarh entrance appears between regional views. These samples cannot establish an intermittent renderer fault or the exact wall triangles the owner meant.

| Symptom | Reproduction and disposition |
|---|---|
| Abrupt travel and delay | F.5 first study handles appeared at 1418, 2237, 3058 and 3089 ms, then 3254 ms on a second Kumbhalgarh visit. The subsequent 650 ms distance change adds latency. New camera travel starts on the relief and retains visible geometry. Full readiness remains slow. |
| Empty Junagarh and uniform sand | The browser shows broad contiguous pads and a very soft field immediately beyond the apron. [J1–J4](THREE_FORT_REFINEMENT_PLAN.md) distinguish model evidence from historical uncertainty. |
| Dark and intermittently light Kumbhalgarh | The two F.5 captures match at a gate patch. Changing the light rig reproduces the direction of the discrepancy. The intermittent cause remains open. [Controlled test](KUMBHALGARH_LIGHTING_DIAGNOSIS.md). |
| Broken defensive lines | Mehrangarh has measurable parapet slope errors. The three prior Kumbhalgarh junction corrections are still attached. Other possible gaps require inspection before repair. [Station audit](evidence/wall-stations.json). |
| Quality mismatch | Different material response, local relief density, authoring methods and lighting remain visible. Shared lifecycle and camera control now support comparison. Dedicated visual changes await separate review. |

Obscura on loopback displayed the WebGL fallback, so actual GPU testing used the existing guarded Chrome harness. All reports refer to browser frames and native source data, with no use of concept frames.
