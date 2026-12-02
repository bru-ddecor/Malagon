import express from "express";
import {
    listarUniversidades,
    buscarUniversidade,
    criarUniversidade,
    atualizarUniversidade,
    apagarUniversidade
} from "../controllers/universidadeController.js";
import { lerUsuario, exigirLogin } from "../middleware/autenticacao.js";

const router = express.Router();

// Leitura é pública (qualquer visitante pode ver a lista).
router.get("/", listarUniversidades);
router.get("/:id", buscarUniversidade);

// Criar, editar e apagar exigem estar logado (segurança: visitante não altera o banco).
router.post("/", lerUsuario, exigirLogin, criarUniversidade);
router.put("/:id", lerUsuario, exigirLogin, atualizarUniversidade);
router.delete("/:id", lerUsuario, exigirLogin, apagarUniversidade);

export default router;

//As Routes definem os endpoints da API. Elas relacionam um endereço e um método HTTP com uma função do Controller.
