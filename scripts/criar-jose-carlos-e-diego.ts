/**
 * Dois orçamentos novos, pedidos pelo Reginato em 03/11/2026.
 *
 * **Sr. José Carlos e Sra. Juliana** — troca de piso e contrapiso num
 * apartamento de 3º andar, **só mão de obra**, como diz o levantamento escrito
 * (no áudio saiu "só material", que não combina com o texto nem com o serviço;
 * fica a mão de obra e o aviso). Sete ambientes, 81,41 m². Com cronograma
 * executivo em quatro semanas, forma de pagamento em quatro etapas e Pix ou
 * cartão, como pedido.
 *
 * O apartamento é dividido em dois setores — quartos e escritório; sala, hall
 * e varanda — para o contrapiso de um curar enquanto o outro é demolido. É o
 * que cabe em quatro semanas sem assentar piso sobre contrapiso verde.
 *
 * **Sr. Diego** — reforço estrutural de muro de 20 × 3 m em risco de
 * desmoronar, **material e mão de obra**. Pilares a cada 3,00 m dão oito
 * pilares contando as duas pontas; o escoramento provisório entra porque o
 * próprio levantamento diz que o muro pode cair, e cortar um muro nessas
 * condições sem escorar é o que derruba.
 *
 * **Nenhum preço veio junto.** Mão de obra pela tabela e pelo histórico da RD;
 * material pelas referências do Reginato — cimento a R$ 50,00 o saco — e por
 * cotação de mercado. As premissas estão escritas nas linhas.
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

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const m2 = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor: number;
  observacao?: string;
};
type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };
type Semana = {
  semana: number;
  titulo: string;
  fisico: string[];
  financeiro: number | null;
  marco: string | null;
  critico: boolean;
};
type Proposta = {
  token: string;
  cabecalho: Record<string, unknown>;
  itens: Item[];
  secoes: Secao[];
  normas: string[];
  cronograma?: Semana[];
};

const NORMA_REFORMA =
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: plano de reforma, proteção das áreas contíguas, ensacamento e destinação regular do entulho em caçamba licenciada.";

/* ===================================================== José Carlos */

const AMBIENTES = [
  { nome: "Sala", l: 3.46, c: 6.77, setor: "B" },
  { nome: "Hall", l: 4.69, c: 1.3, setor: "B" },
  { nome: "Quarto 1", l: 3.04, c: 3.43, setor: "A" },
  { nome: "Quarto 2", l: 3.39, c: 5.52, setor: "A" },
  { nome: "Escritório", l: 1.64, c: 2.53, setor: "A" },
  { nome: "Quarto 3", l: 3.34, c: 4.29, setor: "A" },
  { nome: "Varanda", l: 1.67, c: 2.56, setor: "B" },
].map((a) => ({ ...a, area: r2(a.l * a.c) }));

const AREA = r2(AMBIENTES.reduce((s, a) => s + a.area, 0));
const SETOR_A = r2(AMBIENTES.filter((a) => a.setor === "A").reduce((s, a) => s + a.area, 0));
const SETOR_B = r2(AMBIENTES.filter((a) => a.setor === "B").reduce((s, a) => s + a.area, 0));
const LISTA = AMBIENTES.map((a) => `${a.nome} ${m2(a.area)} m²`).join(", ");
const nomes = (s: string) => AMBIENTES.filter((a) => a.setor === s).map((a) => a.nome.toLowerCase());

const JC1 = "1 · Retirada";
const JC2 = "2 · Contrapiso";
const JC3 = "3 · Piso cerâmico";
const JC4 = "4 · Descarte e entrega";

