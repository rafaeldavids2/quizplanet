// =========================================================
// QUIZ ESPACIAL - PLANETÁRIO UFSM
// Lógica principal do jogo
// =========================================================

// ---------- CONFIGURAÇÕES GERAIS (edite à vontade) ----------
const PERGUNTAS_POR_RODADA = 10;      // quantas perguntas em cada partida
const EMBARALHAR_ALTERNATIVAS = true; // true = embaralha a ordem das 5 opções a cada pergunta

// Banco de perguntas que o quiz usa de fato. Começa com o banco local
// (js/questions.js) e é substituído automaticamente pelo conteúdo da aba
// "Perguntas" da planilha, se ela existir e responder a tempo — ver
// buscarPerguntasDaPlanilha() mais abaixo. Assim, o quiz sempre funciona
// (mesmo offline ou sem a planilha configurada), mas usa a versão mais
// atual editada pelo operador quando ela está disponível.
let PERGUNTAS_ATUAIS = QUESTIONS;

// ---------- ESTADO DO JOGO ----------
let estado = {
  perguntasDaRodada: [],
  indiceAtual: 0,
  acertos: 0,
  cadastro: { nome: "", contato: "", rede: "" }
};

// ---------- ELEMENTOS ----------
const telas = {
  abertura: document.getElementById("tela-abertura"),
  cadastro: document.getElementById("tela-cadastro"),
  jogo: document.getElementById("tela-jogo"),
  resultado: document.getElementById("tela-resultado"),
};

function mostrarTela(nomeTela) {
  Object.values(telas).forEach(t => t.classList.remove("ativa"));
  telas[nomeTela].classList.add("ativa");

  // O botão "Ranking" só aparece na tela inicial (abertura).
  const btnRankingTopo = document.getElementById("btn-ranking-global");
  if (btnRankingTopo) {
    btnRankingTopo.classList.toggle("visivel", nomeTela === "abertura");
  }
}

