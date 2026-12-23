# receitas das comidas
from materiais import *
NOMES = {}


def receita(f): NOMES[f.__name__.replace('_', '-')] = f; return f


# ---------- louca ----------
def prato(raio=.13, fundo=.62, alt=.018, z=0, seg=52, nome='prato', oval=1.0, mat=None, cx=0, cy=0):
    f = raio * fundo; pf = [(0, 0), (f * .88, 0)] + curva([(f * .95, .0015), (f * 1.14, .0045), (raio * .985, alt - .001)], 3) + [(raio, alt), (raio * .985, alt + .0014)] + curva([(raio * .96, alt + .0008), (f * 1.13, .0078), (f * .98, .0052), (f * .8, .0046)], 3) + [(0, .0045)]
    o = marca(torno(nome, pf, seg, lambda x, y, zz, i: (cx + x * oval, cy + y, zz + z), fecha=False)); return veste(o, mat or louca())


def tigela(cx, cy, raio=.034, alt=.03, z=0, mat=None, seg=36, esp=.0028, reta=.72):
    pf = [(0, .0), (raio * .55, 0), (raio * .6, .002)] + curva([(raio * reta, alt * .22), (raio * .95, alt * .7), (raio, alt)], 3) + [(raio - esp * .5, alt + .0008), (raio - esp, alt)] + curva([(raio * .93 - esp, alt * .68), (raio * (reta - .06) - esp * .4, alt * .24), (raio * .42, .0045)], 3) + [(0, .0042)]
    return veste(marca(torno('tigela', pf, seg, lambda x, y, zz, i: (cx + x, cy + y, zz + z), fecha=False)), mat or louca('louca-t'))


def redondo(cx, cy, raio, z, h=.002, mat=None, ruga=.25, seg=30, an=6, nome='molho', esc=70):
    """molho dentro do potinho"""
    o = monte(nome, raio, h, seg, an, 2.2, ruga, z, sem=cx * 90, esc=esc)
    for v in o.data.vertices:                          # nunca passa da parede do potinho
        q = math.hypot(v.co.x, v.co.y)
        if q > raio: v.co.x *= raio / q; v.co.y *= raio / q
    o.location = (cx, cy, 0); aplica_pos(o); marca(o); return veste(o, mat)


def aplica_pos(o): o.data.transform(o.matrix_world if o.parent else o.matrix_basis); o.matrix_basis = Matrix.Identity(4)


def tabua(c, l, h=.018, canto=.02, z=0, cabo=0.0, mat=None):
    """tabua retangular de cantos redondos, com furo de pegar"""
    pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(6): a = math.radians(a0 + 90 * k / 5); pts.append((sx * (c / 2 - canto) + canto * math.cos(a), sy * (l / 2 - canto) + canto * math.sin(a)))
    o = extrusa('tabua', pts, h, z, .0022); return veste(marca(o), mat or madeira())


def extrusa(nome, pts, h, z=0, b=.002):
    n = len(pts); C = Vector((sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n)); vs, fs = [], []; an = [(z, b), (z + b, 0), (z + h - b, 0), (z + h, b)]
    for zz, r in an:
        for x, y in pts: d = (Vector((x, y)) - C); q = d - d.normalized() * r; vs.append((C.x + q.x, C.y + q.y, zz))
    for i in range(3):
        for k in range(n): k2 = (k + 1) % n; fs.append((i * n + k, i * n + k2, (i + 1) * n + k2, (i + 1) * n + k))
    fs += [tuple(range(n - 1, -1, -1)), tuple(3 * n + k for k in range(n))]; return vivo(malha(nome, vs, fs))


def tabua_redonda(raio=.15, h=.02, z=0, mat=None):
    b = .003; o = torno('tabua', [(0, z), (raio - b, z), (raio, z + b), (raio, z + h - b), (raio - b, z + h), (0, z + h)], 64, fecha=False); return veste(marca(vivo(o)), mat or madeira())


# ---------- batata, bacon, molhos ----------
def palitos(n, mat, comp=(.055, .092), esp=(.0075, .0095), moldes=6, seg=2, curva_=.004, bisel=.13, torce=.15, onde=None, z0=.05, passo=.0042, inc=.5, ang=None):
    mol = [barra(f'b{i}', R.uniform(*comp), R.uniform(*esp), R.uniform(*esp), seg, bisel, R.uniform(-curva_, curva_), R.uniform(-.1, .25), R.uniform(-torce, torce), i * 3.1) for i in range(moldes)]; ps = []; onde = onde or disco(.05)
    for o in mol: veste(o, mat)
    for i in range(n): x, y = onde(); ps.append(poe(R.choice(mol), lugar(x, y, z0 + i * passo, R.uniform(-.3, .3), R.uniform(-inc, inc), R.uniform(0, 6.28) if ang is None else ang + R.uniform(-.35, .35))))
    some(*mol); return ps


def base_batata(n=58, mat=None, mont=(.082, .036), passos=130, **k):
    p = prato(.128); m = monte('miolo-pilha', *mont, 30, 6, 1.9, .16, .0045, esc=60); mat = mat or frito(); veste(m, liso('fundo-pilha', '#c98a2c', '#e2a942', 2.4, .6, .6)); c = cerca(.108, .4); bs = palitos(n, mat, **k); derruba(bs, [p, m, c], passos); some(c); return p, m, bs


def bacon_bits(n=5, t=.012, h=.0032):
    out = []; esc_, gor = np.array(tinta('#8c2415')[:3]), np.array(tinta('#dd9a6c')[:3]); mt = pigmento('bacon', rug=.3)
    for q in range(n):
        o = bloco(f'bac{q}', t * R.uniform(.7, 1.3), t * R.uniform(.5, .9), h, .3, 1, .5, q * 4.1, 160, 0); a = o.data.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(o.data.vertices): f = .5 + .5 * math.sin(v.co.y * 900 + 2.5 * noise.noise(v.co * 160 + Vector((q, 0, 0))) + q); f = f * f; a.data[i].color = (*(esc_ * (1 - f * .75) + gor * f * .75), 1)
        out.append(veste(o, mt))
    return out


def gota(base, lista, tremor=.1, sem=0.0):
    def f(a):
        r = base * (1 + tremor * noise.noise(Vector((math.cos(a) * 1.7 + sem, math.sin(a) * 1.7, sem))))
        for a0, larg, comp in lista: d = (a - a0 + math.pi) % (2 * math.pi) - math.pi; r += comp * math.exp(-(d / larg) ** 2)
        return r
    return f


def fiapos(n, onde, z, comp=(.022, .05), raio=(.0011, .0021), mat=None, sobe=.012, lados=5, seg=5):
    """carne desfiada"""
    out = []
    for i in range(n):
        x, y = onde(); a = R.uniform(0, 6.28); c = R.uniform(*comp); zz = z(x, y) if callable(z) else z; k = R.uniform(-1, 1) * 1.6; pts = []; b = R.uniform(-.5, .7)
        for j in range(seg + 1): t = j / seg - .5; pts.append((x + c * t * math.cos(a + k * t), y + c * t * math.sin(a + k * t), zz + R.uniform(0, .002) + sobe * R.random() * (1 - 4 * t * t) * .6 + b * c * t * .35))
        r0 = R.uniform(*raio); o = tubo('fiapo', pts, lambda t, r0=r0: r0 * (.55 + .75 * math.sin(math.pi * min(1, max(0, t * .9 + .05)))), lados, .7); a_ = o.data.color_attributes['p']; veste(o, mat); idn = R.random() * 40
        for v in a_.data: v.color = (*v.color[:3], idn)
        out.append(o)
    return out


# ---------- acompanhamentos ----------
def arroz(cx, cy, r=.042, h=.032, n=330, z=.0048, oval=1.0, mat=None, gmat=None, tam=(.0062, .0021)):
    m = monte('arroz', r, h, 30, 7, 2.6, .05, z, oval, cx * 50, 60); m.data.transform(Matrix.Translation((cx, cy, 0))); marca(m); veste(m, mat or graos('arroz-base', ['#d9d2c2', '#efe9dc', '#ffffff'], 4.4, .5, .9, .002)); g = esfera('grao', tam[0] / 2, tam[1] / 2, tam[1] / 2, 5, 4); g.data.transform(rot(0, math.pi / 2, 0) @ Matrix.Scale(1, 4)) if False else None; veste(g, gmat or liso('arroz', '#f3efe4', '#fffdf8', 1.5, .38))
    s = semeia([m], [g], n, disco(r * 1.0, cx, cy, .5), .0002, (.8, 1.15), .7); some(g); return [m] + s


def feijao(cx, cy, rx=.05, ry=.036, n=74, z=.0048, h=.008, giro=0):
    m = monte('caldo', ry, h, 34, 6, 3.2, .16, z, rx / ry, cx * 70, 34); m.data.transform(Matrix.Translation((cx, cy, 0)) @ rot(0, 0, giro)); marca(m); veste(m, liso('caldo', '#6a3420', '#8d4d31', 1.6, .18, .3)); g = esfera('feijao', .0056, .0036, .0032, 8, 5, .08, 1); veste(g, liso('feijao', '#7a3a24', '#a35c3d', 1.1, .24))
    def onde(): x, y = disco(1)(); x, y = x * rx * .9, y * ry * .9; return cx + x * math.cos(giro) - y * math.sin(giro), cy + x * math.sin(giro) + y * math.cos(giro)
    s = semeia([m], [g], n, onde, .0004, (.85, 1.2), .5); some(g); return [m] + s


def farofa(cx, cy, r=.03, h=.018, z=.0048, n=80, oval=1.0, cores=('#9a6a1c', '#cf9a34', '#e8bd57', '#f3d483'), giro=0):
    m = monte('farofa', r, h, 34, 8, 1.7, .22, z, oval, cx * 90, 110); m.data.transform(Matrix.Translation((cx, cy, 0)) @ rot(0, 0, giro)); marca(m); veste(m, graos('farofa', list(cores), 5.2, .8, 1.0, .0026)); g = [bloco(f'fg{i}', .0036, .003, .0026, .3, 1, .3, i, 200, 0) for i in range(3)]; mt = liso('farofa-g', cores[1], cores[3], 3, .75)
    for o in g: veste(o, mt)
    bv = arvore([m]); s = semeia([m], g, n, disco(r * .96, cx, cy, .6), .0003, (.6, 1.3), .6); some(*g); return [m] + s


