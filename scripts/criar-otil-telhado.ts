/**
 * Condomínio Conjunto Residencial Otil — reforma do telhado dos blocos A, B e
 * D. Cinco documentos: fibrocimento mantendo o madeiramento existente, e
 * quatro com troca total (estrutura nova) — fibrocimento, sanduíche, colonial
 * e ecológica (pedido de 16/12/2026, ver TELHAS). Mão de obra na tabela de serviços e material
 * na tabela de materiais, separados, como o pedido também pede.
 *
 * Medidas do levantamento (área em planta, sem o acréscimo da inclinação):
 *
 * - Bloco A: 11,20 × 60,30 m = 675,36 m², 184 m de rufo;
 * - Bloco B: 8,80 × 70,20 m = 617,76 m², 207 m de rufo;
 * - Bloco D: 8,70 × 70,00 m = 609,00 m², 196 m de rufo.
 *
 * Total: 1.902,12 m² de telhado e 587 m de rufo de chapa galvanizada.
 *
 * Telha: fibrocimento sem amianto, 6 mm.
 *
 * Reginato, 13/12/2026: telha a R$ 49,52/m² (Brasilit 2,13 × 1,10 m a
 * R$ 115,90), instalação a R$ 55,00/m², sem cumeeira ("não tem, são só os
 * rufos"), preços sem BDI nas linhas e o BDI numa linha no fim. Depois, no
 * mesmo dia: o resto pela tabela SEINFRA-CE e BDI de 29% a 30% com a nota
 * fiscal (ver PRECOS abaixo). 70% no início.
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
// Reginato, 13/12/2026: BDI "entre 29% e 30%", já com a nota fiscal e a
// responsabilidade técnica. Ficou em 30%.
const BDI = 0.3;
const BUCKET = "propostas";
const MIDIA_DIR =
  "C:/Users/User/AppData/Local/Temp/claude/e68cab857fd95541/bbce08c5-5543-484a-b3a5-898aad69f57f/scratchpad/otil-zip";

// Arredonda como o banco (meio centavo para cima): 293,50 × 11,47 =
// 3.366,445 vira 3.366,45, e não 3.366,44 pelo erro de ponto flutuante.
const r2 = (n: number) => Math.round(parseFloat((n * 100).toFixed(6))) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const BLOCOS = [
  { nome: "Bloco A", l: 11.2, c: 60.3, rufo: 184 },
  { nome: "Bloco B", l: 8.8, c: 70.2, rufo: 207 },
  { nome: "Bloco D", l: 8.7, c: 70.0, rufo: 196 },
].map((b) => ({ ...b, area: r2(b.l * b.c) }));
const AREA = r2(BLOCOS.reduce((s, b) => s + b.area, 0));
const RUFO = BLOCOS.reduce((s, b) => s + b.rufo, 0);
const DESCRICAO_BLOCOS = BLOCOS.map((b) => `${b.nome} ${num(b.l)} × ${num(b.c)} m`).join(", ");

/**
 * Fotos e vídeos por bloco. Cada vídeo do WhatsApp vem seguido das fotos
 * tiradas logo depois, e o bloco saiu do próprio áudio: o Reginato diz em
 * cada vídeo onde está ("Temos aqui em cima do telhado do bloco A"...). O
 * bloco B tem dois vídeos. As legendas resumem o que ele mostra e fala.
 */
