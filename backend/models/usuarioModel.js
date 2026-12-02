// Modelo Usuario: guarda as contas do site.
// IMPORTANTE (segurança): a senha NUNCA é salva. Salvamos só o "hash" dela,
// gerado com bcrypt (uma impressão digital que não dá para reverter).

import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Usuario = sequelize.define("Usuario", {
    nome: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: {
            len: { args: [2, 80], msg: "O nome deve ter entre 2 e 80 caracteres." }
        }
    },

    email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: true, // o banco não deixa dois usuários com o mesmo e-mail
        validate: {
            isEmail: { msg: "E-mail inválido." }
        }
    },

    senhaHash: {
        type: DataTypes.STRING(100),
        allowNull: false
    },

    plano: {
        type: DataTypes.ENUM("gratis", "premium"),
        allowNull: false,
        defaultValue: "gratis"
    },

    // Objetivo escolhido no formulário de cadastro (opcional).
    perfil: {
        type: DataTypes.ENUM("graduacao", "pos", "idioma", "pesquisa"),
        allowNull: true
    }
}, {
    tableName: "usuarios",
    createdAt: "criadoEm",
    updatedAt: "atualizadoEm"
});

// Quando o usuário vira JSON (resposta da API), o hash da senha é removido.
// Assim ele nunca sai do servidor, nem por engano.
Usuario.prototype.toJSON = function () {
    const dados = { ...this.get() };
    delete dados.senhaHash;
    return dados;
};

export default Usuario;
