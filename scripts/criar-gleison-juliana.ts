/**
 * Sr. Gleison e Sra. Juliana: contrapiso, reboco da fachada, pilar, boneca
 * da porta e platibanda.
 *
 * **Só mão de obra**, a pedido do Reginato em 02/12/2026 (antes era
 * material e mão de obra, menos brita e tijolo). Os 20% de andaime e
 * betoneira continuam, calculados sobre a mão de obra.
 * A RD informa as quantidades: cerca de 1 m³ de brita para o contrapiso e o
 * pilar, e uns 35 tijolos para a boneca e a platibanda.
 *
 * **Nenhum preço veio junto.** Mão de obra pela tabela da RD (2025 + 10%) e
 * pelo histórico; material com o cimento a R$ 50,00 o saco, referência do
 * Reginato, e cotação de mercado para o resto:
 *
 * - contrapiso com malha POP 15×15: ~7 cm em 16,40 m², 8 sacos de cimento,
 *   areia, três painéis de malha e R$ 35,00/m² de mão de obra — R$ 80,00/m²;
 * - chapisco e reboco: R$ 5,50 + R$ 44,00 da tabela, mais ~R$ 13,00/m² de
 *   cimento, areia e aditivo — R$ 62,50/m²;
 * - pilar de 1,86 m levado a 3,00 m: 1,14 m novo, ancorado no existente.
 *
 * A retirada da terra e do entulho entra numa linha própria: o item 1 tira
 * terra, e ela tem de ir para algum lugar.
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
const TOKEN = "gleison-juliana";

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PISO = r2(4 * 4.1);
const FACHADA = r2(4.1 * 4);

const G1 = "1 · Contrapiso";
const G2 = "2 · Fachada";
const G3 = "3 · Pilar, porta e platibanda";
const G4 = "4 · Entrega";

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor: number;
  observacao?: string;
};

/*
 * O piso a R$ 131,00/m² com material e mão de obra, preço do Reginato em
 * 13/11/2026, sem a brita. É o item 1 inteiro do levantamento — a retirada da
 * terra e o contrapiso —, por isso as duas linhas viraram uma.
 */
const ITENS_SERVICO: Item[] = [
  {
    grupo: G1,
    descricao:
      "Piso de concreto armado com malha POP 15 × 15, sarrafeado e nivelado, com retirada parcial de terra e regularização do solo, deixando o nível 5 cm abaixo do piso acabado (4,00 × 4,10 m)",
    quantidade: PISO,
    unidade: "m²",
    valor: 50,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G2,
    descricao: "Chapisco e reboco da parede da fachada (4,10 × 4,00 m)",
    quantidade: FACHADA,
    unidade: "m²",
    valor: 49.5,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G3,
    descricao:
      "Complemento de pilar: de 1,86 m para 3,00 m de altura, com ancoragem da armadura no trecho existente, fôrma e concretagem",
    quantidade: 1,
    unidade: "pilar",
    valor: 300,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G3,
    descricao:
      "Boneca da porta de 10 × 210 cm, fixada no pilar existente com vergalhão chumbado, e rebocada",
    quantidade: 1,
    unidade: "un",
    valor: 180,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G3,
    descricao: "Platibanda da fachada em alvenaria, no trecho que recebe o reboco",
    quantidade: 1,
    unidade: "m²",
    valor: 100,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G4,
    descricao: "Retirada da terra removida e do entulho, e limpeza final",
    quantidade: 1,
    unidade: "serv",
    valor: 300,
  },
];

/*
 * Os 20% do Reginato, 13/11/2026: andaime, betoneira e insumos auxiliares
 * ficam por conta da RD, numa linha só e sem discriminar — foi o pedido.
 * Calculados sobre a soma dos serviços.
 */
const PERCENTUAL_EQUIPAMENTOS = 0.2;
const SERVICOS = r2(ITENS_SERVICO.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const EQUIPAMENTOS = r2(SERVICOS * PERCENTUAL_EQUIPAMENTOS);

const ITENS: Item[] = [
  ...ITENS_SERVICO,
  {
    grupo: "5 · Equipamentos",
    descricao:
      "Andaime, betoneira e ferramentas da obra, por conta da RD",
    quantidade: 1,
    unidade: "vb",
    valor: EQUIPAMENTOS,
  },
];

const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));

