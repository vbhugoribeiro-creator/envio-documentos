"use strict";

// ---------------------------------------------------------------------
// Fluxo em 2 fotos por documento -- a câmara de vídeo do browser (usada
// para o preview em direto e para capturar) tem uma resolução muito mais
// baixa do que o modo fotografia nativo do telemóvel (tipicamente
// 1920x1080, contra 12+ megapixéis). Um código QR, que ocupa só uma
// fração pequena de uma página inteira, fica sem pixels suficientes para
// ler quando se tenta apanhar a página toda numa única foto -- obrigava o
// cliente a aproximar-se tanto que deixava de ver o documento. Reportado
// em teste real por um cliente, 2026-09-09.
//
// Solução: cada foto só tem de fazer bem uma coisa.
//   Passo 1 -- código QR bem perto (boa leitura garantida).
//   Passo 2 -- documento completo (legibilidade humana, não precisa de
//              ler nada automaticamente).
// As duas seguem juntas na mesma partilha -- o QR bem legível do Passo 1
// também ajuda a extração automática de dados lá no escritório, mesmo
// que o QR não saia legível na foto do documento completo.
// ---------------------------------------------------------------------

// Destinatário fixo por agora (pedido explícito do utilizador,
// 2026-09-09) -- já configurado no automatismo de leitura de email do
// escritório, ver _config_email.json.
const EMAIL_DESTINO = "vb.hugo.ribeiro@gmail.com";

// Worker Cloudflare que envia o email pelo servidor (2026-09-14) -- ver
// Desktop\contaclick-worker. Tentado primeiro em enviarLote(); se falhar
// (rede em baixo, lote grande demais, etc.) cai sempre para o fluxo antigo
// (Web Share / descarregar + mailto:), nunca perde a capacidade de enviar.
const WORKER_BASE_URL = "https://api.vanessabranco.pt";
const WORKER_URL = `${WORKER_BASE_URL}/enviar`;

// Medidor de tamanho do lote (2026-09-14, pedido explícito do utilizador)
// -- o Worker só envia automaticamente até este limite (ver
// contaclick-worker/src/index.js, LIMITE_BASE64_BYTES); acima disto cai
// sempre para o modo manual de qualquer forma, por isso vale a pena avisar
// ANTES de tentar, para o cliente poder tirar documentos do lote em vez de
// só descobrir depois de já ter "enviado". 25MB é um número redondo com
// margem folgada por baixo do limite real (~28-29MB de ficheiros
// originais, ver conversa 2026-09-14).
const LIMITE_ENVIO_BYTES = 25 * 1024 * 1024;
const LIMIAR_AVISO_BYTES = 15 * 1024 * 1024;

// ---------------------------------------------------------------------
// Idioma (PT predefinido / EN) -- ver i18n.js para a tabela de textos.
// A escolha fica guardada no telemóvel; à primeira vez arranca na língua
// do próprio telemóvel (inglês se o sistema estiver em inglês, senão
// português). Pedido explícito do utilizador, 2026-09-10.
// ---------------------------------------------------------------------
let idioma = "pt";
(function definirIdiomaInicial() {
  let guardado = null;
  try {
    guardado = localStorage.getItem("contaclick_idioma");
  } catch (e) {
    /* localStorage pode estar bloqueado (janela privada, etc.) -- sem
       problema, fica na deteção automática abaixo. */
  }
  if (guardado === "pt" || guardado === "en") {
    idioma = guardado;
    return;
  }
  const nav = (navigator.language || "pt").toLowerCase();
  idioma = nav.startsWith("en") ? "en" : "pt";
})();

// ---------------------------------------------------------------------
// Token pessoal do cliente (2026-09-14) -- vem de um link único
// (?c=TOKEN) que o escritório dá a cada cliente. Guardado uma vez no
// telemóvel, para todos os envios seguintes já virem identificados, sem
// o cliente ter de fazer nada. Sem token (link normal, sem "?c="), a app
// funciona exatamente como sempre funcionou.
// ---------------------------------------------------------------------
let tokenCliente = null;
(function lerTokenCliente() {
  try {
    const parametros = new URLSearchParams(window.location.search);
    const tokenDoLink = parametros.get("c");
    if (tokenDoLink) {
      // Usa já o token do link diretamente em memória -- NUNCA depende só
      // de o conseguir ler de volta do localStorage (bug real confirmado
      // 2026-09-25: cliente novo, primeiro envio de sempre, iPhone, o
      // documento chegou sem identificação nenhuma, apesar do link ter o
      // "?c=" certo). Causa: o link é muitas vezes aberto a partir de um
      // mini-navegador embutido (Mail/Gmail/WhatsApp), que pode ter o
      // localStorage bloqueado ou mais restrito do que o Safari a sério
      // -- o token chegava perfeitamente bem no URL, mas o código só o
      // "esquecia" a seguir, porque tentava sempre reler do
      // armazenamento em vez de usar logo o que já tinha na mão. O
      // localStorage continua a ser tentado, só para lembrar o token em
      // visitas futuras -- nunca é o único sítio de onde a visita atual
      // o vai buscar.
      tokenCliente = tokenDoLink;
      try {
        localStorage.setItem("contaclick_token", tokenDoLink);
      } catch (e) {
        /* localStorage bloqueado -- sem problema, tokenCliente já está
           definido a partir do URL, esta visita funciona à mesma. */
      }
      // NÃO tirar o "?c=" da barra de endereço (correção 2026-09-15,
      // bug real confirmado com a Barbara Bento: o 1º envio dela, feito
      // a abrir o link do email diretamente, saiu identificado
      // corretamente; os seguintes, sem marcador nenhum). Causa: assim
      // que o token era lido, isto limpava logo o "?c=" da barra de
      // endereço via replaceState -- se o cliente tocasse em "Fixar app
      // no ecrã principal" depois disso (fluxo que a própria app
      // incentiva), o iPhone guarda o ícone a apontar para a URL que
      // estava na barra NESSE momento, já sem o token. Pior ainda: o
      // Safari dá ao ícone instalado um armazenamento (localStorage)
      // separado do separador normal do browser -- por isso nem o token
      // já guardado ali servia de nada ao abrir pelo ícone. Resultado:
      // o ícone fixo no ecrã principal ficava para sempre sem token,
      // mesmo tendo funcionado bem da primeira vez. Mantendo o "?c="
      // sempre visível no URL, o ícone fixado passa a incluir sempre o
      // token, em qualquer aparelho -- resolve na origem, não só por
      // localStorage.
      //
      // CORREÇÃO 2026-10-15 -- esta nota estava incompleta: manter o
      // "?c=" na barra só ajuda se o "Adicionar ao Ecrã Principal" for
      // tratado como marcador normal (bookmark). Quando o Safari
      // reconhece a página como uma PWA instalável (há manifest.json +
      // service worker, como aqui), o "Adicionar ao Ecrã Principal" usa
      // o `start_url` do PRÓPRIO manifest para o ícone -- NUNCA o URL
      // que estava na barra nesse momento. O `manifest.json` estático
      // nunca incluiu `?c=TOKEN` nenhum (não há como, é o mesmo
      // ficheiro para todos os clientes) -- ou seja, um ícone instalado
      // por este caminho ficava sem token desde o primeiro instante,
      // não só depois de o armazenamento ser limpo. Ver
      // atualizarManifestComToken() abaixo: troca o manifest por um
      // gerado na hora, com o token já metido no start_url, antes do
      // cliente chegar a tocar em "instalar".
    } else {
      tokenCliente = localStorage.getItem("contaclick_token");
    }
  } catch (e) {
    /* localStorage pode estar bloqueado -- sem token guardado de uma
       visita anterior nesta sessão, a app continua a funcionar na
       mesma (sem identidade confirmada, como sempre foi o caso sem
       token nenhum). */
  }
})();

// ---------------------------------------------------------------------
// Manifest dinâmico com o token embutido no start_url (2026-10-15) --
// ver nota grande acima: o manifest.json estático nunca podia incluir
// um token (é o mesmo ficheiro para todos os clientes), e o iOS usa o
// start_url DO MANIFEST para o ícone instalado, não o URL da barra de
// endereço. Sem isto, qualquer ícone novo instalado por um cliente com
// link pessoal nascia sem token, de forma permanente -- não era só o
// armazenamento a perder-se mais tarde.
//
// Construído em JS (não um `fetch(manifest.json)`, para não depender de
// uma chamada assíncrona que podia não terminar antes do cliente tocar
// em "instalar") -- os campos têm de ser mantidos iguais aos do
// manifest.json estático à mão (mesma disciplina de duplicação já usada
// para calcularImpressaoDigitalAparelho(), ver nota lá).
function atualizarManifestComToken() {
  if (!tokenCliente) return; // sem token, o manifest estático já serve bem
  try {
    const manifesto = {
      name: "ContaClick — Vanessa Branco",
      short_name: "ContaClick",
      description:
        "Fotografa e envia documentos contabilísticos, com verificação automática de código QR. / Photograph and send accounting documents, with automatic QR-code checking.",
      start_url: `./index.html?c=${encodeURIComponent(tokenCliente)}`,
      scope: "./",
      display: "standalone",
      orientation: "portrait",
      background_color: "#0f2636",
      theme_color: "#0f2636",
      icons: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    };
    const blob = new Blob([JSON.stringify(manifesto)], { type: "application/manifest+json" });
    const linkManifest = document.querySelector('link[rel="manifest"]');
    if (linkManifest) linkManifest.setAttribute("href", URL.createObjectURL(blob));
  } catch (e) {
    console.error("Falha a gerar o manifest com token (fica o estático, sem token no ícone):", e);
  }
}
atualizarManifestComToken();

