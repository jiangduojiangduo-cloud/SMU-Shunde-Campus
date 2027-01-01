"""3D map of Southern Medical University, Shunde Campus.
Run: blender --background --factory-startup --python build_campus.py
Positions/footprints: (c) OpenStreetMap contributors, ODbL.
Heights, facades and roof forms are estimates (only one height is in OSM). Units: metres, +Y north.
"""
import bpy, json, math, random, os
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

HERE = os.path.dirname(os.path.abspath(__file__))
random.seed(7)
LON0, LAT0, KX, KY = 113.222, 22.789, 102630, 110750
X0, X1, Y0, Y1 = -560, 760, -535, 556          # map extent
WATER_Z = -0.9

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

# ---------------------------------------------------------------- data
EL = json.load(open(os.path.join(HERE, 'data', 'osm_campus.json'), encoding='utf-8'))['elements']
XY = lambda g: [((p['lon']-LON0)*KX, (p['lat']-LAT0)*KY) for p in g]
WAY = {e['id']: XY(e['geometry']) for e in EL if e['type'] == 'way'}
TAG = {e['id']: e.get('tags', {}) for e in EL}
REL = {e['id']: e for e in EL if e['type'] == 'relation'}

def rings(rid, role='outer'):
    segs = [XY(m['geometry']) for m in REL[rid]['members'] if m['role'] == role and m.get('geometry')]
    out = []
    while segs:
        r = segs.pop(0)
        while math.dist(r[0], r[-1]) > .5:
            for i, s in enumerate(segs):
                if math.dist(s[0], r[-1]) < .5: r += segs.pop(i)[1:]; break
                if math.dist(s[-1], r[-1]) < .5: r += segs.pop(i)[::-1][1:]; break
            else: break
        out.append(r)
    return out

def clip_poly(p, x0=X0, x1=X1, y0=Y0, y1=Y1):
    for ax, lim, sgn in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        q = []
        for a, b in zip(p, p[1:]+p[:1]):
            ia, ib = sgn*(a[ax]-lim) >= 0, sgn*(b[ax]-lim) >= 0
            if ia: q.append(a)
            if ia != ib:
                t = (lim-a[ax])/(b[ax]-a[ax]); q.append((a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])))
        p = q
        if not p: return []
    return p

def clip_line(p):
    out, cur = [], []
    for a, b in zip(p, p[1:]):
        t0, t1, ok = 0., 1., True
        for ax, lo, hi in ((0, X0, X1), (1, Y0, Y1)):
            d = b[ax]-a[ax]
            if abs(d) < 1e-9:
                if not lo <= a[ax] <= hi: ok = False
                continue
            u, v = sorted(((lo-a[ax])/d, (hi-a[ax])/d)); t0, t1 = max(t0, u), min(t1, v)
        if not ok or t0 >= t1:
            if len(cur) > 1: out.append(cur)
            cur = []; continue
        P = lambda t: (a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]))
        if not cur: cur = [P(t0)]
        cur.append(P(t1))
        if t1 < 1: out.append(cur); cur = []
    if len(cur) > 1: out.append(cur)
    return out

def clean(p):
    q = []
    for a in p:
        if not q or math.dist(a, q[-1]) > .05: q.append(a)
    if len(q) > 1 and math.dist(q[0], q[-1]) < .05: q.pop()
    return q
def area(p): return .5*sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))
def ccw(p): p = clean(p); return p if area(p) > 0 else p[::-1]
def px(x, y): return (-718.4+1.1865*x, 531.6-1.1816*(y-4))   # reference-view pixel -> metres

# ---------------------------------------------------------------- materials
def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
MAT = {}
def mat(name, col, rough=.8, noise=None, scale=.03, metal=0, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.diffuse_color = srgb(col)
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = srgb(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = srgb(col); b.inputs['Emission Strength'].default_value = emit
    if noise:
        g = nt.nodes.new('ShaderNodeNewGeometry'); n = nt.nodes.new('ShaderNodeTexNoise'); r = nt.nodes.new('ShaderNodeValToRGB')
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
        r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
        r.color_ramp.elements[0].color = srgb(col); r.color_ramp.elements[1].color = srgb(noise)
        nt.links.new(g.outputs['Position'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0])
        nt.links.new(r.outputs[0], b.inputs['Base Color'])
    MAT[name] = m
    return m
mat('grass', '6F8F4A', .95, '8A9E58', .012); mat('lawn', '7FA650', .95, '8FB25C', .05)
mat('field', '9A8B5C', .95, '7F8F50', .02); mat('soil', '6B5744', .95); mat('bank', 'B5AC9A', .9)
mat('road', '55585C', .85); mat('path', 'C9BBA0', .9); mat('pave', 'CFCBC1', .85); mat('line', 'F2F0E8', .7)
mat('brick', 'A9543F', .85, 'B5614A', .3); mat('trim', 'E9E2D4', .7); mat('glass', '2B3946', .2)
mat('slate', '3F3D4C', .5, '4A4658', .15); mat('ridge', '77747F', .5)
mat('gold', 'E08A1E', .35, 'D67C16', .2); mat('goldridge', 'F2B544', .35); mat('redcol', '9C2F22', .6)
mat('flat', 'A5A198', .9); mat('white', 'F4F3EF', .5); mat('stone', 'DAD5C8', .75)
mat('track', 'A8432F', .9); mat('turf', '4E8A3E', .9); mat('court_g', '3E8A58', .8); mat('court_b', '3E6FAE', .8)
mat('pool', '3FB4C4', .08); mat('blue', '2F62B5', .6); mat('yellow', 'E3B93A', .6)
mat('plinth', '2A2D33', .6); mat('text', 'F1E9D6', .6); mat('labeltxt', '1D2430', .6); mat('labelbg', 'FFFDF6', .6, emit=.35)
mat('leaf1', '4C7A35', .9); mat('leaf2', '5F8C3C', .9); mat('leaf3', '3B6632', .9); mat('leaf4', '8FA03F', .9)
mat('pink', 'D98AB0', .9); mat('trunk', '6A5038', .95)
w = mat('water', '1F4238', .06)
nt = w.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .35
g = nt.nodes.new('ShaderNodeNewGeometry'); bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12
nt.links.new(g.outputs['Position'], n.inputs['Vector']); nt.links.new(n.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])

# ---------------------------------------------------------------- collections + mesh builder
COL = {}
def coll(name):
    if name not in COL:
        COL[name] = bpy.data.collections.new(name); scene.collection.children.link(COL[name])
    return COL[name]

class MB:
    def __init__(s): s.v, s.f, s.m, s.mats = [], [], [], []
    def face(s, pts, m):
        if m not in s.mats: s.mats.append(m)
        i = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i, i+len(pts)))); s.m.append(s.mats.index(m))
    def fill(s, poly, z, m, holes=()):
        loops = [[Vector((*p, 0)) for p in clean(r)] for r in (poly, *holes)]
        flat = [p for l in loops for p in l]
        for t in tessellate_polygon(loops):
            a = [flat[i] for i in t]
            if (a[1]-a[0]).cross(a[2]-a[0]).z < 0: a.reverse()
            s.face([(p.x, p.y, z) for p in a], m)
    def sides(s, poly, z0, z1, m):
        for a, b in zip(poly, poly[1:]+poly[:1]): s.face([(*a, z0), (*b, z0), (*b, z1), (*a, z1)], m)
    def prism(s, poly, z0, z1, m, top=None):
        poly = ccw(poly); s.sides(poly, z0, z1, m); s.fill(poly, z1, top or m)
    def obj(s, name, col, weld=False):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        for m in s.mats: me.materials.append(MAT[m])
        me.polygons.foreach_set('material_index', s.m); me.update()
        o = bpy.data.objects.new(name, me); coll(col).objects.link(o); return o

