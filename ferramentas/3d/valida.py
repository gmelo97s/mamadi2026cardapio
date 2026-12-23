import sys
from pxr import Usd, UsdValidation
reg = UsdValidation.ValidationRegistry()
todos = reg.GetOrLoadAllValidators()
for arq in sys.argv[1:]:
    st = Usd.Stage.Open(arq)
    er = UsdValidation.ValidationContext(todos).Validate(st)
    print(arq.split('/')[-1], 'validadores', len(todos), 'achados', len(er))
    vistos = {}
    for e in er:
        k = (str(e.GetName()), str(e.GetType()).split('.')[-1], e.GetMessage()[:170])
        vistos[k] = vistos.get(k, 0) + 1
    for k, n in vistos.items():
        print('  ', n, *k)