// ---------------------------------------------------------------------
// Nomes já usados em envios anteriores (2026-09-15) -- os PDFs gerados a
// partir de fotos (câmara ou "Foto da galeria") têm sempre o mesmo nome
// base "documento_AAAA-MM-DD.pdf": dois ENVIOS separados no mesmo dia
// (não duas fotos do mesmo envio, essas já tinham _1/_2 a distingui-las)
// davam o mesmo nome final -- caso real confirmado, Barbara Bento,
// 2026-09-15: 3 envios distintos no mesmo dia, todos "documento_2026-09-15.pdf",
// impossível distinguir pelo nome no email/registo. Carrega o
// histórico do link (mesmo endpoint usado em "Ver os meus envios") já ao
// abrir a app, para o ter pronto sem esperar no momento de enviar --
// enviarLote() usa isto para escolher sempre o primeiro nome ainda não
// usado nesse dia (ver escolherNomeUnico), em vez de confiar só na hora
// do relógio (que ainda podia colidir se dois envios saíssem no mesmo
// segundo).
// ---------------------------------------------------------------------
let nomesJaEnviados = new Set();

async function carregarNomesJaEnviados() {
  if (!tokenCliente) return;
  try {
    const resposta = await fetch(`${WORKER_BASE_URL}/historico?token=${encodeURIComponent(tokenCliente)}`);
    const dados = await resposta.json();
    const novo = new Set();
    for (const envio of dados.envios || []) {
      for (const nome of envio.ficheiros || []) novo.add(nome);
    }
    nomesJaEnviados = novo;
  } catch (e) {
    console.error("Falha a carregar histórico de nomes (fica só a proteção por hora):", e);
  }
}
carregarNomesJaEnviados();

// ---------------------------------------------------------------------
// Link PARTILHADO entre 2 empresas (2026-10-15, plano B para quem
// partilha aparelho/pessoa -- ver /info-token em contaclick-worker).
// Carregado uma vez ao abrir a app; quando `parCliente` fica preenchido,
// o ecrã do lote passa a exigir a escolha antes de deixar enviar (ver
// renderizarLote(), enviarLote()). Nunca depende de localStorage para a
// escolha em si -- é feita de novo a cada visita/envio.
// ---------------------------------------------------------------------
let parCliente = null; // null, ou [{valor, rotulo}, {valor, rotulo}]
let empresaEscolhida = null;
const blocoParCliente = document.getElementById("bloco-par-cliente");
const botoesParCliente = document.getElementById("botoes-par-cliente");

async function carregarParCliente() {
  if (!tokenCliente) return;
  try {
    const resposta = await fetch(`${WORKER_BASE_URL}/info-token?token=${encodeURIComponent(tokenCliente)}`);
    const dados = await resposta.json();
    parCliente = dados.par || null;
    // Pré-seleciona a empresa a que o link usado já pertencia -- pedido
    // explícito do utilizador, 2026-10-15, para reaproveitar os links
    // que já existem em vez de dar um link novo a cada pessoa. A
    // pergunta continua a aparecer sempre, só já vem preenchida.
    if (parCliente && dados.sugestao) empresaEscolhida = dados.sugestao;
    renderizarBotoesParCliente();
    if (telas.lote.classList.contains("ativa")) blocoParCliente.classList.toggle("oculto", !parCliente);
  } catch (e) {
    console.error("Falha a carregar info do token (fica sem o passo de escolha de empresa):", e);
  }
}
carregarParCliente();

function renderizarBotoesParCliente() {
  botoesParCliente.innerHTML = "";
  if (!parCliente) return;
  parCliente.forEach((opcao) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-opcao-par";
    btn.textContent = opcao.rotulo;
    btn.classList.toggle("selecionado", empresaEscolhida === opcao.valor);
    btn.addEventListener("click", () => {
      empresaEscolhida = opcao.valor;
      renderizarBotoesParCliente();
    });
    botoesParCliente.appendChild(btn);
  });
}

// t("chave") ou t("chave", { n: 3 }) para os {marcadores} do texto.
function t(chave, params) {
  const tabela = TRADUCOES[idioma] || TRADUCOES.pt;
  let texto = tabela[chave];
  if (texto == null) texto = TRADUCOES.pt[chave] != null ? TRADUCOES.pt[chave] : chave;
  if (params) {
    for (const k in params) {
      texto = texto.replace(new RegExp("\\{" + k + "\\}", "g"), params[k]);
    }
  }
  return texto;
}

// "1 documento" / "3 documentos" (já traduzido) -- usado no meio de outras frases.
function fragDocs(n) {
  return n === 1 ? t("doc_singular") : t("doc_plural", { n });
}

const telas = {
  inicio: document.getElementById("tela-inicio"),
  camara: document.getElementById("tela-camara"),
  revisao: document.getElementById("tela-revisao"),
  lote: document.getElementById("tela-lote"),
  confirmar: document.getElementById("tela-confirmar"),
  concluido: document.getElementById("tela-concluido"),
  erro: document.getElementById("tela-erro"),
  historico: document.getElementById("tela-historico"),
  documentos: document.getElementById("tela-documentos"),
  "pedir-documento": document.getElementById("tela-pedir-documento"),
};

const video = document.getElementById("video");
const canvasCaptura = document.getElementById("canvas-captura");
const molduraQr = document.getElementById("moldura-qr");
const pillEstado = document.getElementById("pill-estado");
const pillTexto = document.getElementById("pill-texto");
const passoIndicador = document.getElementById("passo-indicador");
const dicaPasso = document.getElementById("dica-passo");
const fotoPreviewQr = document.getElementById("foto-preview-qr");
const fotoPreviewDoc = document.getElementById("foto-preview-doc");
const resultadoQr = document.getElementById("resultado-qr");
const cartaoQr = document.getElementById("cartao-qr");
const erroTexto = document.getElementById("erro-texto");
const tituloInicio = document.getElementById("titulo-inicio");
const textoInicio = document.getElementById("texto-inicio");
const tituloLote = document.getElementById("titulo-lote");
const listaLote = document.getElementById("lista-lote");
const medidorPreenchimento = document.getElementById("medidor-preenchimento");
const medidorTexto = document.getElementById("medidor-texto");
const avisoTamanhoLote = document.getElementById("aviso-tamanho-lote");
const enderecoEnvioConfirmar = document.getElementById("endereco-envio-confirmar");
enderecoEnvioConfirmar.textContent = EMAIL_DESTINO;
const confirmarPassos = document.getElementById("confirmar-passos");
const confirmarTextoShare = document.getElementById("confirmar-texto-share");
const confirmarTitulo = document.getElementById("confirmar-titulo");
const confirmarNota = document.getElementById("confirmar-nota");
const blocoAbrirEmail = document.getElementById("bloco-abrir-email");
const avisoFallbackAutomatico = document.getElementById("aviso-fallback-automatico");

// Qual a chave de texto de erro da câmara atualmente mostrada -- guardada
// para que, se o cliente trocar de língua no ecrã de erro, o texto mude também.
let ultimoErroKey = "erro_texto_inicial";

function ligarCopiar(idBotao) {
  document.getElementById(idBotao).addEventListener("click", async (evento) => {
    try {
      await navigator.clipboard.writeText(EMAIL_DESTINO);
      const btn = evento.currentTarget;
      btn.textContent = t("btn_copiado");
      setTimeout(() => (btn.textContent = t("btn_copiar")), 1500);
    } catch (e) {
      console.error("Não consegui copiar:", e);
    }
  });
}
ligarCopiar("btn-copiar-endereco-confirmar");

let streamAtual = null;
let intervaloDeteccao = null;
let etapaAtual = "qr"; // "qr" | "documento"
let temQr = true; // false = documento sem código QR, só 1 foto (ex: guia
  // da AT) -- pedido explícito do utilizador, 2026-09-09.
let fotoQrBlob = null;
let fotoDocBlob = null;
let qrDetetadoNaFoto = false;
let repetirApenasQr = false; // true quando "Repetir esta foto" (QR) foi
  // acionado a partir da revisão -- só volta a capturar essa foto, sem
  // forçar a repetir também a do documento.

// Lote (grupo) de documentos prontos a enviar juntos -- pedido explícito
// do utilizador, 2026-09-09: "deveria existir a opção de poder tirar
// foto a um conjunto de documentos [...] e enviar tudo de uma vez". Cada
// item é {temQr, fotoQrBlob, fotoDocBlob, qrDetetadoNaFoto}, uma cópia
// congelada do documento em edição no momento em que foi adicionado.
let documentos = [];

function mostrarTela(nome) {
  Object.values(telas).forEach((t) => t.classList.remove("ativa"));
  telas[nome].classList.add("ativa");
  // Esconde o cabeçalho de marca durante a câmara -- não serve nenhum
  // propósito ali e o espaço que ocupa é precioso: em telemóveis mais
  // baixos era preciso deslizar o ecrã para alcançar o botão de captura.
  // Reportado pelo utilizador em teste real, 2026-09-09.
  document.body.classList.toggle("camara-ativa", nome === "camara");
  if (nome === "inicio") atualizarTextoInicio();
}