def rect(c, L, W, ang=0):
    u = (math.cos(ang), math.sin(ang)); v = (-u[1], u[0])
    return [(c[0]+a*L/2*u[0]+b*W/2*v[0], c[1]+a*L/2*u[1]+b*W/2*v[1]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def fit_rect(p):
    p = ccw(p); a, b = max(zip(p, p[1:]+p[:1]), key=lambda e: math.dist(*e)); ang = math.atan2(b[1]-a[1], b[0]-a[0])
    c, s = math.cos(ang), math.sin(ang)
    U = [x*c+y*s for x, y in p]; V = [-x*s+y*c for x, y in p]
    uc, vc = (min(U)+max(U))/2, (min(V)+max(V))/2
    while ang > math.pi/2: ang -= math.pi
    while ang <= -math.pi/2: ang += math.pi
    return (uc*c-vc*s, uc*s+vc*c), max(U)-min(U), max(V)-min(V), ang
def inset(poly, d):          # convex, ccw; d>0 shrinks
    out, n = [], len(poly)
    for i in range(n):
        a, b, c = Vector(poly[i-1]), Vector(poly[i]), Vector(poly[(i+1) % n])
        e, f = (b-a).normalized(), (c-b).normalized(); n1, n2 = Vector((-e.y, e.x)), Vector((-f.y, f.x))
        k = (n1+n2)/(1+n1.dot(n2)); out.append(tuple(b+k*d))
    return out
def ngon(c, r, n, rot=0): return [(c[0]+r*math.cos(rot+2*math.pi*i/n), c[1]+r*math.sin(rot+2*math.pi*i/n)) for i in range(n)]

def roof(mb, outer, inner, z, rise, m='slate', rm='ridge', lift=.9, rw=.45, eave=True):
    """Concave Chinese roof surface between two matching corner loops, with upturned eave corners."""
    n, K, S = len(outer), 8, 4
    def P(i, t, s):
        a, b = outer[i], outer[(i+1) % n]; c, d = inner[i], inner[(i+1) % n]
        o = (a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])); q = (c[0]+t*(d[0]-c[0]), c[1]+t*(d[1]-c[1]))
        return (o[0]+s*(q[0]-o[0]), o[1]+s*(q[1]-o[1]), z+rise*s**1.35+lift*(1-s)**2*abs(2*t-1)**5)
    for i in range(n):
        for k in range(K):
            t0, t1 = k/K, (k+1)/K
            for j in range(S): mb.face([P(i, t0, j/S), P(i, t1, j/S), P(i, t1, (j+1)/S), P(i, t0, (j+1)/S)], m)
            if eave:
                a, b = P(i, t0, 0), P(i, t1, 0)
                mb.face([(a[0], a[1], a[2]-.45), (b[0], b[1], b[2]-.45), b, a], rm or 'trim')
        if rm:
            pts = [Vector(P(i, 0, j/S)) for j in range(S+1)]
            for a, b in zip(pts, pts[1:]):
                d = Vector((b.x-a.x, b.y-a.y, 0))
                if d.length < 1e-3: continue
                h = Vector((-d.y, d.x, 0)).normalized()*rw; up = Vector((0, 0, rw*1.3))
                mb.face([a-h, b-h, b-h+up, a-h+up], rm); mb.face([b+h, a+h, a+h+up, b+h+up], rm); mb.face([a-h+up, b-h+up, b+h+up, a+h+up], rm)
    if eave: mb.fill(outer, z-.45, 'trim'); 

def facade(mb, poly, z0, z1, floors, wm='brick', win=2.0, step=3.8, bands=True, glass='glass'):
    poly = ccw(poly); mb.sides(poly, z0, z1, wm); H = (z1-z0)/floors
    for a, b in zip(poly, poly[1:]+poly[:1]):
        L = math.dist(a, b)
        if L < 3: continue
        u = ((b[0]-a[0])/L, (b[1]-a[1])/L); nn = (u[1], -u[0])
        q = lambda s, z, o: (a[0]+u[0]*s+nn[0]*o, a[1]+u[1]*s+nn[1]*o, z)
        N = max(1, int((L-1.2)/step)); g = L/N
        for f in range(floors):
            zb = z0+f*H
            if bands: mb.face([q(0, zb, .1), q(L, zb, .1), q(L, zb+.45, .1), q(0, zb+.45, .1)], 'trim')
            for k in range(N):
                s = (k+.5)*g
                mb.face([q(s-win/2, zb+H*.32, .07), q(s+win/2, zb+H*.32, .07), q(s+win/2, zb+H*.82, .07), q(s-win/2, zb+H*.82, .07)], glass)

def hall(mb, p, h, floors, m='slate', rm='ridge', over=1.8, slope=.30, rise=None, flat=True, z0=0, dormers=0, **k):
    """Rect building with the campus' typical roof: tiled skirt round a sunken flat terrace, or a full hip."""
    c, L, W, ang = fit_rect(p); p = rect(c, L, W, ang)
    facade(mb, p, z0, z0+h, floors, **k); o = inset(p, -over); z = z0+h
    if flat:
        d = W*slope+over; r = rise or W*.26; i = inset(o, d); roof(mb, o, i, z, r, m, rm)
        i = ccw(i); mb.sides(i[::-1], z+r-1.8, z+r, 'trim'); mb.fill(i, z+r-1.8, 'flat')
        for s in (-1, 1):
            for j in range(dormers):
                t = (j+.5)/dormers-.5; u = (math.cos(ang), math.sin(ang)); v = (-u[1]*s, u[0]*s)
                q = (c[0]+u[0]*t*(L-W*.6)+v[0]*(W/2-d*.35), c[1]+u[1]*t*(L-W*.6)+v[1]*(W/2-d*.35))
                r2 = rect(q, 3.2, 4, ang); mb.prism(r2, z, z+r*.62, 'trim', m); oo = inset(ccw(r2), -.5); roof(mb, oo, inset(oo, 2.0), z+r*.62, 1.3, m, None, lift=.2)
    else:
        i = inset(o, (W/2+over)-.2); roof(mb, o, i, z, rise or W*.38, m, rm); zt = z+(rise or W*.38); mb.prism(i, zt-.3, zt+.8, rm)

def court(mb, outer, w, h, floors, m='slate', rm='ridge', towers=True):
    """Courtyard building with ridge roof all round and corner pavilions."""
    outer = ccw(outer); inner = inset(outer, w)
    facade(mb, outer, 0, h, floors); facade(mb, inner[::-1], 0, h, floors)
    facade_in = inner
    mid = inset(outer, w/2); roof(mb, inset(outer, -1.5), mid, h, w*.36, m, rm); roof(mb, inset(outer, w+1.2), mid, h, w*.36, m, None, lift=0, eave=False)
    mb.fill(inner, .12, 'pave')
    if towers:
        ang = math.atan2(outer[1][1]-outer[0][1], outer[1][0]-outer[0][0])
        for q in inset(outer, w/2): hall(mb, rect(q, w*1.05, w*1.05, ang), h+3.5, floors, m, rm, flat=False, rise=w*.42)

def strip(mb, line, w, z, m, thick=0, zf=None):
    line = clean(line) if math.dist(line[0], line[-1]) > .5 else clean(line)+[line[0]]
    if len(line) < 2: return
    L, R = [], []
    for i, p in enumerate(line):
        a = Vector(line[max(i-1, 0)]); b = Vector(p); c = Vector(line[min(i+1, len(line)-1)])
        e = (b-a) if i else (c-b); f = (c-b) if i < len(line)-1 else (b-a); e.normalize(); f.normalize()
        n1, n2 = Vector((-e.y, e.x)), Vector((-f.y, f.x)); k = (n1+n2)/max(1+n1.dot(n2), .5)*w/2
        zz = zf(p) if zf else z; L.append((*(b+k), zz)); R.append((*(b-k), zz))
    dn = lambda p: (p[0], p[1], p[2]-thick)
    for i in range(len(line)-1):
        mb.face([R[i], R[i+1], L[i+1], L[i]], m)
        if thick:
            mb.face([dn(R[i]), dn(R[i+1]), R[i+1], R[i]], 'trim'); mb.face([L[i], L[i+1], dn(L[i+1]), dn(L[i])], 'trim')
    return L, R
