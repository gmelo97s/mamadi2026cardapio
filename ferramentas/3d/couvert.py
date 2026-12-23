# couvert da casa, igual a foto: petisqueira branca de cinco partes e tabua escura com papel xadrez e pao frances partido
# medidas tiradas da foto (o prato tem 29 cm). frente do modelo = -y
from comidas import *
import oficina

oficina.FINO = 12

RB = .1455                                                   # raio na borda
HB, HD, HA, PISO = .0360, .0335, .0390, .0045                # alturas: borda, divisorias, anel do meio e fundo
RA = .06125                                                  # raio do anel do meio (no centro da parede)
ANG = [math.radians(a) for a in (8, 98, 188, 278)]           # divisorias. setores: 0 azeitona, 1 queijo, 2 sardela, 3 calabresa
AZEITONA, QUEIJO, SARDELA, SALAME = range(4)
RAS = bool(os.environ.get('RAS'))                            # rascunho: menos passos e foto rapida


# ---------- petisqueira ----------
def smax(*v, k=.0011): m = max(v); return m + k * math.log(sum(math.exp((x - m) / k) for x in v))
def smin(*v, k=.0009): return -smax(*[-x for x in v], k=k)


def altura(r, th):
    """altura da louca por dentro: fundo, anel do meio, quatro divisorias e parede de fora, com os cantos arredondados do molde"""
    anel = smin(HA, HA - 4.4 * (abs(r - RA) - .0034)); fora = smin(HB + .002, PISO + 2.15 * (r - .1262)); div = -1.0
    if r > RA:
        for a in ANG:
            if math.cos(th - a) > 0: div = max(div, HD - 4.8 * (abs(r * math.sin(th - a)) - .0031))
    return smax(PISO, anel, smin(HD, div), fora)


def linhas_da_louca(dd=(0, .0022, .0038, .0058, .0088), meio=9):
    """linhas que acompanham as paredes: perto da divisoria correm paralelas a ela, no meio do setor abrem em leque"""
    L = []
    for i in range(4):
        a, b = ANG[i], ANG[(i + 1) % 4] + (2 * math.pi if i == 3 else 0)
        for d in dd: L.append(lambda r, a=a, d=d: a + math.asin(min(.9, d / max(r, .066))))
        for k in range(1, meio + 1): L.append(lambda r, a=a, b=b, f=k / (meio + 1): (lambda e: a + e + (b - a - 2 * e) * f)(math.asin(min(.9, dd[-1] / max(r, .066)))))
        for d in dd[:0:-1]: L.append(lambda r, b=b, d=d: b - math.asin(min(.9, d / max(r, .066))))
    return L


def petisqueira(mt):
    L = linhas_da_louca(); n = len(L); vs, fs = [], []
    dentro = [0, .030, .0465, .0506, .0540, .0567, .0588, .0612, .0636, .0658, .0692, .0732, .0770, .098, .1205, .1262, .1300, .1350, .1398]
    fora = [(.1424, .0367), (.1442, .0366), (.1454, .0354), (.1452, .0334), (.1434, .0312), (.1385, .0205), (.1312, .0098), (.1235, .0028), (.1165, 0), (.1085, .0010), (0, .0010)]
    for r in dentro:
        for f in L: th = f(r); vs.append((r * math.cos(th), r * math.sin(th), altura(r, th)))
    for r, z in fora:
        for f in L: th = f(r); vs.append((r * math.cos(th), r * math.sin(th), z))
    m = len(dentro) + len(fora)
    for i in range(m - 1):
        for k in range(n): k2 = (k + 1) % n; fs.append((i * n + k, i * n + k2, (i + 1) * n + k2, (i + 1) * n + k))
    return veste(marca(malha('petisqueira', vs, fs), lambda c, i: (0, 0, 0)), mt)


def no_setor(i, folga=.006, r0=.0755, r1=.1235):
    """sorteia um ponto (x, y) dentro de um setor"""
    a, b = ANG[i], ANG[(i + 1) % 4] + (2 * math.pi if i == 3 else 0)
    def f():
        r = math.sqrt(R.uniform(r0 ** 2, r1 ** 2)); e = math.asin((folga + .0065) / r); th = R.uniform(a + e, b - e); return r * math.cos(th), r * math.sin(th)
    return f


def cerca_setor(i, h=.35, z=.02, folga=.0045, r0=.0680, r1=.1370):
    """parede invisivel em volta de um setor, para nada pular a divisoria enquanto cai"""
    a, b = ANG[i], ANG[(i + 1) % 4] + (2 * math.pi if i == 3 else 0); p = []; e0, e1 = math.asin(folga / r0), math.asin(folga / r1)
    for k in range(13): t = a + e1 + (b - a - 2 * e1) * k / 12; p.append((r1 * math.cos(t), r1 * math.sin(t)))
    for k in range(12, -1, -1): t = a + e0 + (b - a - 2 * e0) * k / 12; p.append((r0 * math.cos(t), r0 * math.sin(t)))
    n = len(p); return malha('cerca', [(x, y, z) for x, y in p] + [(x, y, z + h) for x, y in p], [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)])


