import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *

CLASSICO = 'classico' in sys.argv or 'burger-classico' in sys.argv
BACON = 'bacon' in sys.argv or CLASSICO
RAPIDO = 'rapido' in sys.argv
NOME = 'burger-classico' if CLASSICO else 'burger-bacon' if BACON else 'burger'
limpa()


def dobra(s, R0, rho=0.0045, tmax=1.38):
    """distancia s do centro -> (raio, queda): passa da borda e desce como queijo derretido"""
    e = s - R0
    if e <= 0:
        return s, 0.0
    t = min(e / rho, tmax)
    resto = max(0.0, e - rho * tmax)
    return R0 + rho * math.sin(t) + resto * math.cos(tmax), rho * (1 - math.cos(t)) + resto * math.sin(tmax)


# ---------- paes ----------
def casca(nome, esc=1.0):
    m = Mat(nome)
    z = m.eixo('Z')
    nz = m.no('ShaderNodeSeparateXYZ')
    m.liga(m.geo.outputs['Normal'], nz.inputs[0])
    n1 = m.ruido(38, 5, 0.6)
    n2 = m.ruido(420, 3)
    alt = m.mapa(z, 0.038, 0.077)
    f = m.conta('ADD', alt, m.conta('MULTIPLY', m.conta('SUBTRACT', n1, 0.5), 0.55))
    c = m.rampa(f, [(0.0, '#8a5228'), (0.22, '#6f3a18'), (0.5, '#57290f'), (0.8, '#431c09'), (1.0, '#341406')] if CLASSICO else [(0.0, '#e9b56c'), (0.22, '#dd9440'), (0.5, '#c8741f'), (0.8, '#a9530f'), (1.0, '#8d400a')])
    c = m.mistura(m.mapa(n2, 0.5, 0.72, 0, 0.35), c, '#94602f' if CLASSICO else '#f0bd76')
    miolo = m.rampa(m.ruido(300, 4), [(0.3, '#6e3f1c'), (0.55, '#8f5a2e'), (0.8, '#ab7643')] if CLASSICO else [(0.3, '#d99a4c'), (0.55, '#f0cd92'), (0.8, '#f8e2b8')])
    k = m.mapa(nz.outputs['Z'], -0.75, -0.45, 1, 0)
    m.cor(m.mistura(k, c, miolo))
    m.rug(m.conta('ADD', m.mapa(n1, 0.3, 0.7, 0.26, 0.36), m.conta('MULTIPLY', k, 0.45)))
    m.relevo(m.conta('ADD', n2, m.conta('MULTIPLY', n1, 2.0)), 0.22, 0.0006)
    return m


SOBE = 0.0042 if CLASSICO else 0.0
TOPO = 0.0355 + (0.006 if BACON else 0) + SOBE
perfil = curva([(0, 0), (0.030, -0.0002), (0.0475, 0.0002), (0.0528, 0.0028), (0.0545, 0.0085), (0.0532, 0.0165), (0.0465, 0.0270), (0.0340, 0.0350), (0.0180, 0.0390), (0, 0.0400)], 9)


def d_pao(x, y, z, i):
    n = fbm((x, y, z), 22, 3, 3.1)
    k = min(1, z / 0.006)
    return x * (1 + 0.035 * n), y * (1 + 0.035 * n), z + 0.0022 * n * k


pao = torno('pao', perfil, 112, d_pao, fecha=False)
pao.location = (0.001, -0.001, TOPO)
pao.rotation_euler = (math.radians(-3.2), math.radians(2.4), 0.4)
veste(pao, casca('pao'))

