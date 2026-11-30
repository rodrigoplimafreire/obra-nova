/**
 * Sr. José Bento, JB Churrascaria e Pizzaria: troca da pia de inox da
 * cozinha, com tubulação nova, demolição de duas muretas e reposição de
 * cerâmica. Material e mão de obra.
 *
 * Segue o que o Reginato fixou em novembro: 20% de BDI dentro dos preços
 * (Degas, 19/11), 70% no início e o saldo na entrega (Gleison e Rony).
 *
 * **Nenhum preço veio junto.** Os valores abaixo são o custo, estimativa da
 * RD sobre a tabela de mão de obra e os orçamentos anteriores — a pia
 * remanejada da capela da Shalom saiu a R$ 880,00 com material. A pia nova de
 * inox de 2,00 m, com cuba, é o item que mais pesa e o mais incerto: o preço
 * depende do modelo que o cliente escolher.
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
const TOKEN = "jose-bento";

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const G1 = "1 · Retiradas e demolição";
const G2 = "2 · Pia nova e instalações";
const G3 = "3 · Acabamento e entrega";

type Item = {
  grupo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor: number;
  observacao?: string;
};

/** Custo; o documento leva custo × 1,20. */
const CUSTO: Item[] = [
  {
    grupo: G1,
    descricao: "Retirada da pia de inox existente de 1,00 m, com desligamento da água e do esgoto",
    quantidade: 1,
    unidade: "un",
    valor: 150,
  },
  {
    grupo: G1,
    descricao: "Demolição de duas muretas de alvenaria de 1,00 m de altura por 30 cm, com retirada do entulho",
    quantidade: 2,
    unidade: "mureta",
    valor: 150,
  },
  {
    grupo: G2,
    descricao:
      "Tubulação nova de água e de esgoto para a pia, com tubos, conexões e registro, abertura e recomposição dos trechos de parede e piso",
    quantidade: 1,
    unidade: "conj",
    valor: 750,
  },
  {
    grupo: G2,
    descricao:
      "Fornecimento e instalação de pia de inox de 1,80 a 2,00 m, com cuba, torneira, válvula, sifão e ligação à água e ao esgoto",
    quantidade: 1,
    unidade: "un",
    valor: 2600,
    // Torneira incluída no mesmo valor, a pedido do Reginato em 20/11/2026.
    observacao: "Pia de inox e torneira incluídas. O valor final depende do modelo escolhido.",
  },
  {
    grupo: G3,
    descricao: "Reposição de peças de cerâmica, com argamassa colante e rejunte",
    quantidade: 4,
    unidade: "peça",
    valor: 60,
    observacao: "Peças compatíveis com o piso existente, conforme disponibilidade.",
  },
  {
    grupo: G3,
    descricao: "Limpeza final e retirada do entulho",
    quantidade: 1,
    unidade: "serv",
    valor: 150,
  },
];

const BDI = 1.2;
const CUSTO_TOTAL = r2(CUSTO.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ITENS: Item[] = CUSTO.map((i) => ({ ...i, valor: r2(i.valor * BDI) }));
const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ENTRADA = r2(TOTAL * 0.7);
const SALDO = r2(TOTAL - ENTRADA);

const CABECALHO = {
  cliente_nome: "Sr. José Bento · JB Churrascaria e Pizzaria",
  endereco: "Avenida Dr. Silas Munguba, Fortaleza/CE",
  objeto: "Troca da pia de inox da cozinha",
  senha: "JoseBento2026",
  validade_dias: 20,
  valor_fechado: null,
  prazo: "3 dias úteis",
  entrada_percentual: 70,
  parcelas: 2,
  pagamento: `70% no início (${moeda(ENTRADA)}) e o saldo de ${moeda(SALDO)} na entrega`,
  marca: "rd",
  apresentacao:
    "Troca da pia de inox da cozinha: retirada da pia atual de 1,00 m, demolição de duas muretas de alvenaria, tubulação nova de água e esgoto e instalação de uma pia de inox de 1,80 a 2,00 m, com reposição das cerâmicas danificadas. Material e mão de obra inclusos.",
  intro_custos:
    "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores incluem material e mão de obra.",
  nota_custos: `Material e mão de obra inclusos, com a pia de inox e a torneira. Ferramentas e insumos auxiliares ficam por conta da RD e já estão nos preços. Pagamento: 70% no início, ${moeda(ENTRADA)}, e o saldo de ${moeda(SALDO)} na entrega.`,
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Espaço · Abrir lugar para a pia maior",
    texto:
      "A pia atual, de 1,00 m, sai junto com as duas muretas de alvenaria, abrindo espaço para uma pia de inox de 1,80 a 2,00 m.",
  },
  {
    tipo: "projeto",
    titulo: "Instalações · Tubulação nova",
    texto:
      "A água e o esgoto são refeitos até o ponto da pia nova, com tubulação nova, e a parede e o piso abertos são recompostos. O esgoto de cozinha comercial recebe gordura: tubulação nova evita entupimento logo depois da troca.",
  },
  {
    tipo: "projeto",
    titulo: "Acabamento · Piso recomposto",
    texto: "As peças de cerâmica danificadas são trocadas, com argamassa colante e rejunte, e a área é entregue limpa.",
  },
  {
    tipo: "observacao",
    titulo: "Sem parar a cozinha",
    texto:
      "Os serviços são programados com a gerência para o horário em que a cozinha não está atendendo, para a churrascaria não interromper o funcionamento.",
  },
  {
    tipo: "observacao",
    titulo: "Pia de inox e torneira incluídas",
    texto:
      "O valor inclui uma pia de inox de 1,80 a 2,00 m, com cuba, torneira, válvula e sifão. Se o cliente preferir outro modelo ou outra medida, o valor é ajustado.",
  },
  {
    tipo: "etapa",
    titulo: "Aprovação e programação",
    texto: "Você aprova a proposta, paga a entrada e combinamos o horário com a gerência.",
  },
  {
    tipo: "etapa",
    titulo: "Execução",
    texto: "Retirada da pia, demolição das muretas, tubulação nova, pia nova e reposição da cerâmica.",
  },
  {
    tipo: "etapa",
    titulo: "Entrega",
    texto: "Teste de vazamento, limpeza, vistoria com você e pagamento do saldo.",
  },
];

const NORMAS = [
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: proteção da área de trabalho, ensacamento e destinação regular do entulho.",
  "ABNT NBR 5626 / NBR 8160 — Instalações hidrossanitárias: tubulação de água e esgoto da pia, com teste de vazamento antes do fechamento.",
];

async function main() {
  console.log(`\n${TOKEN}`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(4)} ${i.unidade.padEnd(7)} × ${moeda(i.valor).padStart(11)} = ${moeda(r2(i.quantidade * i.valor)).padStart(11)}  ${i.descricao.slice(0, 50)}…`);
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
