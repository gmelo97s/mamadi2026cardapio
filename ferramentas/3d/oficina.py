# oficina: pecas prontas para montar qualquer item do cardapio em 3D, em tamanho real (metros)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
from base import cor as tinta
from limpa import limpa as tiraruido
import random, io, json, struct
from mathutils import Matrix, Euler, Quaternion
from mathutils.bvhtree import BVHTree

R = random.Random(7)
G = -math.pi / 2                                   # frente do modelo


def rot(x=0, y=0, z=0):
    return Euler((x, y, z)).to_matrix().to_4x4()


def lugar(x=0, y=0, z=0, rx=0, ry=0, rz=0, e=1):
    return Matrix.Translation((x, y, z)) @ rot(rx, ry, rz) @ Matrix.Scale(e, 4)


# ---------- moldes: cada peca guarda a propria posicao (textura solida) e mascaras ----------
def marca(o, m=None):
    """grava a posicao local em 'p' (cm) e mascaras em 'm'; m(co, i) -> (r, g, b)"""
    me = o.data; n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    a = me.color_attributes.get('p') or me.color_attributes.new('p', 'FLOAT_COLOR', 'POINT')
    v = np.concatenate([co * 100, np.zeros((n, 1), np.float32)], 1); a.data.foreach_set('color', v.astype(np.float32).ravel())
    if m is not None:
        b = me.color_attributes.get('m') or me.color_attributes.new('m', 'FLOAT_COLOR', 'POINT')
        w = np.ones((n, 4), np.float32)
        for i, c in enumerate(co): w[i, :3] = m(c, i)
        b.data.foreach_set('color', w.ravel())
    return o


def poe(molde, mat4, idn=None):
    """copia do molde com numero proprio (a textura nao se repete de uma peca para outra)"""
    me = molde.data.copy(); o = bpy.data.objects.new(molde.name, me); bpy.context.collection.objects.link(o)
    o.matrix_world = mat4
    a = me.color_attributes.get('p')
    if a:
        n = len(me.vertices); v = np.empty(n * 4, np.float32); a.data.foreach_get('color', v); v = v.reshape(-1, 4); v[:, 3] = R.random() * 40 if idn is None else idn; a.data.foreach_set('color', v.ravel())
    return o


def some(*os_):
    for o in os_: bpy.data.objects.remove(o, do_unlink=True)


class M(Mat):
    """material com textura presa na peca: .loc = posicao local em cm (com sorteio por peca), .r .g .b = mascaras"""
    def __init__(s, nome):
        super().__init__(nome)
        p = s.no('ShaderNodeVertexColor', layer_name='p'); s.crua = p.outputs['Color']
        soma = s.no('ShaderNodeVectorMath', operation='ADD'); comb = s.no('ShaderNodeCombineXYZ')
        s.id = p.outputs['Alpha']
        for i, k in enumerate((1.0, 2.7, 5.1)): s.liga(s.conta('MULTIPLY', s.id, k), comb.inputs[i])
        s.liga(p.outputs['Color'], soma.inputs[0]); s.liga(comb.outputs[0], soma.inputs[1]); s.loc = soma.outputs[0]
        x = s.no('ShaderNodeSeparateXYZ'); s.liga(p.outputs['Color'], x.inputs[0]); s.x, s.y, s.z = x.outputs
        m = s.no('ShaderNodeVertexColor', layer_name='m'); x = s.no('ShaderNodeSeparateXYZ'); s.liga(m.outputs['Color'], x.inputs[0]); s.r, s.g, s.b_ = x.outputs
        s.sorte = s.conta('FRACT', s.conta('MULTIPLY', s.id, 7.31))

    def nz(s, esc, det=4, dist=0.0, rug=.55): return s.ruido(esc, det, dist, s.loc, rug)
    def vz(s, esc): return s.voronoi(esc, s.loc)
    def soma(s, *a):
        x = a[0]
        for y in a[1:]: x = s.conta('ADD', x, y)
        return x
    def vezes(s, a, b): return s.conta('MULTIPLY', a, b)
    def tom(s, c, k=.25, esc=None):
        """clareia/escurece por peca"""
        f = s.mapa(s.sorte, 0, 1, 1 - k, 1 + k * .5); x = s.no('ShaderNodeVectorMath', operation='SCALE'); s.liga(c, x.inputs[0]); s.liga(f, x.inputs['Scale']); return x.outputs[0]


