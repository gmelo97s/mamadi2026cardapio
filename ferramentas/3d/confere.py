# confere cada par GLB/USDZ: pacote do iPhone sem compressão e alinhado, texturas presentes e achadas, limites do Scene Viewer
import glob, json, os, struct, sys, zipfile
from pxr import Usd, UsdGeom, UsdShade, Sdf, Ar
P = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../../public/3d') + '/'
ruins, linhas = [], []
OKEXT = {'KHR_materials_unlit', 'KHR_texture_transform', 'KHR_materials_pbrSpecularGlossiness'}
for g in sorted(glob.glob(P + '*.glb')):
    n = os.path.basename(g)[:-4]; e = []
    b = open(g, 'rb').read()
    if b[:4] != b'glTF' or struct.unpack('<I', b[8:12])[0] != len(b): e.append('cabeçalho do glb')
    j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]])
    tri = sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'])
    mats = len(j.get('materials', []))
    ext = set(j.get('extensionsUsed', []))
    if tri > 100000: e.append(f'{tri} triângulos')
    if mats > 10: e.append(f'{mats} materiais')
    if ext - OKEXT: e.append(f'extensões {ext - OKEXT}')
    if any('TEXCOORD_1' in p['attributes'] for m in j['meshes'] for p in m['primitives']): e.append('2 UV')
    if len(b) > 10e6: e.append('glb pesado')
    pos = [j['accessors'][p['attributes']['POSITION']] for m in j['meshes'] for p in m['primitives']]
    u = P + n + '.usdz'
    if not os.path.exists(u): ruins.append((n, ['sem usdz'])); continue
    z = zipfile.ZipFile(u); inf = z.infolist()
    if not inf[0].filename.endswith('.usdc'): e.append('primeiro arquivo não é usdc')
    bruto = open(u, 'rb').read()
    for i in inf:
        if i.compress_type: e.append('comprimido ' + i.filename)
        a, c = struct.unpack('<HH', bruto[i.header_offset + 26:i.header_offset + 30])
        if (i.header_offset + 30 + a + c) % 64: e.append('desalinhado ' + i.filename)
    nomes = {i.filename for i in inf}
    st = Usd.Stage.Open(u); tex = 0
    for p in st.Traverse():
        s = UsdShade.Shader(p)
        if not s or s.GetIdAttr().Get() != 'UsdUVTexture': continue
        v = s.GetInput('file').Get(); tex += 1
        if not v.resolvedPath: e.append('textura perdida ' + v.path)
        elif v.path not in nomes and v.path.lstrip('./') not in nomes: e.append('textura fora do pacote ' + v.path)
    if UsdGeom.GetStageMetersPerUnit(st) != 1 or UsdGeom.GetStageUpAxis(st) != 'Y': e.append('unidade/eixo')
    cx = UsdGeom.BBoxCache(0, ['default']).ComputeWorldBound(st.GetPseudoRoot()).ComputeAlignedRange()
    t = cx.GetSize(); mn = cx.GetMin()
    if abs(mn[1]) > 0.003: e.append(f'não assenta na mesa: {mn[1] * 1000:.1f} mm')
    if abs(cx.GetMidpoint()[0]) > 0.03 or abs(cx.GetMidpoint()[2]) > 0.03: e.append('fora do centro')
    kb = os.path.getsize(u) // 1024
    if kb > 2300: e.append(f'usdz {kb} KB')
    linhas.append((n, tri, mats, tex, len(b) // 1024, kb, f'{t[0] * 100:.1f}x{t[2] * 100:.1f}x{t[1] * 100:.1f} cm'))
    if e: ruins.append((n, e))
for l in linhas: print('%-28s %6d tri %2d mat %2d tex %5d KB %5d KB  %s' % l)
print(len(linhas), 'pares;', 'maior tri', max(l[1] for l in linhas), '; maior glb', max(l[4] for l in linhas), 'KB; maior usdz', max(l[5] for l in linhas), 'KB; ruins', len(ruins))
for r in ruins: print('RUIM', *r)
