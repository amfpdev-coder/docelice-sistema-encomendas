/** Telefone da cliente: guarda só os números e mostra no formato brasileiro. */

/** "(83) 99635-5213" → "83996355213". Também tira o 55 do país, se a cliente digitar. */
export function somenteNumeros(texto: string): string {
    const numeros = texto.replace(/\D/g, '');
    return numeros.length > 11 && numeros.startsWith('55') ? numeros.slice(2) : numeros;
}

/** Válido com DDD: 10 dígitos (fixo) ou 11 dígitos (celular, começando com 9). */
export function telefoneValido(texto: string): boolean {
    const numeros = somenteNumeros(texto);
    if (numeros.startsWith('0')) return false; // DDD não começa com 0
    if (numeros.length === 10) return true;
    return numeros.length === 11 && numeros[2] === '9';
}

/** "83996355213" → "(83) 99635-5213" . "8332221111" → "(83) 3222-1111" */
export function formatarTelefone(texto: string): string {
    const n = somenteNumeros(texto);
    if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
    if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    return texto.trim();
}
