"""Builds the public game from a Snakey Quest work folder. usage: stage.py <work folder>
Run from anywhere; writes into this repo and removes public files the build no longer has."""
import os, re, sys, shutil
R = os.path.abspath(sys.argv[1]); O = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.join(os.path.dirname(O), 'jakey-snakey-studios.github.io', 'studio')
rd = lambda p: open(p, encoding='utf-8').read()
def wr(n, t): open(os.path.join(O, n), 'w', encoding='utf-8', newline='\n').write(t)
# left over from the zombie test version, never loaded by this game
OLD = re.compile(r'assets/chars/(z_\w+|jakey_gb|jakey)\.glb$|assets/tex/(Asphalt022|Concrete036|Bricks105)_|assets/props/(?!sword|arms|hours)')
want = ['src/touch.js', 'src/fx.js', 'src/ground.js']
for d in ('src/gb', 'lib', 'assets'):
    for r, _, fs in os.walk(os.path.join(R, d)):
        want += [os.path.relpath(os.path.join(r, f), R).replace('\\', '/') for f in fs]
want = [f for f in want if not OLD.search(f)]
for d in ('src', 'lib', 'assets'): shutil.rmtree(os.path.join(O, d), ignore_errors=True)
for f in want:
    b = os.path.join(O, f); os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(os.path.join(R, f), b)
p = os.path.join(O, "src/touch.js"); k = rd(p); wr("src/touch.js", re.sub(r" \(Jacob, 24 Dec 2026: [^)]*\)", "", k, count=1))
# page: studio head and shell round the game's own page
t = rd(R + '/index.html'); old = '<link rel="icon" href="data:,">'
head = '<script>' + rd(H + '/jss-fit.js') + '</script><link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="icon" href="icon-192.png"><meta name="description" content="Snakey Quest: a medieval fantasy action adventure. Sword, magic and a giant snake against goblins, trolls and dragonkin.">'
assert t.count(old) == 1 and t.count('</body>') == 1
t = t.replace(old, head).replace('</body>', "<script>window.JSS_CFG={slug:'snakey-quest',title:'#menu.title:not([hidden])',orient:'landscape'}</script>\n" + rd(H + '/jss-shell.html') + '\n</body>')
wr('index.html', t)
# credits: drop the old test version's models and the note to self, say the licence version
c = rd(R + '/CREDITS.md'); drop = ('- "Dumpster"', '- "Red Brick Pile', '- Cars by', '- "Debris Pack', '- Zombie characters (old', 'Before release:')
c = '\n'.join(l for l in c.splitlines() if not l.startswith(drop))
c = c.replace('## Attribution Required (CC BY)', '## Models Under CC BY 4.0\nhttps://creativecommons.org/licenses/by/4.0/ . All were resized, and most were given smaller textures or fewer triangles, for this game.')
c = re.sub(r'\(uid ([0-9a-f]{32})\)', r'(https://sketchfab.com/3d-models/\1)', c).replace('(Sketchfab, CC BY)', '(Sketchfab, CC BY 4.0)').replace("(CC BY):", "(CC BY 4.0):")
wr('CREDITS.md', c + '\n')
print(len(want), 'files', round(sum(os.path.getsize(os.path.join(R, f)) for f in want) / 1e6, 1), 'MB')