// ---------------------------------------------------------------------
// Traduções -- aplicar aos textos fixos do HTML (data-i18n*) e refrescar
// os textos que são construídos em runtime no ecrã que está visível.
// ---------------------------------------------------------------------
function aplicarTraducoesEstaticas() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    el.setAttribute("alt", t(el.dataset.i18nAlt));
  });
}

function refrescarEcraDinamico() {
  const ativa = document.querySelector(".tela.ativa");
  if (!ativa) return;
  if (ativa.id === "tela-inicio") {
    atualizarTextoInicio();
  } else if (ativa.id === "tela-lote") {
    renderizarLote();
  } else if (ativa.id === "tela-revisao" && temQr && !cartaoQr.classList.contains("oculto")) {
    mostrarResultadoQr(qrDetetadoNaFoto);
  } else if (ativa.id === "tela-erro") {
    erroTexto.textContent = t(ultimoErroKey);
  } else if (ativa.id === "tela-confirmar") {
    aplicarTextoConfirmar();
  }
  // O ecrã da câmara não é acessível ao seletor de língua (o cabeçalho
  // está escondido durante a câmara), por isso não precisa de refresco aqui.
}

function definirIdioma(novo) {
  idioma = novo === "en" ? "en" : "pt";
  try {
    localStorage.setItem("contaclick_idioma", idioma);
  } catch (e) {
    /* sem persistência -- a escolha vale só para esta sessão */
  }
  document.documentElement.lang = idioma === "en" ? "en" : "pt-PT";
  document.querySelectorAll(".selector-idioma button").forEach((b) => {
    b.classList.toggle("ativo", b.dataset.idioma === idioma);
  });
  aplicarTraducoesEstaticas();
  refrescarEcraDinamico();
}

// ---------------------------------------------------------------------
// Câmara -- reaproveitada para os 2 passos, configurada de forma
// diferente consoante etapaAtual.
// ---------------------------------------------------------------------
async function abrirCamara() {
  mostrarTela("camara");
  pillEstado.classList.remove("ok");
  molduraQr.classList.remove("detetado");

  if (etapaAtual === "qr") {
    passoIndicador.textContent = t("passo_1");
    dicaPasso.textContent = t("dica_qr");
    molduraQr.classList.add("pequena");
    pillTexto.textContent = t("cam_abrir");
    pillEstado.classList.remove("oculto");
  } else {
    passoIndicador.textContent = temQr ? t("passo_2") : t("passo_doc");
    dicaPasso.textContent = t("dica_doc");
    molduraQr.classList.remove("pequena");
    pillEstado.classList.add("oculto");
  }

  try {
    streamAtual = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
  } catch (e) {
    mostrarErroCamara(e);
    return;
  }

  video.srcObject = streamAtual;
  await video.play();

  if (etapaAtual === "qr") {
    pillTexto.textContent = t("cam_procurar_qr");
    iniciarDeteccaoContinua();
  }
}

function mostrarErroCamara(e) {
  console.error("Erro a abrir câmara:", e);
  if (e && (e.name === "NotAllowedError" || e.name === "PermissionDeniedError")) {
    ultimoErroKey = "erro_perm";
  } else if (e && e.name === "NotFoundError") {
    ultimoErroKey = "erro_sem_camara";
  } else {
    ultimoErroKey = "erro_generico";
  }
  erroTexto.textContent = t(ultimoErroKey);
  mostrarTela("erro");
}

function pararCamara() {
  if (intervaloDeteccao) {
    clearInterval(intervaloDeteccao);
    intervaloDeteccao = null;
  }
  if (streamAtual) {
    streamAtual.getTracks().forEach((t) => t.stop());
    streamAtual = null;
  }
}

// ---------------------------------------------------------------------
// Realce de contraste (esticamento linear do histograma de luminância) --
// os talões térmicos são o caso mais difícil: fundo acinzentado, tinta
// desbotada, pouco contraste entre os módulos do QR e o fundo. É
// exatamente o mesmo problema que já se resolveu no leitor do GaveConta
// (binarização do zbar, 2026-08-26) -- aqui aplica-se o equivalente antes
// de entregar a imagem ao jsQR. Devolve uma nova ImageData, não mexe na
// original.
// ---------------------------------------------------------------------
function realcarContraste(imageData) {
  const d = imageData.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum < min) min = lum;
    if (lum > max) max = lum;
  }
  const amplitude = max - min;
  if (amplitude < 12) return imageData; // já é quase só uma cor, não há o que esticar
  const saida = new Uint8ClampedArray(d.length);
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const valor = Math.round(((lum - min) / amplitude) * 255);
    saida[i] = saida[i + 1] = saida[i + 2] = valor;
    saida[i + 3] = 255;
  }
  return new ImageData(saida, imageData.width, imageData.height);
}

// Tenta ler o QR na imagem tal como está e, se falhar, na versão com
// contraste realçado -- cobre tanto os casos normais (mais rápido, não
// precisa do realce) como os talões térmicos de baixo contraste.
function tentarDecodificarQr(imageData) {
  if (jsQR(imageData.data, imageData.width, imageData.height)) return true;
  const realcada = realcarContraste(imageData);
  return !!jsQR(realcada.data, realcada.width, realcada.height);
}

// ---------------------------------------------------------------------
// Deteção de QR em contínuo (throttled), só corre no Passo 1 -- serve de
// feedback visual antes de capturar; a leitura que conta para o
// resultado final é feita sobre a própria foto capturada, em resolução
// completa.
// ---------------------------------------------------------------------
function iniciarDeteccaoContinua() {
  const canvasDetecao = document.createElement("canvas");
  const ctxDetecao = canvasDetecao.getContext("2d", { willReadFrequently: true });

  intervaloDeteccao = setInterval(() => {
    if (!video.videoWidth) return;
    const escala = Math.min(1, 960 / video.videoWidth);
    canvasDetecao.width = Math.round(video.videoWidth * escala);
    canvasDetecao.height = Math.round(video.videoHeight * escala);
    ctxDetecao.drawImage(video, 0, 0, canvasDetecao.width, canvasDetecao.height);
    const dados = ctxDetecao.getImageData(0, 0, canvasDetecao.width, canvasDetecao.height);
    const resultado = tentarDecodificarQr(dados);
    if (resultado) {
      pillTexto.textContent = t("cam_qr_encontrado");
      pillEstado.classList.add("ok");
      molduraQr.classList.add("detetado");
    } else {
      pillTexto.textContent = t("cam_procurar_qr");
      pillEstado.classList.remove("ok");
      molduraQr.classList.remove("detetado");
    }
  }, 450);
}

// ---------------------------------------------------------------------
// Decidir se a foto capturada tem QR legível -- experimenta a imagem em
// resolução completa (com e sem realce de contraste) e, se falhar,
// também a mesma escala reduzida usada na deteção ao vivo. Contra-
// intuitivo, mas real: um código QR nem sempre lê melhor em resolução
// total (ruído do sensor, padrões de moiré) do que numa versão
// ligeiramente reduzida -- por isso o indicador ao vivo podia mostrar
// "encontrado" e a foto capturada, um instante depois, falhar na leitura
// em resolução completa. Reportado pelo utilizador em teste real,
// 2026-09-09.
// ---------------------------------------------------------------------
function decodificarQrComReserva(ctx, w, h) {
  const dadosCompletos = ctx.getImageData(0, 0, w, h);
  if (tentarDecodificarQr(dadosCompletos)) return true;

  const escala = Math.min(1, 960 / w);
  if (escala >= 1) return false; // já era a resolução mais baixa possível
  const canvasReduzido = document.createElement("canvas");
  canvasReduzido.width = Math.round(w * escala);
  canvasReduzido.height = Math.round(h * escala);
  const ctxReduzido = canvasReduzido.getContext("2d");
  ctxReduzido.drawImage(canvasCaptura, 0, 0, canvasReduzido.width, canvasReduzido.height);
  const dadosReduzidos = ctxReduzido.getImageData(0, 0, canvasReduzido.width, canvasReduzido.height);
  return tentarDecodificarQr(dadosReduzidos);
}

// ---------------------------------------------------------------------
// Capturar foto -- comportamento diferente consoante o passo.
// ---------------------------------------------------------------------
document.getElementById("btn-capturar").addEventListener("click", capturarFoto);

function capturarFoto() {
  const w = video.videoWidth;
  const h = video.videoHeight;
  canvasCaptura.width = w;
  canvasCaptura.height = h;
  const ctx = canvasCaptura.getContext("2d");
  ctx.drawImage(video, 0, 0, w, h);

  if (etapaAtual === "qr") {
    qrDetetadoNaFoto = decodificarQrComReserva(ctx, w, h);
    pararCamara();
    canvasCaptura.toBlob(
      (blob) => {
        fotoQrBlob = blob;
        fotoPreviewQr.src = URL.createObjectURL(blob);
        if (repetirApenasQr) {
          // "Repetir esta foto" a partir da revisão -- só esta foto
          // mudou, a do documento mantém-se, volta direto à revisão.
          repetirApenasQr = false;
          mostrarResultadoQr(qrDetetadoNaFoto);
          mostrarTela("revisao");
        } else {
          etapaAtual = "documento";
          abrirCamara();
        }
      },
      "image/jpeg",
      0.92
    );
  } else {
    pararCamara();
    canvasCaptura.toBlob(
      (blob) => {
        fotoDocBlob = blob;
        fotoPreviewDoc.src = URL.createObjectURL(blob);
        cartaoQr.classList.toggle("oculto", !temQr);
        if (temQr) mostrarResultadoQr(qrDetetadoNaFoto);
        mostrarTela("revisao");
      },
      "image/jpeg",
      0.92
    );
  }
}