type Midia = { arquivo: string; legenda?: string };
const W = (h: string) => `WhatsApp Image 2026-12-12 at ${h}.jpeg`;
const MIDIAS_POR_BLOCO: Record<string, Midia[]> = {
  "Bloco A": [
    {
      arquivo: "WhatsApp Video 2026-12-12 at 14.49.22.mp4",
      legenda: "Bloco A: três quedas d'água, com calhas de uma ponta à outra dos 60 m. Telhas antigas, quebradas e deslocadas, lona improvisada contra a chuva e rufos a refazer em todo o perímetro.",
    },
    ...["14.49.23", "14.49.24", "14.49.24 (1)", "14.49.25", "14.49.25 (1)", "14.49.26", "14.49.26 (1)", "14.49.26 (2)"].map((h) => ({ arquivo: W(h) })),
  ],
  "Bloco B": [
    {
      arquivo: "WhatsApp Video 2026-12-12 at 14.50.02.mp4",
      legenda: "Bloco B: duas quedas d'água para a calha central, ao longo dos 70 m. A lona colocada contra a chuva está caindo na calha e atrapalha o escoamento; há telhas trocadas em reparos antigos.",
    },
    {
      arquivo: "WhatsApp Video 2026-12-12 at 14.50.13.mp4",
      legenda: "Bloco B: as duas quedas d'água e as duas calhas, vistas de outro ponto.",
    },
    ...["14.50.05", "14.50.05 (1)", "14.50.06", "14.50.06 (1)", "14.50.07", "14.50.07 (1)", "14.50.08", "14.50.08 (1)", "14.50.09", "14.50.14"].map((h) => ({ arquivo: W(h) })),
  ],
  "Bloco D": [
    {
      arquivo: "WhatsApp Video 2026-12-12 at 14.50.40.mp4",
      legenda: "Bloco D: três quedas d'água da mesma largura, com calhas ao longo dos 70 m. Os topos das platibandas precisam ser corrigidos antes dos rufos novos.",
    },
    ...["14.50.41", "14.50.41 (1)"].map((h) => ({ arquivo: W(h) })),
  ],
};

type Linha = { grupo: string; descricao: string; quantidade: number; unidade: string; custo: number; observacao?: string };
type Madeira = "mantida" | "nova";
type TipoTelha = "fibrocimento" | "sanduiche" | "colonial" | "ecologica";
type Proposta = {
  token: string;
  objeto: string;
  apresentacao: string;
  madeira: Madeira;
  telha: TipoTelha;
  servicos: Linha[];
  materiais: Linha[];
};

/**
 * Os tipos de telha. Reginato, 16/12/2026: além do fibrocimento, orçar telha
 * sanduíche, colonial e ecológica reciclável de alumínio, e avisar que a
 * garantia só existe com a troca total do material. Por isso as três novas
 * saem com estrutura nova.
 *
 * - sanduíche: SEINFRA C2450 (telha termoacústica trapezoidal), sobre terças
 *   (C4511);
 * - colonial: SEINFRA C2429 (cerâmica tipo canal), sobre madeiramento
 *   completo para telha cerâmica, com ripas, caibros e linhas (C4460);
 * - ecológica: a tabela não tem. Instalação pela C2451 (telha ondulada leve
 *   sobre madeira) e a telha a R$ 55,00/m², estimativa da RD: Leroy Merlin,
 *   TP-S01 de 2,20 × 0,95 m a R$ 99,00 a peça, cerca de 1,80 m² úteis.
 */
const TELHAS: Record<
  TipoTelha,
  {
    nome: string;
    instalacao: Linha;
    material: Linha[];
    estrutura: { descricao: string; mo: number; mat: number; codigo: string; materialDescricao: string };
    norma?: string;
  }
