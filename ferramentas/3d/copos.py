# copos: vidro, liquido, gelo, espuma, frutas, garrafas e latas em tamanho real (metros).
# O que se ve atraves do vidro e tracado com luz de verdade e gravado na pele do copo.
from oficina import *
from materiais import *
from comidas import suspiro, move, verdinhos
import cv2, rotulos

NOMES = {}
def receita(f): NOMES[f.__name__.replace('_', '-')] = f; return f
AM = int(os.environ.get('AM', 12))


# ================= luz e vidro =================
def ceu(chao='#8f7458', meio='#eadfcc', alto='#ffffff', forca=1.2, faixas=1.0, n=3):
    """estudio em volta do copo: claro em cima, quente embaixo e tres janelas de luz"""
    s = bpy.context.scene; w = s.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    def mt(op, a, b=0.0):
        x = N('ShaderNodeMath'); x.operation = op
        for i, v in enumerate((a, b)): L(v, x.inputs[i]) if hasattr(v, 'is_output') else setattr(x.inputs[i], 'default_value', v)
        return x.outputs[0]
    def mr(v, a, b, c=0.0, d=1.0):
        x = N('ShaderNodeMapRange'); L(v, x.inputs['Value'])
        for k, q in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d)): x.inputs[k].default_value = q
        return x.outputs[0]
    sp = N('ShaderNodeSeparateXYZ'); L(N('ShaderNodeTexCoord').outputs['Generated'], sp.inputs[0]); x, y, z = sp.outputs; rp = N('ShaderNodeValToRGB'); e = rp.color_ramp.elements
    e[0].position, e[0].color = 0.0, tinta(chao); e[1].position, e[1].color = 1.0, tinta(alto); k = e.new(.45); k.color = tinta(meio); L(mr(z, -.7, .8), rp.inputs[0])
    f = mr(mt('SINE', mt('ADD', mt('MULTIPLY', mt('ARCTAN2', y, x), n), .6)), .30, .62); f = mt('MULTIPLY', f, mt('MULTIPLY', mr(z, .02, .14), mr(z, .60, .74, 1, 0)))
    bg = N('ShaderNodeBackground'); L(rp.outputs[0], bg.inputs[0]); L(mt('MULTIPLY', mt('ADD', mt('MULTIPLY', f, faixas), 1.0), forca), bg.inputs[1]); L(bg.outputs[0], N('ShaderNodeOutputWorld').inputs[0])
    c = s.cycles; c.max_bounces = 9; c.transmission_bounces = 8; c.glossy_bounces = 3; c.diffuse_bounces = 2; c.caustics_refractive = True; c.sample_clamp_indirect = 4


def transp(nome, c, ior=1.24, trans=.86, rug=0.0, ramo=None, luz=0.0):
    """vidro, gelo e bebida; ramo = [(altura em m, cor)] para bebida em camadas"""
    m = Mat(nome)
    if ramo: a, b = ramo[0][0], ramo[-1][0]; m.cor(m.rampa(m.mapa(m.eixo('Z'), a, b), [((z - a) / (b - a), k) for z, k in ramo]))
    else: m.cor(c)
    if nome in ('vidro', 'plastico'): m.b.inputs['Specular Tint'].default_value = (.22, .22, .22, 1)
    m.rug(rug); m.b.inputs['Transmission Weight'].default_value = trans; m.b.inputs['IOR'].default_value = ior
    if luz: m.b.inputs['Emission Color'].default_value = tinta(c); m.b.inputs['Emission Strength'].default_value = luz
    return m


def imagem(nome, a, cor_=True):
    """grava matriz (linha 0 = embaixo) como imagem do Blender e em tex/"""
    h, w = a.shape[:2]; i = bpy.data.images.new(nome, w, h, alpha=False)
    if not cor_: i.colorspace_settings.name = 'Non-Color'
    i.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), np.ones((h, w, 1), np.float32)], -1).astype(np.float32).ravel()); i.update(); i.filepath_raw = f'{AQUI}/tex/{nome}.png'; i.file_format = 'PNG'; i.save(); return i


RAS = bool(os.environ.get('RAS'))   # rascunho rapido


