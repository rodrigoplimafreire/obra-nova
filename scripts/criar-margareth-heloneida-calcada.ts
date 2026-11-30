/**
 * Três orçamentos do Reginato, 28/11/2026, cada um no seu documento.
 *
 * Todos seguem o que ele fixou em novembro: 20% de BDI dentro dos preços
 * (Degas, 19/11), cimento a R$ 50,00 e 70% no início com o saldo na entrega.
 * Nenhum preço veio junto: os valores abaixo são o custo, estimativa da RD
 * sobre a tabela de mão de obra e os orçamentos anteriores; o documento leva
 * custo × 1,20.
 *
 * **Dona Margareth** — infiltração de parede, laje desplacando no teto de
 * cinco ambientes e telhado de fibrocimento. Material e mão de obra (o pedido
 * não diz; é o padrão dos últimos). A mensagem chegou cortada no item 3
 * ("retirada de telhado em amianto existente, fazer …"): entra telhado novo
 * de fibrocimento sem amianto sobre a estrutura existente. A parede do item 1
 * não veio medida: entram 3,00 × 2,70 m de parede e 6,00 m² de tratamento.
 * A correção da laje entra em 15% da área dos tetos, como a massa do Degas.
 *
 * **Dona Heloneida** — porta de vidro de correr com parede de cobogó e
 * estrutura de metalon. Mão de obra, com material só da instalação da porta:
 * metalon galvanizado, trilho, roldanas e fixação. Os vidros e o cobogó não.
 *
 * **Shalom Aquiraz RG4, calçada** — demolição, baldrame de tijolo e calçada
 * nova de 7 cm. Só mão de obra, como pedido.
 *
 * Rodar com `--gravar`.
 */

import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

const GRAVAR = process.argv.includes("--gravar");
const ORG = "add1ea68-41ad-4a17-8083-c87390ea2ad3";
const BDI = 1.2;

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  /** Custo. O documento leva custo × BDI. */
  custo: number;
  observacao?: string;
};
type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };
type Proposta = {
  token: string;
  cliente: string;
  endereco: string;
  objeto: string;
  senha: string;
  prazo: string;
  regime: string; // frase sobre material, usada nos textos
  apresentacao: string;
  itens: Item[];
  secoes: Secao[];
  normas: string[];
};

const NORMA_REFORMA =
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: proteção das áreas contíguas, ensacamento e destinação regular do entulho.";

const ETAPAS: Secao[] = [
  { tipo: "etapa", titulo: "Aprovação e programação", texto: "Você aprova a proposta, paga a entrada e combinamos a data de início." },
  { tipo: "etapa", titulo: "Execução", texto: "Os serviços na ordem da tabela, com a área de trabalho protegida." },
  { tipo: "etapa", titulo: "Entrega", texto: "Limpeza, vistoria com você e pagamento do saldo." },
];

/* ======================================================= Margareth */

const PAREDE = r2(3 * 2.7);
const TRATAMENTO = 6;
const TETOS = [
  { nome: "Quarto 1", a: 2.45 * 3.24 },
  { nome: "Cozinha", a: 2.0 * 4.55 },
  { nome: "Sala", a: 3.78 * 3.92 + 2.39 * 2.6 },
  { nome: "Quarto 3", a: 3.04 * 3.44 },
].map((t) => ({ ...t, a: r2(t.a) }));
const TETO = r2(TETOS.reduce((s, t) => s + t.a, 0));
const LAJE_REPARO = r2(TETO * 0.15);
const TELHADO = r2(3 * 4.5);

