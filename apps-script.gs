// =========================================================
// CÓDIGO DO GOOGLE APPS SCRIPT — Quiz Espacial (Planetário UFSM)
// =========================================================
// Cole ESTE arquivo inteiro no editor do Apps Script da sua planilha
// (Extensões → Apps Script), apagando qualquer código que já esteja lá.
//
// O QUE MUDOU NESTA VERSÃO (leia antes de implantar):
// 1) Corrigido o bug em que a pontuação às vezes ia parar na coluna
//    errada: agora o script lê o CABEÇALHO da aba "DadosQuizGeral" e
//    escreve cada dado na coluna certa pelo NOME da coluna (em vez de
//    assumir uma posição fixa) — então funciona mesmo se as colunas
//    forem reordenadas ou renomeadas (ex.: "Pontuação" vs "pontuacao").
// 2) O script agora sempre usa a aba com o nome exato "DadosQuizGeral"
//    para os registros (antes usava "a aba ativa", o que é arriscado
//    assim que você tiver mais de uma aba na planilha — se alguém
//    estivesse com outra aba aberta no momento de uma resposta do
//    quiz, o registro podia ir parar no lugar errado).
// 3) Nova aba "Perguntas": guarda todas as perguntas e alternativas do
//    quiz, editável por qualquer pessoa direto na planilha (sem mexer
//    em código). O quiz passa a buscar as perguntas dessa aba sempre
//    que ela existir e tiver perguntas válidas; se a aba não existir
//    ou estiver vazia, o quiz continua funcionando normalmente com o
//    banco de perguntas embutido no arquivo js/questions.js.
//
// COMO IMPLANTAR (mesmos passos de sempre):
//   Implantar → Nova implantação → Tipo: App da Web
//   Executar como: Eu
//   Quem pode acessar: Qualquer pessoa
//   → Implantar → copie a URL gerada e cole em js/sheets-config.js
//
// Se você JÁ tinha uma implantação: NÃO crie uma nova (isso gera outra
// URL). Em vez disso: Implantar → Gerenciar implantações → ícone de
// lápis → Versão: "Nova versão" → Implantar. A URL continua a mesma.
//
// DEPOIS DE IMPLANTAR, RODE UMA VEZ (só na primeira vez):
//   No editor do Apps Script, selecione a função "criarAbaDePerguntas"
//   no menu suspenso ao lado do botão "Executar" (▷) e clique em
//   Executar. Isso cria a aba "Perguntas" já preenchida com as 207
//   perguntas atuais do quiz, prontas para você editar.
// =========================================================

// Nomes exatos das abas usadas pela planilha.
var ABA_REGISTROS = "DadosQuizGeral";
var ABA_PERGUNTAS = "Perguntas";

// ---------------------------------------------------------
// Utilidades de mapeamento de colunas por nome de cabeçalho
// (evita depender da ordem/posição das colunas na planilha)
// ---------------------------------------------------------
function _normalizarCabecalho(texto) {
  return String(texto || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function _mapearColunas(sheet, mapaEsperado) {
  var ultimaColuna = sheet.getLastColumn();
  if (ultimaColuna === 0) return {};
  var cabecalhos = sheet.getRange(1, 1, 1, ultimaColuna).getValues()[0]
    .map(_normalizarCabecalho);
  var indices = {};
  Object.keys(mapaEsperado).forEach(function (chave) {
    var opcoes = mapaEsperado[chave];
    var indice = -1;
    for (var i = 0; i < cabecalhos.length; i++) {
      if (opcoes.indexOf(cabecalhos[i]) !== -1) { indice = i; break; }
    }
    indices[chave] = indice;
  });
  return indices;
}

function _abaRegistros() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_REGISTROS);
}

function _abaPerguntas() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_PERGUNTAS);
}

// ---------------------------------------------------------
// Salvar um registro (chamado pelo quiz ao final de cada rodada)
// ---------------------------------------------------------
function doPost(e) {
  var sheet = _abaRegistros();
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "erro",
      mensagem: "Aba '" + ABA_REGISTROS + "' não encontrada na planilha."
    })).setMimeType(ContentService.MimeType.JSON);
  }

  var dados = JSON.parse(e.postData.contents);

  var indices = _mapearColunas(sheet, {
    nome: ["nome"],
    contato: ["contato"],
    rede: ["redesocial", "rede social", "rede"],
    pontuacao: ["pontuacao"],
    dataHora: ["datahora", "data/hora", "data hora"]
  });

  var novaLinha = new Array(sheet.getLastColumn()).fill("");
  if (indices.nome !== -1) novaLinha[indices.nome] = dados.nome || "";
  if (indices.contato !== -1) novaLinha[indices.contato] = dados.contato || "";
  if (indices.rede !== -1) novaLinha[indices.rede] = dados.rede || "";
  if (indices.pontuacao !== -1) novaLinha[indices.pontuacao] = dados.pontuacao || "";
  if (indices.dataHora !== -1) novaLinha[indices.dataHora] = dados.dataHora || "";

  sheet.appendRow(novaLinha);

  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------
// Leitura dos registros (para montar o ranking)
// ---------------------------------------------------------
function _lerRegistros() {
  var sheet = _abaRegistros();
  if (!sheet) return [];

  var indices = _mapearColunas(sheet, {
    nome: ["nome"],
    pontuacao: ["pontuacao"]
  });
  if (indices.nome === -1 || indices.pontuacao === -1) return [];

  var linhas = sheet.getDataRange().getValues();
  return linhas.slice(1)
    .map(function (linha) {
      var nome = String(linha[indices.nome] || "").trim();
      var pontuacaoTexto = String(linha[indices.pontuacao] || "").trim();
      var valido = /^\d+\/\d+$/.test(pontuacaoTexto);
      var acertos = valido ? parseInt(pontuacaoTexto.split("/")[0], 10) : 0;
      return { nome: nome, pontuacaoTexto: pontuacaoTexto, acertos: acertos, valido: valido };
    })
    .filter(function (r) { return r.nome && r.valido; });
}

// ---------------------------------------------------------
// Leitura das perguntas (aba "Perguntas")
// ---------------------------------------------------------
function _lerPerguntas() {
  var sheet = _abaPerguntas();
  if (!sheet) return [];

  var indices = _mapearColunas(sheet, {
    categoria: ["categoria"],
    pergunta: ["pergunta"],
    alt1: ["alternativa 1", "alternativa1"],
    alt2: ["alternativa 2", "alternativa2"],
    alt3: ["alternativa 3", "alternativa3"],
    alt4: ["alternativa 4", "alternativa4"],
    alt5: ["alternativa 5", "alternativa5"],
    correta: ["correta", "correta (1 a 5)"]
  });

  var obrigatorios = ["pergunta", "alt1", "alt2", "alt3", "alt4", "alt5", "correta"];
  var faltaAlgum = obrigatorios.some(function (c) { return indices[c] === -1; });
  if (faltaAlgum) return [];

  var linhas = sheet.getDataRange().getValues();
  return linhas.slice(1)
    .map(function (linha) {
      var pergunta = String(linha[indices.pergunta] || "").trim();
      var alternativas = [
        String(linha[indices.alt1] || "").trim(),
        String(linha[indices.alt2] || "").trim(),
        String(linha[indices.alt3] || "").trim(),
        String(linha[indices.alt4] || "").trim(),
        String(linha[indices.alt5] || "").trim()
      ];
      var corretaNumero = parseInt(linha[indices.correta], 10);
      var categoria = indices.categoria !== -1 ? String(linha[indices.categoria] || "").trim() : "";
      return {
        categoria: categoria,
        pergunta: pergunta,
        alternativas: alternativas,
        correta: corretaNumero - 1 // na planilha é 1 a 5, o quiz usa 0 a 4
      };
    })
    .filter(function (p) {
      return p.pergunta
        && p.alternativas.every(function (a) { return a; })
        && p.correta >= 0 && p.correta <= 4;
    });
}

