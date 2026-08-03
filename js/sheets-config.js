// =========================================================
// CONFIGURAÇÃO DA PLANILHA (GOOGLE SHEETS)
// =========================================================
// Para salvar os cadastros (nome, contato, rede social) automaticamente
// numa planilha do Google, siga o passo a passo do README.md
// (seção "Conectando ao Google Sheets"). Ao final, você vai colar
// aqui embaixo a URL do seu "Web App" do Google Apps Script.
//
// Enquanto SHEETS_WEBHOOK_URL estiver vazia (""), o quiz funciona
// normalmente e apenas guarda os cadastros no navegador (localStorage),
// sem travar nada — assim você já pode testar tudo antes de configurar
// a planilha.

const SHEETS_WEBHOOK_URL = "";

// Nome da chave usada para guardar os cadastros localmente como backup/fallback.
const CHAVE_BACKUP_LOCAL = "quizPlanetarioCadastros";