def densify(l, d=12):
    o = [l[0]]
    for a, b in zip(l, l[1:]):
        n = max(1, int(math.dist(a, b)/d)); o += [(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n) for k in range(1, n+1)]
    return o

# ---------------------------------------------------------------- terrain + water
river = clip_poly(rings(65569)[0]); lakes = rings(22069852)
WATERS = {'River 容桂水道': river, **{f'Lake 景湖 {i+1}': l for i, l in enumerate(lakes)}, 'Wetland pond': WAY[1580069573]}
R4 = lambda a, b, c, d: [px(a, b), px(c, b), px(c, d), px(a, d)]
extra = [[px(127, 290), px(192, 279), px(198, 325), px(135, 332)], [px(133, 205), px(203, 190), px(207, 262), px(133, 283)],
         R4(1083, 658, 1122, 722), R4(1133, 655, 1168, 722), [px(1072, 740), px(1170, 738), px(1168, 810), px(1074, 805)],
         [px(300, 716), px(335, 712), px(338, 742), px(305, 752)], [px(352, 718), px(392, 708), px(402, 728), px(362, 738)]]
for i, p in enumerate(extra): WATERS[f'Pond {i+1}'] = clip_poly(p, X0+3, X1-3, Y0+3, Y1-3)
mb = MB(); mb.prism([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], -5, 0, 'soil'); mb.fill([(X0, Y1), (X1, Y1), (X1, Y0), (X0, Y0)], -5, 'soil')
g = mb.obj('Ground', '01 Terrain')
import bmesh
def weld(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
weld(g)
cut = []
for k, p in WATERS.items():
    p = ccw(p); e = p
    if k.startswith('River'): e = [(x if X0+1 < x < X1-1 else x+(5 if x > 0 else -5), y if y > Y0+1 else y-5) for x, y in p]
    mb = MB(); mb.prism(e, -2.2, 2, 'bank'); mb.fill(e, -2.2, 'bank'); o = mb.obj('cut', '01 Terrain'); weld(o); cut.append(o)
    md = g.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.object = o
    mb = MB(); mb.prism(p, -2.2, WATER_Z, 'water'); mb.obj(k, '01 Terrain')
me = bpy.data.meshes.new_from_object(g.evaluated_get(bpy.context.evaluated_depsgraph_get())); g.modifiers.clear(); g.data = me
for o in cut: bpy.data.objects.remove(o)
me.materials.clear(); [me.materials.append(MAT[m]) for m in ('grass', 'bank', 'soil')]
for f in me.polygons:
    zc = [me.vertices[v].co for v in f.vertices]; edge = any(all(abs(c[a]-l) < .05 for c in zc) for a, l in ((0, X0), (0, X1), (1, Y0), (1, Y1)))
    f.material_index = 0 if f.normal.z > .9 and f.center.z > -.1 else 2 if edge or f.normal.z < -.9 else 1
mb = MB()
for i in (1580069574, 1580069575, 1580069576): mb.prism(WAY[i], -2.2, 0, 'bank', 'grass')
ISLE = [(415, 338), (450, 340), (476, 312), (478, 281), (462, 256), (440, 268), (406, 294), (397, 311)]     # from imagery
mb.prism(ISLE, -2.2, 0, 'bank', 'grass'); mb.obj('Pond islets', '01 Terrain')
print('GROUND faces', len(me.polygons), 'top area', round(sum(f.area for f in me.polygons if f.material_index == 0)))

# ---------------------------------------------------------------- occupancy grid used to place trees
GX, GY = np.meshgrid(np.arange(X0, X1, 2.)+1, np.arange(Y0, Y1, 2.)+1); BLOCK = np.zeros(GX.shape, bool); DENS = np.full(GX.shape, .10)
def inpoly(p):
    r = np.zeros(GX.shape, bool)
    for a, b in zip(p, p[1:]+p[:1]):
        if a[1] == b[1]: continue
        r ^= ((a[1] > GY) != (b[1] > GY)) & (GX < (b[0]-a[0])*(GY-a[1])/(b[1]-a[1])+a[0])
    return r
def near(line, d):
    r = np.zeros(GX.shape, bool)
    for a, b in zip(line, line[1:]):
        dx, dy = b[0]-a[0], b[1]-a[1]; q = dx*dx+dy*dy
        if q < 1e-6: continue
        t = np.clip(((GX-a[0])*dx+(GY-a[1])*dy)/q, 0, 1); r |= (GX-a[0]-t*dx)**2+(GY-a[1]-t*dy)**2 < d*d
    return r
def block(p, d=3.5):
    global BLOCK
    p = clean(p); BLOCK |= inpoly(p) | near(p+p[:1], d)
DENS[inpoly(clean(WAY[202121397]))] = .42
for p in WATERS.values(): block(p, 2.5)
BLOCK[inpoly(ISLE) & ~near(ISLE+ISLE[:1], 2.5)] = False; DENS[inpoly(ISLE)] = .95

# ---------------------------------------------------------------- land patches
mb = MB(); Z = .05
def patch(p, m, z=.05, d=None, col=None):
    q = clip_poly(clean(p)); mb.fill(ccw(q), z, m)
    if d is not None: DENS[inpoly(q)] = d
SR = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
for i in (1580088787, 1580088788): patch(WAY[i], 'lawn', .05, .035)
patch(WAY[1580069537], 'lawn', .05, .12); patch([px(75, 380), px(215, 380), px(212, 655), px(95, 600)], 'field', .05, .05)
patch(SR(152, 199, 137, 403), 'lawn', .05, 0); patch(WAY[1580069577], 'lawn', .06, .95)
for i in (1580093446,): DENS[inpoly(clean(WAY[i]))] = .9
patch([px(1115, 420), px(1250, 420), px(1250, 640), px(1095, 640)], 'field', .05, .04)
patch([px(1140, 200), px(1250, 60), px(1250, 400), px(1128, 390)], 'field', .05, .05)
patch([px(133, 95), px(215, 75), px(215, 170), px(133, 180)], 'field', .05, .10)
DENS[(GY < -300) & (GY < -330-.12*np.abs(GX+0))] = .75
# paving seen in the north garden and lakeside squares
for x0, x1 in ((103, 115), (121, 131), (136, 147), (207, 217), (223, 232)): patch(SR(x0, x1, 214, 392), 'pave', .10, 0)
for y in (262, 298, 335): patch(SR(-92, 101, y-1.5, y+1.5), 'path', .10); patch(SR(234, 350, y-1.5, y+1.5), 'path', .10)
patch(WAY[1580039825], 'pave', .12, 0); patch(SR(143, 214, -21, 32), 'pave', .10, 0); patch(SR(166, 187, -66, -20), 'pave', .11, 0)
patch(SR(150, 202, 462, 497), 'pave', .10, 0); patch(ngon((-16.5, -94), 15, 8, math.pi/8), 'stone', .12, 0); patch(ngon((44, 70), 11, 10), 'path', .1, 0)
block(SR(143, 214, -66, 130), 0); block(ngon((-16.5, -94), 15, 8), 1); block(SR(150, 202, 405, 510), 0)
for i in range(3): r = ngon((-16.5, -94), 12-4*i, 8, math.pi/8); strip(mb, r+r[:1], .6, .16, 'flat')
for y in range(150, 400, 48): patch(ngon((175.5, y), 7, 20), 'leaf2', .12); strip(mb, ngon((175.5, y), 9.5, 24)+[(185, y)], 1.4, .13, 'path')
mb.obj('Lawns, gardens and squares', '01 Terrain')

# Campus boundary. The western parcel extends beyond the cropped playable terrain.
PERIMETER = clip_poly(clean(WAY[202121397]), x0=X0+18)
# The straight southeast survey segment cuts through the elevated highway.
# Follow the campus side of the curved service road, clear of the carriageway and piers.
corner = min(range(len(PERIMETER)), key=lambda i: PERIMETER[i][1])
service_edge = [(x-6, y) for x, y in reversed(WAY[432567456]) if -480 < y < 20]
PERIMETER[corner:corner+1] = [(service_edge[0][0]-5, PERIMETER[corner][1]), *service_edge]
PERIMETER.append(PERIMETER[0])
BLOCK |= near(PERIMETER, 2.2)

def perimeter_wall():
    wall = MB()
    for a, b in zip(PERIMETER, PERIMETER[1:]):
        length = math.dist(a, b)
        angle = math.atan2(b[1]-a[1], b[0]-a[0])
        ux, uy = math.cos(angle), math.sin(angle)
        def point(d):
            return a[0]+ux*d, a[1]+uy*d
        def course(start, end, width, bottom, top, material):
            wall.prism(rect(point((start+end)/2), end-start, width, angle), bottom, top, material)
        def pillar(d, gate=False):
            size, height = (1.05, 3.55) if gate else (.69, 2.96)
            for w, lo, hi, m in ((size+.14, -.2, .66, 'stone'), (size, .66, height, 'brick'),
                                 (size+.09, height, height+.13, 'white'),
                                 (size+.21, height+.13, height+.26, 'slate')):
                course(d-w/2, d+w/2, w, lo, hi, m)
        # A closed ornamental grille behind the arrival plaza keeps the gate approach open.
        gate = min(a[1], b[1]) > 490 and min(a[0], b[0]) < 175 < max(a[0], b[0])
        spans = [(0, length)]
        if gate:
            mid = (175.5-a[0])/ux
            left, right = mid-12, mid+12
            spans = [(0, left), (right, length)]
            for d in (left, right):
                pillar(d, True)
            for z in (.45, 2.4, 2.76):
                course(left, right, .18, z, z+.14, 'slate')
            for i in range(-46, 47):
                d = mid+i*.25
                course(d-.04, d+.04, .10, .28, 3.12-.009*abs(i), 'blue')
        for start, end in spans:
            bays = math.ceil((end-start)/8)
            for i in range(bays):
                d = start+(end-start)*i/bays
                if not i and start > 0: continue
                pillar(d)
            # Split long runs so the collision grid only indexes nearby faces.
            chunks = math.ceil((end-start)/32)
            for i in range(chunks):
                x, y = (start+(end-start)*k/chunks for k in (i, i+1))
                for w, lo, hi, m in ((.51, -1.5, .58, 'stone'), (.37, .58, 2.45, 'white'),
                                     (.41, 2.45, 2.62, 'brick'), (.56, 2.62, 2.77, 'slate')):
                    course(x, y, w, lo, hi, m)
    wall.obj('Campus boundary · 校园围墙', '02 Roads')

perimeter_wall()

# Bridges share the exact deck cross sections with the parapets, including at bends.
def campus_bridge(mesh, wid, line, width):
    road = width > 4
    boardwalk = wid == 1580069565
    main, spur = wid == 1580076555, wid == 1580076556
    width = 5 if wid == 1580045775 else 4.8 if boardwalk else width+1
    line = clean(line)
    if len(line) < 2: return
    if main:
        # Leave room to turn beside the end rail at the overlook past the spur.
        a, b = line[-2:]
        line[-1] = tuple(y+(y-x)/math.dist(a, b) for x, y in zip(a, b))
    line = densify(line, 2.7)
    distances = [0.]
    for a, b in zip(line, line[1:]):
        distances.append(distances[-1]+math.dist(a, b))
    total = distances[-1]
    # Low, level abutments are walkable from either bank. Keep the wetland T junction flat.
    rise = 0 if main or spur or boardwalk else min(.68 if not road else 1.0, total*.032)
    heights = {p: (.26 if spur else .28)+rise*math.sin(math.pi*d/total)**2
               for p, d in zip(line, distances)}
    edges = strip(mesh, line, width, 0, 'road' if road else 'stone', .43, heights.__getitem__)
    BLOCK[:] |= near(line, width/2+2.2)

    def rail(points, posts=True):
        # Sloped beams follow the local deck height, not the distance from the first bank.
        for a, b in zip(points, points[1:]):
            dx, dy = b[0]-a[0], b[1]-a[1]
            length = math.hypot(dx, dy)
            if length < .05: continue
            nx, ny = -dy/length, dx/length
            for w, z, h, material in ((.24, .0, .22, 'trim'), (.11, .56, .14, 'white'),
                                       (.2, 1.27, .19, 'white')):
                def corner(p, s, dz):
                    return p[0]+nx*s*w/2, p[1]+ny*s*w/2, p[2]+z+dz
                top = [corner(p, s, h) for p, s in ((a,-1),(b,-1),(b,1),(a,1))]
                mesh.face(top, material)
                for u, v in zip(top, top[1:]+top[:1]):
                    mesh.face([(*u[:2],u[2]-h), (*v[:2],v[2]-h), v, u], material)
        if not posts: return
        for x, y, z in points:
            mesh.prism(ngon((x,y), .21, 8), z, z+1.5, 'white')
            mesh.prism(ngon((x,y), .235, 8), z+1.5, z+1.59, 'stone')

    sides = [[(x+(p[0]-x)*.30/width, y+(p[1]-y)*.30/width, z)
              for (x,y,z), p in zip(edge, line)] for edge in edges]
    # The short spur joins the north side of the curved bridge. Stop its rails
    # at the intersection and leave a matching opening on the main span.
    for i, side in enumerate(sides):
        if main and i == 1:
            joint = WAY[1580076556][-1]
            j = min(range(len(line)), key=lambda k: math.dist(line[k], joint))
            def opening(k):
                a, b = side[j], side[k]
                return tuple(x+(y-x)*1.56/math.dist(a,b) for x, y in zip(a,b))
            rail(side[:j]+[opening(j-1)])
            rail([opening(j+1)]+side[j+1:])
        elif spur:
            a, b = side[-2:]
            end = tuple(y+(x-y)*1.55/math.dist(a,b) for x, y in zip(a,b))
            rail(side[:-1]+[end])
        else:
            rail(side)
    if main:
        rail([side[-1] for side in sides], False)
    next_pier = 7
    for p, d in zip(line[1:-1], distances[1:-1]):
        if d >= next_pier and total-d > 4:
            mesh.prism(ngon(p, .55 if road else .38, 8), -2.25, heights[p]-.43, 'trim')
            next_pier = d+10

# ---------------------------------------------------------------- roads
RW = {'trunk': 13.5, 'tertiary': 11, 'secondary': 9, 'secondary_link': 7.5, 'residential': 7, 'unclassified': 5, 'footway': 2.6, 'path': 2.4}
def bridge_z(p): return .3+max(0, min(1, (90-p[1])/560))**1.2*13      # approach ramp of the big river bridge (estimated)
rd, br = MB(), MB(); streets = []
for i, (wid, l0) in enumerate(WAY.items()):
    t = TAG[wid]; h = t.get('highway')
    if h not in RW: continue
    w = RW[h]
    if h == 'residential' and any(math.dist(a, b) > 6 for a, b in zip(l0, l0[1:])) and wid in (0,): w = 6
    for l in clip_line(l0):
        l = densify(l) if h == 'trunk' else l
        if h == 'trunk':
            zf = bridge_z if min(p[1] for p in l) < 90 else None
            strip(br, l, w, .3, 'road', .9, zf); BLOCK |= near(l, 10)
            top = zf or (lambda p: .3)
            for s in (-1, 1):
                a = strip(MB(), l, w-.6, 0, 'line'); e = [(p[0], p[1]) for p in a[0 if s > 0 else 1]]
                strip(br, e, .35, 0, 'line', 0, lambda p: top(p)+.05); strip(br, e, .4, 0, 'trim', .0, lambda p: top(p)+.9)
            if zf:
                for p in l[::3]:
                    if zf(p) > 2.5: br.prism(rect(p, 7, 2, 0), -2, zf(p)-.9, 'trim')
            continue
        if t.get('bridge'):
            campus_bridge(br, wid, l, w)
            continue
        foot = h in ('footway', 'path'); strip(rd, l, w, (.14 if foot else .20)+i*2e-5, 'path' if foot else 'road')
        if not foot: strip(rd, l, w+1.6, .17+i*2e-5, 'trim')
        if h == 'tertiary': strip(rd, l, .3, .24, 'line')
        BLOCK |= near(l, w/2+(.8 if foot else 2.2))
        if h == 'residential' and -480 < l[0][0]: streets.append((l, w))
# Finish the short unpaved gap between the east boardwalk landing and the park path.
landing = [WAY[1580069565][-1], WAY[1580069571][2]]
strip(rd, landing, 2.6, .15, 'path')
BLOCK |= near(landing, 3)
rd.obj('Roads and paths', '02 Roads'); br.obj('Bridges and highway', '02 Roads')

# ---------------------------------------------------------------- buildings
LABELS = []
def label(x, y, z, zh, en, pri=1): LABELS.append((x, y, z, zh, en, pri))
def B(name): return MB(), name
def done(mb, name): mb.obj(name, '03 Buildings')
def simple(wid, name, h, fl, **k):
    mb = MB(); hall(mb, WAY[wid], h, fl, **k); done(mb, name); block(WAY[wid])
# teaching (Chunhua) and laboratory (Qiushi) blocks
for i, n in ((1347352453, '春华堂 A'), (1347352454, '春华堂 B'), (1347352446, '春华堂 C'), (1347352448, '春华堂 D'), (1347352450, '春华堂 E')): simple(i, n, 18, 5, dormers=5, step=4.4, win=2.8)
for i, n in ((1580039809, '秋实堂 A'), (1580039810, '秋实堂 B'), (1580039811, '秋实堂 C'), (1580039807, '秋实堂 D'), (1580039808, '秋实堂 E')): simple(i, n, 18, 5, dormers=4, step=4.4, win=2.8)
for i in (1347352447, 1347352449, 1347352452, 1347352455, 1580039813, 1580039814, 1580039815):     # covered corridors
    mb = MB(); p = ccw(WAY[i]); mb.prism(p, 3.6, 4.2, 'white'); mb.fill(p, .12, 'pave')
    for a in p: mb.prism(rect(a, .6, .6), 0, 3.6, 'white')
    done(mb, f'Corridor {i}'); block(p)
for i, n in ((1347352451, '春华堂塔楼'), (1580039812, '秋实堂塔楼')): simple(i, n, 21, 5, flat=False, rise=5)
# dormitories
D7 = [(1347352440, '春晖园 1'), (1347352439, '春晖园 2'), (1347352443, '春霖园 1'), (1347352438, '春霖园 2'), (1347352437, '春霖园 3'), (1347205831, '春草园 1'), (1347352436, '春草园 2'),
      (1347352441, '春风园 1'), (1347352442, '春风园 2'), (1347352444, '春风园 3'), (1347205841, '春语园'), (1347352445, 'Dormitory SW')]
for i, n in D7: simple(i, n, 22, 7, step=3.6, win=2.2)
mb = MB(); p = rect((-292, -231), 62, 26, 0); hall(mb, p, 22, 7, step=3.6, win=2.2); done(mb, 'Dormitory S (from imagery)'); block(p)
simple(1347453885, '门诊部', 12, 3); simple(1347453886, '倚云居', 18, 5)
# Ruyi shops + canteen
mb = MB(); c, L, W, a = fit_rect(WAY[1347205996]); hall(mb, rect(c, L, W, a), 14, 3, step=5, win=3.6); done(mb, '如意坊'); block(WAY[1347205996])
mb = MB(); c, L, W, a = fit_rect(WAY[1234356435]); p = ccw(rect(c, L-4, W-4, a)); facade(mb, p, 0, 13, 3, step=5, win=3.6); o = inset(p, -2); i = inset(o, 15); roof(mb, o, i, 13, 5.5); mb.sides(i[::-1], 15.5, 18.5, 'trim'); mb.fill(i, 15.5, 'flat')
for sx in (-6, 6):
    for sy in (-6, 6): mb.prism(rect((c[0]+sx, c[1]+sy), 8, 8, a), 15.5, 17.5, 'glass')
q = p[1]; oc = ngon((q[0]-6, q[1]+6), 9, 8, math.pi/8); facade(mb, oc, 0, 17, 4); o2 = inset(oc, -2); roof(mb, o2, inset(o2, 9.8), 17, 7); done(mb, '陶然轩'); block(WAY[1234356435])

# administration building: orange glazed roofs, five-part composition
mb = MB(); c, L, W, a = fit_rect(WAY[1234356433]); cx, cy = c
for x, l, w_, h, f, r in ((-32, 40, 17, 13, 3, 5.5), (32, 40, 17, 13, 3, 5.5), (-53, 23, 26, 17, 4, 8), (53, 23, 26, 17, 4, 8)):
    hall(mb, rect((cx+x, cy), l, w_), h, f, 'gold', 'goldridge', flat=False, rise=r, wm='redcol' if f == 0 else 'brick')
p = rect((cx, cy+1), 35, 30); hall(mb, p, 17, 4, 'gold', 'goldridge', flat=True, slope=.12, rise=3, over=3)
hall(mb, rect((cx, cy+1), 28, 23), 4.5, 1, 'gold', 'goldridge', flat=False, rise=9, over=2.6, z0=19)
for k in range(8): x = cx-15.7+k*4.5; mb.prism(ngon((x, cy+17.6), .6, 8), 0, 16.5, 'redcol')
for k in range(4): mb.prism(rect((cx, cy+20-k*.0+k*.8), 34, 9-k*1.6), k*.35, k*.35+.35, 'stone')
done(mb, '行政楼'); block(WAY[1234356433], 5)
# round triple-eaved hall behind it, on a white three-step terrace
mb = MB(); c = (176, 8)
for k, r in enumerate((24, 21, 18)):
    mb.prism(ngon(c, r, 48), k*1.1, k*1.1+1.1, 'white', 'stone'); e = ngon(c, r-.4, 48); strip(mb, e+e[:1], .3, k*1.1+2, 'white', .9)
z = 3.3
for r, h in ((12, 8), (9.2, 4.2), (6.4, 4.0)):
    mb.sides(ngon(c, r, 32), z, z+h, 'redcol'); facade(mb, ngon(c, r+.05, 16), z, z+h, 1, wm='redcol', win=1.6, step=2.2); o = ngon(c, r+3, 16); roof(mb, o, ngon(c, max(r-2.6, .5) if r > 7 else .5, 16), z+h, 2.4 if r > 7 else 6.5, 'gold', 'goldridge', lift=.0, rw=.22); z += h+2.2
mb.prism(ngon(c, .8, 12), z+3.5, z+7.2, 'goldridge')
hall(mb, rect((175.5, 29), 14, 6, math.pi/2), 5, 1, 'gold', 'goldridge', flat=False, rise=2.6, wm='redcol'); done(mb, '圆殿 Round hall'); block(ngon(c, 24, 24))

# library: U-shaped wings round a tall octagonal reading hall
mb = MB()
hall(mb, rect((176, -140), 104, 17), 19, 5, flat=False, rise=7, step=4.4, win=2.8)
for s in (-1, 1):
    hall(mb, rect((176+s*44, -112), 40, 14, math.pi/2), 16, 4, flat=False, rise=5.5); hall(mb, rect((176+s*42, -83), 24, 24), 19, 5, flat=False, rise=8.5); hall(mb, rect((176+s*25, -92), 14, 9), 12, 3, flat=False, rise=3.5)
hall(mb, rect((176, -127), 12, 12, math.pi/2), 16, 4, flat=False, rise=4); hall(mb, rect((176, -71), 38, 9), 9, 2, flat=False, rise=4, wm='redcol')
c = (176, -106); o = ngon(c, 21.5, 8, math.pi/8); facade(mb, o, 0, 24, 6, step=4.2, win=2.6); e = inset(o, -3); roof(mb, e, inset(o, 4), 24, 3.6, lift=1.3)
t = inset(o, 4); facade(mb, t, 27.6, 32.5, 1, step=3, win=2.0); e = inset(t, -3.2); roof(mb, e, ngon(c, .7, 8, math.pi/8), 32.5, 13, lift=1.5); mb.prism(ngon(c, .9, 8), 45, 50, 'goldridge')
mb.fill(SR(139, 212, -132, -85), .13, 'pave'); done(mb, '校区图书馆'); block(WAY[1234356434], 5)

# Lingyun Pagoda: octagonal, nine storeys
mb = MB(); c = (8, -53); mb.prism(ngon(c, 15, 8, math.pi/8), 0, 1.2, 'stone'); mb.prism(ngon(c, 12, 8, math.pi/8), 1.2, 2.4, 'stone'); z = 2.4
for k in range(9):
    r = 8.4-.48*k; h = 4.5-.12*k; p = ngon(c, r, 8, math.pi/8); facade(mb, p, z, z+h, 1, wm='trim' if k % 1 else 'brick', win=1.5, step=5, glass='glass')
    nx = 8.4-.48*(k+1) if k < 8 else .5; roof(mb, inset(p, -2.1), ngon(c, nx, 8, math.pi/8), z+h, 1.3 if k < 8 else 5, lift=.8, rw=.18)
    if k < 8:
        b_ = ngon(c, nx+1.0, 8, math.pi/8); strip(mb, b_+b_[:1], .2, z+h+2.1, 'redcol', .8)
    z += h+(1.3 if k < 8 else 4.6)
for k in range(6): mb.prism(ngon(c, .9-.12*k, 10), z+k*1.0, z+k*1.0+.6, 'goldridge')
mb.prism(ngon(c, .16, 6), z, z+8, 'goldridge'); PAG = z+8; done(mb, '凌云塔'); block(ngon(c, 15, 8), 3)

# east side: rehabilitation, biomedical engineering, conference centre
mb = MB(); court(mb, rings(22070477)[0], 17, 18, 5); done(mb, '康复医学院'); block(rings(22070477)[0])
for k, q in enumerate(((559, 232), (539, 173))): mb = MB(); p = rect(q, 46, 46, math.radians(-15)); court(mb, p, 13, 18, 5, towers=False); done(mb, f'生物医学工程学院大楼 {k+1}'); block(p, 4)
an = math.radians(-18.4); mb = MB()
for q, l, w_ in (((469, -17), 55, 14), ((456, -43), 58, 14), ((448, -72), 58, 14), ((432, -58), 12, 18), ((438, -8), 10, 11)): p = rect(q, l, w_, an); hall(mb, p, 14, 4); block(p)
done(mb, 'East teaching blocks'); mb = MB(); p = rect((587, 347), 46, 27, math.radians(-15)); hall(mb, p, 14, 3); done(mb, '学术会议中心'); block(p, 5)
mb = MB(); p = rect((-98, -234), 50, 42, math.radians(-39)); court(mb, p, 12, 12, 3); done(mb, 'Courtyard building (from imagery)'); block(p, 6)
mb = MB(); p = rect(px(1019, 121), 18, 13, math.radians(30)); mb.prism(p, 0, 5, 'white', 'blue'); done(mb, '污水处理站'); block(p, 6)

# gymnasium with white tensile roof, annex, pool building
mb = MB(); c, L, W, a = fit_rect(WAY[1234356429]); facade(mb, rect(c, 60, 60), 0, 13, 2, wm='trim', step=5, win=4); N = 24
hz = lambda u, v: 13.4+8*(1-abs(u))**1.4*(.45+.55*abs(math.cos(math.pi*v)))+2.2*abs(u)*abs(v)
for i in range(N):
    for j in range(N):
        q = [(2*(i+a_)/N-1, 2*(j+b_)/N-1) for a_, b_ in ((0, 0), (1, 0), (1, 1), (0, 1))]; mb.face([(c[0]+u*32, c[1]+v*32, hz(u, v)) for u, v in q], 'white')
mb.sides(rect(c, 64, 64), 12.6, 13.5, 'white'); done(mb, '体育馆'); block(rect(c, 64, 64), 4)
simple(1580069559, 'Gym annex', 10, 2)
mb = MB(); p = WAY[1580069560]; mb.prism(p, 0, 4.5, 'brick', 'slate'); mb.prism([(-458, 352), (-398, 352), (-398, 458), (-458, 458)], 0, .15, 'path')
for i in (818626603, 818626604): mb.fill(ccw(WAY[i]), .3, 'pool'); q = clean(WAY[i]); strip(mb, q+q[:1], .8, .35, 'white', .3)
done(mb, '游泳池'); block(SR(-458, -398, 352, 458), 2)
# north gate paifang + screen wall
mb = MB(); gx, gy = 175.5, 449
for x in (-26, -10, 10, 26): mb.prism(rect((gx+x, gy), 2.2, 3.4), 0, 14 if abs(x) < 20 else 9.5, 'redcol'); mb.prism(rect((gx+x, gy), 3.4, 5), 0, 1.4, 'stone')
mb.prism(rect((gx, gy), 22, 1.6), 9.5, 13.5, 'blue'); [mb.prism(rect((gx+s*18, gy), 16, 1.6), 6.5, 9, 'blue') for s in (-1, 1)]
for x, l, z_ in ((0, 24, 14), (-20, 17, 9.5), (20, 17, 9.5)): o = rect((gx+x, gy), l, 8); roof(mb, o, inset(o, 3.85), z_, 3.6, 'gold', 'goldridge', lift=1.1, rw=.3)
mb.prism(rect((gx, 387), 20, 2), 0, 6, 'brick'); o = rect((gx, 387), 22, 5); roof(mb, o, inset(o, 2.4), 6, 1.6, 'gold', 'goldridge', lift=.5, rw=.2); done(mb, '北大门'); block(SR(145, 206, 440, 458), 1)
# small pavilions
mb = MB()
for q in ((106, -246), (-163, 221), (27, 78), (383, -80), (232, -300), (-265, -335)):
    for a_ in ngon(q, 3, 6): mb.prism(ngon(a_, .25, 6), 0, 3.4, 'redcol')
    o = ngon(q, 4.4, 6); mb.prism(ngon(q, 4, 6), 0, .4, 'stone'); roof(mb, o, ngon(q, .2, 6), 3.4, 2.8, lift=.6, rw=.14); block(ngon(q, 4, 6), 1)
done(mb, 'Garden pavilions')
# Xingyuan garden: curling white walls
mb = MB()
for q, r, t0 in (((-376, -330), 20, 0), ((-437, -316), 13, 2), ((-440, -358), 11, 4)):
    s = [(q[0]+r*(1-k/52)*math.cos(t0+k*.2), q[1]+r*(1-k/52)*math.sin(t0+k*.2)) for k in range(40)]; strip(mb, s, .8, 2.6, 'white', 2.6); block(ngon(q, r, 16), 1)
done(mb, '杏园 garden walls')

# ---------------------------------------------------------------- sports
mb = MB()
mb.fill(SR(-455, -329, 125, 330), .08, 'track'); block(SR(-457, -221, 122, 336), 0)
tc = (-386, 229)
def oval(o, n=16): R, H = 36+o, 45; return [(tc[0]+R*math.cos(math.pi*k/n), tc[1]+H+R*math.sin(math.pi*k/n)) for k in range(n+1)]+[(tc[0]-R*math.cos(math.pi*k/n), tc[1]-H-R*math.sin(math.pi*k/n)) for k in range(n+1)]
for k in range(8): l = oval(1.2*k); strip(mb, l+l[:1], .18, .13, 'line')
mb.fill(ccw(oval(-1.5)), .11, 'turf'); f = clean(WAY[1580045776]); c, L, W, a = fit_rect(f); f = rect(c, L-8, W-12, a); strip(mb, f+f[:1], .3, .16, 'line'); r = ngon(c, 9, 24); strip(mb, r+r[:1], .3, .16, 'line'); strip(mb, [((f[0][0]+f[1][0])/2, (f[0][1]+f[1][1])/2), ((f[2][0]+f[3][0])/2, (f[2][1]+f[3][1])/2)], .3, .16, 'line')
for k, m in enumerate(('track', 'court_g', 'yellow', 'white', 'yellow', 'court_g', 'track')):
    y0 = 158+k*21
    for s in range(6): mb.prism(SR(-455+s*1.6, -443.8, y0, y0+20.4), s*.8, s*.8+.8, m)
roof_p = SR(-458, -444, 221, 242); mb.prism(roof_p, 10, 10.5, 'white'); [mb.prism(rect(q, .6, .6), 0, 10, 'white') for q in ((-456, 222), (-456, 241))]
mb.fill(SR(-314, -221, 128, 226), .09, 'track'); mb.fill(SR(-314, -221, 226, 243), .09, 'track'); mb.fill(SR(-314, -221, 243, 316), .09, 'court_g'); mb.fill(SR(-314, -221, 316, 336), .09, 'track')
for wid, l in WAY.items():
    s = TAG[wid].get('sport')
    if s in ('basketball', 'tennis', 'volleyball', 'badminton'):
        c, L, W, a = fit_rect(l); q = rect(c, L-1.5, W-1.5, a); mb.fill(ccw(q), .13, 'court_b' if s == 'tennis' else 'court_g'); q = rect(c, L-4, W-3.4, a); strip(mb, q+q[:1], .25, .17, 'line')
        m1, m2 = [((q[i][0]+q[j][0])/2, (q[i][1]+q[j][1])/2) for i, j in ((0, 1), (2, 3))]; strip(mb, [m1, m2], .2, .17, 'line')
        if s != 'basketball': strip(mb, [m1, m2], .12, 1.2, 'white', 1.0)
        else:
            for i, j, sg in ((0, 3, 1), (1, 2, -1)):
                e = ((q[i][0]+q[j][0])/2, (q[i][1]+q[j][1])/2); mb.prism(rect(e, .3, .3), 0, 3.4, 'white'); mb.prism(rect(e, .3, 2, a), 3, 4.2, 'white')
p = ccw(WAY[1580039816]); c, L, W, a = fit_rect(p); mb.fill(p, .09, 'track'); block(p, 1)
for sx in (-1, 1):
    for sy in (-1, 1): q = rect((c[0]+math.cos(a)*sx*L*.24-math.sin(a)*sy*W*.24, c[1]+math.sin(a)*sx*L*.24+math.cos(a)*sy*W*.24), L*.42, W*.4, a); mb.fill(q, .13, 'court_g'); q = inset(q, 1.2); strip(mb, q+q[:1], .25, .17, 'line')
mb.obj('Sports grounds', '04 Sports')

# ---------------------------------------------------------------- trees (linked duplicates)
def blob(bm, r, c, sz=1, mi=0):
    g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)['verts']
    for v in g: v.co = Vector((v.co.x*random.uniform(.88, 1.12), v.co.y*random.uniform(.88, 1.12), v.co.z*sz*random.uniform(.9, 1.1)))+Vector(c)
    for f in {f for v in g for f in v.link_faces}: f.material_index = mi
