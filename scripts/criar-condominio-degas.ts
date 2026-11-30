/**
 * Condomínio Edifício Degas: muro do estacionamento, rampa da garagem,
 * pergolado, recepção e fachada inferior, muro da quadra.
 *
 * **Só mão de obra, exceto a rampa**, que leva material e mão de obra —
 * ajuste do Reginato em 19/11/2026, com 20% de BDI embutido nos preços. Na mesma revisão, a rampa subiu de
 * R$ 160,00 para R$ 220,00/m² e a demolição de R$ 35,00 para R$ 45,00 —
 * piso frisado, em duas etapas, numa área difícil de trabalhar —, e a massa
 * do forro passou a ser correção parcial, cerca de 15% da área.
 *
 * **Os preços seguem o que o Reginato fixou em novembro**: piso de concreto a
 * R$ 131,00/m² sem brita (Gleison), cimento a R$ 50,00 e 20% de andaime,
 * betoneira e insumos numa linha só. Aqui o andaime pesa: o muro da entrada
 * tem 9,78 m de altura e o próprio levantamento diz que precisa.
 *
 * O resto é estimativa da RD, sobre a tabela de mão de obra 2025 + 10%:
 *
 * - pintura externa acrílica a R$ 42,00/m² (R$ 33,00 de tabela + material);
 * - pintura interna a R$ 31,00/m² e de forro a R$ 36,00/m², como na capela;
 * - massa corrida no forro a R$ 30,00/m²;
 * - rampa a R$ 160,00/m²: os R$ 137,00 do piso de concreto com brita, mais a
 *   malha POP 10 × 10, mais pesada que a 15 × 15, e o acabamento frisado;
 * - recuperação do pergolado a R$ 160,00/m² de projeção: tirar o concreto
 *   solto, tratar a ferragem com inibidor de corrosão e preencher com graute.
 *
 * **Duas áreas são premissa.** O levantamento não mede quanto reboco do muro
 * está danificado: entram 10% da área, 43,05 m², para retirada e correção e
 * para a textura. E não conta as vigotas do pergolado: o preço é por m² de
 * projeção, 31,00 m².
 *
 * **Três parcelas iguais**, entrada e as demais pelo tempo de execução, como
 * pedido: a segunda ao fim da semana 3, a terceira na entrega.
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
const TOKEN = "condominio-degas";

const r2 = (n: number) => Math.round(n * 100) / 100;
const moeda = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* As medidas do levantamento. */
const MURO_ENTRADA = r2(33.47 * 9.78 + 14.78 * 6.98);
const MURO_REPARO = r2(MURO_ENTRADA * 0.1);
const RAMPA = r2(14.3 * 4.39);
const PERGOLADO = r2(8.31 * 3.73);
const FORRO = r2(6.81 * 10.64);
// Correção parcial: só alguns pontos, cerca de 15% do forro (Reginato, 19/11).
const FORRO_MASSA = r2(FORRO * 0.15);
const RECEPCAO = r2(4.19 * 13.99);
const FACHADA = r2(4.19 * 16.03);
const MURO_QUADRA = r2(20 * 1.4 + 6.33 * 1.92);
const CHAPIM = 26.33;

