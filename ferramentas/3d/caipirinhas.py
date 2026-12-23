# tres caipirinhas na tabua, com os cartoes presos na boca do copo por pregador: copiado da foto enviada pela casa
from bebidas import *
from comidas import extrusa
import oficina, PIL.Image as PI
oficina.FINO = 10

NOME = 'promo-3-caipirinhas'
H, ZT, RM = .112, .018, .0375
COPOS = [(-.0815, .004, .5), (0, -.012, 2.6), (.0815, .004, 4.7)]          # x, y, giro
# copo, angulo na boca, ponto do cartao onde o pregador pega, inclinacao, tinta do pregador
CARTOES = [(0, -.58, .69, .150, ('#d64a6c', '#ea7892')), (1, .80, .46, .285, ('#1a68ae', '#3a8fd2')), (2, .88, .60, .135, ('#dcae1c', '#f2d04a'))]
CELULA = [(0, 0), (516, 0), (0, 460)]; FAIXA = (516, 460, 508, 234); LISO = (770 / 1024, 1 - 850 / 1024)
def uv_de(x, y, l=508, a=452): return (x + 3) / 1024, 1 - (y + a - 3) / 1024, (x + l - 3) / 1024, 1 - (y + 3) / 1024


def tabua_sulco(c=.326, l=.150, h=ZT, canto=.022, beira=.0125, larg=.0072, fundo=.0021, n=8):
    """tabua de cantos redondos com o sulco em volta"""
    def volta(d):
        r = max(.0035, canto - d); return [(sx * (c / 2 - d - r) + r * math.cos(a), sy * (l / 2 - d - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * k / (n - 1)) for k in range(n)]]
    an = [(0, .0024), (.0024, 0), (h - .0026, 0), (h - .0007, .0008), (h, .0027), (h, beira), (h - fundo * .72, beira + larg * .20), (h - fundo, beira + larg * .5), (h - fundo * .72, beira + larg * .80), (h, beira + larg)]
    m = 4 * n; vs = [(x, y, z) for z, d in an for x, y in volta(d)]; fs = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(an) - 1) for k in range(m)]
    fs += [tuple(range(m - 1, -1, -1)), tuple((len(an) - 1) * m + k for k in range(m))]; return veste(marca(vivo(malha('tabua', vs, fs), 40)), madeira('tabua-escura', '#7a4424', '#552c16', '#2b140a', rug=.50))


def cartao(k, onde, torto, L=.0520, A=.0463, nx=6, nz=5):
    """papel com a arte na frente; x = largura, -y = para fora do copo, z = para cima; origem no pregador"""
    u0, v0, u1, v1 = uv_de(*CELULA[k]); c, s = math.cos(torto), math.sin(torto); vs, fs, uv = [], [], []
    def p(i, j, tras):
        fx, fz = i / nx, j / nz; x, z = (fx - onde) * L, -(1 - fz) * A + .0026; solta = .0021 * (1 - fz) ** 2 + .0009 * (2 * fx - 1) ** 2 * (1 - fz)          # o papel abre um pouco embaixo
        return x * c - z * s, -.0005 - solta - (0 if tras else .0004), x * s + z * c
    m = (nx + 1) * (nz + 1); at = lambda i, j, t: (m if t else 0) + j * (nx + 1) + i
    for t in (0, 1): vs += [p(i, j, t) for j in range(nz + 1) for i in range(nx + 1)]
    w = lambda i, j: (u0 + (u1 - u0) * i / nx, v0 + (v1 - v0) * j / nz)
    for j in range(nz):
        for i in range(nx):
            fs.append((at(i, j, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0), at(i, j + 1, 0))); uv.append((w(i, j), w(i + 1, j), w(i + 1, j + 1), w(i, j + 1)))
            fs.append((at(i, j, 1), at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1))); uv.append((LISO,) * 4)
    for i in range(nx): fs += [(at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, 0), at(i, 0, 0)), (at(i, nz, 0), at(i + 1, nz, 0), at(i + 1, nz, 1), at(i, nz, 1))]; uv += [(LISO,) * 4] * 2
    for j in range(nz): fs += [(at(0, j, 0), at(0, j + 1, 0), at(0, j + 1, 1), at(0, j, 1)), (at(nx, j, 1), at(nx, j + 1, 1), at(nx, j + 1, 0), at(nx, j, 0))]; uv += [(LISO,) * 4] * 2
    return crua('cartao', vs, fs, uv)


