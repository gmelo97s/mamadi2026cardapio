# olha.py nome saida [ang dist alt alvo_z alvo_x alvo_y larg alt_px] : fotografa de novo um modelo ja assado
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
n, sai = sys.argv[1:3]; a = [float(v) for v in sys.argv[3:]] + [None] * 8; ang, dist, alt, az, ax, ay, w, h = [v if v is not None else d for v, d in zip(a, (-.12, .86, .50, .012, 0, 0, 1000, 800))]
bpy.ops.wm.open_mainfile(filepath=f'{AQUI}/sai/{n}.blend'); s = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('chao'): bpy.data.objects.remove(o, do_unlink=True)
s.render.engine = 'CYCLES'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = int(w), int(h); W = s.world; W.use_nodes = True; bg = next((x for x in W.node_tree.nodes if x.type == 'BACKGROUND'), None)
if bg: bg.inputs[0].default_value = cor('#6b5140'); bg.inputs[1].default_value = .55
for (x, y, z), e, t in (((-.45, -.25, .55), 9, .30), ((.55, .15, .40), 4, .35), ((0, .6, .5), 6, .3)):
    l = bpy.data.lights.new('luz', 'AREA'); l.energy = e; l.size = t; l.color = (1, .86, .68); lo = bpy.data.objects.new('luz', l); lo.location = (x, y, z); lo.rotation_euler = (Vector((0, 0, .02)) - lo.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(lo)
ch = malha('chao', [(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [(0, 1, 2, 3)]); mt = Mat('chao'); mt.cor('#2a120a').rug(.35); veste(ch, mt)
c = bpy.data.cameras.new('cam'); c.lens = 60; co = bpy.data.objects.new('cam', c); A = Vector((ax, ay, az)); co.location = A + Vector((dist * math.sin(ang), -dist * math.cos(ang), alt)); co.rotation_euler = (A - co.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(co); s.camera = co
s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.filepath = sai; bpy.ops.render.render(write_still=True)
