"""Run only Phase 05.1A commands inside verified Fedora user memory scopes."""

import fcntl
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MIB = 1024 ** 2
PREFIX = 'living-signal-rajasthan-051a'
RUNTIME = Path(f'/run/user/{os.getuid()}')
ENV = {
    **os.environ,
    'XDG_RUNTIME_DIR': str(RUNTIME),
    'DBUS_SESSION_BUS_ADDRESS': f'unix:path={RUNTIME}/bus',
    'NODE_OPTIONS': '--max-old-space-size=2048',
    'OPENBLAS_NUM_THREADS': '1',
    'OMP_NUM_THREADS': '1',
}
VITE = str(ROOT / 'node_modules/.bin/vite')
CONFIG = str(HERE / 'foundation/vite.config.mts')
PROFILES = {
    'preview': (384, 512, None, [VITE, '--config', CONFIG]),
    'prepare': (512, 768, 90, [sys.executable, str(HERE / 'prepare-foundation.py')]),
    'build': (640, 896, 90, [VITE, 'build', '--config', CONFIG]),
    'verify': (1152, 1536, 150, ['node', str(HERE / 'verify-foundation.mjs')]),
}
SYSTEMCTL = ['systemctl', '--user']


def report(message):
    print(message, flush=True)


def snapshot():
    values = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, _, value = line.partition(':')
        if key in ('MemTotal', 'MemAvailable'):
            values[key] = int(value.split()[0]) / 1024
    gpu = subprocess.check_output(
        ['nvidia-smi', '--query-gpu=memory.used', '--format=csv,noheader,nounits'],
        text=True, timeout=2,
    )
    return values['MemTotal'], values['MemAvailable'], max(map(int, gpu.split()))


def pressure(sample, startup=False):
    total, available, gpu = sample
    minimum = max(total / 4, 4096 if startup else 2560)
    if available < minimum:
        return f'MemAvailable {available:.0f} MiB fell below the {minimum:.0f} MiB guard threshold'
    limit = 4096 if startup else 4768
    if gpu >= limit:
        return f'NVIDIA VRAM usage {gpu} MiB reached the {limit} MiB guard threshold'


def display(label, sample, scope_peak=0):
    total, available, gpu = sample
    report(f'{label} | RAM available {available:.0f}/{total:.0f} MiB | NVIDIA VRAM {gpu} MiB'
           f' | scope peak {scope_peak / MIB:.1f} MiB')


def cgroup():
    relative = Path('/proc/self/cgroup').read_text().strip().split('::', 1)[1]
    return Path('/sys/fs/cgroup') / relative.lstrip('/')


def inside(unit, high, maximum, command):
    group = cgroup()
    if (group.name != unit or (group / 'memory.high').read_text().strip() != str(int(high) * MIB)
            or (group / 'memory.max').read_text().strip() != str(int(maximum) * MIB)
            or (group / 'memory.swap.max').read_text().strip() != '0'):
        raise RuntimeError('Scope memory controls were not applied. Command refused.')
    report(f'Verified {unit}: MemoryHigh={high} MiB, MemoryMax={maximum} MiB.')
    os.execvpe(command[0], command, ENV)


def stop(unit):
    return subprocess.run([*SYSTEMCTL, 'stop', unit], env=ENV, timeout=10, check=False).returncode


def scope_state(unit):
    return subprocess.check_output([*SYSTEMCTL, 'show', '-P', 'ActiveState', unit],
                                   env=ENV, text=True, timeout=2).strip()


def run(unit, high, maximum, time_limit, command, read_sample=snapshot, oom_policy='stop'):
    initial = read_sample()
    display('Before', initial)
    if reason := pressure(initial, startup=True):
        raise RuntimeError(reason)

    state = scope_state(unit)
    if state == 'failed':
        subprocess.run([*SYSTEMCTL, 'reset-failed', unit], env=ENV, timeout=2, check=True)
    elif state != 'inactive':
        raise RuntimeError(f'{unit} is already {state}.')
    child = subprocess.Popen([
        'systemd-run', '--user', '--scope', '--quiet', f'--unit={unit}',
        f'--property=MemoryHigh={high}M', f'--property=MemoryMax={maximum}M',
        '--property=MemorySwapMax=0', '--property=TimeoutStopSec=5s', f'--property=OOMPolicy={oom_policy}',
        sys.executable, str(Path(__file__).resolve()), '_scope', unit, str(high), str(maximum), *command,
    ], cwd=ROOT, env=ENV, start_new_session=True)

    end_signal = False

    def request_stop(_signum, _frame):
        nonlocal end_signal
        end_signal = True

    previous = {sig: signal.signal(sig, request_stop) for sig in (signal.SIGINT, signal.SIGTERM)}
    started = time.monotonic()
    peak = 0
    low_ram = initial[1]
    high_vram = initial[2]
    group = None
    reason = None
    try:
        while child.poll() is None:
            if group is None:
                info = subprocess.run([*SYSTEMCTL, 'show', '-P', 'ControlGroup', unit], env=ENV,
                                      capture_output=True, text=True, timeout=2, check=False)
                if info.stdout.startswith('/'):
                    group = Path('/sys/fs/cgroup') / info.stdout.strip().lstrip('/')
            if group:
                try:
                    peak = max(peak, int((group / 'memory.peak').read_text()))
                except FileNotFoundError:
                    pass
            sample = read_sample()
            low_ram = min(low_ram, sample[1])
            high_vram = max(high_vram, sample[2])
            elapsed = time.monotonic() - started
            reason = pressure(sample)
            if end_signal:
                reason = 'Stop requested'
            elif time_limit and elapsed >= time_limit:
                reason = f'Operation reached its {time_limit}-second limit'
            if reason:
                report(f'Stopping {unit}. {reason}.')
                break
            time.sleep(.5)
    finally:
        if child.poll() is None:
            # systemd stops the entire scope, including Chrome subprocesses that detach.
            if stop(unit) != 0 and child.poll() is None:
                child.terminate()
            child.wait(timeout=10)
        elif scope_state(unit) in ('active', 'activating', 'deactivating'):
            stop(unit)
        for sig, handler in previous.items():
            signal.signal(sig, handler)
        display('During (RAM low / VRAM high)', (initial[0], low_ram, high_vram), peak)
        display('After', snapshot(), peak)
    return 75 if reason and not end_signal else child.returncode


