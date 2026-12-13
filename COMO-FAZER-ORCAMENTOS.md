# Como fazer um orçamento da RD

Este é o roteiro que o Claude segue quando o Rodrigo cola um pedido do
Reginato ("Orçamento Sr. Fulano... fazer isto, aquilo, medidas...") e diz
"faça este orçamento". Vale junto com `ESTRUTURA-DA-PROPOSTA.md`, que define as
sete seções do documento.

O resultado é sempre um link `https://orcamentos.rd.eng.br/<token>` com senha,
publicado, conferido no navegador e entregue ao Rodrigo com o resumo.

---

## Onde mora cada coisa

- **`C:\ProjetosDev\obra-nova`** — o app (Next.js + Supabase). Os orçamentos
  vivem no banco; o cliente lê a **cópia congelada** em `orc_publicacoes`, então
  mudar o banco não muda nada no ar até **republicar**.
- **`C:\ProjetosDev\rd-propostas`** — o domínio `orcamentos.rd.eng.br`. Só
  guarda o `vercel.json` com os rewrites `/<token>` →
  `https://obra-nova-two.vercel.app/p/<token>`. Repositório privado no GitHub
  (`rodrigoplimafreire/rd-propostas`), branch `master`. Publica pela Vercel
  CLI: o push não faz deploy.
- **O trabalho roda em dois computadores.** Antes de começar, `git pull` nos
  dois repositórios; ao terminar, commit e push nos dois. Orçamentos, links e
  senhas moram no banco e na Vercel e são os mesmos dos dois lados; scripts e
  `vercel.json`, só pelo git.
- **Os dois caminhos acima têm de ser exatamente esses.** Os scripts e a
  memória do Claude dependem deles.

## O passo a passo

1. **Ler o pedido inteiro** e listar o que falta: nome, endereço, medidas,
   material ou só mão de obra, prazo, pagamento. Falta de dado não trava: segue
   com premissa escrita na própria linha do orçamento e no relatório final.
2. **Escrever um script** `scripts/criar-<cliente>.ts` copiando o molde mais
   parecido:
   - `criar-jose-bento.ts` — orçamento simples, 20% de BDI embutido, 70/30;
   - `criar-rony.ts` — com cronograma semanal;
   - `criar-condominio-degas.ts` — três parcelas iguais e cronograma;
   - `criar-dovale.ts` — preço por macroetapa (resumo da seção 2) e fotos;
   - `criar-margareth-heloneida-calcada.ts` — vários orçamentos num script;
   - `criar-casa-2284.ts` — com fotos que o Rodrigo anexou;
   - `criar-otil-telhado.ts` — duas versões no mesmo script, mão de obra e
     material em tabelas separadas (`orc_materiais`) e fotos e vídeos por
     bloco (`orc_midias.grupo`), com legenda embaixo de cada vídeo. Quando os
     vídeos chegam sem dizer o que mostram, transcrever o áudio (skill
     `transcrever-audios`): o Reginato costuma dizer onde está.
   O cabeçalho do script explica as premissas e de onde veio cada preço.
3. **Rodar em teste**, conferir os números, e gravar:
   ```
   npx tsx scripts/criar-<cliente>.ts
   npx tsx scripts/criar-<cliente>.ts --gravar
   ```
4. **Publicar** (o script pede a palavra PUBLICAR):
   ```
   echo PUBLICAR | npm run publicar -- <token>
   ```
5. **Criar o link curto** em `C:\ProjetosDev\rd-propostas\vercel.json`: duas
   entradas, `/<token>` e `/<token>/`, apontando para
   `https://obra-nova-two.vercel.app/p/<token>`. Depois, dentro de
   `rd-propostas`:
   ```
   git add -A && git commit -m "Rewrite do orçamento de <cliente>"
   git push
   npx vercel --prod --yes --scope rodrigoplimafreires-projects
   ```
6. **Conferir no navegador** com a senha: card de resumo, subtotais, total,
   parcelas, normas e as duas assinaturas. Nunca dizer "pronto" sem isso.
7. **Relatório ao Rodrigo**: link, senha, tabela por grupo, total, pagamento e
   uma lista numerada do que o Reginato precisa confirmar (preços que são
   estimativa, medidas assumidas, dados que não vieram).
8. **Commit** do script no `obra-nova`. Os scripts guardam a senha da
   proposta, e o classificador de segurança bloqueia: pedir autorização ao
   Rodrigo, que costuma dar.