const JC_ITENS: Item[] = [
  {
    grupo: JC1,
    descricao: "Retirada do piso cerâmico existente e demolição do contrapiso danificado",
    quantidade: AREA,
    unidade: "m²",
    valor: 30,
    observacao: `Sete ambientes: ${LISTA}.`,
  },
  {
    grupo: JC2,
    descricao: "Execução de contrapiso novo, sarrafeado e nivelado, para receber o piso",
    quantidade: AREA,
    unidade: "m²",
    valor: 45,
  },
  {
    grupo: JC3,
    descricao: "Assentamento de piso cerâmico até 70 × 70 cm com argamassa colante, com rejuntamento",
    quantidade: AREA,
    unidade: "m²",
    valor: 60,
    observacao: "A RD informa a quantidade de piso a comprar com a perda de corte: cerca de 90 m² para peças de 70 × 70 cm.",
  },
  {
    grupo: JC4,
    descricao: "Ensacamento do entulho e descida pelas escadas do 3º andar até a caçamba",
    quantidade: AREA,
    unidade: "m²",
    valor: 10,
  },
  {
    grupo: JC4,
    descricao: "Caçamba licenciada para descarte do entulho em local regular",
    quantidade: 2,
    unidade: "caçamba",
    valor: 420,
  },
  {
    grupo: JC4,
    descricao: "Limpeza final dos ambientes e entrega",
    quantidade: 1,
    unidade: "serv",
    valor: 350,
  },
];

/**
 * Desconto do Rodrigo, 11/11/2026: a soma da tabela é R$ 12.995,90 e o valor
 * fechado é R$ 12.500,00. As linhas mantêm os preços — é o que o cliente usa
 * para entender o serviço —, e o desconto aparece escrito, com a diferença,
 * para o total abaixo da tabela não parecer conta errada.
 */