const G1 = "1 · Muro externo da entrada do estacionamento";
const G2 = "2 · Rampa da garagem";
const G3 = "3 · Pergolado de concreto";
const G4 = "4 · Recepção e fachada inferior";
const G5 = "5 · Muro da quadra";
const G6 = "6 · Entrega";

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
    descricao: "Retirada do reboco danificado e correção com reboco novo, nos trechos comprometidos",
    quantidade: MURO_REPARO,
    unidade: "m²",
    valor: 65,
    observacao: "Somente mão de obra. Área assumida: 10% do muro; a medição em obra confirma a área real.",
  },
  {
    grupo: G1,
    descricao: "Correção da textura nos trechos refeitos, igualando à textura existente",
    quantidade: MURO_REPARO,
    unidade: "m²",
    valor: 37,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G1,
    descricao: "Pintura do muro com tinta acrílica, duas demãos (33,47 × 9,78 m e 14,78 × 6,98 m)",
    quantidade: MURO_ENTRADA,
    unidade: "m²",
    valor: 33,
    observacao: "Somente mão de obra: a tinta é fornecida pelo condomínio.",
  },
  {
    grupo: G2,
    descricao: "Demolição do piso da rampa (14,30 × 4,39 m)",
    quantidade: RAMPA,
    unidade: "m²",
    valor: 45,
  },
  {
    grupo: G2,
    descricao:
      "Contrapiso novo de concreto armado com malha POP 10 × 10, com acabamento frisado no mesmo modelo do existente, executado em duas etapas, um lado de cada vez, para manter a única saída dos carros",
    quantidade: RAMPA,
    unidade: "m²",
    valor: 220,
    observacao: "Material incluído: cimento, areia, brita e malha POP.",
  },
  {
    grupo: G2,
    descricao: "Caçamba licenciada para descarte do entulho da rampa",
    quantidade: 2,
    unidade: "caçamba",
    valor: 420,
  },
  {
    grupo: G3,
    descricao:
      "Recuperação das vigotas: retirada de todo o concreto solto, limpeza e tratamento das ferragens com inibidor de corrosão e preenchimento com graute estrutural (8,31 × 3,73 m)",
    quantidade: PERGOLADO,
    unidade: "m²",
    valor: 110,
    observacao: "Somente mão de obra, por m² de projeção do pergolado. Graute, inibidor de corrosão e ponte de aderência são fornecidos pelo condomínio.",
  },
  {
    grupo: G4,
    descricao: "Correção parcial do forro de gesso com massa corrida e lixamento, nos pontos danificados",
    quantidade: FORRO_MASSA,
    unidade: "m²",
    valor: 23,
    observacao: "Somente mão de obra.",
  },
  {
    grupo: G4,
    descricao: "Pintura do forro (6,81 × 10,64 m)",
    quantidade: FORRO,
    unidade: "m²",
    valor: 30,
    observacao: "Somente mão de obra: a tinta é fornecida pelo condomínio.",
  },
  {
    grupo: G4,
    descricao: "Pintura das paredes da recepção (4,19 × 13,99 m)",
    quantidade: RECEPCAO,
    unidade: "m²",
    valor: 25,
    observacao: "Somente mão de obra: a tinta é fornecida pelo condomínio.",
  },
  {
    grupo: G4,
    descricao: "Pintura das paredes da fachada inferior com tinta acrílica (4,19 × 16,03 m)",
    quantidade: FACHADA,
    unidade: "m²",
    valor: 33,
    observacao: "Somente mão de obra: a tinta é fornecida pelo condomínio.",
  },
  {
    grupo: G5,
    descricao: "Pintura do muro da quadra com tinta acrílica (20,00 × 1,40 m e 6,33 × 1,92 m)",
    quantidade: MURO_QUADRA,
    unidade: "m²",
    valor: 33,
    observacao: "Somente mão de obra: a tinta é fornecida pelo condomínio.",
  },
  {
    grupo: G5,
    descricao: "Pintura do chapim do muro",
    quantidade: CHAPIM,
    unidade: "m",
    valor: 10,
  },
  {
    grupo: G6,
    descricao: "Limpeza final das áreas de trabalho e entrega",
    quantidade: 1,
    unidade: "serv",
    valor: 450,
  },
];

/*
 * Acréscimo de 20% no geral, o BDI, pedido do Reginato em 19/11/2026: em vez
 * de uma linha separada de equipamentos, os 20% entram no preço de cada
 * serviço — andaime, betoneira, ferramentas e insumos auxiliares estão
 * dentro deles. Os valores acima são o custo; os do documento, custo × 1,20.
 */