> = {
  fibrocimento: {
    nome: "telhas de fibrocimento",
    instalacao: { grupo: "4 · Cobertura", descricao: "Instalação de telhas onduladas de fibrocimento 6 mm, com fixação e vedação", quantidade: AREA, unidade: "m²", custo: 10.55, observacao: ref("C2445") },
    material: [
      { grupo: "Cobertura", descricao: "Telha ondulada de fibrocimento sem amianto, 6 mm (2,13 × 1,10 m)", quantidade: AREA, unidade: "m²", custo: 49.52 },
      { grupo: "Cobertura", descricao: "Parafusos e conjuntos de vedação para a fixação das telhas (SEINFRA C2445)", quantidade: AREA, unidade: "m²", custo: 2.74 },
    ],
    estrutura: { descricao: "Execução de estrutura nova de madeira para telha ondulada de fibrocimento, apoiada sobre as paredes e a laje", mo: 43.16, mat: 34.3, codigo: "C4511", materialDescricao: "Madeira e fixações da estrutura nova (SEINFRA C4511)" },
    norma: "ABNT NBR 7196 — Telhas de fibrocimento sem amianto: execução da cobertura com inclinação, sobreposição, fixação e vedação adequadas.",
  },
  sanduiche: {
    nome: "telhas sanduíche",
    instalacao: { grupo: "4 · Cobertura", descricao: "Instalação de telhas termoacústicas tipo sanduíche (aço trapezoidal com núcleo isolante), com fixação e vedação", quantidade: AREA, unidade: "m²", custo: 10.55, observacao: ref("C2450") },
    material: [
      { grupo: "Cobertura", descricao: "Telha termoacústica tipo sanduíche, aço trapezoidal com núcleo isolante, com parafusos e vedação (SEINFRA C2450)", quantidade: AREA, unidade: "m²", custo: 155.16 },
    ],
    estrutura: { descricao: "Execução de estrutura nova de madeira (terças) para a telha sanduíche, apoiada sobre as paredes e a laje", mo: 43.16, mat: 34.3, codigo: "C4511", materialDescricao: "Madeira e fixações da estrutura nova (SEINFRA C4511)" },
    norma: "ABNT NBR 14514 — Telhas de aço revestido de seção trapezoidal: fixação, sobreposição e vedação da telha sanduíche.",
  },
  colonial: {
    nome: "telhas coloniais",
    instalacao: { grupo: "4 · Cobertura", descricao: "Assentamento de telhas cerâmicas coloniais (tipo canal)", quantidade: AREA, unidade: "m²", custo: 61.26, observacao: ref("C2429") },
    material: [
      { grupo: "Cobertura", descricao: "Telhas cerâmicas coloniais, tipo canal (SEINFRA C2429)", quantidade: AREA, unidade: "m²", custo: 62.1 },
    ],
    estrutura: { descricao: "Execução de madeiramento novo para telha cerâmica (ripas, caibros e linhas), apoiado sobre as paredes e a laje", mo: 47.96, mat: 65.16, codigo: "C4460", materialDescricao: "Madeira e fixações do madeiramento novo (SEINFRA C4460)" },
    norma: "ABNT NBR 15310 — Telhas cerâmicas: requisitos das peças e execução da cobertura com a inclinação e a sobreposição adequadas.",
  },
  ecologica: {
    nome: "telhas ecológicas",
    instalacao: { grupo: "4 · Cobertura", descricao: "Instalação de telhas ecológicas onduladas, recicladas de alumínio e polietileno, com fixação e vedação", quantidade: AREA, unidade: "m²", custo: 11.99, observacao: ref("C2451") },
    material: [
      { grupo: "Cobertura", descricao: "Telha ecológica ondulada reciclada (alumínio e polietileno), 2,20 × 0,95 m", quantidade: AREA, unidade: "m²", custo: 55 },
      { grupo: "Cobertura", descricao: "Parafusos e conjuntos de vedação para a fixação das telhas (SEINFRA C2445)", quantidade: AREA, unidade: "m²", custo: 2.74 },
    ],
    estrutura: { descricao: "Execução de estrutura nova de madeira (terças) para a telha ecológica, apoiada sobre as paredes e a laje, no espaçamento do fabricante", mo: 43.16, mat: 34.3, codigo: "C4511", materialDescricao: "Madeira e fixações da estrutura nova (SEINFRA C4511)" },
  },
};

const CAÇAMBA = 420;

/**
 * Preços da tabela SEINFRA-CE versão 028 (encargos sociais de 114,15%, sem
 * BDI), baixada em 13/12/2026 com autorização do Rodrigo. Cada composição da
 * tabela separa mão de obra e material: a parte de mão de obra vai para a
 * tabela de serviços e a de material para a de materiais, com o mesmo código.
 *
 * Fora da tabela, e por isso estimativa da RD: revisão do madeiramento
 * mantido e madeira de troca pontual, dutos coletores, caçambas (R$ 420,00,
 * preço da RD) e limpeza final. A telha é o preço do Reginato (R$ 49,52/m²,
 * Brasilit 2,13 × 1,10 m a R$ 115,90); a tabela traz a telha a R$ 35,43/m²
 * de 2023.
 *
 * Premissas de quantidade:
 * - andaime (C0083, por m² de fachada e por mês): uma fachada longa de cada
 *   vez, 70 m × 10 m = 700 m², por 2 meses = 1.400 m²·mês;
 * - topos: o Reginato pediu (vídeo de 13/12/2026, 19h46) a mesma medida do
 *   rufo, 587 m lineares, e tirou o chapisco. O preço por metro é o da
 *   SEINFRA por m² numa faixa de 0,50 m por metro de topo (o alto da parede e
 *   as duas faces junto ao telhado): retirada 11,47 × 0,5 = 5,74; reboco
 *   28,27 × 0,5 = 14,14; argamassa do reboco 16,23 × 0,5 = 8,12.
 */
