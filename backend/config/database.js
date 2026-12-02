// Conexão com o banco de dados usando o Sequelize (ORM).
// ORM = biblioteca que transforma tabelas do banco em objetos JavaScript,
// então não precisamos escrever SQL na mão.
//
// Tudo é configurado pelo arquivo .env:
//   DB_DIALECT  -> "sqlite" (padrão, desenvolvimento e testes) ou "mysql" (produção)
//   DB_STORAGE  -> arquivo do SQLite (padrão: malagon.sqlite, fora do Git).
//                  Na hospedagem, aponte para um DISCO PERSISTENTE (ex.: /var/data/malagon.sqlite).
//                  ATENÇÃO: sem disco persistente, o arquivo some quando o servidor reinicia.
//   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD -> usados só no MySQL
//   DB_SSL=true -> liga conexão criptografada com o MySQL (muitos serviços na nuvem exigem)

import fs from "fs";
import path from "path";
import { Sequelize } from "sequelize";

const dialeto = process.env.DB_DIALECT || "sqlite";

let sequelize;

if (dialeto === "sqlite") {
    // SQLite guarda tudo em um único arquivo. Não precisa instalar servidor de banco.
    const arquivo = process.env.DB_STORAGE || "malagon.sqlite";
    fs.mkdirSync(path.dirname(path.resolve(arquivo)), { recursive: true }); // cria a pasta, se faltar
    if (process.env.NODE_ENV === "production") {
        console.warn("Aviso: usando SQLite em produção. Sem disco persistente, contas e dados somem quando o servidor reinicia.");
    }
    sequelize = new Sequelize({
        dialect: "sqlite",
        storage: arquivo,
        logging: false // não imprime o SQL no terminal (evita vazar dados no log)
    });
} else {
    // MySQL (ou outro banco aceito pelo Sequelize), usando as variáveis do .env.
    sequelize = new Sequelize(
        process.env.DB_NAME || "malagon",
        process.env.DB_USER || "root",
        process.env.DB_PASSWORD || "",
        {
            host: process.env.DB_HOST || "localhost",
            port: Number(process.env.DB_PORT) || undefined,
            dialect: dialeto,
            dialectOptions: process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {},
            logging: false
        }
    );
}

export default sequelize;
