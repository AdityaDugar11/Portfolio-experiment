"""Separate guarded visual diagnosis and measurement scope."""
import fcntl
from pathlib import Path
import runpy
import sys

HERE=Path(__file__).resolve().parent
BASE=runpy.run_path(str(HERE.parent/"code-first-phase-05-3a/run-guarded.py"))
GUARD=BASE["GUARD"]
PREFIX="living-signal-rajasthan-058f3"
VITE=[BASE["VITE"],"--config",str(HERE/"vite.config.mts")]
PROFILES={
    "preview":(384,512,None,VITE),
    "build":(640,1024,90,[BASE["VITE"],"build","--config",str(HERE/"vite.config.mts")]),
    "typecheck":(768,1024,45,[str(BASE["ROOT"]/"node_modules/.bin/tsc"),"--project",str(HERE/"tsconfig.json")]),
    "clay":(1250,1700,125,["node",str(HERE/"browser.mjs"),"clay"]),
    "motion":(1250,1700,175,["node",str(HERE/"browser.mjs"),"motion"]),
    "waves":(1250,1700,175,["node",str(HERE/"browser.mjs"),"waves"]),
    "final":(1250,1700,180,["node",str(HERE/"browser.mjs"),"final"]),
    "live":(1250,1700,80,["node",str(HERE/"browser.mjs"),"live"]),
    "proof":(1250,1700,145,["node",str(HERE/"browser.mjs"),"proof"]),
    "model":(750,1250,65,["bash",str(HERE/"rebuild.sh")]),
    "verify":(1250,1700,170,["node",str(HERE/"browser.mjs"),"verify"]),
}
if __name__=="__main__":
    option=sys.argv[1] if len(sys.argv)==2 else None
    if option=="stop":
        raise SystemExit(GUARD["stop"](PREFIX+"-preview.scope"))
    if option not in PROFILES:
        raise SystemExit("Usage: run-guarded.py {preview|model|clay|build|typecheck|final|verify|motion|waves|live|stop}")
    with (Path("/tmp")/(PREFIX+"-"+option+".lock")).open("w") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        GUARD["run"](PREFIX+"-"+option+".scope",*PROFILES[option])