# ---------- formas ----------
def vivo(o, ang=34):
    """quina viva onde a malha dobra mais que ang"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang): e.smooth = False
    bm.to_mesh(o.data); bm.free(); return o


def barra(nome, c, l, a, seg=5, bisel=.12, curva_=0.0, afina=0.0, torce=0.0, sem=0.0, ruga=.05):
    """palito: comprimento c (x), largura l (y), altura a (z), cantos quebrados; m.r = quina, m.g = ponta"""
    b = bisel * min(l, a); cont = [(-l / 2 + b, -a / 2), (l / 2 - b, -a / 2), (l / 2, -a / 2 + b), (l / 2, a / 2 - b), (l / 2 - b, a / 2), (-l / 2 + b, a / 2), (-l / 2, a / 2 - b), (-l / 2, -a / 2 + b)]
    vs, fs, qs = [], [], []; xs = [-1, -1 + 2 * b / c] + [-1 + 2 * b / c + (2 - 4 * b / c) * i / seg for i in range(1, seg)] + [1 - 2 * b / c, 1]; n = len(cont)
    for i, u in enumerate(xs):
        pt = i in (0, len(xs) - 1); k = (1 - afina * (u + 1) / 2) * (1 - (2 * b / min(l, a)) * .8 * pt)
        for y, z in cont:
            t = torce * u; y2, z2 = y * math.cos(t) - z * math.sin(t), y * math.sin(t) + z * math.cos(t)
            r = 1 + ruga * noise.noise(Vector((u * c * 60 + sem, y * 90, z * 90 + sem)))
            vs.append((u * c / 2, y2 * k * r, z2 * k * r + curva_ * (u * u - .33))); qs.append((min(1, abs(y) / (l / 2)) * min(1, abs(z) / (a / 2)), 1.0 if pt else 0.0, abs(u)))
    for i in range(len(xs) - 1):
        for j in range(n): fs.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    fs.append(tuple(range(n - 1, -1, -1))); fs.append(tuple((len(xs) - 1) * n + j for j in range(n)))
    o = malha(nome, vs, fs); qm = {tuple(round(q, 6) for q in v): c_ for v, c_ in zip(vs, qs)}; vivo(o)
    return marca(o, lambda co, i: qm.get(tuple(round(float(q), 6) for q in co), (0, 0, 0)))


def bloco(nome, c, l, a, k=.22, seg=3, ruga=.06, sem=0.0, esc=70, sub=1):
    """pedaco de carne, queijo, legume: caixa arredondada com ondulacao; m.r = altura 0..1, m.g = quina"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * c, v.co.y * l, v.co.z * a))
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=k * min(c, l, a), segments=seg, affect='EDGES', profile=.55)
    if sub: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .35 * min(c, l, a)], cuts=sub, use_grid_fill=True)
    for v in bm.verts:
        n = noise.noise(v.co * esc + Vector((sem, sem * 2, 1))) + .5 * noise.noise(v.co * esc * 2.3 + Vector((sem, 3, sem)))
        v.co += v.co.normalized() * n * ruga * min(c, l, a)
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
    return marca(o, lambda co, i: (co[2] / a + .5, sorted((abs(co[0]) * 2 / c, abs(co[1]) * 2 / l, abs(co[2]) * 2 / a))[1], 0))