def cubinhos(cx, cy, r, n, cores, z=.0048, h=.014, t=.006, oval=1.0, monta=True):
    """vinagrete, pimentao, cebola picada"""
    m = monte('base-v', r * .92, h, 26, 5, 1.8, .2, z, oval, cx * 80, 80); m.data.transform(Matrix.Translation((cx, cy, 0))); marca(m); veste(m, liso('base-v', cores[0], cores[0], 2, .3)); ms = []
    for i, c in enumerate(cores):
        for q in range(2): o = bloco(f'c{i}{q}', t * R.uniform(.8, 1.25), t * R.uniform(.7, 1.1), t * R.uniform(.55, .9), .2, 1, .16, i * 3 + q, 150, 0); ms.append(veste(o, liso(f'cub{i}', c, c, 2, .22)))
    s = semeia([m], ms, n, disco(r, cx, cy, .55), .0012, (.7, 1.2), .8); some(*ms); return [m] + s


def anel_cebola(raio, esp=.0022, larg=.006, mat=None, sem=0.0, ab=6.2832, seg=22, sobe=.004):
    pts = []; vs, fs = [], []; n = seg
    for i in range(n + 1):
        a = ab * i / n; r = raio * (1 + .10 * noise.noise(Vector((math.cos(a) * 1.3 + sem, math.sin(a) * 1.3, sem)))); z = sobe * noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6 + sem, 3)))
        for dr, dz in ((-esp / 2, -larg / 2), (esp / 2, -larg / 2), (esp * .7, 0), (esp / 2, larg / 2), (-esp / 2, larg / 2), (-esp * .3, 0)): vs.append(((r + dr) * math.cos(a), (r + dr) * math.sin(a) * .92, z + dz))
    for i in range(n):
        for k in range(6): k2 = (k + 1) % 6; fs.append((i * 6 + k, i * 6 + k2, (i + 1) * 6 + k2, (i + 1) * 6 + k))
    if ab < 6.28: fs += [tuple(range(5, -1, -1)), tuple(n * 6 + k for k in range(6))]
    return veste(marca(malha('cebola', vs, fs), lambda c, i: (0, 0, 0)), mat or liso('cebola', '#e9d9b2', '#fbf4de', 1.2, .2))


def assenta(objs, sobre, folga=.0):
    """desce cada peca ate encostar no que esta embaixo"""
    bv = arvore(sobre)
    for o in objs:
        W = o.matrix_world; pior = 1e9
        for v in o.data.vertices:
            p = W @ v.co; h, _ = topo(bv, p.x, p.y)
            if h is not None: pior = min(pior, p.z - h.z)
        if pior < 1e8: o.matrix_world = Matrix.Translation((0, 0, -pior + folga)) @ W
    return objs


def salsinha(n=1, t=.012):
    """folhinhas de coentro/salsa em cacho"""
    f = folha('sl', [(0, .06), (.25, .30), (.5, .46), (.72, .34), (.86, .42), (1, .05, t)], .4, .25, 5); mt = verde('salsa', '#2c6e1b', '#63ad3c'); veste(f, mt); out = []
    for k in range(5 * n): a = 2 * math.pi * k / 5 + R.uniform(-.3, .3); out.append(poe(f, lugar(0, 0, .002 + .001 * k, 0, R.uniform(-.5, -.1), a, R.uniform(.7, 1.1))))
    some(f); return out


def verdinhos(n=3, t=.004): return [veste(folha(f'v{i}', [(0, .2), (.5, .55), (1, .1, t * R.uniform(.7, 1.3))], .3, .1, 2, .0003), verde('verdinho', '#2c6e1b', '#5da336')) for i in range(n)]


# ---------- carnes ----------
def cubo_carne(t=.028, sem=0.0, l=None, a=None): return bloco('cubo', t * R.uniform(.85, 1.05), (l or t) * R.uniform(.9, 1.1), (a or t) * R.uniform(.8, 1.0), .24, 2, .13, sem, 95, 1)


def espeto(tipo='carne', n=7, comp=.25, t=.028, mt=None):
    """espetinho no eixo x, centrado; devolve pecas em coordenada local"""
    pau = tubo('pau', [(-comp / 2, 0, 0), (-comp * .2, 0, 0), (comp * .2, 0, 0), (comp / 2 - .012, 0, 0), (comp / 2, 0, 0)], lambda q: .0016 if q < .95 else .0004, 8); veste(pau, madeira('bambu', '#e2bb7e', '#c99a58', '#99682f', rug=.6)); out = [pau]; ini = comp / 2 - .03 - n * t * .96
    mt = mt or {'carne': carne('carne', '#9a5833', '#6b331a', '#2b130a'), 'frango': carne('frango', '#eeb765', '#cf8433', '#8a4513', .3, .55)}.get(tipo)
    for i in range(n):
        o = cubo_carne(t, i * 5.3 + n) if tipo != 'linguica' else None; veste(o, mt); o.matrix_world = lugar(ini + (i + .5) * t * .96, R.uniform(-.0015, .0015), R.uniform(-.0015, .0015), R.uniform(-.4, .4), R.uniform(-.1, .1), R.uniform(-.12, .12)); out.append(o)
    return out


def move(objs, m):
    for o in objs: o.matrix_world = m @ o.matrix_world
    return objs


def fatias_bife(n=6, c=.085, l=.034, h=.013, mt=None, passo=.019, deita=.95, giro=0.0, ruga=.10):
    """bife fatiado, uma fatia encostada na outra; ao longo de x"""
    mt = mt or bife(); out = []
    for i in range(n):
        o = bloco('fatia', h, c * R.uniform(.88, 1.05), l * R.uniform(.9, 1.05), .22, 2, ruga, i * 3.7, 60, 1); me = o.data; H = (h, c, l)
        marca(o, lambda co, k: (max(abs(co[1]) * 2 / c, abs(co[2]) * 2 / l) ** 2.2, 0, 0)); veste(o, mt); o.matrix_world = lugar((i - n / 2) * passo, R.uniform(-.004, .004), l * .5 * math.cos(deita) + .008, 0, deita, giro + R.uniform(-.06, .06)); out.append(o)
    return out


def tira(c=.09, l=.024, h=.016, mt=None, sem=0.0): return veste(bloco('tira', c, l, h, .3, 2, .12, sem, 60, 1), mt)


def linguica(c=.12, r=.013, curva_=.018, mt=None, seg=16, lados=12, riscos=6):
    pts = [((i / seg - .5) * c, 0, -curva_ * (4 * (i / seg - .5) ** 2) + curva_) for i in range(seg + 1)]
    o = tubo('linguica', pts, lambda t: r * (max(.02, 1 - abs(2 * t - 1) ** 7)) ** .5 * (1 + .03 * math.sin(t * 40)) * (1 - .12 * (math.sin(t * math.pi * riscos * 2) > .86)), lados); marca(o, lambda c_, i: (0, 0, 0)); return veste(o, mt)


# ---------- paes ----------
def fatia_pao(larg=.10, alt=.075, h=.016, mt=None, sem=0.0, chato=.30):
    """fatia de pao italiano"""
    pts = []; n = 26
    for k in range(n):
        a = 2 * math.pi * k / n; x = math.cos(a); z = math.sin(a); e = 2.6; q = (abs(x) ** e + abs(z) ** e) ** (-1 / e); r = 1 + .035 * noise.noise(Vector((x * 1.8 + sem, z * 1.8, sem))); zz = z * q * (alt / 2) * (1.0 if z > 0 else .82); pts.append((x * q * larg / 2 * r * (1 + .06 * (z > 0)), zz * r))
    return veste(fatia_solida('pao', pts, h, .0014, sem=sem), mt)


def meio_pao(L=.082, W=.078, Hb=.022, Ht=.044, abre=.024, mc=None, mm=None, sem=0.0, seg=16, nx=9):
    """metade de um pao de sanduiche: corte em x=0, ponta em x=L; embaixo e em cima separados pelo recheio"""
    out = []; f = lambda x: (max(0, 1 - (x / L) ** 2.7)) ** .5
    for parte, H, z0, s in (('baixo', Hb, 0, -1), ('cima', Ht, Hb + abre, 1)):
        vs, fs, ms = [], [], []
        for i in range(nx + 1):
            x = L * (1 - (1 - i / nx) ** 1.7); k = f(x)
            for j in range(seg + 1):
                t = math.pi * j / seg; y = W / 2 * k * math.cos(t) * (1 + .02 * noise.noise(Vector((x * 40 + sem, j * .4, s)))); e = math.sin(t) ** (.62 if s > 0 else .42); zz = H * (k ** .8 if s > 0 else k ** .35) * e * (1 + .04 * noise.noise(Vector((x * 30 + sem, math.cos(t) * 2, s * 2))))
                vs.append((x, y, z0 + zz if s > 0 else z0 + H - zz)); ms.append(((zz / H) * (1.0 if s > 0 else .5) + .1, 0, 0))
        for i in range(nx):
            for j in range(seg): p = i * (seg + 1) + j; q = (p, p + seg + 1, p + seg + 2, p + 1); fs.append(q if s > 0 else q[::-1])
        o = malha('casca-' + parte, vs, fs); qm = {tuple(round(q, 6) for q in v): k for v, k in zip(vs, ms)}; marca(o, lambda c, i: qm.get(tuple(round(float(q), 6) for q in c), (0, 0, 0))); out.append(veste(o, mc))
        # face do corte e face que encosta no recheio
        pts = [(vs[j][1], vs[j][2]) for j in range(seg + 1)]; C = (0.0, z0 + (H * .42 if s > 0 else H * .58)); V, F, Q = [], [], []
        for k in (1.0, .93, .78, .5, .22):
            for y, z in pts: V.append((-.0004 - .0016 * (1 - k) ** .5, C[0] + (y - C[0]) * k, C[1] + (z - C[1]) * k)); Q.append(((1 - k), 0, 0))
        n = seg + 1
        for a in range(4):
            for j in range(n): j2 = (j + 1) % n; F.append((a * n + j, a * n + j2, (a + 1) * n + j2, (a + 1) * n + j))
        F.append(tuple(4 * n + j for j in range(n))); m = malha('corte-' + parte, V, F); qm2 = {tuple(round(q, 6) for q in v): k for v, k in zip(V, Q)}; marca(m, lambda c, i: qm2.get(tuple(round(float(q), 6) for q in c), (1, 0, 0))); out.append(veste(m, mm))
        zf = z0 if s > 0 else z0 + H; V = [(vs[i * (seg + 1)][0], vs[i * (seg + 1)][1] * q, zf) for i in range(nx + 1) for q in (1, .5, 0, -.5, -1)]; F = [(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j) for i in range(nx) for j in range(4)]; m = malha('miolo-' + parte, V, F); marca(m, lambda c, i: (.5, 0, 0)); out.append(veste(m, mm))
    return out


CAM = dict(alvo_z=.028, dist=.52, alt=.24, amostras=16, lado=520)
CAMP = dict(alvo_z=.02, dist=.56, alt=.30, amostras=16, lado=520)
CAMT = dict(alvo_z=.02, dist=.74, alt=.40, amostras=16, lado=520)


