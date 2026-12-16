/**
 * Condomínio Conjunto Residencial Otil — recuperação estrutural de pontos com
 * armadura exposta nas escadas, vigas e pilar dos blocos A, B e C, e a
 * infiltração do apartamento 207. Pedido do Reginato em 16/12/2026, com 17
 * fotos dos pontos. Mesmo endereço do telhado.
 *
 * Os pontos, como ele listou:
 * - Bloco A, unidade 3: armadura da escada e das vigas do segundo patamar;
 * - Bloco B, 7º pavimento: segundo patamar, com recomposição do concreto;
 * - Bloco B, 6º pavimento: armadura abaixo da escada;
 * - Bloco C, unidades 9, 10 e 11: escada no primeiro, segundo e terceiro
 *   patamar;
 * - Bloco C, unidade 10: escada no térreo;
 * - Bloco C, unidade 11: vigas do segundo e terceiro patamar e o topo do
 *   pilar, junto ao teto;
 * - Bloco C, unidade do apartamento 207 ("atenção a mais"): infiltração que
 *   vem da pia e mina na escada; armadura da escada no térreo e no primeiro
 *   patamar. Tirar a pia, tratar e reinstalar a pia de inox.
 *
 * Em todos: recomposição com graute cimentício fluido, limpeza dos pontos,
 * aplicação dos produtos e pintura parcial da área recomposta. Material e mão
 * de obra.
 *
 * Mesmo padrão do telhado: preços da SEINFRA-CE 028 (mão de obra e material
 * separados, código na linha) e BDI de 30% numa linha no fim de cada tabela.
 *
 * Premissas (o relatório pede confirmação):
 * - as áreas de cada ponto foram estimadas pelas fotos, 6,50 m² no total;
 * - recuperação sem reforço (C4739): armadura com perda de seção que peça aço
 *   novo é orçada à parte (C4738 tem a diferença);
 * - pintura parcial em 17 m² (o dobro da área recomposta, mais 4 m² da parede
 *   da escada manchada pela água do 207);
 * - estimativas da RD, fora da tabela: retirada e reinstalação da pia
 *   (R$ 330,00, base de mão de obra), sifão, engates e vedação (R$ 120,00) e
 *   limpeza final (R$ 300,00);
 * - prazo de 10 dias úteis; 70% no início e 30% na entrega.
 *
 * Rodar com `--gravar`.
 */

import { readFileSync, existsSync, readdirSync } from "node:fs";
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
const TOKEN = "otil-estrutural";
const BDI = 0.3;
const BUCKET = "propostas";
const MIDIA_DIR =
  "C:/Users/User/AppData/Local/Temp/claude/e68cab857fd95541/bbce08c5-5543-484a-b3a5-898aad69f57f/scratchpad/otil-estrutural/zip";

const r2 = (n: number) => Math.round(parseFloat((n * 100).toFixed(6))) / 100;
const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ref = (c: string) => `Referência SEINFRA-CE 028: ${c}.`;

type Linha = { grupo: string; descricao: string; quantidade: number; unidade: string; custo: number; observacao?: string };

// C4739 · recuperação de concreto sem reforço, reconstituição com graute, 60 mm:
// mão de obra 232,13 + empreitada 0,73 = 232,86/m²; material 247,05/m².
const REC_MO = 232.86;
const REC_MAT = 247.05;
const PONTOS = [
  { local: "Bloco A, unidade 3: armadura da escada e das vigas do segundo patamar", area: 1.0 },
  { local: "Bloco B, 7º pavimento: segundo patamar", area: 0.5 },
  { local: "Bloco B, 6º pavimento: armadura abaixo da escada", area: 0.5 },
  { local: "Bloco C, unidades 9, 10 e 11: escada no primeiro, segundo e terceiro patamar", area: 1.5 },
  { local: "Bloco C, unidade 10: escada no térreo", area: 0.5 },
  { local: "Bloco C, unidade 11: vigas do segundo e terceiro patamar e topo do pilar, junto ao teto", area: 1.5 },
  { local: "Bloco C, unidade do apartamento 207: escada no térreo e no primeiro patamar", area: 1.0 },
];
const AREA = r2(PONTOS.reduce((s, p) => s + p.area, 0));
const PINTURA = r2(AREA * 2 + 4);