pb = curva([(0, 0), (0.030, 0), (0.0465, 0.0004), (0.0515, 0.0030), (0.0532, 0.0090), (0.0520, 0.0155), (0.0490, 0.0180), (0.030, 0.0184), (0, 0.0184)], 8)
base = torno('base', pb, 112, lambda x, y, z, i: (x * (1 + 0.03 * fbm((x, y, z), 24, 3, 9)), y * (1 + 0.03 * fbm((x, y, z), 24, 3, 9)), z), fecha=False)
mb = Mat('base')
zz = mb.eixo('Z')
nb = mb.ruido(40, 5, 0.5)
nf = mb.ruido(420, 3)
cb = mb.rampa(mb.conta('ADD', mb.mapa(zz, 0.0, 0.018), mb.conta('MULTIPLY', mb.conta('SUBTRACT', nb, 0.5), 0.5)), [(0.0, '#4a2410'), (0.3, '#5e3015'), (0.65, '#7a4622'), (1.0, '#94602f')] if CLASSICO else [(0.0, '#a8571a'), (0.3, '#cf8433'), (0.65, '#e3a656'), (1.0, '#f0c583')])
mb.cor(mb.mistura(mb.mapa(nf, 0.5, 0.72, 0, 0.3), cb, '#a06c38' if CLASSICO else '#f3cd8e')).rug(0.44).relevo(nf, 0.2, 0.0006)
veste(base, mb)


# ---------- molhos: lamina que escorre pela borda ----------
def lamina(nome, z0, R0, raio, h, seg=128, aneis=34, rho=0.0040, ond=0.0006):
    vs, fs = [], []
    for lado in (0, 1):
        for i in range(aneis + 1):
            t = i / aneis
            for k in range(seg):
                a = 2 * math.pi * k / seg
                s = t * raio(a)
                r, q = dobra(s, R0, rho)
                esp = h * math.sqrt(max(0.0, 1 - t ** 5)) if lado == 0 else 0
                # espessura vai para fora na parte que escorre
                e = max(0.0, s - R0)
                ang = min(e / rho, 1.38)
                x, y = math.cos(a), math.sin(a)
                o = ond * noise.noise(Vector((x * 7 + t * 5, y * 7, lado + z0 * 90)))
                vs.append((x * (r + esp * math.sin(ang)), y * (r + esp * math.sin(ang)), z0 - q + esp * math.cos(ang) + o * (1 - t)))
    n = (aneis + 1) * seg
    for lado in (0, 1):
        for i in range(aneis):
            for k in range(seg):
                k2 = (k + 1) % seg
                f = (lado * n + i * seg + k, lado * n + i * seg + k2, lado * n + (i + 1) * seg + k2, lado * n + (i + 1) * seg + k)
                fs.append(f if lado == 0 else f[::-1])
    for k in range(seg):
        k2 = (k + 1) % seg
        fs.append((aneis * seg + k, aneis * seg + k2, n + aneis * seg + k2, n + aneis * seg + k))
    return malha(nome, vs, fs)


def gotas(base_r, lista, tremor=0.0012, sem=0.0):
    def f(a):
        r = base_r + tremor * noise.noise(Vector((math.cos(a) * 2.6 + sem, math.sin(a) * 2.6, sem)))
        for a0, larg, comp in lista:
            d = (a - a0 + math.pi) % (2 * math.pi) - math.pi
            r += comp * math.exp(-(d / larg) ** 2)
        return r
    return f


G = -math.pi / 2  # frente do modelo
maio = lamina('maionese', 0.0186, 0.0508, gotas(0.0515, [(G - 0.95, 0.12, 0.0095), (G - 0.45, 0.10, 0.0050), (G + 0.15, 0.13, 0.0120), (G + 0.85, 0.11, 0.0070), (2.2, 0.14, 0.0085), (0.7, 0.12, 0.0065), (1.5, 0.10, 0.0050), (3.6, 0.12, 0.0075)], 0.0016, 4.0), 0.0032)
mm = Mat('maionese')
mm.cor(mm.rampa(mm.ruido(60, 3), [(0.3, '#f7e8c4'), (0.7, '#fff6df')])).rug(0.24)
veste(maio, mm)

# ---------- carne ----------
pc = curva([(0, 0), (0.030, 0), (0.0480, 0.0004), (0.0528, 0.0030), (0.0540, 0.0062), (0.0522, 0.0098), (0.0470, 0.0120), (0.030, 0.0122), (0, 0.0122)], 9)


def d_carne(x, y, z, i):
    n = fbm((x, y, z), 95, 5, 1.7)
    g = fbm((x, y, z), 30, 3, 7.7)
    c = noise.noise(Vector((x * 260, y * 260, z * 260)))
    k = 0.040 * n + 0.030 * g + 0.010 * c
    return x * (1 + k), y * (1 + k), z + 0.0012 * n


