# 🚀 Quiz Espacial — Planetário UFSM

Quiz interativo sobre espaço, feito para rodar em tela touchscreen. Cada rodada
tem 10 perguntas (sorteadas de um banco com 200+), com 5 alternativas cada.
A cada resposta, um astronauta avança por uma trilha em direção a uma nave.
Antes de jogar, a pessoa se cadastra com nome, contato e rede social.

100% HTML + CSS + JavaScript puro — sem build, sem instalação de nada.
Basta abrir o `index.html` no navegador.

## 📁 Estrutura do projeto

```
quiz-planetario/
├── index.html          → estrutura das telas (abertura, cadastro, jogo, resultado)
├── css/
│   └── style.css        → todo o visual (cores, fontes, animações, responsividade)
├── js/
│   ├── questions.js      → banco de perguntas (200+) — EDITE AQUI para add/remover perguntas
│   ├── sheets-config.js  → cole aqui a URL do Google Sheets (passo a passo abaixo)
│   └── app.js            → lógica do jogo (telas, pontuação, animação da trilha)
└── README.md
```

## ▶️ Como rodar

1. Baixe/clone a pasta `quiz-planetario`.
2. Dê duplo clique em `index.html` para abrir no navegador — já funciona!
3. Para rodar na tela touch do planetário, recomendamos abrir o navegador
   em **modo tela cheia / kiosk**:
   - **Chrome (Windows/Linux):** `chrome --kiosk "caminho/para/index.html"`
   - **Chrome (Mac):** `open -a "Google Chrome" --args --kiosk "caminho/para/index.html"`
   - Ou simplesmente aperte **F11** no navegador para tela cheia.

## ✏️ Como editar as perguntas

Abra `js/questions.js`. Cada pergunta segue este formato:

```js
{
  "categoria": "Sistema Solar",
  "pergunta": "Qual é o maior planeta do Sistema Solar?",
  "alternativas": ["Saturno", "Netuno", "Terra", "Júpiter", "Urano"],
  "correta": 3
}
```

- `alternativas`: sempre 5 opções, nessa ordem.
- `correta`: o **índice** (posição, começando em 0) da alternativa certa dentro do array acima.
  No exemplo, "Júpiter" está na posição 3 (0, 1, 2, **3**), por isso `"correta": 3`.

Para adicionar uma pergunta nova, copie um bloco `{ ... }`, edite os textos e
adicione uma vírgula antes do próximo item da lista. Para remover, apague o
bloco inteiro (incluindo a vírgula depois dele, se for o último).

Outras coisas editáveis em `js/app.js`, logo no topo:
- `PERGUNTAS_POR_RODADA` → quantas perguntas por partida (hoje: 10)
- `EMBARALHAR_ALTERNATIVAS` → true/false para embaralhar a ordem das opções

## 🎨 Como editar o visual

Tudo fica em `css/style.css`. As cores principais estão nas variáveis no topo
do arquivo (fácil trocar a paleta toda de uma vez):

```css
:root {
  --azul-profundo: #0B1330;
  --roxo-nebulosa: #8B5FE6;
  --ciano-estelar: #45D9E0;
  --amarelo-estrela: #FFD75E;
  --rosa-cometa: #FF6F91;
  ...
}
```

As fontes usadas são **Baloo 2** (títulos, arredondada e divertida — boa
pegada infantil) e **Nunito** (textos, bem legível). Para trocar, edite o
link do Google Fonts no `index.html` e os `font-family` no `style.css`.

## 📊 Conectando ao Google Sheets (salvar nome, contato e rede social)

O quiz já funciona sem isso (os cadastros ficam salvos no navegador como
backup). Para também cair automaticamente numa planilha do Google, siga:

### Passo 1 — Crie a planilha
1. Crie uma planilha nova no Google Sheets.
2. Na primeira linha, crie as colunas: `nome`, `contato`, `rede`, `dataHora`.

### Passo 2 — Crie o "Web App" com Google Apps Script
1. Na planilha, vá em **Extensões → Apps Script**.
2. Apague o conteúdo padrão e cole este código:

```javascript
function doPost(e) {
  const planilha = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const dados = JSON.parse(e.postData.contents);
  planilha.appendRow([dados.nome, dados.contato, dados.rede, dados.dataHora]);
  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Clique em **Implantar → Nova implantação**.
4. Em "Tipo", escolha **App da Web**.
5. Em "Quem pode acessar", escolha **Qualquer pessoa**.
6. Clique em **Implantar** e autorize as permissões pedidas.
7. Copie a **URL do app da Web** gerada (algo como
   `https://script.google.com/macros/s/XXXXXXX/exec`).

### Passo 3 — Cole a URL no projeto
Abra `js/sheets-config.js` e cole a URL:

```javascript
const SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/XXXXXXX/exec";
```

Pronto! Agora cada cadastro feito no quiz vai direto para a sua planilha,
além de continuar guardando uma cópia local no navegador como segurança.

> 💡 Se quiser reaproveitar os cadastros que já ficaram salvos só no
> navegador (antes de configurar o Sheets), abra o Console do navegador
> (F12) na página do quiz e digite:
> `copy(localStorage.getItem("quizPlanetarioCadastros"))` — isso copia os
> dados em formato JSON para você colar onde quiser.

## 🔧 Editando no VSCode e subindo pro GitHub

1. Abra a pasta `quiz-planetario` no VSCode (`Arquivo → Abrir Pasta`).
2. Edite os arquivos normalmente — recomendo a extensão **Live Server** no
   VSCode para ver as mudanças ao vivo enquanto edita (clique direito no
   `index.html` → "Open with Live Server").
3. Para subir ao GitHub:
   ```bash
   cd quiz-planetario
   git init
   git add .
   git commit -m "Quiz espacial - versão inicial"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push -u origin main
   ```
4. Se quiser publicar online gratuitamente (além de rodar local na tela
   touch), vá em **Settings → Pages** no repositório do GitHub e ative o
   **GitHub Pages** apontando para a branch `main`.

## 💡 Ideias para o futuro (totalmente opcional)

- Adicionar um placar dos melhores visitantes do dia (ranking).
- Trocar os emojis 🧑‍🚀 🛸 por ilustrações próprias (basta trocar o emoji
  pelo `<img src="assets/sua-imagem.svg">` nos elementos `.astronauta-trilha`
  e `.nave-trilha` do `index.html`).
- Adicionar sons de acerto/erro (basta um `<audio>` e um `.play()` no `app.js`).

Bom quiz e boa exploração espacial! 🌌
