/**
 * Pintura do apartamento 302, Rua Pedro Felipe Barbosa Borges, 1115, Cocó.
 *
 * Paredes: 29 trechos somando 97,16 m de parede, com 2,70 m de pé-direito,
 * 262,33 m² — o levantamento traz "3,194,86" sem o sinal entre os números, e
 * foi lido como 3,19 + 4,86. Forro: 93,77 m². Massa corrida só no quarto 3, a
 * suíte: 14,41 × 2,70 m. Portas: 5 forramentos de porta de banheiro e 3 portas
 * completas.
 *
 * O pedido não diz nome do cliente nem se a tinta entra. Segue o padrão do
 * roteiro: material e mão de obra, com 20% de BDI nos preços e 70% no início.
 * Preços de custo pela tabela da RD e pelos orçamentos anteriores (pintura
 * interna R$ 31,00/m², forro R$ 36,00/m², massa R$ 33,00/m²).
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
const TOKEN = "pintura-302-coco";
const BDI = 1.2;

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TRECHOS = [
  6.3, 5.86, 3.63, 2.76, 8.03, 2.24, 2.54, 2.53, 2.53, 1.98, 1.98, 2.85, 3.71, 2.98, 3.71,
  2.98, 3.17, 3.17, 2.61, 2.61, 1.14, 3.83, 3.19, 4.86, 2.43, 3.72, 3.72, 3.05, 3.05,
];
const PE_DIREITO = 2.7;
const CORRIDO = r2(TRECHOS.reduce((a, b) => a + b, 0));
const PAREDES = r2(CORRIDO * PE_DIREITO);
const FORRO = 93.77;
const MASSA = r2(14.41 * PE_DIREITO);

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  custo: number;
  observacao?: string;
};

const CUSTO: Item[] = [
  {
    grupo: "1 · Preparação",
    descricao: "Proteção do piso, das esquadrias e dos móveis com lona e fita, e retirada ao fim",
    quantidade: 1,
    unidade: "serv",
    custo: 400,
  },
  {
    grupo: "2 · Paredes",
    descricao: `Pintura das paredes com tinta acrílica, duas demãos, com lixamento e correção de pequenas falhas (${num(CORRIDO)} m de parede × 2,70 m)`,
    quantidade: PAREDES,
    unidade: "m²",
    custo: 31,
  },
  {
    grupo: "2 · Paredes",
    descricao: "Quarto 3 (suíte): aplicação de massa corrida nas paredes, com lixamento, antes da pintura (14,41 × 2,70 m)",
    quantidade: MASSA,
    unidade: "m²",
    custo: 33,
  },
  {
    grupo: "3 · Forro",
    descricao: "Pintura do forro, duas demãos",
    quantidade: FORRO,
    unidade: "m²",
    custo: 36,
  },
  {
    grupo: "4 · Portas",
    descricao: "Pintura do forramento (batente e guarnição) das portas dos banheiros",
    quantidade: 5,
    unidade: "un",
    custo: 120,
  },
  {
    grupo: "4 · Portas",
    descricao: "Pintura completa de porta: folha, batente e guarnição, nas duas faces",
    quantidade: 3,
    unidade: "un",
    custo: 300,
  },
];

const ITENS = CUSTO.map((i) => ({ ...i, valor: r2(i.custo * BDI) }));
const CUSTO_TOTAL = r2(CUSTO.reduce((s, i) => s + r2(i.quantidade * i.custo), 0));
const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ENTRADA = r2(TOTAL * 0.7);
const SALDO = r2(TOTAL - ENTRADA);

const CABECALHO = {
  cliente_nome: "Apartamento 302",
  endereco: "Rua Pedro Felipe Barbosa Borges, 1115, apto 302, Cocó, Fortaleza/CE",
  objeto: "Pintura do apartamento",
  senha: "Pintura2026",
  validade_dias: 20,
  valor_fechado: null,
  prazo: "2 semanas · 10 dias úteis (14 dias corridos)",
  entrada_percentual: 70,
  parcelas: 2,
  pagamento: `70% no início (${moeda(ENTRADA)}) e o saldo de ${moeda(SALDO)} na entrega`,
  marca: "rd",
  apresentacao: `Pintura completa do apartamento: ${num(PAREDES)} m² de paredes, ${num(FORRO)} m² de forro, massa corrida nas paredes da suíte e pintura das portas — cinco forramentos de porta de banheiro e três portas completas. Material e mão de obra inclusos.`,
  intro_custos:
    "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores incluem material e mão de obra.",
  nota_custos: `Material e mão de obra inclusos: tintas, massa, lixas, fita e lona de proteção. Pagamento: 70% no início, ${moeda(ENTRADA)}, e o saldo de ${moeda(SALDO)} na entrega.`,
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Proteção · O apartamento coberto antes da tinta",
    texto: "Piso, esquadrias e móveis são cobertos com lona e fita antes de qualquer lixa ou rolo, e descobertos só na limpeza final.",
  },
  {
    tipo: "projeto",
    titulo: "Paredes e forro · Duas demãos",
    texto: `As paredes são lixadas, têm as pequenas falhas corrigidas e recebem duas demãos de tinta acrílica. Na suíte, as paredes recebem massa corrida antes. O forro, ${num(FORRO)} m², também em duas demãos.`,
  },
  {
    tipo: "projeto",
    titulo: "Portas · Forramentos e portas completas",
    texto: "Os forramentos das cinco portas de banheiro são pintados, e três portas recebem pintura completa: folha, batente e guarnição, nas duas faces.",
  },
  {
    tipo: "observacao",
    titulo: "Cor e acabamento",
    texto: "A cor e o acabamento da tinta (fosco, acetinado ou semibrilho) são escolhidos com você antes da compra. O valor considera tinta acrílica de boa linha.",
  },
  { tipo: "etapa", titulo: "Aprovação e escolha das cores", texto: "Você aprova a proposta, paga a entrada e escolhemos as cores." },
  { tipo: "etapa", titulo: "Execução", texto: "Proteção, massa da suíte, forro, paredes e portas, ambiente por ambiente." },
  { tipo: "etapa", titulo: "Entrega", texto: "Limpeza, vistoria com você e pagamento do saldo." },
];

const NORMAS = [
  "ABNT NBR 16280 — Reforma em edificações: plano de reforma comunicado ao condomínio e proteção das áreas comuns.",
  "ABNT NBR 13245 — Execução de pinturas em edificações: preparo da superfície e aplicação das demãos.",
];

async function main() {
  console.log(`\n${TOKEN}: ${TRECHOS.length} trechos, ${num(CORRIDO)} m, paredes ${num(PAREDES)} m², forro ${num(FORRO)} m², massa ${num(MASSA)} m²`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(7)} ${i.unidade.padEnd(5)} × ${moeda(i.valor).padStart(10)} = ${moeda(r2(i.quantidade * i.valor)).padStart(12)}  ${i.descricao.slice(0, 46)}…`);
  }
  console.log(`  custo ${moeda(CUSTO_TOTAL)} × 1,20 = ${moeda(TOTAL)} · ${moeda(ENTRADA)} + ${moeda(SALDO)}`);
  if (!GRAVAR) {
    console.log("\nNada gravado. Rode com --gravar.");
    return;
  }

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", TOKEN).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(CABECALHO).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas"] as const) {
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
    SECOES.map((s, n) => ({ orcamento_id: id, tipo: s.tipo, position: n + 1, titulo: s.titulo, texto: s.texto, origem: "humano" as const })),
  );
  if (e2.error) throw new Error(`seções: ${e2.error.message}`);
  const e3 = await sb.from("orc_normas").insert(NORMAS.map((texto, n) => ({ orcamento_id: id, position: n + 1, texto })));
  if (e3.error) throw new Error(`normas: ${e3.error.message}`);

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - TOTAL) > 0.01) throw new Error(`soma ${noBanco} ≠ ${TOTAL}`);
  console.log(`\n  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