# ================= porcoes =================
@receita
def batata_simples(r):
    p, m, bs = base_batata(60); sal = esfera('sal', .0009, .0009, .0008, 4, 2); veste(sal, liso('sal', '#ffffff', rug=.3)); s = semeia(bs, [sal], 60, disco(.075), .0002, (.6, 1.3)); some(sal)
    fecha('batata-simples', [m] + bs + s, 9000, 1024, [p], retrato=CAM)


@receita
def batata_cheddar_bacon(r):
    p, m, bs = base_batata(54); q = cobre('cheddar', [m] + bs, gota(.055, [(G - .7, .22, .022), (G + .1, .2, .030), (G + .9, .22, .018), (1.2, .25, .024), (2.6, .2, .02), (3.6, .2, .016)], .14, 3), .0045); veste(q, liso('cheddar', '#ef8a00', '#ffab12', 1.2, .3))
    bb = bacon_bits(); s = semeia([q] + bs, bb, 46, disco(.066), .0004, (.7, 1.35), .5); some(*bb); fecha('batata-cheddar-bacon', [m] + bs + [q] + s, 10000, 1024, [p], retrato=CAM)


@receita
def batata_mamadi(r):
    p, m, bs = base_batata(54); q = cobre('cheddar', [m] + bs, gota(.056, [(G - .5, .2, .028), (G + .5, .22, .030), (1.6, .25, .022), (2.7, .2, .02), (.3, .2, .018)], .14, 5), .0042); veste(q, liso('cheddar', '#ef8a00', '#ffab12', 1.2, .3))
    c = cobre('catupiry', [m, q] + bs, gota(.034, [(G - .1, .3, .012), (G + 1.3, .3, .010), (1.0, .3, .012), (3.0, .3, .010)], .14, 9), .0065, liso=46); veste(c, liso('catupiry', '#f4eedd', '#fffdf4', 1.0, .24)); bb = bacon_bits(); s = semeia([q, c] + bs, bb, 34, disco(.062), .0004, (.7, 1.3), .5); some(*bb)
    bv = arvore([c]); h, _ = topo(bv, 0, .002); k = monte('ralado', .027, .017, 26, 6, 1.6, .25, h.z - .003, esc=90); veste(k, graos('ralado', ['#e9d9a4', '#f7edc8', '#fffbe8'], 5.4, .7, 1, .0022)); fi = [veste(barra(f'fp{i}', .008, .0011, .0009, 1, .1, .0006), liso('parm', '#f3e6b8', '#fffbe6', 2, .6)) for i in range(3)]; ff = semeia([k, c], fi, 90, disco(.033, 0, .002, .7), .0004, (.7, 1.3), .8); some(*fi)
    fecha('batata-mamadi', [m] + bs + [q, c, k] + s + ff, 11000, 1024, [p], retrato=CAM)


def gomo_batata(c=.075, l=.03, a=.026, sem=0.0):
    """batata rustica: um quarto de batata com casca por fora"""
    vs, fs, ms = [], [], []; nx, na = 8, 7
    for i in range(nx + 1):
        u = 2 * i / nx - 1; k = max(.12, (1 - abs(u) ** 2.4)) ** .5
        for j in range(na + 1): t = math.pi * (.12 + .76 * j / na) + math.pi; q = 1 + .05 * noise.noise(Vector((u * 3 + sem, t * 2, sem))); vs.append((u * c / 2, math.cos(t) * l / 2 * k * q, math.sin(t) * a * .75 * k * q)); ms.append((0, 0, 0))
        vs.append((u * c / 2 * .97, 0, a * .42 * k)); ms.append((1, 0, 0))
    n = na + 2
    for i in range(nx):
        for j in range(n): j2 = (j + 1) % n; fs.append((i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j))
    fs += [tuple(range(n - 1, -1, -1)), tuple(nx * n + j for j in range(n))]; o = malha('gomo', vs, fs); vivo(o, 48); qm = {tuple(round(q, 6) for q in v): k for v, k in zip(vs, ms)}; return marca(o, lambda c_, i: qm.get(tuple(round(float(q), 6) for q in c_), (0, 0, 0)))


def mat_rustica():
    m = M('rustica'); n = m.nz(1.1, 5); f = m.nz(7, 3); c = m.rampa(m.soma(m.vezes(n, .8), m.vezes(m.sorte, .2)), [(.28, '#f6cf74'), (.55, '#e2a544'), (.85, '#a9651d')]); k = m.rampa(m.nz(2.2, 5), [(.3, '#8a5220'), (.7, '#c08238')]); c = m.mistura(m.mapa(m.r, .02, .35, .85, 0), c, k); c = m.mistura(m.mapa(f, .58, .72, 0, .55), c, '#6b3a12'); m.cor(c).rug(.45).relevo(m.soma(n, f), .45, .0012); return m


@receita
def batata_louca(r):
    p = prato(.128); m = monte('miolo-pilha', .086, .042, 28, 6, 1.6, .14, .0045, esc=60); veste(m, liso('fundo-pilha', '#b87a26', '#d99c3a', 2.4, .6, .6)); mt = mat_rustica(); mol = [veste(gomo_batata(R.uniform(.052, .066), R.uniform(.022, .028), .022, i * 5), mt) for i in range(5)]; bs = []
    for i in range(34): a = i * 2.4; q = .042 + .05 * ((i % 7) / 7); bs.append(poe(R.choice(mol), lugar(q * math.cos(a), q * math.sin(a), .05 + i * .007, R.uniform(-.6, .6), R.uniform(-.2, .2), a + R.uniform(-.6, .6))))
    some(*mol); c = cerca(.102, .4); derruba(bs, [p, m, c], 130); some(c); bv = arvore([m] + bs); z = lambda x, y: (topo(bv, x, y)[0] or Vector((0, 0, .02))).z
    k = cobre('molho-carne', [m] + bs, gota(.054, [(G, .4, .014), (1.4, .5, .012), (3, .4, .010)], .2, 2), .011, an=14, seg=44); veste(k, carne('molho-carne', '#8a4527', '#642c15', '#34150a', .3, 0)); cv = carne('desfiada', '#a5643d', '#7a4224', '#3f1d0e', .32, 0); bk = arvore([k]); zk = lambda x, y: (topo(bk, x, y)[0] or topo(bv, x, y)[0] or Vector((0, 0, .02))).z; fs_ = fiapos(110, disco(.055), lambda x, y: zk(x, y) + .0005, (.016, .034), (.0011, .0021), cv, .007, 5, 4)
    cc = cubinhos(0, 0, .050, 46, ['#b3221a', '#d33a24', '#c22a1e'], z=.02, h=.02, t=.006); assenta(cc[1:], [k] + bs, -.001); some(cc[0]); cc = cc[1:]; cat = suspiro('catupiry', .024, .036, liso('catupiry', '#f4eedd', '#fffdf4', 1.0, .3)); h = max(zk(0, .004), .03); cat.location = (0, .004, h - .003); fecha('batata-louca', [m] + bs + [k, cat] + fs_ + cc, 11500, 1024, [p], retrato=CAM)


def suspiro(nome, r, h, mt, voltas=2.6, gomos=7, P=26, S=42):
    vs, fs = [], []
    for i in range(P + 1):
        t = i / P; r0 = r * (1 - t) ** .72 * (1 + .32 * math.sin(math.pi * min(1, t * 1.5))) + .0003; z = h * t ** .92
        for k in range(S): a = 2 * math.pi * k / S; q = r0 * (1 + .15 * math.cos(gomos * (a + t * voltas)) * (1 - t * .5)); vs.append((q * math.cos(a) + r * .12 * t ** 3, q * math.sin(a), z))
    for i in range(P):
        for k in range(S): k2 = (k + 1) % S; fs.append((i * S + k, i * S + k2, (i + 1) * S + k2, (i + 1) * S + k))
    fs += [tuple(range(S - 1, -1, -1)), tuple(P * S + k for k in range(S))]; return veste(marca(malha(nome, vs, fs), lambda c, i: (0, 0, 0)), mt)


@receita
def calabresa_acebolada(r):
    p = prato(.132); m = monte('miolo-pilha', .092, .046, 30, 6, 1.45, .10, .0045, esc=60); veste(m, calabresa('fundo-pilha', ('#7c2616', '#a84a2c'), '#4a130c')); mt = calabresa(); mol = [veste(rodela(f'r{i}', R.uniform(.0165, .0195), R.uniform(.006, .008), 18, R.uniform(1, 1.2), .2, .002, i * 3, 2), mt) for i in range(5)]; bs = []
    for i in range(70): a = i * 2.4; q = .088 * ((i * .618) % 1) ** .62; bs.append(poe(R.choice(mol), lugar(q * math.cos(a), q * math.sin(a), .06 + i * .0045, R.uniform(-.35, .35), R.uniform(-.35, .35), R.uniform(0, 6))))
    some(*mol); c = cerca(.108, .5); derruba(bs, [p, m, c], 140); some(c); an = cebola_crua(0, 0, .066, 22, [m] + bs, mat_cebola('cebola-dourada', '#f0d594', '#fff7de', '#d79f4c'), .0028, (.013, .023))
    for o in bs: aplica(o)
    enxuga([m] + bs, 7600)
    sl = salsinha(2, .022); bv = arvore([m] + bs + an); h, _ = topo(bv, .004, 0); move(sl, lugar(.004, 0, h.z)); fecha('calabresa-acebolada', [m] + bs + an + sl, 13500, 1024, [p], retrato=CAM)


@receita
def mandioca_frita(r):
    p = prato(.132); m = monte('miolo-pilha', .07, .022, 26, 5, 1.9, .16, .0045, esc=60); veste(m, liso('fundo-pilha', '#d9a84e', '#ecc878', 2.4, .6, .6)); mt = frito('mandioca', '#fbf0c4', '#f4d88c', '#d59c3c', '#f6ead0', .5); c = cerca(.112, .4); bs = palitos(19, mt, (.085, .115), (.019, .024), 5, 3, .004, .16, .12, disco(.03), .05, .013, .3); derruba(bs, [p, m, c], 140); some(c); sal = esfera('sal', .0011, .0011, .001, 4, 2); veste(sal, liso('sal', '#ffffff', rug=.3)); s = semeia(bs, [sal], 60, disco(.075), .0002, (.6, 1.3)); some(sal); fecha('mandioca-frita', [m] + bs + s, 8000, 1024, [p], retrato=CAM)


