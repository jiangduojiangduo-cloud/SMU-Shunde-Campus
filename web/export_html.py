"""blender --background SMU_Shunde_Campus.blend --python web/export_html.py  ->  campus_3d_map.html"""
import bpy, numpy as np, json, zlib, base64, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
mats, midx = [], {}
def mi(m):
    if m.name not in midx:
        a = b = list(m.diffuse_color)[:3]; sc = 0
        for n in m.node_tree.nodes:
            if n.type == 'VALTORGB': a, b = (list(e.color)[:3] for e in n.color_ramp.elements)
            if n.type == 'TEX_NOISE' and m.name != 'water': sc = n.inputs['Scale'].default_value
        bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        midx[m.name] = len(mats); mats.append([*a, *b, sc, bs.inputs['Roughness'].default_value, 1 if m.name == 'water' else 0])
    return midx[m.name]
def geo(me, M=None):
    me.calc_loop_triangles(); nl, np_, nt = len(me.loops), len(me.polygons), len(me.loop_triangles)
    co = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    lv = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', lv)
    pn = np.empty(np_*3, 'f4'); me.polygons.foreach_get('normal', pn); pn = pn.reshape(-1, 3)
    pt = np.empty(np_, 'i4'); me.polygons.foreach_get('loop_total', pt)
    pm = np.empty(np_, 'i4'); me.polygons.foreach_get('material_index', pm)
    tl = np.empty(nt*3, 'i4'); me.loop_triangles.foreach_get('loops', tl)
    if M is not None: M = np.array(M); co = co@M[:3, :3].T+M[:3, 3]; pn = pn@M[:3, :3].T
    lut = np.array([mi(m) for m in me.materials]); return co[lv], np.repeat(pn, pt, 0), np.repeat(lut[pm], pt), tl
P, N, M_, I, off = [], [], [], [], 0
for c in ('01 Terrain', '02 Roads', '03 Buildings', '04 Sports', '07 Map furniture'):
    for o in bpy.data.collections[c].objects:
        p, n, m, t = geo(o.data, o.matrix_world); P.append(p); N.append(n); M_.append(m); I.append(t+off); off += len(p)
P, N, M_, I = map(np.concatenate, (P, N, M_, I)); lo, hi = P.min(0), P.max(0); sc = (hi-lo)/65000
blob, parts = b'', {}
def add(k, a):
    global blob
    blob += b'\0'*(-len(blob) % 4); parts[k] = [len(blob), a.size]; blob += a.tobytes()
q = np.concatenate([np.round((P-lo)/sc), M_[:, None]], 1).astype('u2'); add('pos', q)
add('nor', np.concatenate([np.round(N*127), N[:, :1]*0], 1).astype('i1')); add('idx', I.astype('u4'))
by = {}
for o in bpy.data.collections['05 Trees'].objects: by.setdefault(o.data.name, []).append((o.location.x, o.location.y, o.rotation_euler.z, o.scale.x, o.scale.z))
trees = []
for k, inst in by.items():
    p, n, m, t = geo(bpy.data.meshes[k]); add(k+'v', np.concatenate([p, n, m[:, None]], 1).astype('f4')); add(k+'i', t.astype('u4')); add(k+'t', np.array(inst, 'f4')); trees.append(k)
places = []
for e in bpy.data.collections['06 Labels'].objects:
    if e.type != 'EMPTY': continue
    zh = e.name[6:]; pin = bpy.data.objects['Pin '+zh]; v = np.array([x.co for x in pin.data.vertices])
    en = [re.sub(r'\.\d+$', '', c.name[5:]) for c in e.children if c.name.startswith('Text ') and c.name[5:] != zh]
    places.append([zh, en[0] if en else 'Dormitories', *[round(float(x), 1) for x in (*v[:, :2].mean(0), v[:, 2].min())]])
meta = dict(lo=lo.tolist(), sc=sc.tolist(), mats=[[round(float(x), 4) for x in m] for m in mats], parts=parts, trees=trees, places=places)
html = open(os.path.join(HERE, 'viewer_template.html'), encoding='utf-8').read()
html = html.replace('/*META*/null', json.dumps(meta, ensure_ascii=False)).replace('@@DATA@@', base64.b64encode(zlib.compress(blob, 9)).decode())
out = os.path.join(HERE, '..', 'campus_3d_map.html'); open(out, 'w', encoding='utf-8').write(html)
print('EXPORT tris', len(I)//3, 'verts', len(P), 'raw MB', round(len(blob)/1e6, 1), 'html MB', round(os.path.getsize(out)/1e6, 1), 'places', len(places), places[:3])
