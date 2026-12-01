#!/usr/bin/env python3
"""
Modelo 3D do lanche Mamadi Original para a realidade aumentada do cardápio.

Pão brioche, 70 g de carne, queijo cheddar e maionese especial, em tamanho real
(unidade = metro, eixo Y para cima). Gera:

  public/3d/mamadi-original.glb    visualizador 3D e Android (WebXR / Scene Viewer)
  public/3d/mamadi-original.usdz   iPhone e iPad (AR Quick Look)

É um modelo ilustrativo, feito por código (geometria e texturas procedurais).
Quando o bar tiver o lanche escaneado de verdade (fotogrametria), basta trocar
esses dois arquivos, mantendo os nomes.

Uso:  python3 scripts/gera-burger-3d.py
Precisa de: numpy, pillow e usd-core  (pip install numpy pillow usd-core)
"""

import io
import json
import math
import os
import shutil
import struct
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFile

ImageFile.MAXBLOCK = 1 << 24  # JPEG otimizado de textura grande

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
SAIDA = os.path.join(RAIZ, "public", "3d")
NOME = "mamadi-original"
TAU = 2 * math.pi


# ───────────────────────── utilidades ─────────────────────────

def lerp(a, b, t):
    return a + (np.asarray(b) - a) * t


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def ramp(x, stops):
    """Interpola uma lista de (posição, valor) — valor escalar ou cor (r, g, b)."""
    xs = np.array([s[0] for s in stops], float)
    vs = np.array([s[1] for s in stops], float)
    if vs.ndim == 1:
        return np.interp(x, xs, vs)
    return np.stack([np.interp(x, xs, vs[:, k]) for k in range(vs.shape[1])], -1)


def anel(phi, escala=1.0, desloc=(0.0, 0.0, 0.0)):
    """Pontos num círculo, para ruído periódico em volta do lanche."""
    return np.stack([np.cos(phi) * escala, np.sin(phi) * escala, np.zeros_like(phi)], -1) + np.asarray(desloc)


# ───────────────────────── ruído ─────────────────────────

class Perlin:
    GRAD = np.array(
        [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1],
         [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]], float)

    def __init__(self, seed):
        p = np.random.default_rng(seed).permutation(256)
        self.p = np.concatenate([p, p]).astype(np.int64)

    def __call__(self, P):
        P = np.asarray(P, float)
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        xi, yi, zi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64), np.floor(z).astype(np.int64)
        xf, yf, zf = x - xi, y - yi, z - zi
        xi &= 255
        yi &= 255
        zi &= 255
        fade = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
        u, v, w = fade(xf), fade(yf), fade(zf)
        p = self.p
        A = p[xi] + yi
        AA, AB = p[A] + zi, p[A + 1] + zi
        B = p[xi + 1] + yi
        BA, BB = p[B] + zi, p[B + 1] + zi

        def g(h, dx, dy, dz):
            G = self.GRAD[h % 12]
            return G[..., 0] * dx + G[..., 1] * dy + G[..., 2] * dz

        x1 = lerp(g(p[AA], xf, yf, zf), g(p[BA], xf - 1, yf, zf), u)
        x2 = lerp(g(p[AB], xf, yf - 1, zf), g(p[BB], xf - 1, yf - 1, zf), u)
        x3 = lerp(g(p[AA + 1], xf, yf, zf - 1), g(p[BA + 1], xf - 1, yf, zf - 1), u)
        x4 = lerp(g(p[AB + 1], xf, yf - 1, zf - 1), g(p[BB + 1], xf - 1, yf - 1, zf - 1), u)
        return lerp(lerp(x1, x2, v), lerp(x3, x4, v), w)


def fbm(ruido, P, oitavas=4, ganho=0.5, lac=2.0):
    P = np.asarray(P, float)
    total = np.zeros(P.shape[:-1])
    amp, norma = 1.0, 0.0
    for o in range(oitavas):
        total += amp * ruido(P * (lac ** o) + o * 17.13)
        norma += amp
        amp *= ganho
    return total / norma


def _hash(ix, iy, iz, seed):
    with np.errstate(over="ignore"):
        h = (ix.astype(np.uint64) * np.uint64(0x9E3779B185EBCA87)) ^ (iy.astype(np.uint64) * np.uint64(0xC2B2AE3D27D4EB4F))
        h ^= iz.astype(np.uint64) * np.uint64(0x165667B19E3779F9)
        h ^= np.uint64((seed * 0x27D4EB2F165667C5) & 0xFFFFFFFFFFFFFFFF)
        h ^= h >> np.uint64(33)
        h *= np.uint64(0xFF51AFD7ED558CCD)
        h ^= h >> np.uint64(33)
        h *= np.uint64(0xC4CEB9FE1A85EC53)
        h ^= h >> np.uint64(33)
    return h


def worley(P, seed=0):
    """Ruído celular: distâncias ao 1º e 2º ponto mais perto e um número sorteado da célula (0–1)."""
    Q = np.asarray(P, float)
    c = np.floor(Q).astype(np.int64)
    f = Q - c
    d1 = np.full(Q.shape[:-1], 1e9)
    d2 = np.full(Q.shape[:-1], 1e9)
    id1 = np.zeros(Q.shape[:-1], np.uint64)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                h = _hash(c[..., 0] + dx, c[..., 1] + dy, c[..., 2] + dz, seed)
                ox = (h & np.uint64(0xFFFF)).astype(float) / 65535.0
                oy = ((h >> np.uint64(16)) & np.uint64(0xFFFF)).astype(float) / 65535.0
                oz = ((h >> np.uint64(32)) & np.uint64(0xFFFF)).astype(float) / 65535.0
                px, py, pz = dx + ox - f[..., 0], dy + oy - f[..., 1], dz + oz - f[..., 2]
                d = px * px + py * py + pz * pz
                perto = d < d1
                d2 = np.where(perto, d1, np.minimum(d2, d))
                id1 = np.where(perto, h, id1)
                d1 = np.where(perto, d, d1)
    sorteio = ((id1 >> np.uint64(48)) & np.uint64(0xFFFF)).astype(float) / 65535.0
    return np.sqrt(d1), np.sqrt(d2), sorteio


