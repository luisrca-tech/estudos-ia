# Degrau · Plano: nota 0–10 por fonte e "Na época × hoje"

Data: 01/12/2026 · Autor: Planejamento · Para: Principal → Coder (T3 Code) · Validação: QA e Code Reviewer

Origem: estudo do 1º tópico do M1 com a skill `/degrau` (01/12/2026). O Luis pediu duas coisas: (1) uma nota de 0 a 10 para o entendimento e uma comparação "como a fonte explica × como está hoje" dentro da skill; (2) notas por tópico e por módulo no app. A parte da skill já foi aplicada à mão nessa sessão e serve de exemplo do formato (arquivo pessoal, fora do repo).

Base lida: `.claude/skills/degrau/SKILL.md` (69 linhas, commit `58c85ff`), `docs/spec-v0.md` (§6.1 a §6.5), `packages/db/src/schema/study.ts`, `content.ts`, `enums.ts`, `packages/api/src/routers/modules.ts`, `apps/web/src/components/screens/module-screen.tsx` e `modules-screen.tsx`, `apps/web/src/lib/study-labels.ts`, `docs/design-system.md`.

Convenção: **[Fato]** foi verificado no código; **[Suposição]** é uma escolha minha, pequena e reversível; **[Decisão em aberto]** fica para o Luis (seção 3).

---

## 1. Escopo

### Parte A · Skill `/degrau` (só texto, 1 arquivo)
1. Passo 3 abre com a **nota 0–10** do resumo de memória e uma linha de justificativa (o que subiu e o que puxou para baixo).
2. Nova seção **"Na época × hoje"**: uma tabela que compara o que a fonte afirmava na data dela com o estado atual, marcada como fora da fonte. Só aparece quando a fonte tem mais de ~1 ano ou quando o assunto mudou.
3. O arquivo salvo no passo 6 leva no topo a fonte, a data do estudo, a nota com a justificativa e a tabela, antes das notas atômicas.

### Parte B · Feature no app: "Fontes estudadas"
1. Registrar, por módulo, cada fonte estudada (título, URL opcional, data) com a **nota 0–10** do entendimento e a justificativa.
2. Mostrar a **nota agregada do módulo** na tela do módulo e no mapa de módulos, ao lado da escada de degraus.
3. A nota **não** muda nenhuma regra fixa nem o degrau.

### Fora do escopo
- Nenhuma mudança nas regras fixas: GAPS `[1,2,4,14]`, mínimo de 5 min, resumo em 24 h e no máximo 3 revisões/dia na importação.
- Nada de importar automaticamente o arquivo de notas da skill para o app. As notas continuam sendo criadas à mão, como hoje.
- Nenhuma nota pessoal, export ou exemplo real no repositório público.
- Nenhuma IA no app (a nota vem da skill, que roda fora do app; o tutor é V1).
- Nada de gráfico de evolução da nota no tempo (dá para fazer depois com os mesmos dados).

---

## 2. Estado atual que o plano respeita

- **[Fato]** Não existe entidade "tópico" nem "fonte" no banco. A nota (`note`) é **por conceito** e tem `sourceUrl` e `sessionId` opcionais. A sessão (`study_session`) é ligada ao módulo e não tem fonte.
- **[Fato]** O degrau do módulo (`module_progress.mastery_level`, 0 a 5) é **manual**: o Luis escolhe na escada (`modules.setMastery`). A tela só sugere a próxima ação (`NEXT_STEP_ACTION`). O importador do HTML grava degrau 3 quando a caixa "Cheguei ao degrau 3" está marcada.
- **[Fato]** O mapa de módulos desenha 5 células por módulo (`degreeCells`) e a meta "degrau 3 em todos".
- Consequência: a nota 0–10 é **por fonte**, não por nota atômica nem por sessão. Por isso ela ganha uma tabela própria, em vez de virar coluna de `note` ou de `study_session`.

---

## 3. Decisões em aberto (para o Luis)

