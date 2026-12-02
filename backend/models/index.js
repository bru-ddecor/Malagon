// Junta todos os modelos, define as ligações entre as tabelas
// e cria as tabelas automaticamente na primeira vez que o servidor sobe.

import sequelize from "../config/database.js";
import Universidade from "./universidadeModel.js";
import Usuario from "./usuarioModel.js";
import ProgressoVisto from "./progressoVistoModel.js";
import FeedbackIA from "./feedbackIAModel.js";

// Um usuário tem vários itens de progresso de visto.
// Se o usuário for apagado, o progresso dele também é (CASCADE).
Usuario.hasMany(ProgressoVisto, { foreignKey: { name: "usuarioId", allowNull: false }, onDelete: "CASCADE" });
ProgressoVisto.belongsTo(Usuario, { foreignKey: { name: "usuarioId", allowNull: false } });

// Um feedback PODE ter usuário (visitante não tem).
Usuario.hasMany(FeedbackIA, { foreignKey: { name: "usuarioId", allowNull: true }, onDelete: "SET NULL" });
FeedbackIA.belongsTo(Usuario, { foreignKey: { name: "usuarioId", allowNull: true } });

// Conecta no banco e cria as tabelas que ainda não existem.
// (sync() não apaga dados nem altera tabelas que já existem.)
export async function iniciarBanco() {
    await sequelize.authenticate();
    await sequelize.sync();

    // Primeira execução: coloca uma universidade de exemplo para a lista não vir vazia.
    if (await Universidade.count() === 0) {
        await Universidade.create({ nome: "Universidade de Málaga", cidade: "Málaga", pais: "Espanha", site: "https://www.uma.es" });
    }
}

export { sequelize, Universidade, Usuario, ProgressoVisto, FeedbackIA };
