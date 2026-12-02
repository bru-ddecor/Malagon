// Conexão com o banco de dados usando o Sequelize (ORM).
// ORM = biblioteca que transforma tabelas do banco em objetos JavaScript,
// então não precisamos escrever SQL na mão. O mesmo código funciona em 3 bancos:
//
// 1) PostgreSQL (produção no Render): se existir DATABASE_URL, ele é usado.
//    DATABASE_URL = endereço completo do banco (o Render fornece pronto).
//    DB_SSL=true -> conexão criptografada. A URL INTERNA do Render não precisa;
//                   a URL EXTERNA (acessar de fora do Render) exige.
// 2) SQLite (padrão no desenvolvimento): um arquivo só, sem instalar nada.
//    DB_STORAGE -> caminho do arquivo (padrão: malagon.sqlite, fora do Git).
//    ATENÇÃO: em hospedagem sem disco persistente, o arquivo some quando o servidor reinicia.
// 3) MySQL (opcional): DB_DIALECT=mysql + DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
//    (e DB_SSL=true se o provedor exigir).

import fs from "fs";
import path from "path";
import { Sequelize } from "sequelize";

// Opções de SSL (criptografia da conexão), ligadas só com DB_SSL=true.
// rejectUnauthorized: true -> confere o certificado do servidor (mais seguro).
const usarSsl = process.env.DB_SSL === "true";
const opcoesSsl = usarSsl ? { ssl: { require: true, rejectUnauthorized: true } } : {};

let sequelize;
let descricao; // texto para o log (sem senha!)

if (process.env.DATABASE_URL) {
    // PostgreSQL pela URL completa. A URL tem senha: por isso NUNCA vai para o log.
    sequelize = new Sequelize(process.env.DATABASE_URL, {
        dialect: "postgres",
        dialectOptions: opcoesSsl,
        logging: false // não imprime o SQL no terminal (evita vazar dados no log)
    });
    descricao = "PostgreSQL (DATABASE_URL)" + (usarSsl ? " com SSL" : "");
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
    sequelize = new Sequelize(
        process.env.DB_NAME || "malagon",
        process.env.DB_USER || "root",
        process.env.DB_PASSWORD || "",
        {
            host: process.env.DB_HOST || "localhost",
            port: Number(process.env.DB_PORT) || undefined,
            dialect: process.env.DB_DIALECT,
            dialectOptions: opcoesSsl,
            logging: false
        }
    );
    descricao = process.env.DB_DIALECT;
}

export const bancoDescricao = descricao;
export default sequelize;