Mudança de código no app (`src/`) só vai ao ar com deploy manual — o push no
GitHub **não** publica:
```
npx vercel --prod --yes --scope rodrigoplimafreires-projects
```

## As regras do Reginato (fixadas em novembro de 2026)

- **Preço nunca é inventado em silêncio.** Quando ele não manda preço, a RD
  estima pela tabela de mão de obra (`orc_bases_de_preco`, "Mão de obra ·
  empresa (2025 + 10%)") e pelos orçamentos anteriores, e o relatório diz quais
  preços são estimativa. Quando ele manda um número, usa-se o número dele.
- **Pedido para mudar o item não é pedido para mudar o preço.** Ajustar
  escopo, sim; trocar preço, só com o número dele.
- **Material ou só mão de obra**: seguir o que ele disser. Quando não disser,
  o padrão recente é material e mão de obra — e avisar no relatório.
- **Cimento a R$ 50,00 o saco.** Rebotec a R$ 600,00 o balde de 25 kg.
- **Piso de concreto a R$ 131,00/m²** com material e mão de obra, sem brita;
  com a brita, R$ 137,00/m². Só mão de obra, R$ 50,00/m².
- **20% de acréscimo (BDI)** para andaime, betoneira, ferramentas e insumos.
  O padrão é embutir nos preços de cada linha (Degas, José Bento); o Gleison
  usou uma linha separada. Ele pede assim: "bota 20% no geral".
- **Pagamento**: 70% no início e o saldo na entrega, salvo pedido diferente.
  Três parcelas iguais quando ele pedir "dividir em três de acordo com o tempo
  de execução" (`entrada_percentual` preenchido e `parcelas: 3`).
- **Prazo** em dias úteis, com semanas e dias corridos quando houver
  cronograma.
- **Nota fiscal**: quando pedir, `nota_fiscal_percentual` (ex.: 15); o card de
  resumo mostra o total com nota sozinho.

## Preços já praticados (referência, custo antes dos 20%)

| Serviço | Só mão de obra | Material e mão de obra |
| --- | --- | --- |
| Pintura interna, por m² | R$ 25,00 | R$ 31,00 |
| Pintura externa acrílica, por m² | R$ 33,00 | R$ 41,00 a 42,00 |
| Pintura de forro, por m² | R$ 30,00 | R$ 36,00 (R$ 46,00 em drywall novo, com selador) |
| Massa corrida, por m² | R$ 23,00 a 28,00 | R$ 30,00 a 33,00 |
| Chapisco e reboco, por m² | R$ 49,50 | R$ 62,50 |
| Alvenaria de muro, por m² | R$ 88,00 | R$ 128,00 |
| Cinta de amarração, por m | — | R$ 120,00 a 140,00 |
| Corte contra umidade ascendente (rebotec), por m | R$ 85,00 | R$ 121,00 |
| Rodapé, retirar e reinstalar, por m | R$ 20,00 | R$ 24,00 |
| Impermeabilização com argamassa polimérica, por m² | R$ 45,00 | — |
| Assentamento de piso cerâmico, por m² | R$ 60,00 a 100,00 | — |
| Contrapiso, por m² | R$ 35,00 a 45,00 | — |
| Demolição de piso, por m² | R$ 30,00 a 45,00 | — |
| Forro de drywall, por m² | R$ 33,00 | R$ 120,00 |
| Caçamba licenciada | — | R$ 420,00 |
| Ponto de água ou esgoto com abertura e recomposição | R$ 300,00 | R$ 380,00 a 500,00 |

A tabela completa de mão de obra está no banco e no painel, em "Biblioteca".

## Armadilhas que já custaram retrabalho

- `observacoes`, `apresentacao`, `intro_custos` e `nota_custos` **vão ao
  cliente**. Nada de nota interna, nome do Reginato com data ou nome de coluna
  ali. Comentário interno fica no script.
- Republicar cria uma versão nova que o cliente vê; antes, conferir se o
  orçamento não tem aceite registrado.
- Normas são por orçamento (`orc_normas`): citar só as das disciplinas da obra.
- `src/lib/database.types.ts` é escrito à mão. **Nunca regenerar.**
- No Bash deste Windows, todo comando sai com código 1: julgar pela saída.
  Texto com acento dentro de heredoc às vezes quebra o Bash — escrever o
  arquivo com a ferramenta de escrita e rodar `python -I arquivo.py`.
- Encadear `| grep` esconde falha: um passo quebrado não impede o seguinte.
  Conferir cada saída antes de publicar.
