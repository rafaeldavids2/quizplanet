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

Há duas formas de editar as perguntas — escolha a que for mais prática:

**Opção A — pela planilha do Google (sem mexer em código)**
Depois de configurar o Google Sheets (seção abaixo), siga o
`PERGUNTAS-PASSO-A-PASSO.md`: ele cria uma aba "Perguntas" na sua
planilha, onde qualquer pessoa pode adicionar, editar ou remover
perguntas direto nas células. Essa é a forma recomendada para quem vai
operar o quiz no dia a dia sem depender de programação.

**Opção B — editando o arquivo `js/questions.js`**
Esse arquivo é o banco de perguntas "de fábrica", sempre usado como
ponto de partida (e como reserva, caso a planilha esteja indisponível).
Cada pergunta segue este formato:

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
  --indigo-profundo: #090C1F;
  --cobre: #C9A15B;
  --ciano: #4FB8C4;
  --coral: #D97C6E;
  --verde-acerto: #6FBF8B;
  ...
}
```

As fontes usadas são **Space Grotesk** (títulos, geométrica e com caráter
espacial) e **Inter** (textos, neutra e bem legível). Para trocar, edite o
link do Google Fonts no `index.html` e os `font-family` no `style.css`.

## 📊 Conectando ao Google Sheets (salvar nome, contato, rede e pontuação)

O quiz já funciona sem isso (os registros ficam salvos no navegador como
backup). Para também cair automaticamente numa planilha do Google, siga:

⚠️ **Importante:** o envio para a planilha acontece só no **final da
rodada** (quando a pontuação final já existe), não na hora do cadastro.
Cada linha da planilha corresponde a uma pessoa que completou as 10
perguntas.

### Passo 1 — Crie a planilha
1. Crie uma planilha nova no Google Sheets.
2. Renomeie a primeira aba para exatamente **`DadosQuizGeral`**.
3. Na primeira linha dessa aba, crie estas colunas (a ordem entre elas não
   importa mais — o script identifica cada uma pelo nome):
   `Nome`, `Contato`, `RedeSocial`, `Pontuação`, `DataHora`.

### Passo 2 — Suba o código do Apps Script
Siga o `RANKING-PASSO-A-PASSO.md` deste projeto — ele tem o passo a passo
completo (colar o `apps-script.gs`, implantar como Web App, copiar a URL,
colar em `js/sheets-config.js`, e testar).

> ⚠️ Se você já tinha uma implantação antiga: **não crie uma implantação
> nova** (isso geraria outra URL). Vá em **Implantar → Gerenciar
> implantações → ícone de lápis → Versão: Nova versão → Implantar**. A URL
> continua a mesma.

### 🐛 Correção: pontuação caindo na coluna errada
O `apps-script.gs` atual não depende mais da posição das colunas — ele lê
o cabeçalho da aba `DadosQuizGeral` e escreve cada dado na coluna com o
nome certo (mesmo que você reordene ou renomeie colunas depois). Também
passou a usar sempre a aba chamada exatamente `DadosQuizGeral`, em vez de
"a aba que estiver aberta no momento" — isso evita registros irem parar no
lugar errado assim que a planilha tiver mais de uma aba (como a nova aba
"Perguntas", explicada abaixo). Depois de colar o novo código, implante
uma **nova versão** (não uma implantação nova) para a correção valer.

### 📋 Editar as perguntas pela planilha
Veja o `PERGUNTAS-PASSO-A-PASSO.md` — ele cria uma aba "Perguntas" na sua
planilha, editável por qualquer pessoa, e o quiz passa a usar as
perguntas de lá automaticamente.

### 🏆 Ranking (top 10) na tela de resultado + ranking global
O quiz mostra dois lugares com o ranking, sempre a melhor pontuação de
cada pessoa (pelo nome):
- **Ao final de cada rodada:** um cartão com os **10 maiores pontuadores**.
- **Botão "🏆 Ranking"**, no canto superior direito — aparece só na tela
  inicial (antes de começar a jogar) e abre um popup com **todas as
  pontuações registradas**, do maior para o menor.

**Se o ranking não aparecer** ("Não foi possível carregar o ranking
agora"):
- Confirme que implantou uma **nova versão** depois de colar o
  `apps-script.gs` mais recente.
- Teste a URL do Web App direto no navegador, com `?callback=teste` no
  final. Deve aparecer `teste({"ranking":[...]})`. Se aparecer erro, o
  problema está no Apps Script, não no quiz.
- Abra o Console do navegador (F12) com o quiz aberto e veja se aparece
  algum aviso sobre o ranking — a mensagem ajuda a identificar a causa.
- Se você abre o `index.html` direto do computador (URL começando com
  `file:///...`), alguns navegadores restringem esse tipo de requisição.
  Nesse caso, rode o quiz por um servidor local (por exemplo, a extensão
  **Live Server** do VSCode, citada mais abaixo).

> 💡 Se quiser reaproveitar os registros que já ficaram salvos só no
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

- Trocar os ícones de constelação por ilustrações próprias, editando
  diretamente os `<svg>` no `index.html` (astronauta, satélite, estação e
  medalha).
- Adicionar sons de acerto/erro (basta um `<audio>` e um `.play()` no `app.js`).

Bom quiz e boa exploração espacial! 🌌
