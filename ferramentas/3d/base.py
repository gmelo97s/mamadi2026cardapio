# ferramentas para montar comida em 3D no Blender e assar tudo em uma textura so
import bpy, bmesh, math, os, sys, time
import numpy as np
from mathutils import Vector, noise

RAIZ = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../..')
AQUI = RAIZ + '/ferramentas/.trabalho/3d'          # texturas (tex) e modelos assados (sai): fora do repositório
for _p in ('tex', 'sai'): os.makedirs(f'{AQUI}/{_p}', exist_ok=True)
CM = 0.01
T0 = time.time()


def diz(*a):
    print(f'[{time.time() - T0:5.1f}s]', *a, flush=True)


def limpa():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 1
    s.unit_settings.scale_length = 1
    w = bpy.data.worlds.new('ceu')
    s.world = w
    return s


def fbm(p, esc, oit=4, sem=0.0):
    return noise.fractal(Vector((p[0] * esc + sem, p[1] * esc - sem, p[2] * esc + sem * 0.7)), 1.0, 2.0, oit)


def malha(nome, vs, fs, suave=True):
    m = bpy.data.meshes.new(nome)
    m.from_pydata(vs, [], fs)
    m.validate()
    o = bpy.data.objects.new(nome, m)
    bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    bm.from_mesh(m)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if all(len(e.link_faces) == 2 for e in bm.edges) and bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(m)
    bm.free()
    if suave:
        for p in m.polygons:
            p.use_smooth = True
    return o


def torno(nome, perfil, seg=96, desloca=None, fecha=True):
    """gira um perfil [(raio, altura)] em volta do eixo z; desloca(x,y,z,i) -> (x,y,z)"""
    vs, fs = [], []
    n = len(perfil)
    for i, (r, z) in enumerate(perfil):
        for k in range(seg):
            a = 2 * math.pi * k / seg
            p = (r * math.cos(a), r * math.sin(a), z)
            vs.append(desloca(*p, i) if desloca else p)
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    if fecha:
        fs.append(tuple(range(seg - 1, -1, -1)))
        fs.append(tuple((n - 1) * seg + k for k in range(seg)))
    return malha(nome, vs, fs)


def curva(pts, passos=10):
    """catmull-rom por pontos (r,z)"""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        for s in range(passos):
            t = s / passos
            a, b, c, d = (np.array(P[i + j], float) for j in (-1, 0, 1, 2))
            q = 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
            out.append((max(0.0, float(q[0])), float(q[1])))
    out.append(tuple(map(float, pts[-1])))
    return out