function mostrarResultadoQr(detetado) {
  if (detetado) {
    resultadoQr.className = "resultado-qr ok";
    resultadoQr.innerHTML = t("qr_lido_html");
  } else {
    resultadoQr.className = "resultado-qr duvida";
    resultadoQr.innerHTML = t("qr_nao_lido_html");
  }
}

// ---------------------------------------------------------------------
// Repetir uma das duas fotos
// ---------------------------------------------------------------------
document.getElementById("btn-repetir-qr").addEventListener("click", () => {
  etapaAtual = "qr";
  repetirApenasQr = true;
  abrirCamara();
});

document.getElementById("btn-repetir-doc").addEventListener("click", () => {
  etapaAtual = "documento";
  abrirCamara();
});

// ---------------------------------------------------------------------
// Juntar as 2 fotos num único PDF (pedido explícito do utilizador,
// 2026-09-09 -- mais simples de receber e já no formato que o
// escritório usa para todos os documentos) -- página 1 é o documento
// completo, página 2 é o close-up do QR (fica disponível para quem for
// processar o documento, mesmo que o QR não saia legível na página 1).
// ---------------------------------------------------------------------
function carregarImagem(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

// ---------------------------------------------------------------------
// Miniaturas por documento (2026-10-15, pedido explícito do utilizador:
// mostrar a imagem do documento em "Ver os meus envios", pequena mas
// suficiente para dar para ampliar e ler). Nunca o documento completo --
// só uma prévia JPEG redimensionada, enviada ao lado do PDF/ficheiro
// real. A resolução (900px no lado maior) é de propósito maior do que
// um ícone de lista: dá para o cliente tocar e ver com algum detalhe,
// sem se tornar pesado (um documento normal, sobretudo texto/talão,
// comprime muito bem em JPEG a esta escala).
// ---------------------------------------------------------------------
const TAMANHO_MINIATURA_MAX = 900;
const QUALIDADE_MINIATURA = 0.72;

function redimensionarParaMiniatura(imagemOuCanvas, larguraNatural, alturaNatural) {
  const escala = Math.min(1, TAMANHO_MINIATURA_MAX / Math.max(larguraNatural, alturaNatural));
  const w = Math.max(1, Math.round(larguraNatural * escala));
  const h = Math.max(1, Math.round(alturaNatural * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(imagemOuCanvas, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", QUALIDADE_MINIATURA);
}

async function gerarMiniaturaDeImagem(blob) {
  const img = await carregarImagem(blob);
  return redimensionarParaMiniatura(img, img.naturalWidth, img.naturalHeight);
}

// pdf.js só é preciso para gerar a miniatura de um PDF escolhido
// diretamente ("PDF já guardado") -- carregado só nesse caso, em vez de
// em toda a visita, para não pesar o arranque da app com uma biblioteca
// que a maioria dos envios (fotos) nunca usa. Versão fixa (não "latest")
// por disciplina normal do projeto -- ver outras bibliotecas já usadas.
const PDFJS_VERSAO = "3.11.174";
const PDFJS_BASE_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSAO}`;
let promessaPdfJs = null;

function carregarPdfJs() {
  if (promessaPdfJs) return promessaPdfJs;
  promessaPdfJs = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${PDFJS_BASE_URL}/pdf.min.js`;
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE_URL}/pdf.worker.min.js`;
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error("Falha a carregar pdf.js"));
    document.head.appendChild(script);
  });
  return promessaPdfJs;
}

async function gerarMiniaturaDePdf(file) {
  const pdfjsLib = await carregarPdfJs();
  const dados = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: dados }).promise;
  const pagina = await pdf.getPage(1);
  const viewportBase = pagina.getViewport({ scale: 1 });
  const escala = Math.min(2, TAMANHO_MINIATURA_MAX / Math.max(viewportBase.width, viewportBase.height));
  const viewport = pagina.getViewport({ scale: escala });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await pagina.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return canvas.toDataURL("image/jpeg", QUALIDADE_MINIATURA);
}

// Gera a miniatura de um documento do lote -- nunca lança exceção para
// fora: uma miniatura é só uma conveniência extra, uma falha a gerá-la
// (PDF corrompido, pdf.js indisponível, etc.) nunca deve impedir o envio
// do documento em si. Devolve null nesse caso -- o histórico mostra só o
// nome, como sempre mostrou antes desta funcionalidade existir.
async function gerarMiniatura(doc) {
  try {
    if (doc.ficheiroPronto) {
      return await gerarMiniaturaDePdf(doc.ficheiroPronto);
    }
    if (doc.fotoDocBlob) {
      return await gerarMiniaturaDeImagem(doc.fotoDocBlob);
    }
    return null;
  } catch (e) {
    console.error("Falha a gerar miniatura (documento segue sem prévia):", e);
    return null;
  }
}

// blobQr é opcional -- null/undefined para um documento sem código QR
// (1 página só). Pedido explícito do utilizador, 2026-09-09.
async function construirPdfDocumento(blobDoc, blobQr) {
  const { jsPDF } = window.jspdf;
  const imgDoc = await carregarImagem(blobDoc);

  // Tamanho de página em mm a partir dos pixels da foto, a ~150dpi --
  // legível, sem gerar um PDF desnecessariamente pesado para enviar por
  // WhatsApp/email.
  const pxParaMm = (px) => (px / 150) * 25.4;

  const doc = new jsPDF({
    orientation: imgDoc.naturalWidth > imgDoc.naturalHeight ? "landscape" : "portrait",
    unit: "mm",
    format: [pxParaMm(imgDoc.naturalWidth), pxParaMm(imgDoc.naturalHeight)],
  });
  doc.addImage(imgDoc, "JPEG", 0, 0, pxParaMm(imgDoc.naturalWidth), pxParaMm(imgDoc.naturalHeight));

  if (blobQr) {
    const imgQr = await carregarImagem(blobQr);
    doc.addPage(
      [pxParaMm(imgQr.naturalWidth), pxParaMm(imgQr.naturalHeight)],
      imgQr.naturalWidth > imgQr.naturalHeight ? "landscape" : "portrait"
    );
    doc.addImage(imgQr, "JPEG", 0, 0, pxParaMm(imgQr.naturalWidth), pxParaMm(imgQr.naturalHeight));
  }

  return doc.output("blob");
}

// ---------------------------------------------------------------------
// Lote -- adicionar o documento em edição à lista, mostrar a lista,
// remover itens, e enviar tudo junto no fim. Pedido explícito do
// utilizador, 2026-09-09.
// ---------------------------------------------------------------------
function renderizarLote() {
  tituloLote.textContent =
    documentos.length === 1 ? t("lote_titulo_1") : t("lote_titulo_n", { n: documentos.length });
  listaLote.innerHTML = "";
  documentos.forEach((doc, indice) => {
    const cartao = document.createElement("div");
    cartao.className = "cartao-lote";

    const imgWrap = document.createElement("div");
    imgWrap.className = "cartao-lote-img";
    if (doc.ficheiroPronto) {
      imgWrap.classList.add("pdf");
      imgWrap.textContent = "PDF";
    } else {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(doc.fotoDocBlob);
      img.alt = t("doc_item", { n: indice + 1 });
      imgWrap.appendChild(img);
    }

    const info = document.createElement("div");
    info.className = "cartao-lote-info";
    const nome = document.createElement("span");
    nome.textContent = t("doc_item", { n: indice + 1 });
    const badge = document.createElement("span");
    if (doc.ficheiroPronto) {
      badge.className = "badge-qr sem";
      badge.textContent = t("badge_ficheiro");
    } else if (!doc.temQr) {
      badge.className = "badge-qr sem";
      badge.textContent = t("badge_sem_qr");
    } else if (doc.qrDetetadoNaFoto) {
      badge.className = "badge-qr ok";
      badge.textContent = t("badge_qr_ok");
    } else {
      badge.className = "badge-qr duvida";
      badge.textContent = t("badge_qr_duvida");
    }
    info.append(nome, badge);

    const btnRemover = document.createElement("button");
    btnRemover.className = "btn-remover-lote";
    btnRemover.setAttribute("aria-label", t("remover_aria", { n: indice + 1 }));
    btnRemover.textContent = "✕";
    btnRemover.addEventListener("click", () => {
      documentos.splice(indice, 1);
      if (documentos.length === 0) {
        mostrarTela("inicio");
      } else {
        renderizarLote();
      }
    });

    cartao.append(imgWrap, info, btnRemover);
    listaLote.appendChild(cartao);
  });
  blocoParCliente.classList.toggle("oculto", !parCliente);
  atualizarMedidorTamanho();
}

// Estimativa do tamanho final -- soma das fotos originais (documento +
// QR), que é um bom substituto do tamanho do PDF gerado (a conversão não
// muda muito o tamanho total, é a mesma imagem só reembrulhada).
function tamanhoEstimadoDocumento(doc) {
  if (doc.ficheiroPronto) return doc.ficheiroPronto.size;
  return (doc.fotoDocBlob ? doc.fotoDocBlob.size : 0) + (doc.fotoQrBlob ? doc.fotoQrBlob.size : 0);
}

function atualizarMedidorTamanho() {
  const total = documentos.reduce((soma, doc) => soma + tamanhoEstimadoDocumento(doc), 0);
  const excedido = total > LIMITE_ENVIO_BYTES;
  const percentagem = Math.min(100, (total / LIMITE_ENVIO_BYTES) * 100);
  medidorPreenchimento.style.width = `${percentagem}%`;
  medidorPreenchimento.classList.toggle("aviso", total > LIMIAR_AVISO_BYTES && !excedido);
  medidorPreenchimento.classList.toggle("excedido", excedido);
  medidorTexto.textContent = `${(total / 1024 / 1024).toFixed(1)} MB / 25 MB`;
  avisoTamanhoLote.classList.toggle("oculto", !excedido);
  btnPartilhar.disabled = excedido;
  return excedido;
}

document.getElementById("btn-adicionar-lote").addEventListener("click", () => {
  documentos.push({ temQr, fotoQrBlob, fotoDocBlob, qrDetetadoNaFoto });
  fotoQrBlob = null;
  fotoDocBlob = null;
  renderizarLote();
  mostrarTela("lote");
});

document.getElementById("btn-adicionar-outro").addEventListener("click", () => {
  mostrarTela("inicio");
});

// ---------------------------------------------------------------------
// Confirmar envio -- o mesmo bug que já existia aqui: navigator.share()
// resolve logo que a app de email/Gmail abre com os ficheiros anexados,
// não quando o cliente toca mesmo em "Enviar" lá dentro. Se ele voltar
// atrás sem enviar, esta app não tem forma de saber -- por isso nunca se
// assume "enviado" sem confirmação explícita aqui. Pedido explícito do
// utilizador, 2026-09-11 (mesmo problema já corrigido na versão PC).
// ---------------------------------------------------------------------
let modoConfirmarAtual = "manual"; // "manual" | "share"
let ultimoFallbackAutomatico = false;

function aplicarTextoConfirmar() {
  const ehShare = modoConfirmarAtual === "share";
  confirmarPassos.classList.toggle("oculto", ehShare);
  confirmarTextoShare.classList.toggle("oculto", !ehShare);
  confirmarTitulo.textContent = ehShare ? t("confirmar_titulo_share") : t("manual_titulo");
  confirmarNota.textContent = ehShare ? t("nota_confirmar_share") : t("nota_manual");
  // "Abrir o email" só faz sentido depois de ter descarregado ficheiros
  // (modo manual) -- em modo partilha nada foi descarregado.
  blocoAbrirEmail.classList.toggle("oculto", ehShare);
  // Só aparece quando se tentou o envio automático pelo servidor primeiro
  // e falhou -- para não alarmar quando é só o caminho normal (telemóvel
  // sem suporte a Web Share, por exemplo).
  avisoFallbackAutomatico.classList.toggle("oculto", !ultimoFallbackAutomatico);
}

function mostrarConfirmar(modo, falhouAutomatico = false) {
  modoConfirmarAtual = modo;
  ultimoFallbackAutomatico = falhouAutomatico;
  aplicarTextoConfirmar();
  mostrarTela("confirmar");
}

// Impressão digital do aparelho -- pedido explícito do utilizador,
// 2026-10-05: quando o token guardado se perde (ver nota grande acima
// sobre o bug do Safari/ITP), não há NENHUM sinal para saber de que
// cliente veio um envio. Isto calcula um sinal adicional, independente de
// localStorage/cookies (por isso sobrevive exatamente ao tipo de perda de
// armazenamento que causa o problema), a partir de características do
// próprio aparelho/navegador -- enviado em TODOS os envios (com token ou
// sem ele), para o escritório poder aprender "esta impressão digital =
// este cliente" enquanto o token funciona, e depois cruzar manualmente
// nos casos em que o token falha. Nunca identifica sozinho com certeza
// (dois aparelhos parecidos podem calhar parecidos) -- só mais um sinal
// para cruzar à mão, nunca para decidir automaticamente.
function calcularImpressaoDigitalAparelho() {
  try {
    const partes = [];
    partes.push(navigator.userAgent || "");
    partes.push(`${screen.width}x${screen.height}x${screen.colorDepth || ""}`);
    partes.push(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    partes.push(navigator.language || "");
    partes.push(String(navigator.hardwareConcurrency || ""));
    partes.push(String(navigator.deviceMemory || ""));
    partes.push(String(window.devicePixelRatio || ""));
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.textBaseline = "top";
      ctx.font = "14px Arial";
      ctx.fillText("ContaClick-fp", 2, 2);
      partes.push(canvas.toDataURL());
    } catch (e) {
      /* sem canvas disponível -- sem problema, fica só sem esta parte */
    }
    const texto = partes.join("|");
    let hash = 0;
    for (let i = 0; i < texto.length; i++) {
      hash = (hash * 31 + texto.charCodeAt(i)) | 0;
    }
    return String(hash);
  } catch (e) {
    return "";
  }
}

// Tenta enviar pelo servidor (Worker + Resend) -- devolve true se o email
// já saiu mesmo, sem precisar de confirmação manual do cliente. Nunca
// lança exceção para fora: qualquer falha (rede, Worker em baixo, lote
// grande demais) devolve false e enviarLote() cai para o fluxo antigo.
async function tentarEnvioAutomatico(ficheiros, miniaturas) {
  try {
    const formData = new FormData();
    for (const ficheiro of ficheiros) {
      formData.append("files", ficheiro, ficheiro.name);
    }
    if (tokenCliente) formData.append("token", tokenCliente);
    if (parCliente && empresaEscolhida) formData.append("empresa_escolhida", empresaEscolhida);
    formData.append("fp", calcularImpressaoDigitalAparelho());
    if (miniaturas && Object.keys(miniaturas).length > 0) {
      formData.append("miniaturas", JSON.stringify(miniaturas));
    }
    const resposta = await fetch(WORKER_URL, { method: "POST", body: formData });
    return resposta.ok;
  } catch (e) {
    console.error("Envio automático falhou, a cair para o modo manual:", e);
    return false;
  }
}

document.getElementById("btn-confirmar-enviei").addEventListener("click", () => {
  documentos = [];
  mostrarTela("concluido");
});
document.getElementById("btn-confirmar-nao").addEventListener("click", () => {
  mostrarTela("lote"); // documentos continua intacto -- nada foi limpo
});
document.getElementById("btn-abrir-email").addEventListener("click", () => {
  const assunto = encodeURIComponent(t("email_assunto"));
  const corpo = encodeURIComponent(t("email_corpo"));
  window.location.href = `mailto:${EMAIL_DESTINO}?subject=${assunto}&body=${corpo}`;
});

const btnPartilhar = document.getElementById("btn-partilhar");

async function enviarLote() {
  if (documentos.length === 0) return;
  if (atualizarMedidorTamanho()) return; // lote grande demais -- botão já ficou desativado, defesa extra
  if (parCliente && !empresaEscolhida) {
    alert(t("par_cliente_obrigatorio"));
    return;
  }
  const textoOriginal = btnPartilhar.textContent;
  btnPartilhar.textContent = t("preparar");
  btnPartilhar.disabled = true;

  const hoje = new Date().toISOString().slice(0, 10);
  const baseNome = `${t("nome_ficheiro")}_${hoje}`;
  // Reserva os nomes ANTES de gerar os PDFs (em vez de dentro do
  // Promise.all, que corre tudo em paralelo) -- escolher o nome livre
  // tem de ser sequencial, senão duas fotos do mesmo lote podiam ler o
  // histórico ao mesmo tempo e escolher o mesmo "primeiro nome livre"
  // uma da outra. Não reserva nada para "ficheiroPronto" -- esse mantém
  // sempre o nome original do próprio ficheiro.
  const nomesReservados = new Set(nomesJaEnviados);
  function escolherNomeUnico() {
    let candidato = `${baseNome}.pdf`;
    let contador = 1;
    while (nomesReservados.has(candidato)) {
      candidato = `${baseNome}_${contador}.pdf`;
      contador++;
    }
    nomesReservados.add(candidato);
    return candidato;
  }
  const nomesEscolhidos = documentos.map((doc) => (doc.ficheiroPronto ? null : escolherNomeUnico()));

  let ficheiros;
  try {
    ficheiros = await Promise.all(
      documentos.map(async (doc, indice) => {
        // Um PDF já escolhido pelo cliente ("Já tenho o ficheiro") vai
        // direto, sem reconstrução nenhuma -- só uma foto (capturada ou
        // escolhida da galeria) precisa de ser embrulhada num PDF.
        if (doc.ficheiroPronto) return doc.ficheiroPronto;
        const pdfBlob = await construirPdfDocumento(doc.fotoDocBlob, doc.fotoQrBlob);
        return new File([pdfBlob], nomesEscolhidos[indice], { type: "application/pdf" });
      })
    );
  } catch (e) {
    console.error("Erro a construir os PDFs:", e);
    btnPartilhar.textContent = textoOriginal;
    btnPartilhar.disabled = false;
    alert(t("erro_pdf"));
    return;
  }

  // Miniaturas (ver gerarMiniatura acima) -- geradas depois dos PDFs,
  // mesma ordem/índice de "documentos" e "ficheiros", por isso o nome
  // final (já resolvido acima, com sufixo de colisão se preciso) está
  // sempre certo. Nunca bloqueia o envio: uma falha individual aqui só
  // tira essa miniatura do mapa, nunca o documento do lote.
  const miniaturas = {};
  await Promise.all(
    documentos.map(async (doc, indice) => {
      const miniatura = await gerarMiniatura(doc);
      if (miniatura) miniaturas[ficheiros[indice].name] = miniatura;
    })
  );

  btnPartilhar.textContent = t("a_enviar");
  const enviouAutomaticamente = await tentarEnvioAutomatico(ficheiros, miniaturas);
  btnPartilhar.textContent = textoOriginal;
  btnPartilhar.disabled = false;

  if (enviouAutomaticamente) {
    documentos = [];
    empresaEscolhida = null; // próximo lote volta a pedir a escolha, nunca assume a anterior
    mostrarTela("concluido");
    // Atualiza a lista de nomes conhecidos com o que acabou de sair --
    // sem isto, um 2º lote enviado ainda na mesma visita só ficava
    // protegido pelos nomes reservados NESTE envio (nomesReservados,
    // local à função), não pelos nomes que o servidor já confirmou.
    carregarNomesJaEnviados();
    return;
  }

  // "mailto: + descarregar" (tentado antes, 2026-09-09) foi abandonado --
  // confirmado em teste real que os emails chegavam SEM anexo nenhum.
  // "mailto:" nunca anexa ficheiros, é uma limitação de segurança dos
  // browsers, não há como contornar. O Web Share API (navigator.share)
  // suporta vários ficheiros na mesma partilha -- todo o lote sai junto
  // numa única escolha de app, sem repetir o processo por documento.
  // IMPORTANTE: share() resolver só quer dizer que a app de email abriu
  // com os ficheiros anexados -- não que o cliente enviou mesmo a
  // mensagem lá dentro. Por isso não se assume "enviado" aqui, ver
  // mostrarConfirmar().
  if (navigator.canShare && navigator.canShare({ files: ficheiros })) {
    try {
      await navigator.share({
        files: ficheiros,
        title: t("share_title"),
        text: t("share_text", { email: EMAIL_DESTINO }),
      });
      mostrarConfirmar("share", true);
      return;
    } catch (e) {
      if (e && e.name === "AbortError") {
        return; // cancelou -- fica no ecrã de lote, com os documentos intactos.
      }
      console.error("Erro a partilhar:", e);
      // cai para o modo manual abaixo
    }
  }

  // Sem suporte a partilha de ficheiros (raro em telemóvel, comum em
  // browser de computador) -- descarrega os PDFs e mostra os passos.
  for (const ficheiro of ficheiros) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(ficheiro);
    a.download = ficheiro.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  mostrarConfirmar("manual", true);
}

btnPartilhar.addEventListener("click", enviarLote);

document.getElementById("btn-cancelar-lote").addEventListener("click", () => {
  if (documentos.length === 0) return;
  if (!confirm(t("confirmar_cancelar_lote"))) return;
  documentos = [];
  mostrarTela("inicio");
});

// ---------------------------------------------------------------------
// Início / novo documento / terminar / erro
// ---------------------------------------------------------------------
function iniciarNovoDocumento(comQr) {
  temQr = comQr;
  etapaAtual = comQr ? "qr" : "documento";
  repetirApenasQr = false;
  fotoQrBlob = null;
  fotoDocBlob = null;
  abrirCamara();
}

document.getElementById("btn-iniciar-com-qr").addEventListener("click", () => iniciarNovoDocumento(true));
document.getElementById("btn-iniciar-sem-qr").addEventListener("click", () => iniciarNovoDocumento(false));

// ---------------------------------------------------------------------
// "PDF já guardado" / "Foto da galeria" -- o cliente pode escolher um
// ficheiro já existente no telemóvel (ex: anexo de email, foto tirada
// antes de abrir a app), em vez de ser obrigado a fotografar na hora com
// a câmara ao vivo. Pedido explícito do utilizador, 2026-09-15: "e se a
// foto já existir ou o cliente já tiver o pdf no telemóvel?"
//
// DOIS botões/inputs separados, com "accept" diferente, de propósito
// (2026-09-15, correção depois do 1º teste real): um único input com
// accept="application/pdf,image/*" continua a mostrar a opção de Câmara
// no seletor nativo do Android sempre que o accept inclui imagens --
// não há forma de esconder isso a partir da app. Um input só com
// accept="application/pdf" NUNCA mostra Câmara (não é um tipo que a
// câmara produza), vai direto a Ficheiros -- resolve por completo o
// caso do PDF. Para a foto já temos "Sem código QR" para fotografar na
// hora; este botão é só para quando a foto já existe na galeria -- a
// Câmara pode continuar a aparecer aí como atalho do próprio sistema,
// mas o cliente escolhe a Galeria/Fotos à mesma.
//
// Um PDF escolhido vai direto para o lote, sem passar por
// construirPdfDocumento() (já está pronto); uma foto tem o mesmo
// tratamento que o fluxo "Sem código QR" (1 imagem, 1 página) -- o QR,
// se existir, continua a ser lido pelo escritório a partir do PDF final,
// mesmo sem confirmação aqui do lado do cliente.
// ---------------------------------------------------------------------
function processarFicheirosEscolhidos(ficheirosEscolhidos) {
  if (ficheirosEscolhidos.length === 0) return;
  for (const ficheiro of ficheirosEscolhidos) {
    const ehPdf = ficheiro.type === "application/pdf" || ficheiro.name.toLowerCase().endsWith(".pdf");
    if (ehPdf) {
      documentos.push({ ficheiroPronto: ficheiro, temQr: null, fotoQrBlob: null, fotoDocBlob: null, qrDetetadoNaFoto: false });
    } else {
      documentos.push({ ficheiroPronto: null, temQr: false, fotoQrBlob: null, fotoDocBlob: ficheiro, qrDetetadoNaFoto: false });
    }
  }
  renderizarLote();
  mostrarTela("lote");
}

document.getElementById("btn-iniciar-pdf").addEventListener("click", () => {
  document.getElementById("input-pdf").click();
});
document.getElementById("btn-iniciar-galeria").addEventListener("click", () => {
  document.getElementById("input-galeria").click();
});

for (const idInput of ["input-pdf", "input-galeria"]) {
  document.getElementById(idInput).addEventListener("change", (evento) => {
    const ficheirosEscolhidos = Array.from(evento.target.files || []);
    evento.target.value = ""; // permite escolher o mesmo ficheiro outra vez mais tarde
    processarFicheirosEscolhidos(ficheirosEscolhidos);
  });
}

// O texto do ecrã inicial muda consoante já haja (ou não) documentos no
// lote à espera -- ver mostrarTela().
function atualizarTextoInicio() {
  if (documentos.length > 0) {
    tituloInicio.textContent = t("inicio_titulo_mais");
    textoInicio.textContent = t("inicio_texto_mais", { docs: fragDocs(documentos.length) });
  } else {
    tituloInicio.textContent = t("inicio_titulo");
    textoInicio.textContent = t("inicio_texto");
  }
}

document.getElementById("btn-novo-documento").addEventListener("click", () => {
  fotoQrBlob = null;
  fotoDocBlob = null;
  mostrarTela("inicio");
});
document.getElementById("btn-terminar").addEventListener("click", () => {
  documentos = [];
  fotoQrBlob = null;
  fotoDocBlob = null;
  mostrarTela("inicio");
});

document.getElementById("btn-tentar-de-novo").addEventListener("click", abrirCamara);

// ---------------------------------------------------------------------
// Seletor de língua (PT / EN) -- ver definirIdioma() e i18n.js.
// ---------------------------------------------------------------------
document.querySelectorAll(".selector-idioma button").forEach((b) => {
  b.addEventListener("click", () => definirIdioma(b.dataset.idioma));
});
definirIdioma(idioma); // aplica a língua inicial (guardada ou a do telemóvel)

// ---------------------------------------------------------------------
// Service worker (instalação da PWA / cache básica)
// ---------------------------------------------------------------------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch((e) => {
      console.error("Falha ao registar service worker:", e);
    });
  });
}

// ---------------------------------------------------------------------
// "Fixar app no ecrã principal" -- pedido explícito do utilizador,
// 2026-09-09, para não depender do cliente encontrar isto sozinho no
// menu do browser.
//
// Android/Chrome: o browser dispara "beforeinstallprompt" quando a app
// cumpre os requisitos de instalação (manifest válido, HTTPS, service
// worker) -- guarda esse evento e usa-o quando o cliente tocar no botão.
// iOS/Safari nunca dispara este evento (Apple não expõe esta API por
// código nenhum) -- nesse caso mostra-se antes o texto com os passos
// manuais ("Partilhar" -> "Adicionar ao Ecrã Principal").
// Se a app já estiver a correr instalada (modo standalone), não faz
// sentido mostrar nenhum dos dois.
// ---------------------------------------------------------------------
const btnInstalar = document.getElementById("btn-instalar");
const notaInstalarIos = document.getElementById("nota-instalar-ios");
let promptInstalacaoDiferido = null;

function aCorrerInstalada() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true // Safari iOS
  );
}

const ehIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

if (!aCorrerInstalada()) {
  if (ehIos) {
    notaInstalarIos.classList.remove("oculto");
  } else {
    window.addEventListener("beforeinstallprompt", (evento) => {
      evento.preventDefault();
      promptInstalacaoDiferido = evento;
      btnInstalar.classList.remove("oculto");
    });
  }
}

btnInstalar.addEventListener("click", async () => {
  if (!promptInstalacaoDiferido) return;
  promptInstalacaoDiferido.prompt();
  await promptInstalacaoDiferido.userChoice;
  promptInstalacaoDiferido = null;
  btnInstalar.classList.add("oculto");
});

window.addEventListener("appinstalled", () => {
  btnInstalar.classList.add("oculto");
});

// ---------------------------------------------------------------------
// Histórico de envios (2026-09-14) -- só visível com um link pessoal (ver
// lerTokenCliente() acima). Mostra o que já saiu por este link, lido
// diretamente do Worker (ver contaclick-worker/src/index.js, /historico).
// ---------------------------------------------------------------------
const btnVerHistorico = document.getElementById("btn-ver-historico");
const listaHistorico = document.getElementById("lista-historico");
const historicoVazio = document.getElementById("historico-vazio");
const btnHistoricoVoltar = document.getElementById("btn-historico-voltar");

if (tokenCliente) {
  btnVerHistorico.classList.remove("oculto");
}

function formatarTamanhoHistorico(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

btnVerHistorico.addEventListener("click", async () => {
  mostrarTela("historico");
  listaHistorico.innerHTML = "";
  historicoVazio.classList.add("oculto");
  try {
    const resposta = await fetch(`${WORKER_BASE_URL}/historico?token=${encodeURIComponent(tokenCliente)}`);
    const dados = await resposta.json();
    const envios = dados.envios || [];
    if (envios.length === 0) {
      historicoVazio.classList.remove("oculto");
      return;
    }
    envios.forEach((envio) => {
      const item = document.createElement("div");
      item.className = "item-historico";

      // Apagar da lista (2026-10-15, pedido explícito do utilizador) --
      // nunca apaga a sério do lado do escritório (/admin continua a ver
      // tudo), só esconde da PRÓPRIA lista deste cliente -- ver
      // /apagar-envio em contaclick-worker/src/index.js.
      const cabecalho = document.createElement("div");
      cabecalho.className = "cabecalho-item-historico";
      const btnApagar = document.createElement("button");
      btnApagar.className = "btn-apagar-historico";
      btnApagar.setAttribute("aria-label", t("historico_apagar"));
      btnApagar.textContent = "🗑";
      btnApagar.addEventListener("click", async () => {
        if (!confirm(t("historico_confirmar_apagar"))) return;
        btnApagar.disabled = true;
        try {
          const resposta = await fetch(`${WORKER_BASE_URL}/apagar-envio`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: tokenCliente, id: envio.id }),
          });
          if (resposta.ok) {
            item.remove();
            if (!listaHistorico.children.length) historicoVazio.classList.remove("oculto");
          } else {
            btnApagar.disabled = false;
          }
        } catch (e) {
          console.error("Falha a apagar envio do histórico:", e);
          btnApagar.disabled = false;
        }
      });
      cabecalho.appendChild(btnApagar);
      item.appendChild(cabecalho);

      const lista = document.createElement("div");
      lista.className = "lista-ficheiros";
      envio.ficheiros.forEach((nome) => {
        const linha = document.createElement("div");
        linha.className = "ficheiro-historico";
        const miniatura = envio.miniaturas && envio.miniaturas[nome];
        if (miniatura) {
          const btn = document.createElement("button");
          btn.className = "miniatura-wrap";
          btn.setAttribute("aria-label", t("historico_toque_ampliar"));
          const img = document.createElement("img");
          img.src = miniatura;
          img.alt = "";
          btn.appendChild(img);
          btn.addEventListener("click", () => abrirVisualizadorMiniatura(miniatura));
          linha.appendChild(btn);
        } else {
          const semImagem = document.createElement("div");
          semImagem.className = "miniatura-wrap sem-imagem";
          semImagem.textContent = "PDF";
          linha.appendChild(semImagem);
        }
        const nomeEl = document.createElement("span");
        nomeEl.className = "nome-ficheiro";
        nomeEl.textContent = nome;
        linha.appendChild(nomeEl);
        lista.appendChild(linha);
      });

      const meta = document.createElement("div");
      meta.className = "meta";
      const data = new Date(envio.enviado_em).toLocaleString(idioma === "en" ? "en-GB" : "pt-PT");
      meta.textContent = t("historico_item_meta", {
        tamanho: formatarTamanhoHistorico(envio.tamanho_bytes),
        data,
      });
      item.append(lista, meta);
      listaHistorico.appendChild(item);
    });
  } catch (e) {
    console.error("Falha a carregar o histórico:", e);
    historicoVazio.classList.remove("oculto");
  }
});

btnHistoricoVoltar.addEventListener("click", () => mostrarTela("inicio"));

// ---------------------------------------------------------------------
// Documentos publicados pelo escritório (2026-12-22) -- sentido inverso
// do envio normal: o escritório escolhe documentos (certidão de não
// dívida, guia de pagamento...) no GaveConta e publica-os aqui, lidos
// diretamente do Worker (ver contaclick-worker/src/index.js, /documentos
// e /documentos/descarregar). Mesmo padrão de visibilidade/estrutura do
// histórico de envios acima, nunca duplicado -- só o sentido dos dados
// é que é diferente.
// ---------------------------------------------------------------------
const btnVerDocumentos = document.getElementById("btn-ver-documentos");
const listaDocumentos = document.getElementById("lista-documentos");
const documentosVazio = document.getElementById("documentos-vazio");
const btnDocumentosVoltar = document.getElementById("btn-documentos-voltar");

if (tokenCliente) {
  btnVerDocumentos.classList.remove("oculto");
}

// Pastas por tipo (2026-12-23, pedido explícito do utilizador): "as
// diferentes guias ficariam nas respetivas pastas, tal como o RCBE ou
// os futuros documentos que venhamos a colocar disponíveis, só os que
// são avulso ficariam sem pasta". A chave é doc.tipo_documento (ver
// contaclick_pedidos.py/aba_partilhar_documentos_mixin.py -- só vem
// preenchido quando o GaveConta sabe o tipo com confiança; None/
// desconhecido fica "avulso", listado direto, sem pasta). Reaproveita
// as mesmas chaves i18n já usadas no ecrã "Pedir um documento", nunca
// duplica o texto.
const I18N_PASTA_POR_TIPO = {
  GUIA_AT_IRS: "pedir_doc_tipo_irs",
  GUIA_AT_IVA: "pedir_doc_tipo_iva",
  GUIA_SS_TSU: "pedir_doc_tipo_ss",
  RCBE: "pedir_doc_tipo_rcbe",
};

function criarItemDocumento(doc) {
  const item = document.createElement("div");
  item.className = "item-historico";

  // Apagar da lista (2026-12-22, pedido explícito do utilizador) --
  // mesmo princípio do histórico de envios acima: nunca apaga a sério
  // do lado do escritório, só esconde da PRÓPRIA lista deste cliente
  // -- ver /documentos/esconder em contaclick-worker/src/index.js.
  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-item-historico";
  const btnApagar = document.createElement("button");
  btnApagar.className = "btn-apagar-historico";
  btnApagar.setAttribute("aria-label", t("documentos_apagar"));
  btnApagar.textContent = "🗑";
  btnApagar.addEventListener("click", async () => {
    if (!confirm(t("documentos_confirmar_apagar"))) return;
    btnApagar.disabled = true;
    try {
      const resposta = await fetch(`${WORKER_BASE_URL}/documentos/esconder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenCliente, id: doc.id }),
      });
      if (resposta.ok) {
        removerItemDocumento(item);
      } else {
        btnApagar.disabled = false;
      }
    } catch (e) {
      console.error("Falha a esconder documento:", e);
      btnApagar.disabled = false;
    }
  });
  cabecalho.appendChild(btnApagar);
  item.appendChild(cabecalho);

  const lista = document.createElement("div");
  lista.className = "lista-ficheiros";
  const linha = document.createElement("div");
  linha.className = "ficheiro-historico";
  if (doc.miniatura) {
    const btnMiniatura = document.createElement("button");
    btnMiniatura.className = "miniatura-wrap";
    btnMiniatura.setAttribute("aria-label", t("historico_toque_ampliar"));
    const img = document.createElement("img");
    img.src = doc.miniatura;
    img.alt = "";
    btnMiniatura.appendChild(img);
    btnMiniatura.addEventListener("click", () => abrirVisualizadorMiniatura(doc.miniatura));
    linha.appendChild(btnMiniatura);
  } else {
    const semImagem = document.createElement("div");
    semImagem.className = "miniatura-wrap sem-imagem";
    semImagem.textContent = "PDF";
    linha.appendChild(semImagem);
  }
  const nomeEl = document.createElement("a");
  nomeEl.className = "nome-ficheiro";
  nomeEl.textContent = doc.nome_ficheiro;
  nomeEl.href = `${WORKER_BASE_URL}/documentos/descarregar?token=${encodeURIComponent(tokenCliente)}&id=${doc.id}`;
  linha.appendChild(nomeEl);
  lista.appendChild(linha);
  item.appendChild(lista);

  const meta = document.createElement("div");
  meta.className = "meta";
  const data = new Date(doc.publicado_em).toLocaleString(idioma === "en" ? "en-GB" : "pt-PT");
  meta.textContent = t("documentos_item_meta", {
    tamanho: formatarTamanhoHistorico(doc.tamanho_bytes),
    data,
  });
  item.appendChild(meta);

  return item;
}

