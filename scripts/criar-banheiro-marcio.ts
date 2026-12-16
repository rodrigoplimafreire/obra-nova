/**
 * Márcio — reforma de um banheiro. Pedido do Reginato em 16/12/2026, com um
 * vídeo do banheiro antes da demolição (sem fala; o áudio sai do arquivo). O
 * cliente entrega o banheiro demolido.
 *
 * Medidas: 2,00 × 1,15 m, pé-direito de 2,70 m.
 * - piso: 2,30 m²; perímetro: 6,30 m;
 * - complemento de chapisco e reboco: 7,40 m² (número dele);
 * - impermeabilização do piso e das paredes até 1,70 m: 2,30 + 6,30 × 1,70 =
 *   13,01 m²;
 * - revestimento das paredes até o teto, peças até 70 × 70 cm: 6,30 × 2,70 =
 *   17,01 m² (sem desconto da porta);
 * - forro de drywall RU: 2,30 m².
 *
 * Mesmo padrão do Otil, como ele pediu: preços da SEINFRA-CE 028 (mão de obra
 * e material separados, código na linha) e BDI de 30% no fim de cada tabela.
 *
 * Premissas (o relatório pede confirmação):
 * - material e mão de obra em tudo, inclusive louças padrão popular (bacia
 *   com caixa e lavatório com torneira de metal, SEINFRA);
 * - tubulação: um ponto de esgoto para o vaso, um para o lavatório, caixa
 *   sifonada do box, 8 m de água fria de 25 mm, registro do chuveiro e
 *   registro geral;
 * - porcelanato de referência SEINFRA (retificado natural); a peça escolhida
 *   pelo cliente pode mudar o valor do material;
 * - estimativas da RD, fora da tabela: forro de drywall RU (mão de obra
 *   R$ 33,00/m² pela base de mão de obra, material R$ 87,00/m², completando os
 *   R$ 120,00/m² praticados), acessórios (instalação R$ 275,00 pela base,
 *   material R$ 550,00) e limpeza final (R$ 200,00);
 * - o pedido não traz piso cerâmico nem pintura do forro;
 * - prazo de 15 dias úteis; 70% no início e 30% na entrega.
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
const TOKEN = "banheiro-marcio";
const BDI = 0.3;
const BUCKET = "propostas";
const VIDEO =
  "C:/Users/User/AppData/Local/Temp/claude/e68cab857fd95541/bbce08c5-5543-484a-b3a5-898aad69f57f/scratchpad/otil-estrutural/banheiro-sem-audio.mp4";

const r2 = (n: number) => Math.round(parseFloat((n * 100).toFixed(6))) / 100;
const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ref = (c: string) => `Referência SEINFRA-CE 028: ${c}.`;

const C = 2;
const L = 1.15;
const H = 2.7;
const PISO = r2(C * L);
const PERIMETRO = r2(2 * (C + L));
const IMPER = r2(PISO + PERIMETRO * 1.7);
const PAREDES = r2(PERIMETRO * H);
const REBOCO = 7.4;

type Linha = { grupo: string; descricao: string; quantidade: number; unidade: string; custo: number; observacao?: string };

const servicos: Linha[] = [
  { grupo: "1 · Reboco", descricao: "Chapisco das paredes, complemento", quantidade: REBOCO, unidade: "m²", custo: 5.72, observacao: ref("C0776") },
  { grupo: "1 · Reboco", descricao: "Reboco das paredes com argamassa de cimento e areia, traço 1:3, complemento", quantidade: REBOCO, unidade: "m²", custo: 28.27, observacao: ref("C3408") },
  { grupo: "2 · Hidrossanitária", descricao: "Ponto de esgoto do vaso sanitário, em PVC, com ventilação", quantidade: 1, unidade: "pt", custo: 192.49, observacao: ref("C4603") },
  { grupo: "2 · Hidrossanitária", descricao: "Ponto de esgoto do lavatório, em PVC", quantidade: 1, unidade: "pt", custo: 192.49, observacao: ref("C4602") },
  { grupo: "2 · Hidrossanitária", descricao: "Caixa sifonada do box, 150 × 185 × 75 mm", quantidade: 1, unidade: "un", custo: 23.64, observacao: ref("C4929") },
  { grupo: "2 · Hidrossanitária", descricao: "Tubulação de água fria em PVC soldável de 25 mm, com conexões, para chuveiro, lavatório e vaso", quantidade: 8, unidade: "m", custo: 18.91, observacao: ref("C2625") },
  { grupo: "2 · Hidrossanitária", descricao: "Registro de pressão do chuveiro, com canopla cromada", quantidade: 1, unidade: "un", custo: 28.84, observacao: ref("C2172") },
  { grupo: "2 · Hidrossanitária", descricao: "Registro de gaveta geral do banheiro, com canopla cromada", quantidade: 1, unidade: "un", custo: 28.84, observacao: ref("C2166") },
  { grupo: "3 · Contrapiso", descricao: `Contrapiso de regularização com argamassa de cimento e areia e impermeabilizante, 3 cm (${"2,00 × 1,15 m"})`, quantidade: PISO, unidade: "m²", custo: 17.86, observacao: ref("C2184") },
  { grupo: "4 · Impermeabilização", descricao: "Impermeabilização do piso e das paredes até 1,70 m com argamassa polimérica e tela de poliéster", quantidade: IMPER, unidade: "m²", custo: 11.31, observacao: ref("C4722") },
  { grupo: "5 · Revestimento", descricao: "Assentamento de porcelanato nas paredes, peças até 70 × 70 cm, do piso ao teto, com argamassa colante", quantidade: PAREDES, unidade: "m²", custo: 33.93, observacao: ref("C4447") },
  { grupo: "5 · Revestimento", descricao: "Rejunte das paredes, junta até 2 mm", quantidade: PAREDES, unidade: "m²", custo: 9.42, observacao: ref("C1123") },
  { grupo: "6 · Forro", descricao: "Forro de gesso drywall resistente à umidade (RU), com estrutura", quantidade: PISO, unidade: "m²", custo: 33 },
  { grupo: "7 · Louças e acessórios", descricao: "Instalação do vaso sanitário com caixa e tubo de ligação", quantidade: 1, unidade: "un", custo: 70.92, observacao: ref("C0350") },
  { grupo: "7 · Louças e acessórios", descricao: "Instalação do lavatório com torneira e acessórios", quantidade: 1, unidade: "un", custo: 130.02, observacao: ref("C3004") },
  { grupo: "7 · Louças e acessórios", descricao: "Instalação dos acessórios do banheiro (papeleira, toalheiro, saboneteira e cabide)", quantidade: 1, unidade: "kit", custo: 275 },
  { grupo: "8 · Entrega", descricao: "Limpeza final e retirada das sobras da obra", quantidade: 1, unidade: "serv", custo: 200 },
];

const materiais: Linha[] = [
  { grupo: "Reboco", descricao: "Argamassa do chapisco (SEINFRA C0776)", quantidade: REBOCO, unidade: "m²", custo: 2.24 },
  { grupo: "Reboco", descricao: "Argamassa de cimento e areia do reboco (SEINFRA C3408)", quantidade: REBOCO, unidade: "m²", custo: 16.23 },
  { grupo: "Hidrossanitária", descricao: "Tubos e conexões de esgoto do vaso (SEINFRA C4603)", quantidade: 1, unidade: "pt", custo: 92.2 },
  { grupo: "Hidrossanitária", descricao: "Tubos e conexões de esgoto do lavatório (SEINFRA C4602)", quantidade: 1, unidade: "pt", custo: 80.34 },
  { grupo: "Hidrossanitária", descricao: "Caixa sifonada com grelha branca (SEINFRA C4929)", quantidade: 1, unidade: "un", custo: 51.75 },
  { grupo: "Hidrossanitária", descricao: "Tubo de PVC soldável de 25 mm e conexões (SEINFRA C2625)", quantidade: 8, unidade: "m", custo: 7 },
  { grupo: "Hidrossanitária", descricao: "Registro de pressão com canopla cromada (SEINFRA C2172)", quantidade: 1, unidade: "un", custo: 79.56 },
  { grupo: "Hidrossanitária", descricao: "Registro de gaveta com canopla cromada (SEINFRA C2166)", quantidade: 1, unidade: "un", custo: 84.34 },
  { grupo: "Contrapiso e impermeabilização", descricao: "Argamassa com impermeabilizante do contrapiso (SEINFRA C2184)", quantidade: PISO, unidade: "m²", custo: 13.47 },
  { grupo: "Contrapiso e impermeabilização", descricao: "Argamassa polimérica, resina e tela de poliéster (SEINFRA C4722)", quantidade: IMPER, unidade: "m²", custo: 32.12 },
  { grupo: "Revestimento", descricao: "Porcelanato retificado até 70 × 70 cm e argamassa colante (SEINFRA C4447)", quantidade: PAREDES, unidade: "m²", custo: 109.97 },
  { grupo: "Revestimento", descricao: "Rejunte (SEINFRA C1123)", quantidade: PAREDES, unidade: "m²", custo: 1.11 },
  { grupo: "Forro", descricao: "Chapas de drywall RU, perfis, parafusos, fita e massa", quantidade: PISO, unidade: "m²", custo: 87 },
  { grupo: "Louças e acessórios", descricao: "Vaso sanitário de louça branca com caixa, assento e tubo de ligação (SEINFRA C0350)", quantidade: 1, unidade: "un", custo: 347.55 },
  { grupo: "Louças e acessórios", descricao: "Lavatório de louça branca sem coluna, com torneira de metal, sifão e válvula (SEINFRA C3004)", quantidade: 1, unidade: "un", custo: 184.24 },
  { grupo: "Louças e acessórios", descricao: "Kit de acessórios: papeleira, toalheiro, saboneteira e cabide", quantidade: 1, unidade: "kit", custo: 550 },
];

const secoes = [
  {
    tipo: "projeto",
    titulo: "Base · Reboco, tubulação e contrapiso",
    texto: "Com o banheiro entregue demolido, as paredes recebem o complemento de chapisco e reboco, a tubulação de água e de esgoto é refeita por inteiro, com caixa sifonada no box e registros novos, e o piso ganha contrapiso com caimento para o ralo.",
  },
  {
    tipo: "projeto",
    titulo: "Proteção · Impermeabilização",
    texto: "Piso e paredes até 1,70 m recebem argamassa polimérica com tela de poliéster, antes do revestimento. É ela que impede a água do banho de passar para as paredes e para o vizinho.",
  },
  {
    tipo: "projeto",
    titulo: "Acabamento · Revestimento, forro e louças",
    texto: "As paredes são revestidas do piso ao teto com peças de até 70 × 70 cm, o teto recebe forro de drywall resistente à umidade, e vaso, lavatório e acessórios são instalados.",
  },
  {
    tipo: "observacao",
    titulo: "Mão de obra e material separados",
    texto: "A tabela de serviços traz a mão de obra e a tabela de materiais, argamassas, tubos, revestimento, forro, louças e acessórios. Os preços seguem as composições da tabela SEINFRA-CE (versão 028) sempre que a tabela tem o serviço, com o código indicado na linha, e o BDI de 30%, com a nota fiscal, entra no fim de cada tabela.",
  },
  {
    tipo: "observacao",
    titulo: "Revestimento e louças",
    texto: "O material considera porcelanato retificado e louças brancas de padrão popular. Se o cliente escolher outra peça, ou comprar o revestimento e as louças por conta própria, o valor do material é ajustado por escrito antes da compra.",
  },
  {
    tipo: "observacao",
    titulo: "Banheiro demolido",
    texto: "O banheiro é entregue pelo cliente já demolido, sem revestimento, louças e tubulação antiga. Demolição e retirada desse entulho não estão no valor.",
  },
  { tipo: "etapa", titulo: "Aprovação", texto: "O cliente aprova a proposta, paga a entrada e confirmamos as peças de revestimento e as louças." },
  { tipo: "etapa", titulo: "Execução", texto: "Tubulação, reboco, contrapiso, impermeabilização com o teste de estanqueidade, revestimento, forro e louças." },
  { tipo: "etapa", titulo: "Entrega", texto: "Limpeza final, vistoria com o cliente e pagamento do saldo." },
] as const;

const normas = [
  "ABNT NBR 5626 — Instalação predial de água fria e quente: tubulação, registros e pontos de consumo.",
  "ABNT NBR 8160 — Sistemas prediais de esgoto sanitário: pontos de esgoto, caixa sifonada e ventilação.",
  "ABNT NBR 9575 / NBR 9574 — Impermeabilização: projeto e execução no piso e nas paredes da área molhada.",
  "ABNT NBR 13754 — Revestimento de paredes internas com placas cerâmicas e argamassa colante.",
  "ABNT NBR 7200 — Execução de revestimento de paredes de argamassa: chapisco e reboco.",
  "ABNT NBR 15758 — Sistemas construtivos em chapas de gesso para drywall: forro com chapa resistente à umidade.",
];

async function main() {
  const comBdi = (linhas: Linha[], grupo: string, sobre: string) => {
    const l = linhas.map((i) => ({ ...i, valor: r2(i.custo) }));
    const base = r2(l.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
    const bdi = r2(base * BDI);
    return [...l, { grupo, descricao: `BDI de 30% sobre ${sobre}`, quantidade: 1, unidade: "vb", custo: bdi, valor: bdi, observacao: undefined as string | undefined }];
  };
  const serv = comBdi(servicos, "9 · BDI", "a mão de obra: administração, impostos e nota fiscal, ferramentas e responsabilidade técnica");
  const mat = comBdi(materiais, "BDI", "os materiais: administração, impostos e nota fiscal, transporte e perdas");
  const mo = r2(serv.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const ma = r2(mat.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const total = r2(mo + ma);
  const entrada = r2(total * 0.7);

  console.log(`piso ${PISO} m² · perímetro ${PERIMETRO} m · impermeabilização ${IMPER} m² · paredes ${PAREDES} m²`);
  for (const i of serv) console.log(`  MO  ${i.descricao.slice(0, 70).padEnd(70)} ${String(i.quantidade).padStart(6)} × ${moeda(i.valor)} = ${moeda(r2(i.quantidade * i.valor))}`);
  for (const i of mat) console.log(`  MAT ${i.descricao.slice(0, 70).padEnd(70)} ${String(i.quantidade).padStart(6)} × ${moeda(i.valor)} = ${moeda(r2(i.quantidade * i.valor))}`);
  console.log(`\n${TOKEN}: mão de obra ${moeda(mo)} + material ${moeda(ma)} = ${moeda(total)} · 70% ${moeda(entrada)} + 30% ${moeda(r2(total - entrada))}`);
  if (!GRAVAR) {
    console.log("\nNada gravado. Rode com --gravar.");
    return;
  }

  const cabecalho = {
    cliente_nome: "Márcio",
    endereco: null,
    objeto: "Reforma completa de banheiro",
    senha: "Marcio2026",
    validade_dias: 20,
    valor_fechado: null,
    prazo: "3 semanas · 15 dias úteis (21 dias corridos)",
    entrada_percentual: 70,
    parcelas: 2,
    pagamento_por_modulo: false,
    pagamento: "70% no início e 30% na entrega",
    marca: "rd",
    apresentacao: "Reforma completa de um banheiro de 2,00 × 1,15 m, com 2,70 m de pé-direito, entregue já demolido: complemento de reboco, tubulação de água e esgoto nova, contrapiso, impermeabilização do piso e das paredes até 1,70 m, revestimento das paredes até o teto com peças de até 70 × 70 cm, forro de drywall resistente à umidade, louças e acessórios instalados e limpeza final. Mão de obra e material separados.",
    intro_custos: "Mão de obra, item a item, na ordem de execução, pelos preços da tabela SEINFRA-CE onde ela tem o serviço, com o BDI de 30% na última linha. O material está na tabela seguinte, separado, também com o BDI no fim.",
    nota_custos: `Mão de obra de ${moeda(mo)} e material de ${moeda(ma)}, já com o BDI de 30%, que inclui a nota fiscal e a responsabilidade técnica, total de ${moeda(total)}.`,
    midias_titulo: null,
    midias_texto: "O banheiro como está hoje. A demolição fica por conta do cliente, antes do início da obra.",
  };

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", TOKEN).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(cabecalho).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas", "orc_materiais", "orc_midias", "orc_modulos"] as const) {
      await sb.from(t).delete().eq("orcamento_id", id);
    }
  } else {
    const { data, error } = await sb.from("orc_orcamentos").insert({ org_id: ORG, token: TOKEN, ...cabecalho }).select("id").single();
    if (error) throw new Error(error.message);
    id = data.id;
  }

  const e1 = await sb.from("orc_itens").insert(
    serv.map((i, n) => ({ orcamento_id: id, grupo: i.grupo, position: n + 1, descricao: i.descricao, observacao: i.observacao ?? null, quantidade: i.quantidade, unidade: i.unidade, valor_unitario: i.valor, origem: "humano" as const })),
  );
  if (e1.error) throw new Error(`itens: ${e1.error.message}`);
  const e2 = await sb.from("orc_materiais").insert(
    mat.map((i, n) => ({ orcamento_id: id, grupo: i.grupo, position: n + 1, descricao: i.descricao, quantidade: i.quantidade, unidade: i.unidade, valor: i.valor })),
  );
  if (e2.error) throw new Error(`materiais: ${e2.error.message}`);
  const e3 = await sb.from("orc_secoes").insert(secoes.map((s, n) => ({ orcamento_id: id, tipo: s.tipo, position: n + 1, titulo: s.titulo, texto: s.texto, origem: "humano" as const })));
  if (e3.error) throw new Error(`seções: ${e3.error.message}`);
  const e4 = await sb.from("orc_normas").insert(normas.map((texto, n) => ({ orcamento_id: id, position: n + 1, texto })));
  if (e4.error) throw new Error(`normas: ${e4.error.message}`);

  if (!existsSync(VIDEO)) throw new Error("não achei o vídeo");
  const destino = `${TOKEN}/01-banheiro.mp4`;
  const up = await sb.storage.from(BUCKET).upload(destino, readFileSync(VIDEO), { contentType: "video/mp4", upsert: true });
  if (up.error) throw new Error(`vídeo: ${up.error.message}`);
  const e5 = await sb.from("orc_midias").insert({ orcamento_id: id, tipo: "video", storage_path: destino, legenda: "Revestimento antigo até meia parede, reboco manchado de umidade acima dele e tubulação aparente.", grupo: null, position: 1 });
  if (e5.error) throw new Error(`mídia: ${e5.error.message}`);
  console.log("  gravado · 1 vídeo");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