// ---------- UTILITÁRIOS ----------
function embaralhar(array) {
  const copia = [...array];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function sortearPerguntas(banco, quantidade) {
  return embaralhar(banco).slice(0, quantidade);
}

// =========================================================
// CÉU ESTRELADO DE FUNDO (gerado uma vez, ao carregar)
// =========================================================
function gerarCeuEstrelado() {
  const svgNS = "http://www.w3.org/2000/svg";
  const ceu = document.getElementById("ceu-estrelado");
  const largura = window.innerWidth;
  const altura = window.innerHeight;
  ceu.setAttribute("viewBox", `0 0 ${largura} ${altura}`);

  // Estrelas de tamanhos e brilhos variados, em três camadas de profundidade
  const camadas = [
    { quantidade: 70, raioMin: 0.5, raioMax: 1.1, opacidadeMax: 0.5 },
    { quantidade: 40, raioMin: 1, raioMax: 1.7, opacidadeMax: 0.75 },
    { quantidade: 18, raioMin: 1.6, raioMax: 2.4, opacidadeMax: 1 },
  ];

  camadas.forEach((camada, indiceCamada) => {
    for (let i = 0; i < camada.quantidade; i++) {
      const estrela = document.createElementNS(svgNS, "circle");
      const raio = camada.raioMin + Math.random() * (camada.raioMax - camada.raioMin);
      estrela.setAttribute("cx", Math.random() * largura);
      estrela.setAttribute("cy", Math.random() * altura);
      estrela.setAttribute("r", raio.toFixed(2));
      estrela.setAttribute("fill", "#ECEEF6");
      const opacidadeBase = 0.25 + Math.random() * camada.opacidadeMax;
      estrela.setAttribute("opacity", opacidadeBase.toFixed(2));
      if (indiceCamada === 2) {
        estrela.style.animation = `cintilarEstrela ${3 + Math.random() * 4}s ease-in-out ${Math.random() * 3}s infinite`;
      }
      ceu.appendChild(estrela);
    }
  });

  // Injeta a animação de cintilação (uma vez só)
  if (!document.getElementById("estilo-cintilar")) {
    const estilo = document.createElement("style");
    estilo.id = "estilo-cintilar";
    estilo.textContent = `
      @keyframes cintilarEstrela {
        0%, 100% { opacity: 0.35; }
        50%      { opacity: 0.95; }
      }
    `;
    document.head.appendChild(estilo);
  }
}

gerarCeuEstrelado();
window.addEventListener("resize", () => {
  const ceu = document.getElementById("ceu-estrelado");
  ceu.innerHTML = "";
  gerarCeuEstrelado();
});

// =========================================================
// CONSTELAÇÕES DECORATIVAS (tela inicial) — se adaptam a qualquer formato
// =========================================================
// Cada constelação é ancorada por uma posição percentual da tela
// (xPercent/yPercent) e desenhada a partir de coordenadas locais fixas
// (dx/dy, em pixels, relativas à âncora). Assim, em vez de depender de um
// viewBox de proporção fixa (que cortava tudo fora do centro quando a tela
// ficava em retrato), a posição de cada constelação é recalculada com base
// no tamanho real da tela — sempre visível, em qualquer orientação.
const DADOS_CONSTELACOES_DECORATIVAS = [
  {
    nome: "Cruzeiro do Sul", xPercent: 15, yPercent: 10,
    linhas: [[0, 0, 0, 130], [-55, 55, 60, 50], [-20, 40, 0, 70]],
    pontos: [{ dx: 0, dy: 0, r: 3.6, anim: true }, { dx: 60, dy: 50, r: 2.6 }, { dx: 0, dy: 130, r: 3.2 }, { dx: -55, dy: 55, r: 2.6 }, { dx: -20, dy: 40, r: 1.8 }],
    textoDx: 0, textoDy: 152,
  },
  {
    nome: "Ursa Maior", xPercent: 78, yPercent: 15,
    linhas: [[-80, 50, -38, 22], [-38, 22, 0, 0], [0, 0, 45, -12], [45, -12, 75, 15], [75, 15, 38, 45], [38, 45, 0, 0]],
    pontos: [{ dx: -80, dy: 50, r: 2.6 }, { dx: -38, dy: 22, r: 2.4 }, { dx: 0, dy: 0, r: 3.2, anim: true }, { dx: 45, dy: -12, r: 2.8 }, { dx: 75, dy: 15, r: 2.6 }, { dx: 38, dy: 45, r: 2.6 }],
    textoDx: -3, textoDy: 65,
  },
  {
    nome: "Cassiopeia", xPercent: 15, yPercent: 49,
    linhas: [[-85, 6, -42, -26], [-42, -26, 0, 0], [0, 0, 42, -32], [42, -32, 82, 4]],
    pontos: [{ dx: -85, dy: 6, r: 2.4 }, { dx: -42, dy: -26, r: 2.8 }, { dx: 0, dy: 0, r: 3.2, anim: true }, { dx: 42, dy: -32, r: 2.6 }, { dx: 82, dy: 4, r: 2.4 }],
    textoDx: -2, textoDy: 31,
  },
  {
    nome: "Touro", xPercent: 83, yPercent: 55,
    linhas: [[-60, -75, -40, -38], [65, -80, 40, -38], [-40, -38, 0, 0], [40, -38, 0, 0]],
    pontos: [{ dx: -60, dy: -75, r: 2.2 }, { dx: 65, dy: -80, r: 2.2 }, { dx: -40, dy: -38, r: 2.4 }, { dx: 40, dy: -38, r: 2.4 }, { dx: 0, dy: 0, r: 3.4, anim: true }],
    textoDx: 2, textoDy: 22,
  },
  {
    nome: "Perseu", xPercent: 15, yPercent: 77,
    linhas: [[-30, -17, 0, 0], [0, 0, 20, 30], [20, 30, 5, 60], [5, 60, 30, 86], [30, 86, 15, 116]],
    pontos: [{ dx: -30, dy: -17, r: 2.4 }, { dx: 0, dy: 0, r: 2.8, anim: true }, { dx: 20, dy: 30, r: 2.2 }, { dx: 5, dy: 60, r: 2.2 }, { dx: 30, dy: 86, r: 2.2 }, { dx: 15, dy: 116, r: 2.4 }],
    textoDx: 0, textoDy: 138,
  },
  {
    nome: "Escorpião", xPercent: 86, yPercent: 92,
    linhas: [[-38, -117, -22, -94], [-10, -120, -22, -94], [-22, -94, -5, -69], [-5, -69, 18, -49], [18, -49, 22, -20], [22, -20, 0, 0]],
    pontos: [{ dx: -38, dy: -117, r: 2 }, { dx: -10, dy: -120, r: 2 }, { dx: -22, dy: -94, r: 2.6 }, { dx: -5, dy: -69, r: 2.4 }, { dx: 18, dy: -49, r: 2.4 }, { dx: 22, dy: -20, r: 2.4 }, { dx: 0, dy: 0, r: 3.2, anim: true }],
    textoDx: -8, textoDy: 21,
  },
  {
    nome: "Ursa Menor", xPercent: 8.5, yPercent: 67,
    linhas: [[-50, 26, -25, 11], [-25, 11, 0, 0], [0, 0, 23, -10], [23, -10, 33, 12], [33, 12, 8, 25], [8, 25, 0, 0]],
    pontos: [{ dx: -50, dy: 26, r: 2 }, { dx: -25, dy: 11, r: 2 }, { dx: 0, dy: 0, r: 2.8, anim: true }, { dx: 23, dy: -10, r: 2.2 }, { dx: 33, dy: 12, r: 2.2 }, { dx: 8, dy: 25, r: 2.2 }],
    textoDx: -9, textoDy: 48,
  },
  {
    nome: "Cisne", xPercent: 94, yPercent: 62.5,
    linhas: [[0, 0, 0, 75], [-25, 40, 25, 30]],
    pontos: [{ dx: 0, dy: 0, r: 3, anim: true }, { dx: 0, dy: 75, r: 2.2 }, { dx: -25, dy: 40, r: 2.2 }, { dx: 25, dy: 30, r: 2.2 }],
    textoDx: 0, textoDy: 95,
  },
];

function gerarConstelacoesDecorativas() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("constelacoes-decorativas");
  if (!svg) return;

  const largura = window.innerWidth;
  const altura = window.innerHeight;
  svg.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
  svg.innerHTML = "";

  DADOS_CONSTELACOES_DECORATIVAS.forEach((constelacao) => {
    const anchorX = (constelacao.xPercent / 100) * largura;
    const anchorY = (constelacao.yPercent / 100) * altura;

    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "constelacao-fundo");
    g.setAttribute("transform", `translate(${anchorX.toFixed(1)},${anchorY.toFixed(1)})`);

    constelacao.linhas.forEach(([x1, y1, x2, y2]) => {
      const linha = document.createElementNS(svgNS, "line");
      linha.setAttribute("x1", x1);
      linha.setAttribute("y1", y1);
      linha.setAttribute("x2", x2);
      linha.setAttribute("y2", y2);
      g.appendChild(linha);
    });

    constelacao.pontos.forEach((ponto) => {
      const circulo = document.createElementNS(svgNS, "circle");
      circulo.setAttribute("cx", ponto.dx);
      circulo.setAttribute("cy", ponto.dy);
      circulo.setAttribute("r", ponto.r);
      if (ponto.anim) {
        circulo.style.animation = "cintilarEstrela 4.5s ease-in-out infinite";
      }
      g.appendChild(circulo);
    });

    const texto = document.createElementNS(svgNS, "text");
    texto.setAttribute("x", constelacao.textoDx);
    texto.setAttribute("y", constelacao.textoDy);
    texto.setAttribute("text-anchor", "middle");
    texto.textContent = constelacao.nome;
    g.appendChild(texto);

    svg.appendChild(g);
  });
}

