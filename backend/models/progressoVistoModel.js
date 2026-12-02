// Modelo ProgressoVisto: cada linha é um item do checklist de visto
// marcado (ou não) por um usuário, para um país.
// Será usado na Etapa 5 (hoje o checklist ainda fica no localStorage).

import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ProgressoVisto = sequelize.define("ProgressoVisto", {
    // usuarioId é criado pela associação em models/index.js
    pais: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: true }
    },

    item: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: { notEmpty: true }
    },

    concluido: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
}, {
    tableName: "progresso_visto",
    createdAt: "criadoEm",
    updatedAt: "atualizadoEm",
    // Um usuário só tem uma linha para cada item de cada país.
    indexes: [{ unique: true, fields: ["usuarioId", "pais", "item"] }]
});

export default ProgressoVisto;
