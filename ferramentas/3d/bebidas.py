# bebidas do cardapio em 3D, em tamanho real
from copos import *
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

COP = dict(alvo_z=.05, dist=.44, alt=.17, amostras=14, lado=460); ALTO = dict(alvo_z=.078, dist=.60, alt=.22, amostras=14, lado=460); GAR = dict(alvo_z=.14, dist=.92, alt=.30, amostras=14, lado=460)
LADOS = (-.6, .6, 1.8, 3.0, 4.2)
def parede(V, mt, R0, h, lista, oval=1.0):
    """fatias coladas no vidro: lista de (angulo a partir da frente, altura, giro)"""
    return [na_parede(rodela_(mt, R0 * R.uniform(.93, 1.05), h, i * 3.3, oval, 30), V, G + a, z, g) for i, (a, z, g) in enumerate(lista)]
def folhas(V, lista, t=.022): return [na_parede(folhinha(t * R.uniform(.85, 1.15)), V, G + a, z, g) for a, z, g in lista]
def pedacos(V, mt, n, z0, z1, t=.012):
    out = []
    for i in range(n): a = 2 * math.pi * ((i * .7548777) % 1); z = z0 + (z1 - z0) * ((i * .5698403 + .2) % 1); o = veste(bloco('pd', t * R.uniform(.8, 1.2), t * R.uniform(.7, 1.1), t * .6, .3, 2, .16, i * 3, 80, 1), mt); out.append(na_parede(o, V, a, z, R.uniform(0, 3), .0002))
    return out


# ================= divas =================
@receita
def vogue(r):
    ceu(); V = V_rocks(.094, .0375, .0420, losangos(15, .023, .005, .050)); liq = transp('melancia', '#e01a24', 1.33, .42, .04); d = pedacos(V, MORANGO(1.2), 9, .020, .062, .016) + gelos(V, 3, .023, .045); vis, sol = enche('vogue', V, .070, liq, d, (.015, mat_espuma())); sol += move(pimenta(.070, .0055), lugar(-.004, -.006, .0955, 0, 0, .12)); m = setor(MELANCIA(5.6), .056, .011, .95, 0, 0, 2); m.matrix_world = Matrix.Translation((.030, .006, .0800)) @ rot(0, .42, .10); sol.append(m); serve('vogue', vis, sol, retrato=COP)


@receita
def batidao_tropical(r):
    ceu(); V = V_alto(.152, .0285, .0335); liq = transp('abacaxi', '#f6bd0a', 1.33, .34, .05, [(0, '#f3a902'), (.07, '#f8c414'), (.15, '#f9d546')]); d = folhas(V, [(-.5, .118, .6), (.35, .098, -.8), (-.25, .070, 1.3), (.6, .055, .3), (1.6, .10, .8), (2.5, .066, -.4), (3.4, .108, .9), (4.4, .075, 0)], .026) + gelos(V, 7, .019, .112); vis, sol = enche('batidao-tropical', V, .139, liq, d); s = setor(ABACAXI(4.6), .046, .010, 1.15, .010, .0022, 3); s.matrix_world = Matrix.Translation((.026, -.006, .1290)) @ rot(0, .55, .12); sol = [s] + move(hortela(11, .040, .032), lugar(-.018, -.006, .130, .10, -.30, 0)); serve('batidao-tropical', vis, sol, 640, retrato=ALTO)


@receita
def dangerous_woman(r):
    ceu(); V = V_coupe('v'); liq = transp('goiaba', '#f0604e', 1.33, .28, .06); vis, sol = enche('dangerous-woman', V, .1165, liq, (), (.0125, mat_espuma(('#f3ddd0', '#fff6ee')))); sol += [pico(.002, -.002, .1330, .0125, .021, ('#f08aa6', '#f9b9c8')), espeta(rodela_(GOIABA(2.7), .027, .0058, 2), V, -.12, .009, .25)]; serve('dangerous-woman', vis, sol, retrato=ALTO)


@receita
def a_braba(r):
    ceu(); V = V_rocks(.096, .0365, .0410, losangos(14, .025, .005, .046)); liq = transp('vermelhas', '#7d0618', 1.33, .50, .04); d = pedacos(V, liso('manga', '#f0a012', '#fbc23a', 1.5, .2), 5, .035, .066, .018) + pedacos(V, liso('fruta', '#b3101e', '#d92a34', 1.5, .2), 9, .016, .062, .014) + gelos(V, 3, .024, .040); vis, sol = enche('a-braba', V, .073, liq, d, (.014, mat_espuma())); sol.append(pico(0, -.002, .0912, .0145, .024)); f = lambda: cacho(('#b4152c', '#e2405a', '#8a0c1e'), .0100, 1.12, 50); sol += move(f(), lugar(-.052, -.014, 0, .5, 0, .4)) + move(f(), lugar(.053, -.022, 0, -.4, .3, 1.4)); serve('a-braba', vis, sol, 640, 6400, retrato=COP)


@receita
def texas_hold_em(r):
    ceu(); V = V_coupe('v'); liq = transp('tangerina', '#f8860e', 1.33, .28, .06); vis, sol = enche('texas-hold-em', V, .1170, liq, (), (.0120, mat_espuma())); sol.append(pico(.002, -.004, .1330, .0115, .019)); c = casca_borda(V, -2.55, .1290); mb = verde('manjericao', '#1f6a18', '#4fa52c', '#9ccf6c', .3); sol += [c] + move(hortela(6, .016, .030, mb, 1.1), lugar(.034, -.006, .1290, 0, .45, 0)); serve('texas-hold-em', vis, sol, retrato=ALTO)


@receita
def envolver(r):
    ceu(); V = V_alto(.152, .0290, .0345); liq = transp('maracuja', '#f5a406', 1.33, .24, .06); vis, sol = enche('envolver', V, .132, liq, sementes(V, 105, .014, .129), (.0145, mat_espuma())); sol.append(pico(0, -.002, .1500, .0135, .022)); m = maracuja_meio(.0275); T = lugar(.062, -.020, .0195, .95, 0, .30); sol += move(m, T); serve('envolver', vis, sol, 640, 6400, retrato=ALTO)


@receita
def toxic(r):
    ceu(); V = V_rocks(.098, .0385, .0425); liq = transp('kiwi', '#6aa81a', 1.33, .36, .05); mk = KIWI(2.2); d = parede(V, mk, .022, .005, [(-.45, .058, .3), (.62, .034, 1), (1.75, .060, 2), (2.8, .036, .5), (3.9, .058, 1.6), (4.9, .032, 0)]) + gelos(V, 3, .022, .040); vis, sol = enche('toxic', V, .076, liq, d, (.0135, mat_espuma())); sol += [pico(-.002, -.002, .0940, .0145, .024), espeta(rodela_(KIWI(2.35), .0238, .0058, 7), V, -.10, .010, .22)]; serve('toxic', vis, sol, retrato=COP)