function removerItemDocumento(item) {
  const pastaConteudo = item.closest(".pasta-conteudo");
  item.remove();
  if (pastaConteudo && !pastaConteudo.children.length) {
    const pasta = pastaConteudo.closest(".pasta-documentos");
    if (pasta) pasta.remove();
  }
  if (!listaDocumentos.querySelector(".item-historico")) {
    documentosVazio.classList.remove("oculto");
  }
}

function criarPastaDocumentos(chaveI18n, docsDoTipo) {
  const pasta = document.createElement("div");
  pasta.className = "pasta-documentos";

  const cabecalho = document.createElement("button");
  cabecalho.className = "pasta-cabecalho";

  const iconePasta = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  iconePasta.setAttribute("class", "icone-pasta");
  iconePasta.setAttribute("viewBox", "0 0 24 24");
  iconePasta.setAttribute("fill", "none");
  iconePasta.setAttribute("stroke", "currentColor");
  iconePasta.setAttribute("stroke-width", "1.8");
  iconePasta.setAttribute("stroke-linecap", "round");
  iconePasta.setAttribute("stroke-linejoin", "round");
  iconePasta.setAttribute("aria-hidden", "true");
  const caminhoPasta = document.createElementNS("http://www.w3.org/2000/svg", "path");
  caminhoPasta.setAttribute("d", "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z");
  iconePasta.appendChild(caminhoPasta);

  const nomePasta = document.createElement("span");
  nomePasta.className = "pasta-nome";
  nomePasta.textContent = t(chaveI18n);

  const contagemPasta = document.createElement("span");
  contagemPasta.className = "pasta-contagem";
  contagemPasta.textContent = String(docsDoTipo.length);

  const setaPasta = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  setaPasta.setAttribute("class", "icone-seta-pasta");
  setaPasta.setAttribute("viewBox", "0 0 24 24");
  setaPasta.setAttribute("fill", "none");
  setaPasta.setAttribute("stroke", "currentColor");
  setaPasta.setAttribute("stroke-width", "1.8");
  setaPasta.setAttribute("stroke-linecap", "round");
  setaPasta.setAttribute("stroke-linejoin", "round");
  setaPasta.setAttribute("aria-hidden", "true");
  const caminhoSeta = document.createElementNS("http://www.w3.org/2000/svg", "path");
  caminhoSeta.setAttribute("d", "m9 6 6 6-6 6");
  setaPasta.appendChild(caminhoSeta);

  cabecalho.append(iconePasta, nomePasta, contagemPasta, setaPasta);

  const conteudo = document.createElement("div");
  conteudo.className = "pasta-conteudo oculto";
  docsDoTipo.forEach((doc) => conteudo.appendChild(criarItemDocumento(doc)));

  cabecalho.addEventListener("click", () => {
    conteudo.classList.toggle("oculto");
    pasta.classList.toggle("pasta-aberta");
  });

  pasta.append(cabecalho, conteudo);
  return pasta;
}