def rodela(nome, R0, h, seg=28, oval=1.0, bisel=.12, onda=0.0, sem=0.0, aneis=3, furo=0.0):
    """fatia redonda; m.r = distancia do centro 0..1, m.g = casca (lado)"""
    b = bisel * h; pf = [(furo, -h / 2)] if furo else [(0, -h / 2)]
    pf += [(furo + (R0 - b - furo) * i / aneis, -h / 2) for i in range(1, aneis + 1)] + [(R0, -h / 2 + b), (R0, h / 2 - b)] + [(furo + (R0 - b - furo) * i / aneis, h / 2) for i in range(aneis, 0, -1)] + [(furo, h / 2) if furo else (0, h / 2)]
    if furo: pf.append(pf[0])
    d = lambda x, y, z, i: (x * oval * (1 + .02 * noise.noise(Vector((x * 60, y * 60, sem)))), y * (1 + .02 * noise.noise(Vector((x * 60, y * 60, sem + 4)))), z + onda * noise.noise(Vector((x * 40 + sem, y * 40, sem))))
    o = torno(nome, pf, seg, d, fecha=False)
    return marca(o, lambda c, i: (min(1, math.hypot(c[0] / oval, c[1]) / R0), 1.0 if math.hypot(c[0] / oval, c[1]) > R0 * .965 else 0.0, 0))


def tubo(nome, pts, raio, lados=6, achata=1.0, fim=True):
    """fio, haste, cebola: tubo por uma lista de pontos; raio numero ou funcao(t)"""
    P = [Vector(p) for p in pts]; vs, fs = [], []; n = len(P); up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); a = d.cross(up); a = a.normalized() if a.length > 1e-4 else Vector((1, 0, 0)); b = a.cross(d).normalized(); r = raio(i / (n - 1)) if callable(raio) else raio
        for k in range(lados):
            t = 2 * math.pi * k / lados; vs.append(tuple(p + a * r * math.cos(t) + b * r * achata * math.sin(t)))
    for i in range(n - 1):
        for k in range(lados): k2 = (k + 1) % lados; fs.append((i * lados + k, i * lados + k2, (i + 1) * lados + k2, (i + 1) * lados + k))
    if fim: fs.append(tuple(range(lados - 1, -1, -1))); fs.append(tuple((n - 1) * lados + k for k in range(lados)))
    return marca(malha(nome, vs, fs), lambda c, i: (0, 0, 0))


def esfera(nome, rx, ry, rz, seg=12, an=8, ruga=0.0, sem=0.0, esc=80):
    pf = [(math.sin(math.pi * i / an), -math.cos(math.pi * i / an)) for i in range(an + 1)]; pf[0] = (0, -1); pf[-1] = (0, 1)
    d = lambda x, y, z, i: tuple(Vector((x * rx, y * ry, z * rz)) * (1 + ruga * noise.noise(Vector((x * rx * esc + sem, y * ry * esc, z * rz * esc)))))
    return marca(torno(nome, pf, seg, d, fecha=False), lambda c, i: (c[2] / rz * .5 + .5, 0, 0))


def almofada(nome, c, l, a, nx=14, ny=9, aba=.10, garfo=0.0, sem=0.0, chato=.0):
    """pastel: travesseiro com aba; m.r = perto da aba, m.g = 1 em cima"""
    vs, fs, ms = [], [], []
    for lado in (1, -1):
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = 2 * i / nx - 1, 2 * j / ny - 1; q = max(abs(u) ** 1.0, abs(v)); du, dv = (1 - abs(u)) * c / 2, (1 - abs(v)) * l / 2; e = min(du, dv); ab = aba * l
                h = max(0, min(1, (e - ab) / (l * .28))); h = (1 - (1 - h) ** 2.2); z = a / 2 * h * (1 + .22 * noise.noise(Vector((u * 2.4 + sem, v * 2.4, lado + sem))))
                if e < ab: z += garfo * (1 + math.sin((u * c if dv < du else v * l) * 2 * math.pi / .0052)) * (1 if e < ab * .75 else 0)
                if e <= 1e-6: z = 0
                x, y = u * c / 2 * (1 - .012 * v * v), v * l / 2 * (1 - .03 * u * u)
                vs.append((x, y, lado * (max(0, z) * (1 if lado > 0 else 1 - chato) + (.0009 if e > 1e-6 else 0)))); ms.append((1 - min(1, e / (ab * 1.6)), 1.0 if lado > 0 else 0.0, 0))
        b = 0 if lado > 0 else (nx + 1) * (ny + 1)
        for j in range(ny):
            for i in range(nx):
                p = b + j * (nx + 1) + i; f = (p, p + 1, p + nx + 2, p + nx + 1); fs.append(f if lado > 0 else f[::-1])
    o = malha(nome, vs, fs); qm = {tuple(round(q, 6) for q in v): k for v, k in zip(vs, ms)}
    return marca(o, lambda co, i: qm.get(tuple(round(float(q), 6) for q in co), (0, 0, 0)))