1. **Onde a nota é registrada.** Recomendo: uma seção **"Fontes estudadas"** na tela do módulo, com um formulário curto (título, URL, data, nota, justificativa) e a opção de vincular a uma sessão recente do módulo. Motivo: a nota vale para a fonte inteira; no editor de notas ela se repetiria em 4 a 8 notas atômicas. Alternativa: pedir a nota ao concluir a sessão, mas uma fonte pode levar várias sessões.
2. **Como agrega no módulo.** Recomendo: **média simples da última nota de cada fonte**, com 1 casa decimal, exibida como "6,0 · 1 fonte". Se a mesma fonte for reestudada, vale a nota mais recente, e o histórico fica guardado. Alternativa: mediana (menos sensível a uma fonte muito fácil ou muito difícil), que só faz diferença a partir de 3 fontes.
3. **Se entra no critério de avanço.** Recomendo: **não entra**. A escada continua manual e a nota aparece só como informação ao lado dela. Motivo: a nota mede o primeiro resumo de memória, antes das correções, e não o domínio. Usá-la como trava puniria justamente o erro que o método quer provocar. Se quiser, mais tarde, um aviso ("média abaixo de 5: considere reestudar") fica como ideia, sem trava.

As tasks abaixo seguem as três recomendações. Se o Luis escolher outra opção, mudam só a B2 (agregação) e a B4 (onde fica o formulário).

---

## 4. Requisitos e critérios de aceite

### Skill
- R1. O passo 3 começa com `## Nota: N/10` e uma linha de justificativa, antes de "✅ Certo".
- R2. A nota segue uma régua fixa e escrita na skill, para ser comparável entre fontes. **[Suposição]** proposta de régua:
  - 0–2: não lembrou a tese central;
  - 3–4: lembrou a tese, mas errou a maior parte dos conceitos-chave;
  - 5–6: cobriu a maior parte, com erros em conceitos centrais;
  - 7–8: só erros de detalhe ou lacunas não centrais;
  - 9–10: conceitos centrais corretos e ligados ao módulo, sem erro relevante.
  A nota vale **só para o resumo de memória** do passo 2. Ela não sobe por causa das respostas do passo 4.
- R3. "Na época × hoje" aparece quando a fonte tem mais de ~1 ano **ou** o assunto mudou depois dela; senão, a skill escreve uma linha dizendo que a comparação não se aplica.
- R4. A tabela tem a coluna da fonte com o `[mm:ss]` ou o trecho e uma coluna "Hoje". Um aviso logo acima diz que a coluna "Hoje" vem do conhecimento do assistente e precisa ser verificada, com a data de corte quando ela for conhecida.
- R5. A regra de ouro continua valendo: nada de resumo da fonte antes do resumo do Luis. A tabela também só aparece no passo 3.
- R6. O arquivo do passo 6 tem este cabeçalho, antes das notas atômicas:
  ```
  # <módulo> · <título da fonte> (<autor>, <data da fonte>)
  - fonte: <url>
  - data do estudo: AAAA-MM-DD
  - nota do entendimento (resumo de memória): **N/10**. <justificativa>

  ## Na época × hoje
  | Fonte (<ano>) | Hoje |
  |---|---|
  ---
  ```
- R7. No fim, a skill lembra que a nota é registrada no app em "Fontes estudadas" do módulo (só depois que a Parte B existir).

### App
- R8. Uma fonte estudada tem: módulo (obrigatório), título (obrigatório), URL (opcional, validada), data do estudo (padrão hoje em `APP_TZ`), nota inteira de 0 a 10 (obrigatória), justificativa (opcional, até 500 caracteres) e sessão vinculada (opcional, do mesmo módulo).
- R9. A nota agregada do módulo é a média da última nota de cada fonte, com a fonte identificada pela URL normalizada ou, sem URL, pelo título. Sem fontes, mostra "sem nota".
- R10. A tela do módulo mostra a média, a contagem de fontes e a lista de fontes (a mais recente primeiro), com editar e apagar.
- R11. O mapa de módulos mostra a média ao lado das 5 células da escada, sem mudar as células nem a meta.
- R12. O degrau, as revisões, a cobrança de resumo e a importação se comportam exatamente como antes.

