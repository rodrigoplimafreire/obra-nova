/**
 * Sr. Rony: muro dos fundos, contrapiso com drenagem, cobertura em telha
 * ecológica e piso da frente. Material e mão de obra, com cronograma.
 *
 * Os preços seguem o que o Reginato fixou nos orçamentos de novembro:
 *
 * - **piso de concreto a R$ 131,00/m²**, material e mão de obra sem a brita
 *   (Gleison, 13/11). Aqui o material é todo da RD, então a brita entra:
 *   ~0,06 m³ por m² a R$ 100,50 o m³ dá R$ 6,00/m², e o piso sai a R$ 137,00;
 * - **cimento a R$ 50,00** o saco;
 * - **20% de equipamentos e insumos** — andaime, betoneira, ferramentas —
 *   numa linha só, sem discriminar (Gleison, 13/11). Aqui pesa: o muro sobe a
 *   3,50 m e a cobertura pede andaime;
 * - **70% no início e 30% no final** (Gleison, 13/11).
 *
 * O resto é estimativa da RD: alvenaria a R$ 128,00/m² (tabela de muro, R$ 88,
 * mais tijolo e argamassa), cinta de amarração a R$ 140,00/m (como no muro do
 * Diego), cobertura a R$ 180,00/m² com estrutura de apoio.
 *
 * O muro existente tem 12,06 m (3,03 + 3,03 + 6,00) e 2,13 m de altura; o
 * complemento até 3,50 m é uma faixa de 1,37 m, ou 16,52 m² de alvenaria nova,
 * fechada por cinta de amarração no topo — sem ela, 1,37 m de tijolo solto
 * sobre o muro velho é o que cai no primeiro vento forte.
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
const TOKEN = "rony";

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MURO_C = r2(3.03 + 3.03 + 6);
const MURO_H = r2(3.5 - 2.13);
const MURO_AREA = r2(MURO_C * MURO_H);
const FUNDOS = r2(6 * 3);
const COBERTURA = r2(4 * 3);
const FRENTE = r2(8.08 * 6);
const PISO_CONCRETO = 137;

const G1 = "1 · Muro dos fundos";
const G2 = "2 · Contrapiso dos fundos e drenagem";
const G3 = "3 · Cobertura";
const G4 = "4 · Piso da frente";
const G5 = "5 · Descarte e entrega";
const G6 = "6 · Equipamentos e insumos";

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor: number;
  observacao?: string;
};

const SERVICOS: Item[] = [
  {
    grupo: G1,
    descricao: `Complemento do muro existente em alvenaria, de 2,13 m para 3,50 m de altura, ao longo de ${num(MURO_C)} m (3,03 + 3,03 + 6,00 m)`,
    quantidade: MURO_AREA,
    unidade: "m²",
    valor: 128,
    observacao: `Faixa nova de ${num(MURO_H)} m de altura. Material incluído: tijolo, cimento e areia.`,
  },
  {
    grupo: G1,
    descricao: "Cinta de amarração de concreto armado no topo do muro — armadura de aço, fôrma e concretagem",
    quantidade: MURO_C,
    unidade: "m",
    valor: 140,
  },
  {
    grupo: G2,
    descricao: "Retirada da brita existente na área dos fundos",
    quantidade: FUNDOS,
    unidade: "m²",
    valor: 12,
  },
  {
    grupo: G2,
    descricao: "Instalação de ralo e tubulação para escoamento da água pluvial",
    quantidade: 1,
    unidade: "conj",
    valor: 450,
    observacao: "Ralo, tubos e conexões incluídos. Executado antes da concretagem.",
  },
  {
    grupo: G2,
    descricao: "Contrapiso de concreto armado com malha POP 15 × 15, com caimento para o ralo (6,00 × 3,00 m)",
    quantidade: FUNDOS,
    unidade: "m²",
    valor: PISO_CONCRETO,
  },
  {
    grupo: G3,
    descricao: "Cobertura em telha ecológica térmica aluminizada reciclável, com estrutura de apoio e fixação (4,00 × 3,00 m)",
    quantidade: COBERTURA,
    unidade: "m²",
    valor: 180,
    observacao: "Telha, estrutura e fixação incluídas.",
  },
  {
    grupo: G4,
    descricao: "Retirada da brita existente na área da frente",
    quantidade: FRENTE,
    unidade: "m²",
    valor: 12,
  },
  {
    grupo: G4,
    descricao: "Demolição parcial do trilho de concreto de passagem do carro na garagem",
    quantidade: 1,
    unidade: "serv",
    valor: 600,
  },
  {
    grupo: G4,
    descricao: "Piso de concreto armado com malha POP 15 × 15, sarrafeado e nivelado (8,08 × 6,00 m)",
    quantidade: FRENTE,
    unidade: "m²",
    valor: PISO_CONCRETO,
  },
  {
    grupo: G5,
    descricao: "Caçamba licenciada para descarte da brita retirada e do entulho",
    quantidade: 2,
    unidade: "caçamba",
    valor: 420,
  },
  {
    grupo: G5,
    descricao: "Limpeza final e entrega",
    quantidade: 1,
    unidade: "serv",
    valor: 350,
  },
];

const SOMA_SERVICOS = r2(SERVICOS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const EQUIPAMENTOS = r2(SOMA_SERVICOS * 0.2);

const ITENS: Item[] = [
  ...SERVICOS,
  {
    grupo: G6,
    descricao: "Andaime, betoneira, ferramentas e insumos auxiliares da obra, por conta da RD",
    quantidade: 1,
    unidade: "vb",
    valor: EQUIPAMENTOS,
  },
];

const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ENTRADA = r2(TOTAL * 0.7);
const SALDO = r2(TOTAL - ENTRADA);

const CABECALHO = {
  cliente_nome: "Sr. Rony",
  endereco: "Rua Y, 277, Ancuri, Fortaleza/CE",
  objeto: "Muro, cobertura e pisos de concreto",
  senha: "Rony2026",
  validade_dias: 20,
  valor_fechado: null,
  prazo: "4 semanas · 20 dias úteis (28 dias corridos)",
  entrada_percentual: 70,
  parcelas: 2,
  pagamento: `70% no início (${moeda(ENTRADA)}) e o saldo de ${moeda(SALDO)} na entrega`,
  marca: "rd",
  apresentacao: `Complemento do muro dos fundos até 3,50 m de altura, com cinta de amarração; contrapiso de concreto nos fundos com ralo e tubulação para a água da chuva; cobertura de ${num(COBERTURA)} m² em telha ecológica térmica aluminizada; e piso de concreto na frente, com retirada da brita e do trilho de passagem do carro. Material e mão de obra inclusos.`,
  intro_custos:
    "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores incluem material e mão de obra.",
  nota_custos: `Material e mão de obra inclusos em todos os serviços. Andaime, betoneira, ferramentas e insumos auxiliares ficam por conta da RD. Reboco e pintura do muro não estão incluídos. Pagamento: 70% no início, ${moeda(ENTRADA)}, e o saldo de ${moeda(SALDO)} na entrega.`,
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Muro · Mais alto e amarrado",
    texto: `O muro dos fundos, hoje com 2,13 m, sobe até 3,50 m nos ${num(MURO_C)} m de extensão. A alvenaria nova é fechada no topo por uma cinta de concreto armado, que amarra tudo e impede que a parte nova trabalhe solta sobre a antiga.`,
  },
  {
    tipo: "projeto",
    titulo: "Fundos · Piso que escoa a chuva",
    texto:
      "A brita sai, o ralo e a tubulação de água pluvial são instalados primeiro, e o contrapiso de concreto armado vem por cima, com caimento para o ralo. A água da chuva deixa de empoçar.",
  },
  {
    tipo: "projeto",
    titulo: "Cobertura · Telha ecológica térmica",
    texto: `${num(COBERTURA)} m² de cobertura em telha ecológica aluminizada, feita de material reciclado, que reflete o calor e deixa a área de baixo mais fresca que a telha comum.`,
  },
  {
    tipo: "projeto",
    titulo: "Frente · Piso de concreto inteiro",
    texto: `Sai a brita e o trilho de concreto onde o carro passava, e os ${num(FRENTE)} m² da frente recebem piso de concreto armado com malha POP, nivelado de ponta a ponta.`,
  },
  {
    tipo: "observacao",
    titulo: "Material e equipamentos por conta da RD",
    texto:
      "O valor inclui todo o material — cimento, areia, brita, aço, malha, tijolo, telhas, estrutura, ralo e tubos — e também andaime, betoneira e ferramentas.",
  },
  {
    tipo: "observacao",
    titulo: "O que não está incluído",
    texto: "Reboco e pintura do muro não fazem parte deste orçamento.",
  },
  {
    tipo: "etapa",
    titulo: "Aprovação e programação",
    texto: "Você aprova a proposta, paga a entrada e combinamos a data de início.",
  },
  {
    tipo: "etapa",
    titulo: "Execução",
    texto: "Retiradas e demolição, drenagem, muro e cinta, pisos de concreto e cobertura, conforme o cronograma.",
  },
  {
    tipo: "etapa",
    titulo: "Entrega",
    texto: "Limpeza final, vistoria com você e pagamento do saldo.",
  },
];

type Semana = {
  semana: number;
  titulo: string;
  fisico: string[];
  financeiro: number | null;
  marco: string | null;
  critico: boolean;
};

const CRONOGRAMA: Semana[] = [
  {
    semana: 1,
    titulo: "Retiradas, drenagem e início do muro",
    fisico: [
      "Retirada da brita dos fundos e da frente",
      "Demolição parcial do trilho de concreto e descarte em caçamba",
      "Ralo e tubulação de água pluvial nos fundos",
      "Início da alvenaria do muro",
    ],
    financeiro: ENTRADA,
    marco: "Entrada de 70%, na mobilização",
    critico: true,
  },
  {
    semana: 2,
    titulo: "Muro e contrapiso dos fundos",
    fisico: [
      "Alvenaria do muro até 3,50 m",
      "Cinta de amarração no topo do muro",
      "Contrapiso de concreto dos fundos, com caimento para o ralo",
    ],
    financeiro: null,
    marco: null,
    critico: true,
  },
  {
    semana: 3,
    titulo: "Piso da frente",
    fisico: [
      `Piso de concreto armado da frente (${num(FRENTE)} m²), concretado em panos`,
      "Estrutura de apoio da cobertura",
    ],
    financeiro: null,
    marco: null,
    critico: true,
  },
  {
    semana: 4,
    titulo: "Cobertura e entrega",
    fisico: [
      "Telhas ecológicas e fixação da cobertura",
      "Cura dos pisos e retirada das fôrmas",
      "Limpeza final e vistoria com você",
    ],
    financeiro: SALDO,
    marco: "Saldo de 30%, na entrega",
    critico: false,
  },
];

const NORMAS = [
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: organização do canteiro, ensacamento e destinação regular da brita retirada e do entulho em caçamba licenciada.",
  "ABNT NBR 6118 — Projeto de estruturas de concreto: armadura, cobrimento e detalhamento da cinta de amarração e dos pisos armados.",
  "ABNT NBR 14931 — Execução de estruturas de concreto: fôrmas, concretagem, juntas, cura e desforma.",
  "ABNT NBR 10844 — Instalações prediais de águas pluviais: ralo, tubulação e caimento do piso para o escoamento.",
];

async function main() {
  console.log(`\n${TOKEN}: muro ${num(MURO_AREA)} m², fundos ${num(FUNDOS)} m², cobertura ${num(COBERTURA)} m², frente ${num(FRENTE)} m²`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(6)} ${i.unidade.padEnd(8)} × ${moeda(i.valor).padStart(11)} = ${moeda(r2(i.quantidade * i.valor)).padStart(12)}  ${i.descricao.slice(0, 48)}…`);
  }
  console.log(`  serviços ${moeda(SOMA_SERVICOS)} + 20% ${moeda(EQUIPAMENTOS)} = ${moeda(TOTAL)}`);
  console.log(`  pagamento ${moeda(ENTRADA)} + ${moeda(SALDO)}`);
  const fin = r2(CRONOGRAMA.reduce((s, c) => s + (c.financeiro ?? 0), 0));
  if (Math.abs(fin - TOTAL) > 0.01) throw new Error(`cronograma ${fin} ≠ ${TOTAL}`);

  if (!GRAVAR) {
    console.log("\nNada gravado. Rode com --gravar.");
    return;
  }

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", TOKEN).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(CABECALHO).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas", "orc_cronograma"] as const) {
      await sb.from(t).delete().eq("orcamento_id", id);
    }
  } else {
    const { data, error } = await sb
      .from("orc_orcamentos")
      .insert({ org_id: ORG, token: TOKEN, ...CABECALHO })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    id = data.id;
  }

  const e1 = await sb.from("orc_itens").insert(
    ITENS.map((i, n) => ({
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
    SECOES.map((s, n) => ({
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
    .insert(NORMAS.map((texto, n) => ({ orcamento_id: id, position: n + 1, texto })));
  if (e3.error) throw new Error(`normas: ${e3.error.message}`);

  const e4 = await sb.from("orc_cronograma").insert(
    CRONOGRAMA.map((c) => ({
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

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - TOTAL) > 0.01) throw new Error(`soma ${noBanco} ≠ ${TOTAL}`);
  console.log(`\n  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