btnVerDocumentos.addEventListener("click", async () => {
  mostrarTela("documentos");
  listaDocumentos.innerHTML = "";
  documentosVazio.classList.add("oculto");
  try {
    const resposta = await fetch(`${WORKER_BASE_URL}/documentos?token=${encodeURIComponent(tokenCliente)}`);
    const dados = await resposta.json();
    const docs = dados.documentos || [];
    if (docs.length === 0) {
      documentosVazio.classList.remove("oculto");
      return;
    }

    // Avulsos (sem tipo reconhecido) ficam listados diretamente, sem
    // pasta; os restantes agrupam-se por tipo, uma pasta por tipo, na
    // ordem em que aparecem (o mais recente de cada tipo primeiro, já
    // que `docs` vem ordenado por publicado_em DESC do Worker).
    const porTipo = new Map();
    docs.forEach((doc) => {
      const chaveI18n = doc.tipo_documento && I18N_PASTA_POR_TIPO[doc.tipo_documento];
      if (!chaveI18n) {
        listaDocumentos.appendChild(criarItemDocumento(doc));
        return;
      }
      if (!porTipo.has(doc.tipo_documento)) porTipo.set(doc.tipo_documento, []);
      porTipo.get(doc.tipo_documento).push(doc);
    });
    porTipo.forEach((docsDoTipo, tipo) => {
      listaDocumentos.appendChild(criarPastaDocumentos(I18N_PASTA_POR_TIPO[tipo], docsDoTipo));
    });
  } catch (e) {
    console.error("Falha a carregar os documentos:", e);
    documentosVazio.classList.remove("oculto");
  }
});