@receita
def mini_pasteis(r):
    p = prato(.132); mt = massa_frita(); mol = [veste(almofada(f'pas{i}', .076, .046, .026, 16, 10, .11, .0005, i * 4.2, .15), mt) for i in range(4)]; bs = []
    for i in range(8): a = i * 2 * math.pi / 8; bs.append(poe(mol[i % 4], lugar(.066 * math.cos(a), .066 * math.sin(a), .035, .15 * math.sin(a), .1, a + 1.2 + R.uniform(-.3, .3))))
    for i in range(4): a = i * math.pi / 2 + .5; bs.append(poe(mol[i % 4], lugar(.034 * math.cos(a), .034 * math.sin(a), .075, 0, .1, a + R.uniform(-.5, .5))))
    bs.append(poe(mol[0], lugar(0, 0, .12, 0, .1, .4))); some(*mol[1:]); c = cerca(.112, .4); derruba(bs, [p, c], 150, atrito=.95); some(c); bv = arvore(bs + [p]); h, _ = topo(bv, .005, .012)
    # o de cima aberto, com o queijo puxando
    ab = []; me_, mq = liso('massa-dentro', '#f3dca4', '#fff0c8', 2, .6), liso('queijo-puxa', '#fbe9b4', '#fff7da', 1, .22)
    for s in (-1, 1):
        o = poe(mol[0], Matrix.Identity(4)); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(s * .006, 0, 0), plane_no=(-s, 0, 0), clear_outer=True); bm.to_mesh(o.data); bm.free(); T = lugar(s * .012 + .004, .012, h.z + .017, 0, s * .42, .25); o.matrix_world = T; ab.append(o)
        q = esfera('recheio', .007, .0165, .0085, 14, 8, .25, s * 3, 120); veste(q, mq); q.matrix_world = T @ lugar(s * .007, 0, .001); ab.append(q)
    for i in range(4): y = .012 + (i - 1.5) * .006; ab.append(veste(tubo('fio', [(-.008 + .004, y, h.z + .016), (.004, y + R.uniform(-.002, .002), h.z + .010 - .002 * (i % 2)), (.016, y, h.z + .016)], lambda t: .0024 - .0014 * math.sin(math.pi * t), 6), mq))
    some(mol[0]); fecha('mini-pasteis', bs + ab, 10000, 1024, [p], retrato=CAM)


def coxa(sem=0.0, r=.0275, h=.082, seg=30):
    pf = curva([(0, 0), (.6, .015), (.9, .09), (1.0, .24), (.93, .40), (.70, .56), (.42, .72), (.20, .87), (.075, .97), (0, 1.0)], 3); return marca(torno('coxinha', [(a * r, b * h) for a, b in pf], seg, lambda x, y, z, i: (x * (1 + .05 * noise.noise(Vector((x * 40 + sem, y * 40, z * 30)))) + .0025 * (z / h) ** 3, y * (1 + .05 * noise.noise(Vector((x * 40, y * 40 + sem, z * 30)))), z), fecha=False), lambda c, i: ((c[2] / h) ** 3, 0, 0))


@receita
def coxinha(r):
    p = prato(.112); mt = empanado(); bs = []; md, mf = liso('massa-cox', '#f3d79a', '#fbeac0', 2, .6), None
    for i, (x, y) in enumerate([(-.052, .018), (.052, .020), (.0, .046)]): o = veste(coxa(i * 7), mt); o.matrix_world = lugar(x, y, .0055, R.uniform(-.06, .06), R.uniform(-.06, .06), i * 2); bs.append(o)
    mf = M('frango-d'); mp = mf.no('ShaderNodeMapping'); mf.liga(mf.loc, mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1, 1, .28); n = mf.ruido(7, 5, 1.2, mp.outputs[0]); mf.cor(mf.rampa(n, [(.3, '#a8713c'), (.5, '#dcae74'), (.75, '#f3d8a8')])).rug(.5).relevo(n, 1, .0025)
    for s, (x, y, g) in ((1, (-.027, -.030, .22)), (-1, (.027, -.030, -.22))):   # uma aberta ao meio, recheio para a frente
        o = coxa(31); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True); bm.to_mesh(o.data); bm.free(); veste(o, mt); T = lugar(x, y, .0055, -.10, 0, g, .97); o.matrix_world = T; bs.append(o)
        pf = curva([(0, .012), (.6, .03), (.9, .10), (1.0, .24), (.93, .40), (.70, .56), (.42, .72), (.20, .87), (.06, .96)], 3); C = [(a * .0275, b * .082) for a, b in pf] + [(-a * .0275, b * .082) for a, b in pf[::-1]]
        for k, prof, m_ in ((.985, 0, md), (.80, -.0012, mf)):
            cx, cz = 0, .034; V = [(cx + (a - cx) * q * k + (.0025 * (b / .082) ** 3), prof - (.0022 * (1 - q * q) * (.4 + noise.noise(Vector((a * 200, b * 160, 3)))) if m_ is mf else 0), cz + (b - cz) * q * k) for q in (1, .82, .6, .35) for a, b in C]; N = len(C); F = [(u * N + i, u * N + (i + 1) % N, (u + 1) * N + (i + 1) % N, (u + 1) * N + i) for u in range(3) for i in range(N)] + [tuple(3 * N + i for i in range(N))]; f = marca(malha('face', V, F), lambda c, i: (0, 0, 0)); veste(f, m_); f.matrix_world = T; bs.append(f)
        fp = fiapos(120, lambda: (0, 0), 0, (.004, .0095), (.0006, .0013), carne('frango-f', '#f6dcae', '#e0b27a', '#b9804a', .3, 0), .0016, 5, 3)
        for q in fp: zf = R.uniform(.013, .050); lf = .0165 * max(.15, min(1, (.064 - zf) / .034)); q.matrix_world = T @ lugar(R.uniform(-lf, lf), -.0008, zf, math.pi / 2 + R.uniform(-.35, .35), R.uniform(0, 6.28), 0) @ q.matrix_world; bs.append(q)
    fecha('coxinha', bs, 10000, 1024, [p], retrato=dict(CAM, dist=.46, alvo_z=.034))


@receita
def espetinho(r):
    p = prato(.122); f = farofa(-.002, -.032, .037, .021, .005, 130, 1.7); e = espeto('carne', 7, .25, .029); move(e, lugar(.002, .026, .0212, 0, 0, .10)); fecha('espetinho', f + e, 8500, 1024, [p], retrato=dict(CAM, dist=.5))


@receita
def porcao_de_pao(r):
    p = prato(.122); mt = miolo('miolo', tosta=.75, beira=.10); pt = []
    TA, TB = lugar(.030, .018, .0135, math.pi / 2, 0, -.32), lugar(-.018, -.010, .0375, math.pi / 2 + .36, .06, .16)
    for i, m_ in enumerate((TA, TB)): o = fatia_pao(.128, .088, .020, mt, i * 9.0); o.matrix_world = m_; pt.append(o)
    # azeite com oregano por cima
    T = TB; az = []; V = []; n = 34
    for q in (1, .7, .35, 0):
        for k in range(n): a = 2 * math.pi * k / n; rr = 1 + .22 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, 4))); V.append((.045 * q * rr * math.cos(a), .0106 + .0010 * (1 - q ** 4), .026 * q * rr * math.sin(a) + .002))
    F = [(u * n + i, u * n + (i + 1) % n, (u + 1) * n + (i + 1) % n, (u + 1) * n + i) for u in range(3) for i in range(n)]; o = marca(malha('azeite', V, F), lambda c, i: (0, 0, 0)); veste(o, liso('azeite', '#8f8a12', '#c2ab22', 1.4, .08)); o.matrix_world = T; az.append(o); vd = [veste(bloco(f'or{i}', .0032, .0018, .0009, .2, 1, .4, i, 300, 0), liso('oregano', '#3c4a1c', '#6d7a34', 3, .7)) for i in range(4)]
    # a face de cima da fatia olha para +y local: espalha no plano local
    for k in range(120): a, q = R.uniform(0, 6.28), R.random() ** .6; az.append(poe(R.choice(vd), T @ lugar(.047 * q * math.cos(a), .0116 if q < .8 else .0104, .029 * q * math.sin(a) + .002, math.pi / 2 + R.uniform(-.3, .3), R.uniform(-.3, .3), R.uniform(0, 6))))
    some(*vd); fecha('porcao-de-pao', pt + az, 7500, 1024, [p], retrato=CAM)


@receita
def couvert_da_mamadi(r):
    mw = madeira('madeira', '#b07a45', '#87552c', '#523016'); t = tabua(.30, .19, .018, .012, mat=mw); z = .018; L_ = [t]; C = []; lo = louca('louca-t')
    L_ += [tigela(-.086, .012, .042, .034, z, lo), tigela(-.008, .052, .040, .034, z, lo), tigela(.022, -.004, .034, .030, z, lo)]
    C.append(redondo(-.086, .012, .037, z + .024, .009, liso('sardela', '#8f1d10', '#c8401f', 3.2, .28, .9, 5, .002), .35)); C += cubinhos(-.086, .012, .030, 40, ['#a3230f', '#c43a1c', '#7c1a0c'], z + .026, .008, .006)[1:]
    pr = esfera('az-preta', .0105, .0085, .0082, 14, 9, .04, 1); veste(pr, liso('preta', '#120a10', '#2a1a22', 1, .16)); ve = esfera('az-verde', .0105, .0086, .0084, 14, 9, .04, 2); veste(ve, liso('verde-o', '#66701c', '#98a03a', 1, .2)); fundo = [redondo(-.008, .052, .034, z + .018, .004, liso('fp', '#140c12', '#140c12')), redondo(.022, -.004, .029, z + .016, .004, liso('fv', '#59611a', '#6f7a26'))]; C += fundo; bs = []
    for i in range(15): a = i * 2.4; bs.append(poe(pr, lugar(-.008 + .024 * (i / 15) ** .5 * math.cos(a), .052 + .024 * (i / 15) ** .5 * math.sin(a), z + .045 + .012 * i, R.uniform(-1, 1), R.uniform(-1, 1), a)))
    for i in range(14): a = i * 2.4; bs.append(poe(ve if i % 3 else pr, lugar(.022 + .02 * (i / 14) ** .5 * math.cos(a), -.004 + .02 * (i / 14) ** .5 * math.sin(a), z + .042 + .012 * i, R.uniform(-1, 1), R.uniform(-1, 1), a)))
    c1, c2 = cerca(.034, .4, z + .03, cx=-.008, cy=.052), cerca(.028, .4, z + .026, cx=.022, cy=-.004); derruba(bs, L_ + fundo + [c1, c2], 120); some(c1, c2, pr, ve); C += bs
    mq = liso('queijo-c', '#f6e3a4', '#fff3cc', 1.4, .4, .3); q = []
    for i, (x, y, zz, g) in enumerate([(-.036, -.062, 0, .2), (-.016, -.068, 0, -.3), (.004, -.064, 0, .5), (-.028, -.044, 0, .9), (-.008, -.048, 0, .1), (-.020, -.060, .0195, .5)]): o = veste(bloco('cubo-q', .0185, .0185, .0185, .10, 1, .03, i * 4, 60, 0), mq); vivo(o, 30); o.matrix_world = lugar(x, y, z + zz + .0093, 0, 0, g); q.append(o)
    al = [veste(folha(f'al{i}', [(0, .10), (.5, .14), (1, .05, .016)], .2, .2, 3), verde('alecrim', '#3a5a2c', '#6d8f54')) for i in range(2)]; q += [poe(R.choice(al), lugar(R.uniform(-.034, .002), R.uniform(-.070, -.044), z + .0405 if k % 2 else z + .021, 0, -.1, R.uniform(0, 6))) for k in range(16)]; some(*al); C += q
    ms = calabresa('salame', ('#a32f2a', '#c4524a'), '#5a2620'); f = [veste(rodela(f's{i}', .0235, .0028, 26, 1.1, .3, .003, i * 3, 3), ms) for i in range(5)]
    for i, o in enumerate(f): o.matrix_world = lugar(.050 + i * .0135, -.062 + .004 * (i % 2), z + .010 + .0004 * i, .25, -.62, .3 * i); C.append(o)
    mp = miolo('miolo', beira=.10); pz = [fatia_pao(.082, .058, .012, mp, i * 7.0) for i in range(4)]
    for i, o in enumerate(pz): o.matrix_world = lugar(.078 + .016 * i, .040 - .015 * i, z + .010 + .0085 * i, math.pi / 2 + (.30 if i else 0), 0, -.45 + .07 * i); C.append(o)
    fecha('couvert-da-mamadi', C, 12500, 1024, L_, 1024, retrato=CAMT)


