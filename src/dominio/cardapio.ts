/**
 * Contrato de dados do cardápio.
 *
 * O Zod valida o cardapio.json quando o site carrega. Se alguém digitar um preço
 * errado ou esquecer um campo, aparece um erro claro em vez de a página quebrar.
 * Os tipos do TypeScript saem destes esquemas (z.infer), então nunca ficam desatualizados.
 */
import { z } from 'zod';

const textoObrigatorio = z.string().trim().min(1, 'não pode ficar vazio');
const hora = z.string().regex(/^\d{2}:\d{2}$/, 'use o formato HH:MM, ex.: 08:00');
const precoEmReais = z.number().positive('o preço precisa ser maior que zero');

const LojaSchema = z.object({
    nome: textoObrigatorio,
    whatsapp: z.string().regex(/^\d{12,13}$/, 'só números, com 55 + DDD, ex.: 5583999999999'),
    telefoneExibicao: textoObrigatorio,
    instagram: textoObrigatorio,
    sinalPercentual: z.number().min(0).max(100),
    antecedenciaMinimaDias: z.number().int().min(0),
    horarioRetirada: z.object({ inicio: hora, fim: hora }),
});

const SaborDocinhoSchema = z.object({
    nome: textoObrigatorio,
    preco: precoEmReais,
});

const OpcionalDocinhoSchema = z.object({
    nome: textoObrigatorio,
    /** Valor do acréscimo em reais. 0 = sem custo. */
    acrescimo: z.number().min(0),
    /** Cobra o acréscimo a cada N docinhos (ex.: 25). null = valor único por pedido. */
    aCada: z.number().int().positive().nullable(),
});

const DocinhosSchema = z
    .object({
        nome: textoObrigatorio,
        descricao: z.string(),
        imagem: z.string().nullable(),
        peso: textoObrigatorio,
        minimoTotal: z.number().int().positive(),
        passo: z.number().int().positive(),
        sugestaoObservacao: z.string().optional(),
        sabores: z.array(SaborDocinhoSchema).min(1),
        opcionais: z.array(OpcionalDocinhoSchema),
    })
    .refine((d) => d.minimoTotal % d.passo === 0, {
        message: 'o mínimo precisa ser múltiplo do passo (ex.: mínimo 50, passo 25)',
        path: ['minimoTotal'],
    });

const TamanhoTortaSchema = z.object({
    id: textoObrigatorio,
    nome: textoObrigatorio,
    /** Quantas pessoas serve, no máximo: aparece como "Serve até 20 pessoas" */
    serveAte: z.number().int().positive(),
    /** Preço base do aro (o "a partir de"), em reais */
    preco: precoEmReais,
    /** Somado por recheio com acréscimo, neste aro. Ex.: aro 20 = 15 */
    acrescimoRecheio: z.number().min(0),
});

const AcabamentoTortaSchema = z.object({
    nome: textoObrigatorio,
    acrescimo: z.number().min(0),
    /** Ids dos aros em que esta opção não aparece. Ex.: ["aro14"] */
    bloqueadoEm: z.array(textoObrigatorio),
});

const RecheioTortaSchema = z.object({
    nome: textoObrigatorio,
    /** true = soma o acréscimo do aro (sem chamar de "especial" no site) */
    adicional: z.boolean(),
});

const OpcionalTortaSchema = z.object({
    nome: textoObrigatorio,
    /** null = "valor a combinar" (ainda sem preço definido) */
    preco: precoEmReais.nullable(),
});

const TortasSchema = z
    .object({
        nome: textoObrigatorio,
        descricao: z.string(),
        imagem: z.string().nullable(),
        quantidadeRecheios: z.number().int().positive(),
        tamanhos: z.array(TamanhoTortaSchema).min(1),
        acabamentos: z.array(AcabamentoTortaSchema).min(1),
        massas: z.array(textoObrigatorio).min(1),
        recheios: z.array(RecheioTortaSchema).min(1),
        opcionais: z.array(OpcionalTortaSchema),
    })
    .refine(
        (t) =>
            t.acabamentos.every((acabamento) =>
                acabamento.bloqueadoEm.every((id) =>
                    t.tamanhos.some((tamanho) => tamanho.id === id),
                ),
            ),
        {
            message: 'bloqueadoEm usa um aro que não existe (use o id, ex.: "aro14")',
            path: ['acabamentos'],
        },
    )
    .refine(
        (t) =>
            t.tamanhos.every((tamanho) =>
                t.acabamentos.some((acabamento) => !acabamento.bloqueadoEm.includes(tamanho.id)),
            ),
        {
            message: 'todo aro precisa de pelo menos um acabamento disponível',
            path: ['acabamentos'],
        },
    );

const SaborPorUnidadeSchema = z.object({
    nome: textoObrigatorio,
    /** Linha pequena embaixo do nome, ex.: "Massa de chocolate". Pode ficar vazia. */
    detalhe: z.string(),
    preco: precoEmReais,
});

/** Produto vendido de 1 em 1, como o bolo vulcão e a palha italiana. */
const ProdutoPorUnidadeSchema = z.object({
    id: textoObrigatorio,
    /** Onde o card aparece na página, ex.: "#lista-bolo-vulcao" */
    secao: z.string().regex(/^#[a-z0-9-]+$/, 'use o formato #nome-da-lista'),
    nome: textoObrigatorio,
    descricao: z.string(),
    imagem: z.string().nullable(),
    minimo: z.number().int().positive(),
    /** Frase de exemplo no campo de observação. Sem ela, aparece "Alguma preferência?" */
    sugestaoObservacao: z.string().optional(),
    /** Título do grupo de escolha, ex.: "Escolha as sobremesas". Sem ele, usa o padrão */
    tituloEscolha: z.string().optional(),
    sabores: z.array(SaborPorUnidadeSchema).min(1),
});

const InfoSchema = z.object({
    titulo: textoObrigatorio,
    texto: textoObrigatorio,
    /** Ícone ao lado do título. Sem ele, aparece a forminha de pétalas */
    icone: z.enum(['pagamento', 'retirada']).optional(),
});

export const CardapioSchema = z.object({
    loja: LojaSchema,
    docinhos: DocinhosSchema,
    tortas: TortasSchema,
    porUnidade: z.array(ProdutoPorUnidadeSchema),
    infos: z.array(InfoSchema),
});

/** O cardápio completo, já validado. */
export type Cardapio = z.infer<typeof CardapioSchema>;
export type SaborDocinho = z.infer<typeof SaborDocinhoSchema>;
export type TamanhoTorta = z.infer<typeof TamanhoTortaSchema>;
export type ProdutoPorUnidade = z.infer<typeof ProdutoPorUnidadeSchema>;

/** Valida dados desconhecidos e devolve o cardápio tipado, ou lança um erro legível. */
export function validarCardapio(dados: unknown): Cardapio {
    const resultado = CardapioSchema.safeParse(dados);
    if (!resultado.success) {
        throw new Error('cardapio.json inválido:\n' + z.prettifyError(resultado.error));
    }
    return resultado.data;
}
