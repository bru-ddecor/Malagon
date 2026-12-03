// Resumo com números REAIS do site, usado nos cartões da tela Início.
// Nada é escrito à mão: tudo é contado a partir das cópias dos dados das telas
// (backend/dados/), as mesmas que a IA usa. O comando "npm run conferir-dados"
// garante que essas cópias continuam iguais a financeiro/financeiro.js e visto/visto.js.

import { PAISES } from "../dados/custosDados.js";
import { ITENS_COMUNS, ITENS_POR_PAIS } from "../dados/vistoDados.js";

export function resumoDoSite(req, res) {
    // Maior quantidade de itens extras que um único país adiciona ao checklist
    const extrasPorPais = Object.values(ITENS_POR_PAIS).map((lista) => lista.length);

    res.json({
        paisesNoSimulador: Object.keys(PAISES).length,       // países do Financeiro
        itensVistoComuns: ITENS_COMUNS.length,               // itens que todo país tem
        itensVistoExtrasMax: Math.max(0, ...extrasPorPais),  // até quantos extras um país soma
    });
}
