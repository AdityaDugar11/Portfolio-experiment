"""Separate guarded visual diagnosis and measurement scope."""
import fcntl
import http.client, os, re, signal, subprocess, time
from pathlib import Path
import runpy
import sys

HERE=Path(__file__).resolve().parent
BASE=runpy.run_path(str(HERE.parent/"code-first-phase-05-3a/run-guarded.py"))
GUARD=BASE["GUARD"]
PREFIX="living-signal-rajasthan-059h"
GUARD["ENV"].update(WAYLAND_DISPLAY=os.environ.get("WAYLAND_DISPLAY") or "wayland-0",
                    __NV_PRIME_RENDER_OFFLOAD="1",__GLX_VENDOR_LIBRARY_NAME="nvidia")
VITE=[str(HERE/"serve.mjs")]
PROFILES={
    "landcheck":(640,768,45,["node","--max-old-space-size=368",str(HERE/"landscape-test.mjs")]),
    "verify":(640,768,60,["node","--max-old-space-size=368",str(HERE/"verify.mjs")]),
    "dhwaja":(640,768,60,["node","--max-old-space-size=368",str(HERE/"dhwaja-test.mjs")]),
    "preview":(384,512,None,["node",*VITE]),
    "build":(640,1024,90,[BASE["VITE"],"build","--config",str(HERE/"vite.config.mts")]),
    "typecheck":(768,1024,60,[str(BASE["ROOT"]/"node_modules/.bin/tsc"),"--project",str(HERE/"tsconfig.json")]),
    **{job:(1500,2000,240,["node",str(HERE/"review.mjs"),job]) for job in ("baseline","checkpoint","shots","mobile","structure","trial")},
}
# Pass an optional fresh local review stamp to group sequential capture jobs.
review_stamp=os.environ.get("CHITTOR_REVIEW")
if review_stamp:
    if not re.fullmatch(r"[0-9]{8}-[0-9]{6}",review_stamp):
        raise SystemExit("CHITTOR_REVIEW must be YYYYMMDD-HHMMSS.")
    for capture in ("baseline","checkpoint","shots","mobile","structure","trial"):
        PROFILES[capture][3].append(review_stamp)
URL = "http://127.0.0.1:4116/"
UNIT = PREFIX + "-preview.scope"

def owner(lock):
    stat = os.fstat(lock.fileno())
    key = f"{os.major(stat.st_dev):02x}:{os.minor(stat.st_dev):02x}:{stat.st_ino}"
    for line in Path("/proc/locks").read_text().splitlines():
        fields = line.split()
        if fields[5] == key and fields[1] == "FLOCK":
            return int(fields[4])

def workload(pid):
    if not pid:
        return "unknown holder"
    proc = Path(f"/proc/{pid}")
    try:
        args = proc.joinpath("cmdline").read_bytes().decode().rstrip("\0").split("\0")
        if (proc.stat().st_uid == os.getuid() and len(args)==3 and
            (proc/"cwd"/args[1]).resolve()==Path(__file__).resolve() and args[2] in PROFILES):
            return f"{args[2]} guard PID {pid}"
    except (OSError, UnicodeError):
        pass
    return f"unverified PID {pid}"

def listener():
    rows = subprocess.check_output(["ss","-Hltnp","sport = :4116"],text=True,timeout=2)
    if not rows:
        return "free"
    for pid in re.findall(r"pid=(\d+)",rows):
        proc = Path("/proc")/pid
        try:
            argv = proc.joinpath("cmdline").read_bytes().decode().rstrip("\0").split("\0")
            if (proc.stat().st_uid != os.getuid() or argv[1:] != VITE or
                not (proc/"cgroup").read_text().strip().endswith("/"+UNIT)):
                continue
            client = http.client.HTTPConnection("127.0.0.1",4116,timeout=2)
            try:
                client.request("GET","/")
                res = client.getresponse()
                if res.status == 200 and "<title>The Living Signal • 05.9H</title>".encode() in res.read(4096):
                    return "verified"
            finally:
                client.close()
        except (http.client.HTTPException,OSError,UnicodeError):
            continue
    return "occupied"

def open_guard(pid):
    if hasattr(os,"pidfd_open"):
        return os.pidfd_open(pid)
    # Some Conda Python builds lack pidfd wrappers. Fedora glibc exposes both.
    import ctypes
    fd = ctypes.CDLL(None).pidfd_open(pid,0)
    if fd < 0:
        raise SystemExit("Could not open verified supervisor. Retry status.")
    return fd

def main(option):
    preview = option in ("preview","stop","status")
    if not preview and option not in PROFILES:
        raise SystemExit("Choose status, stop or " + ", ".join(PROFILES))
    path = GUARD["RUNTIME"]/(PREFIX+("-preview" if preview else "-heavy")+".lock")
    with os.fdopen(os.open(path,os.O_RDWR|os.O_CREAT|os.O_NOFOLLOW,0o600),"r+") as lock:
        try:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            busy = False
        except BlockingIOError:
            busy = True
        pid = owner(lock) if busy else None
        if preview:
            port = listener()
            if port == "verified":
                print(f"05.9H preview already running at {URL} ({workload(pid)})")
                if option != "stop":
                    return
                if not pid or not workload(pid).startswith("preview guard"):
                    raise SystemExit("Cannot verify supervisor. No signal sent.")
                fd = open_guard(pid)
                try:
                    if owner(lock)!=pid or not workload(pid).startswith("preview guard") or listener()!="verified":
                        raise SystemExit("Preview changed. Retry status.")
                    import ctypes
                    if ctypes.CDLL(None).pidfd_send_signal(fd,signal.SIGTERM,None,0)!=0:
                        raise SystemExit("Supervisor changed. Retry status.")
                finally:
                    os.close(fd)
                for _ in range(120):
                    time.sleep(.1)
                    if owner(lock)!=pid and listener()=="free" and GUARD["scope_state"](UNIT)=="inactive":
                        print("Stopped 05.9H preview. Port and lock released.")
                        return
                raise SystemExit("Shutdown pending. Check status.")
            if port=="occupied":
                raise SystemExit("Port 4116 occupied by an unverified listener. No action taken. Guard "+(workload(pid) if busy else "free"))
            if not busy and option in ("status","stop"):
                print("05.9H preview stopped. Port 4116 free.")
                return
        if busy:
            raise SystemExit(f"Resource lock held by {workload(pid)} ({path}). Wait for completion or check status.")
        GUARD["run"](PREFIX+"-"+option+".scope",*PROFILES[option])
        if option=="build": subprocess.run([sys.executable,str(HERE/"textures.py")],check=True,timeout=60)

if __name__=="__main__":
    try:
        main(sys.argv[1] if len(sys.argv)==2 else None)
    except (RuntimeError, OSError, subprocess.SubprocessError) as err:
        if str(err)!="Stop requested":
            raise SystemExit(f"Guard stopped: {err}")