def tree(name, leaf, kind):
    bm = bmesh.new(); r = bmesh.ops.create_cone(bm, segments=5, radius1=.35, radius2=.2, depth=3.4, cap_ends=False)['verts']
    for v in r: v.co.z += 1.5
    for f in bm.faces: f.material_index = 1
    if kind == 'round':
        blob(bm, 2.7, (0, 0, 5), .9); blob(bm, 1.9, (1.6, .5, 4.2), .85); blob(bm, 1.8, (-1.3, -1.0, 4.4), .85)
    elif kind == 'tall': blob(bm, 1.9, (0, 0, 4.6), 1.35); blob(bm, 1.4, (.2, -.1, 7.2), 1.3)
    else:
        for z, r in ((3, 2.0), (5, 1.6), (7, 1.0)):
            q = bmesh.ops.create_cone(bm, segments=7, radius1=r, radius2=.1, depth=3.2, cap_ends=True)['verts']
            for v in q: v.co.z += z
            for f in {f for v in q for f in v.link_faces}: f.material_index = 0
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(MAT[leaf]); me.materials.append(MAT['trunk']); return me
T = [tree('tree_round_a', 'leaf1', 'round'), tree('tree_round_b', 'leaf2', 'round'), tree('tree_tall', 'leaf3', 'tall'), tree('tree_light', 'leaf4', 'round'), tree('tree_conifer', 'leaf3', 'cone'), tree('tree_blossom', 'pink', 'round')]
tc_ = coll('05 Trees'); nT = 0
def put(x, y, t, s):
    global nT
    o = bpy.data.objects.new(t.name, t); o.location = (x, y, 0); o.rotation_euler.z = random.uniform(0, 6.28); o.scale = (s, s, s*random.uniform(.9, 1.15)); tc_.objects.link(o); nT += 1