def folha(nome, contorno, dobra=.25, cai=.3, n=6, esp=.0004):
    """folhinha: contorno [(t, meia largura)] no sentido x; dobra em V e cai na ponta"""
    vs, fs = [], []
    for i in range(n + 1):
        t = i / n; w = np.interp(t, [q[0] for q in contorno], [q[1] for q in contorno]); C = contorno[-1][2] if len(contorno[-1]) > 2 else .03; x = t * C; z = -cai * C * t * t
        for s in (-1, 0, 1): vs.append((x, s * w * C, z + dobra * w * C * abs(s) + .0006 * math.sin(t * 9) * abs(s)))
    for i in range(n):
        for c in (0, 1): p = i * 3 + c; fs.append((p, p + 3, p + 4, p + 1))
    o = malha(nome, vs, fs); modifica(o, 'SOLIDIFY', thickness=esp); aplica(o)
    return marca(o, lambda c, i: (0, abs(c[1]) * 100, 0))


def fatia_solida(nome, contorno, h, bisel=.0012, anel=None, ruga=.0004, sem=0.0):
    """extrusao de um contorno 2D (x,z) na direcao y, com miolo em leque; m.r = distancia da borda 0..1, m.g = lado"""
    n = len(contorno); C = Vector((sum(p[0] for p in contorno) / n, sum(p[1] for p in contorno) / n)); vs, fs, ms = [], [], []; niveis = [1.0, .93, .7, .4]
    for lado in (-1, 1):
        for k in niveis:
            for x, z in contorno:
                p = C + (Vector((x, z)) - C) * k; y = lado * (h / 2 - (bisel if k == 1.0 else 0) + ruga * noise.noise(Vector((p.x * 90 + sem, p.y * 90, lado * 3))) * (k < 1)); vs.append((p.x, y, p.y)); ms.append((1 - k, 0, 0))
        vs.append((C.x, lado * h / 2, C.y)); ms.append((1, 0, 0))
    m = len(niveis) * n + 1
    for s, lado in enumerate((-1, 1)):
        b = s * m
        for k in range(len(niveis) - 1):
            for i in range(n): j = (i + 1) % n; f = (b + k * n + i, b + k * n + j, b + (k + 1) * n + j, b + (k + 1) * n + i); fs.append(f if lado < 0 else f[::-1])
        for i in range(n): j = (i + 1) % n; f = (b + (len(niveis) - 1) * n + i, b + (len(niveis) - 1) * n + j, b + m - 1); fs.append(f if lado < 0 else f[::-1])
    for i in range(n): j = (i + 1) % n; fs.append((i, m + i, m + j, j))
    o = malha(nome, vs, fs); qm = {tuple(round(q, 6) for q in v): k for v, k in zip(vs, ms)}
    return marca(o, lambda co, i: qm.get(tuple(round(float(q), 6) for q in co), (0, 0, 0)))