# ================= pratos =================
def fritas_no_prato(cx, cy, n, fixos, r=.036, ang=None, mt=None, h=.4):
    c = cerca(r, h, .012, 30, cx, cy); mt = mt or frito(); bs = palitos(n, mt, (.052, .085), (.007, .009), 5, onde=disco(r * .5, cx, cy), z0=.04, passo=.006, inc=.3, ang=ang); derruba(bs, fixos + [c], 120); some(c); derruba(bs, fixos, 70); return bs   # sem o cercado, a pilha se acomoda


def tomate_fatia(cx, cy, z, r=.024, incl=(0, 0)):
    m = M('tomate'); g = m.conta('ABSOLUTE', m.conta('SINE', m.vezes(m.conta('ARCTAN2', m.y, m.x), 2.5))); c = m.mistura(m.mapa(g, .15, .6, 0, .75), '#d8412c', '#b5210f'); c = m.mistura(m.mapa(m.r, .60, .72, 0, 1), c, '#cf3a22'); c = m.mistura(m.mapa(m.r, .0, .22, 1, 0), c, '#e0674a'); c = m.mistura(m.mapa(m.r, .93, .99, 0, 1), c, '#a81408'); s_ = m.vz(5); c = m.mistura(m.vezes(m.mapa(s_, .0, .16, .9, 0), m.mapa(m.r, .3, .62, 1, 0)), c, '#f3c878'); m.cor(c).rug(.16).relevo(g, .3, .0008)
    o = rodela('tomate', r, .006, 30, 1.05, .2, .001, 3); veste(o, m); o.matrix_world = lugar(cx, cy, z, *incl); return o


@receita
def churrasco_da_mamadi(r):
    p = prato(.142); C = arroz(-.052, .034, .046, .036, 330) + farofa(.060, .020, .036, .017, .0048, 90, 1.25) + cubinhos(.052, .064, .030, 60, ['#c93422', '#d8482f', '#f1e9ee', '#4f8a2b'], .006, .013, .0075, 1.5) + cubinhos(.100, -.006, .020, 30, ['#c93422', '#d8482f', '#f1e9ee', '#4f8a2b'], .010, .011, .0075); mb = bife(); b = fatias_bife(7, .088, .036, .0135, mb, .0205, .86, 0); move(b, lugar(-.004, -.052, .004, 0, 0, -.10)); C += b
    sg = esfera('sal', .0010, .0010, .0009, 4, 2); veste(sg, liso('sal', '#ffffff', rug=.3)); C += semeia(b, [sg], 60, lambda: (R.uniform(-.08, .08), R.uniform(-.09, -.015)), .0002, (.6, 1.2)); some(sg); lo = louca('louca-t'); t_ = tigela(.066, .092, .028, .022, .012, lo); fj = feijao(.066, .092, .0235, .0235, 34, .028, .0045); fecha('churrasco-da-mamadi', C + fj, 12000, 1024, [p, t_], retrato=CAMP)


@receita
def prato_executivo(r):
    p = prato(.142); C = arroz(-.004, .036, .044, .034, 320) + feijao(.010, -.052, .056, .034, 74); C += farofa(.088, -.030, .030, .018, .0065, 70, 1.0); C.append(tomate_fatia(.066, .022, .020, .025, (.35, -.25))); C.append(tomate_fatia(.078, .012, .013, .025, (.12, -.1))); C += cubinhos(.064, .012, .015, 24, ['#f4eef2', '#e7d3e2', '#c9508a'], .018, .008, .0055)[1:]
    vd = verdinhos(3, .010); C += semeia([C[-1]] + C[:1] + C[-26:-1], vd, 7, disco(.014, .064, .014), .0005, (.8, 1.3)); some(*vd); b = fritas_no_prato(.062, .078, 17, [p] + C, .036, None); C += b
    for i, (x, y, z, g) in enumerate(((-.070, .030, .034, 1.02), (-.034, .012, .047, .92))): C += move(espeto('carne', 6, .22, .025), lugar(x, y, z, 0, .10, g))
    fecha('prato-executivo', C, 14500, 1024, [p], retrato=CAMP)


@receita
def baiao_de_dois(r):
    p = prato(.145, .66, .036, mat=barro()); C = []; m = monte('baiao', .108, .030, 44, 9, 2.3, .07, .0125, esc=70); veste(m, graos('baiao-base', ['#5b3a26', '#8a6343', '#b8946b', '#d8bd95'], 4.4, .45, .9, .0022)); C.append(m); g = esfera('grao', .0033, .0012, .0012, 5, 4); g2 = [veste(x, liso(n_, a, b_, 1.5, .4)) for n_, a, b_, x in (('g1', '#c9a97e', '#e8d3ac', g), ('g2', '#8f6a48', '#b48c60', poe(g, Matrix.Identity(4))))]; fj = veste(esfera('fr', .0048, .0033, .0030, 7, 5, .05, 1), liso('fradinho', '#2b1712', '#5a3427', 1, .25))
    for x in g2 + [fj]: x.data.transform(rot(0, 0, 0))
    C += semeia([m], g2, 330, disco(.103), .0003, (.8, 1.2), .8) + semeia([m], [fj], 90, disco(.102), .0006, (.85, 1.15), .6); some(*g2, fj); mb = bife(); b = fatias_bife(7, .068, .030, .0125, mb, .0185, .80, 0); move(b, lugar(-.010, .020, .030, 0, 0, .06)); C += b
    mq = liso('coalho', '#f6efdc', '#fffdf2', 1.3, .45, .2); q = []
    for i, (x, y) in enumerate([(-.080, .030), (-.072, -.014), (-.052, -.050), (.006, -.066), (.052, -.052), (-.028, .072), (-.092, .004)]): o = veste(bloco('cq', .019, .017, .015, .14, 1, .05, i * 3, 60, 0), mq); o.matrix_world = lugar(x, y, .08, R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, 3)); q.append(o)
    assenta(q, [m], -.003); C += q; C += cebola_crua(.030, -.030, .010, 3, [m], mat_cebola('cebola', '#f4e6c2', '#fffcf2', '#dcb06a'), .0016, (.012, .019)) + cebola_crua(-.050, .058, .006, 2, [m], mat_cebola('cebola2', '#f4e6c2', '#fffcf2', '#dcb06a'), .0016, (.011, .015))
    C += fritas_no_prato(.078, .030, 9, [p] + C[:1] + b, .034, 1.9, frito('mandioca', '#fbe39a', '#f0b549', '#b86c1a', '#c27a24', .45)) if False else []
    mm = palitos(10, frito('mandioca-f', '#fbdf8c', '#f2b040', '#b4681a', '#bd7420', .45), (.075, .100), (.012, .016), 4, 3, .004, .16, .12, disco(.016, .080, .022), .07, .009, .25, 1.75); c = cerca(.036, .4, .02, 30, .080, .022); derruba(mm, [p, m, c] + b, 120); some(c); derruba(mm, [p, m] + b, 70); C += mm; sl = verdinhos(3, .009); C += semeia(b, sl, 26, disco(.026, -.006, .024), .0008, (.7, 1.4), .7); some(*sl); fecha('baiao-de-dois', C, 14500, 1024, [p], retrato=CAMP)


def legume(t=.024, sem=0.0, casca='#1f1026', polpa=('#c9a25a', '#8a5a24')):
    """berinjela grelhada: um lado com casca"""
    o = bloco('berinj', t * R.uniform(.9, 1.2), t * R.uniform(.8, 1.05), t * R.uniform(.7, .95), .2, 2, .09, sem, 80, 1); return o


def mat_berinjela():
    m = M('berinjela'); n = m.nz(2.2, 5); c = m.rampa(n, [(.28, '#3a1f0e'), (.5, '#9a6a2c'), (.72, '#d3a85a')]); m.cor(m.mistura(m.mapa(m.r, .70, .80, 0, 1), c, '#1a0c20')).rug(m.mapa(m.r, .70, .80, .42, .18)).relevo(n, .6, .0014); return m


@receita
def prato_vegano(r):
    p = prato(.142); C = arroz(.004, .034, .046, .040, 340) + feijao(.004, -.054, .056, .034, 74) + farofa(.082, -.026, .034, .020, .0065, 80, 1.05); C.append(tomate_fatia(.056, .026, .022, .023, (.4, -.2))); C += cubinhos(.056, .016, .015, 24, ['#f4eef2', '#ead7e6', '#c9508a'], .016, .010, .0055)[1:]; mb = mat_berinjela(); bs = []
    for i in range(13): o = veste(legume(.023, i * 3.3), mb); a = i * 2.4; q = .022 * (i / 13) ** .5; o.matrix_world = lugar(-.074 + q * math.cos(a), -.010 + q * math.sin(a) * 1.4, .03 + i * .012, R.uniform(-1.5, 1.5), R.uniform(-.6, .6), R.uniform(0, 6)); bs.append(o)
    mp = liso('pimentao', '#b5170f', '#dc3a24', 1.4, .2, .2)
    for i in range(9): o = veste(bloco('pim', .018, .015, .0055, .3, 2, .14, i * 4, 80, 1), mp); a = i * 2.4; q = .024 * (i / 9) ** .5; o.matrix_world = lugar(-.074 + q * math.cos(a), -.008 + q * math.sin(a) * 1.3, .19 + i * .009, R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(0, 6)); bs.append(o)
    c = cerca(.040, .5, .010, 30, -.074, -.008); derruba(bs, [p, c] + C[:1], 130); some(c); C += bs; mt = frito(); C += fritas_no_prato(-.050, .078, 13, [p] + C[:1] + bs, .032, None, mt) + fritas_no_prato(.062, .076, 15, [p] + C[:1], .034, None, mt); fecha('prato-vegano', C, 15000, 1024, [p], retrato=CAMP)


