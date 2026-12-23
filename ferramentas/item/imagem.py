"""Enquadramento: onde a comida está na foto e como a foto entra em cada lugar do site. Imagens em BGR, recortes de 0 a 1."""
import os
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd

W, H = 1080, 1920                                   # quadro do story
FW, FH = 832, 1040                                  # foto da ficha e quadro do vídeo
CHAO = .805                                         # altura da base do prato no quadro
PRETO = np.array([4, 6, 11], np.float32)            # o preto da marca


def caixa(m, lim=.5):
    """retângulo da comida, sem contar respingos soltos"""
    b = nd.binary_opening(m > lim, iterations=2)
    r, n = nd.label(b)
    if not n: return 0, 0, m.shape[1], m.shape[0]
    t = nd.sum(b, r, range(1, n + 1))
    ys, xs = np.where(np.isin(r, [i + 1 for i, v in enumerate(t) if v > t.max() * .04]))
    return np.percentile(xs, .3), ys.min(), np.percentile(xs, 99.7), np.percentile(ys, 99.8)


def encaixe(m, nome, largo, chao=None):
    """onde a foto fica no quadro 9:16: escala, canto e tamanho. largo = usa a largura inteira da foto, que é o enquadramento do vídeo"""
    h, w = m.shape
    x0, y0, x1, y1 = caixa(m)
    lw, lh, uma = x1 - x0, y1 - y0, len(nome.split()) == 1      # nome de uma palavra pede menos espaço em cima
    s = W / w
    if not largo:                                                # só foto: chega perto da comida, até onde a foto tem definição
        s = max(s, min((1120 if lw / lh > 1.45 else 1000) / lw, (1000 if uma else 950) / lh, s * 1.75, s * 1.45 if w < 1100 else 9))
    nw, nh = round(w * s), round(h * s)
    livre = .80 - .105 - (.155 if uma else .27) - lh * s / H + .04          # sobrou altura: sobe o prato, para o conjunto ficar no meio
    oy = round(H * (chao or CHAO - min(.125, max(0, livre) * .55)) - y1 * s)
    if oy + nh < H * .8: oy = round(H * .8 - nh)                 # não deixa a mesa acabar cedo
    return int(np.clip(round((x0 + x1) / 2 * s - W / 2), 0, nw - W)), oy, nw, nh


def estende(tira, alto, cima, e):
    """continua o fundo para fora da foto: espelha, desfoca aos poucos e escurece até o preto da marca. e = largura / 1080"""
    t = tira if cima else tira[::-1]
    n = len(t)
    i = np.arange(alto) % (2 * n)
    x = t[np.where(i < n, i, 2 * n - 1 - i)].astype(np.float32)
    d = np.arange(alto)[:, None, None] / e
    q, f = np.clip(d / 90, 0, 1), np.exp(-d / (330 if cima else 210))
    x = (x * (1 - q) + cv2.GaussianBlur(x, (0, 0), 26 * e, borderType=cv2.BORDER_REPLICATE) * q) * f + PRETO * (1 - f)
    return x[::-1] if cima else x


def cena(foto, oy, alto):
    """quadro em pé com a foto, já na largura dele, começando em oy; em cima e embaixo o fundo continua"""
    e = foto.shape[1] / W
    q = np.zeros((alto, foto.shape[1], 3), np.float32)
    a0, a1 = max(0, oy), min(alto, oy + len(foto))
    t = foto[a0 - oy:a1 - oy]
    q[a0:a1] = t
    if a0 > 0: q[:a0] = estende(t[:round(700 * e)], a0, True, e)
    if a1 < alto: q[a1:] = estende(t[-round(260 * e):], alto - a1, False, e)
    return q


def camada(m, oy, alto):
    """o recorte no mesmo lugar da cena"""
    q = np.zeros((alto, m.shape[1]), np.float32)
    a0, a1 = max(0, oy), min(alto, oy + len(m))
    q[a0:a1] = m[a0 - oy:a1 - oy]
    return q


