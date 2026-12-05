/**
 * Casa nº 2284: meio muro na frente e nas laterais, portão e piso de
 * concreto no quintal. Material e mão de obra.
 *
 * O pedido veio com duas fotos e sem nome nem endereço do cliente: a casa é
 * identificada pelo número da fachada até o Reginato passar os dados.
 *
 * **As medidas e como foram lidas.** Frente de 6,00 m, de muro a muro das
 * vizinhas, e 4,00 m do muro da frente até a casa, que é o comprimento de
 * cada lateral. Com um portão de veículo de 3,00 m na frente, o meio muro tem
 * 3,00 + 4,00 + 4,00 = 11,00 m, com 1,00 m de altura. O quintal: a última
 * linha diz "5 de largura e 5 de profundidade", 25,00 m², com a brita da foto
 * saindo para entrar piso de concreto.
 *
 * Segue o padrão de novembro: piso de concreto a R$ 137,00/m² com brita
 * (R$ 131,00 do Reginato mais a brita, como no Rony), cimento a R$ 50,00, 20%
 * de BDI dentro dos preços e 70% no início com o saldo na entrega. Os demais
 * valores são estimativa da RD: alvenaria a R$ 128,00/m² e reboco a
 * R$ 62,50/m² como no Rony e no Gleison, pintura externa a R$ 41,00/m² com
 * tinta.
 *
 * Rodar com `--gravar`.
 */

import { readFileSync, existsSync } from "node:fs";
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
const TOKEN = "casa-2284";
const BDI = 1.2;
const BUCKET = "propostas";
const FOTOS_DIR =
  "C:/Users/User/AppData/Local/Temp/claude/e68cab857fd95541/bbce08c5-5543-484a-b3a5-898aad69f57f/images";

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PORTAO = 3;
const MURO = r2(6 - PORTAO + 4 + 4);
const ALTURA = 1;
const MURO_AREA = r2(MURO * ALTURA);
const REBOCO = r2(MURO_AREA * 2);
const QUINTAL = r2(5 * 5);

const G1 = "1 · Meio muro";
const G2 = "2 · Portão";
const G3 = "3 · Piso do quintal";
const G4 = "4 · Entrega";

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
    grupo: G1,
    descricao: "Escavação e fundação corrida do muro, em concreto, na frente e nas duas laterais",
    quantidade: MURO,
    unidade: "m",
    custo: 120,
    observacao: "Frente de 3,00 m (6,00 m menos o portão) e duas laterais de 4,00 m.",
  },
  {
    grupo: G1,
    descricao: "Pilaretes de concreto armado ao longo do muro, nas pontas e a cada 2,50 m",
    quantidade: 7,
    unidade: "un",
    custo: 220,
  },
  {
    grupo: G1,
    descricao: "Alvenaria do meio muro com 1,00 m de altura",
    quantidade: MURO_AREA,
    unidade: "m²",
    custo: 128,
  },
  {
    grupo: G1,
    descricao: "Cinta de amarração de concreto armado no topo do muro",
    quantidade: MURO,
    unidade: "m",
    custo: 120,
  },
  {
    grupo: G1,
    descricao: "Chapisco e reboco do muro, nas duas faces",
    quantidade: REBOCO,
    unidade: "m²",
    custo: 62.5,
  },
  {
    grupo: G1,
    descricao: "Pintura do muro com tinta acrílica, nas duas faces",
    quantidade: REBOCO,
    unidade: "m²",
    custo: 41,
  },
  {
    grupo: G2,
    descricao: "Fornecimento e instalação de portão metálico de veículo, de 3,00 × 1,20 m, com pintura e fechadura",
    quantidade: 1,
    unidade: "un",
    custo: 2300,
    observacao: "Modelo e tipo de abertura a definir com o cliente: de abrir ou de correr.",
  },
  {
    grupo: G3,
    descricao: "Retirada da brita existente no quintal",
    quantidade: QUINTAL,
    unidade: "m²",
    custo: 12,
  },
  {
    grupo: G3,
    descricao: "Piso de concreto armado com malha POP 15 × 15, sarrafeado e com caimento para o ralo (5,00 × 5,00 m)",
    quantidade: QUINTAL,
    unidade: "m²",
    custo: 137,
  },
  {
    grupo: G4,
    descricao: "Retirada do entulho e da brita, e limpeza final",
    quantidade: 1,
    unidade: "serv",
    custo: 300,
  },
];

const ITENS = CUSTO.map((i) => ({ ...i, valor: r2(i.custo * BDI) }));
const CUSTO_TOTAL = r2(CUSTO.reduce((s, i) => s + r2(i.quantidade * i.custo), 0));
const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ENTRADA = r2(TOTAL * 0.7);
const SALDO = r2(TOTAL - ENTRADA);

