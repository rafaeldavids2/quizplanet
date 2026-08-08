# ✏️ Editar as perguntas pela planilha (sem mexer em código)

Depois deste passo a passo, qualquer pessoa vai poder adicionar, editar ou
remover perguntas do quiz direto pela planilha do Google, sem precisar
tocar em nenhum arquivo do projeto.

## 1. Atualize o Apps Script
Siga o `RANKING-PASSO-A-PASSO.md` (ou, se já tiver uma implantação
funcionando, só cole o novo `apps-script.gs` no editor e publique uma
**nova versão** — não uma implantação nova).

## 2. Rode a função que cria a aba "Perguntas" (uma vez só)
1. No editor do Apps Script (Extensões → Apps Script na planilha), olhe o
   menu suspenso ao lado do botão **Executar** (▷), no topo.
2. Selecione a função **criarAbaDePerguntas**.
3. Clique em **Executar**.
4. Na primeira vez, o Google vai pedir autorização — autorize normalmente
   (é o seu próprio script).
5. Volte pra planilha: agora deve existir uma aba nova chamada
   **"Perguntas"**, já preenchida com as 207 perguntas atuais do quiz.

⚠️ Rodar essa função de novo **apaga e recria a aba do zero** com a lista
original — não rode de novo depois de já ter editado as perguntas na
planilha, ou suas edições se perdem.

## 3. Edite as perguntas
Na aba "Perguntas", cada linha é uma pergunta, com estas colunas:

```
Categoria | Pergunta | Alternativa 1 | Alternativa 2 | Alternativa 3 | Alternativa 4 | Alternativa 5 | Correta (1 a 5)
```

- **Correta**: um número de **1 a 5** indicando qual das 5 alternativas é a
  certa (1 = Alternativa 1, 2 = Alternativa 2, e assim por diante).
- Para adicionar uma pergunta nova, é só preencher uma linha nova, nas
  mesmas colunas.
- Para remover, apague a linha inteira.
- Categoria é só o texto que aparece como etiqueta durante o quiz — pode
  reaproveitar uma categoria já existente ou criar uma nova.

## 4. Teste
Abra o quiz (`index.html`) e jogue uma rodada — as perguntas devem vir da
planilha. Se quiser confirmar rapidinho sem jogar, cole no navegador a URL
do seu Web App (a mesma de `js/sheets-config.js`) seguida de
`?tipo=perguntas&callback=teste`, por exemplo:
```
https://script.google.com/macros/s/AKfycb.../exec?tipo=perguntas&callback=teste
```
Deve aparecer `teste({"perguntas":[...]})` com a lista de perguntas.

## Como funciona por baixo dos panos
O quiz sempre carrega primeiro o banco de perguntas embutido no arquivo
`js/questions.js` (então ele nunca fica "sem perguntas"). Assim que a
página abre, ele tenta buscar a aba "Perguntas" da planilha — se conseguir
e ela tiver perguntas válidas, passa a usar essa versão a partir daí. Se a
planilha não estiver configurada, a aba não existir, ou a busca demorar
demais, o quiz simplesmente continua com o banco local, sem travar nem
mostrar erro pro jogador.