def assa_visto(alvo, fontes, nome, larg, alt, am=None, saida=.0025, dentro=.02, tipo='COMBINED', volta=True, sat=1.08, guarda=False, risca=None):
    """fotografa cada ponto das pecas de verdade, de frente, e grava na pele simples"""
    arq = f'{AQUI}/tex/{nome}.png'; s = bpy.context.scene
    if guarda and os.path.exists(arq):
        i = bpy.data.images.load(arq); i.name = nome
        if tipo == 'NORMAL': i.colorspace_settings.name = 'Non-Color'
        diz('reusou', nome); return i
    i = bpy.data.images.new(nome + '-hdr', larg, alt, alpha=False, float_buffer=True)
    if tipo == 'NORMAL': i.colorspace_settings.name = 'Non-Color'
    m = bpy.data.materials.new(nome + '-m'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = i; m.node_tree.nodes.active = n; alvo.data.materials.clear(); alvo.data.materials.append(m)
    for p in alvo.data.polygons: p.material_index = 0
    bpy.ops.object.select_all(action='DESELECT')
    for f in fontes: f.select_set(True)
    alvo.select_set(True); bpy.context.view_layer.objects.active = alvo; s.cycles.samples = am or AM; s.render.bake.margin = 5
    bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=saida, max_ray_distance=dentro, **(dict(pass_filter={'EMIT', 'DIRECT', 'INDIRECT', 'DIFFUSE', 'TRANSMISSION'}) if tipo == 'COMBINED' else {}))
    a = np.empty(larg * alt * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(alt, larg, 4)[..., :3]
    if tipo == 'COMBINED':
        a = np.nan_to_num(np.clip(a, 0, 12)); p = 24; a = tiraruido(np.concatenate([a[:, -p:], a, a[:, :p]], 1))[:, p:-p] if volta else tiraruido(a)
        l = (a @ np.array([.2126, .7152, .0722], np.float32))[..., None]; a = np.clip(l + (a - l) * sat, 0, None); a = a if risca is None else np.clip(a * risca[0] + risca[1], 0, None); a = np.where(a < .7, a, .7 + .3 * (1 - np.exp(-(a - .7) / .3))); a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
    bpy.data.images.remove(i); i = imagem(nome, a, tipo != 'NORMAL'); diz('visto', nome, larg, alt); return i


def pronto(nome, img=None, c='#ffffff', rug=.1, brilho=.3, alfa=1.0, nor=None, metal=0.0, forca=1.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if img:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.links.new(n.outputs[0], b.inputs['Base Color'])
        if brilho: nt.links.new(n.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = brilho
    else: b.inputs['Base Color'].default_value = tinta(c)
    if nor: n = nt.nodes.new('ShaderNodeTexImage'); n.image = nor; q = nt.nodes.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = forca; nt.links.new(n.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    if alfa < 1: b.inputs['Alpha'].default_value = alfa; m.surface_render_method = 'BLENDED'
    return m


# ================= malhas abertas (sem recalcular o lado de fora) =================
def crua(nome, vs, fs, uv=None):
    m = bpy.data.meshes.new(nome); m.from_pydata(vs, [], fs); l = m.uv_layers.new(name='uv')
    for k, p in enumerate(m.polygons):
        p.use_smooth = True
        if uv:
            for li, c in zip(p.loop_indices, uv[k]): l.data[li].uv = c
    o = bpy.data.objects.new(nome, m); bpy.context.collection.objects.link(o); return o


def pele_com_uv(nome, perfil, seg, mod=None, voltas=1.0, a0=0.0, ab=6.2832, v01=(0, 1)):
    """superficie de torno com UV aberta (volta, comprimento)"""
    comp = [0]
    for (r0, z0), (r1, z1) in zip(perfil, perfil[1:]): comp.append(comp[-1] + math.hypot(r1 - r0, z1 - z0))
    vs = []; n = seg + 1 if ab < 6.28 or voltas != 1 else seg
    for r, z in perfil:
        for k in range(n): a = a0 + ab * k / seg; q = r + (mod(a, z) if mod else 0); vs.append((q * math.cos(a), q * math.sin(a), z))
    fs, uv = [], []; V_ = lambda i: v01[0] + (v01[1] - v01[0]) * comp[i] / comp[-1]
    for i in range(len(perfil) - 1):
        for k in range(seg): k2 = (k + 1) % n; fs.append((i * n + k, i * n + k2, (i + 1) * n + k2, (i + 1) * n + k)); u0, u1 = voltas * k / seg, voltas * (k + 1) / seg; uv.append(((u0, V_(i)), (u1, V_(i)), (u1, V_(i + 1)), (u0, V_(i + 1))))
    o = crua(nome, vs, fs, uv); o['comp'] = comp[-1]; return o


def tampo(nome, perfil, seg=40, mexe=None):
    """superficie aberta virada para cima, do centro para fora: perfil [(r, z)] comecando em r = 0"""
    vs = [(0, 0, perfil[0][1])]; fs = []
    for r, z in perfil[1:]:
        for k in range(seg): a = 2 * math.pi * k / seg; x, y = r * math.cos(a), r * math.sin(a); vs.append((x, y, z + (mexe(x, y) if mexe else 0)))
    for k in range(seg): fs.append((0, 1 + k, 1 + (k + 1) % seg))
    for i in range(len(perfil) - 2):
        for k in range(seg): k2 = (k + 1) % seg; b = 1 + i * seg; fs.append((b + k, b + seg + k, b + seg + k2, b + k2))
    return crua(nome, vs, fs)


# ================= copos =================
class Vaso:
    """copo por perfil externo [(raio, altura)] de baixo para cima"""
    def __init__(s, perfil, esp=.0021, fundo=.009, padrao=None, seg=128, aneis=30, pele_seg=52, pele_aneis=13, pele_padrao=False, canto=.0032, dentro=None, boca=None, pe=None):
        s.q = perfil; s.esp = esp; s.z0, s.H = perfil[0][1], perfil[-1][1]; s.fundo = s.z0 + fundo; s.padrao = padrao; s.seg = seg; s.aneis = aneis; s.ps, s.pa, s.pp = pele_seg, pele_aneis, pele_padrao; s.boca = boca or []; s.pe = pe
        zi = np.linspace(s.fundo + canto * 1.7, s.H - .0009, 26); r = s.Re(s.fundo + canto)
        s.dentro = dentro or [(0, s.fundo), (r * .5, s.fundo), (r - esp - canto, s.fundo + .0003), (r - esp - canto * .3, s.fundo + canto * .7)] + [(s.Re(z) - esp, float(z)) for z in zi]
    def Re(s, z): return float(np.interp(z, [p[1] for p in s.q], [p[0] for p in s.q]))
    def Ri(s, z): return float(np.interp(z, [p[1] for p in s.dentro], [p[0] for p in s.dentro]))
    def _topo(s): r = s.Re(s.H); return [(r + dr, s.H + dz) for dr, dz in s.boca] + [(r - s.esp * .25, s.H), (r - s.esp * .75, s.H)]
    def _fora(s, zs): return ([(s.Re(s.z0) - .004, s.z0), (s.Re(s.z0) - .0008, s.z0 + .001)] if s.q[0][0] > .008 else [(s.q[0][0], s.z0)]) + [(s.Re(z), float(z)) for z in zs]
    def vidro(s, mat):
        zs = np.linspace(s.z0 + .003, s.H - .0008, s.aneis); f = [(0, s.z0)] + s._fora(zs); n1 = len(f); n0 = n1 - len(zs)
        def d(x, y, z, i):
            if not s.padrao or not n0 <= i < n1: return x, y, z
            r = math.hypot(x, y); q = 1 + s.padrao(math.atan2(y, x), z) / r; return x * q, y * q, z
        return veste(torno('copo', f + s._topo() + s.dentro[::-1], s.seg, d, fecha=False), mat)
    def liquido(s, z, mat, folga=.0003):
        r = s.Ri(z) - .0003; p = [(max(0, a - folga), b + (.0003 if i < 2 else 0)) for i, (a, b) in enumerate(s.dentro) if b < z - .0035] + [(s.Ri(z - .0022) - folga, z - .0022), (r, z - .0006), (r, z), (r * .93, z - .0006), (r * .6, z - .0007), (0, z - .0007)]; return veste(torno('bebida', p, 112, fecha=False), mat)
    def pele(s, z1, z0=None):
        zs = np.linspace((s.z0 if z0 is None else z0) + .003, z1, s.pa); pf = s._fora(zs) if z0 is None else [(s.Re(z), float(z)) for z in zs]; return pele_com_uv('pele', [(r + .00005, z) for r, z in pf], s.ps, s.padrao if s.pp else None)
    def px(s, z1, dens=30, lim=300000):
        c = 2 * math.pi * max(p[0] for p in s.q) * 100; h = (z1 - s.z0 + .004) * 100 if s.q[0][0] > .008 else sum(math.dist(a, b) for a, b in zip(s.q, s.q[1:])) * 100; k = min(1, (lim / (c * h * dens * dens)) ** .5); f = lambda v: max(128, int(round(v * dens * k / 32)) * 32); return f(c), f(h)
    def espuma(s, z, zf, mat, dome=.0045):
        r = s.Ri(zf) - .0004; p = [(0, z), (s.Ri(z) - .0004, z)] + [(s.Ri(q) - .0004, float(q)) for q in np.linspace(z, zf, 5)[1:]] + s._dome(r, zf, dome); return veste(marca(torno('espuma', p, 96, lambda x, y, k, i: (x, y, k + (.0007 * fbm((x, y, k), 80, 3, 2) if i > 6 else 0)), fecha=False)), mat)
    def _dome(s, r, zf, d): return [(r * .985, zf + d * .28), (r * .92, zf + d * .55), (r * .78, zf + d * .8), (r * .5, zf + d * .96), (r * .22, zf + d), (0, zf + d)]
    def espuma_topo(s, zf, mat, dome=.0045):
        r = s.Ri(zf) - .0002; p = s._dome(r, zf, dome)[::-1] + [(r, zf)]; return veste(marca(tampo('espuma-topo', p, 44, lambda x, y: .0007 * fbm((x, y, zf), 80, 3, 2) * (math.hypot(x, y) < r * .97)), lambda c, i: (0, 0, 0)), mat)
    def aro(s, z, mat, n=4):
        zs = [float(q) for q in np.linspace(z, s.H - .0008, n)]; o = veste(pele_com_uv('aro', [(s.Re(q), q) for q in zs], s.ps), mat[0]); i = veste(pele_com_uv('aro-d', [(s.Ri(q), q) for q in zs[::-1]], s.ps), mat[0]); b = [(s.Re(s.H - .0008), s.H - .0008)] + s._topo() + [(s.Ri(s.H - .0008), s.H - .0008)]; l = veste(pele_com_uv('labio', b, s.ps), mat[1]); return [junta([o, i], 'aro'), l]


def copia_cortada(o, z):
    """so o que passa da altura z, em coordenada do mundo"""
    me = o.data.copy(); me.transform(o.matrix_world); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True); n = len(bm.faces); bm.to_mesh(me); bm.free()
    if not n: return None
    c = bpy.data.objects.new('cima', me); bpy.context.collection.objects.link(c); me.materials.clear(); return c


def desenho(V, pele, z1, w, h, forca=1.0):
    """relevo (normal) e luz dos cortes do vidro, na mesma folha da pele"""
    zs = np.linspace(V.z0 + .003, z1, V.pa); pf = V._fora(zs); c = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(pf, pf[1:])])]); z = np.interp((np.arange(h) + .5) / h * c[-1], c, [p[1] for p in pf]); a = (np.arange(w) + .5) / w * 2 * math.pi; a = np.where(a > math.pi, a - 2 * math.pi, a)
    A = np.array([[V.padrao(q, k) for q in a] for k in z], np.float32); A = cv2.GaussianBlur(np.concatenate([A[:, -6:], A, A[:, :6]], 1), (0, 0), .8)[:, 6:-6]; mu = 2 * math.pi * max(p[0] for p in V.q) / w; gx = (np.roll(A, -1, 1) - np.roll(A, 1, 1)) / 2 / mu; gy = np.gradient(A, axis=0) / (c[-1] / h); n = np.stack([-gx * forca, -gy * forca, np.ones_like(A)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.42, .50, .757]); q = (n @ L)[..., None] / L[2]; H_ = np.array([.30, .34, .89]); H_ = H_ / np.linalg.norm(H_); e = np.clip((n @ H_)[..., None], 0, 1) ** 26 - (H_[2] ** 26); fundo_ = np.clip(-A / max(1e-6, -A.min()), 0, 1)[..., None]
    return (n * .5 + .5).astype(np.float32), (np.clip(q, .45, 1.55) * (1 - .22 * fundo_)).astype(np.float32), (.16 * np.clip(e, 0, 1) * np.array([1, .96, .9]) * (fundo_ > .02) + .10 * np.clip(q - 1.04, 0, 1)).astype(np.float32)


def uma_so(objs):
    """copia tudo numa peca so: o assador prepara a cena uma vez, e nao uma vez por pedra de gelo"""
    cs = []
    for o in objs: c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); c.matrix_world = o.matrix_world.copy(); cs.append(c)
    bpy.context.view_layer.update(); j = junta(cs, 'fontes') if len(cs) > 1 else cs[0]; j.hide_render = False
    for o in objs: o.hide_render = True
    return j


def beirada(pele, V, z):
    """fecha o vao entre a parede e a bebida, com a cor da propria parede"""
    bm = bmesh.new(); bm.from_mesh(pele.data); uv = bm.loops.layers.uv.active; zt = max(v.co.z for v in bm.verts); k = (V.Ri(z) - .0004) / V.Re(z); novo = {}
    for e in [e for e in bm.edges if len(e.link_faces) == 1 and all(v.co.z > zt - 1e-5 for v in e.verts)]:
        l = next(q for q in e.link_faces[0].loops if q.edge is e); par = ((l.link_loop_next.vert, l.link_loop_next[uv].uv.copy()), (l.vert, l[uv].uv.copy())); e.smooth = False
        for v, _ in par:
            if v not in novo: novo[v] = bm.verts.new((v.co.x * k, v.co.y * k, zt))
        f = bm.faces.new((par[0][0], par[1][0], novo[par[1][0]], novo[par[0][0]])); f.smooth = True; f.material_index = 0
        for q, c in zip(f.loops, (par[0][1], par[1][1], par[1][1], par[0][1])): q[uv].uv = c
    bm.to_mesh(pele.data); bm.free()


