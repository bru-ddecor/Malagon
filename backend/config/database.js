// Conexão com o banco de dados usando o Sequelize (ORM).
// ORM = biblioteca que transforma tabelas do banco em objetos JavaScript,
// então não precisamos escrever SQL na mão. O mesmo código funciona em 3 bancos:
//
// 1) PostgreSQL (produção): se existir DATABASE_URL, ele é usado.
//    Produção atual: Postgres do SUPABASE (usado só como banco; o login continua sendo o nosso).
//    Use a string do "Session pooler" (porta 5432), no formato:
//      postgresql://postgres.<ref-do-projeto>:<senha>@aws-0-<regiao>.pooler.supabase.com:5432/postgres
//    NÃO use o "Transaction pooler" (porta 6543): ele troca de conexão a cada transação
//    e não combina com o Sequelize. A conexão direta (db.<ref>.supabase.co) usa IPv6,
//    que o plano grátis do Render não alcança (erro ENETUNREACH).
// 2) SQLite (padrão no desenvolvimento): um arquivo só, sem instalar nada.
//    DB_STORAGE -> caminho do arquivo (padrão: malagon.sqlite, fora do Git).
//    ATENÇÃO: em hospedagem sem disco persistente, o arquivo some quando o servidor reinicia.
// 3) MySQL (opcional): DB_DIALECT=mysql + DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
//    (e DB_SSL=true se o provedor exigir).

import fs from "fs";
import path from "path";
import { Sequelize } from "sequelize";

// ---------------------------------------------------------------
// SSL = criptografia da conexão entre o nosso servidor e o banco.
//  - DB_SSL=true  -> sempre liga.   DB_SSL=false -> sempre desliga.
//  - DB_SSL vazio -> automático: liga quando o banco é REMOTO (endereço com ponto,
//    ex.: aws-0-sa-east-1.pooler.supabase.com) e desliga em "localhost" e na URL
//    interna do Render (dpg-xxxx-a, sem ponto). O Supabase exige SSL.
//
// rejectUnauthorized = "recusar certificado que não dá para confirmar".
//  - true (padrão): além de criptografar, confere se o servidor é mesmo quem diz ser
//    (protege contra alguém no meio do caminho fingindo ser o banco). É a escolha segura.
//  - O Supabase assina o certificado com uma autoridade PRÓPRIA (não vem no Node).
//    Por isso, para conferir, coloque o certificado baixado do painel do Supabase
//    na variável DB_SSL_CA (o texto inteiro, de -----BEGIN até -----END).
//  - Plano B, menos seguro: DB_SSL_VERIFICAR=false. Continua criptografado,
//    mas sem confirmar a identidade do servidor. Use só se não conseguir o certificado.
// ---------------------------------------------------------------
function hostDaUrl(url) {
    try { return new URL(url).hostname; } catch { return ""; }
}

function decidirSsl(host) {
    if (process.env.DB_SSL === "true") return true;
    if (process.env.DB_SSL === "false") return false;
    const local = !host || host === "localhost" || host === "127.0.0.1" || host === "::1";
    return !local && host.includes("."); // remoto = tem domínio com ponto
}

function opcoesSsl(ligar) {
    if (!ligar) return {};
    // Variáveis de ambiente às vezes guardam a quebra de linha como "\n" escrito: corrige.
    const ca = (process.env.DB_SSL_CA || "").replace(/\\n/g, "\n").trim();
    const verificar = process.env.DB_SSL_VERIFICAR !== "false";
    return {
        ssl: {
            require: true,
            rejectUnauthorized: verificar,
            ...(ca ? { ca } : {})
        }
    };
}

// Pool = conexões abertas reaproveitadas. Mantemos PEQUENO (máx. 5) porque o plano grátis
// do Supabase limita quantas conexões o pooler aceita; um site pequeno não precisa de mais.
// idle: fecha conexões paradas há 10 s, liberando vagas no pooler.
const pool = {
    max: Number(process.env.DB_POOL_MAX) || 5,
    min: 0,
    idle: 10000,
    acquire: 30000 // espera até 30 s por uma conexão livre antes de dar erro
};

let sequelize;
let descricao; // texto para o log (sem senha!)
let sslLigado = false;