def dentro(ps, lim=.1392):
    """tira a peca que parou em cima da borda"""
    fica = []
    for o in ps:
        if max(math.hypot(q.x, q.y) for q in (o.matrix_world @ v.co for v in o.data.vertices)) > lim: diz('fora da borda', o.name); bpy.data.objects.remove(o, do_unlink=True)
        else: fica.append(o)
    return fica


def cai(i, moldes, n, fixos, z0=.055, passo=.0085, passos=120, tomba=1.6, r0=.0795, r1=.1210, cola=60):
    """solta n pecas dentro do setor; a cerca some e elas se acomodam"""
    f = no_setor(i, .008, r0, r1); bs = []
    for k in range(n): x, y = f(); bs.append(poe(moldes[k % len(moldes)], lugar(x, y, z0 + k * passo, R.uniform(-tomba, tomba), R.uniform(-tomba, tomba), R.uniform(0, 6.28))))
    c = cerca_setor(i); derruba(bs, fixos + [c], passos); some(c)
    if cola: derruba(bs, fixos, cola, foge=.03)
    return bs


# ---------- comidas ----------
def mat_sardela():
    m = M('sardela'); n = m.nz(.9, 5, .5); f = m.nz(5.5, 4); v = m.vz(3.4); g = m.vz(7.5)
    c = m.rampa(m.soma(m.vezes(n, .6), m.vezes(f, .4)), [(.32, '#932404'), (.50, '#bd4206'), (.68, '#d65c0c'), (.82, '#e9821f')])
    c = m.mistura(m.mapa(v, .0, .13, .85, 0), c, '#64170a'); c = m.mistura(m.mapa(g, .0, .14, .55, 0), c, '#f3a04c'); c = m.mistura(m.mapa(m.r, .35, 1, 0, .8), c, '#ee7a10')      # azeite na beirada
    m.cor(c).rug(m.soma(m.mapa(n, .3, .7, .60, .46), m.vezes(m.r, -.30))).relevo(m.soma(n, m.vezes(f, 1.1), m.mapa(v, 0, .2, .6, 0)), .8, .0017); return m


def sardela(z=.0215, nr=13, nt=21):
    a, b = ANG[SARDELA], ANG[SALAME]; vs, fs, ms = [], [], []; r0, r1 = .0662, .1366
    for i in range(nr + 1):
        for j in range(nt + 1):
            u, v = i / nr, j / nt; r = r0 + (r1 - r0) * u; e = math.asin(.0036 / r); th = a + e + (b - a - 2 * e) * v; x, y = r * math.cos(th), r * math.sin(th); perto = max(0, 1 - min(u * (r1 - r0), (1 - u) * (r1 - r0), v * r * 1.5, (1 - v) * r * 1.5) / .0075)
            q = Vector((x * 70, y * 70, 2)); h = .0011 * noise.noise(q) + .0006 * noise.noise(q * 2.7) + .0010 * perto ** 2; vs.append((x, y, z + h)); ms.append((perto, 0, 0))
    for i in range(nr):
        for j in range(nt): p = i * (nt + 1) + j; fs.append((p, p + nt + 1, p + nt + 2, p + 1))
    o = malha('sardela', vs, fs); acerta_face(o); return veste(marca(o, lambda c, i: ms[i]), mat_sardela())


def acerta_face(o):
    """malha aberta: garante a face virada para cima"""
    if sum(p.normal.z * p.area for p in o.data.polygons) < 0: o.data.flip_normals()
    return o


def oliva(sem=0.0, c=.0140, r=.0100, furo=True):
    """azeitona sem caroco: furinho escuro numa ponta"""
    pf = [(0, -c), (r * .30, -c * .965), (r * .62, -c * .80), (r * .90, -c * .44), (r, -c * .02), (r * .93, c * .40), (r * .70, c * .745), (r * .40, c * .925)]
    pf += [(r * .25, c * .955), (r * .19, c * .90), (r * .15, c * .70), (0, c * .66)] if furo else [(r * .18, c * .985), (0, c)]
    d = lambda x, y, z, i: (x * (1 + .05 * noise.noise(Vector((x * 90 + sem, y * 90, z * 60)))), y * (1 + .05 * noise.noise(Vector((x * 90, y * 90 + sem, z * 60 + 3)))), z)
    o = torno('oliva', pf, 13, d, fecha=False); return marca(o, lambda co, i: (1.0 if furo and co[2] > c * .60 and math.hypot(co[0], co[1]) < r * .26 and co[2] < c * .952 else 0.0, co[2] / c * .5 + .5, 0))


