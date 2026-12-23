# materiais de comida, louca e madeira (cores tiradas das fotos do cardapio)
from oficina import *


def frito(nome='frito', claro='#fbdc7c', meio='#f2b941', escuro='#bf741a', ponta='#ad5e12', rug=.42):
    m = M(nome); n = m.nz(1.6, 4); f = m.nz(9, 3)
    c = m.rampa(m.soma(m.vezes(n, .8), m.vezes(m.sorte, .25)), [(.25, claro), (.55, meio), (.85, escuro)])
    q = m.soma(m.vezes(m.r, 1.0), m.vezes(m.conta('SUBTRACT', n, .5), .9)); c = m.mistura(m.mapa(q, .55, 1.0, 0, .62), c, escuro)
    c = m.mistura(m.vezes(m.g, m.mapa(n, .3, .7, .35, .9)), c, ponta); c = m.mistura(m.mapa(f, .55, .75, 0, .4), c, claro)
    m.cor(c).rug(m.mapa(n, .3, .7, rug - .08, rug + .14)).relevo(m.soma(f, m.vezes(m.nz(26, 2), .5)), .35, .0007); return m


def massa_frita(nome='massa', claro='#eeb25a', meio='#d68a35', escuro='#9c4f14', bolha=5.0, rug=.36):
    m = M(nome); n = m.nz(.9, 4, .4); b = m.vz(bolha); f = m.nz(14, 3)
    c = m.rampa(m.soma(m.vezes(n, .85), m.vezes(m.sorte, .2)), [(.28, claro), (.52, meio), (.82, escuro)])
    c = m.mistura(m.mapa(b, .05, .28, .45, 0), c, '#f4c67a'); c = m.mistura(m.vezes(m.r, .4), c, escuro)
    m.cor(c).rug(m.mapa(n, .3, .7, rug - .06, rug + .14)).relevo(m.soma(m.mapa(b, 0, .4, 1, 0), m.vezes(f, .5)), .5, .0011); return m


def empanado(nome='empanado', claro='#f0a63c', meio='#d9791c', escuro='#a14a0c', rug=.55, grao=9):
    m = M(nome); n = m.nz(.7, 4); g = m.vz(grao); f = m.nz(30, 3)
    c = m.rampa(n, [(.25, claro), (.5, meio), (.8, escuro)]); c = m.mistura(m.mapa(g, .0, .42, .55, 0), c, '#f8c364'); c = m.mistura(m.mapa(g, .42, .75, 0, .5), c, '#7d360a'); c = m.mistura(m.vezes(m.r, .35), c, escuro)
    m.cor(c).rug(rug).relevo(m.soma(m.mapa(g, 0, .6, 1, 0), m.vezes(f, .6)), .8, .0016); return m


def louca(nome='louca', c='#f4f1ea', rug=.16):
    m = M(nome); m.cor(c).rug(rug); return m


def barro(nome='barro'):
    m = M(nome); n = m.nz(1.2, 5); m.cor(m.rampa(n, [(.3, '#9c4524'), (.6, '#bf6236'), (.85, '#cf7a4b')])).rug(.34); return m


def madeira(nome='madeira', claro='#a8733f', meio='#80502a', escuro='#4c2b14', eixo='x', rug=.5):
    m = M(nome); mp = m.no('ShaderNodeMapping'); m.liga(m.loc, mp.inputs['Vector']); mp.inputs['Scale'].default_value = (.16, 1.7, 1.7) if eixo == 'x' else (1.7, .16, 1.7)
    v = mp.outputs[0]; a = m.ruido(1.1, 6, 1.6, v, .62); o = m.no('ShaderNodeTexWave'); m.liga(v, o.inputs['Vector']); o.wave_type = 'RINGS'; o.rings_direction = 'X' if eixo == 'x' else 'Y'; o.inputs['Scale'].default_value = .55; o.inputs['Distortion'].default_value = 7; o.inputs['Detail'].default_value = 4; o.inputs['Detail Scale'].default_value = 1.2
    f = m.soma(m.vezes(a, .62), m.vezes(o.outputs['Fac'], .42)); c = m.rampa(f, [(.2, escuro), (.48, meio), (.78, claro)]); p = m.ruido(9, 3, .3, v); c = m.mistura(m.mapa(p, .58, .72, 0, .55), c, escuro)
    m.cor(c).rug(m.mapa(a, .3, .7, rug - .08, rug + .12)).relevo(m.soma(f, m.vezes(p, .5)), .3, .0008); return m


def carne(nome='carne', claro='#8d5231', meio='#643019', escuro='#2a120a', brilho=.30, tosta=1.0):
    m = M(nome); a = m.nz(2.2, 6, .8); v = m.vz(3.6); f = m.nz(12, 3)
    c = m.rampa(m.soma(m.vezes(a, .9), m.vezes(m.sorte, .1)), [(.28, escuro), (.5, meio), (.74, claro)]); c = m.mistura(m.mapa(v, 0, .3, .5, 0), c, escuro)
    if tosta: c = m.mistura(m.mapa(m.soma(m.g, m.vezes(m.conta('SUBTRACT', a, .5), .9)), .72, 1.02, 0, .8 * tosta), c, '#170a06')
    m.cor(c).rug(m.mapa(a, .3, .75, brilho + .28, brilho - .02)).relevo(m.soma(a, m.vezes(v, .6), m.vezes(f, .4)), .7, .0016); return m