const servicos: Linha[] = [
  ...PONTOS.map((p) => ({
    grupo: "1 · Recuperação das armaduras",
    descricao: `${p.local}. Corte do concreto solto, limpeza da armadura, proteção e recomposição com graute`,
    quantidade: p.area,
    unidade: "m²",
    custo: REC_MO,
    observacao: ref("C4739"),
  })),
  { grupo: "2 · Infiltração do apartamento 207", descricao: "Retirada da pia de inox e reinstalação depois do tratamento", quantidade: 1, unidade: "un", custo: 330 },
  { grupo: "2 · Infiltração do apartamento 207", descricao: "Refazer as ligações de água e esgoto da pia, origem provável da água que mina na escada", quantidade: 1, unidade: "pt", custo: 192.49, observacao: ref("C4602") },
  { grupo: "2 · Infiltração do apartamento 207", descricao: "Impermeabilização da parede e da base da pia com argamassa polimérica e tela", quantidade: 2, unidade: "m²", custo: 11.31, observacao: ref("C4722") },
  { grupo: "3 · Acabamento", descricao: "Emassamento acrílico das áreas recompostas e da parede da escada manchada pela água", quantidade: PINTURA, unidade: "m²", custo: 14.68, observacao: ref("C1207") },
  { grupo: "3 · Acabamento", descricao: "Pintura parcial com látex acrílico, três demãos, na cor existente", quantidade: PINTURA, unidade: "m²", custo: 21.87, observacao: ref("C4167") },
  { grupo: "3 · Acabamento", descricao: "Limpeza final dos pontos e das áreas comuns", quantidade: 1, unidade: "serv", custo: 300 },
];

const materiais: Linha[] = [
  { grupo: "Recuperação das armaduras", descricao: "Graute cimentício, ponte de aderência e proteção anticorrosiva da armadura (SEINFRA C4739)", quantidade: AREA, unidade: "m²", custo: REC_MAT },
  { grupo: "Infiltração do apartamento 207", descricao: "Tubos, conexões e vedações das ligações da pia (SEINFRA C4602)", quantidade: 1, unidade: "pt", custo: 80.34 },
  { grupo: "Infiltração do apartamento 207", descricao: "Sifão, engates flexíveis e vedação para reinstalar a pia", quantidade: 1, unidade: "cj", custo: 120 },
  { grupo: "Infiltração do apartamento 207", descricao: "Argamassa polimérica, resina e tela de poliéster (SEINFRA C4722)", quantidade: 2, unidade: "m²", custo: 32.12 },
  { grupo: "Acabamento", descricao: "Massa acrílica (SEINFRA C1207)", quantidade: PINTURA, unidade: "m²", custo: 3.02 },
  { grupo: "Acabamento", descricao: "Tinta látex acrílica (SEINFRA C4167)", quantidade: PINTURA, unidade: "m²", custo: 6.95 },
];

const secoes = [
  {
    tipo: "projeto",
    titulo: "Recuperação · Armaduras expostas",
    texto: "Em cada ponto, o concreto solto é cortado até a armadura sã, o aço é limpo da ferrugem e recebe a proteção anticorrosiva e a ponte de aderência. A seção é recomposta com graute cimentício fluido, que preenche o vazio por inteiro e devolve o cobrimento da armadura.",
  },
  {
    tipo: "projeto",
    titulo: "Infiltração · Apartamento 207",
    texto: "A água que mina na parede da escada vem, ao que tudo indica, da pia do apartamento 207. A pia de inox é retirada, as ligações de água e esgoto são refeitas, a parede e a base recebem impermeabilização com argamassa polimérica e a pia volta ao lugar. Só depois disso a escada logo abaixo é recuperada.",
  },
  {
    tipo: "projeto",
    titulo: "Acabamento · Pintura parcial",
    texto: "As áreas recompostas recebem massa acrílica e três demãos de látex acrílico na cor existente.",
  },
  {
    tipo: "observacao",
    titulo: "Mão de obra e material separados",
    texto: "A tabela de serviços traz a mão de obra e a tabela de materiais, graute, produtos, tintas e peças. Os preços seguem as composições da tabela SEINFRA-CE (versão 028) sempre que a tabela tem o serviço, com o código indicado na linha, e o BDI de 30%, com a nota fiscal, entra no fim de cada tabela.",
  },
  {
    tipo: "observacao",
    titulo: "Áreas de cada ponto",
    texto: "As áreas foram estimadas pelas fotos e são conferidas na abertura de cada ponto. Armadura com perda de seção, que precise de aço novo, é avisada na hora e orçada à parte, antes de fechar o ponto.",
  },
  {
    tipo: "observacao",
    titulo: "Pintura parcial",
    texto: "A pintura cobre só as áreas recompostas. Tinta nova ao lado de tinta antiga pode mostrar diferença de tom; pintar a parede inteira fica à escolha do condomínio, com orçamento à parte.",
  },
  {
    tipo: "observacao",
    titulo: "Rotina do condomínio",
    texto: "A ordem dos pontos, os horários e o isolamento das escadas durante o serviço são combinados com a administração, e a entrada no apartamento 207 com o morador.",
  },
  { tipo: "etapa", titulo: "Aprovação e programação", texto: "O condomínio aprova a proposta, paga a entrada e combinamos a ordem dos pontos e a visita ao 207." },
  { tipo: "etapa", titulo: "Execução", texto: "Primeiro a infiltração do 207; depois a recuperação das armaduras, ponto a ponto, e a pintura." },
  { tipo: "etapa", titulo: "Entrega", texto: "Limpeza das áreas comuns, vistoria com o síndico e pagamento do saldo." },
] as const;

