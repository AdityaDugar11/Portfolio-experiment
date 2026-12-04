"""Architectural preview and verification using the existing Fedora resource guard."""

import fcntl
from pathlib import Path
import runpy
import sys

HERE = Path(__file__).resolve().parent
BASE = runpy.run_path(str(HERE.parent / 'code-first-phase-05-3a/run-guarded.py'))
GUARD = BASE['GUARD']
CONFIG = str(HERE / 'vite.config.mts')
PREFIX = 'living-signal-rajasthan-053d'
PROFILES = {
    'preview': (384, 512, None, [BASE['VITE'], '--config', CONFIG]),
    'build': (640, 896, 90, [BASE['VITE'], 'build', '--config', CONFIG]),
    'verify': (1152, 1536, 150, ['node', str(HERE / 'verify.mjs')]),
    'verify-r2': (1152, 1536, 150, ['node', str(HERE / 'verify-r2.mjs')]),
}


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in {*PROFILES, 'stop'}:
        raise SystemExit('Usage: run-guarded.py {preview|build|verify|verify-r2|stop}')
    profile = sys.argv[1]
    if profile == 'stop':
        raise SystemExit(GUARD['stop'](f'{PREFIX}-preview.scope'))

    if profile in ('verify', 'verify-r2'):
        # Apply to the parent's periodic scope/VRAM monitor as well as preflight.
        guard_globals = GUARD['run'].__globals__
        original = guard_globals['pressure']
        def pressure(sample, startup=False):
            return original(sample, startup) or (
                f'MemAvailable {sample[1]:.0f} MiB fell below 5120 MiB' if sample[1] < 5120 else None
            )
        guard_globals['pressure'] = pressure
    with (Path('/tmp') / f'{PREFIX}-{profile}.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        GUARD['run'](f'{PREFIX}-{profile}.scope', *PROFILES[profile])


if __name__ == '__main__':
    main()