# ---------- materiais por nos ----------
class Mat:
    def __init__(s, nome):
        s.m = bpy.data.materials.new(nome)
        try:
            s.m.use_nodes = True
        except Exception:
            pass
        s.n = s.m.node_tree.nodes
        s.l = s.m.node_tree.links
        s.b = next(x for x in s.n if x.type == 'BSDF_PRINCIPLED')
        s.geo = s.no('ShaderNodeNewGeometry')
        s.pos = s.geo.outputs['Position']

    def no(s, tipo, **k):
        x = s.n.new(tipo)
        for a, v in k.items():
            setattr(x, a, v)
        return x

    def liga(s, a, b):
        s.l.new(a, b)

    def ruido(s, esc, det=5, dist=0.0, vec=None, rug=0.55):
        x = s.no('ShaderNodeTexNoise')
        x.inputs['Scale'].default_value = esc
        x.inputs['Detail'].default_value = det
        x.inputs['Roughness'].default_value = rug
        x.inputs['Distortion'].default_value = dist
        s.liga(vec or s.pos, x.inputs['Vector'])
        return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]

    def voronoi(s, esc, vec=None):
        x = s.no('ShaderNodeTexVoronoi')
        x.inputs['Scale'].default_value = esc
        s.liga(vec or s.pos, x.inputs['Vector'])
        return x.outputs['Distance']

    def rampa(s, fac, paradas):
        x = s.no('ShaderNodeValToRGB')
        e = x.color_ramp.elements
        while len(e) > 1:
            e.remove(e[-1])
        e[0].position, e[0].color = paradas[0][0], cor(paradas[0][1])
        for p, c in paradas[1:]:
            k = e.new(p)
            k.color = cor(c)
        s.liga(fac, x.inputs['Fac'])
        return x.outputs['Color']

    def eixo(s, qual):
        x = s.no('ShaderNodeSeparateXYZ')
        s.liga(s.pos, x.inputs[0])
        return x.outputs[qual]

    def conta(s, op, a, b=0.0, c=None):
        x = s.no('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if hasattr(v, 'is_output'):
                s.liga(v, x.inputs[i])
            else:
                x.inputs[i].default_value = v
        return x.outputs[0]

    def mapa(s, v, a, b, c=0.0, d=1.0):
        x = s.no('ShaderNodeMapRange')
        s.liga(v, x.inputs['Value'])
        for n, k in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d)):
            x.inputs[n].default_value = k
        return x.outputs[0]

    def mistura(s, fac, a, b, modo='MIX'):
        x = s.no('ShaderNodeMix', data_type='RGBA', blend_type=modo)
        f = x.inputs[0]
        if hasattr(fac, 'is_output'):
            s.liga(fac, f)
        else:
            f.default_value = fac
        for soquete, v in ((x.inputs[6], a), (x.inputs[7], b)):
            if hasattr(v, 'is_output'):
                s.liga(v, soquete)
            else:
                soquete.default_value = cor(v)
        return x.outputs[2]

    def cor(s, v):
        i = s.b.inputs['Base Color']
        s.liga(v, i) if hasattr(v, 'is_output') else setattr(i, 'default_value', cor(v))
        return s

    def rug(s, v):
        i = s.b.inputs['Roughness']
        s.liga(v, i) if hasattr(v, 'is_output') else setattr(i, 'default_value', v)
        return s

    def relevo(s, h, forca=0.5, dist=0.001):
        x = s.no('ShaderNodeBump')
        x.inputs['Strength'].default_value = forca
        x.inputs['Distance'].default_value = dist
        s.liga(h, x.inputs['Height'])
        s.liga(x.outputs[0], s.b.inputs['Normal'])
        return s


def lin(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def cor(h):
    if isinstance(h, (tuple, list)):
        return tuple(h) if len(h) == 4 else (*h, 1)
    h = h.lstrip('#')
    return (*(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)), 1)


def veste(o, mat):
    o.data.materials.clear()
    o.data.materials.append(mat.m if isinstance(mat, Mat) else mat)
    return o


def modifica(o, tipo, **k):
    m = o.modifiers.new(tipo.lower(), tipo)
    for a, v in k.items():
        setattr(m, a, v)
    return m


def aplica(o):
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    return o


def junta(objs, nome):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        aplica(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = nome
    o.data.name = nome
    return o


def desdobra(o, margem=0.004, angulo=66):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angulo), island_margin=margem)
    bpy.ops.object.mode_set(mode='OBJECT')