R = {k: Perlin(70 + i) for i, k in enumerate(
    "pc_a pc_b pc_c pc_d pb_a pb_b pb_c carne_a carne_b carne_c carne_d borda_a borda_b "
    "mai_a mai_b qj_a qj_b qj_c tex_a tex_b tex_c tex_d tex_e".split())}


# ───────────────────────── geometria ─────────────────────────

def arco(cx, cy, raio, a0, a1, n=24):
    a = np.linspace(a0, a1, n)
    return np.stack([cx + raio * np.cos(a), cy + raio * np.sin(a)], 1)


def reta(p0, p1, n=16):
    t = np.linspace(0, 1, n)[:, None]
    return np.asarray(p0) * (1 - t) + np.asarray(p1) * t


def bezier(p0, p1, p2, n=24):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2 = map(np.asarray, (p0, p1, p2))
    return (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2


class Perfil:
    """Curva (raio, altura) de uma peça de revolução, do centro de baixo ao centro de cima,
    dividida em regiões (casca, miolo…). Entre regiões a malha ganha uma quina viva."""

    def __init__(self, trechos):
        pts, regs = [], []
        for reg, p in trechos:
            p = np.asarray(p, float)
            if pts and np.allclose(pts[-1], p[0]):
                p = p[1:]
            pts.extend(p.tolist())
            regs.extend([reg] * len(p))
        pts = np.array(pts)
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        manter = np.concatenate([[True], seg > 1e-9])
        pts = pts[manter]
        regs = [r for r, k in zip(regs, manter) if k]
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        L = np.concatenate([[0.0], np.cumsum(seg)])
        self.comprimento = L[-1]
        s_pts = L / L[-1]
        self.regioes = []
        atual, s0 = regs[0], 0.0
        for i in range(1, len(regs)):
            if regs[i] != atual:
                sb = s_pts[i - 1]
                self.regioes.append((atual, s0, sb))
                atual, s0 = regs[i], sb
        self.regioes.append((atual, s0, 1.0))
        self._s = np.linspace(0, 1, 6001)
        self._r = np.interp(self._s, s_pts, pts[:, 0])
        self._y = np.interp(self._s, s_pts, pts[:, 1])
        dr, dy = np.gradient(self._r), np.gradient(self._y)
        ln = np.hypot(dr, dy) + 1e-15
        self._nr, self._ny = dy / ln, -dr / ln
        polo = self._r < 1e-9  # no eixo, a normal é vertical (senão o polo abre)
        self._ny = np.where(polo, np.sign(self._ny), self._ny)
        self._nr = np.where(polo, 0.0, self._nr)

    def em(self, s):
        return (np.interp(s, self._s, self._r), np.interp(s, self._s, self._y),
                np.interp(s, self._s, self._nr), np.interp(s, self._s, self._ny))

    def regiao(self, nome):
        return next((s0, s1) for n, s0, s1 in self.regioes if n == nome)


def torno(perfil, phi, s, desloc=None):
    """Superfície de revolução: x = r·cos φ, z = r·sin φ."""
    r, y, nr, ny = perfil.em(s)
    c, sn = np.cos(phi), np.sin(phi)
    P0 = np.stack([r * c, y, r * sn], -1)
    N0 = np.stack([nr * c, ny, nr * sn], -1)
    P = P0 + desloc(P0, N0, phi, s) if desloc else P0.copy()
    return P, P0, N0


def malha_grade(P, uv, fecha_u=True):
    """Grade (Nu+1, Nv, 3) → vértices, normais, uv e triângulos virados para fora."""
    nu1, nv = P.shape[:2]
    idx = np.arange(nu1 * nv).reshape(nu1, nv)
    a, b, c, d = idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]
    tris = np.concatenate([np.stack([a, d, b], -1).reshape(-1, 3), np.stack([b, d, c], -1).reshape(-1, 3)])
    V = P.reshape(-1, 3)
    fn = np.cross(V[tris[:, 1]] - V[tris[:, 0]], V[tris[:, 2]] - V[tris[:, 0]])
    ok = np.linalg.norm(fn, axis=1) > 1e-13
    tris, fn = tris[ok], fn[ok]
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, tris[:, k], fn)
    N = N.reshape(nu1, nv, 3)
    if fecha_u:
        soma = N[0] + N[-1]
        N[0], N[-1] = soma, soma
    for j in (0, nv - 1):
        if np.ptp(P[:, j], axis=0).max() < 1e-9:  # polo: todos no mesmo ponto
            N[:, j] = N[:, j].sum(0)
    N = N.reshape(-1, 3)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-20
    return V.copy(), N, uv.reshape(-1, 2).copy(), tris


def junta(pedacos):
    V, N, UV, T, base = [], [], [], [], 0
    for v, n, uv, t in pedacos:
        V.append(v)
        N.append(n)
        UV.append(uv)
        T.append(t + base)
        base += len(v)
    return np.concatenate(V), np.concatenate(N), np.concatenate(UV), np.concatenate(T)


def peca_torno(perfil, n_u, n_v, desloc):
    pedacos = []
    for _, s0, s1 in perfil.regioes:
        nv = max(3, int(round(n_v * (s1 - s0))) + 1)
        PHI, S = np.meshgrid(np.linspace(0, TAU, n_u + 1), np.linspace(s0, s1, nv), indexing="ij")
        P, _, _ = torno(perfil, PHI, S, desloc)
        pedacos.append(malha_grade(P, np.stack([PHI / TAU, S], -1)))
    return junta(pedacos)


def volume(V, T):
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    return np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6.0


# ───────────────────────── medidas (metros) ─────────────────────────

PB_R, PB_H = 0.0510, 0.0180                 # pão de baixo
MAI_Y0, MAI_H, MAI_R = PB_H + 0.0002, 0.0030, 0.0455   # maionese especial
CARNE_Y0 = PB_H + 0.0022                    # 70 g de carne, prensada na chapa
CARNE_R, CARNE_T, CARNE_TB, CARNE_RB = 0.0500, 0.0098, 0.0070, 0.0035
QJ_A, QJ_N, QJ_ROT, QJ_TH = 0.0470, 6.5, 0.31, 0.0019  # fatia de cheddar
PC_R, PC_H = 0.0525, 0.0400                 # pão de cima (brioche)
OVAL = np.array([1.012, 1.0, 0.990])        # o pão não é um círculo perfeito