def faixa_copo(V, centro=-.56, ang=1.88, z0=.0425, z1=.0710):
    o = pele_com_uv('faixa', [(V.Re(z) + .0003, float(z)) for z in np.linspace(z0, z1, 4)], 18, None, 1.0, G + centro - ang / 2, ang); u0, v0, u1, v1 = uv_de(*FAIXA)
    for d in o.data.uv_layers.active.data: d.uv = (u0 + (u1 - u0) * d.uv[0], v0 + (v1 - v0) * d.uv[1])
    return o


VIRA = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # perfil (y, z) + largura -> x, y, z
def pregador(k, tinta_, w=.0088):
    """duas pernas de madeira pintada e a mola; prende o vidro (y 0 a .0018) e o papel (y ate -.0010)"""
    mt = liso(f'pregador-{k}', *tinta_, 1.6, .46, .25, 4, .0005); meio = .0004; f = [(-.0014, -.0135), (-.0036, -.0128), (-.0046, -.0050), (-.0047, .0010), (-.0040, .0030), (-.0050, .0052), (-.0078, .0170), (-.0084, .0192), (-.0078, .0204), (-.0054, .0202), (-.0030, .0088), (-.0020, .0044), (-.0014, .0008)]; out = []
    for lado in (1, -1):
        pts = [(meio + lado * y, z) for y, z in f]; pts = pts if lado > 0 else pts[::-1]; o = extrusa('perna', pts, w, -w / 2, .0007); o.data.transform(VIRA); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); out.append(veste(marca(vivo(o, 38)), mt))
    aco = liso('mola', '#8f9296', '#c9ccd0', 3, .28); h_ = [(-.0052 + .0104 * i / 40, meio + .0027 * math.cos(i * math.pi / 5), .0026 + .0027 * math.sin(i * math.pi / 5)) for i in range(41)]
    out.append(veste(marca(tubo('mola', h_, .00055, 5)), aco)); return out


def preso(objs, copo, ang):
    """leva pregador e cartao para a boca do copo, virados para fora"""
    x, y, _ = COPOS[copo]; a = G + ang; return move(objs, Matrix.Translation((x + RM * math.cos(a), y + RM * math.sin(a), ZT + H)) @ rot(0, 0, ang))


def clareia(o, k=1.16, tom=(1.03, 1.0, .86)):
    """a boca do copo na mesma luz da bebida"""
    n = next(n for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); nome = n.image.name; a = le(NOME + '-topo'); a = np.clip(a * k * np.array(tom), 0, None); a = np.where(a < .8, a, .8 + .2 * (1 - np.exp(-(a - .8) / .2))); im = imagem(NOME + '-topo', a.astype(np.float32))
    for q in o.data.materials[0].node_tree.nodes:
        if q.type == 'TEX_IMAGE': q.image = im


def le(nome): return np.asarray(PI.open(f'{AQUI}/tex/{nome}.png').convert('RGB'), np.float32)[::-1] / 255          # linha 0 = embaixo


