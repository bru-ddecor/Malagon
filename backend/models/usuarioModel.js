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

    // Texto com lista de valores aceitos (em vez de ENUM): funciona igual
    // no SQLite, no PostgreSQL e no MySQL, e é fácil acrescentar planos depois.
    plano: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "gratis",
        validate: {
            isIn: { args: [["gratis", "premium"]], msg: "Plano inválido." }
        }
    },

    // Objetivo escolhido no formulário de cadastro (opcional).
    perfil: {
        type: DataTypes.STRING(20),
        allowNull: true,
        validate: {
            isIn: { args: [["graduacao", "pos", "idioma", "pesquisa"]], msg: "Perfil inválido." }
        }
    }
}, {
    tableName: "usuarios",
    createdAt: "criadoEm",
    updatedAt: "atualizadoEm",
    hooks: {
        // Antes de validar/salvar, guarda o e-mail sempre sem espaços e em minúsculas.
        // Importante no PostgreSQL, que diferencia "Ana@x.com" de "ana@x.com":
        // assim a regra de e-mail único não é burlada trocando maiúsculas.
        beforeValidate(usuario) {
            if (typeof usuario.email === "string") usuario.email = usuario.email.trim().toLowerCase();
        }
    }
});

// Quando o usuário vira JSON (resposta da API), o hash da senha é removido.
// Assim ele nunca sai do servidor, nem por engano.
Usuario.prototype.toJSON = function () {
    const dados = { ...this.get() };
    delete dados.senhaHash;
    return dados;
};

export default Usuario;