---

## 5. Plano de entrega

| Fatia | Entrega | Depende de |
|---|---|---|
| S1 | Skill `/degrau` atualizada | nada (pode ir já) |
| B1 | Tabela `studied_source` + migration | decisões 1 e 2 |
| B2 | Regra pura de agregação + testes | nada (pode ir em paralelo à B1) |
| B3 | Router `sources` + média em `modules.list` e `modules.get` | B1, B2 |
| B4 | UI: seção "Fontes estudadas" e média no mapa | B3 |
| B5 | Jornada de QA e revisão | B4 |

S1 e B1–B5 podem ir em PRs/commits separados. Cada fatia do app sobe para produção no push da main, então B1 a B3 não podem quebrar telas existentes. Elas só adicionam.

---

## 6. Tasks

### S1 · Skill `/degrau`: nota 0–10 e "Na época × hoje"
- **Contexto:** `.claude/skills/degrau/SKILL.md`. As mudanças R1 a R7 foram testadas à mão no estudo do M1 em 01/12/2026.
- **Fazer:**
  1. No passo 3, antes de "✅ Certo", incluir o bloco da nota com a régua de R2.
  2. Depois de "❓ Sem sustentação na fonte", incluir o bloco **"Na época × hoje"** com a condição de R3 e o aviso de R4.
  3. No passo 5 ou 6, incluir o cabeçalho do arquivo de R6.
  4. No fim do passo 6, incluir a linha de R7 como "quando o app tiver Fontes estudadas" (ou deixar para a B4).
  5. Atualizar a `description` do frontmatter para citar a nota 0–10.
- **Pronto quando:** o diff toca só o `SKILL.md`; a regra de ouro e os passos 1, 2 e 4 seguem iguais; uma rodada de teste com uma fonte de 2023 produz a nota com justificativa, a tabela com aviso e o arquivo com cabeçalho; uma rodada com uma fonte recente produz a linha "não se aplica".
- **Não fazer:** colar exemplos reais de notas do Luis na skill (o repo é público); mudar o formato das notas atômicas; mudar o caminho `~/degrau-notas/`.

### B1 · Banco: tabela `studied_source`
- **Contexto:** `packages/db/src/schema/study.ts`, migrations versionadas (`db:generate` + `db:migrate`, nunca `db:push`), Neon em produção.
- **Fazer:** criar `studied_source` com `id uuid`, `module_id` (FK `module`, `restrict`), `session_id` (FK `study_session`, `set null`, opcional), `title text not null`, `source_url text` opcional, `studied_on date not null`, `score smallint not null` com `check (score between 0 and 10)`, `rationale text` opcional, `created_at` e `updated_at`. Índice em `(module_id, studied_on)`. Exportar no `schema/index.ts` e nas relations.
- **Pronto quando:** a migration nova é gerada e aplicada no Postgres local (5433) sem tocar em tabelas existentes; o check recusa 11 e -1; o `check-types` passa.
- **Não fazer:** coluna em `note` ou `study_session`; `unique` por URL (o histórico de reestudo é guardado); `db:push`.

### B2 · Regra pura: média do módulo
- **Contexto:** regras puras em `packages/api/src/rules/`, testadas com vitest e sem banco (como `review.ts`).
- **Fazer:** criar `rules/source-score.ts` com `moduleScore(entries)`, que devolve `{ average: number | null, sources: number, latestAt: string | null }`. Agrupar por URL normalizada (minúsculas, sem barra final, sem `utm_*`) ou pelo título sem espaços extras e em minúsculas; pegar a entrada mais recente de cada grupo (`studied_on` e depois `created_at`); fazer a média e arredondar para 1 casa.
- **Pronto quando:** os testes cobrem: lista vazia → `null`; uma fonte; duas fontes; mesma fonte reestudada (vale a última); mesma URL com e sem barra final; fonte sem URL; arredondamento (6,25 → 6,3).
- **Não fazer:** acessar o banco; ler `Date.now()` (receber dados prontos).