def free(x, y):
    i, j = int((y-Y0)/2), int((x-X0)/2); return 0 <= i < BLOCK.shape[0] and 0 <= j < BLOCK.shape[1] and not BLOCK[i, j]
for l, w_ in streets:
    for s in (-1, 1):
        e = strip(MB(), l, w_+7.5, 0, 'line')[0 if s > 0 else 1]; acc = 0
        for a, b in zip(e, e[1:]):
            L = math.dist(a[:2], b[:2]); d = 9-acc
            while d < L:
                x, y = a[0]+(b[0]-a[0])*d/L, a[1]+(b[1]-a[1])*d/L
                if free(x, y): put(x, y, T[0], random.uniform(.85, 1.1)); BLOCK |= (GX-x)**2+(GY-y)**2 < 9
                d += 9
            acc = L-(d-9) if L > 0 else acc
for x0 in (155, 196):       # formal avenue on the central axis
    for y in range(145, 400, 9): put(x0, y, T[2], .95)
DENS[inpoly([px(815, 600), px(935, 570), px(1000, 600), px(985, 740), px(860, 745)])] = .22      # wetland meadow
rng = np.random.default_rng(3); lat = rng.random((40, 40))                                        # smooth noise -> groves and clearings
def grove(x, y):
    u, v = (x-X0)/42, (y-Y0)/42; i, j = int(u), int(v); f, g = u-i, v-j; f, g = f*f*(3-2*f), g*g*(3-2*g)
    return (lat[i, j]*(1-f)+lat[i+1, j]*f)*(1-g)+(lat[i, j+1]*(1-f)+lat[i+1, j+1]*f)*g