# ================= lanches =================
def mat_fatia_queijo(n='cheddar', a='#f39410', b='#ffb52e'): return liso(n, a, b, .9, .28)


def queijo_mole(cx, cy, z, lado=.05, giro=0.0, sobre=None, mt=None, h=.0024):
    """fatia de queijo que cai por cima do recheio"""
    bv = arvore(sobre); n = 14; vs, fs = [], []
    for j in range(n + 1):
        for i in range(n + 1): u, v = (i / n - .5) * lado, (j / n - .5) * lado; x, y = cx + u * math.cos(giro) - v * math.sin(giro), cy + u * math.sin(giro) + v * math.cos(giro); p, _ = topo(bv, x, y, z + .03); vs.append((x, y, (p.z if p is not None else -1)))
    zz = np.array([v[2] for v in vs]).reshape(n + 1, n + 1); alto = zz.max(); base = np.where(zz < 0, alto - .05, zz); s_ = np.maximum(base, alto - .020)
    for _ in range(10): q = np.pad(s_, 1, mode='edge'); s_ = np.maximum((q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4, np.maximum(base, alto - .024))
    vs = [(x, y, float(s_.ravel()[k]) + .0006) for k, (x, y, _) in enumerate(vs)]
    for j in range(n):
        for i in range(n): p = j * (n + 1) + i; fs.append((p, p + 1, p + n + 2, p + n + 1))
    o = malha('fq', vs, fs); modifica(o, 'SOLIDIFY', thickness=h, offset=1.0); aplica(o); return veste(marca(o, lambda c, i: (0, 0, 0)), mt or mat_fatia_queijo())


def molheira(cx, cy, z, molho, pinta=None, r=.033, h=.030, lo=None):
    t_ = tigela(cx, cy, r, h, z, lo or louca('louca-t')); m = redondo(cx, cy, r * .885, z + h * .72, .0038, molho, .5); C = [m]
    if pinta: C += semeia([m], pinta, 34, disco(r * .8, cx, cy), .0003, (.5, 1.1), .3)
    return t_, C


def sanduiche(recheio, mc, mm, abre=.026, gira=((-.044, .012, .52), (.046, .014, math.pi - .52)), Hb=.020, Ht=.040, L=.080, W=.080):
    """duas metades de pe lado a lado, corte virado para a frente"""
    out = []
    for k, (x, y, g) in enumerate(gira):
        T = lugar(x, y, .0048, 0, 0, g + math.pi / 2 * 0); pe = meio_pao(L, W, Hb, Ht, abre, mc, mm, k * 9.0 + 2); rc = recheio(k, Hb, abre, L, W); out += move(pe + rc, T)
    return out


GIRO = ((-.022, .006, math.pi - .62), (.022, .010, .62))      # pontas para fora, corte para a frente


def carne_desfiada(k, z0, abre, L, W, tons=('#a0623c', '#744022', '#3a1a0d'), n=80, sai=.010, mt=None, mk=None):
    m = monte('recheio', .5, 1, 26, 6, 3.0, .12, 0, 1, k * 7.0, 8); m.data.transform(Matrix.Translation((L * .40, 0, z0 - .002)) @ Matrix.Diagonal((L * .94, W * 1.03, abre + .006, 1))); marca(m); veste(m, mk or carne('carne-molho', *tons, .3, 0)); mt = mt or carne('desfiada', tons[0], tons[1], tons[2], .3, 0); bv = arvore([m]); C = [m]
    for i in range(n):
        t = R.random(); lado = R.choice((-1, 1)); a = R.uniform(0, 6.28); c = R.uniform(.014, .034)
        if i % 2: x0, y0, z = -.002 + R.uniform(-.004, .004), R.uniform(-W * .46, W * .46), z0 + R.uniform(.001, abre); d = Vector((R.uniform(-.25, .1), R.uniform(-1, 1), R.uniform(-.7, .5)))
        else: x0 = R.uniform(0, L * .8); y0 = lado * W * .5 * (max(0, 1 - (x0 / L) ** 2.7)) ** .5 * R.uniform(.94, 1.06); z = z0 + R.uniform(.001, abre); d = Vector((R.uniform(-1, 1), R.uniform(-.2, .2), R.uniform(-.6, .4)))
        d.normalize(); q = [(x0 + d.x * c * u + .003 * math.sin(u * 5 + i), y0 + d.y * c * u + .003 * math.cos(u * 4 + i), z + d.z * c * u - .006 * (u * 2) ** 2) for u in (-.5, -.25, 0, .25, .5)]; r0 = R.uniform(.0011, .0022); o = tubo('fiapo', q, lambda u, r0=r0: r0 * (.5 + .8 * math.sin(math.pi * min(1, u * .9 + .05))), 5, .75); idn = R.random() * 40
        for v in o.data.color_attributes['p'].data: v.color = (*v.color[:3], idn)
        C.append(veste(o, mt))
    return C


def temperos(n=3): return [veste(bloco(f'tp{i}', .0024, .0018, .0007, .2, 1, .3, i, 300, 0), verde('tempero', '#3c6b22', '#6fa03c')) for i in range(n)]


@receita
def lanche_calabresa(r):
    p = prato(.135); mc, mm = casca_pao(), miolo('miolo', beira=.05); mt = calabresa(); mq = mat_fatia_queijo(); mce = liso('cebola', '#e2c58c', '#fbf0d2', 1.2, .2)
    def rec(k, z0, abre, L, W):
        C = []; ms = []
        for j in range(2):
            for i in range(4):
                for l in range(3): o = veste(rodela('r', .0165, .0072, 20, 1.1, .2, .001, i + j * 5 + l * 11 + k * 31, 2), mt); x = -.001 + i * .021 + j * .006; y = (l - 1) * .026 * (1 - .10 * i); o.matrix_world = lugar(x, y, z0 + .004 + j * .0085, R.uniform(-.16, .16), R.uniform(-.16, .16), R.uniform(0, 6)); ms.append(o)
        C += ms; q = [queijo_mole(.014, -.004, z0 + .02, .062, .35, ms, mq), queijo_mole(.044, .006, z0 + .02, .056, -.2, ms, mq)]; C += q
        for i in range(6): C.append(deita_fio('ceb', volta_xy(R.uniform(0, .05), R.uniform(-.024, .024), .013, 16, 1.4, R.uniform(0, 3), i * 3, 3.6), .0012, ms + q, mce, 6, 2.4, .0006, 10))
        return C
    lo = louca('louca-t'); C = sanduiche(rec, mc, mm, .025, GIRO); tp = temperos(); t_, mo = molheira(.052, -.074, .010, liso('maionese', '#efe3c4', '#fffaea', 1.1, .3), tp, .030, .027, lo); some(*tp); fecha('lanche-calabresa', C + mo, 14500, 1024, [p, t_], retrato=CAMP)


@receita
def lanche_carne_louca(r):
    p = prato(.135); mc, mm = casca_pao(), miolo('miolo', beira=.05); C = sanduiche(lambda k, z0, a, L, W: carne_desfiada(k, z0, a, L, W, ('#9a5531', '#6b3319', '#34140a'), 84), mc, mm, .030, GIRO); mo_ = liso('molho-tomate', '#a81c0e', '#d23a1e', 2.0, .2, .4, 4, .001)
    gt = veste(esfera('gota-m', .0052, .0044, .0026, 12, 7, .3, 2, 160), mo_); alvo = [o for o in C if o.name.startswith(('recheio', 'fiapo'))]; C += [o for o in semeia(alvo, [gt], 34, lambda: (R.uniform(-.075, .075), R.uniform(-.055, .035)), -.0006, (.5, 1.25), .8) if o.matrix_world.translation.z < .062]; some(gt)
    tp = temperos(); t_, mo = molheira(.012, -.082, .008, liso('maionese', '#efe3c4', '#fffaea', 1.1, .3), tp, .032, .030, louca('louca-t')); some(*tp); k = cobre('molho-cima', mo[:1], lambda a: .017 * (1 + .4 * noise.noise(Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, 3)))), .003, .008, -.078, 8, 28, 4); veste(k, mo_); fecha('lanche-carne-louca', C + mo + [k], 15000, 1024, [p, t_], retrato=CAMP)


@receita
def lanche_pernil(r):
    p = prato(.135); mc, mm = casca_pao(), miolo('miolo', beira=.05); mce = liso('cebola-dourada', '#a5672a', '#dcae66', 1.6, .2)
    def rec(k, z0, a, L, W):
        C = carne_desfiada(k, z0, a, L, W, ('#b57a50', '#8a5130', '#4a2413'), 80)
        for i in range(9): y = R.uniform(-W * .4, W * .4); z = z0 + R.uniform(.008, a); q = [(-.004 - .004 * math.sin(u * 3), y + (u - .5) * .030, z + .006 * math.sin(u * 5 + i) - .004 * u) for u in (0, .2, .4, .6, .8, 1)]; C.append(veste(tubo('ceb', q, .0019, 6, 1.6), mce))
        return C
    C = sanduiche(rec, mc, mm, .028, GIRO); tp = temperos(); t_, mo = molheira(.002, -.084, .008, liso('maionese', '#efe3c4', '#fffaea', 1.1, .3), tp, .036, .022, louca('louca-t')); some(*tp); fecha('lanche-pernil', C + mo, 15000, 1024, [p, t_], retrato=CAMP)


