import { totalDaLinha } from "@/lib/orcamento/arredondar";
import { moeda, numero } from "@/lib/orcamento/formato";
import { lerMarca } from "@/lib/orcamento/marcas";
import { AceiteDoCliente } from "./aceite-do-cliente";
import { BotaoImprimir } from "./botao-imprimir";
import {
  contaPreenchida,
  contratoPreenchido,
  type Empreiteira,
} from "@/lib/admin/empreiteira";
import type {
  DocumentoPublicado,
  ItemPublicado,
} from "@/lib/orcamento/publicacao";

/**
 * O orçamento como o cliente vê, na marca de quem executa a obra.
 *
 * As classes aqui (`wrap`, `cost-table`, `total-bar`, `spec-card`) são do
 * `brand.css` original de orcamentos.rd.eng.br, carregado como folha externa —
 * não são Tailwind. Aquele sistema é canônico e a impressão A4 dele já passou
 * por três armadilhas resolvidas: a logo esticada pelo flex da capa, o `h1`
 * global vencendo o branco do título, e a margem "nenhuma" do Chrome
 * descartando o `@page`. Traduzir para utilitários seria reabrir as três.
 *
 * Não existe custo nesta árvore. O objeto que chega aqui vem de
 * `orc_publicacoes.dados`, e `montarDocumento` já o deixou de fora.
 */

const DATA_BR = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function porExtenso(iso: string) {
  return DATA_BR.format(new Date(iso));
}

function validoAte(iso: string, dias: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + dias);
  return DATA_BR.format(d);
}

const NOMES = ["", "uma", "duas", "três", "quatro", "cinco", "seis"];
function porNome(n: number) {
  return NOMES[n] ?? String(n);
}

type Parcela = {
  valor: number;
  percentual: number;
  quando: React.ReactNode;
  /** Pagamento por etapa: o módulo a que a parcela pertence ("Bloco A"). */
  etapa?: string;
};

/**
 * Pagamento por etapa: cada módulo da seção 2 em duas parcelas, a entrada no
 * início dele e o saldo ao terminar — "o bloco A, 70%, e o resto quando
 * terminar; aí parte pro bloco B".
 *
 * Nulo quando não dá para montar com segurança: algum módulo sem valor, ou
 * módulos que não somam o total (com um real de folga para arredondamento).
 * Nesse caso o documento volta à entrada e saldo sobre o total.
 *
 * O saldo da última etapa é o resto da subtração, pela mesma razão de
 * `montarParcelas`: a soma tem de bater no centavo com o total geral.
 */
function montarParcelasPorEtapa(
  total: number,
  entradaPercentual: number,
  modulos: Array<{ nome: string; valor: number | null }>,
): Parcela[] | null {
  if (modulos.length < 2 || modulos.some((m) => m.valor === null)) return null;
  const soma = modulos.reduce((s, m) => s + (m.valor ?? 0), 0);
  if (Math.abs(soma - total) > 1) return null;

  const parcelas: Parcela[] = [];
  let pago = 0;
  modulos.forEach((m, i) => {
    const ultima = i === modulos.length - 1;
    const valor = ultima ? Math.round((total - pago) * 100) / 100 : (m.valor ?? 0);
    const entrada = Math.round(valor * entradaPercentual) / 100;
    const saldo = Math.round((valor - entrada) * 100) / 100;
    pago += entrada + saldo;
    parcelas.push(
      {
        valor: entrada,
        percentual: entradaPercentual,
        etapa: m.nome,
        quando: (
          <>
            No <b>início do {m.nome}</b>
            {i === 0 ? ", na aprovação e mobilização da equipe." : ", logo depois da entrega do anterior."}
          </>
        ),
      },
      {
        valor: saldo,
        percentual: 100 - entradaPercentual,
        etapa: m.nome,
        quando: (
          <>
            Na <b>conclusão do {m.nome}</b>, com a vistoria{ultima ? " final" : ""} com você.
          </>
        ),
      },
    );
  });
  return parcelas;
}

/**
 * As parcelas do pagamento, em dinheiro.
 *
 * Com duas, quem manda é o `entradaPercentual` — é o combinado de sempre, 50/50
 * ou 70/30. Acima disso são iguais, porque foi assim que o Rodrigo fechou com o
 * Bismarck: quatro partes iguais, uma no início e as outras a cada quinze dias.
 *
 * **A última parcela é o resto da subtração, não o seu próprio percentual.**
 * Calcular cada uma por fora deixa o total um ou dois centavos diferente da
 * tabela logo acima, e o cliente confere na calculadora.
 */
function montarParcelas(
  total: number,
  entradaPercentual: number | null,
  quantas: number,
): Parcela[] {
  const inicio = (
    <>
      No <b>início da obra</b>, na aprovação e mobilização da equipe.
    </>
  );
  const fim = (
    <>
      No <b>final da obra</b>, na entrega e vistoria com você.
    </>
  );

  if (quantas <= 2) {
    const pct = entradaPercentual ?? 50;
    const entrada = Math.round(total * pct) / 100;
    return [
      { valor: entrada, percentual: pct, quando: inicio },
      { valor: total - entrada, percentual: 100 - pct, quando: fim },
    ];
  }

  const cada = Math.round((total / quantas) * 100) / 100;
  const pct = Math.round((100 / quantas) * 100) / 100;
  return Array.from({ length: quantas }, (_, i) => {
    const ultima = i === quantas - 1;
    return {
      valor: ultima ? Math.round((total - cada * i) * 100) / 100 : cada,
      percentual: pct,
      quando:
        i === 0 ? inicio : ultima ? fim : (
          <>
            <b>Durante a obra</b>, conforme o combinado.
          </>
        ),
    };
  });
}

/**
 * A tabela de custos de um conjunto de itens.
 *
 * Existe como componente porque agora é desenhada duas vezes: uma na seção de
 * detalhamento, e outra dentro de cada opção de material — e as duas têm que
 * ser a mesma tabela, com o mesmo cabeçalho de grupo e as mesmas colunas.
 */