def deita_fio(nome, xy, raio, sobre, mt, lados=6, achata=1.0, folga=0.0, liso_=5, idn=None):
    """cebola, fio de queijo, carne desfiada: linha no plano que cai por cima do que esta embaixo"""
    bv = sobre if isinstance(sobre, BVHTree) else arvore(sobre); r0 = raio(.5) if callable(raio) else raio; z = []
    for x, y in xy: p, _ = topo(bv, x, y); z.append((p.z if p is not None else 0) + r0 * .7 + folga)
    fechado = math.dist(xy[0], xy[-1]) < r0 * 3; b = np.array(z); s_ = b.copy()
    for _ in range(liso_):
        m = (np.roll(s_, 1) + np.roll(s_, -1)) / 2
        if not fechado: m[0], m[-1] = s_[0], s_[-1]
        s_ = np.maximum(m * .6 + s_ * .4, b)
    if fechado: s_[-1] = s_[0]
    o = tubo(nome, [(x, y, float(q)) for (x, y), q in zip(xy, s_)], raio, lados, achata, fim=not fechado); a = o.data.color_attributes['p']; idn = R.random() * 40 if idn is None else idn
    for v in a.data: v.color = (*v.color[:3], idn)
    mt and veste(o, mt); return o


def volta_xy(cx, cy, r, seg=24, oval=1.0, giro=0.0, sem=0.0, ab=6.2832, treme=.10):
    out = []
    for i in range(seg + 1): a = ab * i / seg; q = r * (1 + treme * noise.noise(Vector((math.cos(a) * 1.3 + sem, math.sin(a) * 1.3, sem)))); x, y = q * oval * math.cos(a), q * math.sin(a); out.append((cx + x * math.cos(giro) - y * math.sin(giro), cy + x * math.sin(giro) + y * math.cos(giro)))
    return out


# ---------- empilhar de verdade ----------
def derruba(pecas, fixos, passos=150, E=25, atrito=.85, massa=1.0, quique=0.0, forma='CONVEX_HULL', foge=.10):
    """solta as pecas e deixa a fisica arrumar; tudo aumentado E vezes para a conta ser estavel"""
    s = bpy.context.scene; fixos = [o for o in fixos if max(o.dimensions) > .012]; ini = [o.matrix_world.translation.copy() for o in pecas]   # graozinho nao segura ninguem
    if not s.rigidbody_world: bpy.ops.rigidbody.world_add()
    w = s.rigidbody_world; col = bpy.data.collections.new('fis'); w.collection = col; w.substeps_per_frame = 12; w.solver_iterations = 25; w.point_cache.frame_start = 1; w.point_cache.frame_end = passos + 2
    s.gravity = (0, 0, -9.81 * 3); ghosts = []
    for o, ativo in [(o, True) for o in pecas] + [(o, False) for o in fixos]:
        g = bpy.data.objects.new('g', o.data.copy()); esc = o.matrix_world.to_scale(); g.data.transform(Matrix.Diagonal((*(esc * E), 1))); s.collection.objects.link(g)
        t, q, _ = o.matrix_world.decompose(); g.rotation_mode = 'QUATERNION'; g.location = t * E; g.rotation_quaternion = q; col.objects.link(g); rb = g.rigid_body; rb.type = 'ACTIVE' if ativo else 'PASSIVE'; rb.collision_shape = forma if ativo else 'MESH'
        rb.friction = atrito; rb.restitution = quique; rb.mass = massa; rb.use_margin = True; rb.collision_margin = .004; rb.linear_damping = .18; rb.angular_damping = .5; ghosts.append(g)
    for f in range(1, passos + 1): s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for o, g in zip(pecas, ghosts):
        t, q, _ = g.evaluated_get(dg).matrix_world.decompose(); e = o.matrix_world.to_scale(); o.matrix_world = Matrix.LocRotScale(t / E, q, e)
    for g in ghosts: bpy.data.objects.remove(g, do_unlink=True)
    bpy.ops.rigidbody.world_remove(); s.frame_set(1); bpy.context.view_layer.update(); fora = [o for o, p in zip(pecas, ini) if (o.matrix_world.translation.xy - p.xy).length > foge or not -.002 < o.matrix_world.translation.z < p.z + .02]
    if fora:                                        # o que espirrou para longe sai da mesa
        diz('espirrou', len(fora)); pecas[:] = [o for o in pecas if o not in fora]
        for o in fora: bpy.data.objects.remove(o, do_unlink=True)
    return pecas


