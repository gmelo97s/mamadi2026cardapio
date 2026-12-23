import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import random
import cv2

QUAL = sys.argv[1]
RAPIDO = 'rapido' in sys.argv
s = limpa()
random.seed(7)
NOME = {'caipirinha': 'caipirinha', 'gaga': 'bad-romance'}[QUAL]

# ceu em degrade: claro em cima e de um lado, quente embaixo
w = s.world
try:
    w.use_nodes = True
except Exception:
    pass
nt = w.node_tree
nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
rmp = nt.nodes.new('ShaderNodeValToRGB')
soma = nt.nodes.new('ShaderNodeMath')
soma.operation = 'MULTIPLY_ADD'
bg = nt.nodes.new('ShaderNodeBackground')
out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs['X'], soma.inputs[0])
soma.inputs[1].default_value = -0.28
nt.links.new(sep.outputs['Z'], soma.inputs[2])
mm = nt.nodes.new('ShaderNodeMapRange')
mm.inputs['From Min'].default_value = -0.7
mm.inputs['From Max'].default_value = 0.8
nt.links.new(soma.outputs[0], mm.inputs[0])
nt.links.new(mm.outputs[0], rmp.inputs[0])
e = rmp.color_ramp.elements
e[0].position, e[0].color = 0.0, cor('#c9ab7e' if QUAL == 'caipirinha' else '#7a4a2c')
e[1].position, e[1].color = 1.0, cor('#ffffff')
k = e.new(0.45)
k.color = cor('#f0e4cc' if QUAL == 'caipirinha' else '#d8b48c')
nt.links.new(rmp.outputs[0], bg.inputs[0])
bg.inputs[1].default_value = 1.45 if QUAL == 'caipirinha' else 1.25
nt.links.new(bg.outputs[0], out.inputs[0])
s.cycles.max_bounces = 14
s.cycles.transmission_bounces = 12
s.cycles.glossy_bounces = 3
s.cycles.diffuse_bounces = 2
s.cycles.caustics_refractive = True
s.cycles.sample_clamp_indirect = 4


def transp(nome, c, ior, trans=1.0, rug=0.0):
    m = Mat(nome)
    m.cor(c).rug(rug)
    m.b.inputs['Transmission Weight'].default_value = trans
    m.b.inputs['IOR'].default_value = ior
    return m