def mat_oliva():
    m = M('oliva'); n = m.nz(.9, 4, .3); f = m.nz(7, 3); c = m.rampa(m.soma(m.vezes(n, .75), m.vezes(m.sorte, .28)), [(.28, '#57540f'), (.52, '#787220'), (.80, '#989038')])
    c = m.mistura(m.mapa(f, .56, .76, 0, .34), c, '#b0a44c'); c = m.mistura(m.mapa(m.g, .93, 1.0, 0, .45), c, '#5a4c14'); c = m.mistura(m.mapa(m.r, .2, .8, 0, 1), c, '#1d1706')
    m.cor(c).rug(m.mapa(n, .3, .7, .15, .24)).relevo(f, .18, .0005); return m


def biquinho(sem=0.0, k=1.0):
    """pimenta biquinho: gotinha vermelha"""
    pf = [(0, -.0062), (.0030, -.0056), (.0055, -.0032), (.0064, 0), (.0058, .0030), (.0038, .0054), (.0018, .0074), (.0007, .0092), (0, .0096)]
    d = lambda x, y, z, i: (k * (x + .0011 * (max(0, z) / .009) ** 2 * math.cos(sem)), k * (y * (1 + .05 * math.sin(sem))), k * z)
    return marca(torno('biquinho', pf, 11, d, fecha=False), lambda c, i: (max(0, c[2] / .0096 / k), 0, 0))


def mat_biquinho():
    m = M('biquinho'); n = m.nz(1.3, 3); c = m.rampa(m.soma(m.vezes(n, .7), m.vezes(m.sorte, .3)), [(.3, '#a30a06'), (.6, '#cf1a0c'), (.85, '#e8401c')]); m.cor(c).rug(.13).relevo(n, .12, .0005); return m


def fatia_curada(sem, r=.0140, h=.0015):
    """calabresa curada: rodela fina, meio oval, que encolheu, ficou torta e dobrou"""
    o = rodela('salame', r * R.uniform(.90, 1.10), h, 19, R.uniform(1.05, 1.32), .28, .0016, sem * 3.1, 3); k, f = (6, 12, 20, 30, 42, 58, 16, 26, 36, 9, 48)[sem % 11], R.uniform(0, 3.14); t = R.uniform(-11, 11); q = R.uniform(-9, 9)
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x); d = 1 + .07 * noise.noise(Vector((math.cos(a) * 1.6 + sem, math.sin(a) * 1.6, sem))) + .03 * noise.noise(Vector((math.cos(a) * 5 + sem, math.sin(a) * 5, sem))); v.co.x *= d; v.co.y *= d
        u, w = v.co.x * math.cos(f) + v.co.y * math.sin(f), -v.co.x * math.sin(f) + v.co.y * math.cos(f); v.co.z += k * u * u + t * u * w + q * w * w + .0009 * noise.noise(Vector((v.co.x * 170 + sem, v.co.y * 170, 2))); e = 1 - .30 * min(1, k * abs(u) / .62); v.co.x -= u * math.cos(f) * (1 - e); v.co.y -= u * math.sin(f) * (1 - e)
    return vivo(o, 42)