def topo_bebida(V, z, pecas, fontes, nome, lado=320, am=None, brilho=.3, alfa=1.0, tris=1500, so_pecas=False, guarda=False):
    """superficie do liquido e o gelo e a fruta que passam dela"""
    r = V.Ri(z) - .0002; partes = [] if so_pecas else [tampo('sup', [(0, z - .0004), (r * .4, z - .0004), (r * .8, z - .0003), (r * .95, z), (r, z + .0006)], 36)]
    for o in pecas:
        W = o.matrix_world
        if max((W @ v.co).z for v in o.data.vertices) < z + .0006: continue
        c = copia_cortada(o, z - .0008)
        if c: partes.append(c)
    for c in partes:
        while c.data.color_attributes: c.data.color_attributes.remove(c.data.color_attributes[0])
    sobra = partes if so_pecas else partes[1:]
    if sobra and tri(sobra) > tris: enxuga(sobra, tris)
    t = junta(partes, 'topo'); t.hide_render = False; desdobra(t, .008); im = assa_visto(t, fontes, nome + '-topo', lado, lado, am, .0007, .008, volta=False, guarda=guarda); return veste(t, pronto(nome + '-topo', im, rug=.09, brilho=brilho, alfa=alfa))


ARO = lambda c='#a9b5ae', a=.17, l='#f4fbf6', b=.52: (pronto('aro', c=c, rug=.03, alfa=a), pronto('labio', c=l, rug=.05, alfa=b))


def enche(nome, V, z, liq, dentro=(), espuma=None, am=None, dens=30, brilho=.32, alfa=1.0, vid=None, lado_topo=288, aro=None, lim=210000, guarda=False, sat=1.12, tampo_=True, rug=.05, tris=1500, folga=None):
    """assa um copo cheio no centro da mesa; devolve (visiveis, solidos) e apaga as pecas de verdade"""
    if RAS: lim, lado_topo, am, guarda = 22000, 96, 2, False
    dentro = list(dentro); copo = V.vidro(vid or transp('vidro', '#fbfffb', 1.46, 1.0)); fontes = [copo] + ([V.liquido(z, liq, folga or (.0017 if dentro else .0003))] if liq else []) + dentro; zf = z; sol = []
    if espuma: zf = z + espuma[0]; fontes.append(V.espuma(z + .0001, zf, espuma[1])); sol.append(V.espuma_topo(zf, espuma[1])); sol[0].hide_render = True
    bpy.context.view_layer.update(); zp = zf + (.0004 if espuma else 0); pele = V.pele(zp); w, h = V.px(zp, dens, lim); nor = risca = None
    if V.padrao: N_, m1, m2 = desenho(V, pele, zp, w, h); risca = (m1, m2)
    if V.padrao and not V.pp: nor = imagem(nome + '-parede-nor', N_, False)
    fora = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.hide_render and o is not pele and o not in fontes]
    for o in fora: o.hide_render = True                # garrafa do lado nao escurece o copo
    pecas_ = fontes; fontes = [uma_so(pecas_)]
    im = assa_visto(pele, fontes, nome + '-parede', w, h, am, guarda=guarda, sat=sat, risca=risca)
    veste(pele, pronto(nome + '-parede', im, rug=rug, brilho=brilho, alfa=alfa, nor=nor)); vis = [pele]
    if not espuma and tampo_: vis.append(topo_bebida(V, z, dentro, fontes, nome, lado_topo, am, brilho * .9, alfa, guarda=guarda, tris=tris))
    vis += V.aro(zf, aro or ARO()); some(*fontes, *pecas_); beirada(pele, V, zf if espuma else z)
    for o in fora: o.hide_render = False
    if V.pe: vis.append(V.pe())
    for o in vis: o.hide_render = True                 # nao aparece no reflexo do proximo copo
    return vis, sol


def leva(objs, x=0, y=0, g=0.0, z=0.0): return move(objs, lugar(x, y, z, 0, 0, g))


def serve(nome, vis, sol=(), lado=512, tris=5200, ao=.65, dist=.014, retrato=None, extra=(), esconde=True):
    """junta os solidos (fruta, espuma, sal) numa peca so, assa e exporta"""
    if RAS: lado, retrato = 160, False
    for o in list(vis) + list(sol): o.hide_render = False
    partes = list(vis) + list(extra)
    for o in partes: aplica(o)
    if sol:
        sol = list(sol)
        for o in sol: aplica(o)
        com = junta(sol, nome + '-cima') if len(sol) > 1 else sol[0]
        if esconde: limpa_escondido(com, .002, 8)
        if tri([com]) > tris: enxuga([com], tris)
        for p in com.data.polygons: p.use_smooth = True
        desdobra(com, .004); assa3(com, nome + '-cima', lado, ao, dist); partes.append(com)
    exporta(nome, partes); emagrece(nome)
    if retrato is not False: foto(nome, **(retrato or dict(alvo_z=.05, dist=.46, alt=.17, amostras=14, lado=460)))


# ---------- desenhos do vidro ----------
def losangos(n=14, passo=.024, z0=.006, z1=.055, fundo=.0011, larg=.16):
    """vidro lapidado: riscos cruzados em V"""
    def f(a, z):
        if not z0 < z < z1: return 0.0
        u = a * n / (2 * math.pi); v = (z - z0) / passo; d = min(abs((u + v) % 1 - .5), abs((u - v) % 1 - .5)); return -fundo * max(0, 1 - d / larg) * min(1, (z - z0) / .003, (z1 - z) / .003)
    return f


def gomos(n=22, fundo=.0009, z0=.003, z1=.05, some_=.006):
    """copo canelado"""
    return lambda a, z: -fundo * (1 - (2 * ((a * n / (2 * math.pi)) % 1) - 1) ** 2) * max(0, min(1, (z - z0) / .002, (z1 - z) / some_))


def V_rocks(H=.092, r0=.0365, r1=.0415, padrao=None, **k): return Vaso([(r0, 0), (r0 + .0006, .003), (r0 + (r1 - r0) * .55, H * .5), (r1, H)], fundo=.011, padrao=padrao, **k)
def V_alto(H=.150, r0=.0285, r1=.0335, padrao=None, **k): return Vaso([(r0, 0), (r0 + .0004, .003), (r0 + (r1 - r0) * .5, H * .5), (r1, H)], fundo=.012, padrao=padrao, **k)
def V_caip(H=.092, r0=.0325, r1=.0405, n=26): return Vaso([(r0, 0), (r0 + .0005, .003), (r0 + (r1 - r0) * .5, H * .5), (r1, H)], fundo=.0105, padrao=gomos(n, .0010, .002, H * .62, .012), pele_seg=n * 3, pele_padrao=True, seg=n * 7, pele_aneis=14)
def V_americano(): return Vaso([(.0236, 0), (.0243, .003), (.0282, .040), (.0306, .060), (.0322, .072), (.0336, .0915)], esp=.0024, fundo=.009, padrao=gomos(12, .0013, .002, .0625, .008), pele_seg=48, pele_padrao=True, seg=144, pele_aneis=13)
def V_dose(H=.066, r0=.0205, r1=.0250): return Vaso([(r0, 0), (r0 + .0004, .003), (r0 + (r1 - r0) * .5, H * .5), (r1, H)], esp=.0020, fundo=.0095, pele_seg=44, pele_aneis=9)
def V_plastico(H=.158, r0=.0335, r1=.0480, deg=.80):
    """copo descartavel transparente, com degrau e boca enrolada"""
    zd = H * deg; rd = r0 + (r1 - r0) * deg; return Vaso([(r0, 0), (r0 + .0005, .003), (rd - .0012, zd - .002), (rd + .0008, zd + .002), (r1, H)], esp=.0009, fundo=.0035, pele_seg=56, pele_aneis=15, seg=112, boca=[(.0012, -.0016), (.0034, -.0012), (.0038, -.0002), (.0026, .0007), (.0008, .0005)], canto=.002)


def _bojo(bf, esp=.0014):
    """perfil de dentro do bojo da taca a partir do de fora"""
    d = [(max(0, r - esp), z + .0010) for r, z in bf]; d = [(r, z) for r, z in d if r > .004 and z < bf[-1][1] - .0006]; return [(0, d[0][1]), *d]


def haste(z, r=.0036, base=.034, cor_='#c2ccc8'):
    def f(): p = [(0, 0), (base - .0008, 0), (base, .0006), (base - .0010, .0014)] + curva([(base * .88, .0020), (base * .36, .0042), (r * 1.5, .0090), (r, .0200), (r * .95, z * .55), (r * 1.05, z * .84), (r * 1.25, z + .0004)], 4) + [(0, z + .0006)]; return veste(torno('haste', p, 48, fecha=False), pronto('haste', c=cor_, rug=.03, alfa=.26))
    return f


