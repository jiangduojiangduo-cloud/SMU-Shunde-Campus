"""blender --background --factory-startup --python game/build_game.py  ->  campus_game.html
Rebuilds the campus from build_campus.py (nothing is saved over the .blend), adds eye-level detail, exports one HTML file."""
import os, re, json, zlib, base64, math, random
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
src = open(os.path.join(ROOT, 'build_campus.py'), encoding='utf-8').read()
def sub(a, b):
    global src
    assert src.count(a) == 1, f'Expected 1 match in build_campus.py for: {a!r}'
    src = src.replace(a, b)
lm_match = re.search(r"for a in \(\(175, 50.*?label\(\*a\)", src, re.S)
assert lm_match is not None, 'LABELS block not found in build_campus.py'
labels = lm_match.group(0)
plinth_marker = '# ---------------------------------------------------------------- plinth'
assert plinth_marker in src, f'Marker not found in build_campus.py: {plinth_marker!r}'
src = src[:src.index(plinth_marker)]
sub("BLOCK = np.zeros(GX.shape, bool);", "BLOCK = np.zeros(GX.shape, bool); SOLID = BLOCK.copy();")
sub("    global BLOCK\n    p = clean(p);", "    global BLOCK, SOLID\n    p = clean(p); SOLID |= inpoly(p);")
sub("# ---------------------------------------------------------------- trees", "BLOCK0 = BLOCK.copy()\n# ---- trees")
__file__ = os.path.join(ROOT, 'build_campus.py')
exec(compile(src, 'build_campus.py', 'exec'), globals()); exec(labels, globals())
random.seed(11)

# ------------------------------------------------ eye-level additions
mat('door', '5A4030'); mat('metal', '5B625F'); mat('lampglass', 'FFC070')
def box(mb, c, L, W, z0, z1, m, ang=0): mb.prism(rect(c, L, W, ang), z0, z1, m)
def door(mb, m, n, wide=3.2):
    ang = math.atan2(-n[0], n[1]); at = lambda d: (m[0]+n[0]*d, m[1]+n[1]*d)
    box(mb, at(.6), wide+1.2, 1.4, 0, 3.4, 'trim', ang); box(mb, at(1.3), wide+2.6, 3.2, 3.4, 3.7, 'slate', ang); box(mb, at(2.3), wide+2.2, 2.6, 0, .2, 'stone', ang)
    u = (-n[1], n[0]); q = lambda s, z: (at(1.34)[0]+u[0]*s, at(1.34)[1]+u[1]*s, z); h = wide/2
    mb.face([q(-h, .2), q(h, .2), q(h, 3.05), q(-h, 3.05)], 'door')
    for s in (-1, 1): p = at(2.6); box(mb, (p[0]+u[0]*s*(h+.9), p[1]+u[1]*s*(h+.9)), .25, .25, .2, 3.4, 'metal', ang)
mb = MB(); ND = 0; DOORP = []
for o in list(COL['03 Buildings'].objects):
    if o.name == '如意坊': continue
    W = []
    names = [m.name for m in o.data.materials]
    for f in o.data.polygons:
        if names[f.material_index] not in ('brick', 'redcol') or len(f.vertices) != 4: continue
        v = [o.data.vertices[i].co for i in f.vertices]; lo = [p for p in v if p.z < .05]
        if len(lo) == 2 and max(p.z for p in v) > 6 and (lo[0]-lo[1]).length > 11: W.append(((lo[0]-lo[1]).length, (lo[0]+lo[1])/2, f.normal.copy()))
    W.sort(key=lambda w: -w[0]); used = []
    for L, m, n in W:
        if len(used) < 2 and all(n.dot(k) < -.9 for k in used): door(mb, m, n); used.append(n); ND += 1; DOORP.append(((m.x, m.y), (n.x, n.y)))