@receita
def complicated(r):
    ceu(); V = V_coupe('r'); liq = transp('caju', '#eb9a1c', 1.33, .42, .05); vis, sol = enche('complicated', V, .1170, liq, (), (.0125, mat_espuma())); sol.append(pico(0, -.002, .1335, .0145, .024)); sol += move(caju(), lugar(.036, -.050, 0, 0, 0, .06, .9)); serve('complicated', vis, sol, retrato=ALTO)


@receita
def cool_for_the_summer(r):
    ceu(); V = V_alto(.152, .0290, .0350); liq = transp('mirtilo', '#6a35a0', 1.33, .36, .05, [(0, '#3f1a70'), (.08, '#6a35a0'), (.15, '#8a55b8')]); mb = [mirtilo(.0072) for _ in range(9)]; d = []
    for i, o in enumerate(mb): a, z = [(-.6, .095), (.45, .060), (-.1, .034), (.8, .115), (1.9, .05), (2.6, .10), (3.5, .06), (4.4, .11), (4.9, .03)][i]; q = V.Ri(z) - .0062; o.matrix_world = lugar(q * math.cos(G + a), q * math.sin(G + a), z, 1.2, 0, a); d.append(o)
    d += folhas(V, [(.25, .100, .7), (-.35, .046, -.9), (1.3, .08, 1), (2.9, .045, 0), (4.0, .09, .6)], .026) + gelos(V, 4, .023, .085); vis, sol = enche('cool-for-the-summer', V, .132, liq, d, (.0145, mat_espuma()), folga=.0042); sol.append(pico(0, -.002, .1500, .0135, .022))
    for x, y in ((-.056, -.018), (-.043, -.034), (.055, -.026), (.066, -.008)): o = mirtilo(.0075); o.matrix_world = lugar(x, y, .0072, R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, 6)); sol.append(o)
    serve('cool-for-the-summer', vis, sol, 640, 6400, retrato=ALTO)


@receita
def diamonds(r):
    ceu(); V = V_coupe('r'); liq = transp('ouro', '#e8980c', 1.33, .70, .02); vis, sol = enche('diamonds', V, .1170, liq, sementes(V, 26, .080, .112), (.0115, mat_espuma())); sol += [pico(0, -.002, .1325, .0115, .019), espeta(rodela_(LIMA(2.3), .0230, .0048, 4), V, -.12, .006, .25)]; serve('diamonds', vis, sol, retrato=ALTO)


@receita
def o_cha(r):
    ceu(); V = V_rocks(.106, .0345, .0415, losangos(13, .028, .005, .056, .0012)); liq = transp('amora', '#4a0c30', 1.33, .50, .04); d = []
    for i in range(6): a, z = i * 1.05 + .2, .020 + .012 * (i % 3) * 1.6; q = V.Ri(z) - .0085; c = junta(cacho(('#2a0a1e', '#5a1a3e', '#1c0614'), .0085, 1.1, 34), 'am'); c.data.transform(c.matrix_world); c.matrix_world = lugar(q * math.cos(a), q * math.sin(a), z - .008); d.append(c)
    d += gelos(V, 3, .024, .050); vis, sol = enche('o-cha', V, .083, liq, d, (.014, mat_espuma())); sol.append(pico(0, -.004, .1012, .0135, .023)); sol += move(hortela(7, .026, .028), lugar(-.027, .002, .0930, 0, -.45, 0)) + move(hortela(7, .024, .028), lugar(.028, .004, .0930, 0, .45, .6)); f = lambda: cacho(('#1c0a18', '#4a1c3c', '#12060e'), .0098, 1.18, 50); sol += move(f(), lugar(-.054, -.010, 0, .5, 0, .4)) + move(f(), lugar(.056, -.020, 0, -.3, .4, 1.2)); serve('o-cha', vis, sol, 640, 7600, retrato=COP)


# ================= caipirinhas e drinks =================
@receita
def caipirinha_viva_o_nordeste(r):
    ceu(); V = V_caip(.104, .0330, .0415); liq = transp('rapadura', '#eebf4e', 1.24, .62, .04); L_, S_ = LIMA(2.1), SICI(2.1); mc = mat_fruta('cravo', [(0, '#fbe0a0'), (.1, '#f8ac3a'), (.6, '#f29018'), (.85, '#f7ac44'), (.89, '#fbecc6'), (.95, '#f8c878'), (.965, '#e88a14'), (1, '#d87808')], 2.1, .35, 18, None, '#e28210', .24, 'xy', .3, (10, '#fbe2ae', .86)); d = parede(V, L_, .021, .0045, [(-.62, .040, 0), (1.7, .044, 1), (3.4, .058, 2)]) + parede(V, S_, .021, .0045, [(.40, .058, .4), (2.6, .034, 1.4), (4.6, .060, .2)]) + parede(V, mc, .0195, .0045, [(-.10, .026, .8), (1.0, .032, .2), (3.9, .030, 1)]) + gelos(V, 5, .023, .055); vis, sol = enche('caipirinha-viva-o-nordeste', V, .086, liq, d)
    sol = [espeta(rodela_(SICI(2.7), .0270, .0050, 3), V, math.pi + .15, .007, -.25), espeta(rodela_(LIMA(2.5), .0250, .0048, 6), V, -.15, .006, .28), espeta(rodela_(mc, .0205, .0048, 9), V, .9, .004, .1)]; serve('caipirinha-viva-o-nordeste', vis, sol, retrato=COP)


@receita
def caipilula(r):
    ceu(); V = V_caip(); liq = transp('gengibre-mel', '#efce86', 1.24, .72, .04); d = parede(V, LIMA(1.9), .019, .0045, [(-.5, .034, .4), (2.2, .036, 1), (4.1, .046, 0)]) + [na_parede(lasca_gengibre(.011, .0030, i), V, G + a, z, i) for i, (a, z) in enumerate(((.45, .050), (1.4, .030), (3.1, .052)))] + gelos(V, 4, .0235, .050); vis, sol = enche('caipilula', V, .0765, liq, d); c = cunha_(.0235, 1.25); c.matrix_world = Matrix.Translation((.034, -.008, .0905)) @ rot(0, .55, -.35) @ rot(math.pi / 2, 0, 0); sol = [c] + move(gengibre(.78), lugar(.066, -.022, 0, 0, 0, .5)); serve('caipilula', vis, sol, retrato=COP)