const ANDAIME = 700 * 2;
function ref(c: string) {
  return `Referência SEINFRA-CE 028: ${c}.`;
}
const topo = (c: string, m2: string) => `Referência SEINFRA-CE 028: ${c} (R$ ${m2}/m², numa faixa de 0,50 m por metro de topo).`;

function servicos(madeira: Madeira, telha: TipoTelha): Linha[] {
  const t = TELHAS[telha];
  return [
    { grupo: "1 · Mobilização", descricao: "Montagem, movimentação e desmontagem dos andaimes metálicos até 10 m de altura (uma fachada de 70 × 10 m por vez, dois meses)", quantidade: ANDAIME, unidade: "m²·mês", custo: 5.39, observacao: ref("C0083") },
    { grupo: "1 · Mobilização", descricao: "Montagem dos dutos coletores de entulho", quantidade: 1, unidade: "vb", custo: 600 },
    { grupo: "2 · Retirada", descricao: `Retirada das telhas coloniais existentes, com descida pelos dutos coletores (${DESCRICAO_BLOCOS})`, quantidade: AREA, unidade: "m²", custo: 13.77, observacao: ref("C1045") },
    ...(madeira === "nova"
      ? [{ grupo: "2 · Retirada", descricao: "Retirada do madeiramento existente (ripas, caibros e terças)", quantidade: AREA, unidade: "m²", custo: 30.92, observacao: ref("C1052") }]
      : []),
    { grupo: "2 · Retirada", descricao: "Limpeza da laje de cobertura, com retirada do entulho de telhas acumulado ao longo dos anos", quantidade: AREA, unidade: "m²", custo: 1.52, observacao: ref("C3447") },
    madeira === "nova"
      ? { grupo: "3 · Estrutura", descricao: t.estrutura.descricao, quantidade: AREA, unidade: "m²", custo: t.estrutura.mo, observacao: ref(t.estrutura.codigo) }
      : { grupo: "3 · Estrutura", descricao: "Revisão e adequação do madeiramento existente para receber a telha de fibrocimento, com troca pontual das peças comprometidas", quantidade: AREA, unidade: "m²", custo: 8, observacao: "Peças muito comprometidas que precisem de troca além do pontual são orçadas à parte." },
    t.instalacao,
    { grupo: "5 · Topos e rufos", descricao: "Retirada da argamassa solta dos topos das paredes", quantidade: RUFO, unidade: "m", custo: 5.74, observacao: topo("C1070", "11,47") },
    { grupo: "5 · Topos e rufos", descricao: "Reboco dos topos com argamassa de cimento e areia, traço 1:3, para receber o telhado e o rufo", quantidade: RUFO, unidade: "m", custo: 14.14, observacao: topo("C3408", "28,27") },
    { grupo: "5 · Topos e rufos", descricao: "Instalação dos rufos de chapa galvanizada (zinco) em todas as extremidades do telhado (A 184 m, B 207 m, D 196 m)", quantidade: RUFO, unidade: "m", custo: 23.64, observacao: ref("C2249") },
    { grupo: "6 · Entrega", descricao: "Limpeza final das áreas de trabalho", quantidade: 1, unidade: "serv", custo: 1500 },
  ];
}

function materiais(madeira: Madeira, telha: TipoTelha): Linha[] {
  const t = TELHAS[telha];
  return [
    ...t.material,
    ...(madeira === "nova"
      ? [{ grupo: "Estrutura", descricao: t.estrutura.materialDescricao, quantidade: AREA, unidade: "m²", custo: t.estrutura.mat }]
      : [{ grupo: "Estrutura", descricao: "Peças de madeira para troca pontual no madeiramento existente", quantidade: 1, unidade: "vb", custo: 3000 }]),
    { grupo: "Topos e rufos", descricao: "Argamassa de cimento e areia do reboco dos topos (SEINFRA C3408)", quantidade: RUFO, unidade: "m", custo: 8.12 },
    { grupo: "Topos e rufos", descricao: "Rufo de chapa galvanizada nº 26, desenvolvimento de 33 cm (SEINFRA C2249)", quantidade: RUFO, unidade: "m", custo: 16.91 },
    { grupo: "Equipamentos e descarte", descricao: "Andaime metálico de encaixe, locação mensal (SEINFRA C0083)", quantidade: ANDAIME, unidade: "m²·mês", custo: 2.38 },
    { grupo: "Equipamentos e descarte", descricao: "Locação dos dutos coletores de entulho", quantidade: 1, unidade: "vb", custo: 1500 },
    { grupo: "Equipamentos e descarte", descricao: "Caçambas licenciadas para o entulho", quantidade: madeira === "nova" ? 20 : 12, unidade: "caçamba", custo: CAÇAMBA },
  ];
}

