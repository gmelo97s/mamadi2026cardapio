/*
 * <model-viewer> (Google, código aberto): mostra o 3D e abre a câmera em realidade aumentada
 * — WebXR ou Scene Viewer no Android, AR Quick Look no iPhone.
 * Fica em public/vendor (versão fixa no nome do arquivo) e só carrega quando alguém abre o 3D.
 */
const SCRIPT = "/vendor/model-viewer-4.4.0.min.js";

let carregando: Promise<void> | null = null;

export function carregaModelViewer(): Promise<void> {
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!carregando) {
    carregando = new Promise<void>((ok, falha) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = SCRIPT;
      s.onerror = () => {
        carregando = null;
        s.remove();
        falha(new Error("não carregou o model-viewer"));
      };
      document.head.append(s);
      customElements.whenDefined("model-viewer").then(() => ok());
    });
  }
  return carregando;
}

/** O que usamos do elemento. */
export interface ModelViewerEl extends HTMLElement {
  readonly canActivateAR: boolean;
  readonly loaded: boolean;
  activateAR(): Promise<void>;
}