gerarConstelacoesDecorativas();
window.addEventListener("resize", gerarConstelacoesDecorativas);
window.addEventListener("orientationchange", () => {
  // Pequeno atraso porque em alguns navegadores innerWidth/innerHeight só
  // atualizam alguns instantes depois do evento de mudança de orientação.
  setTimeout(gerarConstelacoesDecorativas, 150);
});

// ---------- TELA 1: ABERTURA ----------
document.getElementById("btn-comecar").addEventListener("click", () => {
  mostrarTela("cadastro");
});

// =========================================================
// CONSTELAÇÃO INTERATIVA DE ÓRION (tela inicial)
// =========================================================
const ESTRELAS_ORION = {
  betelgeuse: {
    tipo: "Supergigante vermelha",
    nome: "Betelgeuse",
    texto: "Marca um dos ombros de Órion. É uma das maiores estrelas conhecidas — centenas de vezes maior que o Sol — e já está numa fase avançada de vida. Um dia ela vai explodir como supernova, o que, em termos astronômicos, pode acontecer a qualquer momento nos próximos milhares de anos."
  },
  bellatrix: {
    tipo: "Estrela azul",
    nome: "Bellatrix",
    texto: "Marca o outro ombro de Órion. Seu nome vem do latim e significa \"guerreira\". É bem menor que Betelgeuse, mas muito mais quente, o que dá a ela aquele brilho azulado característico."
  },
  meissa: {
    tipo: "Sistema estelar",
    nome: "Meissa",
    texto: "Representa a cabeça de Órion. Na verdade não é uma única estrela, mas um pequeno sistema de estrelas bem quentes — só que fica tão distante que, a olho nu, parece só um pontinho fraco."
  },
  mintaka: {
    tipo: "Estrela do Cinturão",
    nome: "Mintaka",
    texto: "É a estrela mais à direita do Cinturão de Órion — as famosas \"Três Marias\". Fica quase exatamente sobre a linha do equador celeste, o que a torna uma referência clássica para navegadores e observadores do céu."
  },
  alnilam: {
    tipo: "Estrela do Cinturão",
    nome: "Alnilam",
    texto: "É a estrela central das Três Marias. Apesar de parecer do mesmo brilho que as vizinhas, está bem mais distante da Terra — só brilha tanto quanto elas porque é muito mais luminosa."
  },
  alnitak: {
    tipo: "Estrela do Cinturão",
    nome: "Alnitak",
    texto: "Completa o trio do Cinturão de Órion, as Três Marias. É, na verdade, um sistema de três estrelas bem próximas umas das outras, vistas da Terra como um único ponto brilhante."
  },
  nebulosa: {
    tipo: "Nebulosa (M42)",
    nome: "Nebulosa de Órion",
    texto: "Não é uma estrela, e sim uma imensa nuvem de gás e poeira \"pendurada\" logo abaixo do Cinturão, onde novas estrelas estão nascendo agora mesmo. É uma das poucas nebulosas visíveis a olho nu, aparecendo como um pontinho levemente borrado."
  },
  rigel: {
    tipo: "Supergigante azul",
    nome: "Rigel",
    texto: "É a estrela mais brilhante de toda a constelação de Órion e marca um de seus \"pés\". É uma supergigante azul, muito mais quente e muito mais luminosa que o Sol."
  },
  saiph: {
    tipo: "Estrela azul",
    nome: "Saiph",
    texto: "Marca o outro pé de Órion. É tão quente e massiva quanto Rigel, mas parece bem mais fraca no céu simplesmente por estar mais distante da Terra."
  },
  chi2: {
    tipo: "Estrela do cajado",
    nome: "Chi² Orionis",
    texto: "Uma das estrelas que, junto com as vizinhas, formam o cajado erguido por Órion nas representações tradicionais da constelação. Bem mais fraca que Betelgeuse ou Rigel, ela ajuda a completar a silhueta do caçador."
  },
  chi1: {
    tipo: "Estrela do cajado",
    nome: "Chi¹ Orionis",
    texto: "Fica na ponta do cajado imaginário de Órion — o braço erguido da figura, pronto para golpear o Touro na mitologia grega."
  },
  pi3: {
    tipo: "Estrela do escudo",
    nome: "Pi³ Orionis (Tabit)",
    texto: "Faz parte da fileira de estrelas que forma o escudo (ou a pele de leão, em algumas versões do mito) que Órion segura à frente do corpo. É uma das estrelas mais próximas da Terra entre as que compõem a constelação."
  },
  pi5: {
    tipo: "Estrela do escudo",
    nome: "Pi⁵ Orionis",
    texto: "Uma das estrelas que compõem o arco do escudo de Órion — a fileira curva de pontos que se estende a partir do ombro da figura."
  },
  pi6: {
    tipo: "Estrela do escudo",
    nome: "Pi⁶ Orionis",
    texto: "Fecha a extremidade do escudo de Órion nesta ilustração, a última estrela da fileira que desce a partir do ombro direito da figura."
  },
};

