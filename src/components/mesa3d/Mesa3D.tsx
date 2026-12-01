import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Item } from "../../data/types";
import { carregaModelViewer, type ModelViewerEl } from "../../lib/modelViewer";
import { haptic } from "../../lib/ui";
import { IcAR, IcX } from "../chrome/icons";
import "./mesa3d.css";

/*
 * "Ver na sua mesa": o item em 3D, em tamanho real.
 * Gira com o dedo aqui e, no botão laranja, abre a câmera do celular e põe o lanche na mesa:
 * Android → WebXR (no próprio Chrome) ou Scene Viewer; iPhone → AR Quick Look (arquivo .usdz).
 */

type Estado = "carregando" | "pronto" | "erro";
type StatusAR = "not-presenting" | "session-started" | "object-placed" | "failed";

const reduzMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ehCelular = () => matchMedia("(pointer: coarse)").matches;
const ehIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function Mesa3D({ item, onClose }: { item: Item; onClose: () => void }) {
  const modelo = item.model3d!;
  const palco = useRef<HTMLDivElement>(null);
  const mvRef = useRef<ModelViewerEl | null>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);
  const [estado, setEstado] = useState<Estado>("carregando");
  const [progresso, setProgresso] = useState(0);
  const [podeAR, setPodeAR] = useState<boolean | null>(null);
  const [statusAR, setStatusAR] = useState<StatusAR>("not-presenting");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    fecharRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let vivo = true;
    let mv: ModelViewerEl | null = null;
    const timers: number[] = [];
    const confereAR = () => vivo && mv && setPodeAR(mv.canActivateAR);

    carregaModelViewer()
      .then(() => {
        if (!vivo || !palco.current) return;
        mv = document.createElement("model-viewer") as ModelViewerEl;
        const atributos: Record<string, string> = {
          src: modelo.src,
          alt: `${item.name} em 3D, em tamanho real`,
          ar: "",
          "ar-modes": "webxr scene-viewer quick-look",
          "ar-scale": "fixed", // tamanho real: na mesa não dá para aumentar nem diminuir
          "ar-placement": "floor",
          "xr-environment": "",
          "camera-controls": "",
          "touch-action": "none",
          "interaction-prompt": "none",
          "camera-orbit": "25deg 72deg auto",
          "min-camera-orbit": "auto 8deg auto",
          "max-camera-orbit": "auto 100deg auto",
          "shadow-intensity": "1",
          "shadow-softness": "0.85",
          exposure: "1.05",
          loading: "eager",
        };
        if (modelo.iosSrc) atributos["ios-src"] = modelo.iosSrc;
        if (modelo.poster) atributos.poster = modelo.poster;
        if (!reduzMovimento()) {
          atributos["auto-rotate"] = "";
          atributos["auto-rotate-delay"] = "800";
          atributos["rotation-per-second"] = "16deg";
        }
        for (const [k, v] of Object.entries(atributos)) mv.setAttribute(k, v);
        // usamos os nossos botões e a nossa barra de progresso
        for (const slot of ["ar-button", "progress-bar"]) {
          const vazio = document.createElement("span");
          vazio.slot = slot;
          vazio.hidden = true;
          mv.append(vazio);
        }
        mv.addEventListener("progress", (e: Event) => vivo && setProgresso((e as CustomEvent<{ totalProgress: number }>).detail.totalProgress));
        mv.addEventListener("load", () => {
          if (!vivo) return;
          setEstado("pronto");
          confereAR();
        });
        mv.addEventListener("error", () => vivo && setEstado("erro"));
        mv.addEventListener("ar-status", (e) => vivo && setStatusAR((e as CustomEvent<{ status: StatusAR }>).detail.status));
        palco.current.append(mv);
        mvRef.current = mv;
        // a checagem do WebXR é assíncrona: confere de novo logo depois
        timers.push(window.setTimeout(confereAR, 400), window.setTimeout(confereAR, 1600));
      })
      .catch(() => vivo && setEstado("erro"));

    return () => {
      vivo = false;
      timers.forEach((t) => window.clearTimeout(t));
      mv?.remove();
      mvRef.current = null;
    };
  }, [modelo, item.name, tentativa]);

  const abreAR = () => {
    haptic(12);
    setStatusAR("not-presenting");
    mvRef.current?.activateAR().catch(() => setStatusAR("failed"));
  };

  const tentaDeNovo = () => {
    setEstado("carregando");
    setProgresso(0);
    setTentativa((t) => t + 1);
  };

  const semAR = ehCelular()
    ? ehIOS()
      ? "Este navegador não abre a câmera em 3D. Abra o cardápio no Safari para ver na mesa."
      : "Este navegador não abre a câmera em 3D. Abra o cardápio no Chrome para ver na mesa."
    : "Para ver o lanche na sua mesa, abra o cardápio no celular. Aqui dá para girar com o mouse.";

  return createPortal(
    <div className="mesa3d" role="dialog" aria-modal="true" aria-labelledby="mesa3d-nome">
      <div className="mesa3d__luz" aria-hidden="true" />
      <div className="mesa3d__topo">
        <span className="mesa3d__selo">
          <IcAR /> 3D em tamanho real
        </span>
        <button ref={fecharRef} className="mesa3d__fechar" onClick={onClose} aria-label="Fechar o 3D">
          <IcX />
        </button>
      </div>

      <div className="mesa3d__palco">
        <div className="mesa3d__mv" ref={palco} />
        {estado === "carregando" && (
          <div className="mesa3d__carregando" role="status">
            <span className="hand">Montando o lanche…</span>
            <span className="mesa3d__barra" aria-hidden="true">
              <i style={{ "--p": progresso } as CSSProperties} />
            </span>
          </div>
        )}
        {estado === "erro" && (
          <div className="mesa3d__erro" role="alert">
            <p>Não deu para carregar o 3D agora.</p>
            <button className="mesa3d__secundario" onClick={tentaDeNovo}>
              Tentar de novo
            </button>
          </div>
        )}
      </div>

      <div className="mesa3d__base">
        <h2 className="mesa3d__nome letreiro" id="mesa3d-nome">
          {item.name}
        </h2>
        <p className="mesa3d__dica hand">gire com o dedo · pinça para aproximar</p>

        {podeAR ? (
          <>
            <button className="mesa3d__ar" onClick={abreAR}>
              <IcAR />
              <span>Ver na minha mesa</span>
            </button>
            <p className="mesa3d__como">Abre a câmera: aponte para a mesa e mexa o celular devagar até o lanche aparecer.</p>
          </>
        ) : (
          podeAR === false && <p className="mesa3d__aviso">{semAR}</p>
        )}
        {statusAR === "failed" && (
          <p className="mesa3d__aviso" role="alert">
            {ehIOS()
              ? "A câmera não abriu. Tente pelo Safari, com o iOS atualizado."
              : "A câmera não abriu. Instale ou atualize o app “Google Play Services para RA” e tente de novo."}
          </p>
        )}
        <p className="mesa3d__nota">
          {modelo.ilustrativo ? "Imagem ilustrativa em 3D" : "Lanche escaneado em 3D"}
          {modelo.medida ? `, em tamanho real: ${modelo.medida}.` : "."}
        </p>
      </div>
    </div>,
    document.body,
  );
}
