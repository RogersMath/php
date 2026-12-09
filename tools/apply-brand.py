#!/usr/bin/env python3
"""Make a branded build: copy the open game, then lay a brand pack over it.

    python3 tools/apply-brand.py <brand-pack-dir> <out-dir> [name]

A brand pack folder holds brand.js (it calls PC.brand({...})) and an art/ folder. The pack's art goes to
<out-dir>/brand/<name>/ and its brand.js replaces data/brand.js. Brand packs stay out of this repository,
since a college's name, mascot and logos are not covered by the project's open licenses."""
import shutil, sys
from pathlib import Path

src = Path(__file__).resolve().parent.parent
pack, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
name = sys.argv[3] if len(sys.argv) > 3 else pack.name.replace('brand-', '')
if out.exists():
    shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns('.git', 'tests', 'tools', '*.md', 'LICENSE*', '.gitignore', '.nojekyll'))
shutil.copytree(pack / 'art', out / 'brand' / name)
shutil.copy(pack / 'brand.js', out / 'data' / 'brand.js')
print('branded build:', out)
