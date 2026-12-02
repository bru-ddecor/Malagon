// Limite simples de pedidos por rede (IP), reaproveitável em qualquer rota.
// Uso:
//   const limite = limitePorRede({ maximo: 20, janelaMinutos: 60 });
//   router.post("/x", limite.verificar, controller);   // bloqueia quem já passou do limite
//   ... e no controller, quando o pedido for VÁLIDO: limite.contar(req)
// Só contam pedidos válidos: quem digita o e-mail errado não gasta o limite da rede
// (importante em redes compartilhadas, como o Wi-Fi da escola no dia da banca).
// Obs.: fica na memória; reiniciar o servidor zera a contagem.

export function limitePorRede({ maximo, janelaMinutos, mensagem }) {
    const usos = new Map(); // ip -> { inicio, total }
    const janelaMs = janelaMinutos * 60 * 1000;

    function uso(req) {
        const ip = req.ip || "desconhecido";
        let u = usos.get(ip);
        if (!u || Date.now() - u.inicio > janelaMs) {
            u = { inicio: Date.now(), total: 0 };
            usos.set(ip, u);
        }
        return u;
    }

    // Limpeza periódica para a memória não crescer para sempre.
    setInterval(() => {
        const agora = Date.now();
        for (const [ip, u] of usos) if (agora - u.inicio > janelaMs) usos.delete(ip);
    }, 10 * 60 * 1000).unref();

    return {
        verificar(req, res, next) {
            if (uso(req).total >= maximo) {
                return res.status(429).json({ mensagem: mensagem || "Muitos pedidos desta rede. Tente mais tarde." });
            }
            next();
        },
        contar(req) {
            uso(req).total += 1;
        }
    };
}
