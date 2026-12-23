/*
 * O drink: um líquido de verdade desenhado na placa de vídeo, sem biblioteca. Tem superfície com onda e espuma, luz que dança lá dentro,
 * bolhas subindo, e a palavra BEBER boiando: o que está fora d'água é creme, o que está dentro entorta e pega a cor do drink.
 */
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `precision highp float;
uniform vec2 uR;uniform float uE,uT,uS,uP,uA,uL;uniform vec4 uC;uniform sampler2D uW;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float onda(float x){float t=uT;return (sin(x*.0105+t*1.15)*8.+sin(x*.0213-t*1.7)*4.5+sin(x*.0052+t*.62)*7.)*(1.+uA*1.5)+sin(x*.034+t*4.2)*uA*7.;}
/* anéis de luz no fundo do copo */
float luz(vec2 p){float t=uT*.45;p-=250.;vec2 i=p;float c=1.;for(int n=0;n<4;n++){float f=t*(1.-3.2/float(n+1));i=p+vec2(cos(f-i.x)+sin(f+i.y),sin(f-i.y)+cos(f+i.x));c+=1./length(vec2(p.x/(sin(i.x+f)/.0055),p.y/(cos(i.y+f)/.0055)));}c/=4.;c=1.17-pow(c,1.4);return min(1.4,pow(abs(c),8.));}
float bolhas(vec2 p,float s,float v,out float brilho){vec2 q=vec2(p.x,p.y+uT*v)/s,i=floor(q),f=fract(q)-.5;float r=h1(i),k=step(.62,r);vec2 o=vec2(h1(i+3.1)-.5,h1(i+7.7)-.5)*.5;o.x+=sin(uT*1.6+r*20.)*.07;float d=length(f-o),R=.07+.15*h1(i+1.7);float anel=smoothstep(R,R-.035,d)-smoothstep(R-.045,R-.1,d)*.72;brilho=k*smoothstep(.05,.0,length(f-o+vec2(R*.4,R*.42)));return k*anel;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uE;vec2 T=uR/uE;
 float s=uS+onda(p.x),d=p.y-s;
 float fundo=clamp(d/T.y,0.,1.);
 /* a palavra, torta debaixo d'água */
 float dentro=smoothstep(-1.,1.,d);
 vec2 torto=vec2(sin(p.y*.032+uT*1.9)*9.+sin(p.y*.013-uT*1.1)*7.,cos(p.x*.021+uT*1.3)*5.)*dentro*(.55+uA);
 vec2 w=(p+torto-uC.xy)/uC.zw;float letra=0.;if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.)letra=texture2D(uW,w).a;letra*=uL;
 if(d<-1.5){vec3 c=vec3(.957,.91,.816);float o=letra;gl_FragColor=vec4(c*o,o);return;}
 float escuro=smoothstep(0.,1.,uP*1.75-(1.-fundo)*.75);
 vec3 claro=mix(vec3(.93,.115,.06),vec3(.60,.02,.02),smoothstep(0.,.85,fundo));
 vec3 c=claro;
 float l=luz(p*.0115+vec2(uT*.05,-uT*.12));c+=vec3(1.,.42,.24)*l*.34*(1.-escuro)*smoothstep(0.,40.,d);
 float r1=sin((p.x+p.y*.42)*.012+uT*.22)*.5+.5,r2=sin((p.x+p.y*.3)*.027-uT*.31)*.5+.5;c+=vec3(.9,.22,.1)*r1*r2*.2*(1.-fundo)*(1.-escuro);
 c=mix(c,vec3(.043,.0235,.0157),escuro);
 float b1,b2,b3,q=bolhas(p,58.,64.,b1)*.55+bolhas(p+31.,96.,98.,b2)*.8+bolhas(p+77.,170.,150.,b3);
 float mostra=smoothstep(4.,46.,d)*(1.-escuro*.72);
 c+=vec3(1.,.5,.38)*q*.2*mostra;c+=vec3(1.,.9,.82)*(b1*.4+b2*.7+b3)*mostra*.8;
 c=mix(c,mix(vec3(1.,.80,.68),c,.36+.5*uP),letra*(1.-uP*.9));
 /* espuma na linha d'água */
 float g=h1(floor(vec2(p.x+onda(p.x*1.7)*.6,d*1.6)/5.));
 c=mix(c,vec3(1.,.62,.5),smoothstep(17.,0.,d+g*7.)*.5);c=mix(c,vec3(1.,.9,.8),smoothstep(3.6,1.2,abs(d-1.4)));
 float o=smoothstep(-1.5,.4,d);float fora=letra*(1.-o);
 gl_FragColor=vec4(c*o+vec3(.957,.91,.816)*fora,min(1.,o+fora));
}`;

export interface Estado { superficie: number; fundo: number; agito: number; letra: number }
export interface Liquido { desenha(segundos: number, e: Estado): void; ajusta(): void; palavra(texto: string, centroY: number, cabe: number, teto: number): void }

/** Devolve undefined quando o aparelho não tem placa para isso: a cena fica com o fundo pintado no CSS. */
export function criaLiquido(tela: HTMLCanvasElement): Liquido | undefined {
  const gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return undefined;
  const monta = (tipo: number, fonte: string) => { const s = gl.createShader(tipo)!; gl.shaderSource(s, fonte); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, monta(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, monta(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["uR", "uE", "uT", "uS", "uP", "uA", "uL", "uC"].map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<string, WebGLUniformLocation | null>;
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  let escala = 1, caixa: [number, number, number, number] = [0, 0, 1, 1], caiu = false;
  tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); caiu = true; tela.style.visibility = "hidden"; });
  return {
    ajusta() {
      escala = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.5 : 1);
      const l = Math.round(tela.clientWidth * escala), a = Math.round(tela.clientHeight * escala);
      if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; gl.viewport(0, 0, l, a); }
    },
    palavra(texto, centroY, cabe, teto) {
      const c = document.createElement("canvas"), x = c.getContext("2d")!, fonte = (n: number) => `italic 900 condensed ${n}px Cartaz, Impact, sans-serif`;
      x.font = fonte(200);
      const larg200 = x.measureText(texto).width, tam = Math.min(teto, (cabe / larg200) * 200), k = Math.min(2, 1 + escala * 0.5), l = (larg200 / 200) * tam + tam * 0.3, a = tam * 1.3;
      c.width = Math.ceil(l * k); c.height = Math.ceil(a * k);
      x.scale(k, k); x.font = fonte(tam); x.textBaseline = "middle"; x.textAlign = "center"; x.fillStyle = "#fff";
      x.translate(l / 2, a / 2); x.rotate((-4 * Math.PI) / 180); x.fillText(texto, 0, tam * 0.04);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      caixa = [tela.clientWidth / 2 - l / 2, centroY - a / 2, l, a];
    },
    desenha(t, e) {
      if (caiu) return;
      gl.uniform2f(u["uR"]!, tela.width, tela.height); gl.uniform1f(u["uE"]!, escala); gl.uniform1f(u["uT"]!, t % 600);
      gl.uniform1f(u["uS"]!, e.superficie); gl.uniform1f(u["uP"]!, e.fundo); gl.uniform1f(u["uA"]!, e.agito); gl.uniform1f(u["uL"]!, e.letra); gl.uniform4f(u["uC"]!, ...caixa);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
