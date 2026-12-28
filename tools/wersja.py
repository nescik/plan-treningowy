"""Wpisuje do sw.js listę plików apki i wersję policzoną z ich zawartości."""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
files = ['index.html', 'manifest.webmanifest', 'vendor/firebase.js']
for pattern in ('css/*.css', 'js/*.js', 'icons/*.png', 'fonts/*.woff2'):
    files += sorted(p.relative_to(root).as_posix() for p in root.glob(pattern))
digest = hashlib.sha256()
for f in files:
    digest.update(f.encode() + (root / f).read_bytes())
names = ['./' if f == 'index.html' else f for f in files]
sw = root / 'sw.js'
text = sw.read_text()
text = re.sub(r"const VERSION = '.*?';", f"const VERSION = '{digest.hexdigest()[:12]}';", text)
text = re.sub(r"const FILES = \[.*?\];", "const FILES = [\n  " + ",\n  ".join(f"'{n}'" for n in names) + "\n];", text, flags=re.S)
sw.write_text(text)
print('Wersja', digest.hexdigest()[:12], '-', len(files), 'plików')