const FECHO = `com correção dos topos e rufos novos de chapa galvanizada em todas as extremidades. ${num(AREA)} m² de telhado e ${RUFO} m de rufo, com andaimes, dutos coletores, caçambas e limpeza da laje de cobertura. Mão de obra e material separados.`;

/** Troca total: telhas e madeiramento novos, com o tipo de telha escolhido. */
const trocaTotal = (token: string, telha: TipoTelha, rotulo: string, detalhe: string): Proposta => ({
  token,
  objeto: `Reforma do telhado dos blocos A, B e D — ${rotulo}, com estrutura nova`,
  madeira: "nova",
  telha,
  apresentacao: `Troca total das telhas coloniais e do madeiramento dos blocos A, B e D por ${detalhe}, ${FECHO}`,
  servicos: servicos("nova", telha),
  materiais: materiais("nova", telha),
});

const PROPOSTAS: Proposta[] = [
  {
    token: "otil-telhado",
    objeto: "Reforma do telhado dos blocos A, B e D — madeiramento mantido",
    madeira: "mantida",
    telha: "fibrocimento",
    apresentacao: `Troca das telhas coloniais dos blocos A, B e D por telhas de fibrocimento, sobre o madeiramento existente revisado, ${FECHO}`,
    servicos: servicos("mantida", "fibrocimento"),
    materiais: materiais("mantida", "fibrocimento"),
  },
  trocaTotal("otil-telhado-madeira", "fibrocimento", "telha de fibrocimento", "estrutura nova de madeira tratada e telhas de fibrocimento"),
  trocaTotal("otil-telhado-sanduiche", "sanduiche", "telha sanduíche", "estrutura nova de madeira tratada e telhas sanduíche termoacústicas"),
  trocaTotal("otil-telhado-colonial", "colonial", "telha colonial", "madeiramento novo e telhas cerâmicas coloniais novas"),
  trocaTotal("otil-telhado-ecologica", "ecologica", "telha ecológica", "estrutura nova de madeira tratada e telhas ecológicas recicladas de alumínio e polietileno"),
];

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

