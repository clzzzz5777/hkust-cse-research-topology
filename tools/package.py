"""Bundle the live static source into a single offline page and a self-contained ZIP."""
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve()
SITE = HERE.parents[2] / 'dist'
REPOSITORY = (SITE / 'layers' / 'index.html').is_file()
APP = SITE / 'layers' if REPOSITORY else HERE.parents[1]
OUT = SITE / 'downloads' if REPOSITORY else APP / 'downloads'
OUT.mkdir(exist_ok=True)

def inline_css(match):
    path = APP / match[1]
    return '<style>\n' + path.read_text() + '\n</style>'

def inline_js(match):
    path = APP / match[1]
    code = path.read_text().replace('</script', '<\\/script')
    return '<script>\n' + code + '\n</script>'

html = (APP / 'index.html').read_text()
html = re.sub(r'<link\b[^>]*href="([^"?]+\.css)(?:\?[^"]*)?"[^>]*>', inline_css, html)
html = re.sub(r'<script src="([^"?]+\.js)(?:\?[^"]*)?"></script>', inline_js, html)
single = OUT / 'HKUST-CSE-3D.html'
single.write_text(html)
with ZipFile(OUT / 'HKUST-CSE-3D.zip', 'w', compression=ZIP_DEFLATED, compresslevel=7) as archive:
    for pattern in ['index.html', '*.css', '*.js', 'README.md', 'START.txt', 'QA.txt', 'data/*.json', 'screenshots/*.png']:
        for file in sorted(APP.glob(pattern)):
            archive.write(file, str(file.relative_to(APP)))
    for name in ['build_layers.py', 'package.py']:
        archive.write(HERE.with_name(name), 'tools/' + name)
    archive.write(single, 'HKUST-CSE-3D.html')
print(single, OUT / 'HKUST-CSE-3D.zip', sep='\n')