const popupFundoEl = document.getElementById("popup-fundo");
const popupTipoEl = document.getElementById("popup-tipo-estrela");
const popupNomeEl = document.getElementById("popup-nome-estrela");
const popupTextoEl = document.getElementById("popup-texto-estrela");
let ultimaEstrelaAtiva = null;

function abrirPopupEstrela(idEstrela) {
  const dados = ESTRELAS_ORION[idEstrela];
  if (!dados) return;

  popupTipoEl.textContent = dados.tipo;
  popupNomeEl.textContent = dados.nome;
  popupTextoEl.textContent = dados.texto;
  popupFundoEl.classList.add("visivel");

  if (ultimaEstrelaAtiva) ultimaEstrelaAtiva.classList.remove("estrela-ativa");
  const pontoVisivel = document.querySelector(`.estrelas-orion circle[data-estrela="${idEstrela}"]`);
  if (pontoVisivel) {
    pontoVisivel.classList.add("estrela-ativa");
    ultimaEstrelaAtiva = pontoVisivel;
  }
}

function fecharPopupEstrela() {
  popupFundoEl.classList.remove("visivel");
  if (ultimaEstrelaAtiva) {
    ultimaEstrelaAtiva.classList.remove("estrela-ativa");
    ultimaEstrelaAtiva = null;
  }
}