def borda_carne(phi):
    """Quanto a borda da carne avança ou recua em cada direção (irregular, de chapa)."""
    return (0.0024 * fbm(R["borda_a"], anel(phi, 1.9, (3.1, 0.7, 0.2)), 3)
            + 0.0009 * fbm(R["borda_b"], anel(phi, 7.0, (1.3, 2.9, 4.4)), 3))


def carne_topo(r):
    """Altura de cima da carne (lisa, sem relevo) em função do raio."""
    rb = CARNE_R - CARNE_RB
    r = np.asarray(r, float)
    x = np.clip(r / rb, 0, 1)
    plano = CARNE_Y0 + CARNE_TB + (CARNE_T - CARNE_TB) * (1 - x * x)
    d = np.clip(r - rb, 0, CARNE_RB * 0.999)
    curva = CARNE_Y0 + CARNE_RB + np.sqrt(CARNE_RB ** 2 - d * d)
    return np.where(r <= rb, plano, curva)


# ── pão de baixo ──
def perfil_pao_baixo():
    return Perfil([
        ("casca", reta((0.0, 0.0006), (PB_R - 0.0085, 0.0), 20)),
        ("casca", arco(PB_R - 0.0085, 0.0075, 0.0075, -math.pi / 2, -0.12, 22)),
        ("casca", bezier((PB_R - 0.0010 + 0.0, 0.0075 - 0.0009), (PB_R + 0.0016, 0.0125), (PB_R + 0.0010, PB_H), 28)),
        ("miolo", reta((PB_R + 0.0010, PB_H), (0.0, PB_H + 0.0004), 24)),
    ])


def desloc_pao_baixo(P0, N0, phi, s):
    r0 = np.hypot(P0[..., 0], P0[..., 2])
    radial = np.stack([np.cos(phi), np.zeros_like(phi), np.sin(phi)], -1)
    contorno = 0.0010 * fbm(R["pb_a"], anel(phi, 1.3, (0.5, 1.7, 2.3)), 2)
    miolo = s >= perfil_pb.regiao("miolo")[0] - 1e-9
    face = np.where(miolo, 0.00022 * fbm(R["pb_b"], P0 * 260.0, 2),
                    0.00045 * fbm(R["pb_b"], P0 * 45.0, 3) + 0.0002 * fbm(R["pb_c"], P0 * 160.0, 2))
    return N0 * face[..., None] + radial * (contorno * smoothstep(0.4 * PB_R, 0.95 * PB_R, r0))[..., None]


# ── maionese ──
def perfil_maionese():
    rr = 0.0012
    return Perfil([
        ("mai", reta((0.0, MAI_Y0), (MAI_R - rr, MAI_Y0), 10)),
        ("mai", arco(MAI_R - rr, MAI_Y0 + MAI_H / 2, MAI_H / 2, -math.pi / 2, math.pi / 2, 20)),
        ("mai", reta((MAI_R - rr, MAI_Y0 + MAI_H), (0.0, MAI_Y0 + MAI_H), 10)),
    ])


def escorre_maionese(phi):
    return 0.0095 * np.maximum(0.0, fbm(R["mai_a"], anel(phi, 1.7, (2.2, 0.4, 3.3)), 3) + 0.16)


def desloc_maionese(P0, N0, phi, s):
    r0 = np.hypot(P0[..., 0], P0[..., 2])
    radial = np.stack([np.cos(phi), np.zeros_like(phi), np.sin(phi)], -1)
    dr = escorre_maionese(phi) * smoothstep(0.55 * MAI_R, MAI_R, r0)
    r1 = r0 + dr
    cai = -0.0013 * smoothstep(0.0470, 0.0515, r1)  # o que passa da beira do pão desce um pouco
    face = 0.00012 * fbm(R["mai_b"], P0 * 300.0, 2)
    return N0 * face[..., None] + radial * dr[..., None] + np.stack([0 * r0, cai, 0 * r0], -1)


# ── carne ──
def perfil_carne():
    rb = CARNE_R - CARNE_RB
    topo_r = np.linspace(rb, 0.0, 30)
    return Perfil([
        ("carne", reta((0.0, CARNE_Y0), (rb, CARNE_Y0), 20)),
        ("carne", arco(rb, CARNE_Y0 + CARNE_RB, CARNE_RB, -math.pi / 2, math.pi / 2, 28)),
        ("carne", np.stack([topo_r, carne_topo(topo_r)], 1)),
    ])


def desloc_carne(P0, N0, phi, s):
    r0 = np.hypot(P0[..., 0], P0[..., 2])
    radial = np.stack([np.cos(phi), np.zeros_like(phi), np.sin(phi)], -1)
    w = smoothstep(0.70 * CARNE_R, CARNE_R, r0)
    face = 0.0006 * fbm(R["carne_a"], P0 * 110.0, 3) + 0.00025 * fbm(R["carne_b"], P0 * 380.0, 2)
    face = np.where(N0[..., 1] > 0.5, face * 0.7, face)
    return N0 * face[..., None] + radial * (borda_carne(phi) * w)[..., None]