const JC_TABELA = r2(JC_ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const JC_TOTAL = 12500;
const JC_DESCONTO = r2(JC_TABELA - JC_TOTAL);
const JC_ENTRADA = r2(JC_TOTAL * 0.3);
const JC_MED1 = r2(JC_TOTAL * 0.25);
const JC_MED2 = r2(JC_TOTAL * 0.25);
const JC_SALDO = r2(JC_TOTAL - JC_ENTRADA - JC_MED1 - JC_MED2);

const JOSE_CARLOS: Proposta = {
  token: "jose-carlos-juliana",
  cabecalho: {
    cliente_nome: "Sr. José Carlos e Sra. Juliana",
    endereco: "Rua São Matheus, 1510, Vila União, Fortaleza/CE",
    objeto: "Troca de piso e contrapiso do apartamento",
    senha: "JoseCarlos2026",
    validade_dias: 20,
    valor_fechado: JC_TOTAL,
    prazo: "4 semanas · 20 dias úteis (28 dias corridos)",
    entrada_percentual: null,
    parcelas: 4,
    pagamento: `entrada de ${moeda(JC_ENTRADA)} e três medições — Pix ou cartão de crédito`,
    marca: "rd",
    apresentacao: `Reforma parcial do piso de um apartamento no 3º andar: retirada do piso cerâmico e do contrapiso danificado, contrapiso novo e assentamento de piso cerâmico de até 70 × 70 cm em sete ambientes, somando ${m2(AREA)} m². Orçamento de mão de obra, com o descarte do entulho em local regular incluído.`,
    intro_custos:
      "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores são de mão de obra; o material fica por conta da contratante.",
    nota_custos: `Os serviços somam ${moeda(JC_TABELA)}; com desconto de ${moeda(JC_DESCONTO)}, o valor fechado é ${moeda(JC_TOTAL)}. Somente mão de obra: piso cerâmico, argamassa colante, rejunte, cimento e areia ficam por conta da contratante, e a RD informa as quantidades a comprar. O descarte do entulho em caçamba licenciada está incluído. Pagamento por Pix ou cartão de crédito em quatro etapas: entrada de ${moeda(JC_ENTRADA)} para a mobilização, primeira medição de ${moeda(JC_MED1)} ao fim da semana 2, segunda medição de ${moeda(JC_MED2)} ao fim da semana 3 e saldo de ${moeda(JC_SALDO)} na entrega.`,
  },
  itens: JC_ITENS,
  secoes: [
    {
      tipo: "projeto",
      titulo: "Base · Contrapiso novo onde o antigo cedeu",
      texto:
        "O piso cerâmico sai junto com o contrapiso danificado, até a laje. O contrapiso novo é sarrafeado e nivelado, e só recebe o piso depois de curado — piso novo sobre contrapiso verde trinca e descola.",
    },
    {
      tipo: "projeto",
      titulo: "Acabamento · Piso cerâmico até 70 × 70",
      texto: `Assentamento com argamassa colante, juntas alinhadas e rejuntamento nos ${m2(AREA)} m² dos sete ambientes.`,
    },
    {
      tipo: "projeto",
      titulo: "Organização · Dois setores para a casa continuar de pé",
      texto: `A obra anda em dois setores: primeiro ${nomes("A").join(", ")} (${m2(SETOR_A)} m²), depois ${nomes("B").join(", ")} (${m2(SETOR_B)} m²). Enquanto o contrapiso de um setor cura, o outro está sendo demolido, e a família sempre tem uma parte do apartamento livre.`,
    },
    {
      tipo: "observacao",
      titulo: "Descarte regular",
      texto:
        "Todo o entulho é ensacado, descido pelas escadas e levado em caçamba licenciada para destino regular. Nada fica na calçada nem nas áreas comuns do prédio.",
    },
    {
      tipo: "observacao",
      titulo: "Regras do condomínio",
      texto:
        "O horário de trabalho com barulho, a descida do entulho e a entrada de material seguem o regulamento do condomínio. Se o prédio exigir comunicação prévia de obra, a RD providencia o plano de reforma.",
    },
    {
      tipo: "observacao",
      titulo: "Material por conta da contratante",
      texto:
        "Piso cerâmico, argamassa colante, rejunte, cimento e areia são comprados pela contratante. A RD passa a lista com as quantidades, já com a perda de corte, antes do início.",
    },
    {
      tipo: "observacao",
      titulo: "Desconto",
      texto: `Os serviços da tabela somam ${moeda(JC_TABELA)}. Com desconto de ${moeda(JC_DESCONTO)}, o valor fechado da obra é ${moeda(JC_TOTAL)}, e é sobre ele que as etapas de pagamento são calculadas.`,
    },
    {
      tipo: "observacao",
      titulo: "Pagamento por Pix ou cartão",
      texto: `O pagamento pode ser feito por Pix ou cartão de crédito, em quatro etapas: entrada de ${moeda(JC_ENTRADA)}, medições de ${moeda(JC_MED1)} e ${moeda(JC_MED2)} e saldo de ${moeda(JC_SALDO)} na entrega.`,
    },
    {
      tipo: "etapa",
      titulo: "Aprovação e compra do material",
      texto: "Você aprova a proposta, paga a entrada e recebe a lista de material com as quantidades.",
    },
    {
      tipo: "etapa",
      titulo: "Retirada e contrapiso",
      texto: "Retirada do piso e do contrapiso danificado, setor por setor, e contrapiso novo.",
    },
    {
      tipo: "etapa",
      titulo: "Piso novo e entrega",
      texto: "Assentamento e rejunte do piso, descarte do entulho, limpeza e vistoria final com você.",
    },
  ],
  normas: [
    NORMA_REFORMA,
    "ABNT NBR 13753 — Revestimento de piso com placas cerâmicas: contrapiso curado e nivelado, assentamento com argamassa colante, juntas de assentamento e de movimentação e rejunte.",
  ],
  cronograma: [
    {
      semana: 1,
      titulo: `Setor 1: retirada e contrapiso (${m2(SETOR_A)} m²)`,
      fisico: [
        `Retirada do piso e do contrapiso danificado em ${nomes("A").join(", ")}`,
        "Descarte do entulho em caçamba licenciada",
        "Contrapiso novo do setor 1",
      ],
      financeiro: JC_ENTRADA,
      marco: "Entrada, na mobilização",
      critico: true,
    },
    {
      semana: 2,
      titulo: `Setor 2: retirada e contrapiso (${m2(SETOR_B)} m²)`,
      fisico: [
        `Retirada do piso e do contrapiso danificado em ${nomes("B").join(", ")}`,
        "Descarte do entulho em caçamba licenciada",
        "Contrapiso novo do setor 2",
        "Contrapiso do setor 1 em cura",
      ],
      financeiro: JC_MED1,
      marco: "1ª medição: todo o contrapiso pronto",
      critico: true,
    },
    {
      semana: 3,
      titulo: "Setor 1: piso novo",
      fisico: [
        `Assentamento do piso em ${nomes("A").join(", ")}`,
        "Rejunte do setor 1",
        "Contrapiso do setor 2 em cura",
      ],
      financeiro: JC_MED2,
      marco: "2ª medição: setor 1 entregue",
      critico: false,
    },
    {
      semana: 4,
      titulo: "Setor 2: piso novo e entrega",
      fisico: [
        `Assentamento do piso em ${nomes("B").join(", ")}`,
        "Rejunte do setor 2",
        "Limpeza final e vistoria com você",
      ],
      financeiro: JC_SALDO,
      marco: "Saldo, na entrega",
      critico: true,
    },
  ],
};

/* =========================================================== Diego */

const D1 = "1 · Preparação e demolição";
const D2 = "2 · Pilares";
const D3 = "3 · Cinta de amarração";
const D4 = "4 · Entrega";

const PILARES = 8; // a cada 3,00 m em 20 m, contando as duas pontas

const DIEGO_ITENS: Item[] = [
  {
    grupo: D1,
    descricao: "Escoramento provisório do muro durante toda a intervenção",
    quantidade: 1,
    unidade: "serv",
    valor: 400,
    observacao: "O muro corre risco de desmoronar: ele é escorado antes de qualquer corte.",
  },
  {
    grupo: D1,
    descricao: "Demolição da alvenaria danificada no topo do muro, numa faixa de 40 cm ao longo dos 20 m",
    quantidade: 8,
    unidade: "m²",
    valor: 35,
  },
  {
    grupo: D2,
    descricao:
      "Pilares de concreto armado a cada 3,00 m: corte do muro, escavação do solo, armadura de aço CA-50, fôrma, concretagem e recomposição do trecho cortado — material e mão de obra",
    quantidade: PILARES,
    unidade: "pilar",
    valor: 750,
    observacao: "Oito pilares nos 20 m, contando as duas extremidades. A posição final é marcada no local.",
  },
  {
    grupo: D3,
    descricao:
      "Cinta de amarração de concreto armado com 20 cm de altura no topo do muro, ligando todos os pilares — armadura de aço CA-50, fôrma e concretagem, material e mão de obra",
    quantidade: 20,
    unidade: "m",
    valor: 140,
  },
  {
    grupo: D4,
    descricao: "Retirada do entulho, descarte em local regular e limpeza final",
    quantidade: 1,
    unidade: "serv",
    valor: 450,
  },
];

const DIEGO_TOTAL = r2(DIEGO_ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));