btnDocumentosVoltar.addEventListener("click", () => mostrarTela("inicio"));

// ---------------------------------------------------------------------
// Pedir um documento (2026-12-22) -- sentido ainda mais invertido: o
// cliente escolhe um tipo (Guia IRS/IVA/SS) e como o quer receber, o
// GaveConta encontra e publica sozinho em segundo plano (ver
// contaclick_pedidos.py), sem nenhuma ação do escritório. Esta tela tem
// 3 sub-blocos que se mostram/escondem em sequência (tipo -> entrega ->
// confirmado), nunca 3 telas separadas -- mais simples de reiniciar
// sempre que a tela é aberta de novo.
// ---------------------------------------------------------------------
const btnPedirDocumento = document.getElementById("btn-pedir-documento");
const pedirDocPassoTipo = document.getElementById("pedir-doc-passo-tipo");
const pedirDocPassoEntrega = document.getElementById("pedir-doc-passo-entrega");
const pedirDocPassoConfirmado = document.getElementById("pedir-doc-passo-confirmado");
const pedirDocErro = document.getElementById("pedir-doc-erro");
const btnPedirDocVoltar = document.getElementById("btn-pedir-doc-voltar");
const btnPedirDocVerDocumentos = document.getElementById("btn-pedir-doc-ver-documentos");

