"""blender --background SMU_Shunde_Campus.blend --python render_views.py -- [camera numbers]"""
import bpy, os, sys
s = bpy.context.scene; here = os.path.dirname(os.path.abspath(__file__))
NAMES = {'1': 'overview', '2': 'top_map', '3': 'lake_core', '4': 'north_axis', '5': 'dormitories'}
for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else NAMES):
    s.camera = next(o for o in bpy.data.objects if o.type == 'CAMERA' and o.name.startswith('Cam '+n))
    bpy.data.collections['06 Labels'].hide_render = n not in '12'
    s.render.resolution_percentage = 200 if n in '12' else 100
    if n == '2':                                   # lay labels flat, smaller, just south of each building
        for e in [o for o in bpy.data.objects if o.name.startswith('Label ')]:
            e.rotation_euler.x = 0; e.scale = (.68,)*3; e.location.y -= 0 if e.location.z < 35 else 30; e.location.z = 90
    s.render.filepath = os.path.join(here, 'renders', f'{n}_{NAMES[n]}.png'); bpy.ops.render.render(write_still=True); print('RENDERED', n)