# ── queijo ──
def queijo_local_para_mundo(xl, zl):
    """Fatia (coordenadas da fatia, plana) → superfície do meio do queijo derretido sobre a carne."""
    ca, sa = math.cos(QJ_ROT), math.sin(QJ_ROT)
    xw, zw = ca * xl - sa * zl, sa * xl + ca * zl
    rw, phw = np.hypot(xw, zw), np.arctan2(zw, xw)
    delta = borda_carne(phw)
    rp = CARNE_R + delta
    inicio = rp - 0.0020
    d = rw - inicio
    dd = np.maximum(d, 0.0)
    rc = 0.0030
    a1 = math.pi / 2 * rc
    horiz = np.where(dd < a1, rc * np.sin(dd / rc), rc + 0.20 * (dd - a1))
    queda = np.where(dd < a1, rc * (1 - np.cos(dd / rc)), rc + 0.97 * (dd - a1))
    ring = np.stack([np.cos(phw), np.sin(phw), np.zeros_like(phw)], -1)
    queda = queda * (1 + 0.22 * fbm(R["qj_b"], ring * 1.3 + (4.0, 1.0, 0.3), 2))
    sobe = 0.0012 + QJ_TH / 2
    y_plano = carne_topo(np.minimum(rw, inicio) - delta) + sobe
    y_borda = carne_topo(inicio - delta) + sobe
    rnovo = np.where(d > 0, inicio + horiz, rw)
    y = np.where(d > 0, y_borda - queda, y_plano)
    y = y + 0.00022 * fbm(R["qj_c"], np.stack([xl, zl, np.zeros_like(xl)], -1) * 170.0, 2)
    return np.stack([rnovo * np.cos(phw), y, rnovo * np.sin(phw)], -1), rnovo


def contorno_queijo(theta):
    ct, st = np.cos(theta), np.sin(theta)
    rb = QJ_A / (np.abs(ct) ** QJ_N + np.abs(st) ** QJ_N) ** (1.0 / QJ_N)
    return rb + 0.0011 * fbm(R["qj_a"], anel(theta, 2.5, (0.9, 2.1, 0.6)), 2)


QJ_SPAN = 1.32 * QJ_A  # meia largura da textura da fatia


def orienta(pedaco, ref):
    """Vira a grade inteira se os triângulos estiverem apontando contra a direção de referência."""
    V, N, UV, T = pedaco
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    r = ref[T[:, 0]] + ref[T[:, 1]] + ref[T[:, 2]]
    if np.einsum("ij,ij->i", fn, r).sum() < 0:
        return V, -N, UV, T[:, ::-1].copy()
    return pedaco