@receita
def choro_da_extrema_direita(r):
    ceu(); V = V_caip(.094, .0335, .0415); liq = transp('jambu-maracuja', '#f3bb1c', 1.27, .38, .05, [(0, '#eec24a'), (.05, '#f3b412'), (.09, '#f5c440')]); d = sementes(V, 60, .026, .074) + parede(V, LIMA(1.9), .019, .0045, [(.55, .028, .4), (2.3, .032, 1), (4.3, .030, 0)]) + gelos(V, 4, .0235, .052); vis, sol = enche('choro-da-extrema-direita', V, .0775, liq, d); sol = [espeta(rodela_(LIMA(2.6), .0260, .0048, 3), V, math.pi + .1, .006, -.20), espeta(rodela_(LIMA(2.6), .0258, .0048, 5), V, math.pi - .28, .010, -.05)]
    leva(vis + sol, -.024, 0); V2 = V_dose(.062, .0195, .0240); v2, _ = enche('choro-dose', V2, .046, transp('jambu', '#e2bd7c', 1.33, .92, 0), (), dens=26, lado_topo=128); leva(v2, .054, -.012); serve('choro-da-extrema-direita', vis + v2, sol, retrato=dict(COP, dist=.50))


@receita
def caipirinha_sabores(r):
    ceu(); V = V_alto(.150, .0320, .0425); liq = transp('morango', '#e8202c', 1.33, .42, .05, [(0, '#c80a18'), (.08, '#e8202c'), (.15, '#f04a4c')]); mm = MORANGO(1.5); d = parede(V, mm, .0150, .0050, [(-.7, .098, .2), (.15, .076, -.4), (-.35, .050, .7), (.75, .105, .2), (1.6, .07, 0), (2.4, .10, .8), (3.2, .055, .3), (4.1, .09, 1), (4.9, .06, .1)], 1.35) + parede(V, LIMA(2.0), .020, .0045, [(-.05, .108, .3), (.62, .044, 0), (2.8, .078, 1), (4.5, .036, .5)]) + gelos(V, 7, .022, .108); vis, sol = enche('caipirinha-sabores', V, .136, liq, d); c = cunha_(.0215, 1.2); c.matrix_world = Matrix.Translation((-.020, -.010, .1535)) @ rot(0, -.28, .2) @ rot(math.pi / 2, 0, 0); sol = move(morango_(.0145), lugar(-.0415, -.008, .1600, -.15, -.25, 0)) + [c]; serve('caipirinha-sabores', vis, sol, retrato=ALTO)


@receita
def mojito(r):
    ceu(alto='#ffffff', meio='#dfe2c8', chao='#6a5a38'); bf = [(.0215, .0180), (.0225, .0215), (.0240, .040), (.0290, .085), (.0345, .130), (.0372, .160)]; pe = lambda: veste(torno('pe', [(0, 0), (.0325, 0), (.0335, .0010), (.0325, .0024), (.0200, .0052), (.0105, .0090), (.0095, .0125), (.0150, .0165), (.0215, .0182), (0, .0183)], 44, fecha=False), pronto('pe', c='#f0f6ee', rug=.03, alfa=.34)); V = Vaso(bf, fundo=.008, pele_seg=50, pele_aneis=15, pe=pe); liq = transp('mojito', '#e9f3cf', 1.22, .93, .02); d = folhas(V, [(-.4, .125, .5), (.35, .105, -.7), (-.15, .085, 1.0), (.6, .072, .2), (-.6, .058, -.5), (.1, .044, .6), (1.4, .12, 1), (1.9, .08, -.3), (2.6, .10, .8), (3.2, .06, .1), (3.9, .115, .9), (4.6, .075, -.8), (5.0, .05, .3)], .028) + parede(V, LIMA(1.8), .018, .0045, [(.15, .066, .3), (-.5, .098, 0), (2.2, .055, 1), (3.5, .09, 0), (4.3, .048, 1)]) + gelos(V, 12, .0225, .040); vis, sol = enche('mojito', V, .148, liq, d, sat=1.15); sol = move(hortela(15, .046, .036), lugar(.004, -.006, .138, 0, 0, .4)) + move(hortela(9, .034, .032), lugar(-.018, .006, .138, 0, -.35, 1)); serve('mojito', vis, sol, 640, 6200, retrato=dict(ALTO, dist=.66))


COLA = lambda: transp('cola', '#6a250a', 1.33, .90, .0, [(0, '#451404'), (.05, '#6a240a'), (.10, '#9a4414'), (.15, '#b8622a')])
@receita
def cuba_libre(r):
    ceu(); V = V_alto(.152, .0290, .0345); vis, sol = enche('cuba-libre', V, .140, COLA(), gelos(V, 9, .0245, .062)); sol = [espeta(rodela_(LIMA(2.4), .0240, .0048, 3), V, math.pi + .12, .006, -.18), espeta(rodela_(LIMA(2.4), .0240, .0048, 5), V, -.12, .006, .18)]; serve('cuba-libre', vis, sol, retrato=ALTO)


@receita
def kariri_mel_limao(r):
    ceu(); V = V_rocks(.090, .0375, .0420, losangos(12, .034, .005, .062, .0013, .13)); liq = transp('mel', '#f0ac2a', 1.30, .84, .02); vis, sol = enche('kariri-mel-limao', V, .072, liq, gelos(V, 6, .0265, .028)); m = pegador_mel(.100); m.matrix_world = Matrix.Translation((.052, -.034, .0100)) @ rot(0, math.pi / 2 - .06, 0) @ rot(0, 0, 0); m.matrix_world = Matrix.Translation((.050, -.030, .0098)) @ rot(0, 0, .45) @ rot(0, math.pi / 2 - .05, 0); g = veste(esfera('mel', .010, .008, .0022, 18, 7, .15, 3), liso('mel', '#d9850c', '#f2ac28', 1, .08)); g.location = (.056, -.030, .0016); sol = [m, g, espeta(rodela_(LIMA(2.5), .0250, .0048, 3), V, math.pi + .1, .005, -.2)]; serve('kariri-mel-limao', vis, sol, retrato=COP)


