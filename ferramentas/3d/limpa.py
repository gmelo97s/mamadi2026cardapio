# tira o ruido das texturas assadas (Open Image Denoise)
import ctypes, glob, importlib.util, os
import numpy as np
_o = os.path.dirname(importlib.util.find_spec('oidn').origin)
for _t in glob.glob(_o + '/lib.linux.x64/libtbb.so.*')[:1]: ctypes.CDLL(_t, mode=ctypes.RTLD_GLOBAL)
import oidn

def limpa(a, alb=None, nor=None):
    h, w = a.shape[:2]; a = np.ascontiguousarray(a[..., :3], np.float32); o = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RT')
    guarda = [a, o]
    for n, v in (('color', a), ('albedo', alb), ('normal', nor), ('output', o)):
        if v is None: continue
        v = v if v is o or v is a else np.ascontiguousarray(v[..., :3], np.float32); guarda.append(v); oidn.SetSharedFilterImage(f, n, v, oidn.FORMAT_FLOAT3, w, h)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); oidn.ReleaseFilter(f); oidn.ReleaseDevice(d); return o