// Um único listener no SVG (event delegation) cobre tanto as estrelas
// visíveis quanto os alvos de toque maiores e invisíveis por cima delas.
document.getElementById("icone-orion-interativo").addEventListener("click", (e) => {
  const idEstrela = e.target.getAttribute("data-estrela");
  if (idEstrela) abrirPopupEstrela(idEstrela);
});

document.getElementById("popup-fechar").addEventListener("click", fecharPopupEstrela);
popupFundoEl.addEventListener("click", (e) => {
  if (e.target === popupFundoEl) fecharPopupEstrela();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fecharPopupEstrela();
});

// ---------- TELA 2: CADASTRO ----------

// Máscara/validação do telefone: formata como (XX) XXXXX-XXXX enquanto a
// pessoa digita, aceitando só números (até 11 dígitos: DDD + número), e
// mostra uma mensagem de erro se digitar letra ou dígitos demais.
const inputContatoEl = document.getElementById("input-contato");
const erroContatoEl = document.getElementById("erro-contato");

function aplicarMascaraTelefone(digitos) {
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    // telefone fixo: (XX) XXXX-XXXX
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  // celular: (XX) XXXXX-XXXX
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function mostrarErroContato(mensagem) {
  erroContatoEl.textContent = mensagem;
  erroContatoEl.classList.add("visivel");
  inputContatoEl.classList.add("campo-invalido");
}

function limparErroContato() {
  erroContatoEl.textContent = "";
  erroContatoEl.classList.remove("visivel");
  inputContatoEl.classList.remove("campo-invalido");
}

inputContatoEl.addEventListener("input", () => {
  const valorDigitado = inputContatoEl.value;
  const contemLetra = /[^\d\s()+-]/.test(valorDigitado);
  const digitos = valorDigitado.replace(/\D/g, "");
  const digitosLimitados = digitos.slice(0, 11);

  inputContatoEl.value = aplicarMascaraTelefone(digitosLimitados);

  if (contemLetra) {
    mostrarErroContato("Use apenas números no telefone.");
  } else if (digitos.length > 11) {
    mostrarErroContato("Telefone com números demais — máximo 11 dígitos (DDD + número).");
  } else {
    limparErroContato();
  }
});

document.getElementById("form-cadastro").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = document.getElementById("input-nome").value.trim();
  const contato = inputContatoEl.value.trim();
  const rede = document.getElementById("input-rede").value.trim();

  const digitosContato = contato.replace(/\D/g, "");
  if (digitosContato.length < 10 || digitosContato.length > 11) {
    mostrarErroContato("Informe um telefone válido, com DDD (10 ou 11 números).");
    inputContatoEl.focus();
    return;
  }

  if (!nome || !contato || !rede) return;

  estado.cadastro = { nome, contato, rede };
  iniciarRodada();
});

// Envia o registro (cadastro + pontuação final) para o Google Sheets (se
// configurado) e guarda um backup local. É chamada só no final da rodada,
// quando a pontuação já existe — ver mostrarResultado().
function enviarRegistro(registro) {
  try {
    const anteriores = JSON.parse(localStorage.getItem(CHAVE_BACKUP_LOCAL) || "[]");
    anteriores.push(registro);
    localStorage.setItem(CHAVE_BACKUP_LOCAL, JSON.stringify(anteriores));
  } catch (err) {
    console.warn("Não foi possível salvar o backup local:", err);
  }

  if (SHEETS_WEBHOOK_URL) {
    fetch(SHEETS_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(registro),
    }).catch(err => console.warn("Não foi possível enviar ao Google Sheets:", err));
  }
}