if (process.env.DATABASE_URL) {
    // PostgreSQL pela URL completa. A URL tem senha: por isso NUNCA vai para o log.
    // Senha com caractere especial (@ # / : ?) precisa estar codificada na URL (ex.: @ vira %40).
    const host = hostDaUrl(process.env.DATABASE_URL);
    if (!host) {
        // URL que nem dá para ler (quase sempre: senha com # / ? @ sem codificar). Não mostramos a URL.
        console.error("DATABASE_URL inválida: não foi possível ler o endereço. Se a senha tem caracteres especiais, codifique-os (@ -> %40, # -> %23, / -> %2F, ? -> %3F, : -> %3A, % -> %25).");
        process.exit(1);
    }
    sslLigado = decidirSsl(host);
    sequelize = new Sequelize(process.env.DATABASE_URL, {
        dialect: "postgres",
        dialectOptions: opcoesSsl(sslLigado),
        pool,
        logging: false // não imprime o SQL no terminal (evita vazar dados no log)
    });
    const ondeFica = host.endsWith(".supabase.com") || host.endsWith(".supabase.co") ? "Supabase" : "DATABASE_URL";
    descricao = `PostgreSQL (${ondeFica})`;
} else if ((process.env.DB_DIALECT || "sqlite") === "sqlite") {
    // SQLite guarda tudo em um único arquivo. Não precisa instalar servidor de banco.
    const arquivo = process.env.DB_STORAGE || "malagon.sqlite";
    fs.mkdirSync(path.dirname(path.resolve(arquivo)), { recursive: true }); // cria a pasta, se faltar
    if (process.env.NODE_ENV === "production") {
        console.warn("Aviso: usando SQLite em produção. Sem disco persistente, contas e dados somem quando o servidor reinicia. Use DATABASE_URL (PostgreSQL).");
    }
    sequelize = new Sequelize({
        dialect: "sqlite",
        storage: arquivo,
        logging: false
    });
    descricao = "SQLite";
} else {
    // MySQL (ou outro banco aceito pelo Sequelize), usando as variáveis do .env.
    // Aqui o SSL só liga com DB_SSL=true (comportamento de antes).
    sslLigado = process.env.DB_SSL === "true";
    sequelize = new Sequelize(
        process.env.DB_NAME || "malagon",
        process.env.DB_USER || "root",
        process.env.DB_PASSWORD || "",
        {
            host: process.env.DB_HOST || "localhost",
            port: Number(process.env.DB_PORT) || undefined,
            dialect: process.env.DB_DIALECT,
            dialectOptions: opcoesSsl(sslLigado),
            pool,
            logging: false
        }
    );
    descricao = process.env.DB_DIALECT;
}

if (sslLigado) {
    const comCa = (process.env.DB_SSL_CA || "").trim() !== "";
    const verificar = process.env.DB_SSL_VERIFICAR !== "false";
    descricao += verificar
        ? (comCa ? " com SSL (certificado conferido com DB_SSL_CA)" : " com SSL (certificado conferido)")
        : " com SSL (SEM conferir o certificado: DB_SSL_VERIFICAR=false)";
}

// Traduz os erros de conexão mais comuns em uma dica simples (sem mostrar senha nem URL).
export function dicaDoErroDeBanco(erro) {
    const causa = (erro && (erro.parent || erro.original)) || erro || {};
    const codigo = causa.code || "";
    const texto = String(causa.message || "").toLowerCase();
    if (/self.signed|unable to verify|unable to get local issuer|cert/i.test(codigo + " " + texto))
        return `${codigo || "SSL"}: o certificado do banco não pôde ser conferido. Cole o certificado do Supabase em DB_SSL_CA (ou, como plano B, DB_SSL_VERIFICAR=false).`;
    if (texto.includes("does not support ssl") || texto.includes("ssl off") || texto.includes("no encryption"))
        return `${codigo || "SSL"}: problema de SSL. No Supabase o SSL é obrigatório (não use DB_SSL=false).`;
    if (codigo === "28P01" || texto.includes("password authentication failed"))
        return "28P01: senha ou usuário errados. Confira a senha (com %40 no lugar de @ etc.) e o usuário postgres.<ref-do-projeto>.";
    if (codigo === "ENETUNREACH" || codigo === "EHOSTUNREACH" || codigo === "EAFNOSUPPORT")
        return `${codigo}: rede inalcançável. Provavelmente é a conexão DIRETA do Supabase (IPv6). Use a string do Session pooler.`;
    if (codigo === "ENOTFOUND" || codigo === "EAI_AGAIN")
        return `${codigo}: endereço do banco não encontrado. Confira o host da DATABASE_URL (projeto pausado ou digitado errado?).`;
    if (codigo === "53300" || texto.includes("too many") || texto.includes("max client connections") || texto.includes("maxclients"))
        return `${codigo || "conexões"}: conexões demais no banco. Diminua DB_POOL_MAX ou confira se outro serviço usa o mesmo banco.`;
    if (codigo === "28000")
        return "28000: o banco recusou o acesso (usuário sem permissão ou regra de acesso). Confira o usuário postgres.<ref-do-projeto> e a string do Session pooler.";
    if (codigo === "ECONNREFUSED" || codigo === "ETIMEDOUT")
        return `${codigo}: o banco não respondeu. Confira host e porta (Session pooler = 5432) e se o projeto do Supabase está ativo (não pausado).`;
    if (texto.includes("tenant") || texto.includes("user not found"))
        return `${codigo || "usuário"}: o pooler não reconheceu o usuário. No Session pooler o usuário é postgres.<ref-do-projeto>, não só "postgres".`;
    return `${erro && erro.name}${codigo ? " / " + codigo : ""}: confira DATABASE_URL / DB_* e DB_SSL.`;
}

export const bancoDescricao = descricao;
export default sequelize;
