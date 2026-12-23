"""Do vídeo enviado aos dois do site: a câmera entra e volta com freio nas pontas, sem emenda.
move() cria os quadros da ida (v/) e o recorte de cada um (vm/); ficha() e em_pe() gravam os arquivos.
uso para gravar em paralelo: video.py ficha|em_pe pasta saida.mp4 [oy nh]"""
import glob, math, os, subprocess, sys
import cv2, numpy as np
from imagem import FH, FW, H, W, camada, cena

FPS = 30
LS, AS = 864, 1536                  # cena em pé
B0, B1 = 608, 1152                  # altura em que a comida pode passar na frente do nome
FAIXA = [round(B0 / AS, 5), B1 / AS]
cv2.setNumThreads(2)


def quadros(video, pasta):
    """tira os quadros do vídeo no tamanho de trabalho; vídeo comprido entra com um quadro sim, outro não"""
    n = int(subprocess.check_output(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', video]).decode().strip().strip(','))
    salto = max(1, math.ceil(n / 130))
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', f"select='not(mod(n,{salto}))',scale={FW}:{FH}:force_original_aspect_ratio=increase:flags=lanczos,crop={FW}:{FH}", '-fps_mode', 'passthrough', '-start_number', '0', pasta + '/f/%03d.png'])
    return len(glob.glob(pasta + '/f/*.png'))


def ate_onde(mov, mk, limite=.30):
    """último quadro da ida: o mais longe que a câmera vai sem cortar a comida nas laterais"""
    toca = {k: float((m[:, :3] > .5).any(1).mean() + (m[:, -3:] > .5).any(1).mean()) for k, m in mk.items()}
    limite, fim = max(limite, toca[0] + .1), 0
    for k in sorted(toca):
        if k and toca[k] > limite + .005 and mov[k] > mov[-1] * .2: break
        if mov[k] >= mov[fim]: fim = k
    return fim


def move(pasta, fim=None, seg=None):
    q = [cv2.imread(f) for f in sorted(glob.glob(pasta + '/f/*.png'))]
    h, w = q[0].shape[:2]
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    puxa = lambda im, f, a, i=cv2.INTER_CUBIC: cv2.remap(im, X + f[..., 0] * a, Y + f[..., 1] * a, i, borderMode=cv2.BORDER_REPLICATE)
    mk = {int(os.path.basename(f)[:-4]): cv2.imread(f, 0).astype(np.float32) / 255 for f in glob.glob(pasta + '/mk/*.png') if os.path.basename(f)[0].isdigit()}
    g = [cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in q]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    fluxo = lambda a, b: cv2.GaussianBlur(dis.calc(a, b, None), (0, 0), 2.5)
    ida = [fluxo(g[k], g[k + 1]) for k in range(len(q) - 1)]
    longe, mov = np.zeros((h, w, 2), np.float32), [0.]                                     # quanto a cena já andou desde o começo
    for f in ida:
        longe = longe + puxa(f, longe, 1, cv2.INTER_LINEAR)
        mov.append(float(np.hypot(longe[..., 0], longe[..., 1]).mean()) / w)
    fim = fim or ate_onde(mov, mk)
    seg = seg or min(4.4, max(3.6, 3.7 + mov[fim] * 1.4))
    print(f'vídeo: {len(q)} quadros, a ida vai até o {fim} e dura {seg:.1f} s')
    q, ida, volta = q[:fim + 1], ida[:fim], [fluxo(g[k + 1], g[k]) for k in range(fim)]
    ch, M = sorted(k for k in mk), []
    for k in range(fim + 1):                                                               # recorte de cada quadro: parte dos recortados e acompanha o movimento
        a, b = max(c for c in ch if c <= k), min(c for c in ch if c >= k)
        m = mk[a]
        for j in range(a, k): m = puxa(m, volta[j], 1)
        if b > k:
            n = mk[b]
            for j in range(min(b, fim) - 1, k - 1, -1): n = puxa(n, ida[j], 1)
            m = m * (b - k) / (b - a) + n * (k - a) / (b - a)
        M.append(np.clip(m, 0, 1))
    passo = np.concatenate([[0], np.cumsum([float(np.hypot(f[..., 0], f[..., 1]).mean()) for f in ida])])
    N = round(seg * FPS)
    for s in ('v', 'vm'):
        os.makedirs(f'{pasta}/{s}', exist_ok=True)
        for f in glob.glob(f'{pasta}/{s}/*.png'): os.remove(f)
    for i in range(N + 1):                                                                 # velocidade igual o tempo todo, com freio nas pontas
        u = float(np.interp(passo[-1] * (1 - math.cos(math.pi * i / N)) / 2, passo, np.arange(fim + 1)))
        k = min(fim - 1, int(u))
        a = u - k
        if a < 1e-4: im, m = q[k], M[k]
        else:
            im = np.clip((1 - a) * puxa(q[k], ida[k], -a).astype(np.float32) + a * puxa(q[k + 1], volta[k], a - 1), 0, 255).astype(np.uint8)
            m = (1 - a) * puxa(M[k], ida[k], -a) + a * puxa(M[k + 1], volta[k], a - 1)
        cv2.imwrite(f'{pasta}/v/{i:03d}.png', im, [cv2.IMWRITE_PNG_COMPRESSION, 1])
        cv2.imwrite(f'{pasta}/vm/{i:03d}.png', (np.clip(m, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])


def caminho(pasta, oy, nh):
    """por onde a comida passa durante o vídeo, no quadro do story: é o que o nome precisa respeitar"""
    ms, U = sorted(glob.glob(pasta + '/vm/*.png')), 0
    for f in ms[::max(1, len(ms) // 6)] + ms[-1:]:
        U = np.maximum(U, camada(cv2.resize(cv2.imread(f, 0), (W, nh), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, oy, H))
    return U


def grava(arq, w, h, fs, crf):
    os.makedirs(os.path.dirname(arq), exist_ok=True)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-an',
                          '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-x264-params', 'aq-mode=3:keyint=300',
                          '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
                          '-threads', '2', '-movflags', '+faststart', arq], stdin=subprocess.PIPE)
    n = 0
    for q in fs: p.stdin.write(q.tobytes()); n += 1
    p.stdin.close()
    if p.wait(): raise SystemExit('o ffmpeg não gravou ' + arq)
    print(os.path.basename(os.path.dirname(arq)) + '/' + os.path.basename(arq), f'{w}x{h}', f'{n / FPS:.1f} s', os.path.getsize(arq) // 1024, 'KB', flush=True)


vaivem = lambda N: list(range(N + 1)) + list(range(N - 1, 0, -1))


def ficha(pasta, arq, crf=27):
    T = [cv2.imread(f) for f in sorted(glob.glob(pasta + '/v/*.png'))]
    grava(arq, FW, FH, (T[i] for i in vaivem(len(T) - 1)), crf)


def em_pe(pasta, arq, oy, nh, crf=28):
    """cena 9:16 e, embaixo dela, a faixa do recorte em preto e branco com metade da altura (js/filme.ts monta as duas)"""
    fs, ms = (sorted(glob.glob(f'{pasta}/{s}/*.png')) for s in ('v', 'vm'))
    oy, nh, B = round(oy * LS / W), round(nh * LS / W), B1 - B0
    some = np.clip((np.arange(B)[::-1] + .5) / (B * .16), 0, 1)[:, None]                   # o recorte se desfaz no pé da faixa, onde não há mais nome
    some = some * some * (3 - 2 * some)

    def quadro(i):
        c = np.clip(cena(cv2.resize(cv2.imread(fs[i]), (LS, nh), interpolation=cv2.INTER_LANCZOS4), oy, AS), 0, 255).astype(np.uint8)
        m = camada(cv2.resize(cv2.imread(ms[i], 0), (LS, nh), interpolation=cv2.INTER_AREA).astype(np.float32), oy, AS)[B0:B1] * some
        m = np.clip(cv2.resize(m, (LS, B // 2), interpolation=cv2.INTER_AREA), 0, 255).astype(np.uint8)
        return np.vstack([c, np.repeat(m[..., None], 3, 2)])
    Q = [quadro(i) for i in range(len(fs))]
    grava(arq, LS, AS + B // 2, (Q[i] for i in vaivem(len(Q) - 1)), crf)


if __name__ == '__main__':
    {'ficha': ficha, 'em_pe': em_pe}[sys.argv[1]](*sys.argv[2:4], *map(int, sys.argv[4:]))