door(mb, (176, -66.6), (0, 1), 5); door(mb, (175.5, 66), (0, 1), 6); door(mb, (176, -4.2), (0, -1), 2.4)
DOORP += [((176, -66.6), (0, 1)), ((175.5, 66), (0, 1))]
def stairs(mb, x, y0, y1, w, H):            # straight flight from y0 (ground) to y1 (top)
    n = math.ceil(H/.23)
    for k in range(n): a = y0+(y1-y0)*k/n; b = y1+math.copysign(1.2, y1-y0); mb.prism(SR(x-w/2, x+w/2, min(a, b), max(a, b)), 0, H*(k+1)/n, 'stone')
stairs(mb, 176, 8-27, 8-18.6, 5.6, 3.3); stairs(mb, 8, -53-16.2, -53-11.3, 4, 2.4)
import bmesh
o = bpy.data.objects['圆殿 Round hall']; bm = bmesh.new(); bm.from_mesh(o.data); wi = [i for i, m in enumerate(o.data.materials) if m.name in ('white', 'trim')]
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in wi and abs(f.calc_center_median().x-176) < 2.9 and f.calc_center_median().y < 8-17], context='FACES'); bm.to_mesh(o.data); bm.free()
fb = WAY[1580045775]                         # ramps on to the long footbridge
for a, b in ((fb[0], fb[1]), (fb[-1], fb[-2])):
    d = math.dist(a, b); e = (a[0]-(b[0]-a[0])/d*8, a[1]-(b[1]-a[1])/d*8); strip(mb, [e, a], 5, 0, 'stone', 1, lambda p, a=a: .9 if math.dist(p, a) < 1 else .02)

# street lamps
ROAD = np.zeros(GX.shape, bool)
for l, w_ in streets: ROAD |= near(l, w_/2+.7)
def cell(M, x, y): i, j = int((y-Y0)/2), int((x-X0)/2); return M[i, j] if 0 <= i < M.shape[0] and 0 <= j < M.shape[1] else True
lamps = []
def lamp(x, y, dx, dy):
    if cell(SOLID, x, y) or cell(ROAD, x, y) or any(math.dist((x, y), q[:2]) < 18 for q in lamps): return
    a = math.atan2(dy, dx); mb.prism(ngon((x, y), .13, 8), 0, 1.3, 'lampblue'); mb.prism(ngon((x, y), .1, 8), 1.3, 6.6, 'white'); box(mb, (x+dx*.8, y+dy*.8), 1.8, .1, 6.5, 6.6, 'white', a)
    box(mb, (x+dx*1.6, y+dy*1.6), .8, .34, 6.38, 6.56, 'metal', a); box(mb, (x+dx*1.6, y+dy*1.6), .6, .24, 6.3, 6.38, 'lampglass', a); lamps.append((x+dx*1.6, y+dy*1.6, 6.3))
for l, w_ in streets:
    acc, side = 12, 1
    for a, b in zip(l, l[1:]):
        L = math.dist(a, b)
        while acc < L:
            u = ((b[0]-a[0])/L, (b[1]-a[1])/L); n = (-u[1]*side, u[0]*side); k = w_/2+1.5
            lamp(a[0]+u[0]*acc+n[0]*k, a[1]+u[1]*acc+n[1]*k, -n[0], -n[1]); acc += 34; side = -side
        acc -= L
for q in ((146, 118), (205, 118), (146, 78), (205, 78), (147, -16), (205, -16), (-16, -112), (-33, -94), (30, 72), (152, 478), (200, 478)): lamp(*q, *((1, 0) if q[0] < 176 else (-1, 0)))
# benches, power line, continuation of roads and land beyond the map edge
for x, s in ((158.5, 1), (192.5, -1)):
    for y in range(160, 400, 24):
        for k in (-.7, .7): box(mb, (x, y+k), .5, .1, 0, .42, 'metal')
        box(mb, (x, y), .55, 1.8, .42, .5, 'door'); box(mb, (x-s*.3, y), .06, 1.8, .6, .95, 'door')