def queijo_malha(n_t=128, n_r=26):
    TH, RHO = np.meshgrid(np.linspace(0, TAU, n_t + 1), np.linspace(0, 1, n_r), indexing="ij")
    rb = contorno_queijo(TH)
    xl, zl = RHO * rb * np.cos(TH), RHO * rb * np.sin(TH)
    M, _ = queijo_local_para_mundo(xl, zl)
    uv = np.stack([0.5 + xl / (2 * QJ_SPAN), 0.5 + zl / (2 * QJ_SPAN)], -1)
    _, Nm, _, _ = malha_grade(M, uv)
    Nm = Nm.reshape(M.shape)
    if Nm[:, : n_r // 2, 1].mean() < 0:  # normal do meio da fatia apontando para cima
        Nm = -Nm
    cima = M + Nm * (QJ_TH / 2)
    baixo = M - Nm * (QJ_TH / 2)
    p_cima = orienta(malha_grade(cima, uv), Nm.reshape(-1, 3))
    p_baixo = orienta(malha_grade(baixo, uv), -Nm.reshape(-1, 3))
    # tira da borda (a espessura da fatia), virada para fora
    fora = M[:, -1] - M[:, -2]
    fora /= np.linalg.norm(fora, axis=-1, keepdims=True)
    aro = np.stack([cima[:, -1], baixo[:, -1]], 1)
    uv_aro = np.stack([uv[:, -1], uv[:, -1]], 1)
    p_aro = orienta(malha_grade(aro, uv_aro), np.repeat(fora[:, None], 2, 1).reshape(-1, 3))
    return junta([p_cima, p_baixo, p_aro])


# ── pão de cima ──
def perfil_pao_cima(y_c):
    """O miolo de baixo do pão é côncavo: o pão macio assenta sobre o queijo e desce na beira."""
    th = np.linspace(0, math.pi / 2, 60)
    r = PC_R * np.cos(th) ** 0.60 + 0.0010 * np.sin(np.clip(th / 0.9, 0, 1) * math.pi)
    y = y_c + (PC_H - 0.0022) * np.sin(th) ** 0.90
    r[-1] = 0.0
    rm = np.linspace(0.0, PC_R - 0.0016, 26)
    ym = y_c + 0.0004 - 0.0026 * (rm / (PC_R - 0.0016)) ** 2.5
    return Perfil([
        ("miolo", np.stack([rm, ym], 1)),
        ("casca", bezier((PC_R - 0.0016, y_c - 0.0022), (PC_R, y_c - 0.0022), (PC_R, y_c), 10)),
        ("casca", np.stack([r, y], 1)),
    ])


def desloc_pao_cima(P0, N0, phi, s):
    r0 = np.hypot(P0[..., 0], P0[..., 2])
    radial = np.stack([np.cos(phi), np.zeros_like(phi), np.sin(phi)], -1)
    contorno = 0.0012 * fbm(R["pc_a"], anel(phi, 1.2, (2.7, 3.1, 0.9)), 2)
    miolo = s <= perfil_pc.regiao("miolo")[1] + 1e-9
    casca = (0.0006 * fbm(R["pc_b"], P0 * 20.0, 3) + 0.00015 * fbm(R["pc_c"], P0 * 120.0, 2))
    face = np.where(miolo, 0.00022 * fbm(R["pc_d"], P0 * 260.0, 2), casca)
    return N0 * face[..., None] + radial * (contorno * smoothstep(0.35 * PC_R, 0.95 * PC_R, r0))[..., None]


def gira(V, N, pivo, ax_deg, az_deg, desloc):
    ax, az = math.radians(ax_deg), math.radians(az_deg)
    Rx = np.array([[1, 0, 0], [0, math.cos(ax), -math.sin(ax)], [0, math.sin(ax), math.cos(ax)]])
    Rz = np.array([[math.cos(az), -math.sin(az), 0], [math.sin(az), math.cos(az), 0], [0, 0, 1]])
    Rm = Rz @ Rx
    return (V - pivo) @ Rm.T + pivo + np.asarray(desloc), N @ Rm.T


def ovaliza(V, N):
    V = V * OVAL
    N = N / OVAL
    return V, N / np.linalg.norm(N, axis=1, keepdims=True)


# ───────────────────────── texturas ─────────────────────────

def texels_torno(perfil, W, H, desloc=None):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    PHI, S = np.meshgrid(u * TAU, v, indexing="xy")  # (H, W): linha = v
    P, P0, N0 = torno(perfil, PHI, S, desloc)
    return PHI, S, P, P0, N0


def mapa_normal(alt, du_m, dv_m, fade=None, repete_u=True):
    """Altura (m) → mapa de normais no padrão do glTF (+X = u crescendo, +Y = para cima na imagem)."""
    du_m = np.maximum(np.asarray(du_m, float), 1e-6)
    if repete_u:
        gx = (np.roll(alt, -1, axis=1) - np.roll(alt, 1, axis=1)) / (2 * du_m)
    else:
        gx = np.gradient(alt, axis=1) / du_m
    gy = np.gradient(alt, axis=0) / dv_m  # linha cresce para baixo na imagem
    if fade is not None:
        gx, gy = gx * fade, gy * fade
    n = np.stack([-gx, gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def img(arr):
    return Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")


def rug_img(rug):
    rug = np.clip(rug, 0.04, 1.0)
    return img(np.stack([np.ones_like(rug), rug, np.zeros_like(rug)], -1))


def textura_pao_cima(perfil, y_c, W=1024, H=512):
    PHI, S, P, P0, N0 = texels_torno(perfil, W, H)
    s_m0, s_m1 = perfil.regiao("miolo")
    miolo = S <= s_m1
    r = np.hypot(P0[..., 0], P0[..., 2])
    t = np.clip((P0[..., 1] - y_c) / PC_H, 0, 1)
    n1 = fbm(R["tex_a"], P0 * 70.0, 4)
    n2 = fbm(R["tex_b"], P0 * 450.0, 3)
    casca = ramp(t, [(0.00, (0.94, 0.84, 0.62)), (0.05, (0.90, 0.74, 0.47)), (0.13, (0.80, 0.55, 0.28)),
                     (0.30, (0.66, 0.39, 0.16)), (0.58, (0.53, 0.29, 0.11)), (1.00, (0.47, 0.25, 0.09))])
    dourado = smoothstep(0.05, 0.5, n1) * smoothstep(0.08, 0.3, t) * 0.30
    casca = lerp(casca, np.array([0.76, 0.50, 0.22]), dourado[..., None])
    casca = casca * (1 + 0.16 * n1 + 0.04 * n2)[..., None]
    f1, _, sorteio = worley(P0 * 1100.0, 11)
    pinta = (sorteio < 0.08) & (f1 < 0.17)
    casca = np.where(pinta[..., None], casca * 0.74, casca)
    rug_casca = ramp(t, [(0, 0.72), (0.08, 0.60), (0.3, 0.49), (1, 0.45)]) + 0.04 * n2
    alt_casca = 0.00005 * n2 + 0.00003 * fbm(R["tex_c"], P0 * 1500.0, 2)
    # miolo tostado na chapa (virado para baixo)
    f1m, _, _ = worley(P0 * 2400.0, 12)
    poro = smoothstep(0.05, 0.38, f1m)
    tost = np.clip(0.55 + 0.35 * fbm(R["tex_d"], P0 * 120.0, 3), 0, 1)
    cor_m = lerp(np.array([0.95, 0.87, 0.66]), np.array([0.78, 0.53, 0.25]), tost[..., None]) * (0.72 + 0.28 * poro)[..., None]
    beira = smoothstep(0.955, 0.985, r / PC_R)
    cor_m = lerp(cor_m, np.array([0.62, 0.36, 0.14]), beira[..., None])
    cor = np.where(miolo[..., None], cor_m, casca)
    # sombra de contato
    ao = np.where(miolo, 0.45 + 0.30 * smoothstep(0.85, 1.0, r / PC_R), 0.80 + 0.20 * smoothstep(0.0, 0.12, t))
    cor = cor * ao[..., None]
    rug = np.where(miolo, 0.88, rug_casca)
    alt = np.where(miolo, 0.00035 * (poro - 0.5), alt_casca)
    du = TAU * np.maximum(r, 1e-4) / W
    fade = smoothstep(0.004, 0.018, r)  # sem relevo fino no polo do topo (evita a "estrela")
    nrm = mapa_normal(alt, du, perfil.comprimento / H, fade)
    return img(cor), rug_img(rug), img(nrm)


def textura_pao_baixo(perfil, W=1024, H=512):
    PHI, S, P, P0, N0 = texels_torno(perfil, W, H)
    s_m0, _ = perfil.regiao("miolo")
    miolo = S >= s_m0
    r = np.hypot(P0[..., 0], P0[..., 2])
    y = P0[..., 1]
    n1 = fbm(R["tex_a"], P0 * 70.0 + 5.0, 4)
    n2 = fbm(R["tex_b"], P0 * 450.0 + 3.0, 3)
    sola = (N0[..., 1] < -0.7)
    lado = ramp(y, [(0.0, (0.58, 0.36, 0.16)), (0.004, (0.70, 0.46, 0.22)), (0.009, (0.80, 0.57, 0.29)),
                    (0.014, (0.86, 0.66, 0.38)), (PB_H, (0.90, 0.74, 0.47))])
    casca = np.where(sola[..., None], np.array([0.60, 0.37, 0.16]), lado) * (1 + 0.18 * n1 + 0.05 * n2)[..., None]
    f1m, _, _ = worley(P0 * 2400.0, 13)
    poro = smoothstep(0.05, 0.38, f1m)
    tost = np.clip(0.5 + 0.35 * fbm(R["tex_d"], P0 * 120.0 + 7.0, 3), 0, 1)
    cor_m = lerp(np.array([0.95, 0.87, 0.66]), np.array([0.80, 0.56, 0.27]), tost[..., None]) * (0.72 + 0.28 * poro)[..., None]
    beira = smoothstep(0.975, 0.995, r / PB_R)
    cor_m = lerp(cor_m, np.array([0.86, 0.68, 0.42]), (beira * 0.7)[..., None])
    cor = np.where(miolo[..., None], cor_m, casca)
    ao = np.where(miolo, 0.62 + 0.25 * smoothstep(0.92, 1.0, r / PB_R), 1 - 0.26 * smoothstep(PB_H - 0.005, PB_H, y))
    cor = cor * ao[..., None]
    rug = np.where(miolo, 0.88, 0.66 + 0.05 * n2)
    alt = np.where(miolo, 0.00035 * (poro - 0.5), 0.00006 * n2)
    du = TAU * np.maximum(r, 1e-4) / W
    nrm = mapa_normal(alt, du, perfil.comprimento / H, smoothstep(0.002, 0.008, r))
    return img(cor), rug_img(rug), img(nrm)


def textura_carne(perfil, W=1024, H=512):
    PHI, S, P, P0, N0 = texels_torno(perfil, W, H)
    r = np.hypot(P0[..., 0], P0[..., 2])
    y = P0[..., 1]
    f1, f2, cel = worley(P0 * 650.0, 21)
    fenda = smoothstep(0.0, 0.12, f2 - f1)
    n1 = fbm(R["tex_c"], P0 * 160.0 + 1.0, 4)
    n2 = fbm(R["tex_e"], P0 * 60.0 + 2.0, 3)
    cor = np.array([0.36, 0.19, 0.09]) * ((0.80 + 0.35 * cel) * (0.62 + 0.38 * fenda))[..., None]
    escuro = smoothstep(0.05, 0.35, n1)
    cor = lerp(cor, cor * 0.52, (escuro * 0.7)[..., None])
    claro = smoothstep(0.15, 0.45, -n2)
    cor = lerp(cor, np.array([0.52, 0.31, 0.15]) * (0.85 + 0.3 * cel)[..., None], (claro * 0.55)[..., None])
    lateral = np.abs(N0[..., 1]) < 0.6
    cor = np.where(lateral[..., None], cor * np.array([0.97, 0.92, 0.88]), cor)
    ao = np.where(N0[..., 1] < -0.5, 0.5, np.where(N0[..., 1] > 0.5, 0.62,
                                                     0.55 + 0.45 * smoothstep(CARNE_Y0, CARNE_Y0 + 0.006, y)))
    cor = cor * ao[..., None]
    rug = 0.62 - 0.22 * smoothstep(0.55, 0.9, cel) * fenda + 0.05 * n1
    alt = 0.00045 * (fenda * 0.6 + 0.4 * cel) + 0.00015 * n1
    du = TAU * np.maximum(r, 1e-4) / W
    nrm = mapa_normal(alt, du, perfil.comprimento / H, smoothstep(0.002, 0.008, r))
    return img(cor), rug_img(rug), img(nrm)


def textura_maionese(perfil, W=512, H=128):
    PHI, S, P, P0, N0 = texels_torno(perfil, W, H, desloc_maionese)
    r = np.hypot(P[..., 0], P[..., 2])
    n1 = fbm(R["tex_a"], P0 * 200.0 + 9.0, 3)
    cor = np.array([0.96, 0.925, 0.80]) * (1 + 0.03 * n1)[..., None]
    f1, _, sorteio = worley(P0 * 1400.0, 31)
    erva = (sorteio < 0.012) & (f1 < 0.18)
    cor = np.where(erva[..., None], np.array([0.28, 0.40, 0.14]), cor)
    ao = np.where(N0[..., 1] > 0.7, 0.62, 0.80) + 0.20 * smoothstep(CARNE_R - 0.002, CARNE_R + 0.004, r)
    ao = np.minimum(ao, 1.0)
    cor = cor * ao[..., None]
    rug = 0.32 + 0.03 * n1
    alt = 0.00010 * n1
    du = TAU * np.maximum(r, 1e-4) / W
    nrm = mapa_normal(alt, du, perfil.comprimento / H, smoothstep(0.002, 0.008, r))
    return img(cor), rug_img(rug), img(nrm)


def textura_queijo(W=512, H=512):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    U, Vv = np.meshgrid(u, v, indexing="xy")
    xl, zl = (U - 0.5) * 2 * QJ_SPAN, (Vv - 0.5) * 2 * QJ_SPAN
    theta, rho = np.arctan2(zl, xl), np.hypot(xl, zl)
    e = 1 - rho / contorno_queijo(theta)  # 0 na beira, 1 no centro
    _, rnovo = queijo_local_para_mundo(xl, zl)
    q = np.stack([xl, zl, np.zeros_like(xl)], -1)
    n1 = fbm(R["tex_b"], q * 90.0 + 4.0, 3)
    cor = np.array([0.965, 0.61, 0.13]) * (1 + 0.05 * n1)[..., None]
    beira = 1 - smoothstep(0.0, 0.07, e)
    cor = lerp(cor, np.array([0.99, 0.74, 0.27]), (beira * 0.6)[..., None])
    sob_pao = smoothstep(PC_R + 0.001, PC_R - 0.004, rnovo)
    cor = cor * (1 - 0.45 * sob_pao)[..., None]
    rug = 0.52 + 0.06 * n1
    alt = 0.00010 * n1
    passo = 2 * QJ_SPAN / W
    nrm = mapa_normal(alt, passo, passo, repete_u=False)
    return img(cor), rug_img(rug), img(nrm)


# ───────────────────────── exportação ─────────────────────────

def jpeg(im, q=88, sub=2):
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q, subsampling=sub, optimize=True)
    return b.getvalue()


def escreve_glb(pecas, caminho):
    binario = bytearray()
    views, accessors, images, textures, materials, prims = [], [], [], [], [], []

    def view(dados, alvo=None):
        while len(binario) % 4:
            binario.append(0)
        off = len(binario)
        binario.extend(dados)
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(dados)}
        if alvo:
            bv["target"] = alvo
        views.append(bv)
        return len(views) - 1

    def accessor(arr, comp, tipo, alvo, minmax=False):
        a = {"bufferView": view(arr.tobytes(), alvo), "componentType": comp, "count": int(arr.shape[0]), "type": tipo}
        if minmax:
            a["min"] = arr.min(0).astype(float).tolist()
            a["max"] = arr.max(0).astype(float).tolist()
        accessors.append(a)
        return len(accessors) - 1

    def textura(dados, sampler):
        images.append({"bufferView": view(dados), "mimeType": "image/jpeg"})
        textures.append({"sampler": sampler, "source": len(images) - 1})
        return len(textures) - 1

    samplers = [
        {"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 33071},  # volta inteira (torno)
        {"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071},  # fatia plana
    ]
    for p in pecas:
        V = p["V"].astype(np.float32)
        N = p["N"].astype(np.float32)
        UV = p["UV"].astype(np.float32)
        T = p["T"].astype(np.uint16 if len(V) < 65536 else np.uint32)
        attrs = {"POSITION": accessor(V, 5126, "VEC3", 34962, True),
                 "NORMAL": accessor(N, 5126, "VEC3", 34962),
                 "TEXCOORD_0": accessor(UV, 5126, "VEC2", 34962)}
        ind = accessor(T.reshape(-1), 5123 if T.dtype == np.uint16 else 5125, "SCALAR", 34963)
        amostra = 1 if p["plano"] else 0
        materials.append({
            "name": p["nome"],
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": textura(p["cor_jpg"], amostra)},
                "metallicFactor": 0.0, "roughnessFactor": 1.0,
                "metallicRoughnessTexture": {"index": textura(p["rug_jpg"], amostra)},
            },
            "normalTexture": {"index": textura(p["nrm_jpg"], amostra), "scale": 1.0},
        })
        prims.append({"attributes": attrs, "indices": ind, "material": len(materials) - 1, "mode": 4})
    gltf = {
        "asset": {"version": "2.0", "generator": "Mamadi cardápio · scripts/gera-burger-3d.py"},
        "scene": 0, "scenes": [{"name": "Mamadi Original", "nodes": [0]}],
        "nodes": [{"name": "MamadiOriginal", "mesh": 0}],
        "meshes": [{"name": "MamadiOriginal", "primitives": prims}],
        "materials": materials, "textures": textures, "images": images, "samplers": samplers,
        "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": 0}],
    }
    while len(binario) % 4:
        binario.append(0)
    gltf["buffers"][0]["byteLength"] = len(binario)
    js = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(caminho, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(binario), 0x004E4942))
        f.write(binario)


