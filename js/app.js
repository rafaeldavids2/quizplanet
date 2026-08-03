// =========================================================
// QUIZ ESPACIAL - PLANETÁRIO UFSM
// Lógica principal do jogo
// =========================================================

// ---------- CONFIGURAÇÕES GERAIS (edite à vontade) ----------
const PERGUNTAS_POR_RODADA = 10;      // quantas perguntas em cada partida
const EMBARALHAR_ALTERNATIVAS = true; // true = embaralha a ordem das 5 opções a cada pergunta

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

// ---------- TELA 1: ABERTURA ----------
document.getElementById("btn-comecar").addEventListener("click", () => {
  mostrarTela("cadastro");
});

// ---------- TELA 2: CADASTRO ----------
document.getElementById("form-cadastro").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = document.getElementById("input-nome").value.trim();
  const contato = document.getElementById("input-contato").value.trim();
  const rede = document.getElementById("input-rede").value.trim();

  if (!nome || !contato || !rede) return;

  estado.cadastro = { nome, contato, rede };
  enviarCadastro(estado.cadastro);
  iniciarRodada();
});

// Envia o cadastro para o Google Sheets (se configurado) e guarda um backup local
function enviarCadastro(cadastro) {
  const registro = { ...cadastro, dataHora: new Date().toISOString() };

  // Backup local (sempre acontece, não depende de internet)
  try {
    const anteriores = JSON.parse(localStorage.getItem(CHAVE_BACKUP_LOCAL) || "[]");
    anteriores.push(registro);
    localStorage.setItem(CHAVE_BACKUP_LOCAL, JSON.stringify(anteriores));
  } catch (err) {
    console.warn("Não foi possível salvar o backup local:", err);
  }

  // Envio para a planilha do Google, se a URL estiver configurada em sheets-config.js
  if (SHEETS_WEBHOOK_URL) {
    fetch(SHEETS_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors", // Apps Script não retorna cabeçalhos CORS por padrão
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(registro),
    }).catch(err => console.warn("Não foi possível enviar ao Google Sheets:", err));
  }
}

// ---------- TELA 3: JOGO ----------
function iniciarRodada() {
  estado.perguntasDaRodada = sortearPerguntas(QUESTIONS, PERGUNTAS_POR_RODADA);
  estado.indiceAtual = 0;
  estado.acertos = 0;

  document.getElementById("total-perguntas").textContent = PERGUNTAS_POR_RODADA;
  document.getElementById("pontuacao").textContent = "0";
  posicionarAstronauta(0);

  mostrarTela("jogo");
  renderizarPergunta();
}

function posicionarAstronauta(progresso01) {
  // progresso01: 0 (início) até 1 (chegou na nave)
  const trilha = document.getElementById("trilha-espacial");
  const astronauta = document.getElementById("astronauta-trilha");
  const larguraUtil = 88; // % da trilha percorrida entre o início e perto da nave
  const posicao = 3 + progresso01 * larguraUtil;
  astronauta.style.left = posicao + "%";
}

function renderizarPergunta() {
  const pergunta = estado.perguntasDaRodada[estado.indiceAtual];

  document.getElementById("numero-pergunta").textContent = "Pergunta " + (estado.indiceAtual + 1);
  document.getElementById("etiqueta-categoria").textContent = pergunta.categoria;
  document.getElementById("texto-pergunta").textContent = pergunta.pergunta;

  const listaEl = document.getElementById("lista-alternativas");
  listaEl.innerHTML = "";

  // Monta as alternativas (com índice original preservado para saber qual é a correta)
  let alternativas = pergunta.alternativas.map((texto, indice) => ({ texto, correta: indice === pergunta.correta }));
  if (EMBARALHAR_ALTERNATIVAS) alternativas = embaralhar(alternativas);

  alternativas.forEach((alt) => {
    const botao = document.createElement("button");
    botao.className = "botao-alternativa";
    botao.textContent = alt.texto;
    botao.addEventListener("click", () => selecionarAlternativa(botao, alt.correta));
    listaEl.appendChild(botao);
  });

  // Reseta feedback e botão de próxima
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
    mostrarFeedback("Isso aí! Resposta certa! 🌟", "acerto");
  } else {
    botaoClicado.classList.add("incorreta");
    // Destaca também qual era a correta
    todosBotoes.forEach(b => {
      if (b.textContent === pegarTextoCorreto()) b.classList.add("correta");
    });
    mostrarFeedback("Quase! Vamos para a próxima 🚀", "erro");
  }

  // Avança o astronauta na trilha
  const progresso = (estado.indiceAtual + 1) / PERGUNTAS_POR_RODADA;
  posicionarAstronauta(progresso);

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
    `Você acertou ${acertos} de ${total} perguntas!`;

  const { titulo, medalha, mensagem } = calcularDesempenho(acertos, total);
  document.getElementById("titulo-resultado").textContent = titulo;
  document.getElementById("medalha").textContent = medalha;
  document.getElementById("mensagem-motivacional").textContent = mensagem;

  mostrarTela("resultado");
}

function calcularDesempenho(acertos, total) {
  const proporcao = acertos / total;
  if (proporcao === 1) {
    return { titulo: "Missão perfeita! 🎉", medalha: "🏆", mensagem: "Você é um verdadeiro astronauta espacial!" };
  } else if (proporcao >= 0.7) {
    return { titulo: "Ótima viagem! 🚀", medalha: "🥈", mensagem: "Você manda muito bem no espaço!" };
  } else if (proporcao >= 0.4) {
    return { titulo: "Boa jornada! 🌍", medalha: "🥉", mensagem: "Continue explorando o universo!" };
  } else {
    return { titulo: "Missão cumprida! ✨", medalha: "🌠", mensagem: "O espaço tem muito mais para você descobrir!" };
  }
}

document.getElementById("btn-jogar-novamente").addEventListener("click", () => {
  mostrarTela("abertura");
});