def assa(o, nome, lado=1024, ao=0.75, amostras=48, dist=0.03, normal=True):
    """assa cor (com sombra de contato), aspereza e relevo; troca os materiais por um so"""
    s = bpy.context.scene
    imgs = {}
    tipos = [('cor', 'DIFFUSE'), ('ao', 'AO'), ('rug', 'ROUGHNESS')] + ([('nor', 'NORMAL')] if normal else [])
    for k, _ in tipos:
        i = bpy.data.images.new(f'{nome}-{k}', lado, lado, alpha=False, float_buffer=False)
        if k != 'cor':
            i.colorspace_settings.name = 'Non-Color'
        imgs[k] = i
    nos = []
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        m.node_tree.nodes.active = n
        n.select = True
        nos.append(n)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    s.render.bake.margin = 8
    s.world.light_settings.distance = dist
    for k, t in tipos:
        for n in nos:
            n.image = imgs[k]
        s.cycles.samples = amostras if k == 'ao' else 1
        kw = dict(pass_filter={'COLOR'}) if t == 'DIFFUSE' else {}
        bpy.ops.object.bake(type=t, **kw)
        diz('assou', nome, k)
    c = np.array(imgs['cor'].pixels[:], dtype=np.float32).reshape(-1, 4)
    a = np.array(imgs['ao'].pixels[:], dtype=np.float32).reshape(-1, 4)[:, 0]
    # sombra de contato com tom quente, nao cinza
    f = 1 - ao * (1 - a)
    c[:, 0] *= f ** 0.75
    c[:, 1] *= f ** 1.0
    c[:, 2] *= f ** 1.12
    c[:, 3] = 1
    imgs['cor'].pixels[:] = c.ravel()
    imgs['cor'].update()
    for k, i in imgs.items():
        if k == 'ao':
            continue
        i.filepath_raw = f'{AQUI}/tex/{nome}-{k}.png'
        i.file_format = 'PNG'
        i.save()
    novo = bpy.data.materials.new(nome)
    try:
        novo.use_nodes = True
    except Exception:
        pass
    nt = novo.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    for k, soq in (('cor', 'Base Color'), ('rug', 'Roughness'), ('nor', 'Normal')):
        if k not in imgs:
            continue
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = imgs[k]
        if k == 'nor':
            nm = nt.nodes.new('ShaderNodeNormalMap')
            nt.links.new(n.outputs[0], nm.inputs['Color'])
            nt.links.new(nm.outputs[0], b.inputs['Normal'])
        else:
            nt.links.new(n.outputs[0], b.inputs[soq])
    o.data.materials.clear()
    o.data.materials.append(novo)
    for p in o.data.polygons:
        p.material_index = 0
    return novo


def vidro(nome, c='#ffffff', alfa=0.16, rug=0.04):
    m = bpy.data.materials.new(nome)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = cor(c)
    b.inputs['Alpha'].default_value = alfa
    b.inputs['Roughness'].default_value = rug
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        pass
    return m


def tri(objs):
    return sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)


def exporta(nome, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    os.makedirs(f'{AQUI}/sai', exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=f'{AQUI}/sai/{nome}.glb', export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=82, export_animations=False)
    bpy.ops.wm.save_as_mainfile(filepath=f'{AQUI}/sai/{nome}.blend')
    diz(nome, 'triangulos', tri(objs), 'glb', os.path.getsize(f'{AQUI}/sai/{nome}.glb') // 1024, 'KB')


def foto(nome, alvo_z=0.035, dist=0.32, alt=0.14, amostras=40, lado=640, ang=-0.6):
    """retrato rapido para conferir o modelo"""
    s = bpy.context.scene
    s.render.resolution_x = s.render.resolution_y = lado
    s.cycles.samples = amostras
    s.cycles.use_denoising = True
    w = s.world
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND') if w.node_tree and any(x.type == 'BACKGROUND' for x in w.node_tree.nodes) else None
    if bg:
        bg.inputs[0].default_value = cor('#8a5a3a')
        bg.inputs[1].default_value = 0.55
    for (x, y, z), e, t in (((-0.35, -0.3, 0.5), 7, 0.25), ((0.45, 0.1, 0.3), 2.2, 0.3), ((0.0, 0.5, 0.4), 4, 0.2)):
        l = bpy.data.lights.new('luz', 'AREA')
        l.energy = e
        l.size = t
        lo = bpy.data.objects.new('luz', l)
        lo.location = (x, y, z)
        lo.rotation_euler = (Vector((0, 0, alvo_z)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.collection.objects.link(lo)
    ch = malha('chao', [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)])
    mt = Mat('chao')
    mt.cor('#fb7a14').rug(0.6)
    veste(ch, mt)
    c = bpy.data.cameras.new('cam')
    c.lens = 60
    co = bpy.data.objects.new('cam', c)
    co.location = (dist * math.sin(ang), -dist * math.cos(ang), alt)
    co.rotation_euler = (Vector((0, 0, alvo_z)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(co)
    s.camera = co
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.render.filepath = f'{AQUI}/sai/{nome}.png'
    bpy.ops.render.render(write_still=True)
    diz('foto', nome)
