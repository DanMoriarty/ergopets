# One self-contained HTML file of the website, for looking at it without hosting.
#   node tools/build_site.mjs && python3 tools/bundle_preview.py [out.html]
import base64, pathlib, re, sys

D = pathlib.Path(__file__).resolve().parent.parent / 'dist-site'
uri = lambda f: f"data:image/{f.suffix[1:]};base64," + base64.b64encode(f.read_bytes()).decode()
plain = lambda f: re.sub(r'^export ', '', re.sub(r'^import .*\n', '', (D / f).read_text(), flags=re.M), flags=re.M)

js = '\n'.join(plain(f) for f in ['lib/engine/yard.js', 'lib/render/sprites.js', 'critters.js', 'site.js'])
js = js.replace("await (await fetch('lib/assets/pets.json')).json()", (D / 'lib/assets/pets.json').read_text())
media = {f.name: uri(f) for f in (D / 'media').iterdir()}
js = ('const MEDIA = {' + ','.join(f"'media/{n}':'{u}'" for n, u in media.items()) + '};\n'
      + js.replace('`media/${name}.png`', 'MEDIA[`media/${name}.png`]').replace('`media/${name}.webp`', 'MEDIA[`media/${name}.webp`]'))
css = (D / 'site.css').read_text()
for n in ['day', 'night']:
    css = css.replace(f'lib/assets/scene-{n}.png', uri(D / f'lib/assets/scene-{n}.png'))
html = (D / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="site.css">', f'<style>\n{css}</style>')
html = html.replace('<script type="module" src="site.js"></script>', f'<script type="module">\n{js}</script>')
for n, u in media.items():
    html = html.replace(f'"media/{n}"', f'"{u}"')
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else D / 'preview.html')
out.write_text(html)
print(out, out.stat().st_size)