// =========================================================
// RANKING (top 10 na tela de resultado + ranking global no popup)
// =========================================================
// Busca o ranking no mesmo Web App do Google Apps Script usado para salvar
// os registros, usando JSONP (uma tag <script> com callback) em vez de
// fetch(). Isso é necessário porque o doGet do Apps Script responde com
// Content-Type "application/json", o que obriga o navegador a fazer uma
// requisição de "preflight" (OPTIONS) antes — e o Apps Script não sabe
// responder a esse preflight, então um fetch() normal é sempre bloqueado
// por CORS, mesmo com a planilha configurada certinho. JSONP contorna isso
// porque carregar um <script> não passa pelas mesmas regras de CORS.
//
// idLista: id do <ol> onde o ranking vai ser desenhado.
// global: false (padrão) = só os 10 maiores. true = todas as pontuações,
//         usado no popup aberto pelo botão "Ranking" da tela inicial.
let contadorJsonpRanking = 0;

function buscarRanking(idLista, global) {
  const listaEl = document.getElementById(idLista);
  if (!listaEl) return;

  const definirEstadoUnico = (classe, texto) => {
    listaEl.innerHTML = "";
    const li = document.createElement("li");
    li.className = classe;
    li.textContent = texto;
    listaEl.appendChild(li);
  };

  if (!SHEETS_WEBHOOK_URL) {
    definirEstadoUnico("ranking-vazio", "Configure o Google Sheets para ver o ranking aqui.");
    return;
  }

  definirEstadoUnico("ranking-carregando", "Carregando ranking...");

  contadorJsonpRanking++;
  const nomeCallback = "rankingCallback_" + contadorJsonpRanking;
  const scriptEl = document.createElement("script");
  let tempoLimite;

  const limpar = () => {
    clearTimeout(tempoLimite);
    delete window[nomeCallback];
    if (scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl);
  };

  tempoLimite = setTimeout(() => {
    limpar();
    definirEstadoUnico("ranking-vazio", "Não foi possível carregar o ranking agora.");
  }, 8000);

  window[nomeCallback] = (dados) => {
    limpar();
    const ranking = Array.isArray(dados.ranking) ? dados.ranking : [];
    listaEl.innerHTML = "";

    if (ranking.length === 0) {
      definirEstadoUnico("ranking-vazio", "Ainda não há registros suficientes.");
      return;
    }

    ranking.forEach((item, indice) => {
      const li = document.createElement("li");
      li.className = "item-ranking";

      const posicaoEl = document.createElement("span");
      posicaoEl.className = "ranking-posicao";
      posicaoEl.textContent = `${indice + 1}º`;

      const nomeEl = document.createElement("span");
      nomeEl.className = "ranking-nome";
      nomeEl.textContent = item.nome || "—";

      const pontuacaoEl = document.createElement("span");
      pontuacaoEl.className = "ranking-pontuacao";
      pontuacaoEl.textContent = item.pontuacao || "";

      li.append(posicaoEl, nomeEl, pontuacaoEl);
      listaEl.appendChild(li);
    });
  };

  scriptEl.onerror = () => {
    limpar();
    definirEstadoUnico("ranking-vazio", "Não foi possível carregar o ranking agora.");
  };

  const url = SHEETS_WEBHOOK_URL
    + "?callback=" + nomeCallback
    + (global ? "&tipo=global" : "");

  scriptEl.src = url;
  document.body.appendChild(scriptEl);
}

// ---------- POPUP: ranking global (botão do topo, só na tela inicial) ----------
const popupRankingFundoEl = document.getElementById("popup-ranking-fundo");
const btnRankingGlobalEl = document.getElementById("btn-ranking-global");
const btnRankingFecharEl = document.getElementById("popup-ranking-fechar");

if (btnRankingGlobalEl) {
  btnRankingGlobalEl.addEventListener("click", () => {
    popupRankingFundoEl.classList.add("visivel");
    buscarRanking("lista-ranking-global", true);
  });
}

if (btnRankingFecharEl) {
  btnRankingFecharEl.addEventListener("click", () => {
    popupRankingFundoEl.classList.remove("visivel");
  });
}

if (popupRankingFundoEl) {
  popupRankingFundoEl.addEventListener("click", (e) => {
    if (e.target === popupRankingFundoEl) popupRankingFundoEl.classList.remove("visivel");
  });
}

// =========================================================
// PERGUNTAS DA PLANILHA (aba "Perguntas", editável pelo operador)
// =========================================================
// Mesma técnica de JSONP usada em buscarRanking() (ver explicação lá em
// cima). Roda uma vez, assim que o app carrega. Se a planilha não estiver
// configurada, não responder a tempo, ou a aba "Perguntas" não existir
// ainda, o quiz simplesmente continua com o banco local (js/questions.js)
// já carregado em PERGUNTAS_ATUAIS — nada trava, nada quebra.
let contadorJsonpPerguntas = 0;