const DIEGO: Proposta = {
  token: "diego",
  cabecalho: {
    cliente_nome: "Sr. Diego",
    endereco: "Cidade dos Funcionários, Fortaleza/CE",
    objeto: "Reforço estrutural do muro",
    senha: "Diego2026",
    validade_dias: 20,
    valor_fechado: null,
    prazo: null,
    entrada_percentual: null,
    parcelas: 2,
    pagamento: "condições de pagamento a definir",
    marca: "rd",
    apresentacao:
      "Reforço estrutural de um muro de 20 m de comprimento por 3 m de altura, parcialmente danificado e com risco de desmoronar: demolição da alvenaria comprometida no topo, pilares de concreto armado a cada 3,00 m e cinta de amarração ligando todos eles. Material e mão de obra inclusos.",
    intro_custos:
      "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores incluem material e mão de obra.",
    nota_custos: `Material e mão de obra inclusos: cimento, areia, brita, aço CA-50, arame, madeira de fôrma e escoramento. Total de ${moeda(DIEGO_TOTAL)}. Reboco novo e pintura do muro não estão incluídos.`,
  },
  itens: DIEGO_ITENS,
  secoes: [
    {
      tipo: "projeto",
      titulo: "Segurança · Escorar antes de cortar",
      texto:
        "Com o muro já comprometido, a primeira coisa é escorá-lo. Só então a alvenaria danificada do topo é demolida e o muro é cortado para os pilares.",
    },
    {
      tipo: "projeto",
      titulo: "Pilares · Um a cada 3,00 m",
      texto:
        "O muro é cortado de cima a baixo nos pontos dos pilares, o solo é escavado para a base, e cada pilar recebe armadura de aço e concreto. São oito pilares nos 20 m, que passam a segurar o muro.",
    },
    {
      tipo: "projeto",
      titulo: "Cinta · Tudo amarrado no topo",
      texto:
        "No lugar da faixa demolida, uma cinta de concreto armado de 20 cm corre os 20 m do muro e amarra todos os pilares. É ela que faz o muro trabalhar como uma peça só.",
    },
    {
      tipo: "observacao",
      titulo: "Intervenção necessária",
      texto:
        "O muro está parcialmente danificado e corre risco de desmoronar. A intervenção não é estética: é o que evita a queda sobre a calçada ou o terreno vizinho.",
    },
    {
      tipo: "observacao",
      titulo: "Material e mão de obra inclusos",
      texto:
        "O valor cobre cimento, areia, brita, aço, arame, fôrmas, escoramento, mão de obra e descarte do entulho. Reboco novo e pintura do muro não estão incluídos.",
    },
    {
      tipo: "etapa",
      titulo: "Aprovação e programação",
      texto: "Você aprova a proposta e combinamos a data de início e as condições de pagamento.",
    },
    {
      tipo: "etapa",
      titulo: "Escoramento, demolição e pilares",
      texto: "Escoramento do muro, demolição do topo danificado, cortes, escavação e concretagem dos pilares.",
    },
    {
      tipo: "etapa",
      titulo: "Cinta e entrega",
      texto: "Cinta de amarração, retirada do escoramento depois da cura, limpeza e vistoria final com você.",
    },
  ],
  normas: [
    NORMA_REFORMA,
    "ABNT NBR 6118 — Projeto de estruturas de concreto: cobrimento das armaduras e detalhamento dos pilares e da cinta de amarração.",
    "ABNT NBR 14931 — Execução de estruturas de concreto: escoramento, fôrmas, concretagem, cura e retirada do escoramento só após a cura.",
  ],
};

