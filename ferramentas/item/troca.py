"""Troca a foto e o vídeo de um item no site inteiro: lista, ficha, story, destaque e miniaturas. Se vier o preço, troca também.
O modelo 3D é feito à parte, em ferramentas/3d."""
import argparse, glob, hashlib, json, os, re, shutil, socket, subprocess, sys, time
import cv2, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(AQUI + '/../..')
sys.path.insert(0, AQUI)
import imagem, video
PORTA = 4197

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument('item', help='id do item em src/dados/cardapio.ts')
p.add_argument('--foto'); p.add_argument('--video')
p.add_argument('--preco', help='em reais: 30 ou 29,90')
p.add_argument('--fim', type=int, help='último quadro do vídeo que entra (o normal é achar sozinho)')
p.add_argument('--seg', type=float, help='duração da ida da câmera, em segundos')
p.add_argument('--nome', type=float, help='altura do nome no story, de 0 a 1')
p.add_argument('--chao', type=float, help='altura da base do prato no story, de 0 a 1')
p.add_argument('--mini', help='recorte da miniatura na foto: esquerda,cima,direita,baixo em pontos')
a = p.parse_args()
if not a.foto and not a.video: p.error('mande --foto, --video ou os dois')
t0 = time.time()
diz = lambda *x: print(f'[{time.time() - t0:4.0f} s]', *x, flush=True)

# ——— o item no cardápio ———
CARD = RAIZ + '/src/dados/cardapio.ts'
texto = open(CARD, encoding='utf8').read()
achou = re.search(r'^  \{ id: "%s",.*$' % re.escape(a.item), texto, re.M)
if not achou: p.error(f'não achei o item {a.item} em src/dados/cardapio.ts')
linha = achou[0]
nome, foto = re.search(r'nome: "([^"]+)"', linha)[1], re.search(r'foto: "([^"]+)"', linha)[1]
divide = [x for x in re.findall(r'^  \{ id: "([^"]+)",.*foto: "%s"' % re.escape(foto), texto, re.M) if x != a.item]
if divide:                                             # a foto antiga é de mais de um item: este passa a ter a dele
    diz(f'a foto {foto} continua valendo para: {", ".join(divide)}')
    ra = '' if ' ra: ' in linha else f', ra: "{foto}"'   # o 3D continua o mesmo até este item ganhar o dele (modelo.sh tira isto)
    linha, foto = linha.replace(f'foto: "{foto}"', f'foto: "{a.item}"{ra}'), a.item
filme = bool(a.video)
linha = linha.replace(', video: true', '')
if filme: linha = linha.replace(f'foto: "{foto}"', f'foto: "{foto}", video: true')
if a.preco:
    if 'variantes:' in linha: diz('AVISO: item com tamanhos. Troque o preço de cada um à mão em src/dados/cardapio.ts.')
    else: linha = re.sub(r'preco: R\([^)]*\)', f'preco: R({a.preco.replace(",", ".")})', linha).replace(', confirmar: true', '')

