# rotulos das garrafas e latas, com as letras do site
import PIL.Image as I, PIL.ImageDraw as D, PIL.ImageFont as F, PIL.ImageFilter as FI, os, math, sys
import numpy as np
P = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../../public/fontes') + '/'
LARANJA, CREME, PRETO, VERMELHO, TERRA = (251, 115, 3), (246, 232, 208), (11, 6, 4), (200, 22, 14), (160, 60, 24)


def fonte(t, peso=900, larg=80, arq='asap-cartaz.woff2'):
    f = F.truetype(P + arq, t)
    try:
        ax = f.get_variation_axes(); f.set_variation_by_axes([peso if b'eight' in (a.get('name') or b'') or 'eight' in str(a.get('name')) else larg for a in ax])
    except OSError: pass
    return f


def cabe(txt, larg, alt, **k):
    t = int(alt * 1.5)
    while t > 8:
        f = fonte(t, **k); b = f.getbbox(txt)
        if b[2] - b[0] <= larg and b[3] - b[1] <= alt: return f, b
        t = int(t * .96) - 1
    return f, b


def escreve(im, txt, cx, cy, larg, alt, cor, giro=0, **k):
    """texto centrado em (cx, cy), do maior tamanho que couber"""
    f, b = cabe(txt, larg, alt, **k); w, h = b[2] - b[0], b[3] - b[1]; c = I.new('L', (w + 40, h + 40), 0); D.Draw(c).text((20 - b[0], 20 - b[1]), txt, 255, font=f)
    if giro: c = c.rotate(giro, I.BICUBIC, True)
    im.paste(I.new('RGB', c.size, cor), (int(cx - c.width / 2), int(cy - c.height / 2)), c); return h