def V_coupe(tipo='v', H=.134):
    """tacas: 'v' = bojo aberto em V arredondado; 'r' = coupe redonda"""
    zb = .066 if tipo == 'v' else .072; k = H - zb
    bf = curva([(.0042, zb), (.0090, zb + k * .06), (.0230, zb + k * .22), (.0375, zb + k * .47), (.0465, zb + k * .76), (.0495, H)] if tipo == 'v' else [(.0042, zb), (.0120, zb + k * .035), (.0290, zb + k * .14), (.0415, zb + k * .36), (.0470, zb + k * .66), (.0482, H)], 5); return Vaso(bf, esp=.0014, fundo=.004, dentro=_bojo(bf), pele_seg=56, pele_aneis=16, pe=haste(zb + .0006))


def V_vinho(H=.200):
    bf = curva([(.0042, .092), (.0120, .0945), (.0280, .1040), (.0375, .1230), (.0385, .1450), (.0350, .1720), (.0315, H)], 5); return Vaso(bf, esp=.0012, fundo=.004, dentro=_bojo(bf, .0012), pele_seg=52, pele_aneis=16, pe=haste(.0928, .0033, .036))


# ================= dentro do copo =================
def gelo_(l=.024, sem=0.0, mt=None, seg=2, k=.17):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=l); bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=l * k, segments=seg, affect='EDGES', profile=.6); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > l * .3], cuts=1, use_grid_fill=True)
    for v in bm.verts: v.co *= 1 + .05 * noise.noise(v.co * 90 + Vector((sem, sem * 2, 0)))
    me = bpy.data.meshes.new('gelo'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('gelo', me); bpy.context.collection.objects.link(o); marca(o, lambda c, i: (0, 0, 0)); return veste(o, mt or GELO())


def GELO(c='#ffffff', trans=.86, rug=.06, luz=.10): return transp('gelo', c, 1.22, trans, rug, luz=luz)


def gelos(V, n, l=.024, zb=.05, mt=None, passos=110, fixos=(), rmax=None, solta=.03):
    """solta n cubos dentro do copo, sobre um chao na altura zb, e deixa a fisica arrumar"""
    mt = mt or GELO(); zs = np.linspace(zb - .002, V.H + .10, 14); par = [(min(V.Ri(z), rmax or 9) - .0006, float(z)) for z in zs]; cerca_ = malha('par', [(r * math.cos(2 * math.pi * k / 40), r * math.sin(2 * math.pi * k / 40), z) for r, z in par for k in range(40)], [(i * 40 + k, i * 40 + (k + 1) % 40, (i + 1) * 40 + (k + 1) % 40, (i + 1) * 40 + k) for i in range(len(par) - 1) for k in range(40)]); chao = malha('chao', [(-.2, -.2, zb), (.2, -.2, zb), (.2, .2, zb), (-.2, .2, zb)], [(0, 1, 2, 3)]); out = []
    for i in range(n): a = i * 2.4 + 1; q = max(0, V.Ri(zb + .01) - l * .8) * (.35 + .65 * ((i * .618) % 1)); t = l * R.uniform(.88, 1.06); o = gelo_(t, i * 3.1, mt[i % len(mt)] if isinstance(mt, (list, tuple)) else mt); o.matrix_world = lugar(q * math.cos(a), q * math.sin(a), zb + l * .7 + i * l * .62, R.uniform(-.7, .7), R.uniform(-.7, .7), R.uniform(0, 6)); out.append(o)
    derruba(out, [cerca_, chao] + list(fixos), passos, atrito=.35); some(cerca_, chao); return out


def na_parede(o, V, a, z, giro=0.0, prof=.0004, h=None):
    """encosta a fatia (plano xy, grossura z) no vidro, seguindo a curva dele"""
    me = o.data; me.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4); c, s = math.cos(giro), math.sin(giro); zm = max(v.co.z for v in me.vertices) if h is None else h
    for v in me.vertices: x, y = v.co.x * c - v.co.y * s, v.co.x * s + v.co.y * c; q = V.Ri(z + y) - prof - (zm - v.co.z); b = a + x / max(q, .008); v.co = (q * math.cos(b), q * math.sin(b), z + y)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o