const MARGARETH: Proposta = {
  token: "margareth",
  cliente: "Dona Margareth",
  endereco: "Cidade dos Funcionários, Fortaleza/CE",
  objeto: "Infiltração de parede e de laje e reforma do telhado",
  senha: "Margareth2026",
  prazo: "2 semanas · 10 dias úteis (14 dias corridos)",
  regime: "Material e mão de obra inclusos.",
  apresentacao: `Tratamento da infiltração na parede do quarto vizinha à cozinha, com grade nova no ralo do banheiro; recuperação dos pontos da laje que estão desplacando no teto de cinco ambientes, com pintura; e troca do telhado de fibrocimento com amianto por telhas novas sem amianto. Material e mão de obra inclusos.`,
  itens: [
    {
      grupo: "1 · Parede do quarto vizinha à cozinha",
      descricao:
        "Tratamento de infiltração: retirada do reboco no trecho afetado, impermeabilização com argamassa polimérica, chapisco e reboco novo",
      quantidade: TRATAMENTO,
      unidade: "m²",
      custo: 150,
      observacao: "Área assumida para o trecho afetado. A medição em obra confirma.",
    },
    {
      grupo: "1 · Parede do quarto vizinha à cozinha",
      descricao: "Massa corrida e pintura da parede tratada",
      quantidade: PAREDE,
      unidade: "m²",
      custo: 64,
      observacao: "Parede assumida de 3,00 × 2,70 m.",
    },
    {
      grupo: "1 · Parede do quarto vizinha à cozinha",
      descricao: "Fornecimento e instalação de grade no ralo do banheiro do quarto",
      quantidade: 1,
      unidade: "un",
      custo: 60,
    },
    {
      grupo: "2 · Laje do teto",
      descricao:
        "Recuperação dos pontos da laje que estão desplacando: retirada do concreto solto, tratamento das ferragens expostas e preenchimento com graute estrutural",
      quantidade: LAJE_REPARO,
      unidade: "m²",
      custo: 180,
      observacao: `Pontos pontuais: considera 15% dos ${num(TETO)} m² de teto. A medição em obra confirma.`,
    },
    {
      grupo: "2 · Laje do teto",
      descricao: `Pintura dos tetos: ${TETOS.map((t) => `${t.nome.toLowerCase()} ${num(t.a)} m²`).join(", ")}`,
      quantidade: TETO,
      unidade: "m²",
      custo: 36,
    },
    {
      grupo: "3 · Telhado",
      descricao: "Retirada do telhado de fibrocimento com amianto, sem quebra nem corte das telhas (3,00 × 4,50 m)",
      quantidade: TELHADO,
      unidade: "m²",
      custo: 25,
    },
    {
      grupo: "3 · Telhado",
      descricao: "Telhado novo em telha de fibrocimento sem amianto, com fixação e vedação, sobre a estrutura existente",
      quantidade: TELHADO,
      unidade: "m²",
      custo: 111,
    },
    {
      grupo: "3 · Telhado",
      descricao: "Descarte das telhas com amianto em destino licenciado",
      quantidade: 1,
      unidade: "serv",
      custo: 300,
    },
    {
      grupo: "4 · Entrega",
      descricao: "Limpeza final e retirada do entulho",
      quantidade: 1,
      unidade: "serv",
      custo: 250,
    },
  ],
  secoes: [
    {
      tipo: "projeto",
      titulo: "Parede · Barrar a água que vem do vizinho",
      texto:
        "O reboco sai no trecho atingido, a parede recebe argamassa polimérica impermeabilizante, e vêm chapisco, reboco, massa e pintura. A grade nova do ralo do banheiro fecha o ponto aberto.",
    },
    {
      tipo: "projeto",
      titulo: "Teto · Concreto solto recuperado",
      texto:
        "Nos pontos em que a laje está desplacando, o concreto solto é retirado até a ferragem, que é tratada contra a corrosão, e o volume é recomposto com graute estrutural. Depois, os tetos dos cinco ambientes são pintados.",
    },
    {
      tipo: "projeto",
      titulo: "Telhado · Sai o amianto",
      texto:
        "As telhas de fibrocimento com amianto são retiradas inteiras, sem corte nem quebra, e descartadas em destino licenciado. O telhado novo usa telhas de fibrocimento sem amianto.",
    },
    {
      tipo: "observacao",
      titulo: "Medidas a confirmar",
      texto: `A parede do quarto e os pontos da laje não vieram medidos: entram 6,00 m² de tratamento na parede, 3,00 × 2,70 m de massa e pintura, e ${num(LAJE_REPARO)} m² de recuperação na laje. A medição em obra confirma, e a diferença é ajustada por escrito.`,
    },
    {
      tipo: "observacao",
      titulo: "Estrutura do telhado",
      texto: "O valor considera a estrutura de madeira ou metal existente em bom estado. Se alguma peça precisar de troca, ela é orçada à parte.",
    },
    ...ETAPAS,
  ],
  normas: [
    NORMA_REFORMA,
    "ABNT NBR 9575 / NBR 9574 — Impermeabilização: argamassa polimérica sobre substrato preparado, antes do reboco.",
    "ABNT NBR 6118 / NBR 14931 — Estruturas de concreto: tratamento das armaduras expostas e recomposição com graute estrutural.",
    "NR-15, Anexo 12 — Amianto: retirada das telhas sem corte nem quebra e destinação controlada.",
  ],
};

/* ======================================================= Heloneida */

const COBOGO = r2(0.8 * 2.6);

