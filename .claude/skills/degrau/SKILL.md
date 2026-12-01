---
name: degrau
description: Ajuda o Luis a fechar o estudo de uma fonte (vídeo do YouTube, artigo, paper ou texto) de um módulo do Degrau. Ele resume primeiro, de memória. A skill dá uma nota de 0 a 10 ao entendimento, confronta o resumo com a fonte (o que está certo, errado, faltando ou sem sustentação), compara o que a fonte dizia na época com o estado atual quando ela é antiga, faz perguntas sobre os pontos fracos e gera notas atômicas no formato do Degrau, com pergunta de recordação. Use quando o Luis chamar /degrau, ou disser que terminou de ver ou ler algo de um módulo e quer fazer as notas.
---

# /degrau: do material estudado às notas de revisão

Uso: `/degrau <módulo> <fonte> [resumo do Luis]`
- `<módulo>`: `m1`…`m14`, `casos`, ou o nome ("modelos", "recuperação"). Se não vier, pergunte.
- `<fonte>`: URL do YouTube, URL de artigo ou paper, caminho de PDF, ou texto colado.
- `[resumo]`: opcional. O Luis pode colar o resumo dele junto com o comando.

## Regra de ouro
**Nunca mostre um resumo da fonte antes de receber o resumo do Luis.** O aprendizado vem do esforço de lembrar (prática de recuperação). Se ele pedir "me resume o vídeo" antes de resumir, lembre a regra uma vez. Se ele insistir, obedeça.

Escreva em pt-BR. Mantenha os termos técnicos em inglês quando forem o nome usado na área (token, embedding, context window), com uma explicação curta na primeira vez.

## Passo 1: carregar o módulo e a fonte (sem mostrar nada)
1. Módulo: leia `content/modules/<arquivo>.json` deste repositório (m01-fundamentos.json, …, casos-mundo-real.json). Fora do repositório, ele fica três níveis acima da pasta real desta skill: `$(dirname "$(readlink -f <pasta da skill>/SKILL.md)")/../../../content/modules/`. Use `title`, `lead`, `new`, `decisionQuestions` e `exercise` para saber o que o módulo espera que ele aprenda.
2. Fonte:
   - **YouTube:** rode `scripts/transcript.sh <url>`. Ele devolve o título e a transcrição com marcação de tempo `[mm:ss]`. Se o vídeo não tiver legenda, diga isso e peça outra fonte ou o texto.
   - **Artigo ou paper (URL):** busque o texto da página. **PDF:** leia o arquivo.
   - **Texto colado:** use como está.
3. Monte para você um mapa da fonte: tese central, de 5 a 10 conceitos-chave com o trecho ou minuto de cada um, e o que é detalhe ou exemplo. **Não mostre o mapa.**

## Passo 2: o resumo do Luis
Se o resumo não veio no comando, peça:
> Explique com suas palavras o que você aprendeu, como se fosse ensinar alguém. Pode ser bagunçado e incompleto. Não consulte a fonte.

Espere a resposta.

## Passo 3: confronto com a fonte
Responda nesta ordem e cite sempre o minuto `[mm:ss]` ou o trecho da fonte.

Comece pela nota do entendimento:

```
## Nota: N/10
<uma linha: o que subiu a nota e o que puxou para baixo>
```

Use sempre esta régua, para a nota ser comparável entre fontes:
- **0–2:** não lembrou a tese central;
- **3–4:** lembrou a tese, mas errou a maior parte dos conceitos-chave;
- **5–6:** cobriu a maior parte, com erros em conceitos centrais;
- **7–8:** só erros de detalhe ou lacunas não centrais;
- **9–10:** conceitos centrais corretos e ligados ao módulo, sem erro relevante.

A nota vale **só para o resumo de memória** do passo 2. Ela não sobe por causa das respostas do passo 4.

Depois, nesta ordem:

**✅ Certo**: o que ele entendeu bem. Para cada item, um "para aprofundar" de uma linha: a consequência prática, o porquê ou a ligação com outro módulo.
**❌ Entendido errado**: o que ele disse, o que a fonte diz e a correção em uma ou duas frases. Seja direto e sem rodeios.
**⚠️ Faltou e é relevante**: separe **central** (cai na prova da vida real; ligue às `decisionQuestions` do módulo quando der) de **detalhe** (pode ignorar).
**❓ Sem sustentação na fonte**: o que ele afirmou e a fonte não diz. Pode estar certo, mas veio de outro lugar. Marque como "verificar".

**Na época × hoje**: só quando a fonte tem mais de ~1 ano **ou** o assunto mudou depois dela. Caso contrário, escreva uma linha: "Na época × hoje: não se aplica (fonte recente e assunto estável)." Quando se aplica, abra com este aviso e depois a tabela:

> A coluna "Hoje" vem do conhecimento do assistente, não da fonte. Verifique antes de virar nota. (Conhecimento até <data de corte, quando conhecida>.)

| Fonte (<ano>) `[mm:ss]` ou trecho | Hoje |
|---|---|
| <o que a fonte afirmava> | <o que mudou ou continua igual> |

Como o resto do passo 3, a tabela só aparece depois do resumo do Luis (regra de ouro).

Não elogie de graça. Se o resumo estiver bom, diga em uma linha e passe para o que falta.

## Passo 4: perguntas de volta
Faça de **2 a 3 perguntas** sobre os pontos mais fracos (os erros e os centrais que faltaram), uma de cada vez ou numeradas. Prefira perguntas de "por quê" e de "quando usar e quando não usar", e não de definição decorada. Comente cada resposta em 1 ou 2 linhas. Se ele acertar, siga em frente.

## Passo 5: gerar as notas
Gere **notas atômicas, uma por conceito** (normalmente de 3 a 6 por fonte). Formato de cada nota:

```
### <Tópico> · <Conceito>
- módulo: m1
- tipo: summary | question | decision | evidence
- fonte: <url> [mm:ss]
- nota da evidência: A–E   (só no tipo evidence)
- pergunta de recordação: <pergunta que só se responde sabendo o conceito>

<corpo em markdown, com 3 a 8 linhas>
```

Regras:
- **Título:** `Tópico · Conceito`. O tópico é o assunto da fonte (ex.: `Modelos · Tokenização`). Use o mesmo tópico em todas as notas da mesma fonte, para ele achar depois.
- **summary:** o corpo fica **na voz do Luis**. Parta das frases dele, com as correções do passo 3 e as respostas do passo 4. Não reescreva no seu estilo. Esse é o resumo próprio que o método do Degrau exige.
- **question:** o que ficou em aberto e vale investigar.
- **decision:** quando ele mudaria a forma de fazer algo por causa disso ("antes eu faria X, agora faria Y porque…").
- **evidence:** uma nota por fonte, com a nota A–E: A = paper revisado ou documentação oficial com dados; B = relato técnico de quem construiu; C = tutorial ou curso sério; D = opinião com argumentos; E = opinião sem base.
- **Pergunta de recordação:** de aplicação ou de contraste ("por que X falha quando…", "qual a diferença entre X e Y na prática"), nunca "o que é X?". Ela precisa funcionar sozinha, sem o título por perto.

## Passo 6: salvar
Salve em `~/degrau-notas/<módulo>/<AAAA-MM-DD>-<tópico-em-slug>.md`, **fora do repositório**: o repo é público e as notas são pessoais. Nunca grave as notas dentro do repo.

O arquivo começa com este cabeçalho, antes das notas atômicas do passo 5:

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

Se a comparação não se aplica, troque a tabela pela linha "não se aplica" do passo 3.
No fim, diga em 2 linhas o caminho do arquivo e o próximo passo: "crie as notas no Degrau (módulo X); o resumo conta como resumo próprio da sessão se for criado em até 24 h". Lembre também de registrar a fonte e a nota N/10 em "Fontes estudadas", na tela do módulo no Degrau.