@receita
def lanche_vegano(r):
    p = prato(.135); mc, mm = casca_pao(), miolo('miolo', beira=.05); mb = mat_berinjela(); mt = liso('tomate-v', '#b51c10', '#dd4a2c', 1.6, .18, .2); ma = liso('azeitona-v', '#767c22', '#a3a83e', 1, .2); mp_ = liso('azeitona-p', '#161016', '#2c1f28', 1, .16); mce = liso('cebola-roxa', '#a8517e', '#efd6e6', 2.2, .2); mam = liso('pim-amarelo', '#e0a010', '#f4c832', 1.4, .22)
    def rec(k, z0, a, L, W):
        base = monte('fundo', .5, 1, 22, 5, 3, .15, 0, 1, k * 3.0, 8); base.data.transform(Matrix.Translation((L * .42, 0, z0 - .002)) @ Matrix.Diagonal((L * .9, W * .96, a, 1))); marca(base); veste(base, mb); C = [base]
        for i in range(40):
            ang = R.uniform(-1, 1); x = R.uniform(-.006, .004) if i % 5 < 3 else R.uniform(0, L * .75); y = R.uniform(-W * .45, W * .45) if i % 5 < 3 else R.choice((-1, 1)) * W * .5 * (max(0, 1 - (x / L) ** 2.7)) ** .5; z = z0 + R.uniform(.004, a + .002); T = lugar(x, y, z, R.uniform(-1.4, 1.4), R.uniform(-1.4, 1.4), R.uniform(0, 6)); q = i % 8
            if q in (0, 3, 5): o = veste(legume(.018, i * 3.1), mb)
            elif q in (1, 6): o = veste(bloco('tv', .015, .013, .010, .3, 2, .14, i, 80, 1), mt)
            elif q == 2: o = veste(rodela('az', .0075, .0042, 14, 1, .25, 0, i, 1, .0032), ma)
            elif q == 4: o = veste(rodela('az', .0075, .0042, 14, 1, .25, 0, i, 1, .0032), mp_)
            else: o = veste(bloco('pa', .018, .012, .005, .3, 1, .14, i, 80, 1), mam)
            o.matrix_world = T; C.append(o)
        for i in range(5): y = R.uniform(-W * .36, W * .36); C.append(veste(tubo('ceb', [(-.007 - .003 * math.sin(u * 3), y + (u - .5) * .026, z0 + a * .8 + .007 * math.sin(u * 3.1) ) for u in (0, .2, .4, .6, .8, 1)], .0017, 6, 1.5), mce))
        return C
    C = sanduiche(rec, mc, mm, .032, GIRO); t_, mo = molheira(.040, -.080, .009, liso('barbecue', '#2c0a04', '#4e160a', 1.0, .12), None, .033, .024, louca('louca-t')); fecha('lanche-vegano', C + mo, 15000, 1024, [p, t_], retrato=CAMP)


@receita
def maionese_barbecue(r):
    out, V = [], []; mv = vidro('plastico', '#f3f6f6', .24, .08)
    for x, m_, g in ((-.036, liso('maionese', '#ebe0c0', '#fdf7e4', 1.2, .3), 1), (.036, liso('barbecue', '#260804', '#4a140a', 1.0, .12), 0)):
        pf = [(0, .0012), (.0205, .0012), (.0216, .0022), (.0272, .0290)] + ([(.024, .0300), (.018, .0325), (.012, .0322), (.006, .0375), (.0, .0405)] if g else [(.022, .0292), (.012, .0294), (0, .0296)]); o = marca(torno('molho', pf, 44, (lambda a, b, z, i: (a, b, z + (.0014 * math.sin(math.atan2(b, a) * 2 + z * 420) if i > 4 and i < 8 else 0))) if g else None, fecha=False)); o.data.transform(Matrix.Translation((x, 0, 0))); marca(o); veste(o, m_); out.append(o)
        if g: tp = temperos(); bv = arvore([o]); out += semeia([o], tp, 40, disco(.026, x, 0), .0002, (.5, 1), .3); some(*tp)
        c = [(0, 0), (.0215, 0), (.0228, .0012), (.0312, .0375), (.0328, .0382), (.0328, .0392), (.0305, .0392), (.0222, .0022), (0, .0010)]; q = torno('potinho', c, 56, lambda a, b, z, i: (a + x, b, z), fecha=False); veste(q, mv); V.append(q)
    fecha('maionese-barbecue', out, 5000, 512, vidros=V, ao=.5, retrato=dict(CAM, dist=.36, alvo_z=.02, alt=.17))


@receita
def extra_queijo(r):
    t_ = tabua_redonda(.092, .016, 0, madeira('madeira', '#c79a62', '#a4713e', '#6e4522')); m = M('queijo'); n = m.nz(.5, 3); v = m.vz(.9); c = m.rampa(n, [(.3, '#f5b323'), (.7, '#ffcb45')]); c = m.mistura(m.mapa(v, .05, .12, .55, 0), c, '#d68f12'); m.cor(c).rug(.34).relevo(m.mapa(v, .03, .16, 0, 1), .6, .0018); out = []
    for i in range(5):
        L_ = .098; o = malha(f'fat{i}', [((u / 12 - .5) * L_, (w / 12 - .5) * L_, .0010 * noise.noise(Vector((u * .35 + i * 5, w * .35, i))) + (.0016 * ((u / 12 - .5) ** 2 + (w / 12 - .5) ** 2) * (3 if i == 4 else -2))) for w in range(13) for u in range(13)], [(w * 13 + u, w * 13 + u + 1, (w + 1) * 13 + u + 1, (w + 1) * 13 + u) for w in range(12) for u in range(12)]); modifica(o, 'SOLIDIFY', thickness=.0074, offset=1); aplica(o); vivo(o, 50); marca(o, lambda c_, k: (0, 0, 0)); o = [veste(o, m)][0]; a = o.data.color_attributes['p']
        for q in a.data: q.color = (*q.color[:3], i * 6.1)
        o.matrix_world = lugar(R.uniform(-.004, .004), R.uniform(-.004, .004), .0162 + i * .0086, R.uniform(-.02, .02), R.uniform(-.02, .02), [.1, .42, -.16, .62, .24][i]); out.append(o)
    fecha('extra-queijo', out, 7000, 1024, [t_], 1024, retrato=CAM)


@receita
def extra_abacaxi(r):
    p = prato(.112); m = M('abacaxi'); a = m.conta('ARCTAN2', m.y, m.x); f = m.conta('ABSOLUTE', m.conta('SINE', m.vezes(a, 13))); n = m.nz(4, 5, .6); c = m.rampa(m.soma(m.vezes(f, .45), m.vezes(n, .6)), [(.25, '#d99a14'), (.5, '#f2c230'), (.8, '#ffe06a')]); g = m.conta('SINE', m.vezes(m.soma(m.x, m.vezes(m.y, .35)), 4.1)); c = m.mistura(m.vezes(m.mapa(m.soma(g, m.vezes(n, .5)), .82, 1.05, 0, .92), 1), c, '#3a1c08'); c = m.mistura(m.mapa(m.r, .9, 1, 0, .5), c, '#b9741a'); c = m.mistura(m.vezes(m.g, .5), c, '#c98a1c'); m.cor(c).rug(.24).relevo(m.soma(f, n), .5, .0012); out = []
    for i, T in enumerate((lugar(.034, .010, .032, .78, .30, -.3), lugar(-.030, .004, .0175, .20, -.05, .2), lugar(.002, .046, .0165, -.10, .0, 1.0))):
        o = rodela('abx', .043, .015, 44, 1.03, .22, .0012, i * 4, 4, .011); o.data.transform(Matrix.Identity(4))
        for v in o.data.vertices: ang = math.atan2(v.co.y, v.co.x); q = 1 + .035 * abs(math.sin(ang * 6.5)) * (math.hypot(v.co.x, v.co.y) > .038); v.co.x *= q; v.co.y *= q
        veste(o, m); o.matrix_world = T; a_ = o.data.color_attributes['p']
        for q in a_.data: q.color = (*q.color[:3], i * 0.0)
        out.append(o)
    fecha('extra-abacaxi', out, 8000, 1024, [p], retrato=CAM)


# ================= tabuas =================
def mat_cebola(nome, a, b, beira):
    """cebola refogada: clara no meio, dourada na beirada"""
    m = M(nome); n = m.nz(2.2, 4, .4); c = m.rampa(n, [(.3, a), (.7, b)]); m.cor(m.mistura(m.mapa(m.r, .35, 1, 0, .75), c, beira)).rug(.2).relevo(n, .25, .0006); return m


def aro_cebola(cx, cy, r, sobre, mt, alt=.0058, esp=.0014, ab=6.2832, oval=1.0, giro=0.0, sem=0.0, seg=22, tomba=.45, piso=None):
    """rodela de cebola: faixa que assenta no que esta embaixo e abre para fora"""
    bv = arvore(sobre); fechado = ab > 6; xy = volta_xy(cx, cy, r, seg, oval, giro, sem, ab, .16); xy = xy[:-1] if fechado else xy; n = len(xy); z = []
    for x, y in xy: p, _ = topo(bv, x, y); z.append(max(p.z if p is not None else 0, piso or 0))
    b = np.array(z); q = b.copy()
    for _ in range(7):
        k = (np.roll(q, 1) + np.roll(q, -1)) / 2
        if not fechado: k[0], k[-1] = q[0], q[-1]
        q = np.maximum(k * .6 + q * .4, b - .0012)
    vs, fs, ms = [], [], []
    for i, (x, y) in enumerate(xy):
        dx, dy = x - cx, y - cy; d = math.hypot(dx, dy) or 1; dx /= d; dy /= d; h = alt * (.82 + .36 * noise.noise(Vector((i * .35 + sem, sem, 0)))); f = tomba * (1 + .5 * noise.noise(Vector((i * .3, sem, 4)))) * h
        for a, zz, e in ((-esp / 2, 0, 1), (esp / 2, 0, 1), (esp * .75 + f * .55, h * .55, 0), (esp / 2 + f, h, 1), (-esp / 2 + f, h, 1), (-esp * .75 + f * .55, h * .55, 0)): vs.append((x + dx * a, y + dy * a, float(q[i]) - .0004 + zz)); ms.append((e, 0, 0))
    for i in range(n if fechado else n - 1):
        j = (i + 1) % n
        for k in range(6): l = (k + 1) % 6; fs.append((i * 6 + k, i * 6 + l, j * 6 + l, j * 6 + k))
    if not fechado: fs += [tuple(range(5, -1, -1)), tuple((n - 1) * 6 + k for k in range(6))]
    o = malha('cebola', vs, fs); marca(o, lambda c, i: ms[i] if i < len(ms) else (0, 0, 0)); return veste(o, mt)


def cebola_crua(cx, cy, r, n, sobre, mt, esp=.0027, rs=(.012, .021)):
    """tiras de cebola: parede grossa e baixa, deitada, para o branco aparecer de cima; metade traz o anel de dentro"""
    C = []; esp = max(esp, .0026)
    for i in range(n):
        a = i * 2.4 + .4; q = r * ((i + .3) / n) ** .5; x, y = cx + q * math.cos(a), cy + q * math.sin(a); r_ = R.uniform(*rs); ab = R.choice([6.2832, 5.2, 4.0, 3.0]); k = dict(ab=ab, oval=R.uniform(1, 1.4), giro=a + R.uniform(-1, 1), sem=i * 3.0)
        C.append(aro_cebola(x, y, r_, sobre + C[-3:], mt, R.uniform(.0040, .0052), esp * R.uniform(.9, 1.15), seg=18, tomba=.62, **k))
        if i % 2 == 0: C.append(aro_cebola(x, y, r_ * .58, sobre + C[-3:-1], mt, R.uniform(.0038, .0048), esp, seg=13, tomba=.5, **k))
    return C