def cerca(raio, h=.2, z=0, seg=40, cx=0, cy=0, oval=1.0):
    """parede invisivel para a pilha nao escorrer do prato"""
    vs = [(cx + raio * oval * math.cos(2 * math.pi * k / seg), cy + raio * math.sin(2 * math.pi * k / seg), z + (h if j else 0)) for j in (0, 1) for k in range(seg)]
    return malha('cerca', vs, [(k, (k + 1) % seg, seg + (k + 1) % seg, seg + k) for k in range(seg)])


def monte(nome, raio, h, seg=40, an=8, pot=2.0, ruga=0.0, z=0.0, oval=1.0, sem=0.0, esc=40, borda=0.0):
    """monte arredondado: recheio de porcoes, arroz, farofa"""
    pf = [(raio * (1 - i / an), z + h * (1 - (1 - i / an) ** pot) + (borda if i == 0 else 0)) for i in range(an + 1)]; pf[-1] = (0, z + h)
    d = lambda x, y, zz, i: (x * oval * (1 + ruga * 1.2 * noise.noise(Vector((x * esc + sem, y * esc, sem)))), y * (1 + ruga * 1.2 * noise.noise(Vector((x * esc + sem, y * esc, sem + 5)))), zz + (h * ruga * (noise.noise(Vector((x * esc + sem, y * esc, sem + 2))) + .5 * noise.noise(Vector((x * esc * 2.6 + sem, y * esc * 2.6, sem)))) if i else 0))
    return marca(torno(nome, pf, seg, d, fecha=False), lambda c, i: ((c[2] - z) / h, 0, 0))


def arvore(objs):
    """juncao de malhas para tiros de raio"""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); vs, fs = [], []
    for o in objs:
        b = len(vs); W = o.matrix_world; me = o.data; vs += [W @ v.co for v in me.vertices]; fs += [tuple(b + i for i in p.vertices) for p in me.polygons]
    return BVHTree.FromPolygons(vs, fs)


def topo(bv, x, y, z0=.5):
    h = bv.ray_cast(Vector((x, y, z0)), Vector((0, 0, -1))); return (h[0], h[1]) if h[0] is not None else (None, None)


def semeia(alvo, moldes, n, onde, afunda=.0, esc=(.8, 1.2), deita=.35, minz=None):
    """espalha pedacinhos por cima do que ja esta no prato; onde() -> (x, y)"""
    bv = alvo if isinstance(alvo, BVHTree) else arvore(alvo); out = []; tent = 0
    while len(out) < n and tent < n * 6:
        tent += 1; x, y = onde(); p, nn = topo(bv, x, y)
        if p is None or nn.z < .12 or (minz is not None and p.z < minz): continue
        q = Vector((0, 0, 1)).rotation_difference((nn + Vector((R.uniform(-1, 1), R.uniform(-1, 1), 0)) * deita).normalized()); e = R.uniform(*esc)
        out.append(poe(R.choice(moldes), Matrix.LocRotScale(p + nn * afunda, q @ Euler((0, 0, R.uniform(0, 6.28))).to_quaternion(), (e, e, e))))
    return out


def disco(r, cx=0, cy=0, pot=.5): 
    def f():
        a, q = R.uniform(0, 6.2832), r * R.random() ** pot; return cx + q * math.cos(a), cy + q * math.sin(a)
    return f