const normas = [
  "ABNT NBR 16280 / NBR 5674 — Reforma e manutenção de edificações: plano de reforma comunicado ao condomínio e isolamento das áreas de trabalho.",
  "ABNT NBR 6118 — Projeto de estruturas de concreto: cobrimento e proteção das armaduras.",
  "ABNT NBR 14931 — Execução de estruturas de concreto: preparo da superfície, limpeza da armadura e recomposição da seção.",
  "ABNT NBR 9575 / NBR 9574 — Impermeabilização: escolha do sistema e execução na parede e na base da pia do apartamento 207.",
  "ABNT NBR 13245 — Pintura de edificações: preparo da base e aplicação nas áreas recompostas.",
];

async function main() {
  const comBdi = (linhas: Linha[], grupo: string, sobre: string) => {
    const l = linhas.map((i) => ({ ...i, valor: r2(i.custo) }));
    const base = r2(l.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
    const bdi = r2(base * BDI);
    return [...l, { grupo, descricao: `BDI de 30% sobre ${sobre}`, quantidade: 1, unidade: "vb", custo: bdi, valor: bdi, observacao: undefined as string | undefined }];
  };
  const serv = comBdi(servicos, "4 · BDI", "a mão de obra: administração, impostos e nota fiscal, ferramentas e responsabilidade técnica");
  const mat = comBdi(materiais, "BDI", "os materiais: administração, impostos e nota fiscal, transporte e perdas");
  const mo = r2(serv.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const ma = r2(mat.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const total = r2(mo + ma);
  const entrada = r2(total * 0.7);

  console.log(`área recomposta ${AREA} m² · pintura ${PINTURA} m²`);
  for (const i of serv) console.log(`  MO  ${i.descricao.slice(0, 70).padEnd(70)} ${String(i.quantidade).padStart(6)} × ${moeda(i.valor)} = ${moeda(r2(i.quantidade * i.valor))}`);
  for (const i of mat) console.log(`  MAT ${i.descricao.slice(0, 70).padEnd(70)} ${String(i.quantidade).padStart(6)} × ${moeda(i.valor)} = ${moeda(r2(i.quantidade * i.valor))}`);
  console.log(`\n${TOKEN}: mão de obra ${moeda(mo)} + material ${moeda(ma)} = ${moeda(total)} · 70% ${moeda(entrada)} + 30% ${moeda(r2(total - entrada))}`);
  if (!GRAVAR) {
    console.log("\nNada gravado. Rode com --gravar.");
    return;
  }

  const cabecalho = {
    cliente_nome: "Condomínio Conjunto Residencial Otil",
    endereco: "Rua Silva Paulet, 2355, Aldeota, Fortaleza/CE",
    objeto: "Recuperação estrutural de armaduras expostas e infiltração do apartamento 207",
    senha: "Otil2026",
    validade_dias: 20,
    valor_fechado: null,
    prazo: "2 semanas · 10 dias úteis (14 dias corridos)",
    entrada_percentual: 70,
    parcelas: 2,
    pagamento_por_modulo: false,
    pagamento: "70% no início e 30% na entrega",
    marca: "rd",
    apresentacao: `Recuperação dos pontos com armadura exposta nas escadas, vigas e pilar dos blocos A, B e C, onde o concreto está estourando, e tratamento da infiltração do apartamento 207, que mina na escada. Em cada ponto, limpeza da armadura, proteção, recomposição com graute cimentício fluido e pintura parcial. Mão de obra e material separados.`,
    intro_custos: "Mão de obra, ponto a ponto, pelos preços da tabela SEINFRA-CE, com o BDI de 30% na última linha. O material está na tabela seguinte, separado, também com o BDI no fim.",
    nota_custos: `Mão de obra de ${moeda(mo)} e material de ${moeda(ma)}, já com o BDI de 30%, que inclui a nota fiscal e a responsabilidade técnica, total de ${moeda(total)}.`,
    midias_titulo: null,
    midias_texto: "Pontos com o concreto estourado e a armadura exposta nas escadas, vigas e pilar.",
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

  const fotos = readdirSync(MIDIA_DIR).filter((f) => f.endsWith(".jpeg")).sort();
  let pos = 0;
  for (const f of fotos) {
    pos += 1;
    const destino = `${TOKEN}/${String(pos).padStart(2, "0")}.jpg`;
    const caminho = `${MIDIA_DIR}/${f}`;
    if (!existsSync(caminho)) throw new Error(`não achei ${f}`);
    const up = await sb.storage.from(BUCKET).upload(destino, readFileSync(caminho), { contentType: "image/jpeg", upsert: true });
    if (up.error) throw new Error(`${f}: ${up.error.message}`);
    const e5 = await sb.from("orc_midias").insert({ orcamento_id: id, tipo: "foto", storage_path: destino, legenda: null, grupo: null, position: pos });
    if (e5.error) throw new Error(`mídia: ${e5.error.message}`);
  }
  console.log(`  gravado · ${pos} fotos`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