@receita
def dreher_mel_limao(r):
    ceu(); V = V_rocks(.094, .0385, .0420); liq = transp('dreher', '#a84a10', 1.33, .88, .0, [(0, '#7a2a06'), (.04, '#a84810'), (.08, '#c86a1c')]); vis, sol = enche('dreher-mel-limao', V, .068, liq, gelos(V, 6, .0265, .026)); c = cunha_(.0225, 1.15); c.matrix_world = Matrix.Translation((.018, -.006, .0830)) @ rot(.15, .35, -.3) @ rot(math.pi / 2, 0, 0); serve('dreher-mel-limao', vis, [c], retrato=COP)


# ================= copao =================
ARO_P = lambda: ARO('#b4bcc0', .20, '#f2f6f8', .50)
def copao(nome, liq, dentro, V=None, z=.143, sat=1.1, am=None, vid=None, tris=1500):
    V = V or V_plastico(); return V, *enche(nome, V, z, liq, dentro(V), sat=sat, aro=ARO_P(), vid=vid or transp('plastico', '#fbfdff', 1.30, 1.0, .02), am=am, dens=27, tris=tris)


@receita
def copao_vodka(r):
    ceu(); V, a, _ = copao('copao-vodka-rosa', transp('melancia', '#f8285c', 1.33, .32, .06, [(0, '#e80c44'), (.10, '#f8285c'), (.16, '#fa5e7e')]), lambda V: gelos(V, 8, .026, .105)); leva(a, -.054, .008, .4); V, b, _ = copao('copao-vodka-verde', transp('maca-verde', '#62cc14', 1.33, .32, .06, [(0, '#3fae06'), (.10, '#62cc14'), (.16, '#94de4a')]), lambda V: gelos(V, 8, .026, .105)); s = espeta(rodela_(LIMA(2.8), .0280, .0048, 3), V, -.15, .007, .22); leva(b + [s], .054, -.004); serve('copao-vodka', a + b, [s], 384, 1200, retrato=dict(ALTO, dist=.74))


@receita
def copao_gin(r):
    ceu(); V, a, _ = copao('copao-gin-melancia', transp('melancia', '#ee2a30', 1.33, .34, .06, [(0, '#d40c18'), (.10, '#ee2a30'), (.16, '#f45a54')]), lambda V: gelos(V, 8, .026, .105)); m = setor(MELANCIA(5.4), .054, .012, 1.0, 0, 0, 2); m.matrix_world = Matrix.Translation((.006, .002, .1330)) @ rot(.12, .12, .1); leva(a + [m], -.054, .008)
    V, b, _ = copao('copao-gin-limao', transp('gin', '#e6ece4', 1.22, .93, .02), lambda V: parede(V, LIMA(2.6), .026, .0045, [(-.1, .070, .3), (1.9, .10, 1), (3.6, .06, 0)]) + gelos(V, 12, .0265, .046)); al = move(alecrim(.088), lugar(.012, .004, .110, .06, .16, 0)); leva(b + al, .054, -.004); serve('copao-gin', a + b, [m] + al, 512, 3600, retrato=dict(ALTO, dist=.76))


@receita
def chevette(r):
    ceu(); V, a, _ = copao('chevette', transp('maracuja', '#f9c80a', 1.33, .20, .07), lambda V: sementes(V, 150, .012, .140, None, (.0028, .0019, .0014)) + gelos(V, 7, .026, .112)); serve('chevette', a, retrato=ALTO)


@receita
def copao_sorrah(r):
    ceu(); V, a, _ = copao('copao-sorrah', transp('sorrah', '#d8882c', 1.30, .90, .0, [(0, '#8a3208'), (.06, '#c86a18'), (.11, '#e2a04a'), (.15, '#f0cf96')]), lambda V: parede(V, LIMA(2.5), .025, .0045, [(.35, .098, .4), (2.4, .07, 1), (4.2, .11, 0)]) + gelos(V, 13, .0275, .036)); serve('copao-sorrah', a, retrato=ALTO)


@receita
def whisky_master_gold(r):
    ceu(); mb = transp('gelo-coco', '#fbf8f2', 1.25, .22, .25, luz=.45); V, a, _ = copao('whisky-master-gold', transp('whisky', '#dc9a34', 1.30, .90, .0, [(0, '#c47a1a'), (.08, '#dc9a34'), (.13, '#ecc070')]), lambda V: gelos(V, 9, .0320, .052, mb), z=.128); serve('whisky-master-gold', a, retrato=ALTO)


# ================= cervejas =================
def copo_cerveja(x=0, y=0, g=.0):
    V = V_americano(); liq = transp('cerveja', '#f2ae2c', 1.33, .93, 0, [(0, '#e08c10'), (.04, '#f0a826'), (.07, '#f6c456')]); b = esfera('bolha', .0006, .0006, .0006, 6, 4); veste(b, transp('gas', '#ffffff', 1.0, 1.0, 0)); d = []
    for i in range(46): a = R.uniform(0, 6.28); z = R.uniform(.012, .062); q = V.Ri(z) - .0012; d.append(poe(b, lugar(q * math.cos(a), q * math.sin(a), z, e=R.uniform(.7, 1.5))))
    some(b); vis, sol = enche('cerveja-copo', V, .0700, liq, d, (.0165, mat_espuma(('#f2e4c8', '#fff9ec'))), guarda=True, aro=ARO()); leva(vis + sol, x, y, g); return vis, sol


def rot_garrafa(nome, txt, sub, r0, z0, z1, ang=2.5, mao=None): h = 400; w = int(h * r0 * ang / (z1 - z0)); return rotulo(nome, arte_rotulo(txt, sub, w, h, mao=mao), r0, z0, z1, ang)


@receita
def litrao(r):
    ceu(); P, H, o = garrafa('litrao', 'litrao'); lb = rot_garrafa('rot-litrao', 'LITRÃO', '1 LITRO', .0430, .058, .128, 2.5, 'bem gelado'); g = pele_com_uv('gola', [(.0205 + .0003, .2325), (.0172 + .0003, .2545)], 28); veste(g, pronto('gola', c='#c8160e', rug=.5, brilho=0)); leva(o + [lb, g], -.036, .010, .25); vis, sol = copo_cerveja(.050, -.024, .3); serve('litrao', vis + o + [lb, g], sol, 256, 900, retrato=GAR)


@receita
def garrafa_600(r):
    ceu(); P, H, o = garrafa('garrafa-600', '600', sem=2, tampa='#e6e3da'); lb = rot_garrafa('rot-600', '600 ML', 'CERVEJA', .0373, .052, .112, 2.5, 'bem gelada'); g = pele_com_uv('gola', [(.0190 + .0003, .2200), (.0158 + .0003, .2410)], 28); veste(g, pronto('gola', c='#fb7303', rug=.5, brilho=0)); leva(o + [lb, g], -.034, .010, .25); vis, sol = copo_cerveja(.047, -.022, .3); serve('garrafa-600', vis + o + [lb, g], sol, 256, 900, retrato=GAR)