const HELONEIDA: Proposta = {
  token: "heloneida-porta",
  cliente: "Dona Heloneida",
  endereco: "Fátima, Fortaleza/CE",
  objeto: "Porta de vidro de correr com parede de cobogó",
  senha: "Heloneida2026",
  prazo: "3 dias úteis",
  regime: "Mão de obra, com material só da instalação da porta de vidro.",
  apresentacao:
    "Instalação de porta de vidro de correr no vão de 1,48 × 2,60 m, com uma folha fixa e uma de correr, fixada numa parede nova de cobogó de concreto de 0,80 × 2,60 m e numa estrutura de metalon galvanizado. Mão de obra, com o material da instalação da porta incluído.",
  itens: [
    {
      grupo: "1 · Parede de cobogó",
      descricao: "Construção de parede de cobogó de concreto, assentado e amarrado à estrutura existente (0,80 × 2,60 m)",
      quantidade: COBOGO,
      unidade: "m²",
      custo: 140,
      observacao: "Somente mão de obra: os cobogós e a argamassa são fornecidos pela contratante.",
    },
    {
      grupo: "2 · Porta de vidro",
      descricao:
        "Estrutura de metalon galvanizado para suporte e fixação da porta de vidro, chumbada na parede nova e no vão existente",
      quantidade: 1,
      unidade: "conj",
      custo: 750,
      observacao: "Material incluído: metalon galvanizado, chumbadores e parafusos.",
    },
    {
      grupo: "2 · Porta de vidro",
      descricao:
        "Instalação das folhas de vidro: folha fixa de 0,80 × 2,04 m e folha de correr de 0,85 × 2,07 m, com trilho, roldanas, ferragens e vedação",
      quantidade: 1,
      unidade: "conj",
      custo: 750,
      observacao: "Material de instalação incluído: trilho, roldanas, ferragens e silicone. As folhas de vidro não estão incluídas.",
    },
    {
      grupo: "3 · Entrega",
      descricao: "Arremate dos encontros, limpeza final e retirada do entulho",
      quantidade: 1,
      unidade: "serv",
      custo: 200,
    },
  ],
  secoes: [
    {
      tipo: "projeto",
      titulo: "Parede · Cobogó para apoiar a porta",
      texto: "Uma parede nova de cobogó de concreto, de 0,80 × 2,60 m, fecha parte do vão e serve de apoio para a porta de vidro.",
    },
    {
      tipo: "projeto",
      titulo: "Estrutura · Metalon galvanizado",
      texto:
        "Uma estrutura de metalon galvanizado, chumbada na parede nova e no vão, recebe o trilho e as folhas. É ela que garante que a porta corra alinhada e não force o vidro.",
    },
    {
      tipo: "projeto",
      titulo: "Porta · Uma folha fixa e uma de correr",
      texto: "A folha fixa, de 0,80 × 2,04 m, e a de correr, de 0,85 × 2,07 m, são montadas com trilho, roldanas e vedação.",
    },
    {
      tipo: "observacao",
      titulo: "O que está incluído",
      texto:
        "O material da instalação da porta está no valor: metalon, chumbadores, trilho, roldanas, ferragens e silicone. As folhas de vidro, os cobogós e a argamassa ficam por conta da contratante.",
    },
    ...ETAPAS,
  ],
  normas: [
    NORMA_REFORMA,
    "ABNT NBR 7199 — Vidros na construção civil: instalação das folhas com folgas, calços e vedação adequados.",
  ],
};

/* ========================================================== Calçada */

const CALCADA = r2(12.1 * 2 + 8.55 * 1);
const JARDIM = r2(0.8 * 8.9);
const BALDRAME = 23.65;

const CALCADA_SHALOM: Proposta = {
  token: "shalom-aquiraz-calcada",
  cliente: "Shalom Aquiraz RG4",
  endereco: "Aquiraz/CE",
  objeto: "Calçada nova com baldrame",
  senha: "Shalom2026",
  prazo: "7 dias úteis",
  regime: "Somente mão de obra.",
  apresentacao: `Demolição da calçada existente e execução de uma calçada nova de concreto com 7 cm de espessura, em dois trechos que somam ${num(CALCADA)} m², com retirada do jardim existente e baldrame de tijolo argamassado ao longo de ${num(BALDRAME)} m. Somente mão de obra.`,
  itens: [
    {
      grupo: "1 · Demolição e preparação",
      descricao: "Demolição da calçada existente e retirada do entulho (12,10 × 2,00 m e 8,55 × 1,00 m)",
      quantidade: CALCADA,
      unidade: "m²",
      custo: 30,
    },
    {
      grupo: "1 · Demolição e preparação",
      descricao: "Retirada do jardim existente (0,80 × 8,90 m)",
      quantidade: JARDIM,
      unidade: "m²",
      custo: 15,
    },
    {
      grupo: "2 · Baldrame",
      descricao: "Escavação da vala e baldrame com tijolo deitado em duas fiadas, argamassado",
      quantidade: BALDRAME,
      unidade: "m",
      custo: 45,
    },
    {
      grupo: "3 · Calçada nova",
      descricao: "Correção e compactação do solo para receber o concreto",
      quantidade: CALCADA,
      unidade: "m²",
      custo: 10,
    },
    {
      grupo: "3 · Calçada nova",
      descricao: "Concretagem da calçada com 7 cm de espessura, sarrafeada e nivelada",
      quantidade: CALCADA,
      unidade: "m²",
      custo: 40,
    },
  ],
  secoes: [
    {
      tipo: "projeto",
      titulo: "Base · Baldrame antes do concreto",
      texto: `Uma vala de ${num(BALDRAME)} m recebe o baldrame de tijolo deitado em duas fiadas, que contorna a calçada e segura o aterro. Depois o solo é corrigido e compactado.`,
    },
    {
      tipo: "projeto",
      titulo: "Calçada · Concreto de 7 cm",
      texto: `A calçada antiga e o jardim saem, e os ${num(CALCADA)} m² recebem concreto com 7 cm de espessura, sarrafeado e nivelado.`,
    },
    {
      tipo: "observacao",
      titulo: "Somente mão de obra",
      texto:
        "O valor é de mão de obra. Cimento, areia, brita, tijolo e a caçamba para o entulho ficam por conta da Shalom, e a RD passa as quantidades antes do início.",
    },
    ...ETAPAS,
  ],
  normas: [
    NORMA_REFORMA,
    "ABNT NBR 14931 — Execução de estruturas de concreto: concretagem, juntas e cura da calçada.",
  ],
};

