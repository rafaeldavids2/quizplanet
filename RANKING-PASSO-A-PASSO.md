# 🏆 Ranking — implantação do zero

Siga esta ordem exata. Não pule nenhum passo.

## 1. Planilha
Confirme que a aba principal da sua planilha se chama exatamente
**`DadosQuizGeral`** (o script agora sempre grava e lê nessa aba pelo
nome, não mais na "aba que estiver aberta"). Confirme também que a
primeira linha dela tem estas colunas — a ordem entre elas não importa,
o script encontra cada uma pelo nome:
```
Nome | Contato | RedeSocial | Pontuação | DataHora
```

## 2. Apps Script
1. Na planilha, vá em **Extensões → Apps Script**.
2. Apague **todo** o conteúdo do editor.
3. Abra o arquivo `apps-script.gs` (está na raiz deste projeto) e cole o
   conteúdo inteiro dele no editor do Apps Script.
4. Salve (ícone de disquete ou `Ctrl+S`).

## 3. Implantar como Web App (do zero)
1. Clique em **Implantar → Nova implantação**.
2. Em "Selecionar tipo" (ícone de engrenagem), escolha **App da Web**.
3. Preencha:
   - **Executar como:** Eu (seu e-mail)
   - **Quem pode acessar:** Qualquer pessoa
4. Clique em **Implantar**.
5. O Google vai pedir autorização — clique em **Autorizar acesso**, escolha
   sua conta, e se aparecer um aviso de "app não verificado", clique em
   **Avançado → Acessar [nome do projeto] (não seguro)**. É normal, é o seu
   próprio script.
6. Copie a **URL do app da Web** gerada (algo como
   `https://script.google.com/macros/s/AKfycb.../exec`).

## 4. Cole a URL no projeto
Abra `js/sheets-config.js` e cole a URL copiada:
```javascript
const SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycb.../exec";
```

## 5. Teste a URL sozinha (antes de testar o quiz)
Cole no navegador a mesma URL + `?callback=teste`, por exemplo:
```
https://script.google.com/macros/s/AKfycb.../exec?callback=teste
```
O resultado esperado é uma linha assim:
```
teste({"ranking":[]});
```
(pode vir com dados dentro do array, se já houver registros válidos na
planilha). Se aparecer isso, o Apps Script está correto — pode seguir pro
quiz. Se aparecer outra coisa (erro, tela de login, JSON sem o `teste(...)`
em volta), pare aqui e me manda o que apareceu.

## 6. Teste o quiz
Abra o `index.html` (ou rode com Live Server, tanto faz), jogue uma rodada
até o fim e veja se o card "Top 10 maiores pontuadores" aparece. Também
teste o botão "🏆 Ranking" no canto superior direito da tela inicial.

## Se precisar atualizar o código depois
Se um dia você (ou eu) precisar mudar o `apps-script.gs` de novo, **não**
crie uma implantação nova — isso geraria outra URL e você teria que trocar
o `sheets-config.js` de novo. Em vez disso:
1. Cole o novo código no editor do Apps Script.
2. **Implantar → Gerenciar implantações**.
3. Clique no ícone de lápis (editar) na implantação existente.
4. Em "Versão", escolha **Nova versão**.
5. Clique em **Implantar**.

A URL do Web App continua a mesma.

## Quer editar as perguntas pela planilha também?
Depois de concluir os passos acima, siga o `PERGUNTAS-PASSO-A-PASSO.md` —
é só rodar mais uma função (uma vez) direto no editor do Apps Script.