// ---------------------------------------------------------
// Endpoint de leitura (ranking e perguntas), com suporte a JSONP
// ---------------------------------------------------------
function doGet(e) {
  var tipo = e && e.parameter && e.parameter.tipo;
  var callback = e && e.parameter && e.parameter.callback;

  var corpo;

  if (tipo === "perguntas") {
    corpo = { perguntas: _lerPerguntas() };
  } else {
    var registros = _lerRegistros();
    var melhores = {};
    registros.forEach(function (r) {
      var chave = r.nome.toLowerCase();
      if (!melhores[chave] || r.acertos > melhores[chave].acertos) {
        melhores[chave] = r;
      }
    });
    var listaOrdenada = Object.values(melhores)
      .sort(function (a, b) { return b.acertos - a.acertos; });

    if (tipo !== "global") {
      listaOrdenada = listaOrdenada.slice(0, 10);
    }

    corpo = { ranking: listaOrdenada.map(function (r) { return { nome: r.nome, pontuacao: r.pontuacaoTexto }; }) };
  }

  var corpoJson = JSON.stringify(corpo);

  if (callback) {
    return ContentService.createTextOutput(callback + "(" + corpoJson + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return ContentService.createTextOutput(corpoJson)
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------
// Rode esta função UMA VEZ (menu "Executar" no editor do Apps
// Script) para criar a aba "Perguntas" já preenchida com as 207
// perguntas atuais do quiz. Depois disso, edite livremente direto
// na planilha — o quiz passa a usar o que estiver nessa aba.
// Pode rodar de novo a qualquer momento: isso APAGA e recria a aba
// do zero com esta lista original (útil para "resetar" as perguntas,
// mas cuidado: edições manuais feitas na aba serão perdidas se você
// rodar esta função de novo).
// ---------------------------------------------------------
function criarAbaDePerguntas() {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = planilha.getSheetByName(ABA_PERGUNTAS);
  if (!sheet) {
    sheet = planilha.insertSheet(ABA_PERGUNTAS);
  } else {
    sheet.clearContents();
  }

  var cabecalho = ["Categoria", "Pergunta", "Alternativa 1", "Alternativa 2", "Alternativa 3", "Alternativa 4", "Alternativa 5", "Correta (1 a 5)"];
  sheet.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);

  var linhas = PERGUNTAS_INICIAIS.map(function (p) {
    return [
      p.categoria,
      p.pergunta,
      p.alternativas[0],
      p.alternativas[1],
      p.alternativas[2],
      p.alternativas[3],
      p.alternativas[4],
      p.correta + 1
    ];
  });

  if (linhas.length) {
    sheet.getRange(2, 1, linhas.length, cabecalho.length).setValues(linhas);
  }

  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, cabecalho.length);
}

// ---------------------------------------------------------
// Banco de perguntas original (usado só por criarAbaDePerguntas).
// Depois de rodar criarAbaDePerguntas() uma vez, a fonte de verdade
// passa a ser a própria aba "Perguntas" — esta lista aqui não é mais
// lida pelo quiz depois disso.
// ---------------------------------------------------------
var PERGUNTAS_INICIAIS = 
[
  {
    "categoria": "Sistema Solar",
    "pergunta": "Quantos planetas existem no Sistema Solar?",
    "alternativas": [
      "6",
      "7",
      "8",
      "9",
      "10"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o maior planeta do Sistema Solar?",
    "alternativas": [
      "Saturno",
      "Netuno",
      "Terra",
      "Júpiter",
      "Urano"
    ],
    "correta": 3
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o menor planeta do Sistema Solar?",
    "alternativas": [
      "Marte",
      "Mercúrio",
      "Vênus",
      "Plutão",
      "Terra"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta é conhecido como o 'Planeta Vermelho'?",
    "alternativas": [
      "Júpiter",
      "Vênus",
      "Marte",
      "Saturno",
      "Mercúrio"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta possui os anéis mais famosos?",
    "alternativas": [
      "Urano",
      "Netuno",
      "Júpiter",
      "Saturno",
      "Marte"
    ],
    "correta": 3
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o planeta mais próximo do Sol?",
    "alternativas": [
      "Vênus",
      "Terra",
      "Marte",
      "Mercúrio",
      "Júpiter"
    ],
    "correta": 3
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta é conhecido como 'gêmeo' da Terra por seu tamanho parecido?",
    "alternativas": [
      "Vênus",
      "Marte",
      "Netuno",
      "Urano",
      "Mercúrio"
    ],
    "correta": 0
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Quantas luas naturais a Terra possui?",
    "alternativas": [
      "0",
      "1",
      "2",
      "3",
      "4"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o nome da estrela do nosso Sistema Solar?",
    "alternativas": [
      "Sirius",
      "Alfa Centauri",
      "Sol",
      "Betelgeuse",
      "Vega"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta tem o dia mais longo, durando mais que seu próprio ano?",
    "alternativas": [
      "Marte",
      "Vênus",
      "Mercúrio",
      "Terra",
      "Saturno"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o planeta mais frio do Sistema Solar?",
    "alternativas": [
      "Marte",
      "Saturno",
      "Urano",
      "Netuno",
      "Júpiter"
    ],
    "correta": 3
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual gás compõe a maior parte da atmosfera de Júpiter?",
    "alternativas": [
      "Oxigênio",
      "Nitrogênio",
      "Hidrogênio",
      "Gás carbônico",
      "Hélio"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o nome da maior lua de Júpiter?",
    "alternativas": [
      "Europa",
      "Titã",
      "Ganimedes",
      "Calisto",
      "Io"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é a maior lua de Saturno?",
    "alternativas": [
      "Titã",
      "Reia",
      "Encélado",
      "Mimas",
      "Dione"
    ],
    "correta": 0
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta 'gira deitado', quase de lado, em relação ao Sol?",
    "alternativas": [
      "Netuno",
      "Urano",
      "Saturno",
      "Marte",
      "Vênus"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Como se chama a grande tempestade que existe em Júpiter há séculos?",
    "alternativas": [
      "Furacão Vermelho",
      "Grande Mancha Vermelha",
      "Olho de Júpiter",
      "Tempestade Solar",
      "Mancha Escura"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta anão foi 'rebaixado' de planeta em 2006?",
    "alternativas": [
      "Ceres",
      "Éris",
      "Plutão",
      "Haumea",
      "Makemake"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "O que é um asteroide?",
    "alternativas": [
      "Uma estrela pequena",
      "Um pedaço de rocha que orbita o Sol",
      "Um tipo de nuvem",
      "Uma luz do Sol",
      "Um satélite artificial"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Onde fica o Cinturão de Asteroides?",
    "alternativas": [
      "Entre Terra e Marte",
      "Entre Marte e Júpiter",
      "Entre Júpiter e Saturno",
      "Depois de Netuno",
      "Perto do Sol"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "O que é um cometa?",
    "alternativas": [
      "Um planeta pequeno",
      "Uma lua gelada",
      "Um corpo de gelo e poeira que forma uma cauda perto do Sol",
      "Uma estrela cadente",
      "Um tipo de meteoro"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é a origem da 'cauda' de um cometa?",
    "alternativas": [
      "Fumaça de sua superfície",
      "Gelo e poeira que evaporam perto do Sol",
      "Poeira de outros planetas",
      "Luz refletida da Lua",
      "Vento solar apenas"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Quanto tempo a Terra leva para dar uma volta completa ao redor do Sol?",
    "alternativas": [
      "24 horas",
      "30 dias",
      "365 dias",
      "100 dias",
      "12 horas"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Quanto tempo a Terra leva para girar em torno do próprio eixo?",
    "alternativas": [
      "1 mês",
      "1 ano",
      "24 horas",
      "1 semana",
      "1 hora"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é a camada mais externa do Sol, visível durante um eclipse total?",
    "alternativas": [
      "Núcleo",
      "Fotosfera",
      "Coroa solar",
      "Manto",
      "Cromosfera"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Por que Vênus é o planeta mais quente do Sistema Solar, mesmo não sendo o mais próximo do Sol?",
    "alternativas": [
      "Porque é o maior",
      "Por causa do forte efeito estufa em sua atmosfera",
      "Porque tem muitos vulcões ativos",
      "Porque não tem atmosfera",
      "Porque gira muito rápido"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta tem a maior quantidade de luas conhecidas atualmente?",
    "alternativas": [
      "Júpiter",
      "Saturno",
      "Urano",
      "Netuno",
      "Marte"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Quantas luas Marte possui?",
    "alternativas": [
      "0",
      "1",
      "2",
      "4",
      "7"
    ],
    "correta": 2
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Como se chamam as luas de Marte?",
    "alternativas": [
      "Fobos e Deimos",
      "Titã e Reia",
      "Io e Europa",
      "Caronte e Nix",
      "Ariel e Umbriel"
    ],
    "correta": 0
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "O que forma os anéis de Saturno?",
    "alternativas": [
      "Gás e poeira",
      "Pedaços de gelo e rocha",
      "Lava vulcânica",
      "Nuvens congeladas",
      "Metal derretido"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual é o nome do planeta anão que fica no Cinturão de Kuiper e tem uma grande lua chamada Caronte?",
    "alternativas": [
      "Ceres",
      "Éris",
      "Plutão",
      "Haumea",
      "Makemake"
    ],
    "correta": 2
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Quem foi o primeiro ser humano a viajar ao espaço?",
    "alternativas": [
      "Neil Armstrong",
      "Yuri Gagarin",
      "Buzz Aldrin",
      "John Glenn",
      "Valentina Tereshkova"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Quem foi o primeiro homem a pisar na Lua?",
    "alternativas": [
      "Buzz Aldrin",
      "Yuri Gagarin",
      "Neil Armstrong",
      "Michael Collins",
      "John Glenn"
    ],
    "correta": 2
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual foi a missão espacial que levou o homem à Lua pela primeira vez?",
    "alternativas": [
      "Apollo 11",
      "Apollo 13",
      "Gemini 4",
      "Sputnik 1",
      "Vostok 1"
    ],
    "correta": 0
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Em que ano o ser humano pisou na Lua pela primeira vez?",
    "alternativas": [
      "1965",
      "1969",
      "1972",
      "1959",
      "1980"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Quem foi a primeira mulher a ir ao espaço?",
    "alternativas": [
      "Sally Ride",
      "Mae Jemison",
      "Valentina Tereshkova",
      "Samantha Cristoforetti",
      "Peggy Whitson"
    ],
    "correta": 2
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Como se chama o traje especial que os astronautas usam para caminhar no espaço?",
    "alternativas": [
      "Uniforme espacial",
      "Traje extraveicular (EVA)",
      "Capa térmica",
      "Armadura orbital",
      "Roupa de pressão simples"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que é a EEI (ISS)?",
    "alternativas": [
      "Um telescópio espacial",
      "A Estação Espacial Internacional",
      "Um foguete russo",
      "Uma sonda para Marte",
      "Um satélite de comunicação"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Aproximadamente a que altitude orbita a Estação Espacial Internacional?",
    "alternativas": [
      "100 km",
      "400 km",
      "1.000 km",
      "10.000 km",
      "36.000 km"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual agência espacial dos Estados Unidos coordena as missões espaciais?",
    "alternativas": [
      "ESA",
      "NASA",
      "Roscosmos",
      "JAXA",
      "CNSA"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual é o nome da agência espacial europeia?",
    "alternativas": [
      "NASA",
      "ESA",
      "ISRO",
      "CNSA",
      "JAXA"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual foi o primeiro satélite artificial a orbitar a Terra?",
    "alternativas": [
      "Explorer 1",
      "Sputnik 1",
      "Vostok 1",
      "Telstar",
      "Voyager 1"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual país lançou o Sputnik 1, em 1957?",
    "alternativas": [
      "Estados Unidos",
      "China",
      "União Soviética",
      "Alemanha",
      "Japão"
    ],
    "correta": 2
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Como são chamados os astronautas que vão ao espaço em naves russas?",
    "alternativas": [
      "Cosmonautas",
      "Taikonautas",
      "Pilotos estelares",
      "Exploradores",
      "Navegantes"
    ],
    "correta": 0
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Como são chamados os astronautas chineses?",
    "alternativas": [
      "Cosmonautas",
      "Taikonautas",
      "Exploradores",
      "Pilotos orbitais",
      "Astrônomos"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que os astronautas sentem por estarem em queda livre constante ao redor da Terra?",
    "alternativas": [
      "Muito calor",
      "Microgravidade (sensação de peso quase zero)",
      "Muita pressão",
      "Frio extremo",
      "Tontura permanente"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual missão espacial teve uma explosão a caminho da Lua, mas conseguiu voltar em segurança à Terra?",
    "alternativas": [
      "Apollo 11",
      "Apollo 13",
      "Apollo 1",
      "Gemini 8",
      "Apollo 8"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Quantos astronautas geralmente vivem ao mesmo tempo na Estação Espacial Internacional?",
    "alternativas": [
      "1",
      "Cerca de 6 a 7",
      "20",
      "50",
      "100"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que os astronautas comem no espaço?",
    "alternativas": [
      "Só comprimidos",
      "Comida desidratada e embalada especialmente",
      "Não comem nada por dias",
      "Só líquidos",
      "Comida comum sem preparo"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual empresa privada foi pioneira em levar astronautas à ISS em foguetes reutilizáveis?",
    "alternativas": [
      "Boeing",
      "SpaceX",
      "Blue Origin",
      "Virgin Galactic",
      "Airbus"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Quem é considerado o 'pai' do programa espacial que levou à Lua nos EUA?",
    "alternativas": [
      "Wernher von Braun",
      "Albert Einstein",
      "Carl Sagan",
      "Isaac Newton",
      "Stephen Hawking"
    ],
    "correta": 0
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que significa a sigla NASA?",
    "alternativas": [
      "National Aeronautics and Space Administration",
      "North American Space Agency",
      "National Astronomy Society of America",
      "New Aerospace Science Academy",
      "National Aviation Space Alliance"
    ],
    "correta": 0
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual foi a primeira nave a levar uma tripulação totalmente civil a orbitar a Terra, em missão privada?",
    "alternativas": [
      "Apollo 11",
      "Inspiration4",
      "Soyuz MS-01",
      "Mercury-Atlas 6",
      "Gemini 3"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que os astronautas usam para se exercitar e não perder massa muscular no espaço?",
    "alternativas": [
      "Nada, não é necessário",
      "Equipamentos especiais de exercício presos à estação",
      "Apenas caminhadas espaciais",
      "Suplementos alimentares",
      "Eles dormem mais"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Qual é o nome da cápsula usada atualmente pela SpaceX para levar astronautas ao espaço?",
    "alternativas": [
      "Dragon",
      "Orion",
      "Starliner",
      "Soyuz",
      "Falcon"
    ],
    "correta": 0
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "Por quanto tempo, em média, um astronauta costuma ficar numa missão na ISS?",
    "alternativas": [
      "Alguns dias",
      "Cerca de 6 meses",
      "10 anos",
      "1 semana",
      "2 anos sem parar"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma estrela?",
    "alternativas": [
      "Um planeta muito brilhante",
      "Uma bola de gás que produz luz e calor por fusão nuclear",
      "Um pedaço de rocha em chamas",
      "Um satélite natural",
      "Um tipo de cometa"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual é a estrela mais próxima da Terra?",
    "alternativas": [
      "Proxima Centauri",
      "Sirius",
      "O Sol",
      "Betelgeuse",
      "Vega"
    ],
    "correta": 2
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma constelação?",
    "alternativas": [
      "Um grupo de planetas",
      "Um agrupamento de estrelas que forma um desenho no céu",
      "Uma galáxia pequena",
      "Um tipo de nebulosa",
      "Uma lua distante"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual constelação é famosa por parecer um caçador com um cinturão de três estrelas?",
    "alternativas": [
      "Escorpião",
      "Órion",
      "Ursa Maior",
      "Touro",
      "Cassiopeia"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual é a estrela mais brilhante do céu noturno visto da Terra?",
    "alternativas": [
      "Vega",
      "Sirius",
      "Polaris",
      "Betelgeuse",
      "Antares"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Como é chamada a estrela que indica aproximadamente o norte no céu?",
    "alternativas": [
      "Sirius",
      "Vega",
      "Estrela Polar",
      "Rigel",
      "Deneb"
    ],
    "correta": 2
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que acontece quando uma estrela muito massiva chega ao fim de sua vida?",
    "alternativas": [
      "Ela vira um planeta",
      "Ela explode em uma supernova",
      "Ela se transforma em cometa",
      "Ela esfria e vira Lua",
      "Ela simplesmente desaparece"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma estrela-cadente, na verdade?",
    "alternativas": [
      "Uma estrela caindo do céu",
      "Um meteoro, pedaço de rocha queimando na atmosfera",
      "Um pedaço de Lua",
      "Um cometa inteiro",
      "Um satélite quebrado"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual é o nome do agrupamento de sete estrelas bem visível conhecido como 'Sete Irmãs'?",
    "alternativas": [
      "Cruzeiro do Sul",
      "Plêiades",
      "Ursa Menor",
      "Cassiopeia",
      "Grande Carro"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual constelação é um símbolo muito importante para orientação no hemisfério sul, inclusive na bandeira do Brasil?",
    "alternativas": [
      "Órion",
      "Cruzeiro do Sul",
      "Ursa Maior",
      "Touro",
      "Escorpião"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma nebulosa?",
    "alternativas": [
      "Uma nuvem de gás e poeira no espaço, onde estrelas podem nascer",
      "Um tipo de estrela morta",
      "Um planeta gasoso",
      "Uma galáxia espiral",
      "Um cometa gigante"
    ],
    "correta": 0
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Do que uma estrela como o Sol é composta principalmente?",
    "alternativas": [
      "Ferro e níquel",
      "Hidrogênio e hélio",
      "Água e gelo",
      "Rocha e metal",
      "Oxigênio e carbono"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que dá cor às diferentes estrelas que vemos no céu?",
    "alternativas": [
      "A distância até a Terra",
      "A temperatura da estrela",
      "O tamanho do planeta mais próximo",
      "A quantidade de luas",
      "A velocidade de rotação da Terra"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual é o nome da nossa galáxia, onde fica o Sistema Solar?",
    "alternativas": [
      "Andrômeda",
      "Via Láctea",
      "Triângulo",
      "Sombrero",
      "Redemoinho"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma estrela de nêutrons?",
    "alternativas": [
      "Uma estrela recém-nascida",
      "O núcleo extremamente denso deixado após a explosão de uma estrela massiva",
      "Uma estrela gigante vermelha",
      "Um tipo de planeta gasoso",
      "Uma estrela que nunca morre"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Qual estrela gigante vermelha é uma das mais visíveis na constelação de Órion?",
    "alternativas": [
      "Sirius",
      "Betelgeuse",
      "Vega",
      "Polaris",
      "Rigel"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Por que as estrelas parecem 'piscar' no céu à noite?",
    "alternativas": [
      "Porque elas apagam e acendem",
      "Por causa da turbulência do ar na atmosfera da Terra",
      "Porque estão se movendo muito rápido",
      "Porque mudam de cor",
      "Porque são muito pequenas"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é o Cruzeiro do Sul?",
    "alternativas": [
      "Uma estrela única muito brilhante",
      "Uma constelação usada para localizar o polo sul celeste",
      "Um planeta visível só no sul",
      "Uma galáxia vizinha",
      "Um cometa sazonal"
    ],
    "correta": 1
  },
  {
    "categoria": "Estrelas",
    "pergunta": "Quanto tempo, aproximadamente, a luz do Sol demora para chegar à Terra?",
    "alternativas": [
      "Cerca de 8 minutos",
      "1 segundo",
      "1 hora",
      "1 dia",
      "1 ano"
    ],
    "correta": 0
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é uma 'anã branca'?",
    "alternativas": [
      "Uma estrela recém-formada",
      "O que resta de uma estrela pequena a média após esgotar seu combustível",
      "Um planeta gelado",
      "Uma nave espacial antiga",
      "Um tipo de cometa"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é uma galáxia?",
    "alternativas": [
      "Um grupo de planetas próximos",
      "Um imenso conjunto de estrelas, gás e poeira unidos pela gravidade",
      "Uma estrela muito grande",
      "Um tipo de buraco negro",
      "Uma nuvem de poeira só"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual é a galáxia mais próxima da Via Láctea, que um dia poderá se fundir com ela?",
    "alternativas": [
      "Triângulo",
      "Andrômeda",
      "Sombrero",
      "Anã de Sagitário",
      "Nuvem de Magalhães"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual é o formato da nossa galáxia, a Via Láctea?",
    "alternativas": [
      "Elíptica",
      "Espiral",
      "Irregular",
      "Esférica perfeita",
      "Cúbica"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que a teoria do Big Bang explica?",
    "alternativas": [
      "Como as estrelas piscam",
      "A origem e expansão do universo a partir de um ponto extremamente denso e quente",
      "Como as luas se formam",
      "Por que os planetas giram",
      "A formação de cometas"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O universo está, atualmente, se...",
    "alternativas": [
      "Contraindo",
      "Expandindo",
      "Parado, sem mudanças",
      "Encolhendo rapidamente",
      "Congelando"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que são 'Nuvens de Magalhães'?",
    "alternativas": [
      "Nuvens de tempestade na Terra",
      "Duas pequenas galáxias satélites visíveis no hemisfério sul",
      "Um tipo de nebulosa solar",
      "Anéis de Saturno",
      "Luas de Júpiter"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual instrumento os cientistas usam para observar galáxias distantes com muitos detalhes, no espaço?",
    "alternativas": [
      "Microscópio",
      "Telescópio espacial",
      "Radar terrestre",
      "Sonar",
      "Bússola"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é matéria escura?",
    "alternativas": [
      "Poeira espacial comum",
      "Uma forma de matéria que não emite luz, mas cuja gravidade afeta galáxias",
      "Buracos negros pequenos",
      "Antimatéria visível",
      "Gás de nebulosas"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Aproximadamente quantos anos tem o universo, segundo os cientistas?",
    "alternativas": [
      "1 bilhão de anos",
      "4,6 bilhões de anos",
      "13,8 bilhões de anos",
      "100 milhões de anos",
      "1 trilhão de anos"
    ],
    "correta": 2
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é uma 'galáxia anã'?",
    "alternativas": [
      "Uma galáxia extremamente grande",
      "Uma galáxia pequena, com poucas estrelas comparada às demais",
      "Uma estrela isolada",
      "Um buraco negro pequeno",
      "Um sistema com só um planeta"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que estudamos quando olhamos para estrelas e galáxias muito distantes?",
    "alternativas": [
      "O futuro do espaço",
      "Como elas serão amanhã",
      "Como elas eram no passado, já que a luz leva tempo para chegar até nós",
      "Nada, é só decoração",
      "Apenas sua cor atual"
    ],
    "correta": 2
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual é o nome do nosso 'bairro cósmico' de galáxias, que inclui a Via Láctea e Andrômeda?",
    "alternativas": [
      "Grupo Local",
      "Aglomerado de Virgem",
      "Superaglomerado Boötes",
      "Nuvem Local",
      "Cinturão Galáctico"
    ],
    "correta": 0
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O universo é composto, em sua maior parte, por:",
    "alternativas": [
      "Planetas",
      "Estrelas",
      "Energia e matéria escura",
      "Cometas",
      "Luas"
    ],
    "correta": 2
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é o 'espaço sideral'?",
    "alternativas": [
      "O espaço vazio entre corpos celestes, fora da atmosfera dos planetas",
      "O interior de um planeta",
      "A superfície da Lua",
      "Uma nave espacial",
      "Um tipo de estrela"
    ],
    "correta": 0
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Quantas galáxias os cientistas estimam que existam no universo observável?",
    "alternativas": [
      "Cerca de 100",
      "Cerca de mil",
      "Centenas de bilhões (ou mais)",
      "Exatamente 10 mil",
      "Apenas uma"
    ],
    "correta": 2
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é o Telescópio Espacial Hubble?",
    "alternativas": [
      "Um satélite de comunicação",
      "Um telescópio que orbita a Terra e observa o universo com imagens muito nítidas",
      "Uma sonda que pousou em Marte",
      "Um radar de defesa",
      "Uma estação espacial"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual telescópio espacial, lançado em 2021, é sucessor do Hubble e observa em infravermelho?",
    "alternativas": [
      "Kepler",
      "James Webb",
      "Spitzer",
      "Chandra",
      "Gaia"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que são 'quasares'?",
    "alternativas": [
      "Estrelas pequenas e frias",
      "Núcleos extremamente brilhantes de galáxias distantes, alimentados por buracos negros",
      "Cometas gigantes",
      "Planetas fora do Sistema Solar",
      "Satélites artificiais antigos"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é um exoplaneta?",
    "alternativas": [
      "Um planeta fora do nosso Sistema Solar, orbitando outra estrela",
      "Uma lua da Terra",
      "Um planeta sem atmosfera",
      "Um asteroide grande",
      "Um cometa com órbita elíptica"
    ],
    "correta": 0
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "Qual é o nome da missão espacial famosa por descobrir milhares de exoplanetas?",
    "alternativas": [
      "Voyager",
      "Kepler",
      "Cassini",
      "Apollo",
      "Sputnik"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é um buraco negro?",
    "alternativas": [
      "Uma estrela apagada e fria",
      "Uma região do espaço com gravidade tão forte que nem a luz escapa",
      "Um planeta muito escuro",
      "Um tipo de cometa",
      "Um buraco na atmosfera"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "Como geralmente se forma um buraco negro estelar?",
    "alternativas": [
      "Do colapso de uma estrela muito massiva no final de sua vida",
      "Da junção de dois planetas",
      "Do resfriamento do Sol",
      "De uma explosão de cometas",
      "Do encontro de duas luas"
    ],
    "correta": 0
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é o 'horizonte de eventos' de um buraco negro?",
    "alternativas": [
      "Sua superfície sólida",
      "O limite a partir do qual nada, nem luz, consegue escapar",
      "Sua órbita ao redor de uma estrela",
      "O centro do buraco negro",
      "Sua cor visível"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "Em 2019, os cientistas conseguiram fazer algo inédito com um buraco negro. O quê?",
    "alternativas": [
      "Viajar até ele",
      "Tirar a primeira foto real de um buraco negro",
      "Destruí-lo com um foguete",
      "Movê-lo de lugar",
      "Ouvir seu som"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é um eclipse solar?",
    "alternativas": [
      "Quando a Terra fica entre o Sol e a Lua",
      "Quando a Lua fica entre a Terra e o Sol, escurecendo parte do dia",
      "Quando o Sol desaparece de vez",
      "Quando duas luas se encontram",
      "Quando uma estrela explode"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é um eclipse lunar?",
    "alternativas": [
      "Quando a Lua passa na frente do Sol",
      "Quando a Terra fica entre o Sol e a Lua, escurecendo a Lua",
      "Quando a Lua explode",
      "Quando o Sol cobre a Terra",
      "Quando duas estrelas se cruzam"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que causa as auroras boreais e austrais na Terra?",
    "alternativas": [
      "Reflexo da Lua",
      "Partículas do vento solar interagindo com o campo magnético da Terra",
      "Poluição atmosférica",
      "Luz de outros planetas",
      "Relâmpagos muito fortes"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é uma supernova?",
    "alternativas": [
      "O nascimento de uma estrela",
      "A explosão violenta de uma estrela massiva no fim de sua vida",
      "Uma chuva de meteoros",
      "Um tipo de eclipse",
      "Uma nova lua descoberta"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que são ondas gravitacionais, detectadas pela primeira vez em 2015?",
    "alternativas": [
      "Ondas do oceano causadas pela Lua",
      "Ondulações no próprio espaço-tempo causadas por eventos cósmicos violentos",
      "Ondas de rádio comuns",
      "Vento solar",
      "Luz visível muito forte"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é o 'Cinturão de Van Allen'?",
    "alternativas": [
      "Um anel de Saturno",
      "Uma região de partículas presas pelo campo magnético da Terra",
      "Um cinturão de asteroides",
      "Uma constelação",
      "Um tipo de nebulosa"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é uma chuva de meteoros?",
    "alternativas": [
      "Chuva comum durante a noite",
      "Quando a Terra atravessa os restos de poeira deixados por um cometa, criando muitas 'estrelas cadentes'",
      "Uma tempestade em outro planeta",
      "Neve no espaço",
      "Um tipo de eclipse"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é a 'gravidade zero' ou microgravidade sentida na órbita da Terra?",
    "alternativas": [
      "A ausência total de gravidade",
      "Uma sensação de flutuação, pois tudo cai junto na mesma velocidade ao orbitar a Terra",
      "Um campo magnético especial",
      "Falta de ar",
      "Um tipo de vento espacial"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem propôs que a Terra gira ao redor do Sol, e não o contrário, de forma revolucionária para a época?",
    "alternativas": [
      "Aristóteles",
      "Nicolau Copérnico",
      "Platão",
      "Pitágoras",
      "Ptolomeu"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual cientista aperfeiçoou o telescópio e o usou para observar luas de Júpiter e crateras da Lua?",
    "alternativas": [
      "Isaac Newton",
      "Galileu Galilei",
      "Albert Einstein",
      "Johannes Kepler",
      "Nicolau Copérnico"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem formulou as leis do movimento planetário, descrevendo órbitas elípticas?",
    "alternativas": [
      "Galileu Galilei",
      "Johannes Kepler",
      "Isaac Newton",
      "Tycho Brahe",
      "Edwin Hubble"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem formulou a Lei da Gravitação Universal?",
    "alternativas": [
      "Galileu Galilei",
      "Johannes Kepler",
      "Isaac Newton",
      "Albert Einstein",
      "Nicolau Copérnico"
    ],
    "correta": 2
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual cientista desenvolveu a Teoria da Relatividade, importante para entender o espaço-tempo?",
    "alternativas": [
      "Isaac Newton",
      "Albert Einstein",
      "Galileu Galilei",
      "Stephen Hawking",
      "Marie Curie"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem descobriu que o universo está se expandindo, observando galáxias distantes?",
    "alternativas": [
      "Carl Sagan",
      "Edwin Hubble",
      "Galileu Galilei",
      "Neil deGrasse Tyson",
      "Isaac Newton"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual antiga civilização construiu observatórios e calendários baseados em observações precisas do céu, como os maias?",
    "alternativas": [
      "Egípcios apenas",
      "Maias",
      "Vikings",
      "Romanos apenas",
      "Fenícios"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Antigamente, muitas culturas acreditavam que a Terra era o centro do universo. Como se chama essa ideia?",
    "alternativas": [
      "Heliocentrismo",
      "Geocentrismo",
      "Universo Plano",
      "Teoria do Big Bang",
      "Relatividade"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual é o nome da ideia, hoje aceita, de que o Sol está no centro do Sistema Solar?",
    "alternativas": [
      "Geocentrismo",
      "Heliocentrismo",
      "Teoria Lunar",
      "Modelo de Ptolomeu",
      "Teocentrismo"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem foi Tycho Brahe?",
    "alternativas": [
      "Um astronauta moderno",
      "Um astrônomo que fez observações precisas do céu antes da invenção do telescópio",
      "O criador do primeiro foguete",
      "O inventor do calendário romano",
      "Um físico do século 20"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual foi um dos primeiros povos a mapear constelações e criar mitologias sobre elas?",
    "alternativas": [
      "Os gregos antigos",
      "Os habitantes da Lua",
      "Astronautas modernos",
      "Cientistas do século 20",
      "Exploradores espaciais atuais"
    ],
    "correta": 0
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "O que Stephen Hawking estudou profundamente, trazendo grandes descobertas sobre o assunto?",
    "alternativas": [
      "Vulcões",
      "Buracos negros",
      "Oceanos",
      "Florestas tropicais",
      "Dinossauros"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem foi Carl Sagan?",
    "alternativas": [
      "Um astronauta que foi à Lua",
      "Um famoso astrônomo e divulgador científico, autor de 'Cosmos'",
      "O inventor do telescópio",
      "Um cosmonauta russo",
      "O criador da NASA"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Em que século o telescópio foi inventado e começou a revolucionar a astronomia?",
    "alternativas": [
      "Século 10",
      "Século 17",
      "Século 20",
      "Século 5",
      "Século 25"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual foi a primeira sonda a sair do Sistema Solar rumo ao espaço interestelar?",
    "alternativas": [
      "Voyager 1",
      "Apollo 11",
      "Sputnik 1",
      "Cassini",
      "New Horizons"
    ],
    "correta": 0
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual era a 'Corrida Espacial'?",
    "alternativas": [
      "Uma competição de foguetes de brinquedo",
      "A disputa entre EUA e União Soviética para avançar na exploração espacial durante a Guerra Fria",
      "Uma corrida de carros na Lua",
      "Um campeonato de astronomia",
      "Um evento esportivo atual"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual sonda espacial foi enviada para estudar Saturno e seus anéis por muitos anos?",
    "alternativas": [
      "Cassini",
      "Voyager 2",
      "New Horizons",
      "Juno",
      "Galileo"
    ],
    "correta": 0
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual sonda sobrevoou Plutão pela primeira vez, em 2015?",
    "alternativas": [
      "Voyager 1",
      "New Horizons",
      "Cassini",
      "Juno",
      "Pioneer 10"
    ],
    "correta": 1
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Qual foi a primeira nave a pousar com sucesso em Marte e enviar imagens de sua superfície?",
    "alternativas": [
      "Viking 1",
      "Apollo 11",
      "Sputnik 1",
      "Curiosity",
      "Perseverance"
    ],
    "correta": 0
  },
  {
    "categoria": "História da Astronomia",
    "pergunta": "Quem foi a primeira pessoa negra a ir ao espaço, em 1983?",
    "alternativas": [
      "Mae Jemison",
      "Guion Bluford",
      "Neil Armstrong",
      "Yuri Gagarin",
      "Sally Ride"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Para que serve um foguete?",
    "alternativas": [
      "Apenas para observar estrelas",
      "Para vencer a gravidade da Terra e levar cargas ou pessoas ao espaço",
      "Para prever o tempo",
      "Para tirar fotos da Lua",
      "Para medir a temperatura do Sol"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é um satélite artificial?",
    "alternativas": [
      "Uma lua natural",
      "Um objeto feito por humanos que orbita a Terra ou outro corpo celeste",
      "Um tipo de estrela",
      "Um cometa lançado por humanos",
      "Um telescópio na Terra"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Para que servem os satélites de GPS?",
    "alternativas": [
      "Tirar fotos de outros planetas",
      "Ajudar a localizar posições exatas na Terra",
      "Estudar buracos negros",
      "Enviar pessoas à Lua",
      "Prever terremotos"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é um telescópio?",
    "alternativas": [
      "Um instrumento que amplia sons distantes",
      "Um instrumento que capta luz para observar objetos distantes, como estrelas e planetas",
      "Um tipo de foguete",
      "Uma nave espacial tripulada",
      "Um satélite de comunicação"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que faz um rover, como o usado em Marte?",
    "alternativas": [
      "Fica parado tirando fotos do céu",
      "Um veículo robótico que se move pela superfície de um planeta, coletando dados",
      "Um satélite que orbita o planeta",
      "Uma estação espacial",
      "Um foguete de retorno"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Qual é o nome do rover da NASA que está atualmente explorando Marte em busca de sinais de vida antiga?",
    "alternativas": [
      "Curiosity",
      "Perseverance",
      "Spirit",
      "Opportunity",
      "Sojourner"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que significa a sigla 'ISS' em inglês, referente à estação espacial?",
    "alternativas": [
      "International Space Station",
      "Interstellar Science System",
      "International Solar Station",
      "Inner Space Structure",
      "Intergalactic Space Ship"
    ],
    "correta": 0
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é um foguete 'reutilizável'?",
    "alternativas": [
      "Um foguete que só pode ser usado uma vez",
      "Um foguete que pode pousar de volta e ser usado em outras missões",
      "Um foguete feito de material reciclado",
      "Um foguete sem motor",
      "Um foguete de brinquedo"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Qual empresa é famosa por desenvolver foguetes que pousam verticalmente de volta à Terra?",
    "alternativas": [
      "Boeing",
      "SpaceX",
      "Airbus",
      "Lockheed Martin",
      "Embraer"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é o combustível usado para lançar a maioria dos foguetes?",
    "alternativas": [
      "Água comum",
      "Combustíveis líquidos ou sólidos que geram muita energia ao serem queimados",
      "Energia solar apenas",
      "Vento",
      "Eletricidade de baterias comuns"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Como as naves espaciais protegem os astronautas da radiação e do vácuo do espaço?",
    "alternativas": [
      "Não protegem, é perigoso mesmo",
      "Com estruturas pressurizadas e blindagens especiais",
      "Usando apenas roupas comuns",
      "Ficando sempre próximas à Terra",
      "Usando guarda-chuvas especiais"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é uma 'sonda espacial'?",
    "alternativas": [
      "Uma nave não tripulada enviada para explorar o espaço e enviar dados à Terra",
      "Um tipo de estrela",
      "Um traje de astronauta",
      "Um telescópio na Terra",
      "Um satélite de TV"
    ],
    "correta": 0
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Qual foi a primeira nave a levar seres humanos à Lua e trazê-los de volta em segurança?",
    "alternativas": [
      "Apollo 11",
      "Sputnik 1",
      "Vostok 1",
      "Soyuz 1",
      "Gemini 4"
    ],
    "correta": 0
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Como as naves conseguem voltar à Terra sem queimar completamente ao entrar na atmosfera?",
    "alternativas": [
      "Elas não voltam",
      "Usam escudos térmicos especiais que resistem ao calor da reentrada",
      "Diminuem a velocidade antes de chegar ao espaço",
      "Usam gelo para se proteger",
      "Aterrissam fora da atmosfera"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é o 'traje espacial' pressurizado usado fora da nave?",
    "alternativas": [
      "Uma roupa comum de frio",
      "Um equipamento que fornece oxigênio, pressão e proteção térmica ao astronauta no espaço",
      "Um paraquedas especial",
      "Um capacete apenas",
      "Uma roupa de mergulho comum"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Qual telescópio famoso NÃO fica no espaço, mas sim em observatórios na Terra, em locais altos e secos?",
    "alternativas": [
      "Hubble",
      "James Webb",
      "Telescópios terrestres, como os do Observatório do Atacama",
      "Kepler",
      "Spitzer"
    ],
    "correta": 2
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que são os 'painéis solares' usados em satélites e na ISS?",
    "alternativas": [
      "Espelhos para refletir o Sol",
      "Estruturas que captam luz solar e a transformam em energia elétrica",
      "Escudos contra meteoros",
      "Antenas de rádio",
      "Radares de navegação"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é 'lançar em órbita'?",
    "alternativas": [
      "Pousar em outro planeta",
      "Colocar um objeto girando ao redor da Terra ou de outro corpo, na velocidade certa para não cair nem escapar",
      "Explodir um foguete no ar",
      "Enviar sinais de rádio",
      "Fotografar o espaço"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "Qual é a velocidade aproximada necessária para um foguete escapar da gravidade da Terra (velocidade de escape)?",
    "alternativas": [
      "Cerca de 11 km por segundo",
      "100 km por hora",
      "1 km por hora",
      "500 km por segundo",
      "Não existe velocidade necessária"
    ],
    "correta": 0
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que faz um planetário, como o da UFSM?",
    "alternativas": [
      "Lança foguetes de verdade",
      "Projeta o céu e os astros em uma cúpula, simulando o espaço para fins educativos",
      "Fabrica satélites",
      "Treina astronautas para irem à Lua",
      "Mede terremotos"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "No espaço, como fica o som de uma explosão, por exemplo?",
    "alternativas": [
      "Muito alto",
      "Não se propaga, pois no vácuo não há ar para transmitir o som",
      "Mais grave que na Terra",
      "Ecoa por dias",
      "Vira luz"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que os astronautas parecem 'flutuar' dentro da Estação Espacial Internacional?",
    "alternativas": [
      "Porque não há gravidade nenhuma no espaço",
      "Porque estão em queda livre constante ao redor da Terra, junto com a estação",
      "Porque usam jatos nos pés",
      "Porque são mais leves no espaço",
      "Porque a estação gira muito rápido"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O espaço tem cor. Qual é a cor predominante do céu visto de fora da atmosfera?",
    "alternativas": [
      "Azul",
      "Preto, pontilhado de estrelas",
      "Verde",
      "Vermelho",
      "Roxo"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que o céu da Terra é azul durante o dia?",
    "alternativas": [
      "Por causa do reflexo dos oceanos",
      "Porque a atmosfera espalha mais a luz azul do Sol do que as outras cores",
      "Porque o Sol é azul",
      "Por causa das nuvens",
      "Por causa da poeira espacial"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Um dia em Vênus é mais longo que:",
    "alternativas": [
      "Um dia na Terra",
      "Um ano em Vênus",
      "Uma hora na Terra",
      "Um mês na Lua",
      "Um dia em Marte"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Quanto tempo, aproximadamente, dura um 'dia' completo na Lua (do nascer ao pôr do Sol)?",
    "alternativas": [
      "24 horas, como na Terra",
      "Cerca de 14 dias terrestres de luz e 14 de escuridão",
      "1 hora",
      "1 ano inteiro",
      "1 semana apenas de luz"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Se você pudesse dirigir um carro até o Sol a 100 km/h sem parar, quanto tempo, aproximadamente, levaria?",
    "alternativas": [
      "Algumas horas",
      "Alguns dias",
      "Mais de 100 anos",
      "1 ano",
      "1 semana"
    ],
    "correta": 2
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que os astronautas parecem ficar mais altos no espaço?",
    "alternativas": [
      "Porque comem alimentos especiais",
      "Porque a coluna vertebral se alonga levemente sem o peso da gravidade puxando para baixo",
      "Porque usam sapatos especiais",
      "Porque o traje espacial estica o corpo",
      "Isso não acontece de verdade"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que aconteceria com uma vela acesa se você tentasse acendê-la em microgravidade?",
    "alternativas": [
      "Queimaria igual na Terra",
      "A chama ficaria arredondada e mais fraca, sem a chama 'em lágrima' comum na Terra",
      "Não acenderia nunca",
      "Explodiria imediatamente",
      "Ficaria azul intensa"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Quantos planetas do Sistema Solar podem ser vistos a olho nu, sem telescópio, em boas condições?",
    "alternativas": [
      "Nenhum",
      "Apenas a Terra",
      "Cinco (Mercúrio, Vênus, Marte, Júpiter e Saturno)",
      "Todos os oito",
      "Somente Júpiter"
    ],
    "correta": 2
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que a Lua sempre mostra o mesmo lado para a Terra?",
    "alternativas": [
      "Porque ela não gira",
      "Porque seu período de rotação é igual ao período que leva para orbitar a Terra (rotação sincronizada)",
      "Porque a Terra a segura sempre do mesmo jeito",
      "Porque não tem gravidade",
      "Porque é mais leve de um lado"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que causa as marés nos oceanos da Terra?",
    "alternativas": [
      "O vento apenas",
      "A atração gravitacional da Lua (e também do Sol)",
      "As correntes marítimas sozinhas",
      "A rotação da Terra apenas",
      "O aquecimento da água"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Qual é a temperatura aproximada na superfície do Sol?",
    "alternativas": [
      "100°C",
      "1.000°C",
      "Cerca de 5.500°C",
      "1 milhão de °C",
      "0°C"
    ],
    "correta": 2
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Uma pessoa pesaria menos, o mesmo ou mais na Lua do que na Terra?",
    "alternativas": [
      "O mesmo",
      "Muito mais",
      "Bem menos, por causa da gravidade mais fraca da Lua",
      "Depende só da roupa usada",
      "É impossível calcular"
    ],
    "correta": 2
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Quantas 'estrelas' aproximadamente conseguimos ver a olho nu numa noite bem escura, sem cidade por perto?",
    "alternativas": [
      "Cerca de 10",
      "Cerca de 2 a 3 mil",
      "1 milhão",
      "100",
      "Nenhuma"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que os astronautas usam luvas grossas em seus trajes espaciais?",
    "alternativas": [
      "Só para o visual",
      "Para proteger as mãos de temperaturas extremas e da falta de pressão no espaço",
      "Porque é moda",
      "Para segurar melhor o capacete",
      "Para não sentir frio nos pés"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que é o 'efeito overview', relatado por muitos astronautas ao ver a Terra do espaço?",
    "alternativas": [
      "Enjoo espacial comum",
      "Uma mudança profunda na forma de ver o planeta, sentindo sua fragilidade e unidade",
      "Um problema de visão",
      "Uma doença rara",
      "Um tipo de tontura física apenas"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Do espaço, é possível ver alguma construção humana feita na Terra, mesmo à distância?",
    "alternativas": [
      "Não, nada é visível",
      "Sim, algumas luzes de cidades à noite e grandes estruturas em certas condições",
      "Só é possível ver o Brasil",
      "É possível ler placas de rua",
      "Só se vê o formato dos países"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que usamos roupas espaciais brancas geralmente?",
    "alternativas": [
      "Para combinar com as estrelas",
      "Porque a cor branca reflete melhor o calor do Sol, ajudando a controlar a temperatura",
      "Para ficar mais bonito nas fotos",
      "Por tradição apenas",
      "Porque é a única cor disponível"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O planeta Saturno é tão menos denso que a água que, hipoteticamente, o que aconteceria se ele fosse colocado numa banheira gigante de água?",
    "alternativas": [
      "Afundaria rápido",
      "Flutuaria",
      "Explodiria",
      "Congelaria a água",
      "Nada aconteceria"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que é o 'zênite'?",
    "alternativas": [
      "Um planeta distante",
      "O ponto do céu exatamente acima da cabeça de um observador",
      "Uma estrela específica",
      "O nome de uma constelação",
      "Um tipo de eclipse"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Quantas 'luas cheias' aproximadamente ocorrem, em média, por ano na Terra?",
    "alternativas": [
      "1",
      "4",
      "12 a 13",
      "24",
      "52"
    ],
    "correta": 2
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que é o horizonte de um planeta?",
    "alternativas": [
      "O centro do planeta",
      "A linha aparente onde o céu parece encontrar a superfície, vista de um observador",
      "Uma órbita distante",
      "Um tipo de atmosfera",
      "A parte mais fria do planeta"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Qual é considerado o limite (não oficial, mas muito usado) entre a atmosfera da Terra e o espaço?",
    "alternativas": [
      "A Linha de Kármán, a cerca de 100 km de altitude",
      "1 km de altitude",
      "O topo do Monte Everest",
      "A órbita da Lua",
      "A camada de ozônio apenas"
    ],
    "correta": 0
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Se o Sol se apagasse de repente, quanto tempo levaríamos para perceber, na Terra?",
    "alternativas": [
      "Instantaneamente",
      "Cerca de 8 minutos, tempo que a luz leva para chegar até nós",
      "1 hora",
      "1 dia inteiro",
      "1 semana"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "A que distância média a Lua fica da Terra?",
    "alternativas": [
      "Cerca de 384 mil km",
      "Cerca de 1 milhão de km",
      "Cerca de 10 mil km",
      "Cerca de 1 bilhão de km",
      "Cerca de 50 mil km"
    ],
    "correta": 0
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Qual é a teoria mais aceita para a formação da Lua?",
    "alternativas": [
      "Ela sempre existiu junto com a Terra",
      "Formou-se a partir de destroços após um grande impacto entre a Terra jovem e um corpo do tamanho de Marte",
      "Foi capturada de outra galáxia",
      "Foi um pedaço do Sol",
      "Formou-se dentro de Júpiter"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que causa as 'fases da Lua' que vemos, como lua cheia e lua nova?",
    "alternativas": [
      "A Lua muda de tamanho",
      "A posição relativa entre Sol, Terra e Lua, que muda a parte iluminada visível da Lua",
      "A Lua gira mais rápido em certos dias",
      "Nuvens cobrindo a Lua",
      "A Lua muda de cor"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que são as 'crateras' visíveis na superfície da Lua?",
    "alternativas": [
      "Vulcões ativos",
      "Marcas deixadas por impactos de asteroides e meteoritos ao longo de bilhões de anos",
      "Lagos congelados",
      "Construções antigas",
      "Sombras da Terra"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "A Lua tem atmosfera respirável como a Terra?",
    "alternativas": [
      "Sim, muito parecida",
      "Não, ela praticamente não tem atmosfera",
      "Sim, mas só de manhã",
      "Só em algumas crateras",
      "Sim, igual a Marte"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Qual foi o programa espacial responsável por levar humanos à Lua entre 1969 e 1972?",
    "alternativas": [
      "Programa Gemini",
      "Programa Apollo",
      "Programa Artemis",
      "Programa Mercury",
      "Programa Soyuz"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Quantas missões Apollo conseguiram pousar astronautas na superfície da Lua?",
    "alternativas": [
      "1",
      "3",
      "6",
      "10",
      "12"
    ],
    "correta": 2
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Como se chama o programa atual da NASA que pretende levar humanos de volta à Lua, incluindo a primeira mulher?",
    "alternativas": [
      "Programa Apollo 2",
      "Programa Artemis",
      "Programa Orion Only",
      "Programa Lunar X",
      "Programa Selene"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que os astronautas da Apollo trouxeram da Lua para estudos na Terra?",
    "alternativas": [
      "Água líquida",
      "Amostras de rochas e solo lunar",
      "Plantas lunares",
      "Gelo colorido",
      "Nada, só fotos"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Por que a gravidade na Lua é bem mais fraca que na Terra?",
    "alternativas": [
      "Porque a Lua é muito mais fria",
      "Porque a Lua tem massa muito menor que a Terra",
      "Porque não há ar na Lua",
      "Porque a Lua gira mais devagar",
      "Porque está mais perto do Sol"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O chamado 'lado oculto' da Lua é aquele que:",
    "alternativas": [
      "Fica sempre escuro, sem luz do Sol",
      "Nunca é visto diretamente da Terra, por causa da rotação sincronizada da Lua",
      "É feito de gelo",
      "Tem um oceano escondido",
      "É onde ficam todos os astronautas"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Qual país pousou uma sonda com sucesso no lado oculto da Lua pela primeira vez, em 2019?",
    "alternativas": [
      "Estados Unidos",
      "Rússia",
      "China",
      "Índia",
      "Japão"
    ],
    "correta": 2
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que é um 'eclipse total da Lua', visto da Terra?",
    "alternativas": [
      "Quando a Lua para de girar",
      "Quando a sombra da Terra cobre totalmente a Lua",
      "Quando a Lua desaparece de vez",
      "Quando duas luas se cruzam",
      "Quando o Sol passa na frente da Lua"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "Aproximadamente quanto tempo a Lua leva para orbitar a Terra uma vez?",
    "alternativas": [
      "1 dia",
      "1 semana",
      "Cerca de 27 a 29 dias",
      "1 ano",
      "1 hora"
    ],
    "correta": 2
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que os cientistas esperam encontrar em crateras permanentemente escuras nos polos da Lua, que pode ajudar em futuras missões?",
    "alternativas": [
      "Ouro",
      "Gelo de água",
      "Petróleo",
      "Plantas",
      "Diamantes"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Por que Marte é chamado de 'Planeta Vermelho'?",
    "alternativas": [
      "Por causa de vulcões em erupção",
      "Por causa do óxido de ferro (ferrugem) presente em seu solo",
      "Por causa de sua atmosfera densa",
      "Por refletir a cor do Sol",
      "Por ter muita água líquida na superfície"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Qual é o nome da maior montanha (e do maior vulcão) conhecida do Sistema Solar, localizada em Marte?",
    "alternativas": [
      "Monte Everest",
      "Olympus Mons",
      "Monte Fuji",
      "Vale Marineris",
      "Monte Elbrus"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "O que é o Valles Marineris, em Marte?",
    "alternativas": [
      "Um oceano gelado",
      "Um enorme sistema de cânions, um dos maiores do Sistema Solar",
      "Uma cratera pequena",
      "Um vulcão extinto",
      "Uma cordilheira de gelo"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Marte tem quantas luas?",
    "alternativas": [
      "Nenhuma",
      "Duas: Fobos e Deimos",
      "Uma, chamada de Lua Vermelha",
      "Cinco luas",
      "Sete luas grandes"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Qual é a principal razão pela qual os cientistas têm tanto interesse em explorar Marte?",
    "alternativas": [
      "Porque é o planeta mais bonito",
      "Buscar sinais de água e possível vida passada, além de estudar seu potencial para futuras missões humanas",
      "Porque tem ouro",
      "Porque é o planeta mais próximo do Sol",
      "Porque não tem gravidade"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Os rovers enviados a Marte são movidos principalmente por qual fonte de energia?",
    "alternativas": [
      "Gasolina",
      "Painéis solares ou geradores nucleares compactos",
      "Pilhas comuns",
      "Vento marciano",
      "Carvão"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Qual é a cor do céu em Marte durante o dia, diferente do azul da Terra?",
    "alternativas": [
      "Azul igual à Terra",
      "Avermelhado/alaranjado, por causa da poeira fina na atmosfera",
      "Verde",
      "Roxo escuro",
      "Preto"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Quanto tempo, aproximadamente, dura um dia em Marte comparado ao da Terra?",
    "alternativas": [
      "Bem mais curto, 2 horas",
      "Muito parecido, cerca de 24 horas e 40 minutos",
      "Muito mais longo, uma semana inteira",
      "Igual a um mês terrestre",
      "Não tem dia definido"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "O que a missão Perseverance, da NASA, tem investigado especificamente em Marte?",
    "alternativas": [
      "Só o clima",
      "Sinais de vida microbiana antiga e coleta de amostras para futuro retorno à Terra",
      "A Lua de Marte apenas",
      "Vulcões ativos apenas",
      "Construções alienígenas confirmadas"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Quanto tempo, aproximadamente, uma viagem tripulada até Marte levaria hoje, apenas de ida?",
    "alternativas": [
      "Poucos dias",
      "Cerca de 6 a 9 meses",
      "10 anos",
      "1 mês",
      "24 horas"
    ],
    "correta": 1
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "O que é o 'terminador' de um planeta ou da Lua?",
    "alternativas": [
      "Um robô espacial",
      "A linha que separa o lado iluminado do lado escuro de um corpo celeste",
      "Uma cratera específica",
      "Um tipo de eclipse",
      "Uma tempestade solar"
    ],
    "correta": 1
  },
  {
    "categoria": "Sistema Solar",
    "pergunta": "Qual planeta tem o dia (rotação) mais rápido do Sistema Solar?",
    "alternativas": [
      "Terra",
      "Marte",
      "Júpiter",
      "Vênus",
      "Mercúrio"
    ],
    "correta": 2
  },
  {
    "categoria": "Estrelas",
    "pergunta": "O que é o 'ano-luz'?",
    "alternativas": [
      "Um tipo de calendário",
      "A distância que a luz percorre em um ano, usada para medir distâncias no espaço",
      "Um ano na Lua",
      "Um período de brilho",
      "Um tipo de eclipse anual"
    ],
    "correta": 1
  },
  {
    "categoria": "Astronautas e Missões",
    "pergunta": "O que é a 'quarentena' que os astronautas às vezes cumprem antes e depois de uma missão?",
    "alternativas": [
      "Um tipo de treino físico",
      "Um período de isolamento para evitar contaminações e proteger a saúde deles e dos outros",
      "Um exame de vista apenas",
      "Uma folga remunerada",
      "Um teste de resistência ao frio"
    ],
    "correta": 1
  },
  {
    "categoria": "Tecnologia Espacial",
    "pergunta": "O que é o 'módulo lunar', usado nas missões Apollo?",
    "alternativas": [
      "A parte da nave que ficava em órbita da Terra",
      "A parte da espaçonave projetada para pousar na Lua e depois decolar de volta",
      "Um satélite de comunicação",
      "Um telescópio lunar",
      "Um veículo terrestre comum"
    ],
    "correta": 1
  },
  {
    "categoria": "Marte",
    "pergunta": "Como é chamado o processo de futuramente tentar tornar Marte mais parecido com a Terra, tema comum em estudos e ficção científica?",
    "alternativas": [
      "Aterrissagem",
      "Terraformação",
      "Marcianização",
      "Solarização",
      "Orbitação"
    ],
    "correta": 1
  },
  {
    "categoria": "Galáxias e Universo",
    "pergunta": "O que é o 'Grande Colisor de Hádrons' (LHC) usado para estudar, entre outras coisas, no contexto do universo?",
    "alternativas": [
      "Buracos negros diretamente",
      "Partículas subatômicas, ajudando a entender as leis fundamentais do universo",
      "Luas de outros planetas",
      "Clima espacial",
      "Cometas"
    ],
    "correta": 1
  },
  {
    "categoria": "Lua e Exploração Lunar",
    "pergunta": "O que é 'regolito lunar'?",
    "alternativas": [
      "Um tipo de rocha rara",
      "A camada de poeira e solo solto que cobre a superfície da Lua",
      "Um mineral só encontrado na Terra",
      "Um tipo de gelo",
      "Uma nuvem de poeira na atmosfera lunar"
    ],
    "correta": 1
  },
  {
    "categoria": "Buracos Negros e Fenômenos",
    "pergunta": "O que é o 'brilho zodiacal', um fraco brilho às vezes visto no céu?",
    "alternativas": [
      "Luz refletida por poeira interplanetária no plano do Sistema Solar",
      "Um tipo de aurora",
      "A luz da Via Láctea apenas",
      "Reflexo da Lua",
      "Luz de satélites artificiais"
    ],
    "correta": 0
  },
  {
    "categoria": "Curiosidades do Espaço",
    "pergunta": "Por que se diz que 'somos feitos de poeira de estrelas'?",
    "alternativas": [
      "É apenas uma expressão sem base científica",
      "Porque muitos elementos que formam nosso corpo foram criados dentro de estrelas que explodiram há bilhões de anos",
      "Porque vivemos empoeirados",
      "Porque a Terra é feita de poeira lunar",
      "Porque comemos poeira sem perceber"
    ],
    "correta": 1
  }
];
