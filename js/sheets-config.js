// =========================================================
// CONFIGURAÇÃO DA PLANILHA (GOOGLE SHEETS)
// =========================================================
// Para salvar os registros (nome, contato, rede social e pontuação final)
// automaticamente numa planilha do Google, siga o passo a passo do
// README.md (seção "Conectando ao Google Sheets"). Ao final, você vai
// colar aqui embaixo a URL do seu "Web App" do Google Apps Script.
//
// Enquanto SHEETS_WEBHOOK_URL estiver vazia (""), o quiz funciona
// normalmente e apenas guarda os registros no navegador (localStorage),
// sem travar nada — assim você já pode testar tudo antes de configurar
// a planilha.

const SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzW_dQbNTwnO0jr6mwFEKIpY6D55U1I5LI1vFW93C937Cl1r0aiZgx8nm8g4WGc0beK/exec";

// Nome da chave usada para guardar os registros localmente como backup/fallback.
const CHAVE_BACKUP_LOCAL = "quizPlanetarioCadastros";