def bife(nome='bife', dentro=('#94493b', '#c97f6b'), casca=('#34190d', '#6e4024')):
    """fatia de churrasco: m.r alto = beira tostada"""
    m = M(nome); mp = m.no('ShaderNodeMapping'); m.liga(m.loc, mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1, .3, 1); a = m.ruido(5, 5, .6, mp.outputs[0]); b = m.nz(2, 4)
    d = m.rampa(a, [(.3, dentro[0]), (.7, dentro[1])]); q = m.rampa(b, [(.3, casca[0]), (.7, casca[1])]); k = m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', b, .5), .5)), .66, .95, 0, 1)
    m.cor(m.mistura(k, d, q)).rug(m.mapa(a, .3, .7, .26, .5)).relevo(m.soma(a, b), .5, .0012); return m


def calabresa(nome='calabresa', face=('#a83a22', '#cf5f39'), casca='#5c1a10'):
    m = M(nome); v = m.vz(3.4); n = m.nz(1.5, 5, .5); g = m.vz(6.2)
    c = m.rampa(n, [(.3, face[0]), (.62, face[1]), (.85, '#8a2c18')]); c = m.mistura(m.mapa(v, .0, .26, .75, 0), c, '#e8a77d'); c = m.mistura(m.mapa(g, 0, .2, .5, 0), c, '#7a1f12')
    c = m.mistura(m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', n, .5), .25)), .84, .97, 0, .85), c, casca); c = m.mistura(m.g, c, casca); c = m.tom(c, .3)
    m.cor(c).rug(m.mapa(n, .3, .7, .22, .42)).relevo(m.soma(n, m.vezes(v, .7)), .45, .0012); return m


def liso(nome, a, b=None, esc=1.0, rug=.4, relevo=0.0, det=3, dist=.0008):
    """cor com leve variacao: queijo, molho, cebola, folha, massa clara"""
    m = M(nome); n = m.nz(esc, det); m.cor(m.tom(m.rampa(n, [(.3, a), (.7, b or a)]), .12)).rug(rug)
    if relevo: m.relevo(n, relevo, dist)
    return m


def verde(nome='verde', a='#2f6a1c', b='#5fa035', nervo='#a9cf78', rug=.42):
    m = M(nome); n = m.nz(3, 3); c = m.rampa(m.soma(m.vezes(n, .7), m.vezes(m.sorte, .4)), [(.3, a), (.75, b)]); c = m.mistura(m.mapa(m.g, .0, .035, .55, 0), c, nervo); m.cor(c).rug(rug); return m


def miolo(nome='miolo', claro='#f7e9c9', meio='#ecd3a0', furo='#c99c5e', tosta=0.0, casca='#a45d1e', beira=.09):
    """fatia de pao: m.r = distancia da beira"""
    m = M(nome); v = m.vz(1.5); v2 = m.vz(3.6); n = m.nz(1.2, 4); c = m.rampa(n, [(.3, meio), (.7, claro)]); c = m.mistura(m.mapa(v, .08, .30, .9, 0), c, furo); c = m.mistura(m.mapa(v2, .04, .24, .7, 0), c, furo)
    if tosta: c = m.mistura(m.mapa(m.soma(m.vezes(n, .9), m.mapa(m.r, 0, .5, .35, 0)), .42, .85, 0, tosta), c, '#a5601d')
    c = m.mistura(m.mapa(m.soma(m.r, m.vezes(m.conta('SUBTRACT', n, .5), .06)), beira * .4, beira, 1, 0), c, casca)
    m.cor(c).rug(.72).relevo(m.soma(m.mapa(v, 0, .3, 0, 1), m.mapa(v2, 0, .3, 0, .6), m.vezes(m.nz(14, 2), .3)), .7, .0016); return m


def casca_pao(nome='casca', cores=('#edbd77', '#d4883a', '#a9581a', '#7c390c'), farinha=.25, rug=.42):
    m = M(nome); n = m.nz(.8, 5, .5); f = m.nz(9, 3); c = m.rampa(m.soma(m.vezes(m.r, .55), m.vezes(n, .6)), [(.22, cores[0]), (.45, cores[1]), (.7, cores[2]), (.95, cores[3])]); c = m.mistura(m.mapa(f, .52, .75, 0, farinha), c, '#f2cf97')
    m.cor(c).rug(m.mapa(n, .3, .7, rug - .06, rug + .16)).relevo(m.soma(m.vezes(n, 1.6), f), .3, .0010); return m


def graos(nome, cores, esc=5.0, rug=.7, forca=.9, dist=.0022, brilho=None):
    """farofa, cuscuz: graozinhos com cor sorteada"""
    m = M(nome); x = m.no('ShaderNodeTexVoronoi'); x.inputs['Scale'].default_value = esc; m.liga(m.loc, x.inputs['Vector']); sp = m.no('ShaderNodeSeparateXYZ'); m.liga(x.outputs['Color'], sp.inputs[0]); d = x.outputs['Distance']
    c = m.rampa(sp.outputs['X'], [(i / (len(cores) - 1), k) for i, k in enumerate(cores)]); c = m.mistura(m.mapa(d, .35, .75, 0, .6), c, cores[0]); m.cor(c).rug(rug).relevo(m.mapa(d, 0, .7, 1, 0), forca, dist); return m


def pigmento(nome, ch='m', rug=.35, relevo=0):
    """cor direto das mascaras: bacon"""
    m = M(nome); a = m.no('ShaderNodeVertexColor', layer_name='cor'); n = m.nz(5, 4); m.cor(m.mistura(m.mapa(n, .45, .75, 0, .45), a.outputs['Color'], '#5a1c0c', 'MULTIPLY')).rug(rug).relevo(n, .4, .0009); return m


def roda(NOMES):
    for n in sys.argv[1:]:
        limpa(); R.seed(sum(map(ord, n))); diz('---', n); NOMES[n](False)
