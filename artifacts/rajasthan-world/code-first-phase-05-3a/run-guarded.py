"""Run Phase 05.3A with the original Junagarh resource guard and scope limits."""

import fcntl
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PREFIX = 'living-signal-rajasthan-053a'
GUARD = runpy.run_path(str(HERE.parent / 'code-first-phase-05-2/junagarh/run-guarded.py'))
VITE = str(ROOT / 'node_modules/.bin/vite')
CONFIG = str(HERE / 'vite.config.mts')
PROFILES = {
    'preview': (384, 512, None, [VITE, '--config', CONFIG]),
    'build': (640, 896, 90, [VITE, 'build', '--config', CONFIG]),
    'verify-baselines': (1152, 1536, 150, [sys.executable, str(HERE / 'run-guarded.py'), '_baselines']),
    'verify': (1152, 1536, 150, ['node', str(HERE / 'verify-integration.mjs')]),
}


def verify_baselines():
    # Two historical verifiers always export captures. Run byte-for-byte
    # copies against the original servers with their relative paths in scratch.
    with tempfile.TemporaryDirectory(prefix=PREFIX + '-regression-') as folder:
        scratch = Path(folder)
        landscape = Path('code-first-phase-05-1')
        fort = Path('code-first-phase-05-2/junagarh')
        for path in (landscape / 'foundation/review', fort / 'review'):
            shutil.copytree(HERE.parent / path, scratch / path)
        files = [landscape / 'foundation/index.html', landscape / 'verify-foundation.mjs']
        files += [path.relative_to(HERE.parent) for path in sorted((HERE.parent / fort).glob('verify-junagarh*.mjs'))]
        for path in files:
            shutil.copy2(HERE.parent / path, scratch / path)
        for path in files[1:]:
            print(f'Running {path}', flush=True)
            subprocess.run(['node', str(scratch / path)], env={
                **GUARD['ENV'],
                'JUNAGARH_WRITE_SCREENSHOTS': '0',
            }, check=True)


def main():
    if sys.argv[1:] == ['_baselines']:
        if GUARD['cgroup']().name != f'{PREFIX}-verify-baselines.scope':
            raise SystemExit('Run historical verification through the verify-baselines profile.')
        verify_baselines()
        return
    if len(sys.argv) != 2 or sys.argv[1] not in {*PROFILES, 'stop'}:
        raise SystemExit('Usage: run-guarded.py {preview|build|verify|verify-baselines|stop}')
    profile = sys.argv[1]
    if profile == 'stop':
        GUARD['stop'](f'{PREFIX}-preview.scope')
        return
    with (Path('/tmp') / f'{PREFIX}-{profile}.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        GUARD['run'](f'{PREFIX}-{profile}.scope', *PROFILES[profile])


if __name__ == '__main__':
    main()
