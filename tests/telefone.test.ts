import { describe, expect, it } from 'vitest';
import { formatarTelefone, somenteNumeros, telefoneValido } from '../src/dominio/telefone';

describe('telefone', () => {
    it('guarda só os números, do jeito que a cliente digitar', () => {
        expect(somenteNumeros('(83) 99635-5213')).toBe('83996355213');
        expect(somenteNumeros('83 99635 5213')).toBe('83996355213');
        expect(somenteNumeros('+55 83 99635-5213')).toBe('83996355213');
    });

    it('aceita celular e fixo com DDD', () => {
        expect(telefoneValido('(83) 99635-5213')).toBe(true);
        expect(telefoneValido('(83) 3222-1111')).toBe(true);
    });

    it('recusa número sem DDD, curto demais ou celular sem o 9', () => {
        expect(telefoneValido('99635-5213')).toBe(false);
        expect(telefoneValido('8399')).toBe(false);
        expect(telefoneValido('83 89635 5213')).toBe(false);
        expect(telefoneValido('(08) 99635-5213')).toBe(false);
    });

    it('formata no padrão brasileiro', () => {
        expect(formatarTelefone('83996355213')).toBe('(83) 99635-5213');
        expect(formatarTelefone('8332221111')).toBe('(83) 3222-1111');
    });
});