function buscarPerguntasDaPlanilha() {
  if (!SHEETS_WEBHOOK_URL) return;

  contadorJsonpPerguntas++;
  const nomeCallback = "perguntasCallback_" + contadorJsonpPerguntas;
  const scriptEl = document.createElement("script");
  let tempoLimite;

  const limpar = () => {
    clearTimeout(tempoLimite);
    delete window[nomeCallback];
    if (scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl);
  };

  tempoLimite = setTimeout(limpar, 8000);

  window[nomeCallback] = (dados) => {
    limpar();
    const perguntas = Array.isArray(dados.perguntas) ? dados.perguntas : [];
    const validas = perguntas.filter(p =>
      p && typeof p.pergunta === "string" && p.pergunta.trim() &&
      Array.isArray(p.alternativas) && p.alternativas.length === 5 &&
      p.alternativas.every(a => typeof a === "string" && a.trim()) &&
      Number.isInteger(p.correta) && p.correta >= 0 && p.correta <= 4
    );
    // só assume o banco da planilha se ele realmente tiver perguntas
    // suficientes para montar uma rodada — do contrário mantém o local
    if (validas.length >= PERGUNTAS_POR_RODADA) {
      PERGUNTAS_ATUAIS = validas;
    }
  };

  scriptEl.onerror = limpar;
  scriptEl.src = SHEETS_WEBHOOK_URL + "?tipo=perguntas&callback=" + nomeCallback;
  document.body.appendChild(scriptEl);
}

buscarPerguntasDaPlanilha();

// =========================================================
// TRILHA ORBITAL (satélite percorrendo a curva até a estação)
// =========================================================
let caminhoOrbitalEl = null;
let comprimentoCaminho = 0;
let marcadoresPosicoes = [];

function prepararTrilhaOrbital() {
  caminhoOrbitalEl = document.getElementById("caminho-orbital");
  comprimentoCaminho = caminhoOrbitalEl.getTotalLength();

  const grupoMarcadores = document.getElementById("marcadores-perguntas");
  grupoMarcadores.innerHTML = "";
  marcadoresPosicoes = [];

  // Um marcador para cada pergunta, distribuído ao longo da curva
  for (let i = 0; i < PERGUNTAS_POR_RODADA; i++) {
    const fracao = (i + 1) / (PERGUNTAS_POR_RODADA + 0.4);
    const ponto = caminhoOrbitalEl.getPointAtLength(fracao * comprimentoCaminho);
    marcadoresPosicoes.push(ponto);

    const circulo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circulo.setAttribute("cx", ponto.x);
    circulo.setAttribute("cy", ponto.y);
    circulo.setAttribute("r", 4.5);
    circulo.setAttribute("class", "marcador-pergunta");
    circulo.setAttribute("id", "marcador-" + i);
    grupoMarcadores.appendChild(circulo);
  }

  // Estação sempre no fim da curva
  const pontoFinal = caminhoOrbitalEl.getPointAtLength(comprimentoCaminho);
  document.getElementById("icone-estacao").setAttribute("transform", `translate(${pontoFinal.x},${pontoFinal.y})`);

  // Satélite começa no início da curva
  const pontoInicial = caminhoOrbitalEl.getPointAtLength(0);
  document.getElementById("icone-satelite-trilha").setAttribute("transform", `translate(${pontoInicial.x},${pontoInicial.y})`);
}

function moverSateliteParaPergunta(indiceRespondido) {
  const ponto = marcadoresPosicoes[indiceRespondido];
  document.getElementById("icone-satelite-trilha").setAttribute("transform", `translate(${ponto.x},${ponto.y})`);
  document.getElementById("marcador-" + indiceRespondido).classList.add("concluido");
}

// ---------- TELA 3: JOGO ----------
function iniciarRodada() {
  estado.perguntasDaRodada = sortearPerguntas(PERGUNTAS_ATUAIS, PERGUNTAS_POR_RODADA);
  estado.indiceAtual = 0;
  estado.acertos = 0;

  document.getElementById("total-perguntas").textContent = PERGUNTAS_POR_RODADA;
  document.getElementById("pontuacao").textContent = "0";

  mostrarTela("jogo");
  prepararTrilhaOrbital();
  renderizarPergunta();
}

