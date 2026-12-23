"""Build the portable download from a strict allowlist. No user inputs or local state."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
files=[Path('portable.js'),Path('greeting.js')]
files+=sorted(p for p in Path('agents/kit').rglob('*') if p.is_file() and not p.is_symlink() and
              (p.suffix in {'.js','.mjs','.md'} or p.name in {'package.json','LICENSE'}))
assert Path('agents/kit/SKILL.md') in files
with ZipFile('dist/agents/christmas.zip','w') as z:
    for p in files:
        z.writestr(ZipInfo('christmas/'+p.as_posix()),p.read_bytes(),compress_type=ZIP_DEFLATED)
    z.writestr(ZipInfo('christmas/package.json'),'{"private":true,"type":"module"}')