wires = []
pl = [p for p in WAY[930694517] if X0-250 < p[0] < X1+250 and Y0-250 < p[1] < Y1+250]
for x, y in pl:
    for sx in (-1, 1):
        for sy in (-1, 1): strip(mb, [(x+sx*2.6, y+sy*2.6), (x+sx*.3, y+sy*.3)], .5, 0, 'metal', .3, lambda p, x=x: 0.3 if abs(p[0]-x) > 1 else 24)
    for k in range(5): z = 3+k*4; h = 2.6-2.3*z/24; [box(mb, (x, y+s*h), 2*h, .14, z, z+.16, 'metal') or box(mb, (x+s*h, y), .14, 2*h, z, z+.16, 'metal') for s in (-1, 1)]
    box(mb, (x, y), .7, .7, 22, 31, 'metal')
    for z, w_ in ((24, 5.5), (27, 4.5), (30, 3.5)): box(mb, (x, y), w_*2, .3, z, z+.3, 'metal'); 
for l in [pl]:
    for a, b in zip(l, l[1:]):
        for z, w_ in ((24, 5.2), (27, 4.2), (30, 3.2)):
            for s in (-1, 1):
                sag = min(6, math.dist(a, b)*.03); P = lambda t: (a[0]+(b[0]-a[0])*t+s*w_, a[1]+(b[1]-a[1])*t, z-sag*4*t*(1-t)); wires += [c for k in range(12) for q in (P(k/12), P((k+1)/12)) for c in q]
E_ = 900
for p in (SR(X0-E_, X0, Y0, Y1+E_), SR(X1, X1+E_, Y0, Y1+E_), SR(X0, X1, Y1, Y1+E_)): mb.fill(p, -.02, 'field')
mb.fill(SR(X0-E_, X1+E_, Y0-E_, Y0), WATER_Z, 'water')
for wid, l0 in WAY.items():
    h = TAG[wid].get('highway')
    if h not in ('trunk', 'tertiary', 'secondary', 'secondary_link', 'residential', 'unclassified'): continue
    for l in clip_line(l0):
        for a, b in ((l[0], l[1]), (l[-1], l[-2])):
            if min(abs(a[0]-X0), abs(a[0]-X1), abs(a[1]-Y0), abs(a[1]-Y1)) > .5: continue
            d = math.dist(a, b); e = (a[0]+(a[0]-b[0])/d*500, a[1]+(a[1]-b[1])/d*500); z = bridge_z(a) if h == 'trunk' and a[1] < 0 else .3 if h == 'trunk' else .2; strip(mb, [a, e], RW[h], z, 'road', .9 if h == 'trunk' else 0)
exec(compile(open(os.path.join(ROOT, 'game', 'decor.py'), encoding='utf-8').read(), 'decor.py', 'exec'), globals())
mb.obj('Game details', '03 Buildings'); print('DOORS', ND, 'LAMPS', len(lamps), 'PYLONS', len(pl))

# ------------------------------------------------ materials: name -> colour, texture layer, tile size (m)
CON, GRASS, ASPH, BRICK, WIN, LIT, TILE, SLAB, DOOR, WATER, PAINT, DIRT = range(12); HERR, LATT, HEXW, LEAF, BLOK, GLAZ = 29, 30, 31, 32, 33, 27
G = dict(grass=('6B6B47', GRASS, 4), lawn=('70724A', GRASS, 4), field=('77684A', DIRT, 5), soil=('5C4E40', DIRT, 4), bank=('7D786E', CON, 4), road=('54565A', ASPH, 4), path=('8C8473', CON, 3), pave=('8F8D87', SLAB, 4),
         line=('B5B3AA', CON, 4), brick=('A0533C', BRICK, 2), trim=('B0AA9D', CON, 3), glass=('808080', WIN, 0), slate=('3F5078', TILE, 4), ridge=('6B6974', CON, 3), gold=('A3702F', TILE, 4), goldridge=('B98B42', CON, 3),
         redcol=('6F3329', PAINT, 3), flat=('77756E', CON, 4), white=('A8A7A2', CON, 3), stone=('9B978C', SLAB, 4), track=('704038', DIRT, 4), turf=('56663C', GRASS, 4), court_g=('4A6652', CON, 4), court_b=('48607A', CON, 4),
         pool=('4F8088', WATER, 6), blue=('3E5560', PAINT, 3), yellow=('A98C46', PAINT, 3), water=('39464A', WATER, 9), door=('808080', DOOR, 0), metal=('565D5B', PAINT, 2), lampglass=('FFC878', CON, 2), leaf2=('5A6440', GRASS, 3),
         herring=('8E7768', HERR, 3), lattice=('4A5C7C', LATT, 1.2), hexwin=('808080', HEXW, 0), hedge=('55683C', LEAF, 1.6), block=('B09E80', BLOK, 1.6), glazed=('BDBAB0', GLAZ, 1.8), terra=('B4623C', PAINT, 3), steel=('8D9492', CON, 2),
         dark=('2C2F31', CON, 2), green=('2E6A48', PAINT, 3), orange=('B4562C', PAINT, 3), lampred=('8E382A', PAINT, 3), lampblue=('35568C', PAINT, 3), tripod=('3C7A5C', CON, 2), quilt=('A9A79A', CON, 1), quiltb=('7E93A8', CON, 1), edge=('A5A49C', CON, 4),
         lotus=('D88CA8', PAINT, 1), bronze=('6E5A3E', PAINT, 2), cardboard=('9E7D54', CON, 1.2), flagred=('B82820', PAINT, 2))