def sementes(V, n, z0, z1, mt=None, t=(.0025, .0017, .0013), prof=.0010):
    """sementes de maracuja encostadas no vidro"""
    m = veste(esfera('semente', *t, 9, 6, .05, 2), mt or liso('semente', '#0f0a08', '#2a1a12', 2, .18)); out = []
    for i in range(n): a = 2 * math.pi * ((i * .7548777) % 1) + R.uniform(-.2, .2); z = z0 + (z1 - z0) * ((i * .5698403 + .3) % 1); q = V.Ri(z) - prof; out.append(poe(m, Matrix.Translation((q * math.cos(a), q * math.sin(a), z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(R.uniform(0, 3.1), 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'Z')))
    some(m); return out


def mat_espuma(cores=('#f1e4d0', '#fffaf0')): m = M('espuma'); n = m.nz(7, 3); b = m.vz(9); g = m.nz(1.6, 3); m.cor(m.mistura(m.vezes(m.mapa(b, .06, .15, .5, 0), m.mapa(g, .45, .6, 0, 1)), m.rampa(n, [(.3, cores[0]), (.7, cores[1])]), '#d9bfa0')).rug(.72).relevo(m.soma(n, m.mapa(b, 0, .3, 0, .8)), .35, .0006); return m
def pico(x=0, y=0, z=0, r=.0125, h=.021, cores=('#f5ead8', '#fffdf6')): o = suspiro('suspiro', r, h, liso('suspiro', cores[0], cores[1], 2.0, .62)); o.location = (x, y, z); return o


# ================= frutas e enfeites =================
def mat_fruta(nome, camadas, R_=2.5, estria=.35, raios=16, semente=None, casca=None, rug=.26, eixo='xy', relevo=.35, parede=None):
    """corte redondo: cor por distancia do centro, fibras que saem do meio, sementes em volta; R_ em cm"""
    m = M(nome); x, y = (m.x, m.y) if eixo == 'xy' else (m.x, m.z); r = m.conta('DIVIDE', m.conta('SQRT', m.soma(m.vezes(x, x), m.vezes(y, y))), R_); a = m.conta('ARCTAN2', y, x)
    def polar(ka, kr, d=0.0): c = m.no('ShaderNodeCombineXYZ'); m.liga(m.vezes(a, ka), c.inputs[0]); m.liga(m.vezes(r, kr), c.inputs[1]); m.liga(m.vezes(m.id, 1.7), c.inputs[2]) if not d else None; return c.outputs[0]
    e = m.ruido(1.0, 4, .3, polar(raios / 1.6, 2.2)); c = m.rampa(m.soma(r, m.vezes(m.conta('SUBTRACT', e, .5), estria * .28)), camadas); f = m.mapa(e, .3, .72, 1 - estria * .5, 1 + estria * .18); k = m.no('ShaderNodeVectorMath', operation='SCALE'); m.liga(c, k.inputs[0]); m.liga(f, k.inputs['Scale']); c = k.outputs[0]
    if parede: n, cp, r1 = parede; g = m.conta('ABSOLUTE', m.conta('SINE', m.vezes(a, n / 2))); c = m.mistura(m.vezes(m.mapa(m.vezes(g, r), .05, .10, .9, 0), m.mapa(r, r1, r1 + .02, 1, 0)), c, cp); c = m.mistura(m.mapa(r, .05, .11, .9, 0), c, cp)
    if semente: r0, r1, cs, na, nr, t = semente; v = m.voronoi(1.0, polar(na / 6.2832, nr, 1)); c = m.mistura(m.vezes(m.mapa(v, t * .75, t, 1, 0), m.vezes(m.mapa(r, r0 - .03, r0, 0, 1), m.mapa(r, r1, r1 + .03, 1, 0))), c, cs)
    if casca: c = m.mistura(m.g, c, casca)
    m.cor(c).rug(rug).relevo(m.soma(e, m.vezes(m.nz(8, 2), .3)), relevo, .0008); return m


LIMA = lambda R_=2.5, eixo='xy': mat_fruta('limao', [(0, '#e9f2b8'), (.10, '#c3dd62'), (.55, '#a4cc3c'), (.83, '#b9d85a'), (.87, '#f0f4cf'), (.935, '#eef3c8'), (.955, '#3f9a1c'), (1, '#2f7f14')], R_, .4, 18, None, '#2f8a16', .22, eixo, .3, (9, '#eaf2c0', .86))
SICI = lambda R_=2.7, eixo='xy': mat_fruta('siciliano', [(0, '#fbf0b4'), (.10, '#f7dc58'), (.55, '#f2cc2e'), (.83, '#f6dc60'), (.87, '#fbf5d6'), (.935, '#faf2cc'), (.955, '#f4c40e'), (1, '#e8b206')], R_, .35, 18, None, '#efbd08', .24, eixo, .3, (10, '#fbf3c4', .86))
LARANJA = lambda R_=3.5, eixo='xy': mat_fruta('laranja', [(0, '#fbd9a0'), (.09, '#f9a52a'), (.55, '#f58a0c'), (.84, '#f99a22'), (.88, '#fbe6bd'), (.94, '#fbe2b4'), (.96, '#f07c04'), (1, '#e06c00')], R_, .4, 20, None, '#ee7a02', .24, eixo, .35, (11, '#fcdca4', .87))
KIWI = lambda R_=2.4: mat_fruta('kiwi', [(0, '#eef0c4'), (.17, '#e6ecb0'), (.24, '#a5cc3e'), (.5, '#86b926'), (.8, '#76a81c'), (.93, '#8fb93a'), (.965, '#6b5a26'), (1, '#5b4420')], R_, .55, 26, (.27, .56, '#120d08', 26, 7.0, .30), '#6a4e26', .2)
GOIABA = lambda R_=2.9: mat_fruta('goiaba', [(0, '#f07a86'), (.3, '#ea5568'), (.62, '#e84f64'), (.68, '#f08a92'), (.88, '#f4a9a4'), (.93, '#f3dfb0'), (.965, '#a9b83e'), (1, '#8ea02c')], R_, .3, 14, (.12, .58, '#f7dfae', 13, 5.0, .22), '#93a52e', .3)
MORANGO = lambda R_=1.5: mat_fruta('morango-corte', [(0, '#fbe0cc'), (.22, '#f7b49a'), (.5, '#ee5a4c'), (.8, '#d92028'), (1, '#b00c18')], R_, .5, 22, None, '#b30e1a', .22)
MELANCIA = lambda R_=6.0: mat_fruta('melancia', [(0, '#f2404c'), (.55, '#ee3340'), (.80, '#f0565a'), (.86, '#f7b9a4'), (.90, '#f3f0cc'), (.945, '#cfe0a0'), (.965, '#2e7a26'), (1, '#1c5a1a')], R_, .3, 10, (.42, .74, '#1a0f0a', 24, 7.0, .17), None, .26, 'xz')
ABACAXI = lambda R_=5.0: mat_fruta('abacaxi', [(0, '#f7dc7a'), (.25, '#f3c93c'), (.5, '#f8d64a'), (.84, '#f2bd28'), (.90, '#d9a02a'), (.94, '#8a6a22'), (1, '#5f5a1e')], R_, .75, 34, None, None, .3, 'xz', .6)


def rodela_(mt, R0=.025, h=.005, sem=0.0, oval=1.0, seg=36): return veste(rodela('rodela', R0, h, seg, oval, .22, 0, sem, 4), mt)
def espeta(o, V, a, sobe=.006, giro=0.0, incl=0.0, dentro=.5):
    """prende a rodela na borda do copo, de pe, virada para a frente (-y)"""
    r = V.Re(V.H); x, y = r * math.cos(a), r * math.sin(a); o.matrix_world = Matrix.Translation((x, y, V.H + sobe)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Rotation(math.pi / 2 + incl, 4, 'X') @ o.matrix_world; return o


def setor(mt, R0, h, ang, r0=0.0, casca=0.0, sem=0.0, n=16):
    """fatia de disco (melancia, abacaxi, meia lua): plano xz, vertice embaixo"""
    P = [(0, 0)] if not r0 else [(r0 * math.sin(ang * (i / 5 - .5)), r0 * math.cos(ang * (i / 5 - .5))) for i in range(6)]; P += [((R0 + casca * abs(math.sin(i * 1.571))) * math.sin(ang * (.5 - i / n)), (R0 + casca * abs(math.sin(i * 1.571))) * math.cos(ang * (.5 - i / n))) for i in range(n + 1)]; return veste(fatia_solida('setor', P, h, .0012, None, .0005, sem), mt)


def cunha_(R0=.023, abre=1.35, mt=None, oval=1.12):
    """gomo grande de limao: pedaco de esfera com a casca por fora"""
    vs, fs = [], []; A, B = 8, 14
    for i in range(A + 1):
        for j in range(B + 1): a, t = abre * (i / A - .5), math.pi * j / B; vs.append((R0 * math.sin(t) * math.cos(a), R0 * math.sin(t) * math.sin(a), R0 * oval * math.cos(t)))
    for i in range(A):
        for j in range(B): p = i * (B + 1) + j; fs.append((p, p + 1, p + B + 2, p + B + 1))
    for i in (0, A):
        c = len(vs); vs.append((R0 * .06, 0, 0)); fs += [(c, i * (B + 1) + j + 1, i * (B + 1) + j) for j in range(B)]
    o = malha('cunha', vs, fs); vivo(o, 40); marca(o, lambda c, i: (0, 0, 0)); return veste(o, mt or mat_cunha(R0 * 100, oval))


def mat_cunha(R_=2.3, oval=1.12, casca='#3a9219', polpa=('#8fc22e', '#d3ea74'), branco='#eef4cc'):
    m = M('cunha'); z = m.conta('DIVIDE', m.z, oval); r = m.conta('DIVIDE', m.conta('SQRT', m.soma(m.vezes(m.x, m.x), m.vezes(m.y, m.y), m.vezes(z, z))), R_); n = m.nz(2.4, 4, 1.2); c = m.rampa(m.soma(m.vezes(n, .8), m.vezes(r, .3)), [(.35, polpa[0]), (.75, polpa[1])]); c = m.mistura(m.mapa(r, .84, .89, 0, 1), c, branco); c = m.mistura(m.mapa(r, .955, .975, 0, 1), c, casca); m.cor(c).rug(.24).relevo(n, .3, .0008); return m


FOLHA_H = [(0, .05), (.12, .20), (.3, .33), (.5, .36), (.7, .29), (.88, .14), (1, .02)]
def mat_hortela():
    m = M('hortela'); n = m.nz(2.6, 3); v = m.conta('SINE', m.vezes(m.soma(m.x, m.vezes(m.conta('ABSOLUTE', m.y), -.75)), 17)); c = m.rampa(m.soma(m.vezes(n, .6), m.vezes(m.sorte, .45)), [(.3, '#2f8322'), (.75, '#83cc55')]); c = m.mistura(m.mapa(v, .6, 1, 0, .35), c, '#bfe892'); c = m.mistura(m.mapa(m.g, .0, .045, .6, 0), c, '#d2f0aa'); m.cor(c).rug(.5).relevo(m.soma(m.mapa(v, -1, 1, 1, 0), n), .5, .0009); return m


def hortela(n=9, h=.05, t=.030, mt=None, abre=.9):
    """ramo de hortela: haste e folhas em pares, em pe no eixo z"""
    mt = mt or mat_hortela(); out = [veste(tubo('talo', [(0, 0, 0), (.0008, 0, h * .5), (0, 0, h)], .0011, 6), mt)]
    for i in range(n): f = folha('fh', [(a, b) for a, b in FOLHA_H[:-1]] + [(1, .02, t * R.uniform(.7, 1.05) * (.75 + .25 * (i % 3 > 0)))], .20, .40, 9, .0004); veste(f, mt); k = i / max(1, n - 1); f.matrix_world = lugar(0, 0, h * (.42 + .58 * k), 0, -(.15 + abre * k), i * 2.4 + R.uniform(-.2, .2)); out.append(f)
    return out


def folhinha(t=.022, mt=None, gira=0): f = folha('fh', FOLHA_H[:-1] + [(1, .02, t)], .12, .05, 7, .0004); veste(f, mt or mat_hortela()); f.data.transform(Matrix.Diagonal((1, 1, .3, 1)) @ Matrix.Translation((-t / 2, 0, 0))); return f


def morango_(R0=.0128, mt=None):
    o = torno('morango', curva([(0, -.0165), (.0055, -.0140), (.0105, -.0060), (.0128, .0040), (.0112, .0110), (.0060, .0145), (0, .0150)], 3), 26, fecha=False); marca(o, lambda c, i: (c[2] / .015, 0, 0)); m = M('morango'); v = m.vz(3.4); n = m.nz(.8, 3); c = m.rampa(n, [(.3, '#a00814'), (.7, '#d8121e')]); c = m.mistura(m.mapa(m.r, .6, 1.0, 0, .45), c, '#ee8a70'); m.cor(m.mistura(m.mapa(v, .07, .16, .9, 0), c, '#efc05a')).rug(.24).relevo(m.mapa(v, 0, .34, 0, 1), .8, .0014); veste(o, m); mf = verde('sepala', '#2f6b1c', '#5b9b32'); out = [o]
    for i in range(7): f = folha('sp', [(0, .22), (.35, .30), (.8, .12), (1, .02, .0125)], .3, .35, 4, .0004); veste(f, mf); f.matrix_world = lugar(0, 0, .0150, 0, -.10, i * .9); out.append(f)
    return move(out, Matrix.Scale(R0 / .0128, 4))


def cacho(cores, R0=.0095, alto=1.15, n=46, oco=False, rug=.25):
    """framboesa e amora: bolinhas em volta de um ovo"""
    b = esfera('b', .0031, .0031, .0031, 8, 5); m = liso('baga', cores[0], cores[1], 1.2, rug, .2); veste(b, m); c = veste(esfera('nucleo', R0 * .86, R0 * .86, R0 * alto * .86, 12, 8), liso('nucleo', cores[2], cores[0], 2, .4)); out = [c]
    for i in range(n): z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996; k = 1 - .16 * max(0, z); out.append(poe(b, lugar(R0 * k * r * math.cos(a), R0 * k * r * math.sin(a), R0 * alto * z, 0, 0, 0, R.uniform(.82, 1.02))))
    some(b); return move(out, lugar(0, 0, R0 * .96))


def mirtilo(R0=.0068):
    o = torno('mirtilo', [(0, -R0 * .92), (R0 * .5, -R0 * .82), (R0 * .87, -R0 * .45), (R0, 0), (R0 * .9, R0 * .42), (R0 * .62, R0 * .74), (R0 * .40, R0 * .86), (R0 * .34, R0 * .98), (R0 * .26, R0 * .80), (0, R0 * .70)], 20, lambda x, y, z, i: (x * (1 + (.12 * math.cos(5 * math.atan2(y, x)) if i == 7 else 0)), y * (1 + (.12 * math.cos(5 * math.atan2(y, x)) if i == 7 else 0)), z), fecha=False); marca(o, lambda c, i: (0, 0, 0)); m = M('mirtilo'); n = m.nz(3.2, 4); m.cor(m.rampa(n, [(.3, '#1b2348'), (.52, '#33447e'), (.75, '#7386b8')])).rug(.5); return veste(o, m)


def maracuja_meio(R0=.030):
    """metade de maracuja de boca para cima"""
    c = [(0, -R0 * .92), (R0 * .45, -R0 * .84), (R0 * .82, -R0 * .52), (R0 * .98, -R0 * .10), (R0, .0010), (R0 * .95, .0022), (R0 * .87, .0010), (R0 * .82, -.0030), (R0 * .5, -.0050), (0, -.0056)]; o = torno('maracuja', c, 36, fecha=False); marca(o, lambda q, i: (math.hypot(q[0], q[1]) / R0, 1.0 if q[2] > -.0062 and math.hypot(q[0], q[1]) < R0 * .99 else 0.0, 0)); m = M('maracuja'); n = m.nz(1.4, 4); fora = m.rampa(n, [(.3, '#4a1422'), (.6, '#7a2a34'), (.85, '#a05a44')]); d = m.rampa(m.r, [(0, '#e79a0a'), (.74, '#f0b020'), (.82, '#f6e2c0'), (.93, '#f7ead4'), (.97, '#8a3a3c')]); m.cor(m.mistura(m.g, fora, d)).rug(.32).relevo(n, .3, .0008); veste(o, m); out = [o]; mp, ms = liso('polpa', '#ef9d06', '#f9bf2e', 2, .1), liso('semente', '#0f0a08', '#2a1a12', 2, .16); pp, se = veste(esfera('pp', .0048, .0036, .0034, 9, 6), mp), veste(esfera('se', .0030, .0020, .0014, 8, 5), ms)
    for i in range(34): a = i * 2.4; q = R0 * .72 * ((i + .5) / 34) ** .5; T = lugar(q * math.cos(a), q * math.sin(a), -.0030, 0, 0, a + R.uniform(-.6, .6)); out.append(poe(pp, T)); out.append(poe(se, T @ lugar(.0004, 0, .0024, R.uniform(-.3, .3), 0, R.uniform(-1, 1))))
    some(pp, se); return out


def caju(C=.068, R0=.0245):
    """caju deitado no eixo x, com a castanha na ponta larga"""
    p = curva([(0, 0), (.0060, .0010), (.0110, .0060), (.0165, .0220), (.0232, .0440), (.0245, .0560), (.0205, .0650), (.0100, .0685), (0, .0690)], 4); o = torno('caju', p, 32, lambda x, y, z, i: (x * (1 + .04 * noise.noise(Vector((x * 60, y * 60, z * 40)))), y * (1 + .04 * noise.noise(Vector((x * 60, y * 60, z * 40)))), z), fecha=False); marca(o, lambda c, i: (c[2] / .069, 0, 0)); m = M('caju'); n = m.nz(.7, 4, .4); f = m.nz(7, 3); c = m.rampa(m.soma(m.vezes(m.r, .75), m.vezes(n, .55)), [(.25, '#f7c43a'), (.5, '#f58a1e'), (.75, '#e0301c'), (1.0, '#b8141a')]); m.cor(m.mistura(m.mapa(f, .55, .8, 0, .25), c, '#ffd070')).rug(.2).relevo(n, .25, .0010); veste(o, m); k = veste(tubo('castanha', [(-.0105, 0, .0010), (-.0060, 0, .0062), (0, 0, .0082), (.0060, 0, .0062), (.0100, 0, .0004)], lambda t: .0062 * (math.sin(math.pi * (.14 + t * .74))) ** .6, 12, .82), liso('castanha', '#6e6452', '#9a8d74', 1.4, .55, .3)); k.matrix_world = lugar(0, 0, .0715); cb = veste(tubo('cabo', [(0, 0, .001), (.0006, 0, -.006), (.002, 0, -.013)], .0014, 6), madeira('cabo', '#8a6a3a', '#6a4d28', '#40301a')); return move([o, k, cb], lugar(-.034, 0, R0 * .98, 0, math.pi / 2, 0))


def gengibre(e=1.0):
    m = M('gengibre'); n = m.nz(1.6, 5, .6); a = m.conta('SINE', m.vezes(m.x, 9)); c = m.rampa(n, [(.28, '#a8763e'), (.55, '#d3a868'), (.8, '#e8cc98')]); m.cor(m.mistura(m.mapa(a, .82, 1, 0, .4), c, '#8a5a2c')).rug(.62).relevo(m.soma(n, m.vezes(a, .25)), .5, .0014); P = [(0, 0, .011, .024, .0125, .0110, .2), (.022, .006, .0105, .016, .0115, .0105, .7), (-.021, .004, .0095, .014, .0100, .0095, -.5), (.004, .015, .0090, .012, .0085, .0088, 1.4), (.030, -.004, .0085, .010, .0085, .0082, -.7)]; return [veste(poe(esfera('g', a_, b, c_, 16, 10, .16, i * 3, 60), lugar(x * e, y * e, z * e, 0, 0, g, e)), m) for i, (x, y, z, a_, b, c_, g) in enumerate(P)]


def lasca_gengibre(R0=.013, h=.0032, sem=0.0): return veste(rodela('lasca', R0, h, 22, 1.35, .2, .0004, sem, 3), mat_fruta('lasca', [(0, '#f6e2a0'), (.7, '#f2d67e'), (.86, '#e6c069'), (.95, '#c08e4a'), (1, '#a8763e')], R0 * 118, .4, 10, None, '#b08044', .4))


def pegador_mel(c=.105):
    p = [(0, 0), (.0040, .0006), (.0058, .0040)] + [q for i in range(6) for q in ((.0098 - .0006 * abs(i - 2.5), .0062 + i * .0050), (.0098 - .0006 * abs(i - 2.5), .0088 + i * .0050), (.0062, .0094 + i * .0050), (.0062, .0110 + i * .0050))] + [(.0040, .0385), (.0034, .044), (.0030, .070), (.0036, c - .006), (.0044, c - .002), (.0030, c), (0, c)]; o = torno('pegador', p, 22, fecha=False); marca(o, lambda q, i: (1.0 if q[2] < .038 else 0.0, 0, 0)); m = madeira('pau', '#c58a4c', '#9a6430', '#5e3616', 'y', .38); veste(o, m); return o


def canela(c=.075, r=.0045):
    n = 30; L_ = [(r * (1 - .42 * i / n) * math.cos(9.0 * i / n), r * (1 - .42 * i / n) * math.sin(9.0 * i / n)) for i in range(n + 1)]; e = .0007; F_ = L_ + [(x * (1 - e / max(1e-4, math.hypot(x, y))), y * (1 - e / max(1e-4, math.hypot(x, y)))) for x, y in L_[::-1]]; k = len(F_); vs = [(x, y, z) for z in (0, c) for x, y in F_]; fs = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [(i, k - 1 - i, k - 2 - i, i + 1)[::-1] for i in range(n)] + [(k + i, k + i + 1, 2 * k - 2 - i, 2 * k - 1 - i)[::-1] for i in range(n)]; o = malha('canela', vs, fs); vivo(o, 50); marca(o, lambda q, i: (0, 0, 0)); return veste(o, madeira('canela', '#a4602c', '#7c4118', '#4a220c', 'y', .6))


def sal(cx, cy, r=.018, h=.010, n=70):
    ms = liso('sal', '#eef0f4', '#ffffff', 5, .35, .4); m = veste(monte('sal', r, h, 26, 5, 1.6, .25, 0, 1, cx * 90, 160), ms); m.data.transform(Matrix.Translation((cx, cy, 0))); marca(m); g = veste(bloco('grao', .0018, .0017, .0016, .2, 1, .1, 1, 90, 0), ms); chao = malha('ch', [(-.3, -.3, 0), (.3, -.3, 0), (.3, .3, 0), (-.3, .3, 0)], [(0, 1, 2, 3)]); out = [m] + semeia([m, chao], [g], n, disco(r * 1.5, cx, cy, .7), .0004, (.6, 1.4), .8); some(g, chao); return out


def borda_sal(V, n=230):
    ms = liso('sal', '#e9edf2', '#ffffff', 5, .35, .4); r = V.Re(V.H) - V.esp * .5; t = torno('borda', [(r + .0019 * math.cos(a), V.H - .0004 + .0019 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)], 60, lambda x, y, z, i: (x * (1 + .012 * noise.noise(Vector((x * 400, y * 400, z * 400)))), y * (1 + .012 * noise.noise(Vector((x * 400, y * 400, z * 400)))), z + .0007 * noise.noise(Vector((x * 500, y * 500, 3)))), fecha=False); marca(t, lambda c, i: (0, 0, 0)); veste(t, ms); g = veste(bloco('grao', .0015, .0014, .0013, .2, 1, .1, 1, 90, 0), ms); out = [t]
    for i in range(n): a = R.uniform(0, 6.2832); b = R.uniform(-.6, 3.6); q = .0019; out.append(poe(g, lugar((r + q * math.cos(b)) * math.cos(a), (r + q * math.cos(b)) * math.sin(a), V.H - .0004 + q * math.sin(b), R.uniform(0, 3), R.uniform(0, 3), 0, R.uniform(.6, 1.3))))
    some(g); return out


def alecrim(h=.085, n=44):
    mt = verde('alecrim', '#2c5226', '#6f9a5c', '#8fb07a', .55); out = [veste(tubo('talo', [(0, 0, 0), (.001, 0, h * .5), (-.001, .001, h)], .0010, 6), madeira('talo', '#7a8a4a', '#5a6a34', '#3a4420'))]; f = folha('fa', [(0, .035), (.5, .05), (1, .012, .019)], .3, .15, 3, .0005); veste(f, mt)
    for i in range(n): k = i / n; out.append(poe(f, lugar(0, 0, h * (.12 + .86 * k), 0, -(.55 + .45 * k) + R.uniform(-.15, .15), i * 2.4, (1 - .45 * k) * R.uniform(.85, 1.1))))
    some(f); return out


def pimenta(c=.066, r=.0052):
    P = [(-c / 2 + c * t, .006 * math.sin(t * 3.0), .0025 * math.sin(t * 3.1)) for t in np.linspace(0, 1, 11)]; o = veste(tubo('pimenta', P, lambda t: r * (min(1, t * 9 + .35)) * (1 - max(0, t - .35) / .65 * .92) ** .8, 12), liso('pimenta', '#b50d10', '#dc1c18', .8, .12)); mv = verde('cabo', '#3c6b1e', '#6f9a34', rug=.4); k = veste(tubo('cabo', [(-c / 2 + .002, 0, 0), (-c / 2 - .006, .0005, .001), (-c / 2 - .018, .004, .006), (-c / 2 - .026, .010, .010)], lambda t: .0052 * (1 - t) ** 2.2 + .0011, 8), mv); return [o, k]


def casca_borda(V, ang, zf, R0=.0060, voltas=1.75, desce=.034, larg=.0095):
    """tira de casca pendurada na borda: comeca na espuma, passa por cima do vidro e cai enrolada por fora"""
    H, r = V.H, V.Re(V.H); fx = r + .0014 + 2 * R0; P = [(r - .0150, 0, zf + .0030), (r - .0105, 0, zf + .0042), (r - .0060, 0, H + .0036), (r + .0005, 0, H + .0068), (r + .0070, 0, H + .0052), (fx - .0008, 0, H - .0010)]; m0 = len(P)
    for i in range(1, 41):
        t = i / 40; a = voltas * 2 * math.pi * t; q = R0 * (1 + .30 * t * t); P.append((r + .0014 + R0 + q * math.cos(a), q * math.sin(a), H - .0045 - desce * t))
    P = np.array(P); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = 76; u = np.linspace(0, d[-1], n + 1); Q = np.stack([np.interp(u, d, P[:, k]) for k in range(3)], 1); jt = d[m0 - 1] / d[-1]
    for _ in range(5): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    vs, fs, mk = [], [], []; e = .0011
    for i in range(n + 1):
        t = i / n; T = Vector(Q[min(n, i + 1)] - Q[max(0, i - 1)]).normalized(); s_ = min(1, max(0, (t - jt * .82) / (jt * .55))); s_ = s_ * s_ * (3 - 2 * s_); W = Vector((0, 1 - s_, s_)); W = (W - T * W.dot(T)).normalized(); N = T.cross(W).normalized(); w = larg * (.42 + .58 * math.sin(math.pi * min(.94, .10 + t * .84))) / 2; p = Vector(Q[i])
        for k, (n_, w_) in enumerate(((e, -1), (e, 1), (0, 1), (0, -1))): vs.append(tuple(p + N * n_ + W * w * w_)); mk.append(1.0 if k < 2 else 0.0)
    for i in range(n):
        for k in range(4): fs.append((i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k))
    fs += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]; o = malha('casca', vs, fs); vivo(o, 40); marca(o, lambda c, i: (mk[i], 0, 0)); m = M('casca'); n_ = m.nz(9, 3); m.cor(m.mistura(m.r, '#fbe3b4', m.rampa(n_, [(.3, '#ee7404'), (.7, '#fb962a')]))).rug(.34).relevo(n_, .5, .0006); veste(o, m); o.matrix_world = Matrix.Rotation(ang, 4, 'Z'); return o


def casca_torcida(R0=.0075, voltas=1.7, h=.050, larg=.0085):
    """casca de laranja em espiral"""
    n = 46; vs, fs = [], []; e = .0011
    for i in range(n + 1):
        t = i / n; a = voltas * 2 * math.pi * t; z = h * (t - .5); w = larg * (.35 + .65 * math.sin(math.pi * min(1, .12 + t * .8)))
        for q, s in ((R0 + e, -1), (R0 + e, 1), (R0, 1), (R0, -1)): vs.append((q * math.cos(a), q * math.sin(a), z + s * w / 2))
    for i in range(n):
        for k in range(4): fs.append((i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k))
    fs += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]; o = malha('casca', vs, fs); vivo(o, 40); marca(o, lambda c, i: (1.0 if math.hypot(c[0], c[1]) > R0 + e * .5 else 0.0, 0, 0)); m = M('casca'); n_ = m.nz(9, 3); m.cor(m.mistura(m.r, '#fbe3b4', m.rampa(n_, [(.3, '#ee7404'), (.7, '#fb962a')]))).rug(.34).relevo(n_, .5, .0006); return veste(o, m)


def flor_jambu(h=.045):
    ma = liso('jambu', '#e8a806', '#fbd22c', 3, .5, .8, 4, .0012); mv = verde('talo', '#3c6b1e', '#76a83a'); out = [veste(tubo('talo', [(0, 0, 0), (.003, 0, h * .5), (.001, 0, h)], .0010, 6), mv)]; o = veste(esfera('flor', .0062, .0062, .0090, 14, 10, .16, 1, 420), ma); o.matrix_world = lugar(.001, 0, h + .006); out.append(o)
    for i in range(3): f = folha('fj', FOLHA_H[:-1] + [(1, .02, .022)], .3, .3, 6, .0004); veste(f, mv); f.matrix_world = lugar(.002, 0, h * (.25 + .2 * i), 0, -.35, i * 2.2 + .5); out.append(f)
    return out


# ================= garrafas e latas =================
def gotas(w, h, px, n, sem=1, rmin=.018, rmax=.13, forca=1.0):
    """gotinhas de garrafa gelada: devolve (relevo em normal, claro, escuro); repete na horizontal; px = pontos por cm"""
    g = np.random.default_rng(sem); A = np.zeros((h, w), np.float32); T = np.zeros((h, w), np.float32)
    for i in range(n):
        r = px * (rmin + rmax * g.random() ** 6); al = 1 + .4 * g.random(); cx, cy = g.random() * w, g.random() * h; k = int(r * al + 2); ys = np.arange(max(0, int(cy) - k), min(h, int(cy) + k + 1)); xs = np.arange(int(cx) - k, int(cx) + k + 1)
        if not len(ys): continue
        dy, dx = np.meshgrid((ys - cy) / (r * al), (xs - cx) / r, indexing='ij'); d = 1 - dx * dx - dy * dy; q = np.sqrt(np.clip(d, 0, 1)) * r * .62; ix = np.ix_(ys, xs % w); m = q > A[ix]; A[ix] = np.where(m, q, A[ix]); T[ix] = np.where(m, dy, T[ix])
    A2 = cv2.GaussianBlur(np.concatenate([A[:, -8:], A, A[:, :8]], 1), (0, 0), .6)[:, 8:-8]; gx = (np.roll(A2, -1, 1) - np.roll(A2, 1, 1)) / 2; gy = np.gradient(A2, axis=0); n_ = np.stack([-gx * forca, -gy * forca, np.ones_like(A2)], -1); n_ /= np.linalg.norm(n_, axis=-1, keepdims=True); m = np.clip(A2 / 1.2, 0, 1); return n_ * .5 + .5, m * np.clip(-T, 0, 1), m * np.clip(T, 0, 1), m


def degrade(paradas, h): v = np.linspace(0, 1, h); c = np.array([[int(k[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, k in paradas]); return np.stack([np.interp(v, [p for p, _ in paradas], c[:, j]) for j in range(3)], -1).astype(np.float32)


def pele_gelada(nome, perfil, paradas, seg=48, voltas=3, w=320, h=768, n=900, sem=1, rug=.09, brilho=.10, alfa=1.0, metal=0.0, forca=.8, arte=None, claro=.34, escuro=.45, rmax=.13):
    """garrafa ou lata suada: cor por altura (ou arte pronta), gotas em relevo"""
    o = pele_com_uv(nome, perfil, seg, None, voltas); c = o['comp'] * 100; nor, cl, es, m = gotas(w, h, h / c, n, sem, rmax=rmax, forca=forca); a = np.repeat(degrade(paradas, h)[:, None], w, 1) if arte is None else arte; a = a * (1 - escuro * es[..., None]) + claro * cl[..., None] * (.35 + a); return veste(o, pronto(nome, imagem(nome, a), rug=rug, brilho=brilho, alfa=alfa, metal=metal, nor=imagem(nome + '-nor', nor, False)))


def rotulo(nome, im, r, z0, z1, ang=2.3, a=G, folga=.0004, seg=18, rug=.55):
    """papel colado na garrafa: im = PIL; r = raio ou funcao(z)"""
    f = r if callable(r) else (lambda z: r); o = pele_com_uv('rotulo', [(f(z) + folga, float(z)) for z in np.linspace(z0, z1, 5)], seg, None, 1.0, a - ang / 2, ang); return veste(o, pronto(nome, imagem(nome, np.asarray(im.convert('RGB'), np.float32)[::-1] / 255), rug=rug, brilho=0))


def tampinha(z, r=.0152, cor_='#d9a92e'):
    p = [(0, z + .0062), (r * .72, z + .0062), (r * .88, z + .0052), (r * .97, z + .0030), (r * 1.06, z)]; o = torno('tampinha', p[::-1], 84, lambda x, y, k, i: (x * (1 + (.05 * math.cos(21 * math.atan2(y, x)) if i < 2 else 0)), y * (1 + (.05 * math.cos(21 * math.atan2(y, x)) if i < 2 else 0)), k), fecha=False); return veste(o, pronto('tampinha', c=cor_, rug=.3, brilho=0, metal=1.0))


METAL = lambda c='#d7d9dc', rug=.24: pronto('metal', c=c, rug=rug, metal=1.0)


def lata(nome, H=.1222, r=.0331, cor_='#c9ccd1', arte=None, sem=1, w=832, n=1100, rug=.27, topo_=.0262, metal=.55):
    """lata de aluminio com arte impressa; arte(w, h) -> PIL"""
    b = r - .0095; zt = H - .0165; perfil = [(b, 0), (b + .0016, .0004), (b + .0062, .0042), (r - .0006, .0095), (r, .0125)] + [(r, float(z)) for z in np.linspace(.0125, zt, 5)[1:]] + [(r - .0008, zt + .0030), (r - .0035, zt + .0085), (topo_, H - .0040), (topo_ - .0003, H - .0024)]; comp = sum(math.dist(a_, b_) for a_, b_ in zip(perfil, perfil[1:])); h = int(round(w * comp / (2 * math.pi * r) / 32)) * 32
    im = arte(w, h) if arte else None; A = np.asarray(im.convert('RGB'), np.float32)[::-1] / 255 if im else np.ones((h, w, 3), np.float32) * np.array([int(cor_[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32); o = pele_gelada(nome + '-lata', perfil, None, 52, 1, w, h, n, sem, rug, 0, 1, metal, .8, A, .30, .30, .12); mt = METAL()
    t = topo_; tp = torno('tampa', [(t - .0003, H - .0024), (t + .0008, H - .0020), (t + .0010, H - .0006), (t + .0002, H), (t - .0010, H - .0003), (t - .0016, H - .0034), (t - .0024, H - .0046), (t - .0040, H - .0040), (t - .0060, H - .0034), (0, H - .0034)], 48, fecha=False); veste(tp, mt); an = torno('anel', [(.0062 + .0021 * math.cos(q), H - .0022 + .0007 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 7)], 20, lambda x, y, z, i: (x * .92, y * 1.35, z), fecha=False); veste(an, mt); an.location = (0, -.0065, 0); rb = veste(esfera('rebite', .0022, .0022, .0009, 10, 5), mt); rb.location = (0, .0022, H - .0026); return [o], [junta([tp, an, rb], 'tampa')]


def garrafa(nome, tipo='litrao', cor_='ambar', nivel=.80, sem=1, tampa='#d9a92e', gela=True):
    """garrafas de cerveja em tamanho real"""
    P = {'litrao': [(0.0385, 0), (.0418, .0030), (.0430, .0080), (.0430, .165), (.0424, .180), (.0375, .200), (.0275, .218), (.0195, .236), (.0165, .258), (.0152, .274), (.0148, .2805), (.0160, .2820), (.0162, .2900), (.0150, .2915), (.0142, .2925)],
         '600': [(0.0330, 0), (.0362, .0030), (.0373, .0080), (.0373, .148), (.0368, .160), (.0330, .180), (.0245, .202), (.0178, .224), (.0152, .246), (.0144, .262), (.0140, .2720), (.0153, .2735), (.0155, .2810), (.0145, .2825), (.0138, .2835)],
         'long': [(0.0268, 0), (.0296, .0026), (.0305, .0070), (.0305, .122), (.0300, .134), (.0262, .150), (.0196, .168), (.0154, .186), (.0140, .204), (.0135, .2160), (.0148, .2175), (.0150, .2240), (.0140, .2255), (.0134, .2265)]}[tipo]
    C = {'ambar': [(0, '#1c0903'), (.05, '#2f1005'), (.16, '#3d1506'), (.52, '#43180a'), (.62, '#4e1e09'), (nivel - .02, '#6a2c0c'), (nivel, '#4a1c08'), (nivel + .015, '#96501a'), (.93, '#8a4615'), (1, '#6a3210')], 'verde': [(0, '#03270d'), (.05, '#063c14'), (.16, '#0a5a1f'), (.52, '#0d6a26'), (.62, '#128033'), (nivel - .02, '#1f9a44'), (nivel, '#0c6424'), (nivel + .015, '#4fc06a'), (.93, '#3fb05c'), (1, '#2a8a44')]}[cor_]
    H = P[-1][1]; o = pele_gelada(nome, P, C, 48, 3, 320, 832, 820 if tipo != 'long' else 620, sem, .08, .14); return P, H, [o] + ([tampinha(H - .0045, .0150 if tipo != 'long' else .0142, tampa)] if tampa else [])


# ---------- artes ----------
def arte_rotulo(txt, sub=None, w=640, h=400, fundo=rotulos.CREME, cor_=rotulos.PRETO, faixa=rotulos.VERMELHO, mao=None):
    """rotulo da casa: papel creme, nome grande torto, faixa com o tamanho"""
    im = rotulos.I.new('RGB', (w, h), fundo); d = rotulos.D.Draw(im); b = int(h * .035); d.rounded_rectangle((b, b, w - b, h - b), int(h * .06), outline=rotulos.TERRA, width=max(3, int(h * .012))); cy = h * (.42 if sub else .5)
    if mao: rotulos.escreve(im, mao, w * .5, h * .17, w * .5, h * .13, rotulos.TERRA, 4, arq='mao.woff2'); cy = h * .47
    rotulos.escreve(im, txt, w * .5, cy, w * .84, h * (.40 if sub else .56), cor_, 4)
    if sub: y0 = int(h * .72); d.polygon([(0, y0 + h * .03), (w, y0 - h * .03), (w, y0 + h * .15), (0, y0 + h * .21)], fill=faixa); rotulos.escreve(im, sub, w * .5, y0 + h * .09, w * .8, h * .105, rotulos.CREME, 3.4)
    return im


def arte_lata(linhas, base, tinta_, faixa=None, sub=None):
    """arte da lata: nome grande na frente e atras, sobre metal pintado"""
    def f(w, h):
        im = rotulos.I.new('RGB', (w, h), base); d = rotulos.D.Draw(im)
        if faixa:
            for k in (.115, .80): d.rectangle((0, h * k, w, h * (k + .018)), fill=faixa)
        for cx in (.75, .25):
            n = len(linhas); a = .52 / n if n > 1 else .30
            for i, t in enumerate(linhas): rotulos.escreve(im, t, w * cx, h * (.44 + (i - (n - 1) / 2) * a * 1.02), w * .37, h * a * .80, tinta_ if i % 2 == 0 or not faixa else faixa, 5)
            if sub: rotulos.escreve(im, sub, w * cx, h * .735, w * .30, h * .045, tinta_)
        return im
    return f
