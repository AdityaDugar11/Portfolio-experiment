"""Separate guarded visual diagnosis and measurement scope."""
import fcntl
from pathlib import Path
import runpy
import sys

HERE=Path(__file__).resolve().parent
BASE=runpy.run_path(str(HERE.parent/"code-first-phase-05-3a/run-guarded.py"))
GUARD=BASE["GUARD"]
PREFIX="living-signal-rajasthan-058e"
VITE=[BASE["VITE"],"--config",str(HERE/"vite.config.mts")]
PROFILES={
    "preview":(384,512,None,VITE),
    "build":(640,1024,90,[BASE["VITE"],"build","--config",str(HERE/"vite.config.mts")]),
    "typecheck":(768,1024,45,[str(BASE["ROOT"]/"node_modules/.bin/tsc"),"--project",str(HERE/"tsconfig.json")]),
    "baseline":(1250,1700,80,["node",str(HERE/"browser.mjs"),"baseline"]),
    "isolation":(1250,1700,150,["node",str(HERE/"browser.mjs"),"isolation"]),
    "refine":(1250,1700,110,["node",str(HERE/"browser.mjs"),"refine"]),
    "boundary":(1250,1700,45,["node",str(HERE/"browser.mjs"),"boundary"]),
    "water":(1250,1700,100,["node",str(HERE/"browser.mjs"),"water"]),
    "verify":(1250,1700,170,["node",str(HERE/"browser.mjs"),"verify"]),
}
if __name__=="__main__":
    option=sys.argv[1] if len(sys.argv)==2 else None
    if option=="stop":
        raise SystemExit(GUARD["stop"](PREFIX+"-preview.scope"))
    if option not in PROFILES:
        raise SystemExit("Usage: run-guarded.py {preview|build|typecheck|baseline|isolation|verify|stop}")
    with (Path("/tmp")/(PREFIX+"-"+option+".lock")).open("w") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        GUARD["run"](PREFIX+"-"+option+".scope",*PROFILES[option])
