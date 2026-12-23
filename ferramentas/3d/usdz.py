# converte os GLB em USDZ para o Quick Look do iPhone (UsdPreviewSurface, texturas JPEG)
import json, struct, sys, os, shutil, tempfile
import numpy as np
from pxr import Usd, UsdGeom, UsdShade, UsdUtils, Sdf, Gf, Vt

CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def le(arq):
    b = open(arq, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    return j, b[20 + n + 8:]


def acesso(j, bin_, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    k = NC[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(bin_, CT[a['componentType']], a['count'] * k, o).reshape(-1, k) if k > 1 else np.frombuffer(bin_, CT[a['componentType']], a['count'], o)


def faz(glb, saida):
    j, bin_ = le(glb)
    tmp = tempfile.mkdtemp()
    nome = os.path.basename(glb)[:-4].replace('-', '_')
    est = Usd.Stage.CreateNew(f'{tmp}/{nome}.usdc')
    UsdGeom.SetStageUpAxis(est, UsdGeom.Tokens.y)
    UsdGeom.SetStageMetersPerUnit(est, 1.0)
    raiz = UsdGeom.Xform.Define(est, f'/{nome}')
    est.SetDefaultPrim(raiz.GetPrim())
    Usd.ModelAPI(raiz).SetKind('component')
    imgs = {}
    for i, im in enumerate(j.get('images', [])):
        v = j['bufferViews'][im['bufferView']]
        o = v.get('byteOffset', 0)
        ext = 'jpg' if im['mimeType'] == 'image/jpeg' else 'png'
        open(f'{tmp}/t{i}.{ext}', 'wb').write(bin_[o:o + v['byteLength']])
        imgs[i] = f't{i}.{ext}'
    mats = {}
    UsdGeom.Scope.Define(est, f'/{nome}/mat')

    def textura(m, base, idx, canal, tipo, cor=True, escala=None, bias=None):
        t = UsdShade.Shader.Define(est, f'{base}/{canal}')
        t.CreateIdAttr('UsdUVTexture')
        arq = imgs[j['textures'][idx]['source']]
        t.CreateInput('file', Sdf.ValueTypeNames.Asset).Set(arq)
        t.CreateInput('sourceColorSpace', Sdf.ValueTypeNames.Token).Set('sRGB' if cor else 'raw')
        for e in ('wrapS', 'wrapT'):
            t.CreateInput(e, Sdf.ValueTypeNames.Token).Set('repeat')
        if escala:
            t.CreateInput('scale', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(*escala))
        if bias:
            t.CreateInput('bias', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(*bias))
        t.CreateInput('st', Sdf.ValueTypeNames.Float2).ConnectToSource(m['st'])
        return t.CreateOutput(tipo, Sdf.ValueTypeNames.Float if len(tipo) == 1 else Sdf.ValueTypeNames.Float3)

    for i, m in enumerate(j.get('materials', [])):
        p = f'/{nome}/mat/m{i}'
        mat = UsdShade.Material.Define(est, p)
        sh = UsdShade.Shader.Define(est, f'{p}/sup')
        sh.CreateIdAttr('UsdPreviewSurface')
        r = UsdShade.Shader.Define(est, f'{p}/uv')
        r.CreateIdAttr('UsdPrimvarReader_float2')
        r.CreateInput('varname', Sdf.ValueTypeNames.String).Set('st')
        d = {'st': r.CreateOutput('result', Sdf.ValueTypeNames.Float2)}
        pbr = m.get('pbrMetallicRoughness', {})
        c = pbr.get('baseColorFactor', [1, 1, 1, 1])
        ent = sh.CreateInput('diffuseColor', Sdf.ValueTypeNames.Color3f)
        if 'baseColorTexture' in pbr:
            ent.ConnectToSource(textura(d, p, pbr['baseColorTexture']['index'], 'cor', 'rgb'))
        else:
            ent.Set(Gf.Vec3f(*c[:3]))
        rg = sh.CreateInput('roughness', Sdf.ValueTypeNames.Float)
        if 'metallicRoughnessTexture' in pbr:
            rg.ConnectToSource(textura(d, p, pbr['metallicRoughnessTexture']['index'], 'rug', 'g', False))
        else:
            rg.Set(float(pbr.get('roughnessFactor', 1)))
        sh.CreateInput('metallic', Sdf.ValueTypeNames.Float).Set(float(pbr.get('metallicFactor', 1)))
        if 'normalTexture' in m:
            sh.CreateInput('normal', Sdf.ValueTypeNames.Normal3f).ConnectToSource(textura(d, p, m['normalTexture']['index'], 'nor', 'rgb', False, (2, 2, 2, 1), (-1, -1, -1, 0)))
        if 'emissiveTexture' in m:
            f = max(m.get('emissiveFactor', [1, 1, 1]))
            sh.CreateInput('emissiveColor', Sdf.ValueTypeNames.Color3f).ConnectToSource(textura(d, p, m['emissiveTexture']['index'], 'luz', 'rgb', True, (f, f, f, 1)))
        if c[3] < 1:
            sh.CreateInput('opacity', Sdf.ValueTypeNames.Float).Set(float(c[3]))
        mat.CreateSurfaceOutput().ConnectToSource(sh.CreateOutput('surface', Sdf.ValueTypeNames.Token))
        mats[i] = mat
    k = 0
    for no in j['nodes']:
        if 'mesh' not in no:
            continue
        T = np.eye(4)
        if any(x in no for x in ('translation', 'rotation', 'scale', 'matrix')):
            tr = no.get('translation', [0, 0, 0])
            q = no.get('rotation', [0, 0, 0, 1])
            s = no.get('scale', [1, 1, 1])
            x, y, z, w = q
            R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            T[:3, :3] = R * np.array(s)
            T[:3, 3] = tr
        for pr in j['meshes'][no['mesh']]['primitives']:
            at = pr['attributes']
            P = acesso(j, bin_, at['POSITION']) @ T[:3, :3].T + T[:3, 3]
            N = acesso(j, bin_, at['NORMAL']) @ np.linalg.inv(T[:3, :3]).astype(np.float64)
            N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True))
            I = acesso(j, bin_, pr['indices']).astype(np.int32)
            g = UsdGeom.Mesh.Define(est, f'/{nome}/g{k}')
            k += 1
            g.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(P.astype(np.float32)))
            g.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(N.astype(np.float32)))
            g.SetNormalsInterpolation(UsdGeom.Tokens.vertex)
            g.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(I))
            g.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(I) // 3, 3, np.int32)))
            g.CreateSubdivisionSchemeAttr('none')
            g.CreateExtentAttr(Vt.Vec3fArray.FromNumpy(np.stack([P.min(0), P.max(0)]).astype(np.float32)))
            if 'TEXCOORD_0' in at:
                uv = acesso(j, bin_, at['TEXCOORD_0']).astype(np.float32).copy()
                uv[:, 1] = 1 - uv[:, 1]
                UsdGeom.PrimvarsAPI(g).CreatePrimvar('st', Sdf.ValueTypeNames.TexCoord2fArray, UsdGeom.Tokens.vertex).Set(Vt.Vec2fArray.FromNumpy(uv))
            UsdShade.MaterialBindingAPI.Apply(g.GetPrim()).Bind(mats[pr['material']])
    est.GetRootLayer().Save()
    aqui = os.getcwd()
    os.chdir(tmp)
    ok = UsdUtils.CreateNewARKitUsdzPackage(Sdf.AssetPath(f'{nome}.usdc'), saida)
    os.chdir(aqui)
    shutil.rmtree(tmp)


    print(os.path.basename(saida), 'ok' if ok else 'FALHOU', os.path.getsize(saida) // 1024, 'KB')


if __name__ == '__main__':
    R = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../..')
    for n in sys.argv[1:]:
        g = f'{R}/ferramentas/.trabalho/3d/sai/{n}.glb'
        shutil.copy(g, f'{R}/public/3d/{n}.glb')
        faz(g, f'{R}/public/3d/{n}.usdz')
