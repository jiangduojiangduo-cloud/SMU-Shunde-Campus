"""Rebuild campus_game.html from game_template.html using the map data already inside it (no Blender needed)."""
import os, re
H = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(H, '..', 'campus_game.html'); old = open(out, encoding='utf-8').read()
meta = re.search(r'^const META=(\{.*?\}),\$=s=>', old, re.M).group(1); data = re.search(r'<script id="data" type="text/plain">(.*?)</script>', old, re.S).group(1)
new = open(os.path.join(H, 'game_template.html'), encoding='utf-8').read().replace('/*@INTERIORS@*/', open(os.path.join(H, 'interiors.js'), encoding='utf-8').read()).replace('/*@OUTDOOR@*/', open(os.path.join(H, 'outdoor.js'), encoding='utf-8').read()).replace('/*@MONSTER@*/', open(os.path.join(H, 'monster.js'), encoding='utf-8').read()).replace('/*@QUEST@*/', open(os.path.join(H, 'quest.js'), encoding='utf-8').read()).replace('/*@MULTI@*/', open(os.path.join(H, 'multi.js'), encoding='utf-8').read()).replace('/*@HAND@*/', open(os.path.join(H, 'hand.js'), encoding='utf-8').read()).replace('/*META*/null', meta).replace('@@DATA@@', data)
open(out, 'w', encoding='utf-8').write(new); print('repacked', len(new)//1000, 'kB')