def fritas_soltas(cx, cy, r, n, fixos, mt, h=.5, z=.02): 
    c = cerca(r * 1.16, h, z, 34, cx, cy); m = monte('mf', r * .80, .022, 26, 6, 1.5, .15, z - .001, esc=60); m.data.transform(Matrix.Translation((cx, cy, 0))); marca(m); veste(m, liso('fundo-pilha', '#c98a2c', '#e2a942', 2.4, .6, .6)); b = palitos(n, mt, (.055, .090), (.0072, .0092), 6, onde=disco(r * .42, cx, cy), z0=z + .03, passo=.0045, inc=.2); derruba(b, fixos + [m, c], 125); some(c); derruba(b, fixos + [m], 60, foge=.045); return [m] + b


def pao_deitado(cx, cy, z, n, mt, giro=0.0, passo=(.022, 0), larg=.085, alt=.060):
    C = []
    for i in range(n): o = fatia_pao(larg, alt, .013, mt, i * 7.0 + cx * 90); o.matrix_world = lugar(cx + passo[0] * i, cy + passo[1] * i, z + .0068 + (.009 * i if i else 0), math.pi / 2 - (.26 if i else 0) * 0, -.22 if i else 0, giro + .08 * i); C.append(o)
    return C


@receita
def tabua_espetinhos(r):
    t_ = tabua(.40, .235, .02, .016); z = .02; lo = barro('barro-t'); L_ = [t_, tigela(-.150, .078, .038, .034, z, lo), tigela(.150, -.072, .036, .032, z, lo)]; C = farofa(-.150, .078, .033, .012, z + .024, 50); C += cubinhos(.150, -.072, .031, 60, ['#c93422', '#d8482f', '#f4eef0', '#4f8a2b'], z + .022, .008, .007); mc_, mf = carne('carne', '#9a5833', '#6b331a', '#2b130a'), carne('frango', '#eeb765', '#cf8433', '#8a4513', .3, .55); g = 1.12
    for i, (x, mt, tipo) in enumerate(((-.108, mc_, 'carne'), (-.066, mc_, 'carne'), (-.018, mf, 'frango'))): C += move(espeto(tipo, 6, .215, .026, mt), lugar(x, -.018, z + .0135, 0, 0, g))
    # linguica no espeto, queijo coalho e pao de alho
    ml = calabresa('linguica-a', ('#8c2c1a', '#b4492c'), '#531609'); pau = veste(tubo('pau', [(-.108, 0, 0), (0, 0, 0), (.108, 0, 0)], .0016, 8), madeira('bambu', '#e2bb7e', '#c99a58', '#99682f', rug=.6)); E = [pau]
    for i in range(5): o = veste(rodela('lg', .0145, .020, 18, 1, .3, .001, i, 2), ml); o.matrix_world = lugar(-.050 + i * .0225, 0, 0, 0, math.pi / 2, 0); E.append(o)
    C += move(E, lugar(.030, -.020, z + .0150, 0, 0, g)); mq = M('coalho'); n = mq.nz(1.4, 4); s_ = mq.conta('SINE', mq.vezes(mq.x, 6.0)); c = mq.rampa(n, [(.3, '#f5ead0'), (.7, '#fffaf0')]); c = mq.mistura(mq.vezes(mq.mapa(mq.soma(s_, mq.vezes(n, .6)), .72, 1.1, 0, .85), mq.mapa(mq.r, .5, .8, .35, 1)), c, '#6b3a14'); mq.cor(c).rug(.42).relevo(n, .3, .001); o = veste(bloco('coalho', .088, .034, .017, .10, 2, .02, 3, 30, 1), mq); pq = veste(tubo('pau', [(-.10, 0, 0), (0, 0, 0), (.066, 0, 0)], .0016, 8), madeira('bambu2', '#e2bb7e', '#c99a58', '#99682f', rug=.6)); C += move([o, pq], lugar(.082, -.006, z + .0090, 0, 0, g))
    ma = miolo('pao-alho', '#fbe7b4', '#eac474', '#c08a3c', .8, '#96501a', .10); o = fatia_pao(.105, .062, .022, ma, 5.0); o.matrix_world = lugar(.142, .052, z + .0112, math.pi / 2, 0, 1.0); C.append(o); tp = temperos(); C += semeia([o], tp, 44, disco(.036, .142, .052), .0003, (.7, 1.4), .3); some(*tp); fecha('tabua-espetinhos', C, 15500, 1024, L_, 1024, retrato=CAMT)


def croquete(sem, c=.052, r=.0125): 
    o = veste(bloco('isca', c, r * 2.1, r * 1.7, .42, 3, .16, sem, 70, 1), None); return o


@receita
def tabua_mista(r):
    t_ = tabua(.42, .28, .02, .018); z = .02; lo = louca('louca-t'); L_ = [t_, tigela(.120, -.028, .030, .026, z, barro('barro-t')), tigela(.168, .006, .026, .024, z, lo)]; mt = frito(); C = cubinhos(.120, -.028, .0255, 46, ['#c93422', '#d8482f', '#f4eef0', '#4f8a2b'], z + .018, .007, .0066) + farofa(-.172, -.052, .026, .013, z, 60, 1.0) + [redondo(.168, .006, .0225, z + .0175, .003, liso('maionese', '#efe3c4', '#fffaea', 1.1, .3), .4)]
    C += fritas_soltas(-.110, .062, .066, 40, [t_], mt); mm = palitos(12, frito('mandioca', '#fbf0c4', '#f4d88c', '#d59c3c', '#f6ead0', .5), (.070, .092), (.015, .019), 4, 3, .004, .16, .12, disco(.016, .012, .092), .07, .012, .25, .5); c = cerca(.050, .5, z, 30, .012, .090); derruba(mm, [t_, c], 120); some(c); C += mm; ml = calabresa('linguica-c', ('#7a2415', '#a84128'), '#4a140a'); lg = linguica(.165, .0165, .016, ml, 20, 12, 7); lg.matrix_world = lugar(-.070, -.018, z + .0165, math.pi / 2 * 0, 0, .72); C.append(lg); mb = bife(); bs = []
    for i in range(6): o = tira(.092, .023, .017, mb, i * 4.4); marca(o, lambda c_, k: (max(abs(c_[1]) / .0115, abs(c_[2]) / .0085) ** 2 * .9, 0, 0)); o.matrix_world = lugar(-.052 + .026 * i, -.074 + .012 * i, z + .0088, R.uniform(-.1, .1), 0, 1.15 + R.uniform(-.06, .06)); bs.append(o)
    C += bs; mf = empanado('isca', '#f3ae48', '#dd8424', '#a4520f', .5, 11); fr = [veste(croquete(i * 5.2), mf) for i in range(9)]
    for i, o in enumerate(fr): o.matrix_world = lugar(.062 + .020 * (i % 3), .046 + .018 * (i // 3) - .010 * (i % 3), z + .04 + .024 * i, R.uniform(-.2, .2), R.uniform(-.2, .2), 1.1 + R.uniform(-.4, .4))
    c = cerca(.046, .5, z, 30, .078, .052); derruba(fr, [t_, c] + bs + mm, 120); some(c); C += fr; fr2 = [veste(croquete(70 + i * 5.2), mf) for i in range(3)]
    for i, o in enumerate(fr2): o.matrix_world = lugar(.085 + .021 * i, -.092 + .006 * i, z + .0112, 0, 0, 1.25)
    C += fr2; C += cebola_crua(.004, -.012, .030, 9, [t_] + bs + [lg], mat_cebola('cebola', '#f4e6c2', '#fffcf2', '#dcb06a')); C += pao_deitado(.142, .078, z, 3, miolo('miolo', beira=.10), -.5, (.016, -.010)); fecha('tabua-mista', C, 17500, 1024, L_, 1024, retrato=CAMT)


def dupla(nome, principal):
    t_ = tabua_redonda(.150, .022); z = .022; lo = louca('louca-t'); L_ = [t_, tigela(.058, .108, .030, .028, z, lo), tigela(.106, .058, .030, .028, z, lo)]; C = cubinhos(.058, .108, .0255, 40, ['#b3221a', '#cf3a26', '#c22a1e'], z + .019, .006, .006); C[0].data.materials.clear(); veste(C[0], liso('molho-v', '#8f1208', '#c12a14', 2.4, .18, .4)); tp = temperos(); C.append(redondo(.106, .058, .0262, z + .020, .0034, liso('maionese', '#efe3c4', '#fffaea', 1.1, .3), .4)); C += semeia(C[-1:], tp, 24, disco(.024, .106, .058), .0003, (.5, 1), .3); some(*tp)
    C += fritas_soltas(-.068, -.014, .066, 40, [t_], frito()); C += pao_deitado(-.052, .096, z, 3, miolo('miolo', beira=.10), .15, (.020, -.004), .095, .066); C += principal(z, t_); fecha(nome, C, 16500, 1024, L_, 1024, retrato=CAMT)


@receita
def tabua_dupla_1(r):
    def pr(z, t_):
        mt = calabresa('calabresa', ('#b04a30', '#d57a55'), '#6a1f12'); m = monte('mf', .048, .018, 26, 5, 1.5, .12, z - .001, esc=60); m.data.transform(Matrix.Translation((.066, -.036, 0))); marca(m); veste(m, calabresa('fc', ('#7c2616', '#a84a2c'), '#4a130c')); bs = []
        for i in range(24): o = veste(rodela('r', R.uniform(.018, .0215), R.uniform(.007, .009), 20, 1.12, .2, .002, i * 3, 2), mt); a = i * 2.4; q = .050 * ((i * .618) % 1) ** .55; o.matrix_world = lugar(.066 + q * math.cos(a), -.036 + q * math.sin(a), z + .04 + i * .005, R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(0, 6)); bs.append(o)
        c = cerca(.071, .5, z, 34, .066, -.036); derruba(bs, [t_, m, c], 130); some(c); return [m] + bs + cebola_crua(.066, -.034, .036, 11, [m] + bs, mat_cebola('cebola-dourada', '#f0d594', '#fff7de', '#d79f4c'))
    dupla('tabua-dupla-1', pr)


@receita
def tabua_dupla_2(r):
    def pr(z, t_):
        b = fatias_bife(8, .088, .034, .0130, bife(), .0160, .98, 0, .15); move(b, lugar(.054, -.040, z - .003, 0, 0, .10)); return b + cebola_crua(.056, -.024, .034, 9, b + [t_], mat_cebola('cebola', '#f4e6c2', '#fffcf2', '#dcb06a'))
    dupla('tabua-dupla-2', pr)


if __name__ == '__main__': roda(NOMES)
