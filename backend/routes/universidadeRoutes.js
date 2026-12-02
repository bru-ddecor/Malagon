import express from "express";
import {
    listarUniversidades,
    buscarUniversidade,
    criarUniversidade,
    atualizarUniversidade,
    apagarUniversidade
} from "../controllers/universidadeController.js";
import { lerUsuario, exigirAdmin } from "../middleware/autenticacao.js";

const router = express.Router();

// Leitura é pública (qualquer visitante pode ver a lista).
router.get("/", listarUniversidades);
router.get("/:id", buscarUniversidade);

// Criar, editar e apagar: só administradores (e-mails da lista ADMIN_EMAILS no .env).
router.post("/", lerUsuario, exigirAdmin, criarUniversidade);
router.put("/:id", lerUsuario, exigirAdmin, atualizarUniversidade);
router.delete("/:id", lerUsuario, exigirAdmin, apagarUniversidade);

export default router;

//As Routes definem os endpoints da API. Elas relacionam um endereço e um método HTTP com uma função do Controller.