carne = torno('carne', pc, 200, d_carne, fecha=False)
carne.location = (0, 0, 0.0200)
mc = Mat('carne')
a1 = mc.ruido(150, 6, 0.8)
v1 = mc.voronoi(330)
cc = mc.rampa(a1, [(0.28, '#1f0c05'), (0.45, '#42200f'), (0.60, '#6b371b'), (0.78, '#8f5229')])
cc = mc.mistura(mc.mapa(v1, 0.0, 0.32, 0.55, 0), cc, '#2a1208')
mc.cor(cc).rug(mc.mapa(a1, 0.3, 0.75, 0.62, 0.30)).relevo(mc.conta('ADD', a1, mc.conta('MULTIPLY', v1, 0.7)), 0.75, 0.0016)
veste(carne, mc)


# ---------- queijo ----------
def queijo(nome, z0, lado, R0, gira, n=84, h=0.0026, sem=0.0):
    vs, fs = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = 2 * i / n - 1, 2 * j / n - 1
            # cantos arredondados
            x, y = u * lado, v * lado
            m = max(abs(u), abs(v))
            c = math.hypot(u, v)
            if c > 1e-6:
                k = m / c
                q = 1 - 0.10 * (max(0, c - 1.12) / 0.3) ** 2
                x, y = x * q, y * q
            s = math.hypot(x, y)
            a = math.atan2(y, x)
            s2 = s * (1 + 0.035 * noise.noise(Vector((math.cos(a) * 2.2 + sem, math.sin(a) * 2.2, 3))) * min(1, s / R0))
            r, q = dobra(s2, R0, 0.0042, 1.42)
            # derretido: a ponta afina e alonga
            extra = max(0, s2 - R0)
            q += 0.16 * extra * (1 + noise.noise(Vector((a * 3, sem, 1))))
            r += 0.0010 * noise.noise(Vector((a * 4, s * 60, sem)))
            vs.append((r * math.cos(a), r * math.sin(a), z0 - q + 0.0005 * noise.noise(Vector((x * 80, y * 80, sem)))))
    for j in range(n):
        for i in range(n):
            p = j * (n + 1) + i
            fs.append((p, p + 1, p + n + 2, p + n + 1))
    o = malha(nome, vs, fs)
    modifica(o, 'SOLIDIFY', thickness=h, offset=1.0)
    b = modifica(o, 'BEVEL', width=0.0009, segments=3, limit_method='ANGLE')
    b.angle_limit = math.radians(40)
    o.rotation_euler = (0, 0, gira)
    return o


ch = queijo('cheddar', 0.0328, 0.0520, 0.0535, math.radians(38))
mq = Mat('cheddar')
mq.cor(mq.rampa(mq.ruido(45, 3), [(0.3, '#f39410'), (0.55, '#fba81f'), (0.8, '#ffb937')])).rug(0.27)
veste(ch, mq)
pecas = [pao, base, maio, carne, ch]

# ---------- pao australiano: aveia por cima e cebola caramelizada no recheio ----------
if CLASSICO:
    import comidas as C_
    C_.R.seed(7)
    bpy.context.view_layer.update()
    av = C_.veste(C_.esfera('aveia', .0030, .0019, .0005, 9, 5, .12, 3), C_.liso('aveia', '#c79a62', '#ecd2a0', 1.4, .7))
    pecas += C_.semeia([pao], [av], 54, C_.disco(.041), .0001, (.7, 1.25), .95)
    C_.some(av)
    mce = C_.mat_cebola('cebola-caramelo', '#8c4414', '#d08a34', '#5f2a0a')
    for i in range(17):
        a, q = i * 2.4, .031 * (i / 17) ** .5
        pecas.append(C_.aro_cebola(q * math.cos(a), q * math.sin(a), C_.R.uniform(.012, .0205), [ch], mce, C_.R.uniform(.0036, .0050), .0016, C_.R.choice([6.2832, 4.6, 3.4]), C_.R.uniform(1, 1.3), a, i * 3.0, 16, .9, .0325))

