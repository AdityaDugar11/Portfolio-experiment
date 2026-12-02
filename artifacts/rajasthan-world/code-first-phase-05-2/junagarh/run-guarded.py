"""Run Phase 05.2B Junagarh commands inside verified Fedora user memory scopes (mirroring 05.1 thresholds)."""

import fcntl
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
MIB = 1024 ** 2
PREFIX = 'living-signal-junagarh-052b'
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
CONFIG = str(HERE / 'vite.config.mts')
PROFILES = {
    'preview': (384, 512, None, [VITE, '--config', CONFIG]),
    'build': (640, 896, 90, [VITE, 'build', '--config', CONFIG]),
    'verify': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh.mjs')]),
    'verify-realism': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh-realism.mjs')]),
    'verify-rich': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh-rich.mjs')]),
    'verify-05-2b-3': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh-v3.mjs')]),
    'verify-05-2b-4': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh-v4.mjs')]),
    'verify-05-2b-5': (1152, 1536, 150, ['node', str(HERE / 'verify-junagarh-v5.mjs')]),
}
SYSTEMCTL = ['systemctl', '--user']


def report(message: str):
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
    return None


def display(label, sample, scope_peak=0):
    total, available, gpu = sample
    report(
        f'{label} | RAM available {available:.0f}/{total:.0f} MiB | NVIDIA VRAM {gpu} MiB'
        f' | scope peak {scope_peak / MIB:.1f} MiB'
    )


def cgroup():
    relative = Path('/proc/self/cgroup').read_text().strip().split('::', 1)[1]
    return Path('/sys/fs/cgroup') / relative.lstrip('/')


def inside(unit, high, maximum, command):
    group = cgroup()
    if (
        group.name != unit
        or (group / 'memory.high').read_text().strip() != str(int(high) * MIB)
        or (group / 'memory.max').read_text().strip() != str(int(maximum) * MIB)
        or (group / 'memory.swap.max').read_text().strip() != '0'
    ):
        raise RuntimeError('Scope memory controls were not applied. Command refused.')
    report(f'Verified {unit}: MemoryHigh={high} MiB, MemoryMax={maximum} MiB.')
    os.execvpe(command[0], command, ENV)


def stop(unit):
    return subprocess.run([*SYSTEMCTL, 'stop', unit], env=ENV, timeout=10, check=False).returncode


def scope_state(unit):
    return subprocess.check_output(
        [*SYSTEMCTL, 'show', '-P', 'ActiveState', unit], env=ENV, text=True, timeout=2
    ).strip()


def run(unit, high, maximum, time_limit, command):
    initial = snapshot()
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
        '--property=MemorySwapMax=0', '--property=TimeoutStopSec=5s', '--property=OOMPolicy=stop',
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
                info = subprocess.run(
                    [*SYSTEMCTL, 'show', '-P', 'ControlGroup', unit],
                    env=ENV, capture_output=True, text=True, timeout=2, check=False,
                )
                if info.stdout.startswith('/'):
                    group = Path('/sys/fs/cgroup') / info.stdout.strip().lstrip('/')
            if group:
                try:
                    peak = max(peak, int((group / 'memory.peak').read_text()))
                except FileNotFoundError:
                    pass
            sample = snapshot()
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
            time.sleep(0.5)
    finally:
        if child.poll() is None:
            stop(unit)
            child.wait(timeout=10)
        for sig, handler in previous.items():
            signal.signal(sig, handler)

    if group:
        try:
            peak = max(peak, int((group / 'memory.peak').read_text()))
        except FileNotFoundError:
            pass
    final = snapshot()
    display('After', final, peak)
    report(f'Peak/min summary | Min RAM {low_ram:.0f} MiB | Peak VRAM {high_vram} MiB | Scope peak {peak / MIB:.1f} MiB')
    if reason:
        raise RuntimeError(reason)
    if child.returncode != 0:
        raise RuntimeError(f'{unit} exited with code {child.returncode}')


def main():
    args = sys.argv[1:]
    if not args:
        raise SystemExit('Usage: run-guarded.py <preview|build|verify|stop>')
    cmd = args[0]
    if cmd == '_scope':
        inside(args[1], int(args[2]), int(args[3]), args[4:])
    if cmd == 'stop':
        stop(f'{PREFIX}-preview.scope')
        return
    if cmd not in PROFILES:
        raise SystemExit(f'Unknown command: {cmd}')
    lock_file = Path('/tmp') / f'{PREFIX}-{cmd}.lock'
    with lock_file.open('w') as f:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        high, maximum, limit, argv = PROFILES[cmd]
        run(f'{PREFIX}-{cmd}.scope', high, maximum, limit, argv)


if __name__ == '__main__':
    main()
