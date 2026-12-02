// Modelo Universidade: representa a tabela "universidades" no banco.
// As regras de "validate" são checadas pelo Sequelize antes de salvar.

import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Universidade = sequelize.define("Universidade", {
    nome: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
            notEmpty: { msg: "O nome é obrigatório." },
            len: { args: [2, 150], msg: "O nome deve ter entre 2 e 150 caracteres." }
        }
    },

    cidade: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: { args: [0, 100], msg: "A cidade deve ter no máximo 100 caracteres." }
        }
    },

    pais: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            len: { args: [0, 100], msg: "O país deve ter no máximo 100 caracteres." }
        }
    },

    site: {
        type: DataTypes.STRING(255),
        allowNull: true,
        validate: {
            isUrl: { msg: "O site precisa ser um endereço válido (ex.: https://www.uma.es)." }
        }
    }
}, {
    tableName: "universidades",
    createdAt: "criadoEm",
    updatedAt: "atualizadoEm"
});

export default Universidade;