function secoes(p: Proposta): Secao[] {
  return [
    {
      tipo: "projeto",
      titulo: "Retirada · Telhado colonial e entulho da laje",
      texto: `As telhas coloniais saem${p.madeira === "nova" ? ", junto com o madeiramento," : ""} e descem pelos dutos coletores direto para as caçambas, sem passar pelas áreas comuns. A laje de cobertura é limpa do entulho de telhas acumulado ao longo dos anos.`,
    },
    {
      tipo: "projeto",
      titulo: p.madeira === "nova" ? "Estrutura · Madeiramento novo" : "Estrutura · Madeiramento revisado",
      texto:
        p.madeira === "mantida"
          ? "O madeiramento existente é revisado e adequado para a telha de fibrocimento, com troca pontual das peças comprometidas."
          : p.telha === "colonial"
            ? "Um madeiramento novo de madeira tratada, com ripas, caibros e linhas no espaçamento da telha colonial, substitui o madeiramento antigo."
            : `Uma estrutura nova de madeira tratada, com terças no espaçamento indicado pelo fabricante das ${TELHAS[p.telha].nome}, substitui o madeiramento antigo.`,
    },
    {
      tipo: "projeto",
      titulo: {
        fibrocimento: "Cobertura · Telha de fibrocimento",
        sanduiche: "Cobertura · Telha sanduíche",
        colonial: "Cobertura · Telha colonial",
        ecologica: "Cobertura · Telha ecológica",
      }[p.telha],
      texto: {
        fibrocimento: `Os ${num(AREA)} m² recebem telha de fibrocimento sem amianto, com fixação e vedação.`,
        sanduiche: `Os ${num(AREA)} m² recebem telha sanduíche termoacústica: duas faces de aço com um núcleo isolante no meio, que reduz o calor e o barulho da chuva nos apartamentos de cima.`,
        colonial: `Os ${num(AREA)} m² recebem telhas cerâmicas coloniais novas, do mesmo tipo do telhado atual, assentadas sobre o madeiramento novo.`,
        ecologica: `Os ${num(AREA)} m² recebem telha ecológica ondulada, feita de embalagens recicladas (alumínio e polietileno): leve, resistente à umidade e com a face de alumínio refletindo parte do calor.`,
      }[p.telha],
    },
    {
      tipo: "projeto",
      titulo: "Arremates · Topos corrigidos e rufos novos",
      texto: `Os topos das paredes são corrigidos com argamassa de reboco para assentar o telhado e o rufo, e ${RUFO} m de rufo de chapa galvanizada (zinco) fecham todas as extremidades dos três blocos. É no encontro do telhado com a parede que a água entra. O rufo é metálico, e não de argamassa, porque a cobertura se movimenta com o calor e o rufo de argamassa se desplaca.`,
    },
    {
      tipo: "observacao",
      titulo: "Garantia",
      // Reginato, 16/12/2026: "a garantia só com troca total do material.
      // Telhado com muita patologia, por esse motivo não tem como dar
      // garantia usando a mesma estrutura."
      texto:
        p.madeira === "mantida"
          ? "O telhado atual tem muitas patologias, e por isso não há como dar garantia reaproveitando a estrutura existente: a garantia do telhado só é dada com a troca total do material. Esta proposta mantém o madeiramento e, por isso, não inclui garantia sobre o telhado."
          : "A garantia do telhado só é dada com a troca total do material, como nesta proposta: telhas, estrutura e rufos novos. O telhado atual tem muitas patologias, e por isso não há como dar garantia reaproveitando a estrutura existente.",
    },
    {
      tipo: "observacao",
      titulo: "Mão de obra e material separados",
      texto: "A tabela de serviços traz a mão de obra; a tabela de materiais, telhas, rufos, madeira, argamassa, andaimes, dutos e caçambas. Os preços seguem as composições da tabela SEINFRA-CE (versão 028) sempre que a tabela tem o serviço, com o código indicado na linha, e o BDI de 30%, com a nota fiscal, entra no fim de cada tabela. O resumo no topo mostra os dois totais e o total geral.",
    },
    {
      tipo: "observacao",
      titulo: "Trabalho em altura",
      texto: "O serviço segue a NR-35, com andaimes até 10 m de altura, equipe treinada e ancoragem. Andaimes e dutos coletores estão incluídos.",
    },
    {
      tipo: "observacao",
      titulo: "Medidas",
      texto: `A área considera as medidas em planta de cada bloco (${DESCRICAO_BLOCOS}). A medição em obra confirma a área inclinada do telhado antes do início, e a diferença é ajustada por escrito.`,
    },
    {
      tipo: "observacao",
      titulo: "Rotina do condomínio",
      texto: "A ordem dos blocos, os horários e o isolamento das áreas embaixo do telhado são combinados com a administração antes do início.",
    },
    { tipo: "etapa", titulo: "Aprovação e programação", texto: "O condomínio aprova a proposta, paga a entrada e combinamos a ordem dos blocos." },
    { tipo: "etapa", titulo: "Execução, bloco por bloco", texto: "Andaimes e dutos, retirada, estrutura, telhas, topos e rufos, um bloco de cada vez." },
    { tipo: "etapa", titulo: "Entrega", texto: "Limpeza da laje e das áreas de trabalho, vistoria com o síndico e pagamento do saldo." },
  ];
}

function normas(p: Proposta): string[] {
  return [
    "ABNT NBR 16280 / NBR 5674 — Reforma e manutenção de edificações: plano de reforma comunicado ao condomínio, isolamento das áreas de trabalho e destinação regular do entulho.",
    ...(TELHAS[p.telha].norma ? [TELHAS[p.telha].norma!] : []),
    ...(p.madeira === "nova"
      ? [
          p.telha === "colonial"
            ? "ABNT NBR 7190 — Estruturas de madeira: madeiramento dimensionado para o peso da telha cerâmica, com madeira tratada."
            : "ABNT NBR 7190 — Estruturas de madeira: terças dimensionadas para o vão e a carga da cobertura, com madeira tratada.",
        ]
      : []),
    "ABNT NBR 10844 — Instalações prediais de águas pluviais: rufos de chapa galvanizada arrematando todas as extremidades do telhado.",
    "NR-35 — Trabalho em altura: andaimes, ancoragem e equipe treinada.",
  ];
}