@receita
def garrafa_verde(r):
    ceu(); P, H, o = garrafa('garrafa-verde', '600', 'verde', sem=3, tampa='#cfd3d2'); lb = rot_garrafa('rot-verde', '600 ML', 'CERVEJA', .0373, .052, .112, 2.5, 'bem gelada'); leva(o + [lb], -.034, .010, .25); vis, sol = copo_cerveja(.047, -.022, .3); serve('garrafa-verde', vis + o + [lb], sol, 256, 900, retrato=GAR)


@receita
def longneck(r):
    ceu(); P, H, o = garrafa('longneck', 'long', sem=4, tampa='#e6e3da'); lb = rot_garrafa('rot-long', 'LONG NECK', 'CERVEJA', .0305, .040, .094, 2.6, 'bem gelada'); leva(o + [lb], 0, 0, .25); serve('longneck', o + [lb], retrato=dict(GAR, alvo_z=.11, dist=.78))


@receita
def litrao_3(r):
    ceu(); mb = pronto('balde', c='#cdd1d6', rug=.36, metal=.72); q_ = 1.13
    bal = torno('balde', [(a * q_, z) for a, z in [(.0820, 0), (.0850, .0010), (.0862, .0050), (.0905, .050), (.0912, .053), (.0905, .056), (.0985, .1360), (.1003, .1385), (.1012, .1410), (.1000, .1432), (.0980, .1425), (.0968, .1350), (.0850, .0080), (0, .0060)]], 72, fecha=False); veste(bal, mb); al = []
    for s in (-1, 1): al.append(veste(tubo('alca', [(s * (.0995 * q_ + .012 * math.sin(math.pi * t)), .026 * math.cos(math.pi * t), .118 - .030 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 11)], .0026, 8), mb))
    gs = []; res = []
    for i, a in enumerate((-2.62, 1.57, -.52)):
        if not i: P, H, o = garrafa('litrao-b', 'litrao', sem=1); o = o + [rot_garrafa('rot-litrao3', 'LITRÃO', '1 LITRO', .0430, .128, .178, 2.4, 'bem gelado')]
        else:
            o = [bpy.data.objects.new('g', x.data) for x in gs[0]]
            for x in o: bpy.context.collection.objects.link(x)
        gs.append(o); T = Matrix.Translation((.0505 * math.cos(a), .0505 * math.sin(a), .0075)) @ Matrix.Rotation(.075, 4, Vector((-math.sin(a), math.cos(a), 0))) @ Matrix.Rotation([-.12, .22, .34][i], 4, 'Z'); move(o, T); res += o
    mg = GELO(trans=.62, rug=.10, luz=.03); chao = malha('ch', [(-.2, -.2, .092), (.2, -.2, .092), (.2, .2, .092), (-.2, .2, .092)], [(0, 1, 2, 3)]); cs = []
    for i in range(48): a = i * 2.4; q = .092 * ((i * .5698403 + .1) % 1) ** .5; o = gelo_(.026 * R.uniform(.9, 1.08), i * 3.1, mg); o.matrix_world = lugar(q * math.cos(a), q * math.sin(a), .118 + i * .009, R.uniform(-.7, .7), R.uniform(-.7, .7), R.uniform(0, 6)); cs.append(o)
    cp = malha('cp', [(.106 * math.cos(2 * math.pi * k / 48), .106 * math.sin(2 * math.pi * k / 48), z) for z in (.08, .9) for k in range(48)], [(k, (k + 1) % 48, 48 + (k + 1) % 48, 48 + k) for k in range(48)]); derruba(cs, [bal, chao, cp] + [o[0] for o in gs], 130, atrito=.4, foge=.3); some(cp)
    for o in [o for o in cs if o.matrix_world.translation.z > .162 or o.matrix_world.translation.xy.length > .100]: cs.remove(o); some(o)
    veste(chao, GELO(trans=.3, rug=.3)); bpy.context.view_layer.update(); V = Vaso([(.0900 * q_, .05), (.0985 * q_, .140)]); alto = [o for o in cs if o.matrix_world.translation.z > .112]; junto = uma_so(cs + [chao])
    t = topo_bebida(V, .108, alto, [junto], 'litrao-3', 160 if RAS else 512, 3 if RAS else 14, .25, tris=3600, so_pecas=True); some(chao, junto, *cs); serve('litrao-3', [t] + res, extra=[bal] + al, retrato=dict(GAR, alvo_z=.15, dist=1.0))


@receita
def lata_(r):
    ceu(); o, m = lata('lata', .1222, .0331, arte=arte_lata(['CERVEJA', 'LATA'], (226, 228, 230), rotulos.PRETO, rotulos.LARANJA, '350 ML'), sem=5); leva(o + m, -.036, .008, .25); vis, sol = copo_cerveja(.040, -.018, .3); serve('lata', vis + o + m, sol, 256, 900, retrato=dict(COP, dist=.56, alvo_z=.06))
NOMES['lata'] = NOMES.pop('lata-')


# ================= doses =================
def dose(nome, liq, z=.044, V=None, dentro=(), sat=1.08, alfa=1.0, am=None): V = V or V_dose(); return V, *enche(nome, V, z, liq, dentro, dens=34, lado_topo=192, sat=sat, alfa=alfa, am=am)
DOSE = dict(COP, alvo_z=.032, dist=.36, alt=.13)


@receita
def dose_jambu_dreher(r):
    ceu(); V, a, _ = dose('dose-jambu', transp('jambu', '#d9e69a', 1.33, .45, .04)); leva(a, -.032, 0); V, b, _ = dose('dose-dreher', transp('dreher', '#7a2c0a', 1.33, .88, 0, [(0, '#5a1a04'), (.045, '#8f3a10')])); leva(b, .032, -.002); f = move(flor_jambu(.040), lugar(-.012, -.006, .040, .25, .55, .3)); serve('dose-jambu-dreher', a + b, f, 384, 1600, retrato=DOSE)


@receita
def dose_51_velho_barreiro(r):
    ceu(chao='#4a3424', meio='#c9b79c'); V, a, _ = dose('dose-51', transp('cachaca', '#f4f2ea', 1.33, 1.0, 0), .046, alfa=.72); leva(a, -.012, 0); l = cunha_(.0215, 3.1416); l.matrix_world = Matrix.Translation((.036, -.020, .0195)) @ rot(0, 0, G + .35) @ rot(0, -.18, 0) @ rot(math.pi / 2, 0, 0) @ rot(0, 0, math.pi); veste(l, LIMA_MEIA()); serve('dose-51-velho-barreiro', a, [l], 384, 1400, retrato=DOSE)