def turva(V, z, liq, parede_, w, h):
    """bebida turva: o copo limpo, mais um tanto do copo com limao e gelo encostados, na cor da foto"""
    zb = V.fundo + .0003; perfil = [(V.Re(float(k)) + .00005, float(k)) for k in np.linspace(zb, z, 12)]; pele = pele_com_uv('pele', perfil, V.ps); vid = transp('vidro', '#fbfffb', 1.46, 1.0); ims = []
    for k, (folga, mais) in enumerate(((.0003, []), (.0019, parede_))):
        ps = [V.vidro(vid), V.liquido(z, liq, folga)] + mais; f_ = [uma_so(ps)]; assa_visto(pele, f_, f'{NOME}-p{k}', w, h, 2 if RAS else 14, dentro=.024); some(*f_, *ps); ims.append(le(f'{NOME}-p{k}'))
    limpo, cheio = ims; t = (np.arange(h) + .5) / h; alvo = np.stack([np.interp(t, (0, .10, .45, .80, 1), [c[i] for c in ((204, 156, 54), (222, 182, 74), (233, 206, 104), (237, 219, 138), (243, 232, 174))]) for i in range(3)], -1)[:, None] / 255
    media = cv2.GaussianBlur(np.repeat(limpo[4:-4].mean(1, keepdims=True), 8, 1), (0, 0), 9)[:, :1]; media = np.concatenate([media[:1].repeat(4, 0), media, media[-1:].repeat(4, 0)]); k_ = alvo / np.clip(media, .05, 1)
    base = alvo * np.clip(limpo / np.clip(media, .05, 1), .80, 1.30) ** .55; c = np.clip(cheio * k_ * np.array([.98, 1.0, .96]), 0, 1); c = c + (1 - c) * .10
    a = np.arange(96) / 96 * 2 * math.pi; q = np.array([[fbm((math.cos(b) * .0355, math.sin(b) * .0355, zz * .09), 42, 3, 5.0) for b in a] for zz in np.linspace(0, 1, 40)], np.float32); q = (q - q.min()) / (q.max() - q.min()); q = cv2.resize(np.concatenate([q[:, -8:], q, q[:, :8]], 1), (round(w * 112 / 96), h), interpolation=cv2.INTER_CUBIC); m = round(w * 8 / 96); q = q[:, m:m + w]
    o = (.10 + .52 * np.clip((q - .25) / .5, 0, 1)) * np.interp(t, (0, .25, .7, 1), (.35, .8, 1, 1))[:, None]; r_ = base * (1 - o[..., None]) + c * o[..., None]
    g = np.random.default_rng(4); b_ = np.zeros((h, w), np.float32)
    for _ in range(260): cv2.circle(b_, (int(g.integers(4, w - 4)), int(h * g.random() ** .7 * .97)), int(g.integers(1, 3)), float(g.uniform(.3, 1)), -1, cv2.LINE_AA)
    b_ = cv2.GaussianBlur(b_, (0, 0), .7); r_ = r_ + (1 - r_) * (.34 * b_)[..., None]
    n = max(3, h // 40); r_[-n:] = r_[-n - 1:-n] * .5 + .5; r_[:n] = r_[n:n + 1] * .82                    # brilho na linha da bebida e fundo mais fechado
    im = imagem(NOME + '-parede', np.clip(r_, 0, 1).astype(np.float32)); veste(pele, pronto(NOME + '-parede', im, rug=.05, brilho=.16)); beirada(pele, V, z)
    disco_ = crua('fundo', [(0, 0, zb)] + [(V.Ri(zb + .003) * math.cos(2 * math.pi * k / 40), V.Ri(zb + .003) * math.sin(2 * math.pi * k / 40), zb) for k in range(40)], [(0, 1 + (k + 1) % 40, 1 + k) for k in range(40)], [((.5, .02),) * 3] * 40); disco_.data.materials.append(pele.data.materials[0]); return pele, disco_


def base_vidro(V, mat):
    """fundo grosso de vidro: transparente, com a quina e a curva de dentro brilhando"""
    r = V.Re(0); zb = V.fundo + .0003; f = lambda k: V.Re(k) + .00005; m = pronto('base', c='#c9d0bf', rug=.04, alfa=.34)
    a = veste(pele_com_uv('base', [(f(float(k)), float(k)) for k in np.linspace(.0016, zb, 4)], V.ps), m); q = [(r - .0036, .0002), (r - .0008, .0004), (f(.0016), .0016)]; b = pele_com_uv('labio', q, V.ps)
    c = pele_com_uv('labio', [(V.Ri(zb + .002) * .80, zb - .0019), (V.Ri(zb + .002) * .93, zb - .0013), (f(zb) - .0007, zb - .0001)], V.ps); return [a, veste(junta([b, c], 'labio-base'), mat[1])]


def monta():
    ceu(chao='#6a4a2c', meio='#f2e8d2'); V = Vaso([(.0266, 0), (.0271, .003), (.0320, .056), (RM, H)], esp=.0018, fundo=.0118, pele_seg=60, pele_aneis=13); z = .1035
    liq = transp('caipirinha', '#f0e090', 1.30, .30, .12, [(0, '#e8c95c'), (.040, '#f0dc7c'), (.080, '#f4ecaa'), (.105, '#f8f5d4')]); gelo = GELO('#fbf9ea', .80, .06, .10); d = []
    for i, (a, zz, g, e) in enumerate(((.95, .0830, .4, 1.0), (2.60, .0800, 1.3, .92), (4.55, .0840, .2, 1.05), (3.55, .0470, .9, .95), (.10, .0420, 1.7, .85))): d.append(na_parede(rodela_(LIMA(1.95), .0195 * e, .0040, i * 3.1), V, G + a, zz, g, .0004))
    for i, (a, zz, l) in enumerate(((.05, .0840, .020), (1.80, .0880, .018), (1.70, .0640, .020), (3.40, .0850, .019), (5.35, .0860, .020), (5.45, .0630, .018), (2.60, .0560, .016), (4.60, .0560, .017), (.80, .0560, .015))): q = V.Ri(zz) - l * .52; o = gelo_(l, i * 2.9, gelo, 3, .30); o.matrix_world = lugar(q * math.cos(G + a), q * math.sin(G + a), zz, R.uniform(-.4, .4), R.uniform(-.4, .4), G + a + R.uniform(-.25, .25)); d.append(o)
    pele, disco_ = turva(V, z, liq, d, *((224, 96) if RAS else (864, 352)))
    pc = []; topo_ = [(0, 0, .0990, .0215)] + [(.0222 * math.cos(a), .0222 * math.sin(a), k, l) for a, k, l in ((.25, .0982, .0205), (1.30, .1000, .0190), (2.42, .0976, .0215), (3.45, .1002, .0185), (4.50, .0984, .0208), (5.50, .0996, .0192))]
    for i, (x, y, k, l) in enumerate(topo_): o = gelo_(l, i * 3.7 + 1, gelo, 3, .33); o.matrix_world = lugar(x, y, k, R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, 6)); pc.append(o)
    for o, T in ((rodela_(LIMA(1.7), .0165, .0040, 5), lugar(.0110, -.0125, .1040, .42, .20, .4)), (rodela_(LIMA(1.6), .0155, .0040, 8), lugar(-.0120, .0125, .1036, -.40, .22, 1.1)), (veste(cunha_(.0150, 1.25), LIMA_MEIA(1.5)), lugar(-.0130, -.0140, .1010, .30, 1.25, 2.3))): o.matrix_world = T; pc.append(o)
    ps = [V.vidro(transp('vidro', '#fbfffb', 1.46, 1.0)), V.liquido(z, liq, .0003)] + pc; f_ = [uma_so(ps)]; topo = topo_bebida(V, z, pc, f_, NOME, 96 if RAS else 384, 2 if RAS else 14, .30, tris=1500); some(*f_, *ps); clareia(topo)
    aro = ARO(); vis = [pele, disco_, topo] + V.aro(z, aro) + base_vidro(V, aro)
    pecas = []
    for x, y, g in COPOS:
        for o in vis: q = bpy.data.objects.new(o.name, o.data); bpy.context.collection.objects.link(q); q.matrix_world = lugar(x, y, ZT, 0, 0, g) @ o.matrix_world; q.hide_render = True; pecas.append(q)
    some(*vis)
    im = PI.open(RAIZ + '/ferramentas/3d/arte/cartoes-caipirinha.webp').convert('RGB').resize((1024, 1024), PI.LANCZOS); arte = pronto('papel', imagem(NOME + '-papel', np.asarray(im, np.float32)[::-1] / 255), rug=.62, brilho=0); papel = []
    for x, y, _ in COPOS: papel += move([veste(faixa_copo(V), arte)], lugar(x, y, ZT))
    solidos = [tabua_sulco()]
    for k, (copo, ang, onde, torto, tinta_) in enumerate(CARTOES): papel += preso([veste(cartao(k, onde, torto), arte)], copo, ang); solidos += preso(pregador(k, tinta_), copo, ang)
    for o in papel: aplica(o)
    papel = [junta(papel, 'papel')]; papel[0].hide_render = True
    serve(NOME, pecas, solidos, 1024, 5200, .72, .030, retrato=False, extra=papel)
    for o in papel: o.hide_render = False
    foto(NOME, alvo_z=.066, dist=.66, alt=.25, amostras=8 if RAS else 24, lado=560 if RAS else 1100, ang=-.12)


if __name__ == '__main__': limpa(); monta()