names = list(G); idx = {k: i for i, k in enumerate(names)}
P, Q, A, I, off = [], [], [], [], 0
for c in ('01 Terrain', '02 Roads', '03 Buildings', '04 Sports'):
    for o in bpy.data.collections[c].objects:
        me = o.data; me.calc_loop_triangles(); nl, npo, nt = len(me.loops), len(me.polygons), len(me.loop_triangles)
        g_ = lambda s, k, n, t: (lambda a: (s.foreach_get(k, a), a)[1])(np.empty(n, t))
        co = g_(me.vertices, 'co', len(me.vertices)*3, 'f4').reshape(-1, 3); lv = g_(me.loops, 'vertex_index', nl, 'i4'); pn = g_(me.polygons, 'normal', npo*3, 'f4').reshape(-1, 3)
        pt = g_(me.polygons, 'loop_total', npo, 'i4'); ps = g_(me.polygons, 'loop_start', npo, 'i4'); pm = g_(me.polygons, 'material_index', npo, 'i4'); tl = g_(me.loop_triangles, 'loops', nt*3, 'i4')
        m = np.array([idx[x.name] for x in me.materials])[pm]; a = np.zeros((nl, 4), 'u1')
        quad = np.nonzero((pt == 4) & ((m == idx['glass']) | (m == idx['door']) | (m == idx['hexwin'])))[0]
        for k, uv in enumerate(((0, 0), (255, 0), (255, 255), (0, 255))): a[ps[quad]+k, 0] = uv[0]; a[ps[quad]+k, 1] = uv[1]
        rnd = np.random.default_rng(len(P)).integers(1, 256, npo); a[:, 2] = np.repeat(rnd, pt)
        P.append(co[lv]); A.append(a); Q.append(np.concatenate([np.round(np.repeat(pn, pt, 0)*127).astype('i1'), np.repeat(m, pt)[:, None].astype('i1')], 1)); I.append(tl+off); off += nl
