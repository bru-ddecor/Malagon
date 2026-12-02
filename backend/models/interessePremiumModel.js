// Modelo InteressePremium: guarda quem clicou em "Quero ser Premium" (Etapa 6).
// AINDA NÃO HÁ COBRANÇA: isso só mede a procura pelo plano.
// O e-mail é único para não contar a mesma pessoa duas vezes.

import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const InteressePremium = sequelize.define("InteressePremium", {
    // usuarioId (opcional: visitante também pode registrar) é criado em models/index.js
    email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: true,
        validate: { isEmail: { msg: "E-mail inválido." } }
    }
}, {
    tableName: "interesse_premium",
    createdAt: "criadoEm",
    updatedAt: false,
    hooks: {
        // Sempre minúsculo e sem espaços (mesma regra do e-mail do usuário).
        beforeValidate(registro) {
            if (typeof registro.email === "string") registro.email = registro.email.trim().toLowerCase();
        }
    }
});

export default InteressePremium;