def self_test():
    scope = f'{PREFIX}-self-test.scope'
    assert pressure((16000, 3999, 1500), startup=True)
    assert pressure((15500, 3874, 1500)) and pressure((8000, 2559, 1500))
    assert pressure((15500, 7000, 4768)) and not pressure((15500, 7000, 4767))

    # Deliberate pressure is contained to 64 MiB by each cgroup.
    common = '''
from pathlib import Path
import subprocess, sys, time
group = Path('/sys/fs/cgroup' + Path('/proc/self/cgroup').read_text().strip().split('::', 1)[1])
def events():
    return dict(line.split() for line in (group / 'memory.events').read_text().splitlines())
before = events()
'''
    high_test = common + '''
child = subprocess.Popen([sys.executable, '-c', 'import time; x = bytearray(44 * 1024 * 1024); time.sleep(8)'])
try:
    for _ in range(20):
        if int(events()['high']) > int(before['high']):
            break
        time.sleep(.25)
    else:
        raise RuntimeError('memory.high never throttled the allocation')
finally:
    child.kill()
    child.wait(timeout=3)
print('Verified MemoryHigh throttling.', flush=True)
'''
    oom_test = common + '''
child = subprocess.run([sys.executable, '-c', 'x = bytearray(96 * 1024 * 1024)'])
after = events()
assert child.returncode == -9 and int(after['oom_kill']) > int(before['oom_kill']), (child.returncode, before, after)
print('Verified MemoryMax cgroup OOM kill.', flush=True)
'''
    if (run(scope, 32, 64, 12, [sys.executable, '-c', high_test]) != 0
            or run(f'{PREFIX}-max-test.scope', 64, 64, 12,
                   [sys.executable, '-c', oom_test], oom_policy='continue') != 0):
        raise RuntimeError('cgroup enforcement test failed')

    # Inject one low reading only after a real guarded process has started.
    scope = f'{PREFIX}-pressure-test.scope'
    reads = 0

    def test_sample():
        nonlocal reads
        reads += 1
        total, available, gpu = snapshot()
        return total, 2400 if reads >= 5 else available, gpu

    if run(scope, 32, 64, 10, [sys.executable, '-c', 'import time; time.sleep(9)'], test_sample) != 75:
        raise RuntimeError('guard failed to stop a real scope on injected low memory')
    active = subprocess.run([*SYSTEMCTL, 'is-active', '--quiet', scope], env=ENV, timeout=3, check=False)
    if active.returncode == 0:
        raise RuntimeError('pressure-test scope is still running')
    report('Verified threshold-triggered stop and inactive scope.')


def main():
    args = sys.argv[1:]
    if args and args[0] == '_scope':
        inside(*args[1:4], args[4:])
        return 0
    usage = 'Usage: resource-guard.py {preview|stop|prepare [--force]|build [Vite args]|verify|self-test}'
    if not args:
        raise RuntimeError(usage)
    mode, *extra = args
    if mode not in {*PROFILES, 'stop', 'self-test'} or (extra and mode not in {'prepare', 'build'}):
        raise RuntimeError(usage)
    if not (RUNTIME / 'bus').exists():
        raise RuntimeError('A systemd user session with cgroup v2 memory controls is required on this machine.')
    if mode == 'stop':
        return stop(f'{PREFIX}-preview.scope')
    category = 'preview' if mode == 'preview' else 'work'
    with (RUNTIME / f'{PREFIX}-{category}.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise RuntimeError(f'A guarded {category} operation is already running.') from error
        if mode == 'self-test':
            self_test()
            return 0
        high, maximum, timeout, command = PROFILES[mode]
        return run(f'{PREFIX}-{mode}.scope', high, maximum, timeout, [*command, *extra])


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, RuntimeError, subprocess.SubprocessError, ValueError) as error:
        report(f'Phase 05.1A guard: {error}')
        sys.exit(1)