/* ========================================================= gravação */

async function gravar(p: Proposta) {
  const total = r2(p.itens.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  // Com desconto, o que as medições têm de somar é o valor fechado.
  const fechado = (p.cabecalho.valor_fechado as number | null) ?? total;
  console.log(`\n${p.token}: ${p.itens.length} itens · ${moeda(total)} · fechado ${moeda(fechado)}`);
  for (const i of p.itens) {
    console.log(`  ${String(i.quantidade).padStart(6)} ${i.unidade.padEnd(8)} × ${moeda(i.valor).padStart(10)} = ${moeda(r2(i.quantidade * i.valor)).padStart(12)}  ${i.descricao.slice(0, 50)}…`);
  }
  if (p.cronograma) {
    const fin = r2(p.cronograma.reduce((s, c) => s + (c.financeiro ?? 0), 0));
    if (Math.abs(fin - fechado) > 0.01) throw new Error(`cronograma soma ${fin}, total ${fechado}`);
    console.log(`  cronograma ${p.cronograma.length} semanas · medições somam ${moeda(fin)} ✓`);
  }
  if (!GRAVAR) return;

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", p.token).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(p.cabecalho).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas", "orc_cronograma"] as const) {
      await sb.from(t).delete().eq("orcamento_id", id);
    }
  } else {
    const { data, error } = await sb
      .from("orc_orcamentos")
      .insert({ org_id: ORG, token: p.token, ...p.cabecalho } as never)
      .select("id")
      .single();
    if (error) throw new Error(`${p.token}: ${error.message}`);
    id = data.id;
  }

  const e1 = await sb.from("orc_itens").insert(
    p.itens.map((i, n) => ({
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

  if (p.cronograma) {
    const e4 = await sb.from("orc_cronograma").insert(
      p.cronograma.map((c) => ({
        orcamento_id: id,
        semana: c.semana,
        titulo: c.titulo,
        fisico: c.fisico.join("\n"),
        financeiro: c.financeiro,
        marco: c.marco,
        critico: c.critico,
      })),
    );
    if (e4.error) throw new Error(`cronograma: ${e4.error.message}`);
  }

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - total) > 0.01) throw new Error(`soma ${noBanco} ≠ ${total}`);
  console.log(`  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

async function main() {
  console.log(`José Carlos: ${m2(AREA)} m² (setor 1 ${m2(SETOR_A)}, setor 2 ${m2(SETOR_B)})`);
  console.log(`  pagamento ${moeda(JC_ENTRADA)} + ${moeda(JC_MED1)} + ${moeda(JC_MED2)} + ${moeda(JC_SALDO)}`);
  await gravar(JOSE_CARLOS);
  await gravar(DIEGO);
  if (!GRAVAR) console.log("\nNada gravado. Rode com --gravar.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