def LIMA_MEIA(R_=2.15):
    """meio limao: polpa em gomos na face do corte (plano x = 0) e casca por fora"""
    m = M('meio-limao'); z = m.conta('DIVIDE', m.z, 1.12); q = m.conta('DIVIDE', m.conta('SQRT', m.soma(m.vezes(m.y, m.y), m.vezes(z, z))), R_); a = m.conta('ARCTAN2', z, m.y); f = m.mapa(m.x, .10, .22, 0, 1); n = m.nz(2.6, 4, 1.2); c = m.rampa(m.soma(m.vezes(n, .8), m.vezes(q, .3)), [(.35, '#8fc22e'), (.75, '#d3ea74')]); g = m.conta('ABSOLUTE', m.conta('SINE', m.vezes(a, 4.5))); c = m.mistura(m.mapa(m.vezes(g, q), .05, .10, .9, 0), c, '#eaf2c0'); c = m.mistura(m.mapa(q, .05, .11, .9, 0), c, '#eaf2c0'); c = m.mistura(m.mapa(q, .86, .90, 0, 1), c, '#f0f4cf'); c = m.mistura(m.mapa(q, .955, .975, 0, 1), c, '#3a9219'); k = m.rampa(m.nz(1.5, 4), [(.3, '#2f8a16'), (.7, '#56a82a')]); m.cor(m.mistura(f, c, k)).rug(.26).relevo(n, .3, .0008); return m


@receita
def dose_gengibre_mel(r):
    ceu(); V, a, _ = dose('dose-gengibre', transp('gengibre', '#eda01a', 1.33, .40, .05), .046); s = move(gengibre(.62), lugar(-.046, -.006, 0, 0, 0, .3)) + [poe(lasca_gengibre(.0125, .0032, i), lugar(.040 + .010 * i, -.018 + .007 * i, .0018 + .0020 * i, .10 * i, .12 * i, i)) for i in range(3)]; serve('dose-gengibre-mel', a, s, 384, 2600, retrato=DOSE)


@receita
def dose_bananinha_canelinha(r):
    ceu(); V, a, _ = dose('dose-bananinha', transp('bananinha', '#f6e08e', 1.33, .30, .06)); s1 = espeta(rodela_(SICI(1.9), .0190, .0040, 3), V, math.pi + .1, .004, -.2); leva(a + [s1], -.032, 0); c = canela(.080, .0046); c.matrix_world = Matrix.Translation((-.008, .004, .0115)) @ rot(-.06, .36, 0); V, b, _ = dose('dose-canelinha', transp('canelinha', '#8a2c0c', 1.33, .80, .0, [(0, '#6a1a04'), (.045, '#a83c12')]), dentro=[poe(c, c.matrix_world.copy())]); leva(b + [c], .032, -.002); serve('dose-bananinha-canelinha', a + b, [s1, c], 384, 1700, retrato=dict(DOSE, dist=.40, alvo_z=.038))


@receita
def dose_licor_43(r):
    ceu(); V = V_rocks(.094, .0375, .0415, gomos(9, .0016, .003, .032, .012)); g = gelo_(.046, 3); g.matrix_world = lugar(.002, 0, .0440, .35, .30, .5); vis, sol = enche('dose-licor-43', V, .055, transp('licor', '#eea62a', 1.30, .92, 0, [(0, '#d2780c'), (.055, '#f4b84a')]), [g]); serve('dose-licor-43', vis, retrato=COP)


def tequila(nome, liq, sat, alfa=1.0, **k):
    ceu(**k); V = V_dose(.062, .0200, .0250); a, _ = enche(nome, V, .042, liq, dens=34, lado_topo=192, sat=sat, alfa=alfa); sol = borda_sal(V) + [espeta(rodela_(LIMA(2.2), .0220, .0046, 3), V, math.pi + .12, .006, -.2)]; leva(a + sol, -.010, 0); serve(nome, a, sol + sal(.036, -.018, .014, .008, 60), 512, 5200, retrato=DOSE)


@receita
def dose_tequila_ouro(r): tequila('dose-tequila-ouro', transp('tequila', '#e8a030', 1.33, .93, 0, [(0, '#c87410'), (.042, '#f0b652')]), 1.08)
@receita
def dose_tequila_prata(r): tequila('dose-tequila-prata', transp('tequila', '#f2f4f4', 1.33, 1.0, 0), 1.0, .72, chao='#46362a', meio='#c4b8a4')


# ================= vinhos e prontos =================
def taca_vinho(nome, liq, x, y, z=.142, brilho=.3): V = V_vinho(); vis, _ = enche(nome, V, z, liq, dens=24, lado_topo=192, brilho=brilho); leva(vis, x, y); return vis


BORD = [(.0330, 0), (.0362, .0028), (.0375, .0085), (.0375, .182), (.0368, .194), (.0325, .206), (.0230, .218), (.0165, .230), (.0148, .244), (.0142, .283), (.0152, .2845), (.0152, .2905), (.0143, .2925), (.0135, .2990), (0, .2992)]
@receita
def vinho_tinto(r):
    ceu(); P = BORD[:10]; g = pele_gelada('vinho-tinto', P, [(0, '#0a0606'), (.05, '#120a08'), (.6, '#170b09'), (.74, '#221009'), (.88, '#2a150b'), (1, '#1a0c08')], 48, 3, 192, 512, 0, 1, .07, .08); c = veste(torno('capsula', [(.0151, .2320), (.0153, .2325)] + [(r_ + .0004, z) for r_, z in BORD[8:]], 40, fecha=False), pronto('capsula', c='#6a0f1c', rug=.34, metal=.55)); lb = rot_garrafa('rot-tinto', 'VINHO', 'TINTO', .0375, .060, .140, 2.5, 'pra brindar'); o = [g, c, lb]; leva(o, -.040, .012, .25); serve('vinho-tinto', o + taca_vinho('taca-tinto', transp('tinto', '#7a0a1c', 1.33, .72, 0, [(.09, '#3a040c'), (.142, '#8a1024')]), .052, -.018), retrato=GAR)


