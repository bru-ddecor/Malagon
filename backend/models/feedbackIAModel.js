// Modelo FeedbackIA: guarda se uma resposta da IA foi útil ou não.
// O usuário é opcional (visitantes também podem avaliar).
// Será usado na Etapa 4 (botão "útil / não útil" no chat).

import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const FeedbackIA = sequelize.define("FeedbackIA", {
    // usuarioId (opcional) é criado pela associação em models/index.js
    pergunta: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true, len: [1, 2000] }
    },

    resposta: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true, len: [1, 10000] }
    },

    util: {
        type: DataTypes.BOOLEAN, // true = útil, false = não útil
        allowNull: false
    }
}, {
    tableName: "feedback_ia",
    createdAt: "criadoEm",
    updatedAt: false
});

export default FeedbackIA;
