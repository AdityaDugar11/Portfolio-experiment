"""Phase 05.8D authoring and browser jobs under the existing project guard."""
import fcntl
from pathlib import Path
import runpy
import sys

HERE = Path(__file__).resolve().parent
BASE = runpy.run_path(str(HERE.parent/"code-first-phase-05-3a/run-guarded.py"))
GUARD = BASE["GUARD"]
PREFIX = "living-signal-rajasthan-058d"
VITE = [BASE["VITE"], "--config", str(HERE/"vite.config.mts")]
PROFILES = {
    "preview": (384, 512, None, VITE),
    "build": (640, 1024, 90, [BASE["VITE"], "build", "--config", str(HERE/"vite.config.mts")]),
    "typecheck": (768, 1024, 45, [str(BASE["ROOT"]/"node_modules/.bin/tsc"), "--project", str(HERE/"tsconfig.json")]),
    "model": (640, 1024, 85, ["bash", str(HERE/"rebuild.sh")]),
    "verify": (1250, 1700, 200, ["node", str(HERE/"verify.mjs"), "C"]),
}

if __name__ == "__main__":
    option = sys.argv[1] if len(sys.argv) == 2 else None
    if option == "stop":
        raise SystemExit(GUARD["stop"](PREFIX + "-preview.scope"))
    if option not in PROFILES:
        raise SystemExit("Usage: run-guarded.py {preview|model|build|typecheck|verify|stop}")
    with (Path("/tmp")/(PREFIX+"-"+option+".lock")).open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        GUARD["run"](PREFIX + "-" + option + ".scope", *PROFILES[option])
