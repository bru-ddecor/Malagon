// Confere se as cópias em backend/dados/ estão iguais aos dados das telas
// (visto/visto.js e financeiro/financeiro.js). Rode com: npm run conferir-dados
// Se o grupo mudar algum valor nas telas, este script avisa que a IA ficou desatualizada.

import fs from "fs";
import vm from "vm";
import path from "path";
import { fileURLToPath } from "url";
import * as visto from "./vistoDados.js";
import * as custos from "./custosDados.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// Lê o trecho de dados do arquivo da tela (tudo antes da seção "ESTADO")
// e executa isolado, só para pegar os valores das constantes.
function dadosDaTela(arquivo, nomes) {
    const texto = fs.readFileSync(path.join(raiz, arquivo), "utf8");
    const fim = texto.lastIndexOf("// ====", texto.indexOf("// ESTADO"));
    const codigo = texto.slice(0, fim) + `\n({ ${nomes.join(", ")} })`;
    return vm.runInNewContext(codigo);
}

let ok = true;
for (const [arquivo, copia] of [["visto/visto.js", visto], ["financeiro/financeiro.js", custos]]) {
    const tela = dadosDaTela(arquivo, Object.keys(copia));
    for (const nome of Object.keys(copia)) {
        const igual = JSON.stringify(tela[nome]) === JSON.stringify(copia[nome]);
        if (!igual) ok = false;
        console.log(`${igual ? "OK   " : "DIFERENTE"}  ${arquivo} -> ${nome}`);
    }
}
console.log(ok ? "\nAs cópias estão iguais às telas." : "\nAtenção: copie de novo os dados para backend/dados/.");
process.exitCode = ok ? 0 : 1;