def confere_usdz(caminho):
    """Roda os validadores do USD (pacote USDZ, materiais, geometria) e separa erros de avisos."""
    from pxr import Usd, UsdValidation

    registro = UsdValidation.ValidationRegistry()
    validadores = [v for v in registro.GetOrLoadAllValidators()
                   if not v.GetMetadata().name.startswith(("usdPhysics", "usdSkel", "usdLux", "usdMedia"))]
    stage = Usd.Stage.Open(caminho)
    erros, avisos = [], []
    for e in UsdValidation.ValidationContext(validadores).Validate(stage):
        nome = e.GetValidator().GetMetadata().name if e.GetValidator() else "?"
        msg = f"{nome}: {e.GetMessage()}"
        (erros if e.GetType() == UsdValidation.ValidationErrorType.Error else avisos).append(msg)
    return erros, [], avisos


def escreve_usdz(pecas, caminho):
    from pxr import Gf, Kind, Sdf, Usd, UsdGeom, UsdShade, UsdUtils, Vt

    tmp = tempfile.mkdtemp(prefix="usdz-")
    try:
        camada = os.path.join(tmp, NOME + ".usdc")
        stage = Usd.Stage.CreateNew(camada)
        UsdGeom.SetStageUpAxis(stage, UsdGeom.Tokens.y)
        UsdGeom.SetStageMetersPerUnit(stage, 1.0)
        raiz = UsdGeom.Xform.Define(stage, "/MamadiOriginal")
        stage.SetDefaultPrim(raiz.GetPrim())
        Usd.ModelAPI(raiz.GetPrim()).SetKind(Kind.Tokens.component)
        UsdGeom.Scope.Define(stage, "/MamadiOriginal/Geom")
        UsdGeom.Scope.Define(stage, "/MamadiOriginal/Materiais")
        for p in pecas:
            nome = p["nome"]
            V = np.ascontiguousarray(p["V"], np.float32)
            N = np.ascontiguousarray(p["N"], np.float32)
            st = np.ascontiguousarray(np.stack([p["UV"][:, 0], 1.0 - p["UV"][:, 1]], 1), np.float32)
            T = np.ascontiguousarray(p["T"], np.int32)
            malha = UsdGeom.Mesh.Define(stage, f"/MamadiOriginal/Geom/{nome}")
            malha.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(V))
            malha.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(T), 3, np.int32)))
            malha.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(T.reshape(-1)))
            malha.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(N))
            malha.SetNormalsInterpolation(UsdGeom.Tokens.vertex)
            malha.CreateSubdivisionSchemeAttr(UsdGeom.Tokens.none)
            malha.CreateExtentAttr(Vt.Vec3fArray([Gf.Vec3f(*V.min(0).tolist()), Gf.Vec3f(*V.max(0).tolist())]))
            pv = UsdGeom.PrimvarsAPI(malha).CreatePrimvar("st", Sdf.ValueTypeNames.TexCoord2fArray, UsdGeom.Tokens.vertex)
            pv.Set(Vt.Vec2fArray.FromNumpy(st))

            mp = f"/MamadiOriginal/Materiais/{nome}"
            mat = UsdShade.Material.Define(stage, mp)
            pbr = UsdShade.Shader.Define(stage, mp + "/PBR")
            pbr.CreateIdAttr("UsdPreviewSurface")
            pbr.CreateInput("metallic", Sdf.ValueTypeNames.Float).Set(0.0)
            pbr.CreateInput("useSpecularWorkflow", Sdf.ValueTypeNames.Int).Set(0)
            leitor = UsdShade.Shader.Define(stage, mp + "/uv")
            leitor.CreateIdAttr("UsdPrimvarReader_float2")
            leitor.CreateInput("varname", Sdf.ValueTypeNames.String).Set("st")
            leitor.CreateOutput("result", Sdf.ValueTypeNames.Float2)
            wrap_s = "clamp" if p["plano"] else "repeat"

            def tex(sufixo, dados, espaco):
                arq = f"{nome}_{sufixo}.jpg"
                with open(os.path.join(tmp, arq), "wb") as f:
                    f.write(dados)
                t = UsdShade.Shader.Define(stage, f"{mp}/{sufixo}")
                t.CreateIdAttr("UsdUVTexture")
                t.CreateInput("file", Sdf.ValueTypeNames.Asset).Set(arq)
                t.CreateInput("st", Sdf.ValueTypeNames.Float2).ConnectToSource(leitor.ConnectableAPI(), "result")
                t.CreateInput("wrapS", Sdf.ValueTypeNames.Token).Set(wrap_s)
                t.CreateInput("wrapT", Sdf.ValueTypeNames.Token).Set("clamp")
                t.CreateInput("sourceColorSpace", Sdf.ValueTypeNames.Token).Set(espaco)
                return t

            cor = tex("cor", p["cor_jpg"], "sRGB")
            cor.CreateOutput("rgb", Sdf.ValueTypeNames.Float3)
            pbr.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f).ConnectToSource(cor.ConnectableAPI(), "rgb")
            rug = tex("rugosidade", p["rug_jpg"], "raw")
            rug.CreateOutput("g", Sdf.ValueTypeNames.Float)
            pbr.CreateInput("roughness", Sdf.ValueTypeNames.Float).ConnectToSource(rug.ConnectableAPI(), "g")
            nrm = tex("normal", p["nrm_jpg"], "raw")
            nrm.CreateInput("scale", Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(2, 2, 2, 1))
            nrm.CreateInput("bias", Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(-1, -1, -1, 0))
            nrm.CreateOutput("rgb", Sdf.ValueTypeNames.Float3)
            pbr.CreateInput("normal", Sdf.ValueTypeNames.Normal3f).ConnectToSource(nrm.ConnectableAPI(), "rgb")
            mat.CreateSurfaceOutput().ConnectToSource(pbr.ConnectableAPI(), "surface")
            UsdShade.MaterialBindingAPI.Apply(malha.GetPrim())
            UsdShade.MaterialBindingAPI(malha.GetPrim()).Bind(mat)
        stage.GetRootLayer().Save()
        if os.path.exists(caminho):
            os.remove(caminho)
        ok = UsdUtils.CreateNewARKitUsdzPackage(Sdf.AssetPath(camada), caminho)
        if not ok:
            raise RuntimeError("não consegui empacotar o USDZ")
        return confere_usdz(caminho)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# ───────────────────────── montagem ─────────────────────────