const enviados = new Set<string>();

async function gravar(p: Proposta) {
  // Preço sem BDI em cada linha e o BDI numa linha no fim de cada tabela,
  // como o Reginato pediu ("no final a gente bota só o BDI").
  const comBdi = (linhas: Linha[], grupo: string, sobre: string) => {
    const l = linhas.map((i) => ({ ...i, valor: r2(i.custo) }));
    const base = r2(l.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
    const bdi = r2(base * BDI);
    return [...l, { grupo, descricao: `BDI de 30% sobre ${sobre}`, quantidade: 1, unidade: "vb", custo: bdi, valor: bdi, observacao: undefined as string | undefined }];
  };
  const serv = comBdi(p.servicos, "7 · BDI", "a mão de obra: administração, impostos e nota fiscal, ferramentas e responsabilidade técnica");
  const mat = comBdi(p.materiais, "BDI", "os materiais: administração, impostos e nota fiscal, transporte e perdas");
  const mo = r2(serv.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const ma = r2(mat.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
  const total = r2(mo + ma);

  // Pagamento por bloco (Reginato, 13/12/2026): "o bloco A, 70%, e o resto
  // quando terminar; aí parte pro bloco B, a mesma coisa, e por último o D".
  // Cada linha (sem BDI) se divide entre os blocos: m² de telhado pela área,
  // rufo e topos pelo comprimento de rufo, e o fixo (andaime, dutos,
  // caçambas, limpeza final, madeira de troca) em partes iguais. O BDI é o
  // mesmo percentual em tudo. O último bloco fica com o resto, para a soma
  // bater no centavo com o total.
  const cota = (l: Linha, b: (typeof BLOCOS)[number]) =>
    l.quantidade === AREA ? b.area / AREA : l.unidade === "m" ? b.rufo / RUFO : 1 / BLOCOS.length;
  const linhasSemBdi = [...p.servicos, ...p.materiais];
  let acumulado = 0;
  const porBloco = BLOCOS.map((b, i) => {
    const ultimo = i === BLOCOS.length - 1;
    const valor = ultimo
      ? r2(total - acumulado)
      : r2(linhasSemBdi.reduce((s, l) => s + r2(l.quantidade * l.custo) * cota(l, b), 0) * (1 + BDI));
    acumulado = r2(acumulado + valor);
    const entrada = r2(valor * 0.7);
    return { ...b, valor, entrada, saldo: r2(valor - entrada) };
  });
  // Prazos do Reginato (13/12/2026): A 25, B 20 e D 20 dias úteis.
  const DIAS = [25, 20, 20];

  console.log(`\n${p.token}: mão de obra ${moeda(mo)} + material ${moeda(ma)} = ${moeda(total)}`);
  for (const b of porBloco) console.log(`  ${b.nome}: ${moeda(b.valor)} = ${moeda(b.entrada)} + ${moeda(b.saldo)}`);
  if (!GRAVAR) return;

  const cabecalho = {
    cliente_nome: "Condomínio Conjunto Residencial Otil",
    endereco: "Rua Silva Paulet, 2355, Aldeota, Fortaleza/CE",
    objeto: p.objeto,
    senha: "Otil2026",
    validade_dias: 20,
    valor_fechado: null,
    prazo: "13 semanas · 65 dias úteis (91 dias corridos)",
    entrada_percentual: 70,
    parcelas: 2,
    pagamento_por_modulo: true,
    pagamento: "por bloco, na ordem A, B e D: 70% no início e 30% na conclusão de cada um",
    marca: "rd",
    apresentacao: p.apresentacao,
    intro_custos: "Mão de obra, item a item, na ordem de execução, pelos preços da tabela SEINFRA-CE onde ela tem o serviço, com o BDI de 30% na última linha. O material está na tabela seguinte, separado, também com o BDI no fim.",
    nota_custos: `Mão de obra de ${moeda(mo)} e material de ${moeda(ma)}, já com o BDI de 30%, que inclui a nota fiscal e a responsabilidade técnica, total de ${moeda(total)}. Andaimes até 10 m, dutos coletores, caçambas e limpeza da laje de cobertura estão incluídos. Pagamento por bloco, na ordem da obra: ${porBloco.map((b) => `${b.nome} ${moeda(b.valor)}`).join(", ")}, cada um com 70% no início e 30% na conclusão.`,
    midias_titulo: null,
    midias_texto: "Registro dos blocos A, B e D antes da obra: telhas coloniais quebradas e deslocadas, e topos das paredes com a argamassa se desfazendo.",
  };

  const { data: existente } = await sb.from("orc_orcamentos").select("id").eq("token", p.token).maybeSingle();
  let id: string;
  if (existente) {
    id = existente.id;
    await sb.from("orc_orcamentos").update(cabecalho).eq("id", id);
    for (const t of ["orc_itens", "orc_secoes", "orc_normas", "orc_materiais", "orc_midias", "orc_modulos"] as const) {
      await sb.from(t).delete().eq("orcamento_id", id);
    }
  } else {
    const { data, error } = await sb.from("orc_orcamentos").insert({ org_id: ORG, token: p.token, ...cabecalho }).select("id").single();
    if (error) throw new Error(`${p.token}: ${error.message}`);
    id = data.id;
  }

  const e1 = await sb.from("orc_itens").insert(
    serv.map((i, n) => ({ orcamento_id: id, grupo: i.grupo, position: n + 1, descricao: i.descricao, observacao: i.observacao ?? null, quantidade: i.quantidade, unidade: i.unidade, valor_unitario: i.valor, origem: "humano" as const })),
  );
  if (e1.error) throw new Error(`itens: ${e1.error.message}`);
  const e0 = await sb.from("orc_modulos").insert(
    porBloco.map((b, n) => ({
      orcamento_id: id,
      position: n + 1,
      nome: b.nome,
      prazo: `${DIAS[n]} dias úteis`,
      valor: b.valor,
      percentual: r2((b.valor / total) * 100),
    })),
  );
  if (e0.error) throw new Error(`módulos: ${e0.error.message}`);
  const e2 = await sb.from("orc_materiais").insert(
    mat.map((i, n) => ({ orcamento_id: id, grupo: i.grupo, position: n + 1, descricao: i.descricao, quantidade: i.quantidade, unidade: i.unidade, valor: i.valor })),
  );
  if (e2.error) throw new Error(`materiais: ${e2.error.message}`);
  const e3 = await sb.from("orc_secoes").insert(
    secoes(p).map((s, n) => ({ orcamento_id: id, tipo: s.tipo, position: n + 1, titulo: s.titulo, texto: s.texto, origem: "humano" as const })),
  );
  if (e3.error) throw new Error(`seções: ${e3.error.message}`);
  const e4 = await sb.from("orc_normas").insert(normas(p).map((texto, n) => ({ orcamento_id: id, position: n + 1, texto })));
  if (e4.error) throw new Error(`normas: ${e4.error.message}`);

  // Os arquivos sobem uma vez, numa pasta comum aos dois documentos.
  let pos = 0;
  for (const bloco of BLOCOS) {
    for (const m of MIDIAS_POR_BLOCO[bloco.nome] ?? []) {
      const video = m.arquivo.endsWith(".mp4");
      pos += 1;
      const destino = `otil-telhado/${String(pos).padStart(2, "0")}-${bloco.nome.toLowerCase().replace(" ", "-")}.${video ? "mp4" : "jpg"}`;
      if (!enviados.has(destino)) {
        const caminho = `${MIDIA_DIR}/${m.arquivo}`;
        if (!existsSync(caminho)) throw new Error(`não achei ${m.arquivo}`);
        const up = await sb.storage.from(BUCKET).upload(destino, readFileSync(caminho), { contentType: video ? "video/mp4" : "image/jpeg", upsert: true });
        if (up.error) throw new Error(`${m.arquivo}: ${up.error.message}`);
        enviados.add(destino);
      }
      const e5 = await sb.from("orc_midias").insert({
        orcamento_id: id,
        tipo: video ? "video" : "foto",
        storage_path: destino,
        legenda: m.legenda ?? null,
        grupo: bloco.nome,
        position: pos,
      });
      if (e5.error) throw new Error(`mídia: ${e5.error.message}`);
    }
  }
  console.log(`  gravado · ${pos} mídias`);
}

async function main() {
  console.log(`área ${num(AREA)} m² · rufo ${RUFO} m`);
  for (const p of PROPOSTAS) await gravar(p);
  if (!GRAVAR) console.log("\nNada gravado. Rode com --gravar.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