@receita
def vinho_rose(r):
    ceu(); V = Vaso([p for p in BORD[:10]] + [(.0145, .2925)], esp=.0024, fundo=.012, pele_seg=48, pele_aneis=20); a, _ = enche('vinho-rose', V, .204, transp('rose', '#f0787c', 1.33, .62, .02, [(0, '#e2585f'), (.2, '#f4938e')]), dens=16, tampo_=False, am=14, brilho=.3, aro=ARO('#c9a5a2', .30)); c = veste(torno('capsula', [(.0151, .2480), (.0153, .2485)] + [(r_ + .0004, z) for r_, z in BORD[9:]], 40, fecha=False), pronto('capsula', c='#e8a7a4', rug=.3, metal=.5)); lb = rot_garrafa('rot-rose', 'VINHO', 'ROSÉ', .0375, .060, .140, 2.5, 'pra brindar'); o = a + [c, lb]; leva(o, -.040, .012, .25); serve('vinho-rose', o + taca_vinho('taca-rose', transp('rose', '#ee6a62', 1.33, .78, 0, [(.09, '#d9483f'), (.142, '#f4908a')]), .052, -.018, .138), retrato=GAR)


def lata_e_copo(nome, H, r0, art, liq, sem, enf=None, V=None, z=.066, n=5, topo_=.0240, sat=1.12):
    ceu(); o, m = lata(nome, H, r0, arte=art, sem=sem, topo_=topo_); leva(o + m, -.036, .008, .25); V = V or V_rocks(.086, .0320, .0375); vis, _ = enche(nome + '-copo', V, z, liq, gelos(V, n, .0240, .034), sat=sat, dens=28, lado_topo=256); sol = enf(V) if enf else []; leva(vis + sol, .044, -.020); serve(nome, vis + o + m, sol, 384, 1200, retrato=dict(COP, dist=.60, alvo_z=.062))


@receita
def skol_beats(r): lata_e_copo('skol-beats', .1340, .0287, arte_lata(['SKOL', 'BEATS'], (22, 120, 190), rotulos.CREME, rotulos.LARANJA), transp('azul', '#1c86dc', 1.30, .86, 0, [(0, '#0a2f9a'), (.04, '#1470d8'), (.07, '#54b6f0')]), 7)
@receita
def xeque_mate(r): lata_e_copo('xeque-mate', .1450, .0290, arte_lata(['XEQUE', 'MATE'], (226, 178, 20), rotulos.PRETO, rotulos.VERMELHO), transp('mate', '#9a4a14', 1.33, .90, 0, [(0, '#5a1e06'), (.04, '#8f4212'), (.07, '#c07a34')]), 8, lambda V: [espeta(rodela_(LIMA(2.2), .0220, .0046, 3), V, -.12, .005, .2)])
@receita
def draft(r): lata_e_copo('draft', .1340, .0287, arte_lata(['DRAFT'], (222, 20, 120), rotulos.CREME, None), transp('rosa', '#f46a82', 1.33, .55, .02, [(0, '#e8405e'), (.07, '#f88a96')]), 9)
@receita
def vibes(r): lata_e_copo('vibes', .1340, .0287, arte_lata(['VIBES'], (112, 40, 172), rotulos.CREME, None), transp('roxo', '#8a3cc0', 1.33, .80, 0, [(0, '#4a1080'), (.04, '#8434bc'), (.07, '#b878da')]), 10)


# ================= sem alcool =================
@receita
def refrigerante(r):
    ceu(); V = V_alto(.150, .0300, .0350); vis, sol = enche('refrigerante', V, .138, COLA(), gelos(V, 9, .0250, .060)); serve('refrigerante', vis, [espeta(rodela_(LIMA(2.4), .0240, .0048, 5), V, -.12, .005, .18)], 384, 1200, retrato=ALTO)


@receita
def suco_natural(r):
    ceu(); V = V_alto(.130, .0295, .0345); vis, sol = enche('suco-natural', V, .116, transp('laranja', '#fa9c0a', 1.33, .16, .08, [(0, '#f28c04'), (.12, '#fcae22')]), gelos(V, 3, .0240, .098)); l = cunha_(.0310, 3.1416, None, 1.0); veste(l, LARANJA_MEIA()); l.matrix_world = Matrix.Translation((.060, -.018, .0285)) @ rot(0, 0, G + .30) @ rot(0, -.20, 0) @ rot(math.pi / 2, 0, 0) @ rot(0, 0, math.pi); serve('suco-natural', vis, [l], 512, 1600, retrato=ALTO)


def LARANJA_MEIA(R_=3.1):
    m = M('meia-laranja'); q = m.conta('DIVIDE', m.conta('SQRT', m.soma(m.vezes(m.y, m.y), m.vezes(m.z, m.z))), R_); a = m.conta('ARCTAN2', m.z, m.y); f = m.mapa(m.x, .12, .26, 0, 1); n = m.nz(2.0, 4, 1.2); c = m.rampa(m.soma(m.vezes(n, .8), m.vezes(q, .25)), [(.35, '#f07c04'), (.75, '#fdb23a')]); g = m.conta('ABSOLUTE', m.conta('SINE', m.vezes(a, 5.5))); c = m.mistura(m.mapa(m.vezes(g, q), .035, .08, .9, 0), c, '#fcdca4'); c = m.mistura(m.mapa(q, .05, .10, .9, 0), c, '#fbe3b8'); c = m.mistura(m.mapa(q, .88, .92, 0, 1), c, '#fbe6bd'); c = m.mistura(m.mapa(q, .96, .98, 0, 1), c, '#ee7a02'); p = m.nz(9, 3); k = m.rampa(p, [(.3, '#ea7202'), (.7, '#f98f1c')]); m.cor(m.mistura(f, c, k)).rug(.32).relevo(m.soma(n, m.vezes(m.vezes(p, f), 1.0)), .4, .0009); return m


@receita
def soda_italiana(r):
    ceu(); V = V_alto(.150, .0300, .0350); vis, sol = enche('soda-italiana', V, .138, transp('soda', '#f02a62', 1.30, .62, .03, [(0, '#d80a3a'), (.055, '#ee1e54'), (.082, '#f67a98'), (.112, '#fbd0d8'), (.14, '#fdeef0')]), gelos(V, 6, .0250, .084), sat=1.14); serve('soda-italiana', vis, retrato=ALTO)


def bolhas(V, n, z0, z1, t=.0007):
    b = esfera('bolha', t, t, t, 7, 5); veste(b, transp('gas', '#ffffff', 1.0, 1.0, 0)); d = []
    for i in range(n): a = R.uniform(0, 6.28); z = R.uniform(z0, z1); q = V.Ri(z) - R.uniform(.0009, .003); d.append(poe(b, lugar(q * math.cos(a), q * math.sin(a), z, e=R.uniform(.6, 1.6))))
    some(b); return d