def pele_com_uv(nome, perfil, seg):
    """superficie de torno com UV aberta (volta, comprimento): alvo para assar o que se ve atraves do vidro"""
    comp = [0]
    for (r0, z0), (r1, z1) in zip(perfil, perfil[1:]):
        comp.append(comp[-1] + math.hypot(r1 - r0, z1 - z0))
    vs = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z) for r, z in perfil for k in range(seg)]
    fs, uv = [], []
    for i in range(len(perfil) - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
            u0, u1, v0, v1 = k / seg, (k + 1) / seg, comp[i] / comp[-1], comp[i + 1] / comp[-1]
            uv.append(((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
    m = bpy.data.meshes.new(nome)
    m.from_pydata(vs, [], fs)
    l = m.uv_layers.new(name='uv')
    for p, q in zip(m.polygons, uv):
        p.use_smooth = True
        for li, c in zip(p.loop_indices, q):
            l.data[li].uv = c
    o = bpy.data.objects.new(nome, m)
    bpy.context.collection.objects.link(o)
    return o


def assa_visto(alvo, fontes, nome, larg, alt, amostras, saida=0.004, dentro=0.02):
    """fotografa cada ponto das pecas de verdade de frente e grava na pele simples"""
    i = bpy.data.images.new(nome, larg, alt, alpha=False)
    m = bpy.data.materials.new(nome)
    try:
        m.use_nodes = True
    except Exception:
        pass
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    n.image = i
    m.node_tree.nodes.active = n
    alvo.data.materials.clear()
    alvo.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT')
    for f in fontes:
        f.select_set(True)
    alvo.select_set(True)
    bpy.context.view_layer.objects.active = alvo
    s.cycles.samples = amostras
    s.render.bake.margin = 6
    bpy.ops.object.bake(type='COMBINED', use_selected_to_active=True, cage_extrusion=saida, max_ray_distance=dentro)
    a = np.array(i.pixels[:], dtype=np.float32).reshape(alt, larg, 4)
    b = (np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8)
    b = cv2.fastNlMeansDenoisingColored(b, None, 5, 5, 5, 13)
    a[..., :3] = b.astype(np.float32) / 255
    a[..., 3] = 1
    i.pixels[:] = a.ravel()
    i.update()
    i.filepath_raw = f'{AQUI}/tex/{nome}.png'
    i.file_format = 'PNG'
    i.save()
    diz('assou visto', nome)
    return i


def pronto(nome, img=None, c='#ffffff', rug=0.1, brilho=0.3, alfa=1.0):
    m = bpy.data.materials.new(nome)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rug
    if img:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        m.node_tree.links.new(n.outputs[0], b.inputs['Base Color'])
        if brilho:
            m.node_tree.links.new(n.outputs[0], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = brilho
    else:
        b.inputs['Base Color'].default_value = cor(c)
    if alfa < 1:
        b.inputs['Alpha'].default_value = alfa
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    return m


# ---------- frutas ----------
def mat_citrico(nome, casca='#4c8f1f', polpa=('#8fb52e', '#c9dd6a'), R=0.024, gomos=9, eixo='Z'):
    """corte de limao: casca, parte branca e gomos, por coordenada local do objeto"""
    m = Mat(nome)
    tc = m.no('ShaderNodeTexCoord')
    sp = m.no('ShaderNodeSeparateXYZ')
    m.liga(tc.outputs['Object'], sp.inputs[0])
    x, y, z = sp.outputs['X'], sp.outputs['Y'], sp.outputs['Z']
    if eixo == 'X':
        x, z = z, x
    r = m.conta('SQRT', m.conta('ADD', m.conta('MULTIPLY', x, x), m.conta('MULTIPLY', y, y)))
    a = m.conta('ARCTAN2', y, x)
    g = m.conta('ABSOLUTE', m.conta('SINE', m.conta('MULTIPLY', a, gomos / 2)))
    r3 = m.conta('SQRT', m.conta('ADD', m.conta('MULTIPLY', r, r), m.conta('MULTIPLY', m.conta('MULTIPLY', z, z), 0.857)))
    rr = m.conta('DIVIDE', r3, R)
    rc = m.conta('DIVIDE', r, R)
    n = m.ruido(900, 4, 1.2, tc.outputs['Object'])
    fio = m.conta('ADD', m.conta('MULTIPLY', n, 0.8), m.conta('MULTIPLY', rr, 0.35))
    p = m.rampa(fio, [(0.35, polpa[0]), (0.75, polpa[1])])
    parede = m.mapa(m.conta('MULTIPLY', g, rc), 0.05, 0.11, 1, 0) if gomos else 0.0
    c = m.mistura(parede, p, '#eef2c8')
    c = m.mistura(m.mapa(rc, 0.07, 0.12, 1, 0), c, '#f3f4d6')
    c = m.mistura(m.mapa(rr, 0.86, 0.90, 0, 1), c, '#f1f3cf')
    c = m.mistura(m.mapa(rr, 0.945, 0.965, 0, 1), c, casca)
    m.cor(c).rug(0.28)
    return m


def fatia(nome, R=0.026, h=0.005, corte=True):
    pf = [(0, -h / 2), (R * 0.93, -h / 2), (R, -h * 0.28), (R, h * 0.28), (R * 0.93, h / 2), (0, h / 2)]
    pf = [pf[0], (R * 0.4, -h / 2), (R * 0.7, -h / 2), *pf[1:-1], (R * 0.7, h / 2), (R * 0.4, h / 2), pf[-1]]
    return torno(nome, pf, 72, fecha=False)


def cunha(nome, R=0.023, abre=1.5):
    """gomo grande de limao: pedaco de esfera"""
    vs, fs = [], []
    A, B = 14, 18
    for i in range(A + 1):
        a = abre * i / A
        for j in range(B + 1):
            t = math.pi * j / B
            vs.append((R * math.sin(t) * math.cos(a), R * math.sin(t) * math.sin(a), R * 1.08 * math.cos(t)))
    n = len(vs)
    for i in range(A):
        for j in range(B):
            p = i * (B + 1) + j
            fs.append((p, p + 1, p + B + 2, p + B + 1))
    for lado, i in ((0, 0), (1, A)):
        c = len(vs)
        vs.append((0, 0, 0))
        for j in range(B):
            p = i * (B + 1) + j
            fs.append((c, p + 1, p) if lado == 0 else (c, p, p + 1))
    return malha(nome, vs, fs, suave=False)


def gelo(nome, l, sem):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=l)
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=l * 0.17, segments=3, affect='EDGES', profile=0.6)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        d = noise.noise(v.co * 90 + Vector((sem, sem * 2, 0)))
        v.co *= 1 + 0.045 * d
    m = bpy.data.meshes.new(nome)
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(nome, m)
    bpy.context.collection.objects.link(o)
    return o


def manta(nome, objs, R, z_liq, aneis=46, seg=112, teto=0.2):
    """pele que cobre o topo da bebida, acompanhando gelo e fruta que passam do liquido"""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    bvs = []
    for o in objs:
        oe = o.evaluated_get(dg)
        me = oe.to_mesh()
        vs = [o.matrix_world @ v.co for v in me.vertices]
        bvs.append(BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in me.polygons]))
        oe.to_mesh_clear()
    vs, fs, uvs = [], [], []
    for i in range(aneis + 1):
        r = R * (i / aneis) ** 0.9
        for k in range(seg):
            a = 2 * math.pi * k / seg
            x, y = r * math.cos(a), r * math.sin(a)
            z = z_liq
            for b in bvs:
                h = b.ray_cast(Vector((x, y, teto)), Vector((0, 0, -1)))
                if h[0] is not None and h[0].z > z:
                    z = h[0].z
            vs.append((x, y, z if i < aneis else z_liq))
    for i in range(aneis):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, (i + 1) * seg + k, (i + 1) * seg + k2, i * seg + k2))
    m = bpy.data.meshes.new(nome)
    m.from_pydata(vs, [], fs)
    l = m.uv_layers.new(name='uv')
    for p in m.polygons:
        p.use_smooth = True
        for li, vi in zip(p.loop_indices, p.vertices):
            x, y, _ = vs[vi]
            l.data[li].uv = (0.5 + 0.49 * x / R, 0.5 + 0.49 * y / R)
    o = bpy.data.objects.new(nome, m)
    bpy.context.collection.objects.link(o)
    return o


