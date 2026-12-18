#!/usr/bin/env python3
"""Rebuild the standalone game from editable HTML, CSS, JS and asset JSON."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'dist' / 'AI-Musume-Brawl-Arenas-v4.2.html'
PATTERN = re.compile(rb'@@FILE:([a-z0-9_./-]+)@@')

def expand(path, stack=()):
    if path in stack:
        raise ValueError(f'recursive source include: {path}')
    data = path.read_bytes()
    return PATTERN.sub(lambda m: expand(ROOT / m[1].decode('ascii'), stack + (path,)), data)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--check', action='store_true', help='verify against the checked-in release without writing it')
    a = p.parse_args()
    result = expand(ROOT / 'source' / 'index.template.html')
    if a.check:
        if result != OUTPUT.read_bytes():
            raise SystemExit('mismatch: rebuild with python3 tools/build.py')
        print('Release matches the editable sources byte for byte.')
    else:
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_bytes(result)
        print(OUTPUT.name)
if __name__ == '__main__':
    main()