# ——— pasta de trabalho: se o material é o mesmo, aproveita os recortes ———
pasta = f'{RAIZ}/ferramentas/.trabalho/{foto}'
marca = {k: hashlib.sha1(open(v, 'rb').read()).hexdigest() for k, v in (('foto', a.foto), ('video', a.video)) if v}
if not os.path.exists(pasta + '/material.json') or json.load(open(pasta + '/material.json')) != marca:
    shutil.rmtree(pasta, ignore_errors=True)
    for s in ('f', 'mk'): os.makedirs(f'{pasta}/{s}')
    n = video.quadros(a.video, pasta) if a.video else 0
    if a.foto:
        im = cv2.imread(a.foto)
        h, w = im.shape[:2]
        if abs(w / h - .8) > .01:                      # tudo no site é 4:5
            c, l = (h, round(h * .8)) if w / h > .8 else (round(w / .8), w)
            diz(f'AVISO: a foto não é 4:5, cortei de {w} x {h} para {l} x {c}')
            im = im[(h - c) // 2:(h - c) // 2 + c, (w - l) // 2:(w - l) // 2 + l]
        cv2.imwrite(pasta + '/foto.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 97])
    else: cv2.imwrite(pasta + '/foto.jpg', cv2.resize(cv2.imread(pasta + '/f/000.png'), (1408, 1760), interpolation=cv2.INTER_LANCZOS4), [cv2.IMWRITE_JPEG_QUALITY, 97])
    json.dump(marca, open(pasta + '/material.json', 'w'))
n = len(glob.glob(pasta + '/f/*.png'))
passo = max(4, -(-n // 16))
diz(f'{nome}: ' + ('foto e vídeo' if a.foto and filme else 'vídeo' if filme else 'foto') + '. Recortando a comida do fundo…')
partes = 2 if n else 1
for x in [subprocess.Popen([sys.executable, AQUI + '/recorta.py', pasta, str(passo), f'{k}/{partes}']) for k in range(partes)]:
    if x.wait(): raise SystemExit('o recorte falhou')

# ——— fotos ———
pub = RAIZ + '/public'
imagem.capa(pasta)
imagem.fotos(pasta, pub, foto, nome, filme, a.chao, [float(v) for v in a.mini.split(',')] if a.mini else None)
diz('fotos prontas')
if filme:
    _, oy, _, nh = imagem.encaixe(cv2.imread(pasta + '/capa-m.png', 0).astype(np.float32) / 255, nome, True, a.chao)
    video.move(pasta, a.fim, a.seg)
    imagem.grava_recorte(video.caminho(pasta, oy, nh), pasta + '/comida.webp', lossless=True)
    diz('quadros prontos, gravando os vídeos…')
    grava = [subprocess.Popen([sys.executable, AQUI + '/video.py', *x]) for x in (('ficha', pasta, f'{pub}/videos/{foto}.mp4'), ('em_pe', pasta, f'{pub}/stories/v/{foto}.mp4', str(oy), str(nh)))]
    if any([x.wait() for x in grava]): raise SystemExit('a gravação do vídeo falhou')

for f in (f'{pub}/videos/{foto}.mp4', f'{pub}/stories/v/{foto}.mp4'):
    if not filme and os.path.exists(f): os.remove(f); diz('AVISO: veio só a foto; o vídeo antigo do item saiu do site')

# ——— cardápio, versões e altura do nome ———
open(CARD, 'w', encoding='utf8').write(texto.replace(achou[0], linha))
V, Q = RAIZ + '/src/dados/versoes.json', RAIZ + '/src/dados/quadros.json'
versoes, medidas = json.load(open(V)), json.load(open(Q))
if json.load(open(pasta + '/versao.json')) != marca if os.path.exists(pasta + '/versao.json') else True:       # material novo: endereço novo
    velho = subprocess.run(['git', '-C', RAIZ, 'cat-file', '-e', f'HEAD:public/fotos/{foto}.webp'], capture_output=True).returncode == 0
    if velho or foto in versoes: versoes[foto] = versoes.get(foto, 1) + 1
    json.dump(marca, open(pasta + '/versao.json', 'w'))
json.dump(dict(sorted(versoes.items())), open(V, 'w'), indent=2); open(V, 'a').write('\n')


def mede(altura):
    medidas[foto] = {'nome': altura, **({'faixa': video.FAIXA} if filme else {})}
    json.dump(dict(sorted(medidas.items())), open(Q, 'w'), separators=(',', ':'))


mede(a.nome or medidas.get(foto, {}).get('nome', .45))
roda = lambda *c: subprocess.run(c, cwd=RAIZ, capture_output=True, text=True)
r = roda('npm', 'run', 'build')
if r.returncode: raise SystemExit(r.stdout[-1500:] + r.stderr[-1500:])
if not a.nome:
    site = subprocess.Popen(['npx', 'vite', 'preview', '--port', str(PORTA), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        for _ in range(60):                            # espera o site de teste subir
            time.sleep(.5)
            with socket.socket() as c:
                if c.connect_ex(('127.0.0.1', PORTA)) == 0: break
        r = roda('node', AQUI + '/nome.cjs', f'http://127.0.0.1:{PORTA}', a.item, pasta + '/comida.webp', '.12' if filme else '.28')
        if r.returncode: raise SystemExit(r.stderr)
    finally: os.killpg(site.pid, 15)
    mede(float(r.stdout))
    diz('altura do nome no story:', float(r.stdout))
    roda('npm', 'run', 'build')
r = roda('npm', 'test')
diz('testes:', ' '.join(re.findall(r'^# (?:pass|fail) \d+', r.stdout, re.M)))
if r.returncode: print(r.stdout[-3000:])
diz(f'pronto. Versão {versoes.get(foto, 1)} dos arquivos. Falta olhar: ferramentas/confere')