const BDI = 1.2;
const SOMA_SERVICOS = r2(SERVICOS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
const ITENS: Item[] = SERVICOS.map((i) => ({ ...i, valor: r2(i.valor * BDI) }));

const TOTAL = r2(ITENS.reduce((s, i) => s + r2(i.quantidade * i.valor), 0));
// Mesma conta que o documento faz: três iguais, a última leva o centavo.
const PARCELA = r2(TOTAL / 3);
const ULTIMA = r2(TOTAL - 2 * PARCELA);

const CABECALHO = {
  cliente_nome: "Condomínio Edifício Degas",
  endereco: "Rua Canuto de Aguiar, 707, Meireles, Fortaleza/CE",
  objeto: "Recuperação de muros, rampa da garagem, pergolado e pintura da recepção",
  senha: "Degas2026",
  validade_dias: 20,
  valor_fechado: null,
  prazo: "6 semanas · 30 dias úteis (42 dias corridos)",
  // Com três parcelas o documento divide em partes iguais e ignora o número;
  // ele só precisa existir para a seção de pagamento aparecer.
  entrada_percentual: 34,
  parcelas: 3,
  pagamento: `três parcelas: ${moeda(PARCELA)} na entrada, ${moeda(PARCELA)} ao fim da semana 3 e ${moeda(ULTIMA)} na entrega`,
  marca: "rd",
  apresentacao:
    "Recuperação das áreas comuns do condomínio: correção do reboco e pintura do muro da entrada do estacionamento, demolição e contrapiso novo da rampa da garagem, recuperação estrutural das vigotas do pergolado, correção e pintura do forro e das paredes da recepção e da fachada inferior, e pintura do muro e do chapim da quadra. Somente mão de obra, exceto a rampa da garagem, que inclui material e mão de obra.",
  intro_custos:
    "Os serviços estão item a item, por área do condomínio, com quantidade e preço de cada um. Os valores são de mão de obra, exceto a rampa, que inclui material; andaime, betoneira, ferramentas e insumos auxiliares já estão nos preços.",
  nota_custos: `Somente mão de obra, exceto a rampa da garagem, que inclui material e mão de obra. O material dos demais serviços — tintas, massa, textura, argamassa, graute e inibidor de corrosão — é fornecido pelo condomínio, e a RD informa as quantidades. A rampa é executada em duas etapas, um lado de cada vez, para manter a única saída dos carros. Andaime, betoneira, ferramentas e insumos auxiliares ficam por conta da RD e já estão nos preços. A área de reboco danificado do muro da entrada entra estimada em 10% do muro e é confirmada em obra. Pagamento em três parcelas: ${moeda(PARCELA)} na entrada, ${moeda(PARCELA)} ao fim da semana 3 e ${moeda(ULTIMA)} na entrega.`,
};

type Secao = { tipo: "projeto" | "observacao" | "etapa"; titulo: string; texto: string };

const SECOES: Secao[] = [
  {
    tipo: "projeto",
    titulo: "Muro da entrada · Reboco são antes da tinta",
    texto: `O reboco danificado sai e é refeito, a textura é corrigida para igualar à existente, e só então os ${num(MURO_ENTRADA)} m² do muro recebem tinta acrílica. Com quase 10 m de altura, o trabalho é feito em andaime.`,
  },
  {
    tipo: "projeto",
    titulo: "Rampa · Piso novo, frisado como o atual",
    texto: `O piso da rampa está danificado demais para correção. Ele é demolido, e os ${num(RAMPA)} m² recebem contrapiso de concreto armado com malha POP 10 × 10 e acabamento frisado no mesmo modelo do existente, para os carros não derraparem.`,
  },
  {
    tipo: "projeto",
    titulo: "Pergolado · Concreto desplacado recuperado",
    texto:
      "Nas vigotas, todo o concreto solto é retirado até expor a ferragem. A ferragem é limpa e tratada contra a corrosão, e o volume perdido é recomposto com graute estrutural. Pintar por cima sem isso só esconderia a ferrugem, que voltaria a estufar o concreto.",
  },
  {
    tipo: "projeto",
    titulo: "Recepção e fachada · Acabamento renovado",
    texto: `O forro de gesso recebe correção com massa corrida e lixamento só nos pontos danificados, cerca de 15% da área, antes da pintura. As paredes da recepção e da fachada inferior são pintadas, a fachada com tinta acrílica, própria para área externa.`,
  },
  {
    tipo: "projeto",
    titulo: "Quadra · Muro e chapim",
    texto: `Pintura dos ${num(MURO_QUADRA)} m² do muro ao lado da quadra e dos ${num(CHAPIM)} m de chapim.`,
  },
  {
    tipo: "observacao",
    titulo: "Rampa liberada em metades",
    texto:
      "A rampa é feita em duas metades, para os carros continuarem entrando e saindo pela outra. Cada metade fica interditada até o concreto ganhar resistência, e a programação é combinada com a administração do condomínio.",
  },
  {
    tipo: "observacao",
    titulo: "Áreas a confirmar em obra",
    texto: `A área de reboco danificado do muro da entrada entra estimada em ${num(MURO_REPARO)} m², 10% do muro. A medição em obra confirma o número antes do início, e a diferença é ajustada por escrito.`,
  },
  {
    tipo: "observacao",
    titulo: "Material só na rampa",
    texto:
      "Só a rampa da garagem inclui material: cimento, areia, brita e malha POP. Nos demais serviços o material — tintas, massa, textura, argamassa, graute e inibidor de corrosão — é fornecido pelo condomínio, e a RD passa a lista com as quantidades antes do início. Andaime, betoneira e ferramentas são por conta da RD.",
  },
  {
    tipo: "observacao",
    titulo: "Rotina do condomínio",
    texto:
      "Horários de trabalho, isolamento das áreas e circulação dos moradores seguem o regulamento do condomínio e são combinados com a administração antes do início.",
  },
  {
    tipo: "etapa",
    titulo: "Aprovação e programação",
    texto: "O condomínio aprova a proposta, paga a entrada e combinamos com a administração a ordem das áreas.",
  },
  {
    tipo: "etapa",
    titulo: "Execução",
    texto: "Muro, pergolado, rampa, recepção e quadra, na ordem do cronograma.",
  },
  {
    tipo: "etapa",
    titulo: "Entrega",
    texto: "Limpeza final, vistoria com o síndico e pagamento da última parcela.",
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
    titulo: "Mobilização, muro da entrada e pergolado",
    fisico: [
      "Montagem do andaime no muro da entrada",
      "Retirada do reboco danificado e reboco novo",
      "Pergolado: retirada do concreto solto e tratamento das ferragens",
    ],
    financeiro: PARCELA,
    marco: "1ª parcela, na entrada",
    critico: true,
  },
  {
    semana: 2,
    titulo: "Muro da entrada e pergolado",
    fisico: [
      "Correção da textura do muro",
      "Início da pintura do muro",
      "Pergolado: preenchimento com graute estrutural",
    ],
    financeiro: null,
    marco: null,
    critico: true,
  },
  {
    semana: 3,
    titulo: "Pintura do muro e primeira metade da rampa",
    fisico: [
      "Conclusão da pintura do muro da entrada",
      "Rampa: demolição e contrapiso frisado da primeira metade",
    ],
    financeiro: PARCELA,
    marco: "2ª parcela: muro da entrada e pergolado concluídos",
    critico: true,
  },
  {
    semana: 4,
    titulo: "Segunda metade da rampa e forro",
    fisico: [
      "Rampa: demolição e contrapiso frisado da segunda metade",
      "Recepção: correção do forro com massa corrida e lixamento",
    ],
    financeiro: null,
    marco: null,
    critico: true,
  },
  {
    semana: 5,
    titulo: "Recepção, fachada e quadra",
    fisico: [
      "Pintura do forro e das paredes da recepção",
      "Pintura da fachada inferior",
      "Pintura do muro e do chapim da quadra",
    ],
    financeiro: null,
    marco: null,
    critico: false,
  },
  {
    semana: 6,
    titulo: "Liberação da rampa e entrega",
    fisico: [
      "Cura do concreto e liberação da rampa",
      "Desmontagem do andaime e limpeza final",
      "Vistoria com o síndico",
    ],
    financeiro: ULTIMA,
    marco: "3ª parcela, na entrega",
    critico: false,
  },
];

const NORMAS = [
  "ABNT NBR 16280 / NBR 5674 — Reforma e manutenção de edificações: plano de reforma comunicado ao condomínio, isolamento das áreas de trabalho e destinação regular do entulho.",
  "ABNT NBR 6118 / NBR 14931 — Estruturas de concreto: recuperação das vigotas do pergolado com tratamento das armaduras e graute, e execução do contrapiso armado da rampa, com cura antes da liberação.",
  "ABNT NBR 13245 — Execução de pinturas em edificações: preparo da superfície, correção do substrato e aplicação das demãos.",
  "NR-35 — Trabalho em altura: andaime, ancoragem e equipe treinada para o muro da entrada.",
];

async function main() {
  console.log(`\n${TOKEN}: muro ${num(MURO_ENTRADA)} m² (reparo ${num(MURO_REPARO)}), rampa ${num(RAMPA)}, pergolado ${num(PERGOLADO)}, forro ${num(FORRO)}, recepção ${num(RECEPCAO)}, fachada ${num(FACHADA)}, quadra ${num(MURO_QUADRA)}`);
  for (const i of ITENS) {
    console.log(`  ${String(i.quantidade).padStart(7)} ${i.unidade.padEnd(8)} × ${moeda(i.valor).padStart(11)} = ${moeda(r2(i.quantidade * i.valor)).padStart(13)}  ${i.descricao.slice(0, 44)}…`);
  }
  console.log(`  custo ${moeda(SOMA_SERVICOS)} × 1,20 de BDI = ${moeda(TOTAL)}`);
  console.log(`  parcelas ${moeda(PARCELA)} + ${moeda(PARCELA)} + ${moeda(ULTIMA)}`);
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