AM = 20 if RAPIDO else 28
LADO = 512 if RAPIDO else 1024

if QUAL == 'caipirinha':
    H, RB, RT, Z = 0.092, 0.0325, 0.0405, 0.0765

    def Re(z):
        return RB + (RT - RB) * (z / H) ** 1.1

    fora = [(0, 0.0), (RB - 0.004, 0.0), (RB - 0.0008, 0.0010)] + [(Re(z), z) for z in np.linspace(0.004, H - 0.0008, 22)] + [(RT - 0.0006, H), (RT - 0.0016, H)]
    dentro = [(Re(z) - 0.0023, z) for z in np.linspace(H - 0.001, 0.014, 20)] + [(RB - 0.006, 0.0112), (0.012, 0.0105), (0, 0.0105)]
    copo = veste(torno('copo', fora + dentro, 128, fecha=False), transp('vidro', '#fbfffb', 1.46))
    liq = [(0, 0.0109), (0.012, 0.0109), (RB - 0.0062, 0.0116)] + [(Re(z) - 0.0026, z) for z in np.linspace(0.0142, Z, 18)] + [(RT * 0.6, Z), (0, Z)]
    beb = veste(torno('bebida', liq, 128, fecha=False), transp('caipirinha', '#eaf2bd', 1.24, 0.86, 0.03))
    from mathutils import Matrix
    RL = 0.0215
    ml = mat_citrico('limao', casca='#3f9a1c', polpa=('#8fc22e', '#d3ea74'), R=RL, gomos=0)
    pecas = []
    # (volta, altura, giro, corte): corte=1 mostra a polpa encostada no vidro; 0 mostra a casca
    for i, (a, z, gira, corte) in enumerate([(-1.95, 0.031, 0.35, 1), (-0.95, 0.046, -0.5, 1), (0.15, 0.030, 0.2, 0), (1.05, 0.049, 0.6, 1), (2.05, 0.031, -0.3, 1), (3.05, 0.047, 0.4, 0), (-2.75, 0.052, -0.9, 1)]):
        o = veste(cunha(f'gomo{i}', RL, 1.35), ml)
        if corte:
            d = Re(z) - 0.0052
            M = Matrix.Translation((d * math.cos(a), d * math.sin(a), z)) @ Matrix.Rotation(a + math.pi / 2, 4, 'Z') @ Matrix.Rotation(0.13, 4, 'X') @ Matrix.Rotation(gira, 4, 'Y') @ Matrix.Translation((-RL * 0.46, 0, 0))
        else:
            d = Re(z) - RL - 0.0045
            M = Matrix.Translation((d * math.cos(a), d * math.sin(a), z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(gira, 4, 'X') @ Matrix.Rotation(-1.35 / 2, 4, 'Z')
        o.matrix_world = M
        pecas.append(o)
    mg = transp('gelo', '#ffffff', 1.22, 0.86, 0.06)
    for i, (x, y, z, rx, rz, l) in enumerate([(-0.013, -0.012, 0.0725, 0.35, 0.3, 0.0225), (0.0135, -0.009, 0.0735, -0.3, 1.1, 0.0215), (0.001, 0.0145, 0.0725, 0.5, 2.0, 0.0225), (-0.012, 0.008, 0.050, 0.9, 0.7, 0.021), (0.014, 0.006, 0.0545, 0.2, 0.2, 0.020), (0.0, -0.014, 0.034, 0.7, 1.7, 0.020)]):
        o = veste(gelo(f'gelo{i}', l, i * 3.1), mg)
        o.location, o.rotation_euler = (x, y, z), (rx, rx * 0.6, rz)
        pecas.append(o)
    bpy.context.view_layer.update()
    pele = pele_com_uv('parede', [(RB - 0.004, 0.0), (RB - 0.0008, 0.0010)] + [(Re(z) + 0.00005, z) for z in np.linspace(0.004, Z, 20)], 96)
    topo = manta('topo', [o for o in pecas], RT - 0.0030, Z, teto=0.2)
    imgp = assa_visto(pele, [copo, beb] + pecas, NOME + '-parede', LADO, LADO // 2, AM, 0.003, 0.02)
    imgt = assa_visto(topo, [beb] + pecas, NOME + '-topo', LADO // 2, LADO // 2, AM, 0.004, 0.02)
    veste(pele, pronto('parede', imgp, rug=0.06, brilho=0.35))
    veste(topo, pronto('topo', imgt, rug=0.12, brilho=0.30))
    aro = veste(torno('aro', [(Re(z), z) for z in np.linspace(Z, H - 0.0008, 6)] + [(RT - 0.0006, H), (RT - 0.0016, H)] + [(Re(z) - 0.0023, z) for z in np.linspace(H - 0.001, Z, 6)], 96, fecha=False), pronto('aro', c='#f4fbf4', rug=0.03, alfa=0.24))
    fundo = veste(torno('fundo', [(0, 0.0002), (RB - 0.004, 0.0002)], 64, fecha=False), pronto('fundo', c='#c9d59a', rug=0.2))
    rod = veste(fatia('rodela', 0.0265, 0.0052), mat_citrico('rodela', casca='#3f9a1c', polpa=('#9cc93a', '#dcef86'), R=0.0265, gomos=9))
    rod.rotation_euler = (math.radians(84), 0, math.radians(38))
    ar = math.radians(38)
    rod.location = ((RT - 0.001) * math.cos(ar) , (RT - 0.001) * math.sin(ar), H + 0.0045)
    aplica(rod)
    desdobra(rod, 0.01)
    assa(rod, NOME + '-rodela', 512, ao=0.4, amostras=16, dist=0.01, normal=False)
    fim = [pele, topo, aro, fundo, rod]
    tira = [copo, beb] + pecas
    cam = dict(alvo_z=0.05, dist=0.34, alt=0.17)
else:
    H, Z = 0.128, 0.1215
    # taca: pe, haste e bojo
    bojo_f = curva([(0.0042, 0.0660), (0.0085, 0.0705), (0.0210, 0.0778), (0.0350, 0.0885), (0.0445, 0.1025), (0.0490, 0.1165), (0.0500, H - 0.0006)], 6)
    bojo_d = [(max(0, r - 0.0014), z + 0.0010) for r, z in bojo_f][::-1]
    bojo_d = [(r, min(z, H)) for r, z in bojo_d if r > 0.004] + [(0, 0.0725)]
    copo = veste(torno('bojo', [(0, 0.0655)] + bojo_f + bojo_d, 128, fecha=False), transp('vidro', '#ffffff', 1.46))
    inter = [(r, z) for r, z in bojo_d[::-1] if z < 0.1105]
    rl = np.interp(0.1105, [z for _, z in bojo_d[::-1]], [r for r, _ in bojo_d[::-1]])
    mb = transp('morango', '#c00a1a', 1.33, 0.34, 0.05)
    beb = veste(torno('bebida', [(max(0, r - 0.0003), z + 0.0002) for r, z in inter] + [(rl - 0.0003, 0.1105), (0, 0.1105)], 128, fecha=False), mb)
    # espuma de gengibre
    me = Mat('espuma')
    ne = me.ruido(700, 3)
    pi = me.voronoi(520)
    nb = me.ruido(160, 3)
    po = me.conta('MULTIPLY', me.mapa(pi, 0.10, 0.17, 1, 0), me.mapa(nb, 0.46, 0.56, 0, 1))
    me.cor(me.mistura(po, me.rampa(ne, [(0.3, '#f6ead9'), (0.7, '#fffaf0')]), '#c81e2c')).rug(0.75).relevo(ne, 0.35, 0.0005)
    ri = [r for r, z in bojo_d[::-1]]
    zi = [z for r, z in bojo_d[::-1]]
    esp = [(0, 0.1108)] + [(np.interp(z, zi, ri) - 0.0004, z) for z in np.linspace(0.1108, Z, 6)] + [(0.0462, Z + 0.0020), (0.0400, Z + 0.0034), (0.0250, Z + 0.0044), (0.0100, Z + 0.0048), (0, Z + 0.0049)]
    espuma = veste(torno('espuma', esp, 112, lambda x, y, z, i: (x, y, z + (0.0008 * fbm((x, y, z), 70, 3, 2) if i > 6 else 0)), fecha=False), me)
    pele = pele_com_uv('parede', [(r + 0.00005, z) for r, z in bojo_f if z <= Z + 0.001], 96)
    imgp = assa_visto(pele, [copo, beb, espuma], NOME + '-parede', LADO, LADO // 2, AM, 0.003, 0.02)
    veste(pele, pronto('parede', imgp, rug=0.05, brilho=0.30))
    # suspiro
    vs, fs = [], []
    P, S = 46, 84
    for i in range(P + 1):
        t = i / P
        r0 = 0.0128 * (1 - t) ** 0.72 * (1 + 0.32 * math.sin(math.pi * min(1, t * 1.5))) + 0.0002
        z = 0.0225 * t ** 0.92
        for k in range(S):
            a = 2 * math.pi * k / S
            r = r0 * (1 + 0.17 * math.cos(7 * (a + t * 2.6)) * (1 - t * 0.5))
            vs.append((r * math.cos(a) + 0.0016 * t ** 3, r * math.sin(a), z))
    for i in range(P):
        for k in range(S):
            k2 = (k + 1) % S
            fs.append((i * S + k, i * S + k2, (i + 1) * S + k2, (i + 1) * S + k))
    fs.append(tuple(range(S - 1, -1, -1)))
    fs.append(tuple(P * S + k for k in range(S)))
    susp = malha('suspiro', vs, fs)
    susp.location = (0.002, -0.004, Z + 0.0038)
    ms = Mat('suspiro')
    ms.cor(ms.rampa(ms.ruido(300, 3), [(0.3, '#f7ecd8'), (0.7, '#fffdf6')])).rug(0.62)
    veste(susp, ms)
    # morangos na borda
    mor = []
    mm1 = Mat('morango-casca')
    tco = mm1.no('ShaderNodeTexCoord')
    v = mm1.voronoi(390, tco.outputs['Object'])
    nz = mm1.ruido(60, 3)
    zz = mm1.no('ShaderNodeSeparateXYZ')
    mm1.liga(tco.outputs['Object'], zz.inputs[0])
    b0 = mm1.mistura(mm1.mapa(zz.outputs['Z'], 0.010, 0.016, 0, 0.4), mm1.rampa(nz, [(0.3, '#8e0410'), (0.7, '#c60d18')]), '#e8806a')
    mm1.cor(mm1.mistura(mm1.mapa(v, 0.06, 0.15, 0.9, 0), b0, '#e9b44c')).rug(0.24).relevo(mm1.mapa(v, 0.0, 0.34, 0, 1), 0.8, 0.0014)
    mf = Mat('folha')
    mf.cor(mf.rampa(mf.ruido(200, 3), [(0.3, '#2f6b1c'), (0.7, '#5b9b32')])).rug(0.5)
    for q, (ang, inc) in enumerate(((math.radians(-158), 0.5), (math.radians(-22), -0.45))):
        cp = curva([(0, -0.0165), (0.0055, -0.0140), (0.0105, -0.0060), (0.0128, 0.0040), (0.0112, 0.0110), (0.0060, 0.0145), (0, 0.0150)], 6)
        o = torno(f'mor{q}', cp, 64, lambda x, y, z, i: (x * (1 + 0.05 * fbm((x, y, z), 60, 2, q * 5)), y * (1 + 0.05 * fbm((x, y, z), 60, 2, q * 5)), z), fecha=False)
        veste(o, mm1)
        fv, ff = [], []
        for n in range(8):
            a0 = 2 * math.pi * n / 8 + q
            b = len(fv)
            for i in range(6):
                t = i / 5
                r = 0.0015 + 0.0125 * t
                lw = 0.0034 * math.sin(math.pi * min(1, 0.18 + t * 0.82)) * (1 - t * 0.35)
                z = 0.0152 + 0.0018 * math.sin(t * 2.6) - 0.0040 * t ** 2.2 + 0.0012 * ((n % 2) * 2 - 1) * t
                for sgn in (-1, 0, 1):
                    fv.append((r * math.cos(a0) - sgn * lw * math.sin(a0), r * math.sin(a0) + sgn * lw * math.cos(a0), z - 0.0005 * abs(sgn)))
            for i in range(5):
                for c in range(2):
                    p = b + i * 3 + c
                    ff.append((p, p + 1, p + 4, p + 3))
        fo = veste(malha(f'fol{q}', fv, ff), mf)
        modifica(fo, 'SOLIDIFY', thickness=0.0006)
        for ob in (o, fo):
            ob.rotation_euler = (inc * 0.4, inc, ang * 0.3)
            ob.location = (0.0500 * math.cos(ang), 0.0500 * math.sin(ang), H + 0.0055)
        mor += [o, fo]
    pe = [(0, 0.0), (0.0335, 0.0), (0.0345, 0.0006), (0.0338, 0.0014)] + curva([(0.0300, 0.0020), (0.0120, 0.0042), (0.0052, 0.0090), (0.0036, 0.0200), (0.0034, 0.0400), (0.0037, 0.0560), (0.0044, 0.0662)], 5) + [(0, 0.0668)]
    haste = veste(torno('haste', pe, 72, fecha=False), pronto('haste', c='#f3f6fa', rug=0.03, alfa=0.34))
    aro = veste(torno('aro', [(np.interp(z, [q[1] for q in bojo_f], [q[0] for q in bojo_f]), z) for z in np.linspace(Z + 0.001, H - 0.0006, 4)] + [(0.0496, H), (0.0488, H)] + [(np.interp(z, zi, ri), z) for z in np.linspace(H - 0.0006, Z + 0.001, 4)], 96, fecha=False), pronto('aro', c='#ffffff', rug=0.03, alfa=0.26))
    solidos = junta([espuma, susp] + mor, 'cobertura')
    desdobra(solidos, 0.004)
    assa(solidos, NOME + '-cima', LADO, ao=0.6, amostras=28, dist=0.015)
    fim = [pele, solidos, haste, aro]
    tira = [copo, beb]
    cam = dict(alvo_z=0.075, dist=0.42, alt=0.20)

for o in tira:
    bpy.data.objects.remove(o, do_unlink=True)
if not RAPIDO:
    exporta(NOME, fim)
foto(NOME + ('-rapido' if RAPIDO else ''), amostras=20, lado=560, **cam)