const CABECALHO = {
  cliente_nome: "Sr. Gleison e Sra. Juliana",
  endereco: null,
  objeto: "Contrapiso, reboco da fachada, pilar, boneca e platibanda",
  senha: "Gleison2026",
  validade_dias: 20,
  valor_fechado: null,
  // Prazo e pagamento do Reginato, 13/11/2026: oito dias, que ele acha que
  // podem ser menos, e 70% no início com o saldo na entrega.
  prazo: "8 dias úteis",
  entrada_percentual: 70,
  parcelas: 2,
  pagamento: `70% no início (${moeda(r2(TOTAL * 0.7))}) e o saldo de ${moeda(r2(TOTAL - r2(TOTAL * 0.7)))} na entrega`,
  marca: "rd",
  apresentacao:
    "Contrapiso de concreto com malha POP numa área de 4,00 × 4,10 m, chapisco e reboco da fachada, complemento de um pilar até 3,00 m, boneca da porta e um trecho de platibanda. Somente mão de obra: o material é fornecido pela contratante.",
  intro_custos:
    "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores são de mão de obra.",
  nota_custos: `Somente mão de obra. Todo o material — cimento, areia, brita, aço, malha POP, tijolo, vergalhão e fôrma — é fornecido pela contratante, e a RD passa a lista com as quantidades antes do início. Andaime, betoneira e ferramentas ficam por conta da RD. Total de ${moeda(TOTAL)}.`,
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Piso · Contrapiso armado no nível certo",
    texto:
      "A terra é retirada até deixar o solo 5 cm abaixo do piso acabado, regularizada e compactada. Sobre ela vai o contrapiso de concreto com malha POP 15 × 15, que segura a retração e evita trinca.",
  },
  {
    tipo: "projeto",
    titulo: "Fachada · Chapisco e reboco",
    texto:
      "Os 16,40 m² da parede da fachada recebem chapisco, para a argamassa aderir, e reboco, junto com o trecho novo de platibanda.",
  },
  {
    tipo: "projeto",
    titulo: "Estrutura · Pilar completo e porta firme",
    texto:
      "O pilar existente, de 1,86 m, é completado até 3,00 m, com a armadura nova ancorada na antiga. A boneca da porta, de 10 × 210 cm, é amarrada ao pilar com vergalhão chumbado e depois rebocada.",
  },
  {
    tipo: "observacao",
    titulo: "Material por conta da contratante",
    texto:
      "O valor é só de mão de obra. Cimento, areia, brita, aço, malha POP, tijolo, vergalhão e fôrma são comprados pela contratante, com a lista de quantidades que a RD passa antes do início.",
  },
  {
    tipo: "etapa",
    titulo: "Aprovação e compra",
    texto: "Você aprova a proposta e recebe a lista do material a comprar.",
  },
  {
    tipo: "etapa",
    titulo: "Estrutura e contrapiso",
    texto: "Complemento do pilar, boneca da porta, platibanda e contrapiso com malha.",
  },
  {
    tipo: "etapa",
    titulo: "Reboco e entrega",
    texto: "Chapisco e reboco da fachada, retirada do entulho, limpeza e vistoria final com você.",
  },
];

const NORMAS = [
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: organização do canteiro, ensacamento e destinação regular do entulho e da terra retirada.",
  "ABNT NBR 6118 — Projeto de estruturas de concreto: ancoragem da armadura nova no pilar existente e cobrimento das armaduras.",
  "ABNT NBR 14931 — Execução de estruturas de concreto: fôrmas, concretagem e cura do pilar e do contrapiso armado.",
];

async function main() {
  console.log(`\n${TOKEN}: ${ITENS.length} itens · ${moeda(TOTAL)}`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(6)} ${i.unidade.padEnd(6)} × ${moeda(i.valor).padStart(10)} = ${moeda(r2(i.quantidade * i.valor)).padStart(11)}  ${i.descricao.slice(0, 50)}…`);
  }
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

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - TOTAL) > 0.01) throw new Error(`soma ${noBanco} ≠ ${TOTAL}`);
  console.log(`\n  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