# ---------- bacon e barbecue ----------
if BACON:
    mbac = Mat('bacon')
    at = mbac.no('ShaderNodeVertexColor', layer_name='faixas')
    nn = mbac.ruido(240, 4, 0.4)
    esc = mbac.mistura(mbac.mapa(nn, 0.45, 0.75, 0, 0.5), at.outputs['Color'], '#3a0f06', 'MULTIPLY')
    mbac.cor(esc).rug(mbac.mapa(nn, 0.3, 0.7, 0.22, 0.42)).relevo(nn, 0.35, 0.0008)
    for t, (ang, off, sem) in enumerate([(0.10, -0.020, 1.0), (0.02, 0.006, 5.0), (-0.08, 0.030, 9.0)]):
        N, K = 150, 18
        comp, larg = 0.128, 0.027
        vs, fs, cs = [], [], []
        for i in range(N + 1):
            u = i / N * 2 - 1
            for k in range(K + 1):
                v = k / K * 2 - 1
                x = u * comp / 2
                y = v * larg / 2 * (1 + 0.10 * noise.noise(Vector((u * 3, sem, 0)))) + 0.0022 * math.sin(u * 5 + sem)
                R = math.hypot(x, y + off)
                fora = max(0, abs(x) - 0.047)
                z = 0.0374 + SOBE + 0.0021 * math.sin(u * 13 + sem + v * 0.5) + 0.0010 * noise.noise(Vector((x * 90, y * 90, sem))) - 7.0 * fora ** 2 * 3.2 + t * 0.0004
                vs.append((x, y + off, z))
                f = 0.5 + 0.5 * math.sin(v * 5.2 + 0.9 * noise.noise(Vector((u * 2.4, sem, 4))) + sem)
                f = f * f * (3 - 2 * f)
                carn = np.array(cor('#982712')[:3]) * (0.85 + 0.35 * noise.noise(Vector((x * 120, y * 200, sem))))
                gord = np.array(cor('#dc9c66')[:3])
                cs.append((*(carn * (1 - f * 0.8) + gord * f * 0.8), 1))
        for i in range(N):
            for k in range(K):
                p = i * (K + 1) + k
                fs.append((p, p + 1, p + K + 2, p + K + 1))
        o = malha(f'bacon{t}', vs, fs)
        ca = o.data.color_attributes.new('faixas', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(cs[:len(o.data.vertices)]):
            ca.data[i].color = c
        modifica(o, 'SOLIDIFY', thickness=0.0021, offset=1.0)
        o.rotation_euler = (0, 0, ang)
        veste(o, mbac)
        pecas.append(o)
    bb = lamina('barbecue', 0.0392 + SOBE, 0.0475, gotas(0.0480, [(G - 0.62, 0.11, 0.0100), (G + 0.40, 0.12, 0.0135), (G + 1.25, 0.10, 0.0070), (1.1, 0.12, 0.0095), (2.7, 0.12, 0.0085)], 0.0020, 8.0), 0.0030)
    mk = Mat('barbecue')
    mk.cor(mk.rampa(mk.ruido(50, 3), [(0.3, '#2c0a04'), (0.7, '#4b1408')])).rug(0.13)
    veste(bb, mk)
    pecas.append(bb)

diz('montado', tri(pecas))
if RAPIDO:
    foto(NOME + '-rapido', 0.036, 0.30, 0.12, 24, 560)
else:
    alvo = {'pao': .34, 'base': .30, 'maionese': .34, 'carne': .36, 'cheddar': .30, 'barbecue': .34, 'bacon0': .26, 'bacon1': .26, 'bacon2': .26}
    for q in pecas:
        aplica(q)
        d = modifica(q, 'DECIMATE', ratio=1.0 if q.name.startswith(('cebola', 'aveia', 'p.', 'v')) or tri([q]) < 260 else alvo.get(q.name, .5))
        aplica(q)
        for f in q.data.polygons:
            f.use_smooth = True
    diz('enxuto', tri(pecas))
    o = junta(pecas, NOME)
    desdobra(o, 0.003)
    assa(o, NOME, 1024 if not BACON else 1024, ao=0.8, amostras=40, dist=0.02)
    while o.data.color_attributes:
        o.data.color_attributes.remove(o.data.color_attributes[0])
    exporta(NOME, [o])
    foto(NOME, 0.036, 0.30, 0.12, 24, 560)