def cobre(nome, objs, raio, h=.003, cx=0, cy=0, an=22, seg=64, liso=14, solta=.0025, escorre=1.0):
    """molho que derrete por cima: acompanha o que esta embaixo, com a beira arredondada; raio(a) -> alcance"""
    bv = arvore(objs); z = np.zeros((an + 1, seg)); pos = {}
    for i in range(an + 1):
        t = (i / an) ** .85
        for k in range(seg):
            a = 2 * math.pi * k / seg; r = t * raio(a); x, y = cx + r * math.cos(a), cy + r * math.sin(a); p, _ = topo(bv, x, y); z[i, k] = p.z if p is not None else 0.0; pos[i, k] = (x, y)
    base = z.copy(); s = z.copy()
    for _ in range(liso):                           # pano: alisa sem afundar no que esta embaixo
        m = s.copy(); m[1:-1] = (s[:-2] + s[2:] + np.roll(s, 1, 1)[1:-1] + np.roll(s, -1, 1)[1:-1]) / 4; m[-1] = (s[-2] + np.roll(s, 1, 1)[-1] + np.roll(s, -1, 1)[-1]) / 3; m[0] = s[1].mean(); s = np.maximum(m, base - .0006)
    vs, fs = [], []
    for i in range(an + 1):
        t = (i / an) ** .85; e = h * math.sqrt(max(0, 1 - t ** 6)) * escorre + (h * .25 * math.exp(-((t - .93) / .05) ** 2))
        for k in range(seg): x, y = pos[i, k]; vs.append((x, y, s[i, k] + e + .0004 * noise.noise(Vector((x * 90, y * 90, 1)))))
    for k in range(seg): x, y = pos[an, k]; vs.append((x - (x - cx) * .02, y - (y - cy) * .02, base[an, k] - solta))
    for i in range(an + 1):
        for k in range(seg): k2 = (k + 1) % seg; fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k)[::-1])
    return marca(malha(nome, vs, fs), lambda c, i: (0, 0, 0))


# ---------- fechar o modelo ----------
FINO = 1                                           # amostras do relevo e da aspereza: com 1, textura miuda vira pontinho escuro
def limpa_escondido(o, lim=.004, am=10):
    """apaga as faces que ninguem ve (dentro da pilha)"""
    me = o.data
    if me.color_attributes.get('ve'): me.color_attributes.remove(me.color_attributes['ve'])
    a = me.color_attributes.new('ve', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    s = bpy.context.scene; s.cycles.samples = am; s.world.light_settings.distance = .5
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if not me.materials: me.materials.append(bpy.data.materials.new('x'))
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    n = len(me.vertices); v = np.empty(n * 4, np.float32); me.color_attributes['ve'].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, 0]
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); mata = [f for f in bm.faces if max(v[q.index] for q in f.verts) < lim]; k = len(mata); bmesh.ops.delete(bm, geom=mata, context='FACES'); bm.to_mesh(me); bm.free(); me.color_attributes.remove(me.color_attributes['ve'])
    return k


def enxuga(objs, alvo):
    """reduz triangulos mantendo a proporcao entre as pecas"""
    t = tri(objs)
    if t <= alvo: return
    for o in objs:
        if tri([o]) < 60: continue
        modifica(o, 'DECIMATE', ratio=max(.08, alvo / t))
    for o in objs: aplica(o)


