// Lista CURTA de senhas muito comuns (aparecem no topo das listas de senhas vazadas)
// e algumas óbvias para o público brasileiro e para este site.
// Não é uma lista completa: serve para barrar as senhas mais fáceis de adivinhar.
// A comparação ignora maiúsculas/minúsculas ("Password" também é barrada).

export const SENHAS_COMUNS = new Set([
    "12345678", "123456789", "1234567890", "12345678910", "87654321", "98765432",
    "11111111", "00000000", "12341234", "11223344", "12121212", "123123123", "1122334455",
    "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd", "senha123",
    "senha1234", "senha12345", "minhasenha", "mudar123", "trocar123", "admin123", "admin1234",
    "administrador", "qwerty123", "qwertyui", "qwerty12", "qwertyuiop", "1q2w3e4r", "1q2w3e4r5t",
    "q1w2e3r4", "123qweasd", "abc12345", "abcd1234", "a1234567", "12345678a", "asdfghjk",
    "asdf1234", "zxcvbnm1", "iloveyou", "sunshine", "princess", "football", "baseball",
    "superman", "welcome1", "starwars", "dragon12", "monkey12", "letmein1",
    "brasil123", "brasil2026", "flamengo", "corinthians", "palmeiras", "saopaulo", "vasco123",
    "gremio123", "santos123", "cruzeiro", "intercambio", "malagon", "malagon123"
]);