P, Q, A, I = map(np.concatenate, (P, Q, A, I)); print('TRIS', len(I)//3)
# ------------------------------------------------ light map on the 2 m grid: R contact shade, G lamp light, B grass allowed
wall = np.zeros(GX.shape, 'f4'); tri = P[I].reshape(-1, 3, 3); tn = Q[I[::3], 2]
for t in tri[(np.abs(tn) < 30) & (np.ptp(tri[:, :, 2], 1) > 2.5) & (tri[:, :, 2].min(1) < 1.5)]:
    a, b = t[:, :2][np.argmin(t[:, 0]+t[:, 1]*.01)], t[:, :2][np.argmax(t[:, 0]+t[:, 1]*.01)]
    for s in np.linspace(0, 1, int(math.dist(a, b)/1.5)+2):
        i, j = int((a[1]+(b[1]-a[1])*s-Y0)/2), int((a[0]+(b[0]-a[0])*s-X0)/2)
        if 0 <= i < wall.shape[0] and 0 <= j < wall.shape[1]: wall[i, j] = 1
def blur(a, n):
    for _ in range(n):
        p = np.pad(a, 1, mode='edge'); a = (p[:-2, 1:-1]+p[1:-1, 1:-1]+p[2:, 1:-1])/3
        p = np.pad(a, 1, mode='edge'); a = (p[1:-1, :-2]+p[1:-1, 1:-1]+p[1:-1, 2:])/3
    return a
ao = np.clip(blur(wall, 2)*1.9, 0, 1); lit = np.zeros(GX.shape, 'f4')
for x, y, z in lamps: d2 = (GX-x)**2+(GY-y)**2; lit += np.exp(-d2/75)
grass = ~(BLOCK0 | (GX > XW-9) & (GX < XE+3) & (GY > 5) & (GY < 113) & ((GX < XW-2) | (GY < YN+4))) & ~inpoly(ngon((44, 70), 12, 10))
for x0, x1 in ((103, 115), (121, 131), (136, 147), (207, 217), (223, 232)): grass[(GX > x0-1) & (GX < x1+1) & (GY > 213) & (GY < 393)] = False
LM = np.stack([ao*255, np.clip(lit, 0, 1)*255, grass*255], -1).astype('u1')
# ------------------------------------------------ trees -> crossed sprites
TK = {'tree_round_a': 0, 'tree_round_b': 0, 'tree_tall': 3, 'tree_light': 1, 'tree_conifer': 3, 'tree_blossom': 1}; tr = []
for o in COL['05 Trees'].objects:
    if any(q[0] < o.location.x < q[1] and q[2] < o.location.y < q[3] for q in CLEAR): continue
    k = TK[o.data.name]
    if o.data.name == 'tree_round_b' and random.random() < .22: k = 2
    if o.data.name == 'tree_round_a' and random.random() < .15: k = 1
    tr.append((o.location.x, o.location.y, random.uniform(0, 3.14), o.scale.x*(9.5 if k != 3 else 10.5), k))
tr += [(x, y, random.uniform(0, 3.14), 8.6, 0) for x, y in TROW]
blob, parts = b'', {}
def add(k, a):
    global blob
    blob += b'\0'*(-len(blob) % 4); parts[k] = [len(blob), a.size]; blob += a.tobytes()
add('pos', P.astype('f4')); add('nor', Q); add('aux', A); add('idx', I.astype('u4')); add('tree', np.array(tr, 'f4')); add('lm', LM); add('lamp', np.array(lamps, 'f4')); add('wire', np.array(wires, 'f4'))
meta = dict(parts=parts, names=names, mats=[[*(int(G[k][0][i:i+2], 16)/255 for i in (0, 2, 4)), G[k][1], G[k][2]] for k in names], ext=[X0, X1, Y0, Y1], lm=[LM.shape[1], LM.shape[0]],
            signs=SIGNS, vend=VEND, spots=SPOTS, places=[[z_, e, x, y] for x, y, _, z_, e, _p in LABELS])
inc = lambda n: open(os.path.join(ROOT, 'game', n), encoding='utf-8').read()
h = open(os.path.join(ROOT, 'game', 'game_template.html'), encoding='utf-8').read().replace('/*@INTERIORS@*/', open(os.path.join(ROOT, 'game', 'interiors.js'), encoding='utf-8').read()).replace('/*@OUTDOOR@*/', inc('outdoor.js')).replace('/*@MONSTER@*/', inc('monster.js')).replace('/*@QUEST@*/', inc('quest.js')).replace('/*@MULTI@*/', inc('multi.js')).replace('/*META*/null', json.dumps(meta, ensure_ascii=False)).replace('@@DATA@@', base64.b64encode(zlib.compress(blob, 9)).decode())
out = os.path.join(ROOT, 'campus_game.html'); open(out, 'w', encoding='utf-8').write(h); print('GAME', round(len(blob)/1e6, 1), 'MB raw ->', round(os.path.getsize(out)/1e6, 1), 'MB html, trees', len(tr))