S = 6.5
for y in np.arange(Y0+4, Y1-3, S):
    for x in np.arange(X0+4, X1-3, S):
        X, Y = x+random.uniform(-2.4, 2.4), y+random.uniform(-2.4, 2.4)
        if not free(X, Y): continue
        k = DENS[int((Y-Y0)/2), int((X-X0)/2)]
        if random.random() < (k if k > .8 or k < .08 else k*max(.12, 5*grove(X, Y)-1.45)): put(X, Y, random.choices(T, (32, 27, 24, 8, 7, 2))[0], random.uniform(.65, 1.2))
print('TREES', nT)

# ---------------------------------------------------------------- plinth, title, scale, north arrow, labels
FZ = bpy.data.fonts.load('C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf')
FS = [1]
def text(s, size, loc, rot=(0, 0, 0), m='text', col='07 Map furniture', align='CENTER', ext=.15):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = FZ; cu.size = size*FS[0]; cu.align_x = align; cu.align_y = 'CENTER'; cu.extrude = ext; cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    me.materials.clear(); me.materials.append(MAT[m]); o = bpy.data.objects.new('Text '+s.split('\n')[0], me); o.location = loc; o.rotation_euler = rot; coll(col).objects.link(o)
    xs = [v.co.x for v in me.vertices]; return o, max(xs)-min(xs)