function renderizarPergunta() {
  const pergunta = estado.perguntasDaRodada[estado.indiceAtual];

  document.getElementById("numero-pergunta").textContent = (estado.indiceAtual + 1);
  document.getElementById("etiqueta-categoria").textContent = pergunta.categoria;
  document.getElementById("texto-pergunta").textContent = pergunta.pergunta;

  const listaEl = document.getElementById("lista-alternativas");
  listaEl.innerHTML = "";

  let alternativas = pergunta.alternativas.map((texto, indice) => ({ texto, correta: indice === pergunta.correta }));
  if (EMBARALHAR_ALTERNATIVAS) alternativas = embaralhar(alternativas);

  alternativas.forEach((alt) => {
    const botao = document.createElement("button");
    botao.className = "botao-alternativa";
    botao.textContent = alt.texto;
    botao.addEventListener("click", () => selecionarAlternativa(botao, alt.correta));
    listaEl.appendChild(botao);
  });

  const feedbackEl = document.getElementById("mensagem-feedback");
  feedbackEl.textContent = "";
  feedbackEl.classList.remove("visivel", "acerto", "erro");
  document.getElementById("btn-proxima").classList.remove("visivel");
}

function selecionarAlternativa(botaoClicado, foiCorreta) {
  const todosBotoes = document.querySelectorAll(".botao-alternativa");
  todosBotoes.forEach(b => b.disabled = true);

  if (foiCorreta) {
    botaoClicado.classList.add("correta");
    estado.acertos++;
    document.getElementById("pontuacao").textContent = estado.acertos;
    mostrarFeedback("Resposta correta.", "acerto");
  } else {
    botaoClicado.classList.add("incorreta");
    const textoCorreto = pegarTextoCorreto();
    todosBotoes.forEach(b => {
      if (b.textContent === textoCorreto) b.classList.add("correta");
    });
    mostrarFeedback("Não foi dessa vez.", "erro");
  }

  moverSateliteParaPergunta(estado.indiceAtual);

  document.getElementById("btn-proxima").classList.add("visivel");
}

function pegarTextoCorreto() {
  const pergunta = estado.perguntasDaRodada[estado.indiceAtual];
  return pergunta.alternativas[pergunta.correta];
}

function mostrarFeedback(texto, tipo) {
  const feedbackEl = document.getElementById("mensagem-feedback");
  feedbackEl.textContent = texto;
  feedbackEl.classList.add("visivel", tipo);
}

document.getElementById("btn-proxima").addEventListener("click", () => {
  estado.indiceAtual++;
  if (estado.indiceAtual < PERGUNTAS_POR_RODADA) {
    renderizarPergunta();
  } else {
    mostrarResultado();
  }
});

// ---------- TELA 4: RESULTADO ----------
function mostrarResultado() {
  const acertos = estado.acertos;
  const total = PERGUNTAS_POR_RODADA;

  document.getElementById("texto-resultado").textContent =
    `Você acertou ${acertos} de ${total} perguntas`;

  const { titulo, mensagem } = calcularDesempenho(acertos, total);
  document.getElementById("titulo-resultado").textContent = titulo;
  document.getElementById("mensagem-motivacional").textContent = mensagem;

  enviarRegistro({
    nome: estado.cadastro.nome,
    contato: estado.cadastro.contato,
    rede: estado.cadastro.rede,
    pontuacao: `${acertos}/${total}`,
    dataHora: new Date().toISOString(),
  });

  mostrarTela("resultado");
  buscarRanking("lista-ranking", false);
}

function calcularDesempenho(acertos, total) {
  const proporcao = acertos / total;
  if (proporcao === 1) {
    return { titulo: "Missão perfeita", mensagem: "Precisão total na trajetória. Você é um verdadeiro astronauta espacial." };
  } else if (proporcao >= 0.7) {
    return { titulo: "Ótima trajetória", mensagem: "Poucos desvios de rota. Você manda muito bem no espaço." };
  } else if (proporcao >= 0.4) {
    return { titulo: "Missão concluída", mensagem: "A jornada continua. O universo tem muito mais para você explorar." };
  } else {
    return { titulo: "Missão concluída", mensagem: "Todo explorador começa por algum lugar. Bora tentar de novo?" };
  }
}

document.getElementById("btn-jogar-novamente").addEventListener("click", () => {
  mostrarTela("abertura");
});
