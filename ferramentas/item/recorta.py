"""Recorta a comida do fundo: a foto e um a cada `passo` quadros do vídeo (os outros acompanham pelo movimento, em video.py).
uso: recorta.py pasta passo parte/partes"""
import glob, os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('HF_HOME', os.path.join(AQUI, '..', '.trabalho', 'hf'))
import numpy as np, torch
from PIL import Image
from transformers import AutoModelForImageSegmentation

MODELO, VERSAO = 'ZhengPeng7/BiRefNet', 'ee8863f3d5a45cee9a24359528309b5b8b8ced06'
pasta, passo, parte = sys.argv[1], int(sys.argv[2]), sys.argv[3]
k, n = map(int, parte.split('/'))
torch.set_num_threads(max(1, (os.cpu_count() or 2) // n))
fila = [f for f in (['foto'] if os.path.exists(pasta + '/foto.jpg') else [])]
quadros = [os.path.basename(f)[:-4] for f in sorted(glob.glob(pasta + '/f/*.png'))]
fila += [q for i, q in enumerate(quadros) if i % passo == 0 or i == len(quadros) - 1]
fila = [q for q in fila[k::n] if not os.path.exists(f'{pasta}/mk/{q}.png')]
if fila:
    try: m = AutoModelForImageSegmentation.from_pretrained(MODELO, revision=VERSAO, trust_remote_code=True, dtype=torch.float32, local_files_only=True)
    except OSError: m = AutoModelForImageSegmentation.from_pretrained(MODELO, revision=VERSAO, trust_remote_code=True, dtype=torch.float32)       # primeira vez: baixa (uns 450 MB)
    m = m.eval()
    media, desvio = torch.tensor([.485, .456, .406]).view(3, 1, 1), torch.tensor([.229, .224, .225]).view(3, 1, 1)
for q in fila:
    t = time.time()
    im = Image.open(pasta + ('/foto.jpg' if q == 'foto' else f'/f/{q}.png')).convert('RGB')
    x = torch.from_numpy(np.array(im.resize((1024, 1024), Image.BILINEAR))).permute(2, 0, 1).float() / 255
    with torch.no_grad(): p = m(((x - media) / desvio)[None])[-1].float().sigmoid()[0, 0].numpy()
    Image.fromarray((p * 255).astype('uint8')).resize(im.size, Image.LANCZOS).save(f'{pasta}/mk/{q}.png')
    print('recorte', q, f'{time.time() - t:.0f} s', flush=True)