_o, _w = text('国', 100, (0, 0, 0)); FS[0] = 100/_w; bpy.data.objects.remove(_o)
mb = MB(); mb.prism(SR(X0-30, X1+30, Y0-130, Y1+30), -14, -5, 'plinth'); mb.obj('Plinth', '07 Map furniture')
text('南方医科大学 · 顺德校区', 38, (X0+5, Y0-45, -4.9), align='LEFT'); text('SOUTHERN MEDICAL UNIVERSITY  ·  SHUNDE CAMPUS', 19, (X0+7, Y0-94, -4.9), align='LEFT')
mb = MB(); sx = X1-330
for k in range(4): mb.prism(SR(sx+50*k, sx+50*k+50, Y0-72, Y0-64), -5, -4.6, 'text' if k % 2 == 0 else 'track')
nx, ny = X1-50, Y0-62; mb.prism([(nx, ny+36), (nx-15, ny-22), (nx, ny-10)], -5, -4.4, 'text'); mb.prism([(nx, ny+36), (nx, ny-10), (nx+15, ny-22)], -5, -4.4, 'track'); mb.obj('Scale bar and north arrow', '07 Map furniture')
for k, s in ((0, '0'), (2, '100'), (4, '200 m')): text(s, 14, (sx+50*k, Y0-50, -4.8))
text('N', 24, (nx, ny+52 if ny+52 < Y0-8 else ny-40, -4.8)); text('Map data © OpenStreetMap contributors (ODbL) · heights estimated', 9, (X1-20, Y0-116, -4.9), align='RIGHT')