const CABECALHO = {
  cliente_nome: "Casa nº 2284",
  endereco: null,
  objeto: "Meio muro com portão e piso do quintal",
  senha: "Casa2026",
  validade_dias: 20,
  valor_fechado: null,
  prazo: "3 semanas · 15 dias úteis (21 dias corridos)",
  entrada_percentual: 70,
  parcelas: 2,
  pagamento: `70% no início (${moeda(ENTRADA)}) e o saldo de ${moeda(SALDO)} na entrega`,
  marca: "rd",
  apresentacao:
    "Fechamento da frente da casa com meio muro de 1,00 m de altura na frente e nas duas laterais, com fundação, pilaretes, cinta, reboco e pintura, e portão metálico de 3,00 m para o carro; e piso de concreto no quintal de 5,00 × 5,00 m, no lugar da brita. Material e mão de obra inclusos.",
  intro_custos:
    "Os serviços estão item a item, na ordem de execução, com quantidade e preço de cada um. Os valores incluem material e mão de obra.",
  nota_custos: `Material e mão de obra inclusos, com o portão. Ferramentas, betoneira e insumos auxiliares ficam por conta da RD e já estão nos preços. Pagamento: 70% no início, ${moeda(ENTRADA)}, e o saldo de ${moeda(SALDO)} na entrega.`,
  midias_titulo: "A situação hoje",
  midias_texto: "A frente da casa, onde entram o meio muro e o portão, e o quintal, onde a brita dá lugar ao piso de concreto.",
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Muro · Meio muro firme",
    texto:
      "O meio muro, de 1,00 m de altura, corre pela frente e pelas duas laterais, sobre fundação de concreto, com pilaretes a cada 2,50 m e cinta de amarração no topo. Recebe chapisco, reboco e pintura nas duas faces.",
  },
  {
    tipo: "projeto",
    titulo: "Portão · Entrada do carro",
    texto: "Um portão metálico de 3,00 m de largura fecha a entrada de veículo, pintado e com fechadura.",
  },
  {
    tipo: "projeto",
    titulo: "Quintal · Piso de concreto",
    texto:
      "A brita do quintal sai, e os 25,00 m² recebem piso de concreto armado com malha POP, com caimento para o ralo existente, para a água da chuva não empoçar.",
  },
  {
    tipo: "observacao",
    titulo: "Medidas consideradas",
    texto:
      "Frente de 6,00 m entre os muros das vizinhas, com 3,00 m de portão, e laterais de 4,00 m até a casa: 11,00 m de muro. Quintal de 5,00 × 5,00 m. A medição em obra confirma antes do início.",
  },
  {
    tipo: "observacao",
    titulo: "Portão a escolher",
    texto: "O valor considera um portão metálico simples de 3,00 × 1,20 m. Modelo, desenho e tipo de abertura são definidos com você, e o valor é ajustado se mudar.",
  },
  { tipo: "etapa", titulo: "Aprovação e programação", texto: "Você aprova a proposta, paga a entrada e combinamos a data de início e o modelo do portão." },
  { tipo: "etapa", titulo: "Execução", texto: "Fundação, pilaretes e muro, reboco e pintura, piso do quintal e instalação do portão." },
  { tipo: "etapa", titulo: "Entrega", texto: "Limpeza, vistoria com você e pagamento do saldo." },
];

const NORMAS = [
  "ABNT NBR 16280 / NBR 5674 — Reforma em edificações: proteção das áreas contíguas e destinação regular do entulho e da brita retirada.",
  "ABNT NBR 6118 / NBR 14931 — Estruturas de concreto: fundação, pilaretes, cinta e piso armado, com fôrmas, concretagem e cura.",
  "ABNT NBR 13245 — Execução de pinturas em edificações: preparo da superfície e aplicação das demãos.",
];

const FOTOS = [
  { arquivo: "3.png", legenda: "A frente da casa: meio muro na frente e nas laterais, com o portão" },
  { arquivo: "4.png", legenda: "O quintal: a brita dá lugar ao piso de concreto" },
];

async function main() {
  for (const f of FOTOS) if (!existsSync(`${FOTOS_DIR}/${f.arquivo}`)) throw new Error(`não achei ${f.arquivo}`);
  console.log(`\n${TOKEN}: muro ${MURO} m × ${ALTURA} m, reboco ${REBOCO} m², quintal ${QUINTAL} m²`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(5)} ${i.unidade.padEnd(5)} × ${moeda(i.valor).padStart(11)} = ${moeda(r2(i.quantidade * i.valor)).padStart(11)}  ${i.descricao.slice(0, 48)}…`);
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
    for (const t of ["orc_itens", "orc_secoes", "orc_normas", "orc_midias"] as const) {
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

  for (const [n, f] of FOTOS.entries()) {
    const destino = `${id}/situacao-${String(n + 1).padStart(2, "0")}.png`;
    const up = await sb.storage.from(BUCKET).upload(destino, readFileSync(`${FOTOS_DIR}/${f.arquivo}`), {
      contentType: "image/png",
      upsert: true,
    });
    if (up.error) throw new Error(`${f.arquivo}: ${up.error.message}`);
    const e4 = await sb.from("orc_midias").insert({ orcamento_id: id, tipo: "foto", storage_path: destino, legenda: f.legenda, position: n + 1 });
    if (e4.error) throw new Error(`mídia: ${e4.error.message}`);
  }

  const { data: g } = await sb.from("orc_itens").select("total").eq("orcamento_id", id);
  const noBanco = r2((g ?? []).reduce((s, l) => s + Number(l.total ?? 0), 0));
  if (Math.abs(noBanco - TOTAL) > 0.01) throw new Error(`soma ${noBanco} ≠ ${TOTAL}`);
  console.log(`\n  gravado · soma no banco ${moeda(noBanco)} ✓`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