def assa3(o, nome, lado=1024, ao=.75, dist=.03, normal=True, rug=True, am=10):
    """cor + sombra de contato (sem ruido), aspereza e relevo; troca os materiais por um so"""
    s = bpy.context.scene; ims = {}; tipos = [('cor', 'DIFFUSE', lado), ('ao', 'AO', lado)] + ([('rug', 'ROUGHNESS', lado // 2)] if rug else []) + ([('nor', 'NORMAL', lado // 2)] if normal else [])
    nos = []
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = n; n.select = True; nos.append(n)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; s.world.light_settings.distance = dist
    for k, t, l in tipos:
        i = bpy.data.images.new(f'{nome}-{k}', l, l, alpha=False, float_buffer=(k in ('ao', 'cor')))
        if k != 'cor': i.colorspace_settings.name = 'Non-Color'
        ims[k] = i; s.render.bake.margin = max(3, l // 170)
        for n in nos: n.image = i
        s.cycles.samples = am if k == 'ao' else (3 if k == 'cor' else FINO); bpy.ops.object.bake(type=t, **(dict(pass_filter={'COLOR'}) if t == 'DIFFUSE' else {}))
    c = np.array(ims['cor'].pixels[:], np.float32).reshape(lado, lado, -1)[..., :3]; a = np.array(ims['ao'].pixels[:], np.float32).reshape(lado, lado, -1)[..., :1]; a = tiraruido(np.repeat(a, 3, 2))[..., :1]
    f = np.clip(1 - ao * (1 - np.clip(a, 0, 1)), .02, 1); c = c * np.concatenate([f ** .75, f, f ** 1.12], -1)   # sombra quente
    srgb = np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
    fim = bpy.data.images.new(f'{nome}-cor8', lado, lado, alpha=False); fim.pixels[:] = np.concatenate([np.clip(srgb, 0, 1), np.ones((lado, lado, 1), np.float32)], -1).astype(np.float32).ravel(); fim.update(); ims['cor'] = fim
    for k in ('cor', 'rug', 'nor'):
        if k in ims: ims[k].filepath_raw = f'{AQUI}/tex/{nome}-{k}.png'; ims[k].file_format = 'PNG'; ims[k].save()
    novo = bpy.data.materials.new(nome); novo.use_nodes = True; nt = novo.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    for k, soq in (('cor', 'Base Color'), ('rug', 'Roughness'), ('nor', 'Normal')):
        if k not in ims: continue
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = ims[k]
        if k == 'nor': nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
        else: nt.links.new(n.outputs[0], b.inputs[soq])
    o.data.materials.clear(); o.data.materials.append(novo)
    for p in o.data.polygons: p.material_index = 0
    while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
    return novo


def fecha(nome, objs, tris=9500, lado=1024, louca=(), lado_louca=512, ao=.8, dist=.03, normal=True, margem=.0025, esconde=True, retrato=None, vidros=(), louca_rica=False):
    """junta, tira o que nao aparece, enxuga, desdobra, assa e exporta"""
    partes = []; objs = list(objs)
    for o in objs + list(louca): aplica(o)
    diz('pecas', len(objs), 'triangulos', tri(objs))
    com = junta(objs, nome) if len(objs) > 1 else objs[0]; com.name = nome
    lo = (junta(list(louca), nome + '-louca') if len(louca) > 1 else louca[0]) if louca else None
    for o in (com, lo):
        if o: o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    if esconde: diz('escondidas', limpa_escondido(com))
    if tri([com]) > tris: enxuga([com], tris)
    for p in com.data.polygons: p.use_smooth = True
    desdobra(com, margem); diz('desdobrou', tri([com])); assa3(com, nome, lado, ao, dist, normal); diz('assou')
    if lo:
        if tri([lo]) > 5200: enxuga([lo], 5200)
        desdobra(lo, .006); assa3(lo, nome + '-louca', lado_louca, .9, dist * 1.3, louca_rica); diz('louca')
    partes = [com] + ([lo] if lo else []) + list(vidros)
    for v in vidros: aplica(v)
    exporta(nome, partes); emagrece(nome)
    if retrato: foto(nome, **retrato)
    return partes


def emagrece(nome, q=(80, 72, 78)):
    """regrava as texturas do GLB com a qualidade certa para cada uma"""
    import PIL.Image as I
    arq = f'{AQUI}/sai/{nome}.glb'; b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]; troca = {}
    for im in j.get('images', []):
        v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); p = I.open(io.BytesIO(bin_[o:o + v['byteLength']])).convert('RGB'); k = im.get('name', ''); f = io.BytesIO()
        qq = q[1] if 'rug' in k else q[2] if 'nor' in k else q[0]; p.save(f, 'JPEG', quality=qq, subsampling=0 if 'nor' in k else 2, optimize=True, progressive=False); troca[im['bufferView']] = f.getvalue(); im['mimeType'] = 'image/jpeg'
    sai = b''
    for i, bv in enumerate(j['bufferViews']):
        d = troca.get(i) or bin_[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]; sai += b'\0' * (-len(sai) % 4); bv['byteOffset'] = len(sai); bv['byteLength'] = len(d); sai += d
    sai += b'\0' * (-len(sai) % 4); j['buffers'][0]['byteLength'] = len(sai); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(arq, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(sai)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(sai), 0x004E4942) + sai); diz(nome, 'final', (28 + len(js) + len(sai)) // 1024, 'KB', [len(x) // 1024 for x in troca.values()])