/* ========================================================= gravação */

async function gravar(p: Proposta) {
  const itens = p.itens.map((i) => ({ ...i, valor: r2(i.custo * BDI) }));
  const custo = r2(p.itens.reduce((s, i) => s + r2(i.quantidade * i.custo), 0));
  const total = r2(itens.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const entrada = r2(total * 0.7);
  const saldo = r2(total - entrada);

  console.log(`\n${p.token}: custo ${moeda(custo)} × 1,20 = ${moeda(total)} · ${moeda(entrada)} + ${moeda(saldo)}`);
  for (const i of itens) {
    console.log(`  ${String(i.quantidade).padStart(6)} ${i.unidade.padEnd(6)} × ${moeda(i.valor).padStart(10)} = ${moeda(r2(i.quantidade * i.valor)).padStart(11)}  ${i.descricao.slice(0, 48)}…`);
  }
  if (!GRAVAR) return;

  const cabecalho = {
    cliente_nome: p.cliente,
    endereco: p.endereco,
    objeto: p.objeto,
    senha: p.senha,
    validade_dias: 20,
    valor_fechado: null,
    prazo: p.prazo,
    entrada_percentual: 70,
    parcelas: 2,
    pagamento: `70% no início (${moeda(entrada)}) e o saldo de ${moeda(saldo)} na entrega`,
    marca: "rd",
    apresentacao: p.apresentacao,
    intro_custos: `Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. ${p.regime}`,
    nota_custos: `${p.regime} Ferramentas e insumos auxiliares ficam por conta da RD e já estão nos preços. Pagamento: 70% no início, ${moeda(entrada)}, e o saldo de ${moeda(saldo)} na entrega.`,
  };

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", p.token).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(cabecalho).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas"] as const) {
      await sb.from(t).delete().eq("orcamento_id", id);
    }
  } else {
    const { data, error } = await sb
      .from("orc_orcamentos")
      .insert({ org_id: ORG, token: p.token, ...cabecalho })
      .select("id")
      .single();
    if (error) throw new Error(`${p.token}: ${error.message}`);
    id = data.id;
  }

  const e1 = await sb.from("orc_itens").insert(
    itens.map((i, n) => ({
      orcamento_id: id,
      grupo: i.grupo,
      position: n + 1,
      descricao: i.descricao,
      observacao: i.observacao ?? null,
      quantidade: i.quantidade,
      unidade: i.unidade,
      valor_unitario: i.valor,
      origem: "humano" as const,
    })),
  );
  if (e1.error) throw new Error(`itens: ${e1.error.message}`);

  const e2 = await sb.from("orc_secoes").insert(
    p.secoes.map((s, n) => ({
      orcamento_id: id,
      tipo: s.tipo,
      position: n + 1,
      titulo: s.titulo,
      texto: s.texto,
      origem: "humano" as const,
    })),
  );
  if (e2.error) throw new Error(`seções: ${e2.error.message}`);

  const e3 = await sb
    .from("orc_normas")
    .insert(p.normas.map((texto, n) => ({ orcamento_id: id, position: n + 1, texto })));
  if (e3.error) throw new Error(`normas: ${e3.error.message}`);

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - total) > 0.01) throw new Error(`soma ${noBanco} ≠ ${total}`);
  console.log(`  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

async function main() {
  await gravar(MARGARETH);
  await gravar(HELONEIDA);
  await gravar(CALCADA_SHALOM);
  if (!GRAVAR) console.log("\nNada gravado. Rode com --gravar.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