def capa(pasta):
    """alinha a foto com o primeiro quadro do vídeo, para um virar o outro sem pulo. grava capa.png e capa-m.png"""
    F, M = cv2.imread(pasta + '/foto.jpg'), cv2.imread(pasta + '/mk/foto.png', 0)
    a = cv2.resize(F, (FW, FH), interpolation=cv2.INTER_AREA)
    if os.path.exists(pasta + '/f/000.png'):
        b = cv2.imread(pasta + '/f/000.png')
        cinza, s = lambda x: cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), cv2.SIFT_create(6000)
        perto = cv2.dilate(cv2.resize(M, (FW, FH)), np.ones((25, 25), np.uint8))              # só a comida manda no encaixe, não o fundo
        ka, da = s.detectAndCompute(cinza(a), perto)
        kb, db = s.detectAndCompute(cinza(b), None)
        p = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .78 * y.distance]
        T, bons = cv2.estimateAffinePartial2D(np.float32([ka[x.queryIdx].pt for x in p]), np.float32([kb[x.trainIdx].pt for x in p]), ransacReprojThreshold=2.5) if len(p) > 20 else (None, None)
        escala = float(np.hypot(T[0, 0], T[1, 0])) if T is not None else 0
        if T is None or bons.sum() < 40 or not .8 < escala < 1.25:
            print('AVISO: a foto não é o mesmo quadro do vídeo. A capa passa a ser o primeiro quadro do vídeo.')
            F, M = (cv2.resize(cv2.imread(pasta + x, f), (1408, 1760), interpolation=cv2.INTER_LANCZOS4) for x, f in (('/f/000.png', 1), ('/mk/000.png', 0)))
        else:
            print(f'capa alinhada com o vídeo: {int(bons.sum())} pontos, escala {escala:.3f}, desvio {T[0, 2]:.1f} {T[1, 2]:.1f} px')
            T[:, 2] *= F.shape[1] / FW
            F, M = (cv2.warpAffine(x, T, F.shape[1::-1], flags=f, borderMode=cv2.BORDER_REPLICATE) for x, f in ((F, cv2.INTER_LANCZOS4), (M, cv2.INTER_CUBIC)))
    cv2.imwrite(pasta + '/capa.png', F)
    cv2.imwrite(pasta + '/capa-m.png', M)


def grava(im, arq, **o): Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)[..., ::-1]).save(arq, method=6, **o)


def grava_recorte(m, arq, **o):
    al = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).resize((540, 960), Image.LANCZOS)
    im = Image.new('RGBA', al.size, (0, 0, 0, 0))
    im.putalpha(al)
    im.save(arq, method=6, **o)


def fotos(pasta, pub, ident, nome, largo, chao=None, mini=None):
    """foto da ficha, miniatura da lista, story e recorte do story"""
    F, M = cv2.imread(pasta + '/capa.png'), cv2.imread(pasta + '/capa-m.png', 0).astype(np.float32) / 255
    h, w = M.shape
    grava(cv2.resize(F, (FW, FH), interpolation=cv2.INTER_AREA), f'{pub}/fotos/{ident}.webp', quality=78)
    x0, y0, x1, y1 = caixa(M)
    if not mini:                                                 # miniatura: a comida inteira, com uma beirada
        c = min(max((x1 - x0) * 1.02, (y1 - y0) * 1.12 * .8, w * .42), w * .93, h * .8)
        x = min(max(0, (x0 + x1) / 2 - c / 2), w - c)
        y = min(max(0, (y0 + y1) / 2 - c / 1.6 * 1.015), h - c / .8)
        mini = x, y, x + c, y + c / .8
    x0, y0, x1, y1 = map(round, mini)
    grava(cv2.resize(F[y0:y1, x0:x1], (264, 330), interpolation=cv2.INTER_AREA), f'{pub}/fotos/p/{ident}.webp', quality=78)
    ox, oy, nw, nh = encaixe(M, nome, largo, chao)
    lados = lambda im, f: cv2.resize(im, (nw, nh), interpolation=f)[:, ox:ox + W]
    q = cena(lados(F, cv2.INTER_AREA if nw < w else cv2.INTER_LANCZOS4), oy, H)
    grava(q + np.random.default_rng(1).normal(0, 1.1, (H, W, 1)), f'{pub}/stories/{ident}.webp', quality=70)      # grão fino: evita faixas no degradê
    m = camada(lados(M, cv2.INTER_AREA), oy, H)
    grava_recorte(m, f'{pub}/stories/m/{ident}.webp', quality=1, alpha_quality=55)
    grava_recorte(m, pasta + '/comida.webp', lossless=True)
    print('miniatura', ','.join(str(round(float(v))) for v in mini), '| story: a foto começa em', oy, 'e tem', nh, 'de altura')
