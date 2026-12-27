"""Sample the active review cgroup only. Do not change any of its controls."""
from pathlib import Path
import time,os,sys,json
job=sys.argv[1]
scope=Path(f'/sys/fs/cgroup/user.slice/user-{os.getuid()}.slice/user@{os.getuid()}.service/app.slice/living-signal-rajasthan-058f9-{job}.scope')
log=Path(__file__).resolve().parent/'evidence'/'final'/f'{job}-pressure.jsonl'
def read(name):
    return {k:int(n) for k,n in (row.split() for row in (scope/name).read_text().splitlines())}
start=time.monotonic()
started=False
with log.open('w') as f:
    while time.monotonic()-start<248:
        if scope.exists():
            try:
                started=True
                stats=read('memory.stat')
                pressure=(scope/'memory.pressure').read_text().splitlines()[0]
                item=dict(wall=time.time(),seconds=round(time.monotonic()-start,2),events=read('memory.events'),
                  stall_us=int(pressure.split('total=')[-1]),current=int((scope/'memory.current').read_text()),
                  **{k:stats[k] for k in ['anon','file','shmem','kernel','pgmajfault']})
                print(json.dumps(item),file=f,flush=True)
            except FileNotFoundError:break
        elif started or time.monotonic()-start>7:break
        time.sleep(.4)