@receita
def agua(r):
    k = dict(chao='#3a302a', meio='#b9b8b4', alto='#ffffff'); ceu(**k); V = Vaso([(.0245, 0), (.0290, .0030), (.0312, .012), (.0312, .045), (.0296, .062), (.0312, .080), (.0314, .112), (.0280, .140), (.0200, .165), (.0142, .182), (.0134, .200)], esp=.0011, fundo=.006, pele_seg=48, pele_aneis=22); a, _ = enche('agua-garrafa', V, .150, transp('agua', '#f2f8fa', 1.30, 1.0, 0), dens=18, alfa=.62, tampo_=False, sat=1.0, aro=ARO('#a8b4ba', .24)); t = veste(torno('tampa', [(.0152, .1960), (.0155, .1965), (.0155, .2100), (.0148, .2118), (0, .2120)], 40, lambda x, y, z, i: (x * (1 + .02 * math.cos(30 * math.atan2(y, x)) * (i in (1, 2))), y * (1 + .02 * math.cos(30 * math.atan2(y, x)) * (i in (1, 2))), z), fecha=False), pronto('tampa', c='#1f6fc4', rug=.4, brilho=0)); lb = rotulo('rot-agua', arte_rotulo('ÁGUA', 'GELADINHA', 900, 330, (236, 246, 250), (12, 70, 140), (31, 111, 196)), .0314, .082, .1115, 3.6); o = a + [t, lb]; leva(o, -.034, .010, .25)
    V2 = V_alto(.118, .0275, .0325); b, _ = enche('agua-copo', V2, .096, transp('agua', '#f2f8fa', 1.30, 1.0, 0), bolhas(V2, 90, .014, .092), dens=26, alfa=.62, sat=1.0, lado_topo=192); leva(b, .042, -.018); serve('agua', o + b, retrato=dict(ALTO, dist=.70, alvo_z=.09))


@receita
def agua_tonica(r):
    ceu(chao='#3a302a', meio='#b9b8b0'); V = V_alto(.150, .0310, .0365); vis, _ = enche('agua-tonica', V, .136, transp('tonica', '#f0f6f4', 1.28, 1.0, 0), bolhas(V, 150, .014, .130) + gelos(V, 8, .0265, .062), alfa=.72, sat=1.05); serve('agua-tonica', vis, [espeta(rodela_(LIMA(2.6), .0260, .0048, 5), V, -.15, -.004, .2)], 384, 1200, retrato=ALTO)


@receita
def monster(r): ceu(); o, m = lata('monster', .1575, .0331, arte=arte_lata(['MONSTER'], (30, 30, 33), (140, 236, 40), (140, 236, 40), 'LATÃO'), sem=11, rug=.22, n=1400, metal=0); leva(o + m, 0, 0, .25); serve('monster', o + m, retrato=dict(COP, dist=.56, alvo_z=.078))
@receita
def red_bull(r): ceu(); o, m = lata('red-bull', .1350, .0265, arte=arte_lata(['RED', 'BULL'], (20, 62, 168), (246, 232, 208), (226, 30, 30), '250 ML'), sem=12, topo_=.0225); leva(o + m, 0, 0, .25); serve('red-bull', o + m, retrato=dict(COP, dist=.52, alvo_z=.068))


@receita
def gelo_sabor(r):
    ceu(); V = V_plastico(.112, .0320, .0440, .80); mt = [transp('coco', '#fbfaf6', 1.25, .20, .22), transp('morango', '#f2737c', 1.25, .28, .18), transp('maracuja', '#f8cf2c', 1.25, .28, .18), transp('coco2', '#fdfbf7', 1.25, .20, .22), transp('morango2', '#ee5f6c', 1.25, .28, .18)]; d = gelos(V, 13, .0290, .0040, mt); V_, a, _ = copao('gelo-sabor', None, lambda V: d, V, .098); serve('gelo-sabor', a, retrato=COP)


@receita
def copo_energetico(r): ceu(); V, a, _ = copao('copo-energetico', transp('energetico', '#f9b80a', 1.33, .24, .06, [(0, '#f4a802'), (.09, '#fbc824')]), lambda V: bolhas(V, 60, .01, .088), V_plastico(.102, .0290, .0410, .80), .090); serve('copo-energetico', a, retrato=COP)
@receita
def copo_gelo_300(r): ceu(chao='#4a3a30', meio='#c4bcb0'); V, a, _ = copao('copo-gelo-300', None, lambda V: gelos(V, 9, .0265, .0040, GELO(luz=0)), V_plastico(.102, .0290, .0410, .80), .084, 1.0); serve('copo-gelo-300', a, retrato=COP)
@receita
def copo_gelo_770(r): ceu(chao='#4a3a30', meio='#c4bcb0'); V, a, _ = copao('copo-gelo-770', None, lambda V: gelos(V, 28, .0275, .0040, GELO(luz=0)), None, .124, 1.0); serve('copo-gelo-770', a, retrato=ALTO)


@receita
def shot_limao_sal(r):
    ceu(); V, a, _ = dose('shot-limao-sal', transp('limao', '#cfe48a', 1.33, .34, .06), .036, V_dose(.050, .0205, .0245)); leva(a, -.020, 0); l = cunha_(.0225, 3.1416); veste(l, LIMA_MEIA(2.25)); l.matrix_world = Matrix.Translation((.030, .002, .0210)) @ rot(0, 0, G + .15) @ rot(0, -.18, 0) @ rot(math.pi / 2, 0, 0) @ rot(0, 0, math.pi); serve('shot-limao-sal', a, [l] + sal(.014, -.030, .014, .008, 60), 512, 3600, retrato=DOSE)


@receita
def promo_3_caipirinhas(r):
    """tres copos da caipirinha que ja esta no site"""
    with bpy.data.libraries.load(f'{AQUI}/sai/caipirinha.blend') as (de, para): para.objects = [n for n in de.objects]
    base = [o for o in para.objects if o and o.type == 'MESH' and o.name.split('.')[0] in ('parede', 'topo', 'aro', 'fundo', 'rodela')]; out = []
    for x, y, g in ((-.090, .012, .3), (0, -.016, 1.9), (.090, .012, -.7)):
        for o in base: q = bpy.data.objects.new(o.name, o.data); bpy.context.collection.objects.link(q); q.matrix_world = lugar(x, y, 0, 0, 0, g) @ o.matrix_world; out.append(q)
    exporta('promo-3-caipirinhas', out); emagrece('promo-3-caipirinhas'); foto('promo-3-caipirinhas', **dict(COP, dist=.66))


if __name__ == '__main__': roda(NOMES)