function TabelaDeCustos({
  itens,
  mostraValores,
}: {
  itens: ItemPublicado[];
  mostraValores: boolean;
}) {
  /**
   * **Subtotal ao fim de cada grupo**, que a estrutura canônica pede desde
   * sempre — "subtotal por disciplina ao fim de cada grupo" — e que a tabela
   * nunca desenhou. Sem ele, o cliente que quer saber quanto custa a pintura
   * precisa somar sete linhas na calculadora.
   *
   * Só sai quando o grupo tem preço: grupo inteiro sem valor fecharia com um
   * "Subtotal R$ 0,00" que não é verdade — é ausência de preço, não preço
   * zero.
   */
  const linhas: Array<
    | { tipo: "grupo"; nome: string }
    | { tipo: "item"; item: ItemPublicado }
    | { tipo: "subtotal"; nome: string; valor: number }
  > = [];

  let grupoAtual: string | null = null;
  let somaDoGrupo = 0;
  let precificados = 0;

  const fecharGrupo = () => {
    if (grupoAtual !== null && precificados > 0) {
      linhas.push({ tipo: "subtotal", nome: grupoAtual, valor: somaDoGrupo });
    }
    somaDoGrupo = 0;
    precificados = 0;
  };

  for (const item of itens) {
    if (item.grupo && item.grupo !== grupoAtual) {
      fecharGrupo();
      grupoAtual = item.grupo;
      linhas.push({ tipo: "grupo", nome: item.grupo });
    }
    linhas.push({ tipo: "item", item });
    if (item.total !== null) {
      somaDoGrupo += item.total;
      precificados += 1;
    }
  }
  fecharGrupo();

  return (
    <div className="cost-wrap">
      <table className="cost-table">
        <thead>
          <tr>
            <th>Item</th>
            <th className="ct-num">Qtd.</th>
            <th>Unid.</th>
            {mostraValores && <th className="ct-num">Vlr. unitário</th>}
            {mostraValores && <th className="ct-num">Total</th>}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) =>
            linha.tipo === "grupo" ? (
              <tr className="ct-group" key={`g${i}`}>
                <td colSpan={mostraValores ? 5 : 3}>{linha.nome}</td>
              </tr>
            ) : linha.tipo === "subtotal" ? (
              <tr className="ct-subtotal" key={`s${i}`}>
                <td colSpan={mostraValores ? 4 : 2}>Subtotal · {linha.nome}</td>
                <td className="num total">{moeda(linha.valor)}</td>
              </tr>
            ) : (
              <tr key={`i${i}`}>
                <td>
                  {linha.item.descricao}
                  {linha.item.observacao && (
                    <span className="ct-obs">{linha.item.observacao}</span>
                  )}
                </td>
                <td className="num">
                  {linha.item.quantidade === null
                    ? "—"
                    : numero(linha.item.quantidade)}
                </td>
                <td className="unit">{linha.item.unidade ?? "—"}</td>
                {/* Medida que falta é travessão; preço que falta é "a
                    definir". A distinção não é estilo: travessão na coluna de
                    valor deixa o cliente ler "não se cobra por isto", e a
                    tabela de materiais já escreve "a definir" desde que
                    nasceu. */}
                {mostraValores && (
                  <td className="num">
                    {linha.item.valorUnitario === null
                      ? "a definir"
                      : moeda(linha.item.valorUnitario)}
                  </td>
                )}
                {mostraValores && (
                  <td className="num total">
                    {linha.item.total === null
                      ? "a definir"
                      : moeda(linha.item.total)}
                  </td>
                )}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Um vídeo com a legenda logo embaixo. Antes, com mais de um vídeo, todas as
 * legendas saíam juntas depois do último, e ninguém sabia qual era de qual.
 */
function BlocoDeVideo({ midia }: { midia: { url: string; legenda: string | null } }) {
  return (
    <div>
      <div className="media-video-wrap">
        <video
          controls
          muted
          playsInline
          preload="metadata"
          aria-label={midia.legenda ?? "Vídeo da situação atual da obra"}
        >
          <source src={midia.url} type="video/mp4" />
        </video>
      </div>
      {midia.legenda && <p className="media-cap video-cap">{midia.legenda}</p>}
    </div>
  );
}

export function DocumentoDoCliente({
  documento,
  token,
  jaAprovado,
  aceite,
  empreiteira,
}: {
  documento: DocumentoPublicado;
  token: string;
  jaAprovado: boolean;
  /** Quem aceitou e quando, para o comprovante. Nulo enquanto ninguém aceitou. */
  aceite?: { nome: string | null; em: string | null } | null;
  /** Do Perfil. O logotipo dela vence o do tema, e é o que faz o white
   *  label existir para quem não é a RD. */
  empreiteira?: Empreiteira;
}) {
  const tema = lerMarca(documento.marca);

  // O tema continua mandando na folha de estilo e nas cores; só o logotipo e o
  // nome passam a poder vir da empreiteira. Sem isso, qualquer construtora que
  // não fosse a RD assinava o documento com a marca da RD.
  const marca = {
    ...tema,
    nome: empreiteira?.nome ?? tema.nome,
    logo: empreiteira?.logo ?? tema.logo,
  };
  const itemizado = documento.valorFechado === null;

  /**
   * Com opções de material não existe **um** total.
   *
   * A soma das duas seria um número que ninguém vai pagar: o cliente escolhe
   * uma. Onde o documento precisa de um número só — o cartão do topo, as
   * parcelas, o aceite — vale a opção mais barata, e o cartão mostra a faixa.
   */
  const opcoes = documento.opcoes;
  const totais = opcoes.map((o) => o.total);
  const menorOpcao = totais.length > 0 ? Math.min(...totais) : null;
  const maiorOpcao = totais.length > 0 ? Math.max(...totais) : null;
  const totalDeReferencia = menorOpcao ?? documento.total;

  /**
   * A estimativa de material, quando o orçamento separa mão de obra de
   * material.
   *
   * O valor **não** é guardado: sai do percentual sobre a soma da planilha. Se
   * fosse gravado, um item alterado deixaria os dois números discordando, e o
   * cliente confere na calculadora.
   *
   * Com material, o "Total geral" da planilha passa a ser o total da mão de
   * obra, e o total geral de verdade fica na segunda tabela — senão o mesmo
   * rótulo apareceria duas vezes com números diferentes.
   */
  const pctMaterial = documento.materialPercentual;
  const materiais = documento.materiais;
  // Com a lista discriminada, o valor é a soma dela — não o percentual
  // aplicado de novo sobre o total. Recalcular aqui faria a tabela e o
  // rodapé discordarem em centavos.
  const valorMaterial =
    materiais.length > 0
      ? materiais.reduce(
          (acc, m) => acc + totalDaLinha(m.valor, m.quantidade),
          0,
        )
      : pctMaterial !== null && pctMaterial > 0
        ? Math.round(documento.total * pctMaterial) / 100
        : 0;
  /**
   * A lista de materiais aparece **pela existência da lista**, não pelo
   * total dela.
   *
   * Era `valorMaterial > 0`, e com isso uma obra cujos materiais ainda não
   * foram cotados perdia a segunda tabela inteira: o cliente lia a proposta
   * sem saber que havia material previsto, e o Reginato não tinha onde
   * precificar. Lista com preço pendente é informação; lista escondida é
   * ausência.
   */
  const separaMaterial = materiais.length > 0 || valorMaterial > 0;
  const materialPrecificado = materiais.some((m) => m.valor !== null);
  const materialPendente =
    materiais.length > 0 && materiais.some((m) => m.valor === null);
  const maoDeObraPendente = documento.itens.some(
    (i) => i.valorUnitario === null,
  );
  /** Só existe total geral quando nenhuma das duas tabelas tem pendência. */
  const totalGeralFechado = !maoDeObraPendente && !materialPendente;
  /** O que não tem número não ganha número: nunca R$ 0,00 no lugar. */
  const aDefinir = "a definir";

  /** As linhas da tabela de material, agrupadas pela etapa e com subtotal. */
  const linhasDeMaterial: Array<
    | { tipo: "grupo"; nome: string }
    | { tipo: "material"; material: (typeof materiais)[number] }
    | { tipo: "subtotal"; nome: string; valor: number }
  > = [];
  {
    let grupo: string | null = null;
    let soma = 0;
    let precificados = 0;
    // Mesma regra da tabela de mão de obra: etapa sem nenhum preço fecharia
    // com "Subtotal R$ 0,00", que não é preço zero — é preço ausente.
    const fechar = () => {
      if (grupo !== null && precificados > 0) {
        linhasDeMaterial.push({ tipo: "subtotal", nome: grupo, valor: soma });
      }
      soma = 0;
      precificados = 0;
    };
    for (const m of materiais) {
      const g = m.grupo ?? "Materiais";
      if (g !== grupo) {
        fechar();
        grupo = g;
        linhasDeMaterial.push({ tipo: "grupo", nome: g });
      }
      linhasDeMaterial.push({ tipo: "material", material: m });
      if (m.valor !== null) {
        soma += totalDaLinha(m.valor, m.quantidade);
        precificados += 1;
      }
    }
    fechar();
  }
  const totalComMaterial = documento.total + valorMaterial;
  const mostraValores = documento.itens.some((i) => i.valorUnitario !== null);

  // Seções 2 e 4. As duas somem inteiras quando ninguém preencheu — regra do
  // produto, não detalhe de implementação: nem toda obra tem cronograma
  // físico-financeiro, e o Rodrigo pediu que o que ele não informar não
  // apareça. Ver ESTRUTURA-DA-PROPOSTA.md.
  const modulos = documento.modulos;
  const cronograma = documento.cronograma;
  // Coluna só existe se algum módulo tem o número. Coluna inteira de
  // travessões passa a impressão de proposta preenchida pela metade.
  const mostraValorDeModulo = modulos.some((m) => m.valor !== null);

  // O acréscimo de nota fiscal incide sobre o total geral, material incluído.
  // Arredondado ao centavo uma vez só, aqui, para o card e qualquer outro
  // lugar que mostre o número dizerem a mesma coisa.
  const notaFiscal =
    documento.notaFiscalPercentual !== null &&
    !documento.totalADefinir &&
    opcoes.length === 0 &&
    documento.totalGeral > 0
      ? {
          percentual: documento.notaFiscalPercentual,
          valor:
            Math.round(
              documento.totalGeral * (1 + documento.notaFiscalPercentual / 100) * 100,
            ) / 100,
        }
      : null;
  // Mesma regra para o prazo. Preço fechado por macroetapa sem cronograma é
  // o caso comum, e a coluna inteira de travessões ao lado dos valores faria
  // a proposta parecer incompleta exatamente onde ela não está.
  const mostraPrazoDeModulo = modulos.some((m) => m.prazo !== null);
  const mostraPercentual = modulos.some((m) => m.percentual !== null);
  const ultimaSemana = cronograma.reduce((m, c) => Math.max(m, c.semana), 0);

  // As parcelas são calculadas e a **última leva o resto** — nunca cada uma
  // pelo seu percentual. Com 70% de R$ 17.323,25, ou com um total dividido em
  // quatro, as contas separadas somariam um centavo a mais ou a menos que o
  // total, e o cliente conferiria na calculadora.
  // Com material em tabela própria, as parcelas pagam mão de obra e material,
  // como o aceite; antes pegavam só a mão de obra.
  const totalDasParcelas =
    separaMaterial && !materialPendente ? totalComMaterial : totalDeReferencia;
  const parcelasPorEtapa =
    documento.pagamentoPorModulo && documento.entradaPercentual !== null
      ? montarParcelasPorEtapa(
          totalDasParcelas,
          documento.entradaPercentual,
          modulos,
        )
      : null;
  const parcelas =
    parcelasPorEtapa ??
    montarParcelas(
      totalDasParcelas,
      documento.entradaPercentual,
      documento.parcelas,
    );
  const etapasDoPagamento = parcelasPorEtapa
    ? [...new Set(parcelasPorEtapa.map((p) => p.etapa!))]
    : [];

  // Sem conta cadastrada não há como pagar, e uma seção "Forma de pagamento"
  // sem para onde mandar o dinheiro é pior que seção nenhuma.
  const banco =
    empreiteira && contaPreenchida(empreiteira) ? empreiteira.banco : null;

  // As cláusulas que fazem do orçamento uma proposta comercial. Nulas até a
  // empreiteira preencher o Perfil — seção de garantias em branco num contrato
  // é pior que seção nenhuma.
  const contrato =
    empreiteira && contratoPreenchido(empreiteira) ? empreiteira.contrato : null;

  /*
   * As normas saem da fotografia publicada, e não da empreiteira ao vivo.
   *
   * Garantia, horário e responsável técnico continuam vindo do Perfil porque
   * são papel timbrado — mudam para todo mundo quando a RD muda. Norma é outra
   * coisa: ela declara a disciplina do escopo, e um orçamento só de estrutura
   * não cita assentamento de porcelanato. Por isso é escolhida por orçamento e
   * congela com o preço.
   *
   * `null` é publicação anterior a esta regra: cai na lista da empreiteira, e
   * nenhuma proposta no ar muda de norma sozinha. Lista vazia é decisão, e o
   * bloco inteiro some — como manda a regra das seções sem conteúdo.
   */
  const normasTecnicas =
    documento.normasTecnicas ?? contrato?.normasTecnicas ?? [];

  const garantias = contrato
    ? [
        contrato.garantiaSolidezAnos
          ? `${porNome(contrato.garantiaSolidezAnos)} anos de garantia para solidez, estabilidade estrutural e alvenarias, conforme o Art. 618 do Código Civil Brasileiro.`
          : null,
        contrato.garantiaAcabamentoAnos
          ? `${contrato.garantiaAcabamentoAnos === 1 ? "Um ano" : `${porNome(contrato.garantiaAcabamentoAnos)} anos`} de garantia para acabamentos e instalações hidráulicas, elétricas e de impermeabilização.`
          : null,
        contrato.emiteArt
          ? "Emissão de ART (Anotação de Responsabilidade Técnica) junto ao conselho de classe."
          : null,
      ].filter((g): g is string => g !== null)
    : [];

  const fotos = documento.midias.filter((m) => m.tipo === "foto");
  const videos = documento.midias.filter((m) => m.tipo === "video");

  // Grupos na ordem em que aparecem; mídia sem grupo forma o grupo sem nome.
  // Cada grupo leva os seus vídeos primeiro e as fotos depois, como o
  // Reginato pediu para os blocos do condomínio.
  const gruposDeMidia: Array<{
    nome: string | null;
    videos: typeof videos;
    fotos: typeof fotos;
  }> = [];
  for (const m of documento.midias) {
    const nome = m.grupo ?? null;
    let g = gruposDeMidia.find((x) => x.nome === nome);
    if (!g) {
      g = { nome, videos: [], fotos: [] };
      gruposDeMidia.push(g);
    }
    (m.tipo === "video" ? g.videos : g.fotos).push(m);
  }
  const projeto = documento.secoes.filter((s) => s.tipo === "projeto");
  const observacoes = documento.secoes.filter((s) => s.tipo === "observacao");
  const etapas = documento.secoes.filter((s) => s.tipo === "etapa");

  // A numeração das seções é calculada, não fixa: cada bloco de texto é
  // opcional, e um documento sem "O projeto" não pode abrir no número 02.
  let secao = 0;
  const proximoNumero = () => String(++secao).padStart(2, "0");

  // Grupos na ordem em que aparecem, para a tabela ganhar as linhas de
  // cabeçalho de grupo sem reordenar nada.
  const linhas: Array<
    { tipo: "grupo"; nome: string } | { tipo: "item"; item: DocumentoPublicado["itens"][number] }
  > = [];
  let grupoAtual: string | null = null;
  for (const item of documento.itens) {
    if (item.grupo && item.grupo !== grupoAtual) {
      grupoAtual = item.grupo;
      linhas.push({ tipo: "grupo", nome: item.grupo });
    }
    linhas.push({ tipo: "item", item });
  }

  return (
    <>
      {/* `precedence` faz o React 19 içar a folha para o head e deduplicar.
          A de impressão entra com media="print": nunca pinta a tela. */}
      <link rel="stylesheet" href={marca.estilo} precedence="marca" />
      <link rel="stylesheet" href={marca.impressao} media="print" />

      {/* **Imprimir tem dois caminhos, e precisa dos dois.**

          Esta página chega ao cliente de duas maneiras, e cada uma quebra um
          jeito diferente de escutar o clique:

          1. **GET direto**, com o cookie do gate já no navegador. O HTML vem
             pronto do servidor — e não hidrata na build de produção. Nenhum
             `onClick` do React chega a rodar. (Em `next dev` hidrata; a causa
             raiz ainda não está achada. Descartados: `precedence` nas folhas,
             chunk faltando, CSP e payload cortado.)
          2. **Resposta do gate**, quando o cliente acabou de digitar a senha.
             Aí o React monta a página no cliente e os `onClick` funcionam —
             mas o `<script>` inline abaixo é inserido por DOM e **não executa**.

          No domínio da RD todo acesso cai no caminho 2, porque o cookie do
          gate não voltava (ver `entrarNoOrcamento`). Por isso o ouvinte de DOM
          sozinho não bastava: era o caminho que ele não cobre.

          A saída é ter os dois e não imprimir duas vezes. Os dois chamam
          `__imprimirRD`, que ignora chamada repetida na mesma janela de 800ms
          — se um dia a hidratação voltar e os dois dispararem, sai uma folha
          só. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "window.__imprimirRD=function(){" +
            "var t=Date.now();" +
            "if(t-(window.__ultimaImpressao||0)<800)return;" +
            "window.__ultimaImpressao=t;window.print();};" +
            "document.addEventListener('click',function(e){" +
            "var b=e.target&&e.target.closest&&e.target.closest('[data-imprimir]');" +
            "if(b){e.preventDefault();window.__imprimirRD();}},true);",
        }}
      />


      {/* O `.proj-grid` da marca é fixo em três colunas, porque as propostas
          feitas à mão sempre tinham três cards. Aqui a quantidade varia com o
          que a IA escreveu: com dois sobra um buraco à direita, com quatro
          sobra um órfão na segunda fila. Ajustado por fora, num seletor mais
          específico — a folha da marca é canônica e não se edita. O mobile
          continua em coluna única porque a regra vive dentro do mesmo
          `min-width` da original. */}
      <style href="grade-do-projeto" precedence="marca">{`
        @media (min-width: 760px) {
          .proj-grid[data-cards="1"] { grid-template-columns: 1fr }
          .proj-grid[data-cards="2"],
          .proj-grid[data-cards="4"] { grid-template-columns: repeat(2, 1fr) }
        }
      `}</style>

      {/* A seção de pagamento existia nas propostas feitas à mão mas nunca
          chegou à cópia da folha que o Obra Nova serve. Vai aqui, e não dentro
          do `brand.css`, por dois motivos: a folha da marca é canônica e não se
          edita, e assim a seção funciona para qualquer empreiteira — todas as
          variáveis usadas abaixo existem nas duas folhas.

          O `.pag-grid` original é de três colunas, porque as propostas antigas
          tinham três cards. Aqui a quantidade varia com o combinado: em duas
          parcelas, num grid de três, a segunda ficaria com um buraco à
          direita. Mesmo conserto do `.proj-grid`, pelo mesmo motivo, e o
          número de colunas acompanha o número de parcelas. */}
      <style href="forma-de-pagamento" precedence="marca">{`
        .pag-grid{display:grid;grid-template-columns:1fr;gap:14px;margin-top:8px}
        @media(min-width:720px){
          .pag-grid{grid-template-columns:repeat(2,1fr)}
          .pag-grid[data-parcelas="3"]{grid-template-columns:repeat(3,1fr)}
        }
        @media(min-width:980px){
          .pag-grid[data-parcelas="4"]{grid-template-columns:repeat(4,1fr)}
        }
        .pag{border:1px solid var(--line);border-radius:5px;background:var(--ink-2);padding:24px 22px;position:relative}
        .pag.first{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
        .pag .pn{font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:12px}
        .pag .pv{font-family:var(--archivo);font-weight:800;font-size:clamp(22px,3.4vw,27px);letter-spacing:-.02em;line-height:1;color:#fff}
        .pag .pq{font-family:var(--mono);font-size:10.5px;color:var(--fog-2);margin-top:6px;letter-spacing:.04em;text-transform:uppercase}
        .pag .pw{font-size:14px;color:var(--fog);line-height:1.5;margin-top:14px;padding-top:14px;border-top:1px solid var(--line-soft)}
        .pag .pw b{color:#fff;font-weight:600}
        .bank-card{border:1px solid var(--accent);border-radius:5px;background:var(--ink-2);padding:26px 24px;margin-top:20px}
        .bank-card .bk-tag{font-family:var(--mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin-bottom:16px}
        .bank-rows{display:grid;grid-template-columns:1fr 1fr;gap:14px 24px}
        @media(max-width:520px){.bank-rows{grid-template-columns:1fr}}
        .bank-rows .bk-row{border-bottom:1px solid var(--line-soft);padding-bottom:10px}
        .bank-rows .bk-k{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--fog-2);margin-bottom:4px}
        .bank-rows .bk-v{font-size:14.5px;font-weight:600;color:#fff;letter-spacing:-.005em}
        .bank-rows .bk-row.bk-pix{grid-column:1 / -1;border-bottom:none;background:rgba(232,98,44,.08);border:1px dashed var(--accent);border-radius:4px;padding:14px 16px;margin-top:4px}
        .bank-rows .bk-pix .bk-v{font-family:var(--mono);font-size:15px;color:var(--accent)}
      `}</style>

      {/* As condições comerciais e o par de assinaturas não existiam nas
          propostas feitas à mão — a folha da marca não tem classe para eles.
          Vão aqui, e não dentro do `brand.css`, pelo mesmo motivo da seção de
          pagamento: a folha da marca é canônica e não se edita.

          A folha de impressão da RD já estiliza `.sign`, `.sl`, `.sname` e
          `.srole` — só faltava o documento escrever a marcação. Por isso o
          bloco de assinatura reusa exatamente esses nomes: o que se paga aqui
          é só a grade de duas colunas, que é nova. */}
      {/* A tarja não existe no `brand.css` da RD: as propostas feitas à mão
          nunca saíam preliminares, iam prontas. Fica aqui, e não na folha da
          marca, pela mesma razão do bloco de condições — a folha é canônica e
          não se edita.

          Laranja cheio com texto preto, que é o par de contraste que a marca
          já usa na `.total-bar` (5,6:1). Âmbar claro com texto escuro seria o
          idioma de "aviso" de outro sistema, não desta marca. */}
      <style href="tarja-preliminar" precedence="marca">{`
        .tarja-preliminar{background:var(--accent);color:#0a0a0a;
          padding:12px 0;font-size:14.5px;line-height:1.45;
          border-bottom:1px solid rgba(0,0,0,.18)}
        .tarja-preliminar b{font-weight:700}
        @media print{
          /* Sobrevive à impressão, e força a cor: sem o print-color-adjust o
             Chrome imprime a faixa em branco e o aviso some. */
          .tarja-preliminar{background:var(--accent) !important;color:#0a0a0a !important;
            -webkit-print-color-adjust:exact;print-color-adjust:exact;
            padding:8px 10px !important;margin-bottom:8mm;break-inside:avoid}
          .tarja-preliminar .wrap{padding:0 !important}
          .pc-preliminar{display:block;margin-top:14px;
            font-family:var(--mono);font-size:11px;letter-spacing:.1em;
            text-transform:uppercase;color:#E8622C;
            border:1px solid #E8622C;border-radius:2px;padding:8px 12px;
            -webkit-print-color-adjust:exact;print-color-adjust:exact}
        }
        .pc-preliminar{display:none}
      `}</style>

      {/* **A observação do item nunca teve estilo.** A `.ct-obs` é escrita por
          este componente desde sempre e não existe no `brand.css` de nenhuma
          marca — o resultado era `display:inline`, herdando o tamanho da
          descrição e colando nela: "…regularização da superfícieMaterial
          incluso: a RD fornece o gesso."

          Vira uma linha própria, menor e em cinza, no tom que a folha da marca
          já usa na coluna de unidade da planilha de papel. */}
      {/* **Prancha de projeto não é foto de obra.** A `.media-item img` da
          folha da marca é `aspect-ratio:3/4` com `object-fit:cover`, que é o
          certo para foto de vistoria tirada no celular em pé: preenche o
          cartão e recorta o que sobra.

          Uma prancha é documento — tem cota, legenda e tabela de elementos nas
          bordas. Com `cover` num contêiner 3/4, uma imagem de 1284 × 1356
          perde cerca de um quinto da largura, e o que se perde é justamente a
          medida escrita na margem. Aqui ela aparece inteira, sobre branco,
          porque a folha da prancha é branca e o cartão é escuro. */}
      {/* A linha de subtotal não existe na folha da marca: as propostas
          escritas à mão fechavam o grupo à mão, com uma `<tr>` própria. Aqui
          ela é calculada, e precisa se distinguir do item sem virar outro
          cabeçalho de grupo — daí o creme mais claro e o filete acima. */}
      <style href="subtotal-do-grupo" precedence="marca">{`
        .cost-table .ct-subtotal td{background:#f1ede2;font-weight:700;
          border-top:1px solid #d9d4c5;color:var(--paper-ink)}
        .cost-table .ct-subtotal td:first-child{text-align:right;
          font-family:var(--mono);font-size:11px;letter-spacing:.06em;
          text-transform:uppercase;font-weight:400;color:#4a4a4a}
        @media print{
          .cost-table .ct-subtotal td{background:#f1ede2 !important;
            -webkit-print-color-adjust:exact;print-color-adjust:exact}
          .cost-table .ct-subtotal{break-inside:avoid}
        }
      `}</style>

      <style href="prancha-de-projeto" precedence="marca">{`
        .media-prancha .media-item img{aspect-ratio:auto;height:auto;
          object-fit:contain;background:#fff}
        @media(min-width:720px){.media-prancha{grid-template-columns:repeat(2,1fr)}}
        @media print{
          .media-prancha{grid-template-columns:repeat(2,1fr) !important}
          .media-prancha .media-item{break-inside:avoid}
          .media-prancha .media-item img{background:#fff !important}
        }
      `}</style>

      <style href="observacao-do-item" precedence="marca">{`
        .ct-obs{display:block;margin-top:4px;font-size:12px;line-height:1.4;color:#6b6b6b}
        @media print{.ct-obs{color:#555 !important}}
      `}</style>

      {/* As abas de opção: a folha da marca já tem `.opt-tabs`, `.opt-tab` e
          `.opt-title` prontos, e a de impressão já empilha as duas e revela o
          título. O que faltava era a troca — e ela é feita com radio escondido
          e `:has()`, sem uma linha de JavaScript. */}
      <style href="opcoes-de-material" precedence="marca">{`
        .opt-radio{position:absolute;opacity:0;pointer-events:none;width:0;height:0}
        .opt-tab{cursor:pointer}
        .opt-tab .ot-desc{font-size:12.5px;color:var(--fog-2);line-height:1.4;margin-top:2px}
        /* Sem :has() as duas aparecem, que é degradação certa: melhor ver as
           duas opções do que ver nenhuma. */
        ${documento.opcoes
          .map(
            (_, i) => `
        .opt-escolha:has(#opcao-${i}:checked) .opt-painel:not([data-opt="${i}"]){display:none}
        .opt-escolha:has(#opcao-${i}:checked) .opt-tab[for="opcao-${i}"]{border-color:var(--accent);background:rgba(232,98,44,.08)}
        .opt-escolha:has(#opcao-${i}:checked) .opt-tab[for="opcao-${i}"] .ot-name,
        .opt-escolha:has(#opcao-${i}:checked) .opt-tab[for="opcao-${i}"] .ot-price{color:var(--accent)}`,
          )
          .join("")}
        /* O foco precisa aparecer na aba, não no radio invisível. */
        .opt-radio:focus-visible + .opt-tabs .opt-tab,
        .opt-escolha:has(.opt-radio:focus-visible) .opt-tabs{outline:2px solid var(--accent);outline-offset:3px}
        @media print{
          .opt-tabs{display:none !important}
          .opt-painel{display:block !important;break-inside:avoid}
          .opt-painel + .opt-painel{margin-top:32px;padding-top:24px;border-top:1px dashed #bbb}
          .opt-title{display:block !important;font-family:var(--archivo);font-weight:700;
            font-size:15px;color:#0a0a0a !important;margin-bottom:12px}
        }
      `}</style>

      <style href="condicoes-e-assinatura" precedence="marca">{`
        .cond-grid{display:grid;grid-template-columns:1fr;gap:12px;margin-top:8px}
        @media(min-width:720px){.cond-grid{grid-template-columns:repeat(2,1fr)}}
        .cond{border:1px solid var(--line);border-radius:5px;background:var(--ink-2);padding:18px 20px}
        .cond .cn{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:8px}
        .cond .cv{font-size:14.5px;color:#fff;line-height:1.5}
        .cond-sub{font-family:var(--archivo);font-weight:700;font-size:16px;color:#fff;margin:34px 0 12px}
        .clausulas{list-style:none;padding:0;margin:0;display:grid;gap:12px}
        .clausulas li{position:relative;padding-left:22px;font-size:14.5px;line-height:1.6;color:var(--fog)}
        .clausulas li::before{content:"";position:absolute;left:0;top:9px;width:7px;height:7px;border:1px solid var(--accent);border-radius:1px}

        /* Duas assinaturas lado a lado. A \`.sign-solo\` da marca é uma coluna
           centrada de 360px — serve para a proposta que só a empreiteira
           assinava, não para um contrato com duas partes. */
        .sign-duo{display:grid;grid-template-columns:1fr;gap:20px;margin-top:48px}
        @media(min-width:720px){.sign-duo{grid-template-columns:repeat(2,1fr);gap:28px}}
        .sign-duo .sign{width:100%}
        .sign-duo .sdoc{font-family:var(--mono);font-size:10px;letter-spacing:.06em;color:var(--fog-2);margin-top:10px}
        .print-cta{margin-top:40px;padding-top:26px;border-top:1px solid var(--line);display:flex;justify-content:center}

        /* Comprovante do aceite. A \`.paper-note\` da marca é uma nota cor de
           creme torta com sombra — serve para um recado, não para registrar um
           compromisso de dezenas de milhares de reais. */
        /* Resumo por módulo: a mesma tabela dos custos, com a numeração da
           macroetapa reusando o \`.gn\` que a marca já estiliza nos grupos. */
        .mod-table td.total{font-weight:600}

        /* Cronograma executivo. Faixa de semanas, não Gantt — ver o comentário
           na seção. Três colunas no desktop: número, o que acontece, o que se
           paga. No celular vira uma coluna só, com o número virando etiqueta. */
        .cron{list-style:none;margin-top:24px;display:grid;gap:2px}
        .cron-li{display:grid;grid-template-columns:auto 1fr;gap:8px 20px;
          padding:22px 0;border-top:1px solid var(--line-soft);align-items:start}
        .cron-li:first-child{border-top:none}
        @media(min-width:760px){
          .cron-li{grid-template-columns:auto 1fr auto;gap:24px}
        }
        .cron-sem{display:flex;flex-direction:column;align-items:center;gap:2px;
          width:56px;flex:none}
        .cron-n{font-family:var(--archivo);font-weight:800;font-size:24px;
          letter-spacing:-.02em;color:var(--fog);line-height:1}
        .cron-rot{font-family:var(--mono);font-size:8.5px;letter-spacing:.14em;
          text-transform:uppercase;color:var(--fog-2)}
        .cron-critica .cron-n{color:var(--accent)}
        .cron-corpo{min-width:0}
        .cron-corpo h3{font-size:16px;letter-spacing:-.01em;color:var(--white);display:inline}
        .cron-tag{margin-left:10px;font-family:var(--mono);font-size:8.5px;
          letter-spacing:.14em;text-transform:uppercase;color:var(--accent);
          white-space:nowrap}
        .cron-metas{list-style:none;margin-top:10px;display:grid;gap:5px}
        .cron-metas li{position:relative;padding-left:18px;font-size:14px;
          line-height:1.55;color:var(--fog)}
        .cron-metas li::before{content:"";position:absolute;left:0;top:9px;
          width:6px;height:1px;background:var(--accent)}
        .cron-fin{grid-column:2;display:flex;flex-wrap:wrap;align-items:baseline;
          gap:4px 12px;margin-top:6px}
        @media(min-width:760px){
          .cron-fin{grid-column:3;flex-direction:column;align-items:flex-end;
            text-align:right;margin-top:2px;min-width:120px}
        }
        .cron-marco{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;
          text-transform:uppercase;color:var(--fog-2)}
        .cron-val{font-family:var(--archivo);font-weight:700;font-size:16px;
          letter-spacing:-.01em;color:var(--accent);white-space:nowrap}

        .media-grupo+.media-grupo{margin-top:44px}
        .media-grupo>h3.cond-sub{margin:0 0 14px}
        .media-grupo .media-video-wrap+.media-video-wrap{margin-top:18px}
        .media-grupo .media-grid{margin-top:18px}
        .video-cap{border:none;padding:10px 2px 0}

        .aceite-ok{max-width:640px;margin:34px auto 0;background:var(--ink-2);border:1px solid var(--line);
          border-left:3px solid var(--accent);border-radius:4px;padding:clamp(22px,4vw,34px);text-align:left}
        .ao-selo{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
        .ao-titulo{font-size:clamp(19px,3vw,22px);letter-spacing:-.01em;margin:10px 0 22px;color:var(--white)}
        .ao-dados>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 20px;
          padding:12px 0;border-top:1px solid var(--line-soft)}
        .ao-dados>div:first-child{border-top:none;padding-top:0}
        .ao-dados dt{font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--fog-2)}
        .ao-dados dd{font-size:14.5px;line-height:1.4;color:var(--fog);margin-left:auto;text-align:right}
        .ao-valor{margin-top:20px;padding-top:18px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;
          justify-content:space-between;align-items:baseline;gap:8px 20px}
        .ao-valor-rot{font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--fog-2)}
        .ao-valor-num{font-family:var(--archivo);font-weight:800;font-size:clamp(24px,5vw,30px);
          letter-spacing:-.02em;color:var(--accent);margin-left:auto}
        .ao-nota{margin-top:18px;font-size:13px;line-height:1.6;color:var(--fog-2)}
      `}</style>

      {/* Na impressão o par de assinaturas continua lado a lado e não pode ser
          partido entre duas páginas: assinatura numa folha e nome na seguinte
          é o tipo de defeito que invalida o documento aos olhos de quem lê. */}
      <style media="print">{`
        @media print {
          .sign-duo{display:grid !important;grid-template-columns:repeat(2,1fr) !important;gap:14mm;break-inside:avoid;margin-top:16mm}
          .sign-duo .sign{border:none !important;padding:0 !important;background:none !important;text-align:left !important}
          .sign-duo .sl{height:18mm;border-bottom:1px solid #333}
          .sign-duo .sname{color:#111 !important;font-size:12pt}
          .sign-duo .srole, .sign-duo .sdoc{color:#444 !important}
          #condicoes .cond{background:#f6f4ef !important;border-color:#ddd8c8 !important}
          #condicoes .cond .cv{color:#111 !important}
          #condicoes .cond-sub{color:#0a0a0a !important}
          #condicoes .clausulas li{color:#333 !important;break-inside:avoid}
          #condicoes{break-inside:avoid-page}
          .cron-li{break-inside:avoid;border-top-color:#e2ddd0 !important}
          .cron-n{color:#0a0a0a !important}
          .cron-critica .cron-n, .cron-tag, .cron-val{color:#E8622C !important}
          .cron-corpo h3{color:#0a0a0a !important}
          .cron-metas li{color:#333 !important}
          .cron-marco{color:#555 !important}
          #cronograma, #modulos{break-inside:auto}
          .aceite-ok{background:#f6f4ef !important;border-color:#ddd8c8 !important;border-left-color:#E8622C !important;break-inside:avoid}
          .aceite-ok .ao-titulo{color:#0a0a0a !important}
          .aceite-ok .ao-dados dd{color:#111 !important}
          .aceite-ok .ao-dados dt, .aceite-ok .ao-valor-rot, .aceite-ok .ao-nota{color:#444 !important}
          .aceite-ok .ao-dados>div{border-top-color:#e2ddd0 !important}
          .aceite-ok .ao-valor{border-top-color:#ddd8c8 !important}
        }
      `}</style>

      {/* ---------- Capa, só na impressão ---------- */}
      <div className="print-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pc-logo" src={marca.logo} alt={marca.nome} />
        <div>
          <div className="pc-eyebrow">
            {documento.preliminar ? "Orçamento preliminar" : "Orçamento"}
          </div>
          <div className="pc-title">{documento.objeto ?? "Proposta de serviço"}</div>
          {/* Na capa impressa também, e não só na tela: uma folha que sai da
              impressora sem o aviso volta como se fosse definitiva. */}
          {documento.preliminar && (
            <div className="pc-preliminar">
              Versão preliminar · sujeita a revisão
            </div>
          )}
        </div>
        <div className="pc-meta">
          <span>{documento.cliente}</span>
          {documento.numero && <span>{documento.numero}</span>}
          <span>{porExtenso(documento.publicadoEm)}</span>
        </div>
      </div>

      {/* ---------- Papel timbrado, da página 2 em diante ---------- */}
      <div className="print-letterhead">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pl-logo" src={marca.logo} alt={marca.nome} />
        <div className="pl-address">
          {marca.nome}
          <br />
          {documento.numero ?? "Orçamento"}
        </div>
      </div>

      {/* ---------- Tarja de versão preliminar ----------
          Antes do cabeçalho, porque é a primeira coisa que tem que ser lida:
          quem abre precisa saber que o número ainda vai mudar antes de chegar
          ao número. Fica na tela e na capa impressa — folha sem o aviso volta
          como se fosse definitiva. */}
      {documento.preliminar && (
        <div className="tarja-preliminar" role="status">
          <div className="wrap">
            <b>Versão preliminar.</b> Este documento está em revisão técnica:
            valores, prazo e condições podem mudar antes do fechamento.
          </div>
        </div>
      )}

      <header id="topo">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <div className="hero-doc">
                <span>
                  Orçamento <b>{documento.numero ?? "—"}</b>
                </span>
                <span>
                  Emitido em <b>{porExtenso(documento.publicadoEm)}</b>
                </span>
                {documento.versao > 1 && (
                  <span>
                    Versão <b>{documento.versao}</b>
                  </span>
                )}
              </div>
              <h1>{documento.objeto ?? "Proposta de serviço"}</h1>
              {/* A apresentação escrita substitui o "Preparado para X", que é
                  informação que o cartão de resumo ao lado já dá. Quando não
                  há texto, a frase seca volta — nunca fica um vazio. */}
              <p className="lede">
                {documento.textos.apresentacao ?? (
                  <>
                    Preparado para {documento.cliente}
                    {documento.endereco ? `, ${documento.endereco}` : ""}.
                  </>
                )}
              </p>
              <div className="meta">
                {documento.prazo && <span className="tag">Prazo: {documento.prazo}</span>}
                {documento.pagamento && (
                  <span className="tag">{documento.pagamento}</span>
                )}
                <span className="tag">
                  Válido até {validoAte(documento.publicadoEm, documento.validadeDias)}
                </span>
              </div>
            </div>

            <div className="spec-card">
              <div className="sc-top">
                <span>Resumo</span>
                <b>{documento.numero ?? ""}</b>
              </div>
              <div className="sc-body">
                <div className="sc-row">
                  <span className="k">Cliente</span>
                  <span className="v">{documento.cliente}</span>
                </div>
                {documento.endereco && (
                  <div className="sc-row">
                    <span className="k">Local</span>
                    <span className="v">{documento.endereco}</span>
                  </div>
                )}
                {/* O prazo mora aqui também, e não só na etiqueta ao lado do
                    texto: o resumo é o que o cliente lê para decidir, e prazo
                    e preço são as duas perguntas que ele faz primeiro. */}
                {documento.prazo && (
                  <div className="sc-row">
                    <span className="k">Prazo</span>
                    <span className="v">{documento.prazo}</span>
                  </div>
                )}
                {opcoes.length === 0 && (
                  <div className="sc-row">
                    <span className="k">Itens</span>
                    <span className="v">
                      {documento.itens.length}
                      {materiais.length > 0 &&
                        ` ${documento.itens.length === 1 ? "serviço" : "serviços"} · ${materiais.length} ${materiais.length === 1 ? "insumo" : "insumos"}`}
                    </span>
                  </div>
                )}
                {opcoes.length > 0 && (
                  <div className="sc-row">
                    <span className="k">Opções</span>
                    <span className="v">
                      {opcoes.length === 2 ? "duas" : opcoes.length} de material
                    </span>
                  </div>
                )}
                {/* Com material separado, o resumo do topo abre as três
                    linhas. Mostrar só "Total R$ 88.832,10" ao lado de uma
                    proposta de R$ 181.654,38 é a primeira coisa que o cliente
                    lê, e estaria errada. */}
                {separaMaterial ? (
                  <>
                    <div className="sc-row">
                      <span className="k">Mão de obra</span>
                      <span className="v">
                        {maoDeObraPendente
                          ? `${moeda(documento.total)} + ${aDefinir}`
                          : moeda(documento.total)}
                      </span>
                    </div>
                    <div className="sc-row">
                      <span className="k">Materiais</span>
                      <span className="v">
                        {!materialPrecificado
                          ? aDefinir
                          : materialPendente
                            ? `${moeda(valorMaterial)} + ${aDefinir}`
                            : moeda(valorMaterial)}
                      </span>
                    </div>
                    {/* Com pendência nas duas tabelas, o total geral não
                        existe: somar o que está precificado e chamar de total
                        seria anunciar como preço da obra um subtotal de
                        etapa. */}
                    <div className="sc-row">
                      <span className="k">Total geral</span>
                      <span className="v">
                        {totalGeralFechado ? moeda(totalComMaterial) : aDefinir}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="sc-row">
                    <span className="k">
                      {documento.totalADefinir
                        ? "Valor da obra"
                        : opcoes.length > 0
                          ? "Valores"
                          : "Total"}
                    </span>
                    <span className="v">
                      {documento.totalADefinir
                        ? "A definir"
                        : opcoes.length > 0 && menorOpcao !== maiorOpcao
                          ? `${moeda(menorOpcao!)} a ${moeda(maiorOpcao!)}`
                          : moeda(totalDeReferencia)}
                    </span>
                  </div>
                )}
                {/* O valor com nota fiscal sai calculado, logo abaixo do
                    total: quem precisa de nota quer esse número, e deixá-lo
                    numa observação lá embaixo obrigava o cliente a fazer a
                    conta. Some quando o total ainda não existe ou varia por
                    opção — acréscimo sobre um número incerto é outro número
                    incerto. */}
                {notaFiscal !== null && (
                  <div className="sc-row">
                    <span className="k">
                      Com nota fiscal (+{numero(notaFiscal.percentual)}%)
                    </span>
                    <span className="v">{moeda(notaFiscal.valor)}</span>
                  </div>
                )}
                <div className="sc-row">
                  <span className="k">Validade</span>
                  <span className="v">
                    até {validoAte(documento.publicadoEm, documento.validadeDias)}
                  </span>
                </div>
              </div>
              <div className="sc-print">
                <BotaoImprimir />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ---------- Situação atual: as fotos e o vídeo ----------
          Vem antes de tudo, e é de propósito: é o "antes" que explica por que a
          obra é necessária, e é o que o cliente reconhece — ele mora ali. As
          propostas escritas à mão da RD sempre abriram assim.

          As classes são do `brand.css` da marca (`.media-grid`, `.media-item`,
          `.media-cap`, `.media-video-wrap`), que já existiam e já estavam
          afinadas para o A4: na impressão a grade vira duas colunas e o vídeo
          some, porque papel não toca vídeo.

          A foto é `<img>` puro, sem `next/image`: a URL é do bucket público do
          Supabase e o documento tem que continuar aparecendo quando o
          otimizador da Vercel estiver indisponível ou a cota estourar. Um
          contrato não pode depender disso. */}
      {documento.midias.length > 0 && (
        <section id="fotos">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span>{" "}
              {documento.midiasTitulo ? "Projeto" : "Situação atual"}
            </p>
            <h2>{documento.midiasTitulo ?? "O que existe hoje"}</h2>
            <p className="intro">
              {documento.midiasTexto ??
                "Registro do estado atual — a base técnica usada para fechar este orçamento."}
            </p>

            {/* Com grupo ("Bloco A", "Bloco B"...), cada um sai inteiro: título,
                vídeo com a legenda logo embaixo, e as fotos. Sem grupo, a
                grade única de sempre. */}
            {gruposDeMidia.map((g, gi) => (
              <div className="media-grupo" key={gi}>
                {g.nome && <h3 className="cond-sub">{g.nome}</h3>}
                {g.videos.map((m, i) => (
                  <BlocoDeVideo midia={m} key={`v${i}`} />
                ))}
                {g.fotos.length > 0 && (
                  <div
                    className={`media-grid${documento.midiasTitulo ? " media-prancha" : ""}`}
                  >
                    {g.fotos.map((m, i) => (
                      <figure className="media-item" key={i}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.url}
                          alt={m.legenda ?? "Foto da situação atual da obra"}
                          loading="lazy"
                        />
                        {m.legenda && (
                          <figcaption className="media-cap">{m.legenda}</figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- O projeto, antes dos números ---------- */}
      {projeto.length > 0 && (
        <section id="projeto">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> O projeto
            </p>
            <h2>Como o serviço foi pensado</h2>
            <div className="proj-grid" data-cards={projeto.length}>
              {projeto.map((s, i) => (
                <div className="pcard" key={i}>
                  <div className="pn">{String(i + 1).padStart(2, "0")}</div>
                  <h3>{s.titulo}</h3>
                  <p>{s.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Resumo por módulo (seção 2 da proposta canônica) ----------
          Só aparece quando há macroetapa cadastrada. Nem toda obra tem esse
          recorte, e tabela vazia num contrato é pior que seção nenhuma.

          As colunas de valor e percentual entram juntas e só quando algum
          módulo tem número: coluna cheia de travessão dá a impressão de
          proposta pela metade. */}
      {modulos.length > 0 && (
        <section id="modulos">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Resumo
              orçamentário
            </p>
            <h2>As etapas da obra</h2>
            <p className="intro">
              {mostraPrazoDeModulo
                ? "O serviço dividido em macroetapas, com o prazo previsto de cada uma."
                : "O serviço dividido em macroetapas, com o valor de cada uma e o quanto ela representa do total."}
            </p>

            <div className="cost-wrap">
              <table className="cost-table mod-table">
                <thead>
                  <tr>
                    <th>Macroetapa</th>
                    {mostraPrazoDeModulo && <th>Prazo previsto</th>}
                    {mostraValorDeModulo && <th className="ct-num">Valor</th>}
                    {mostraPercentual && <th className="ct-num">% do total</th>}
                  </tr>
                </thead>
                <tbody>
                  {modulos.map((m, i) => (
                    <tr key={i}>
                      <td className="total">
                        <span className="gn">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {m.nome}
                      </td>
                      {mostraPrazoDeModulo && (
                        <td className="unit">{m.prazo ?? "—"}</td>
                      )}
                      {mostraValorDeModulo && (
                        <td className="num">
                          {m.valor !== null ? moeda(m.valor) : "—"}
                        </td>
                      )}
                      {mostraPercentual && (
                        <td className="num">
                          {m.percentual !== null
                            ? `${numero(m.percentual)}%`
                            : "—"}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section id="custos">
        <div className="wrap">
          <p className="kicker">
            <span className="s-num">{proximoNumero()}</span> Detalhamento
          </p>
          <h2>O que está incluso</h2>
          <p className="intro">
            {documento.textos.introCustos ??
              "Cada linha é um serviço com sua medida. O valor de cada item já inclui material e mão de obra, salvo observação em contrário."}
          </p>

          {/* Com opções de material, a tabela vira abas: o cliente escolhe
              entre dois jeitos de fazer a mesma obra e vê o preço de cada um.

              **A troca é CSS puro, com radio escondido e `:has()`** — nada de
              JavaScript. O documento é um contrato e tem que aparecer inteiro
              sem script, que é a mesma razão de esta rota não ter `loading.tsx`
              (ver o comentário em `src/app/p/[token]/page.tsx`). Onde o
              `:has()` não pegar, as duas opções aparecem empilhadas, que é
              exatamente o que a folha de impressão já faz no papel. */}
          {documento.opcoes.length > 0 ? (
            <div className="opt-escolha">
              {documento.opcoes.map((_, i) => (
                <input
                  key={`r${i}`}
                  type="radio"
                  name="opcao-de-material"
                  id={`opcao-${i}`}
                  defaultChecked={i === 0}
                  className="opt-radio"
                />
              ))}

              <div className="opt-tabs" role="tablist">
                {documento.opcoes.map((o, i) => (
                  <label className="opt-tab" htmlFor={`opcao-${i}`} key={`t${i}`}>
                    <span className="ot-name">{o.nome}</span>
                    <span className="ot-price">{moeda(o.total)}</span>
                    {o.descricao && <span className="ot-desc">{o.descricao}</span>}
                  </label>
                ))}
              </div>

              {documento.opcoes.map((o, i) => (
                <div className="opt-painel" data-opt={i} key={`p${i}`}>
                  {/* Só na impressão: no papel as duas saem uma sob a outra e
                      sem título ninguém sabe qual é qual. */}
                  <div className="opt-title">{o.nome}</div>
                  <TabelaDeCustos itens={o.itens} mostraValores={mostraValores} />
                  <div className="total-bar">
                    <span className="tb-label">{o.nome}</span>
                    <span className="tb-value">{moeda(o.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <TabelaDeCustos itens={documento.itens} mostraValores={mostraValores} />
          )}

          {documento.opcoes.length === 0 && (
            <div className="total-bar">
              <span className="tb-label">
                {/* Dois jeitos de o total não ser um total, e os dois
                    precisam aparecer no rótulo.

                    `totalADefinir` é a declaração explícita de que o valor da
                    obra ainda não existe. `maoDeObraPendente` é derivado: há
                    linha sem preço na mesma tabela, e chamar a soma de "Total"
                    seria promessa falsa. O derivado se ajusta sozinho conforme
                    o Reginato preenche; a coluna é para quando nem isso dá a
                    resposta certa. */}
                {documento.totalADefinir
                  ? "Subtotal preliminar · mão de obra precificada"
                  : separaMaterial
                    ? maoDeObraPendente
                      ? "Mão de obra · subtotal precificado"
                      : "Total da mão de obra"
                    : itemizado
                      ? maoDeObraPendente
                        ? "Subtotal precificado"
                        : "Total geral"
                      : "Valor fechado"}
              </span>
              <span className="tb-value">
                {documento.totalADefinir ? "A definir" : moeda(documento.total)}
              </span>
            </div>
          )}

          {/* A nota escrita fica logo abaixo do total, que é onde a dúvida
              nasce: o que este número inclui, até quando vale, como se paga. */}
          {/* ---------- Material e mão de obra, separados ----------
              O cliente quer saber quanto é serviço e quanto é material, e no
              orçamento fechado por escopo os dois vinham num número só.

              A estimativa é percentual sobre a mão de obra — é como a RD
              estima antes de cotar —, e o documento diz isso na própria linha.
              Chamar de "material" sem dizer "estimativa" seria deixar o
              cliente ler como preço cotado. */}
          {separaMaterial && (
            <>
              <h3 className="cond-sub">Materiais</h3>
              <p className="intro">
                {/* O percentual só é citado quando é ele que produz o
                    número. Com a lista discriminada o campo fica nulo, e a
                    frase dizia "previsão de 0% sobre a mão de obra". */}
                {materiais.length > 0 && materialPrecificado
                  ? "Os materiais previstos em cada etapa da obra, com quantidade levantada do escopo e preço unitário de referência de mercado. Não é cotação de fornecedor: os valores serão revistos quando as marcas e os modelos forem definidos e cotados."
                  : materiais.length > 0
                    ? "Os materiais previstos em cada etapa da obra. Os preços ainda não foram cotados e aparecem como a definir: entram no documento quando a cotação for fechada, e nenhum deles foi estimado."
                    : `Previsão de ${numero(pctMaterial ?? 0)}% sobre a mão de obra, sem cotação por insumo. O valor será revisto quando os materiais forem especificados e cotados.`}
              </p>

              <div className="cost-wrap">
                <table className="cost-table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th className="ct-num">Qtd.</th>
                      <th>Unid.</th>
                      <th className="ct-num">Vlr. unitário</th>
                      <th className="ct-num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materiais.length > 0 ? (
                      linhasDeMaterial.map((l, i) =>
                        l.tipo === "grupo" ? (
                          <tr className="ct-group" key={`mg${i}`}>
                            <td colSpan={5}>{l.nome}</td>
                          </tr>
                        ) : l.tipo === "subtotal" ? (
                          <tr className="ct-subtotal" key={`ms${i}`}>
                            <td colSpan={4}>Subtotal · {l.nome}</td>
                            <td className="num total">{moeda(l.valor)}</td>
                          </tr>
                        ) : (
                          <tr key={`m${i}`}>
                            <td>{l.material.descricao}</td>
                            <td className="num">
                              {l.material.quantidade === null
                                ? "—"
                                : numero(l.material.quantidade)}
                            </td>
                            <td className="unit">{l.material.unidade ?? "—"}</td>
                            <td className="num">
                              {l.material.valor === null
                                ? aDefinir
                                : moeda(l.material.valor)}
                            </td>
                            <td className="num total">
                              {l.material.valor === null
                                ? aDefinir
                                : moeda(
                                    totalDaLinha(
                                      l.material.valor,
                                      l.material.quantidade,
                                    ),
                                  )}
                            </td>
                          </tr>
                        ),
                      )
                    ) : (
                      <tr>
                        <td colSpan={4}>Materiais — estimativa</td>
                        <td className="num total">{moeda(valorMaterial)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="total-bar">
                <span className="tb-label">
                  {!materialPrecificado
                    ? "Materiais"
                    : materialPendente
                      ? "Materiais · subtotal precificado"
                      : "Total dos materiais"}
                </span>
                <span className="tb-value">
                  {materialPrecificado ? moeda(valorMaterial) : aDefinir}
                </span>
              </div>

              <div className="total-bar" style={{ marginTop: 12 }}>
                <span className="tb-label">
                  Total geral · mão de obra + material
                </span>
                <span className="tb-value">
                  {totalGeralFechado ? moeda(totalComMaterial) : aDefinir}
                </span>
              </div>
            </>
          )}

          {documento.textos.notaCustos ? (
            <p className="total-note">{documento.textos.notaCustos}</p>
          ) : (
            !itemizado && (
              <p className="total-note">
                <b>Valor único</b> para o escopo descrito acima.
              </p>
            )
          )}
        </div>
      </section>

      {/* ---------- Cronograma executivo (seção 4) ----------
          Semana a semana, com meta física e meta financeira lado a lado.

          Não é diagrama de Gantt de propósito: quem assina a proposta não lê
          Gantt. O que ele precisa enxergar sem esforço é "na semana 3 o
          banheiro está pronto e eu pago a segunda medição" — e é essa a
          leitura que a faixa de semanas entrega, no papel e na tela.

          Como tudo aqui, some inteira quando ninguém preencheu. */}
      {cronograma.length > 0 && (
        <section id="cronograma">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Cronograma
              executivo
            </p>
            <h2>
              {ultimaSemana} semana{ultimaSemana === 1 ? "" : "s"} de obra
            </h2>
            <p className="intro">
              O que acontece em cada semana e o que é pago em cada marco. As
              semanas marcadas como caminho crítico são as que não admitem
              atraso: elas empurram a entrega inteira.
            </p>

            <ol className="cron">
              {cronograma.map((c, i) => (
                <li
                  key={i}
                  className={c.critico ? "cron-li cron-critica" : "cron-li"}
                >
                  <div className="cron-sem">
                    <span className="cron-n">
                      {String(c.semana).padStart(2, "0")}
                    </span>
                    <span className="cron-rot">semana</span>
                  </div>

                  <div className="cron-corpo">
                    <h3>{c.titulo ?? `Semana ${c.semana}`}</h3>
                    {c.critico && (
                      <span className="cron-tag">caminho crítico</span>
                    )}
                    {c.fisico && (
                      <ul className="cron-metas">
                        {c.fisico
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((meta, j) => (
                            <li key={j}>{meta}</li>
                          ))}
                      </ul>
                    )}
                  </div>

                  {(c.marco || c.financeiro !== null) && (
                    <div className="cron-fin">
                      {c.marco && <span className="cron-marco">{c.marco}</span>}
                      {c.financeiro !== null && (
                        <span className="cron-val">{moeda(c.financeiro)}</span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ---------- Forma de pagamento ---------- */}
      {/* Depois do total e antes das observações: a pergunta "como eu pago"
          nasce no instante em que o número aparece. */}
      {documento.entradaPercentual !== null && banco && (
        <section id="pagamento">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Forma de
              pagamento
            </p>
            <h2>
              {parcelasPorEtapa
                ? `${documento.entradaPercentual}% no início e ${100 - documento.entradaPercentual}% no fim de cada etapa`
                : parcelas.length === 2
                  ? `${documento.entradaPercentual}% no início, ${100 - documento.entradaPercentual}% no final`
                  : `${parcelas.length} parcelas iguais`}
            </h2>
            <p className="intro">
              {parcelasPorEtapa ? (
                <>
                  O valor é dividido pelas etapas do resumo por módulo (
                  {etapasDoPagamento.join(", ").replace(/, ([^,]*)$/, " e $1")}
                  ), executadas uma de cada vez, nesta ordem. Cada etapa é
                  paga em duas parcelas, via PIX.
                </>
              ) : (
                <>
                  O valor é dividido em {porNome(parcelas.length)} parcelas,
                  pagas via PIX
                  {documento.pagamento ? ` — ${documento.pagamento}` : ""}.
                </>
              )}
            </p>

            <div className="pag-grid" data-parcelas={parcelas.length}>
              {parcelas.map((p, i) => (
                <div key={i} className={`pag${i === 0 ? " first" : ""}`}>
                  <div className="pn">
                    {i + 1}ª parcela{p.etapa ? ` · ${p.etapa}` : ""}
                  </div>
                  <div className="pv">{moeda(p.valor)}</div>
                  {/* Em pt-BR: com três parcelas o percentual é 33,33, e o
                      número cru saía "33.33%", com ponto. */}
                  <div className="pq">
                    {numero(p.percentual)}% {p.etapa ? `do ${p.etapa}` : "do total"}
                  </div>
                  <div className="pw">{p.quando}</div>
                </div>
              ))}
            </div>

            <div className="bank-card">
              <div className="bk-tag">Dados para pagamento</div>
              <div className="bank-rows">
                <LinhaDoBanco rotulo="Titular" valor={banco.titular} />
                <LinhaDoBanco rotulo="CPF/CNPJ" valor={banco.documento} />
                <LinhaDoBanco rotulo="Banco" valor={banco.nome} />
                <LinhaDoBanco rotulo="Agência" valor={banco.agencia} />
                <LinhaDoBanco rotulo="Conta" valor={banco.conta} />
                {banco.pix && (
                  <div className="bk-row bk-pix">
                    <div className="bk-k">Chave PIX</div>
                    <div className="bk-v">{banco.pix}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---------- Observações técnicas, depois dos números ---------- */}
      {(observacoes.length > 0 || documento.observacoes) && (
        <section id="observacoes">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Observações
            </p>
            <h2>O que vale saber</h2>

            {observacoes.length > 0 && (
              <ul className="obs-list">
                {observacoes.map((s, i) => (
                  <li key={i}>
                    {/* O ícone não é enfeite: `.obs-list li` é um grid
                        `auto 1fr` e conta com dois filhos. Sem ele o texto cai
                        na coluna `auto` e quebra na metade da largura. */}
                    <span className="obs-ic" aria-hidden>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.7}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 8v5M12 16.5v.01" />
                      </svg>
                    </span>
                    <div>
                      <h3>{s.titulo}</h3>
                      <p>{s.texto}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {documento.observacoes && (
              <p className="intro">{documento.observacoes}</p>
            )}
          </div>
        </section>
      )}

      {/* ---------- Como a obra acontece ---------- */}
      {etapas.length > 0 && (
        <section id="etapas">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Do aceite à
              entrega
            </p>
            <h2>Como o serviço acontece</h2>
            <ol className="timeline">
              {etapas.map((s, i) => (
                <li key={i}>
                  <span className="tl-n">{i + 1}</span>
                  <div>
                    <h3>{s.titulo}</h3>
                    <p>{s.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ---------- Condições comerciais: o que faz disto um contrato ---------- */}
      {/* Vem depois do escopo e do preço, e antes do aceite: é a última coisa
          que se lê antes de assinar, que é exatamente onde ela pertence. */}
      {contrato && (
        <section id="condicoes">
          <div className="wrap">
            <p className="kicker">
              <span className="s-num">{proximoNumero()}</span> Condições
              comerciais
            </p>
            <h2>Prazos, garantias e normas</h2>

            <div className="cond-grid">
              {/* **A forma de pagamento abre a grade, e vem antes do prazo.**
                  Existe a seção `#pagamento`, com as parcelas em dinheiro e os
                  dados bancários — mas ela só aparece quando `entradaPercentual`
                  está preenchido, e ele só sabe descrever entrada+final ou
                  parcelas iguais. Obra com parcela desigual (R$ 35.000 de
                  entrada e três de R$ 21.369, por exemplo) deixa o campo nulo
                  de propósito, para o documento não imprimir valor que não foi
                  o combinado — e aí o cliente chegava nas condições comerciais,
                  o lugar onde se procura como pagar, e não achava nada.
                  O texto de `pagamento` sempre existe, e é o combinado por
                  escrito; aqui ele fica onde se procura por ele. */}
              {documento.pagamento && (
                <div className="cond">
                  <div className="cn">Forma de pagamento</div>
                  <div className="cv">{documento.pagamento}</div>
                </div>
              )}
              {documento.prazo && (
                <div className="cond">
                  <div className="cn">Prazo de execução</div>
                  <div className="cv">{documento.prazo}</div>
                </div>
              )}
              {contrato.horarioTrabalho && (
                <div className="cond">
                  <div className="cn">Horário de trabalho</div>
                  <div className="cv">{contrato.horarioTrabalho}</div>
                </div>
              )}
              <div className="cond">
                <div className="cn">Validade da proposta</div>
                <div className="cv">
                  {documento.validadeDias} dias · até{" "}
                  {validoAte(documento.publicadoEm, documento.validadeDias)}
                </div>
              </div>
              {contrato.responsavelTecnico && (
                <div className="cond">
                  <div className="cn">Responsável técnico</div>
                  <div className="cv">{contrato.responsavelTecnico}</div>
                </div>
              )}
            </div>

            {garantias.length > 0 && (
              <>
                <h3 className="cond-sub">Garantias</h3>
                <ul className="clausulas">
                  {garantias.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </>
            )}

            {normasTecnicas.length > 0 && (
              <>
                <h3 className="cond-sub">Normas técnicas aplicáveis</h3>
                <p className="intro">
                  Os serviços são executados sob cumprimento das Normas
                  Técnicas Brasileiras (ABNT NBR).
                </p>
                <ul className="clausulas">
                  {normasTecnicas.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </>
            )}

            {contrato.clausulasExtras.length > 0 && (
              <>
                <h3 className="cond-sub">Demais condições</h3>
                <ul className="clausulas">
                  {contrato.clausulasExtras.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}

      <section id="aceite" className="accept">
        <div className="wrap">
          <p className="kicker">
            <span className="s-num">{proximoNumero()}</span> Aceite
          </p>
          <h2>Aceite da proposta</h2>
          <p className="intro">
            {documento.textos.introAceite ??
              "Ao aceitar, você registra a concordância com o escopo e o valor acima. A data e o valor ficam guardados como estão hoje."}
          </p>

          {/* Sem valor fechado não há o que aprovar: um aceite registraria
              concordância com um número que o documento não traz. O botão some
              e o de imprimir fica, que é o que esta versão pede. */}
          {documento.totalADefinir ? (
            <div className="accept-row">
              <BotaoImprimir />
            </div>
          ) : (
          <AceiteDoCliente
            token={token}
            jaAprovado={jaAprovado}
            /* Mão de obra mais material: é o que ele está contratando. */
            total={separaMaterial ? totalComMaterial : totalDeReferencia}
            versao={documento.versao}
            cliente={documento.cliente}
            aceite={aceite ?? null}
          />
          )}

          <p className="validade">
            Este orçamento é válido até{" "}
            <b>{validoAte(documento.publicadoEm, documento.validadeDias)}</b>
          </p>

          {/* O segundo botão de imprimir, e o que importa é onde ele está.
              O outro fica lá em cima, no cartão de resumo — quem rolou o
              documento inteiro até as assinaturas é justamente quem quer o
              papel na mão, e mandar essa pessoa voltar ao topo é onde
              "imprimir não funciona" começa. */}
          <div className="print-cta">
            <BotaoImprimir rotulo="Imprimir para assinar" />
          </div>

          {/* Duas assinaturas, lado a lado — quem executa e quem contrata.
              A linha nasce vazia nos dois lados: é para assinar à mão no
              papel, não um nome em fonte cursiva fingindo assinatura. */}
          <div className="sign-duo">
            <div className="sign">
              <div className="sl" />
              <div className="sname">{marca.nome}</div>
              <div className="srole">
                {contrato?.responsavelTecnico
                  ? `${contrato.responsavelTecnico} · Responsável técnico`
                  : "Contratada"}
              </div>
              {empreiteira?.documento && (
                <div className="sdoc">CNPJ {empreiteira.documento}</div>
              )}
            </div>

            <div className="sign">
              <div className="sl" />
              <div className="sname">{documento.cliente}</div>
              <div className="srole">Contratante</div>
              <div className="sdoc">Data: ____ / ____ / ________</div>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={marca.logo} alt={marca.nome} />
            </div>
            {/* Contato de QUEM EXECUTA, não do cliente. Aqui saía
                `clienteContato` — o telefone do próprio cliente, mostrado para
                ele como se fosse o de quem faz a obra. Ninguém liga para si
                mesmo, e o campo existe para ele saber a quem recorrer. */}
            <div className="foot-contact">
              <span>{marca.nome}</span>
              {empreiteira?.telefone && <span>{empreiteira.telefone}</span>}
              {empreiteira?.email && <span>{empreiteira.email}</span>}
              {empreiteira?.documento && (
                <span>CNPJ {empreiteira.documento}</span>
              )}
            </div>
          </div>
          <div className="foot-bottom">
            <span>
              {documento.numero ?? "Orçamento"} ·{" "}
              {porExtenso(documento.publicadoEm)}
            </span>
            <span>Documento gerado no Obra Nova</span>
          </div>
        </div>
      </footer>

      <div className="print-footer">
        {marca.nome} · {documento.numero ?? "Orçamento"} ·{" "}
        {porExtenso(documento.publicadoEm)}
      </div>
    </>
  );
}


/** Uma linha do cartão bancário. Some quando o campo não foi preenchido. */
function LinhaDoBanco({
  rotulo,
  valor,
}: {
  rotulo: string;
  valor: string | null;
}) {
  if (!valor) return null;
  return (
    <div className="bk-row">
      <div className="bk-k">{rotulo}</div>
      <div className="bk-v">{valor}</div>
    </div>
  );
}
