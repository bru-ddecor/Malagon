// Junta todos os modelos, define as ligações entre as tabelas
// e cria as tabelas automaticamente na primeira vez que o servidor sobe.

import sequelize, { bancoDescricao, dicaDoErroDeBanco } from "../config/database.js";
import Universidade from "./universidadeModel.js";
import Usuario from "./usuarioModel.js";
import ProgressoVisto from "./progressoVistoModel.js";
import FeedbackIA from "./feedbackIAModel.js";
import InteressePremium from "./interessePremiumModel.js";

// Um usuário tem vários itens de progresso de visto.
// Se o usuário for apagado, o progresso dele também é (CASCADE).
Usuario.hasMany(ProgressoVisto, { foreignKey: { name: "usuarioId", allowNull: false }, onDelete: "CASCADE" });
ProgressoVisto.belongsTo(Usuario, { foreignKey: { name: "usuarioId", allowNull: false } });

// Um feedback PODE ter usuário (visitante não tem).
Usuario.hasMany(FeedbackIA, { foreignKey: { name: "usuarioId", allowNull: true }, onDelete: "SET NULL" });
FeedbackIA.belongsTo(Usuario, { foreignKey: { name: "usuarioId", allowNull: true } });

// Interesse no Premium PODE ter usuário (visitante informa só o e-mail).
Usuario.hasMany(InteressePremium, { foreignKey: { name: "usuarioId", allowNull: true }, onDelete: "SET NULL" });
InteressePremium.belongsTo(Usuario, { foreignKey: { name: "usuarioId", allowNull: true } });

// Conecta no banco e cria as tabelas que ainda não existem.
// É seguro rodar toda vez que o servidor liga ("idempotente"):
// sync() SEM { force } e SEM { alter } só cria o que falta;
// nunca apaga tabela, nunca apaga dados e nunca muda colunas existentes.
export async function iniciarBanco() {
    try {
        await sequelize.authenticate();
    } catch (erro) {
        // Mensagem sem a URL/senha do banco: só o código do erro e uma dica em português.
        console.error(`Não foi possível conectar ao banco (${bancoDescricao}). ${dicaDoErroDeBanco(erro)}`);
        throw erro;
    }
    try {
        await sequelize.sync();
    } catch (erro) {
        // Ex.: 42501 = o usuário do banco não tem permissão para criar tabelas no schema "public".
        const codigo = (erro.parent && erro.parent.code) || erro.name;
        console.error(`Conectou ao banco, mas não conseguiu criar/conferir as tabelas (${codigo}). Confira se o usuário pode criar tabelas no schema "public".`);
        throw erro;
    }
    console.log(`Banco conectado: ${bancoDescricao}`);

    // Primeira execução: coloca uma universidade de exemplo para a lista não vir vazia.
    // (Só acontece com a tabela vazia; nada existente é alterado.)
    if (await Universidade.count() === 0) {
        await Universidade.create({ nome: "Universidade de Málaga", cidade: "Málaga", pais: "Espanha", site: "https://www.uma.es" });
    }
}

export { sequelize, Universidade, Usuario, ProgressoVisto, FeedbackIA, InteressePremium };
