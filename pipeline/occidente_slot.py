"""Bound the local Metal check on a fresh, pinned checkout. No deployments."""
import argparse
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
CANDIDATE = '30a61888d25bf379e129554fe201e4ad587ceaef'


def run(*args, until, seconds):
    timeout = min(seconds, until - time.monotonic())
    if timeout <= 0:
        raise TimeoutError('Out of slot time before '+args[0])
    print('Checking', *args, flush=True)
    process = subprocess.Popen(args, cwd=ROOT, start_new_session=True)
    try:
        code = process.wait(timeout=timeout)
    except (subprocess.TimeoutExpired, KeyboardInterrupt):
        # Only signal the group created for this command.
        if process.poll() is None:
            os.killpg(process.pid,signal.SIGTERM)
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid,signal.SIGKILL)
                process.wait()
        raise
    if code:
        raise subprocess.CalledProcessError(code,args)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--rehearse',action='store_true',help='Use software WebGL with reduced motion. No hardware evidence.')
    opt = args.parse_args()
    if not opt.rehearse and sys.platform!='darwin':
        raise SystemExit('A Mac and actual Metal are required')
    if os.environ.get('ATLAS_CHROMIUM') is None and sys.platform=='darwin':
        os.environ['ATLAS_CHROMIUM']='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    if not os.access(os.environ.get('ATLAS_CHROMIUM',''),os.X_OK):
        raise SystemExit('Set ATLAS_CHROMIUM to an existing Chrome executable')
    if not opt.rehearse and shutil.disk_usage(ROOT).free < 10 * 1024**3:
        raise SystemExit('Insufficient free space for this slot')
    if any((ROOT/n).exists() for n in ('work/slot','work/public-social','node_modules','dist')):
        raise SystemExit('Use a fresh disposable checkout to preserve previous outputs')
    started=time.monotonic()
    until=started+(540 if opt.rehearse else 410)
    run('git','merge-base','--is-ancestor',CANDIDATE,'HEAD',until=until,seconds=4)
    run('git','diff','--exit-code','--quiet','HEAD',until=until,seconds=4)
    flags=('--prefer-offline','--ignore-scripts','--no-audit','--no-fund','--fetch-retries=1')
    run('npm','ci',*flags,until=until,seconds=50)
    run('npm','install','--prefix','work/slot',*flags,'--save-exact','playwright-core@1.61.1',
        until=until,seconds=40)
    run('npm','run','build',until=until,seconds=60)
    run('node','social/release.mjs','--stage',until=until,seconds=18)
    mode = ('--rehearse',) if opt.rehearse else ()
    run('node','pipeline/occidente_gpu.mjs',*mode,until=until,seconds=460 if opt.rehearse else 320)
    print('Elapsed seconds',round(time.monotonic()-started,1),flush=True)


if __name__=='__main__':
    main()
