// Regras para senha NOVA (usadas no cadastro e na troca de senha).
// Devolve uma mensagem de erro clara, ou null se a senha for aceita.

import { authConfig } from "../config/auth.js";
import { SENHAS_COMUNS } from "../dados/senhasComuns.js";

export function problemaSenhaNova(senha, email = "") {
    if (typeof senha !== "string") {
        return "Informe a senha.";
    }
    // Tamanho: mínimo 8 caracteres; máximo 72 bytes (o bcrypt ignora o que passar disso).
    if (senha.length < authConfig.senhaMin || Buffer.byteLength(senha, "utf8") > authConfig.senhaMax) {
        return `A senha deve ter entre ${authConfig.senhaMin} e ${authConfig.senhaMax} caracteres.`;
    }
    const minuscula = senha.toLowerCase();
    // Senha da lista de mais usadas, ou um caractere repetido (ex.: "aaaaaaaa").
    if (SENHAS_COMUNS.has(minuscula) || /^(.)\1+$/.test(senha)) {
        return "Essa senha é muito comum e fácil de adivinhar. Escolha outra (misture palavras, números e símbolos).";
    }
    // Senha igual ao próprio e-mail (ou à parte antes do @) também é fácil de adivinhar.
    const emailMin = String(email).trim().toLowerCase();
    if (emailMin && (minuscula === emailMin || minuscula === emailMin.split("@")[0])) {
        return "A senha não pode ser igual ao seu e-mail.";
    }
    return null;
}