def mat_curada():
    m = M('curada'); n = m.nz(1.1, 5, .8); v = m.vz(1.15); g = m.vz(2.7); f = m.nz(6.5, 4); borra = m.vezes(m.conta('SUBTRACT', f, .5), .42)
    c = m.rampa(n, [(.28, '#560d09'), (.50, '#8c1f17'), (.72, '#b23a2e')]); c = m.mistura(m.mapa(m.soma(v, borra), .13, .25, .97, 0), c, '#f4d3c1'); c = m.mistura(m.mapa(m.soma(g, borra), .10, .22, .88, 0), c, '#e9b7a4')
    c = m.mistura(m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', n, .5), .16)), .88, .98, 0, .9), c, '#3d0907'); c = m.mistura(m.g, c, '#5a120d'); c = m.tom(c, .20)
    m.cor(c).rug(m.mapa(n, .3, .7, .40, .56)).relevo(m.soma(n, m.mapa(v, 0, .3, .8, 0), m.vezes(f, .5)), .5, .0011); return m


def mat_berinjela_ref():
    m = M('berinj-ref'); n = m.nz(1.3, 5, .7); f = m.nz(7, 4); polpa = m.rampa(m.soma(m.vezes(n, .75), m.vezes(f, .25)), [(.28, '#3d2a10'), (.46, '#6b5320'), (.62, '#8f7a38'), (.80, '#b59f5a')]); casca = m.rampa(n, [(.30, '#12130a'), (.55, '#2a2a12'), (.78, '#4b4a20')])
    c = m.mistura(m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', f, .5), .5)), .38, .62, 0, 1), polpa, casca); c = m.mistura(m.mapa(m.nz(.5, 2), .55, .70, 0, .45), c, '#5a2a10'); m.cor(m.tom(c, .30)).rug(m.mapa(n, .3, .7, .14, .28)).relevo(m.soma(n, m.vezes(f, .6)), .75, .0016); return m


def tira_ber(P, r0, achata, rola, sobre, mt, sem):
    """tira mole de berinjela: fita grossa, torta, com casca de um lado"""
    lados = 7; o = deita_fio('tira', P, lambda t: r0 * (.50 + .62 * math.sin(math.pi * min(1, max(0, t * .84 + .08)))), sobre, None, lados, achata, R.uniform(-.0010, .0004), 3); nv = len(o.data.vertices)
    for v in o.data.vertices: q = v.co * 150; v.co += Vector((noise.noise(q + Vector((sem, 0, 0))), noise.noise(q + Vector((0, sem, 9))), .8 * noise.noise(q + Vector((3, 0, sem))))) * r0 * .42
    n = nv // lados; idn = o.data.color_attributes['p'].data[0].color[3]; marca(o, lambda c, i: (.5 + .5 * math.sin(2 * math.pi * (i % lados) / lados + rola), 0, 0))
    for v in o.data.color_attributes['p'].data: v.color = (*v.color[:3], idn)
    return veste(o, mt)


def caponata(prende):
    """berinjela refogada: tiras com casca escura e polpa cor de oliva, cebola, pedacinhos de pimentao, tudo brilhando de azeite"""
    base = monte('cap', .0535, .0225, 38, 8, 1.7, .30, .0190, sem=3, esc=105); mb = mat_berinjela_ref(); veste(base, mb); C = [base]
    for v in base.data.vertices:
        q = math.hypot(v.co.x, v.co.y)
        if q > .0535: v.co.x *= .0535 / q; v.co.y *= .0535 / q
    marca(base, lambda c, i: (.55 + .8 * noise.noise(Vector((c[0] * 120, c[1] * 120, 4))), 0, 0)); ceb = liso('cap-ceb', '#94703a', '#c4a468', 1.2, .16, .2)
    for i in range(54):
        a, q = i * 2.399, .0480 * ((i + .5) / 54) ** .58; x, y = q * math.cos(a), q * math.sin(a); g = R.uniform(0, 6.28); c = R.uniform(.013, .029); k = R.uniform(-1.3, 1.3); fina = i % 7 == 3; r0 = R.uniform(.0018, .0026) if fina else R.uniform(.0034, .0056); P = []
        for j in range(6): t = j / 5 - .5; X, Y = x + c * t * math.cos(g + k * t), y + c * t * math.sin(g + k * t); d = math.hypot(X, Y); s = min(1, .0515 / max(d, 1e-6)); P.append((X * s, Y * s))
        C.append(tira_ber(P, r0, R.uniform(.34, .58), R.choice((0, 1.57, 1.57, 3.1, 4.7)) + R.uniform(-.5, .5), C[-9:] + [base], ceb if fina else mb, i * 2.3))
    pim = liso('cap-pim', '#8a1d0a', '#c14a1e', 1.6, .18, .2); mol = [veste(bloco(f'pp{i}', .0098, .0058, .0022, .3, 1, .26, i * 3, 130, 0), pim) for i in range(3)] + [veste(bloco(f'pc{i}', .0082, .0070, .0048, .3, 1, .32, i * 5, 140, 0), mb) for i in range(5)]
    C += semeia(C, mol, 34, disco(.047), -.0004, (.6, 1.1), .8); some(*mol); return C


def queijo_temperado():
    m = M('queijo-t'); n = m.nz(1.2, 4); f = m.nz(10, 3); v = m.vz(6.5); c = m.rampa(m.soma(m.vezes(n, .7), m.vezes(f, .3)), [(.3, '#f0d388'), (.7, '#fdeab4')]); c = m.mistura(m.mapa(v, .0, .11, .6, 0), c, '#8f8a45'); m.cor(m.tom(c, .06)).rug(.40).relevo(m.soma(n, m.vezes(f, .6)), .35, .0009); return m


def floco(sem=0.0, c=.0042, l=.0022, h=.0007):
    """oregano: folhinha seca, so a parte de cima"""
    v = [(-c / 2, 0, 0), (0, -l / 2, .0001), (c / 2, .0002, 0), (.0003, l / 2, .0001), (.0002 * math.sin(sem), .0002, h)]; return marca(acerta_face(malha('floco', v, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])), lambda c_, i: (0, 0, 0))


# ---------- pao ----------
def mat_casca():
    """m.r = altura 0..1, m.g = perto da base, m.b = perto do corte"""
    m = M('casca-f'); n = m.nz(.42, 4, .5); f = m.nz(5, 4); x = m.no('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); x.inputs['Scale'].default_value = .95; q = m.no('ShaderNodeVectorMath', operation='ADD'); z = m.no('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 1.6; m.liga(m.loc, z.inputs['Vector']); m.liga(m.loc, q.inputs[0]); m.liga(z.outputs['Color'], q.inputs[1]); m.liga(q.outputs[0], x.inputs['Vector']); racha = x.outputs['Distance']
    c = m.rampa(m.soma(m.vezes(m.r, .34), m.vezes(n, .62), m.vezes(m.conta('SUBTRACT', f, .5), .10)), [(.24, '#f0c273'), (.44, '#e6a546'), (.62, '#d98a2e'), (.82, '#bd6a1e')]); c = m.mistura(m.mapa(racha, .0, .035, .42, 0), c, '#f9dfa8')
    borda = m.soma(m.b_, m.vezes(m.conta('SUBTRACT', f, .5), .7)); c = m.mistura(m.mapa(borda, .45, 1.05, 0, .72), c, '#f8dda4'); c = m.mistura(m.mapa(m.g, .15, 1, 0, .60), c, '#f3d49a')
    m.cor(m.tom(c, .10)).rug(m.mapa(n, .3, .7, .34, .52)).relevo(m.soma(n, m.mapa(racha, 0, .05, 0, .8), m.vezes(f, .45)), .55, .0014); return m


def mat_miolo():
    m = M('miolo-f'); v = m.vz(2.3); v2 = m.vz(5.2); n = m.nz(1.4, 4); c = m.rampa(n, [(.3, '#eccb8c'), (.7, '#fae5b6')]); c = m.mistura(m.mapa(v, .06, .24, .60, 0), c, '#d8ad69'); c = m.mistura(m.mapa(v2, .04, .20, .45, 0), c, '#cf9f58')
    c = m.mistura(m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', n, .5), .3)), .0, .22, .85, 0), c, '#dd9a42'); m.cor(c).rug(.76).relevo(m.soma(m.mapa(v, 0, .3, 0, 1), m.mapa(v2, 0, .3, 0, .6)), .7, .0017); return m


def pao_frances(L, W, H, cortes, meio, mc, mm, sem=0.0):
    """pao frances partido em pedacos fofos: a casca afunda junto de cada corte. cortes = posicoes 0..1 no comprimento; meio = tambem partido ao comprido.
    devolve [(pecas do pedaco, centro)]"""
    k = lambda x: max(0.0, 1 - abs(2 * x / L) ** 2.5) ** .5; ped = []
    def P(x, t, xa=None, xb=None, dm=None):
        q = k(x); s = 1 + .05 * noise.noise(Vector((x * 34 + sem, t * 1.5, sem))) + .02 * noise.noise(Vector((x * 110 + sem, t * 5, sem))); y, z = W / 2 * q ** .92 * math.cos(t) * s, H * q ** .74 * math.sin(t) ** .72 * s; d = min([abs(x - c) for c in (xa, xb) if c is not None] + ([abs(y)] if meio else []) + [1]); f = math.exp(-(d / .0050) ** 1.35); return (x, y * (1 - .035 * f), z * (1 - .17 * f)), f
    for i in range(len(cortes) - 1):
        xa, xb = (cortes[i] - .5) * L, (cortes[i + 1] - .5) * L; pa, pb = i == 0, i == len(cortes) - 2; ca, cb = None if pa else xa, None if pb else xb; c_ = xb - xa; tr = [0, .0017, .0048, .0100]
        ini = [xa + d for d in tr] if not pa else [xa, xa + c_ * .025, xa + c_ * .09, xa + c_ * .22]; fim_ = [xb - d for d in tr[::-1]] if not pb else [xb - c_ * .22, xb - c_ * .09, xb - c_ * .025, xb]; xs = ini + ([(ini[-1] + fim_[0]) / 2] if fim_[0] - ini[-1] > .006 else []) + fim_; nx = len(xs) - 1
        for lado in ((0, .5), (.5, 1)) if meio else ((0, 1),):
            u = [0, .10, .24, .42, .60, .76, .87, .95, 1] if meio else [0, .06, .15, .28, .42, .58, .72, .85, .94, 1]; ts = [math.pi / 2 * v if lado[0] == 0 else math.pi / 2 * (2 - v) for v in u] if meio else [math.pi * v for v in u]; ts = ts if lado[0] == 0 else ts[::-1]; nt = len(ts) - 1; ta = 0 if lado[0] == 0 else 1; vs, fs, ms = [], [], []; N = nt + 1
            for x in xs:
                for t in ts: p, f = P(x, t, ca, cb); vs.append(p); ms.append((p[2] / H, max(0, 1 - p[2] / H * 5) ** 2, f))
            for a in range(nx):
                for j in range(nt): q = a * N + j; fs.append((q, q + N, q + N + 1, q + 1))
            cas = malha('casca', vs, fs); marca(cas, tabela(vs, ms)); veste(cas, mc); O = [cas]
            corte = lambda V, F, Q: O.append(veste(marca(malha('miolo', V, F), tabela(V, Q)), mm))
            for x, s in ([] if pa else [(xa, -1)]) + ([] if pb else [(xb, 1)]):              # corte atravessado: do contorno para dentro, em aneis
                arco = [P(x, t, ca, cb)[0][1:] for t in ts]; zt = arco[-1][1] if ta == 0 else arco[0][1]; vao = [(0.0, zt * f) for f in ((.66, .33) if ta == 0 else (.33, .66))] if meio else []; fundo = [] if meio else [(arco[-1][0] * (1 - f) + arco[0][0] * f, 0.0) for f in (.33, .66)]
                cont = arco + (vao + [(0.0, 0.0)] if meio else fundo) if ta == 0 else [(0.0, 0.0)] + vao + arco; bor = [0] * len(arco) + ([1] * len(vao) + [.4] if meio else [0] * len(fundo)) if ta == 0 else [.4] + [1] * len(vao) + [0] * len(arco)
                cy, cz = sum(p[0] for p in cont) / len(cont), sum(p[1] for p in cont) / len(cont); V, F, Q = [], [], []; n = len(cont)
                for a, e in enumerate((1.0, .84, .45)):
                    for (y, z), b in zip(cont, bor): yy, zz = cy + (y - cy) * e, cz + (z - cz) * e; V.append((x + s * (.0022 * (1 - e) ** .5 + (.0014 * noise.noise(Vector((yy * 120 + sem, zz * 120, x * 50))) if a else 0)), yy, zz)); Q.append((max(b, (1 - e) * 2.2), 0, 0))
                V.append((x + s * .0024, cy, cz)); Q.append((1, 0, 0))
                for a in range(2):
                    for j in range(n): j2 = (j + 1) % n; F.append((a * n + j, a * n + j2, (a + 1) * n + j2, (a + 1) * n + j))
                F += [(2 * n + j, 2 * n + (j + 1) % n, 3 * n) for j in range(n)]; corte(V, F, Q)
            if meio:                                                                        # corte ao comprido
                s = -1 if ta == 0 else 1; V, F, Q = [], [], []
                for x in xs:
                    z = P(x, math.pi / 2, ca, cb)[0][2]
                    for f, b in ((1, 0), (.82, .5), (.5, 1), (.2, .6), (0, .2)): V.append((x, s * (.0020 * (b > .3) + .0014 * noise.noise(Vector((x * 120 + sem, f * 5, 7))) * (b > .3)), z * f)); Q.append((b, 0, 0))
                for a in range(nx):
                    for j in range(4): q = a * 5 + j; F.append((q, q + 5, q + 6, q + 1))
                corte(V, F, Q)
            V = []; F = []                                                                   # fundo
            for x in xs: ys = [P(x, t, ca, cb)[0][1] for t in (ts[0], ts[-1])]; y0, y1 = (ys[0], 0.0) if meio and ta == 0 else (0.0, ys[1]) if meio else ys; V += [(x, y0, 0), (x, y1, 0)]
            for a in range(nx): F.append((a * 2, a * 2 + 1, a * 2 + 3, a * 2 + 2))
            fd = malha('fundo', V, F); marca(fd, lambda c, i: (.35, .3, 0)); O.append(veste(fd, mc)); cen = Vector(((xa + xb) / 2, W * .22 * (1 if ta == 0 else -1) if meio else 0, 0))
            for o in O: fora_para_fora(o, Vector((cen.x, cen.y, H * .4)))
            ped.append((O, cen))
    return ped


def tabela(vs, ms):
    q = {tuple(round(x, 6) for x in v): m for v, m in zip(vs, ms)}; return lambda co, i: q.get(tuple(round(float(x), 6) for x in co), (0, 0, 0))


def fora_para_fora(o, c):
    """vira a pele aberta para o lado de fora do pedaco"""
    if sum((p.center - c).dot(p.normal) * p.area for p in o.data.polygons) < 0: o.data.flip_normals()


def poe_pao(ped, T, solta=.0042, abre=.0030, gira=.11, tomba=.045, meio=True, z=0.0):
    """espalha um pouco os pedacos, como foram cortados na tabua"""
    out = []; xm = sum(c.x for _, c in ped) / len(ped)
    for O, c in ped:
        d = Vector(((c.x - xm) * solta / .02, (abre if c.y > 0 else -abre) if meio else 0, 0)); A = T @ Matrix.Translation(c + d + Vector((0, 0, z))) @ rot(R.uniform(-tomba, tomba), R.uniform(-tomba, tomba), R.uniform(-gira, gira)) @ Matrix.Translation(-c)
        for o in O: o.matrix_world = A
        out.append(O)
    return out


# ---------- papel e tabua ----------
def mat_xadrez(lado=2.25):
    m = M('xadrez'); cb = m.no('ShaderNodeCombineXYZ'); m.liga(m.x, cb.inputs[0]); m.liga(m.y, cb.inputs[1]); cb.inputs[2].default_value = .5 * lado; ck = m.no('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 1 / lado; m.liga(cb.outputs[0], ck.inputs['Vector']); ck.inputs['Color1'].default_value = (1, 1, 1, 1); ck.inputs['Color2'].default_value = (0, 0, 0, 1)
    n = m.nz(.5, 5, 1.2); f = m.nz(4, 5, .4); q = m.vz(.42); c = m.mistura(ck.outputs['Fac'], m.rampa(f, [(.3, '#dcd0c2'), (.7, '#f4ece2')]), m.rampa(f, [(.3, '#b3261f'), (.7, '#d2463c')]))
    c = m.mistura(m.mapa(n, .36, .62, .24, 0), c, '#a58a72', 'MULTIPLY'); c = m.mistura(m.mapa(m.r, .2, 1, 0, .38), c, '#d9b98a', 'MULTIPLY')      # gordura do pao
    m.cor(c).rug(m.mapa(n, .3, .7, .40, .58)).relevo(m.soma(m.vezes(n, 1.6), m.mapa(q, .05, .5, .8, 0), m.vezes(f, .25)), .8, .0030); return m


def papel(C_, L_, T, ztampo, tab, nx=24, ny=18, mt=None):
    """folha de papel xadrez sobre a tabua: assenta no meio, as pontas passam da beirada e levantam. tab = (comp, larg, giro da tabua no papel)"""
    vs, fs, ms = [], [], []; ct, lt, g = tab
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = 2 * i / nx - 1, 2 * j / ny - 1; x, y = u * C_ / 2 + .0016 * noise.noise(Vector((v * 3, u, 5))), v * L_ / 2 + .0016 * noise.noise(Vector((u * 3, v, 9))); xt, yt = x * math.cos(g) - y * math.sin(g), x * math.sin(g) + y * math.cos(g)
            sai = max(0, abs(xt) - ct / 2, abs(yt) - lt / 2); canto = max(0, abs(u) * abs(v) - .52) / .48; beira = max(abs(u), abs(v)) ** 8
            z = .0007 + .0011 * beira * (1 + noise.noise(Vector((u * 5, v * 5, 1)))) + .0135 * canto ** 1.7 * (1 + .5 * noise.noise(Vector((u, v, 4)))) - sai * .10 * (1 - canto); vs.append((x, y, z)); ms.append((max(0, 1 - max(abs(u), abs(v)) ** 2 * 1.5), 0, 0))
    n = (nx + 1) * (ny + 1); fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    o = acerta_face(malha('papel', vs, fs)); veste(marca(o, tabela(vs, ms)), mt)
    b = 3; F = [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(ny) for i in range(nx) if i < b or j < b or i >= nx - b or j >= ny - b]      # avesso, so perto da beirada
    a = malha('avesso', [(x, y, z - .0003) for x, y, z in vs], F); a.data.flip_normals() if sum(p.normal.z * p.area for p in a.data.polygons) > 0 else None; veste(marca(a, tabela([(x, y, z - .0003) for x, y, z in vs], ms)), mt)
    for q in (o, a): q.matrix_world = T @ Matrix.Translation((0, 0, ztampo))
    return [o, a]


@receita
def couvert_da_mamadi(r):
    passos = 70 if RAS else 125; cola = 0 if RAS else 60
    pt = petisqueira(louca('louca-p', '#f3efe8', .15)); L_ = [pt]; C = []
    # sardela e caponata
    C.append(sardela()); cap = caponata([pt]); C += cap; diz('molhos', tri(C))
    # azeitonas, queijo e calabresa caem cada um no seu lugar; as biquinho vem por cima
    mb = mat_biquinho(); bq = [veste(biquinho(i * 1.7, k), mb) for i, k in enumerate((.94, 1.04, .86, .98))]
    mo = mat_oliva(); ol = [veste(oliva(i * 3.0, *cr), mo) for i, cr in enumerate(((.0142, .0102), (.0134, .0098), (.0148, .0101), (.0138, .0106)))]; az = cai(AZEITONA, ol, 21, [pt], .056, .0105, passos, cola=cola); p1 = cai(AZEITONA, bq, 5, [pt] + az, .080, .012, 80, cola=0); diz('azeitonas', len(az), len(p1))
    mq = queijo_temperado(); qs = [vivo(veste(bloco(f'q{i}', .0190 * a, .0186 * b, .0178 * c_, .07, 1, .045, i * 4.0, 60, 0), mq), 28) for i, (a, b, c_) in enumerate(((1, 1, 1), (1.06, .95, 1.02), (.94, 1.05, .96), (1.1, 1, .9)))]; qj = cai(QUEIJO, qs, 24, [pt], .050, .0100, passos, 1.1, cola=cola); qj = dentro(qj); p2 = cai(QUEIJO, bq, 4, [pt] + qj, .085, .012, 80, cola=0); diz('queijo', len(qj), len(p2))
    ms = mat_curada(); fs = [veste(fatia_curada(i), ms) for i in range(11)]; sl = cai(SALAME, fs, 38, [pt], .050, .0062, passos, .9, cola=cola); p3 = cai(SALAME, bq, 3, [pt] + sl, .078, .012, 80, cola=0); diz('calabresa', len(sl), len(p3))
    topo_ = poe(bq[1], lugar(-.003, .006, .10, .5, .25, .4)); assenta([topo_], cap, -.0012); C += az + qj + sl + p1 + p2 + p3 + [topo_]
    fl = [veste(floco(i * 1.3, *cl), mf) for i, (cl, mf) in enumerate((((.0044, .0021), liso('oreg-a', '#454c1a', '#6f7834', 3, .7)), ((.0034, .0020), liso('oreg-b', '#5d5a22', '#8d8a48', 3, .7)), ((.0038, .0016), liso('oreg-c', '#37401a', '#5a6330', 3, .7))))]; C += semeia(qj, fl, 240, no_setor(QUEIJO, 0, .072, .131), .0002, (.7, 1.25), .35, .018); some(*bq, *ol, *qs, *fs, *fl); diz('pecas do prato', tri(C))
    # tabua com papel e pao, na frente a direita
    g = math.radians(30); TT = Matrix.Translation((.136, -.176, 0)) @ rot(0, 0, g); hb = .015; tb = tabua(.275, .178, hb, .006, mat=madeira('tabua-e', '#4a3020', '#2f1c12', '#170c07', rug=.5)); tb.matrix_world = TT; gp = math.radians(-5); Tp = TT @ rot(0, 0, gp); L_ += [tb] + papel(.262, .186, Tp @ Matrix.Translation((-.006, .004, 0)), hb, (.275, .178, gp), mt=mat_xadrez())
    mc, mm = mat_casca(), mat_miolo(); zp = hb + .0012; P_ = []
    P_ += poe_pao(pao_frances(.152, .070, .043, (0, .27, .52, .76, 1), True, mc, mm, 1.0), TT @ lugar(-.050, .020, 0, 0, 0, .10), z=zp)
    P_ += poe_pao(pao_frances(.092, .064, .039, (0, .5, 1), True, mc, mm, 7.0), TT @ lugar(.026, -.048, 0, 0, 0, .06), z=zp, solta=.0045)
    P_ += poe_pao(pao_frances(.126, .076, .046, (0, .36, .68, 1), False, mc, mm, 13.0), TT @ lugar(.087, .026, 0, 0, 0, 1.12), z=zp, meio=False)
    C += [o for O in P_ for o in O]; diz('pao', len(P_), tri(C))
    # conjunto no centro da mesa
    todos = C + L_; bpy.context.view_layer.update(); q = np.array([o.matrix_world @ Vector(c) for o in todos for c in o.bound_box]); m = (q[:, :2].min(0) + q[:, :2].max(0)) / 2; diz('tamanho', (q.max(0) - q.min(0)).round(3), 'centro', m.round(3)); move(todos, Matrix.Translation((-m[0], -m[1], 0)))
    pronto_(C, L_)


def pronto_(C, L_, nome='couvert-da-mamadi', tris=12800, lado=1024):
    """como o fecha() da oficina, com a louca lisa de verdade (normais pela area) e a foto do mesmo angulo da foto do cardapio"""
    for o in C + L_: aplica(o)
    com, lo = junta(C, nome), junta(L_, nome + '-louca')
    for o in (com, lo): o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    diz('escondidas', limpa_escondido(com, am=6 if RAS else 12), tri([com]))
    if tri([com]) > tris: enxuga([com], tris)
    for p in com.data.polygons: p.use_smooth = True
    modifica(lo, 'WEIGHTED_NORMAL', weight=60, keep_sharp=True); aplica(lo)
    lt = 512 if RAS else lado; desdobra(com, .0022); assa3(com, nome, lt, .8, .03, True); diz('comida', tri([com])); desdobra(lo, .004, 60); assa3(lo, nome + '-louca', lt, .85, .045, True); diz('louca', tri([lo]))
    exporta(nome, [com, lo]); emagrece(nome); foto(nome, alvo_z=.012, dist=.86, alt=.50, amostras=12 if RAS else 28, lado=560 if RAS else 1000, ang=-.12)


if __name__ == '__main__': roda({'couvert-da-mamadi': couvert_da_mamadi})