### B3 · API: router `sources` e média nos módulos
- **Contexto:** `packages/api/src/routers/`, `publicProcedure` atrás da sessão do app, zod.
- **Fazer:** `sources.listByModule`, `sources.create`, `sources.update` e `sources.delete`. Validar a nota inteira de 0 a 10, a URL com `z.url()`, a justificativa com até 500 caracteres e a `sessionId` (precisa ser do mesmo módulo, senão `BAD_REQUEST`). Incluir `score: { average, sources }` em `modules.list` e no detalhe do módulo, usando a B2.
- **Pronto quando:** as procedures respondem com os dados certos para um módulo sem fontes, com 1 e com 2 fontes; a sessão de outro módulo é recusada; o shape antigo de `modules.list` segue igual, só com o campo novo.
- **Não fazer:** mexer em `setMastery`, `summary-alerts`, `review` ou no importador.

### B4 · UI: "Fontes estudadas" e média no mapa
- **Contexto:** `module-screen.tsx` (seção "Meu degrau"), `modules-screen.tsx` (células da escada), `docs/design-system.md` e os componentes de `packages/ui`. Não há tela desenhada em `docs/design/` para isto: siga os padrões das seções existentes.
- **Fazer:**
  1. Na tela do módulo, uma seção **"Fontes estudadas"** abaixo de "Meu degrau": a média ("6,0 · 1 fonte", ou "sem nota"), a lista (título com link, data, nota, justificativa) e o botão "Registrar fonte", que abre um formulário com os campos de R8. O seletor de sessão lista só as sessões concluídas do módulo nos últimos 30 dias.
  2. No mapa de módulos, o texto da média ao lado das células, em `text-muted-foreground`. Sem nota, nada aparece.
  3. Editar e apagar com confirmação, e toasts de erro como os do degrau.
- **Pronto quando:** funciona em 360 px e no desktop, nos temas claro e escuro; o campo de nota só aceita inteiros de 0 a 10; as células da escada e a meta "degrau 3" não mudam; tudo é navegável pelo teclado, com `label` em cada campo.
- **Não fazer:** cor de alerta pela nota (vermelho/verde); travar ou sugerir degrau pela nota; gráfico de evolução.

### B5 · QA e revisão
- **Jornada:** no local, registrar uma fonte com nota 6 no M1 → a média aparece no módulo e no mapa → registrar a mesma URL com nota 8 → a média vira 8,0 com 1 fonte → registrar outra fonte com nota 5 → 6,5 com 2 fontes → apagar uma → a média é recalculada → a sessão, o resumo em 24 h, as revisões e o degrau seguem iguais.
- **Pronto quando:** o QA passa a jornada com evidências (capturas); o Code Reviewer não aponta bloqueio; produção (`degrau-ia.vercel.app`) mostra a seção depois do deploy, com a migration aplicada no Neon.

---

## 7. Métricas e riscos

- **Métrica de uso (manual, sem instrumentar):** as fontes estudadas a partir de agora têm nota registrada no app. Não há meta numérica; seria inventada.
- **Risco: nota inconsistente entre sessões da skill.** Mitigação: a régua fixa de R2 e a justificativa obrigatória na skill.
- **Risco: a coluna "Hoje" errar** (conhecimento do assistente desatualizado). Mitigação: o aviso de R4 e a orientação de verificar antes de virar nota.
- **Risco: a migration em produção.** É só uma tabela nova, sem alterar as existentes. O deploy é automático no push da main, então a migration precisa rodar no Neon antes do deploy da B4 (o Coder confirma como as migrations sobem hoje).
