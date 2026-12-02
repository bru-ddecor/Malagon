// Conexão com o banco de dados usando o Sequelize (ORM).
// ORM = biblioteca que transforma tabelas do banco em objetos JavaScript,
// então não precisamos escrever SQL na mão.
//
// Tudo é configurado pelo arquivo .env:
//   DB_DIALECT  -> "sqlite" (padrão, desenvolvimento e testes) ou "mysql" (produção)
//   DB_STORAGE  -> arquivo do SQLite (padrão: malagon.sqlite, fora do Git)
//   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD -> usados só no MySQL

import { Sequelize } from "sequelize";

const dialeto = process.env.DB_DIALECT || "sqlite";

let sequelize;

if (dialeto === "sqlite") {
    // SQLite guarda tudo em um único arquivo. Não precisa instalar servidor de banco.
    sequelize = new Sequelize({
        dialect: "sqlite",
        storage: process.env.DB_STORAGE || "malagon.sqlite",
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
            logging: false
        }
    );
}

export default sequelize;