for a in ((175, 50, 36, '行政楼', 'Administration'), (176, -106, 50, '图书馆', 'Library'), (8, -53, PAG, '凌云塔', 'Lingyun Pagoda'), (30, 150, 26, '春华堂', 'Chunhua Hall · Teaching'),
          (320, 155, 26, '秋实堂', 'Qiushi Hall · Laboratories'), (175, 449, 18, '北大门', 'North Gate'), (-294, 405, 22, '体育馆', 'Gymnasium'), (-428, 405, 6, '游泳池', 'Swimming Pool'),
          (-386, 229, 3, '田径场', 'Athletics Field'), (-271, 225, 4, '球场', 'Sports Courts'), (-175, 61, 24, '陶然轩', 'Canteen'), (-268, 41, 19, '如意坊', 'Shops'),
          (-425, 36, 28, '春晖园', 'Dormitories'), (-343, -14, 28, '春霖园', 'Dormitories'), (-232, -62, 28, '春草园', 'Dormitories'), (-185, -174, 28, '春风园', 'Dormitories'), (-334, -158, 28, '春语园', 'Dormitories'),
          (-38, -176, 16, '门诊部', 'Clinic'), (-31, -245, 23, '倚云居', 'Yiyunju Residence'), (489, 50, 28, '康复医学院', 'Rehabilitation Medicine'), (549, 203, 24, '生物医学工程学院', 'Biomedical Engineering'),
          (587, 347, 20, '学术会议中心', 'Conference Centre'), (320, 20, 0, '景湖', 'Jinghu Lake'), (134, -302, 2, '湿地公园', 'Wetland Park'), (-349, -345, 3, '杏园', 'Xingyuan Garden'), (-100, -470, 0, '容桂水道', 'Ronggui Waterway')): label(*a)
tilt = math.radians(48)
for x, y, z, zh, en, _ in LABELS:
    big = zh in ('图书馆', '行政楼', '凌云塔', '北大门', '春华堂', '秋实堂'); dorm = en == 'Dormitories'; k = 1.12 if big else .8 if dorm else .92
    up = (16 if z > 5 else 8)
    a, w1 = text(zh, 21*k, (0, 0 if dorm else 7*k, .4), m='labeltxt', col='06 Labels', ext=.05); parts = [a]; w2 = 0
    if not dorm: b_, w2 = text(en, 10.5*k, (0, -10.5*k, .4), m='labeltxt', col='06 Labels', ext=.05); parts.append(b_)
    W, lo, hi = max(w1, w2)+10*k, (-14 if dorm else -19)*k, (14 if dorm else 20)*k
    e = bpy.data.objects.new('Label '+zh, None); e.location = (x, y, max(z, 0)+up-lo*math.sin(tilt)); e.rotation_euler.x = tilt; e.empty_display_size = 4; coll('06 Labels').objects.link(e)
    mb = MB(); mb.prism(SR(-W/2, W/2, lo, hi), -.5, .2, 'labelbg'); o = mb.obj('Plate '+zh, '06 Labels'); parts.append(o)
    for q in parts: q.parent = e
    mb = MB(); mb.prism(ngon((x, y), .8, 6), max(z, 0), max(z, 0)+up+2, 'labelbg'); parts.append(mb.obj('Pin '+zh, '06 Labels'))
    for q in parts: q.visible_shadow = False; q.visible_glossy = False

# ---------------------------------------------------------------- light, cameras, render
su = bpy.data.lights.new('Sun', 'SUN'); su.energy = 4.6; su.angle = math.radians(1.2); su.color = (1, .94, .85); s = bpy.data.objects.new('Sun', su); s.rotation_euler = (math.radians(48), 0, math.radians(-38)); coll('08 Light and cameras').objects.link(s)
wd = bpy.data.worlds.new('World'); scene.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.70, .80, .93, 1); bg.inputs[1].default_value = .75
def cam(name, loc, tgt, lens=50, ortho=None):
    c = bpy.data.cameras.new(name); c.lens = lens; c.clip_end = 8000; c.clip_start = 200 if Vector(loc).length > 1400 else 8
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new(name, c); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); coll('08 Light and cameras').objects.link(o); return o
cam('Cam 1 Overview', (100, -1660, 1390), (100, -122, 0), 43.5); cam('Cam 2 Map (top)', (100, -40, 1500), (100, -39.99, 0), ortho=2230)
cam('Cam 3 Lake core', (-165, -330, 150), (150, -18, 0), 38); cam('Cam 4 North gate axis', (262, 665, 150), (168, 190, 0), 36); cam('Cam 5 Dormitories', (-560, -300, 170), (-270, -20, 5), 38)
bpy.data.objects['Cam 2 Map (top)'].rotation_euler = (0, 0, 0)
scene.camera = bpy.data.objects['Cam 1 Overview']
scene.render.engine = 'BLENDER_EEVEE'; scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.view_settings.view_transform = 'AgX'
try: scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError as e: print(e)
try: scene.eevee.use_raytracing = True; scene.eevee.taa_render_samples = 48
except AttributeError as e: print(e)
for sc in bpy.data.screens:                    # open on the overview camera, with the whole site inside the clip range
    for ar in sc.areas:
        if ar.type == 'VIEW_3D':
            v = ar.spaces.active; v.clip_start, v.clip_end = 2, 10000; v.shading.type = 'MATERIAL'; v.overlay.show_extras = False
            v.region_3d.view_perspective = 'CAMERA'
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'SMU_Shunde_Campus.blend'), compress=True)
print('OBJECTS', len(bpy.data.objects), 'SAVED')