if (tokenCliente) {
  btnPedirDocumento.classList.remove("oculto");
}

let tipoDocumentoEscolhido = null;

function reiniciarTelaPedirDocumento() {
  tipoDocumentoEscolhido = null;
  pedirDocPassoTipo.classList.remove("oculto");
  pedirDocPassoEntrega.classList.add("oculto");
  pedirDocPassoConfirmado.classList.add("oculto");
  pedirDocErro.classList.add("oculto");
}

btnPedirDocumento.addEventListener("click", () => {
  reiniciarTelaPedirDocumento();
  mostrarTela("pedir-documento");
});

document.querySelectorAll(".btn-pedir-tipo").forEach((botao) => {
  botao.addEventListener("click", () => {
    tipoDocumentoEscolhido = botao.dataset.tipo;
    pedirDocPassoTipo.classList.add("oculto");
    pedirDocPassoEntrega.classList.remove("oculto");
  });
});

async function enviarPedidoDocumento(comEmail) {
  pedirDocErro.classList.add("oculto");
  try {
    const resposta = await fetch(`${WORKER_BASE_URL}/pedir-documento`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenCliente, tipo_documento: tipoDocumentoEscolhido, enviar_email: comEmail }),
    });
    if (!resposta.ok) throw new Error("resposta não ok");
    pedirDocPassoEntrega.classList.add("oculto");
    pedirDocPassoConfirmado.classList.remove("oculto");
  } catch (e) {
    console.error("Falha a enviar pedido de documento:", e);
    pedirDocErro.classList.remove("oculto");
  }
}

document.getElementById("btn-pedir-so-contaclick").addEventListener("click", () => enviarPedidoDocumento(false));
document.getElementById("btn-pedir-contaclick-email").addEventListener("click", () => enviarPedidoDocumento(true));
btnPedirDocVerDocumentos.addEventListener("click", () => btnVerDocumentos.click());
btnPedirDocVoltar.addEventListener("click", () => mostrarTela("inicio"));

// ---------------------------------------------------------------------
// Visualizador de miniatura (zoom) -- ver nota no CSS (visualizador-
// miniatura) sobre o zoom em si ser o pinch nativo do browser.
// ---------------------------------------------------------------------
const visualizadorMiniatura = document.getElementById("visualizador-miniatura");
const imagemVisualizador = document.getElementById("imagem-visualizador");

function abrirVisualizadorMiniatura(src) {
  imagemVisualizador.src = src;
  visualizadorMiniatura.classList.remove("oculto");
}
function fecharVisualizadorMiniatura() {
  visualizadorMiniatura.classList.add("oculto");
  imagemVisualizador.src = "";
}
document.getElementById("btn-fechar-visualizador").addEventListener("click", fecharVisualizadorMiniatura);
visualizadorMiniatura.addEventListener("click", (e) => {
  if (e.target === visualizadorMiniatura) fecharVisualizadorMiniatura();
});
