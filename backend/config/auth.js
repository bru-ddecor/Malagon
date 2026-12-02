// Configurações do login (Etapa 3).
// O segredo do JWT fica no .env (JWT_SECRET) e NUNCA no código.

import crypto from "crypto";

const emProducao = process.env.NODE_ENV === "production";

const segredoEnv = (process.env.JWT_SECRET || "").trim();

// Confere se o segredo é seguro. Recusa:
//  - vazio ou com menos de 32 caracteres (fácil de adivinhar);
//  - texto de exemplo (contém "troque"), que estaria público no GitHub.
function problemaDoSegredo(valor) {
    if (!valor) return "JWT_SECRET não foi definido";
    if (valor.length < 32) return "JWT_SECRET tem menos de 32 caracteres";
    if (valor.toLowerCase().includes("troque")) return "JWT_SECRET ainda é o texto de exemplo";
    return null;
}

let segredo = segredoEnv;
const problema = problemaDoSegredo(segredoEnv);

if (problema) {
    if (emProducao) {
        // Em produção, sem segredo forte o servidor nem sobe: é mais seguro parar.
        throw new Error(`${problema}. Gere um segredo aleatório (veja o .env.example) antes de iniciar em produção.`);
    }
    // Em desenvolvimento, só avisa e usa um segredo aleatório temporário.
    // Consequência: ao reiniciar o servidor, todos precisam entrar de novo.
    segredo = crypto.randomBytes(48).toString("hex");
    console.warn(`Aviso: ${problema}. Usando um segredo temporário (só serve para desenvolvimento).`);
}

// Lista de administradores: e-mails separados por vírgula em ADMIN_EMAILS.
// Só eles podem criar, editar e apagar universidades.
const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

export const authConfig = {
    jwtSegredo: segredo,
    jwtValidade: "7d",                    // o login vale por 7 dias
    nomeCookie: "malagon_sessao",
    // Cookie da sessão:
    //  httpOnly -> o JavaScript da página não consegue ler (protege contra roubo por XSS)
    //  sameSite "lax" -> o navegador não manda o cookie em POSTs vindos de outros sites (protege contra CSRF)
    //  secure -> em produção, só trafega por HTTPS
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: emProducao,
        maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 dias, em milissegundos
        path: "/"
    },
    custoBcrypt: 12,                      // quanto maior, mais lento para um atacante testar senhas
    senhaMin: 8,
    senhaMax: 72,                         // o bcrypt só usa os primeiros 72 bytes
    // Limite de tentativas de login erradas
    maxTentativas: Number(process.env.LOGIN_MAX_TENTATIVAS) || 5,
    bloqueioMinutos: Number(process.env.LOGIN_BLOQUEIO_MINUTOS) || 15,
    adminEmails
};
