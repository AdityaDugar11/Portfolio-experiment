"""Exercise the real launcher on an initially idle port. Never stop a pre-existing preview."""
import fcntl,os,signal,socket,subprocess,sys,time
from pathlib import Path
cmd=[sys.executable,str(Path(__file__).resolve().with_name('run-guarded.py'))]
def check(action, expected, success=True):
    r=subprocess.run(cmd+[action],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=18)
    print(action,r.stdout.strip(),flush=True)
    assert (r.returncode==0)==success and expected in r.stdout and 'Traceback' not in r.stdout
check('status','stopped')
with socket.socket() as sock:
    sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
    sock.bind(('127.0.0.1',4101))
    sock.listen()
    check('preview','occupied',False)
    check('stop','unverified',False)
for group,actions in [('heavy',['model','build','verify']),('preview',['preview'])]:
    with open(f'/run/user/{os.getuid()}/living-signal-rajasthan-058f4-{group}.lock','a') as f:
        fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
        for action in actions:
            check(action,f'lock held by unverified PID {os.getpid()}',False)
for shutdown in ('stop',signal.SIGINT,signal.SIGTERM):
    with subprocess.Popen(cmd+['preview']) as p:
        try:
            for _ in range(50):
                time.sleep(.2)
                r=subprocess.run(cmd+['status'],capture_output=True,text=True,timeout=6)
                if f'guard PID {p.pid}' in r.stdout:
                    break
                assert p.poll() is None, r
            check('status',f'guard PID {p.pid}')
            check('preview','already running at http://127.0.0.1:4101/')
            if shutdown=='stop':
                check('stop','released')
            else:
                p.send_signal(shutdown)
            assert p.wait(timeout=15)==0
        finally:
            if p.poll() is None:
                p.terminate()
    check('status','stopped')