def principal():
    global perfil_pb, perfil_pc
    os.makedirs(SAIDA, exist_ok=True)
    pecas = []

    def adiciona(nome, malha, texturas, plano=False):
        V, N, UV, T = malha
        if volume(V, T) < 0:  # garante triângulos virados para fora
            T, N = T[:, ::-1].copy(), -N
        c, r, n = texturas
        pecas.append({"nome": nome, "V": V, "N": N, "UV": UV, "T": T, "plano": plano,
                      "cor_jpg": jpeg(c, 88), "rug_jpg": jpeg(r.resize((r.width // 2, r.height // 2), Image.LANCZOS), 85),
                      "nrm_jpg": jpeg(n, 86, 0)})
        print(f"  {nome:<14} {len(V):>6} vértices  {len(T):>6} triângulos  volume {abs(volume(V, T)) * 1e6:6.1f} cm³")

    print("Mamadi Original · gerando o modelo 3D")
    perfil_pb = perfil_pao_baixo()
    V, N, UV, T = peca_torno(perfil_pb, 144, 40, desloc_pao_baixo)
    V, N = ovaliza(V, N)
    adiciona("PaoDeBaixo", (V, N, UV, T), textura_pao_baixo(perfil_pb))

    perfil_m = perfil_maionese()
    adiciona("Maionese", peca_torno(perfil_m, 144, 16, desloc_maionese), textura_maionese(perfil_m))

    perfil_c = perfil_carne()
    adiciona("Carne", peca_torno(perfil_c, 192, 56, desloc_carne), textura_carne(perfil_c))

    Vq, Nq, UVq, Tq = queijo_malha()
    adiciona("Cheddar", (Vq, Nq, UVq, Tq), textura_queijo(), plano=True)

    r_q = np.hypot(Vq[:, 0], Vq[:, 2])
    y_c = float(Vq[r_q < 0.040, 1].max()) + 0.0003
    perfil_pc = perfil_pao_cima(y_c)
    V, N, UV, T = peca_torno(perfil_pc, 144, 64, desloc_pao_cima)
    V, N = ovaliza(V, N)
    V, N = gira(V, N, np.array([0.0, y_c, 0.0]), 0.8, -0.5, (0.0010, 0.0, -0.0008))
    adiciona("PaoDeCima", (V, N, UV, T), textura_pao_cima(perfil_pc, y_c))

    todos = np.concatenate([p["V"] for p in pecas])
    mn, mx = todos.min(0), todos.max(0)
    print(f"  tamanho: {(mx[0] - mn[0]) * 100:.1f} × {(mx[2] - mn[2]) * 100:.1f} cm, {(mx[1] - mn[1]) * 100:.1f} cm de altura")

    glb = os.path.join(SAIDA, NOME + ".glb")
    escreve_glb(pecas, glb)
    print(f"  {os.path.relpath(glb, RAIZ)}  {os.path.getsize(glb) / 1024:.0f} KB")
    usdz = os.path.join(SAIDA, NOME + ".usdz")
    erros, falhas, avisos = escreve_usdz(pecas, usdz)
    print(f"  {os.path.relpath(usdz, RAIZ)}  {os.path.getsize(usdz) / 1024:.0f} KB")
    for m in avisos:
        print("  aviso USDZ:", m)
    if erros or falhas:
        for m in list(erros) + list(falhas):
            print("  ERRO USDZ:", m)
        sys.exit(1)
    print("  USDZ conferido (validadores do USD para pacote, materiais e geometria): ok")


perfil_pb = perfil_pc = None

if __name__ == "__main__":
    principal()
