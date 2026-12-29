# RITMO: design system (Dark Minimal + Orange)

Este é o guia visual em vigor. Os valores moram em `apps/web/src/styles/tokens.css`; se um valor mudar lá, atualize aqui.

## 1. Princípios

1. **Sistema sério e calmo.** Superfícies planas, bordas de 1px, muito espaço. Sem degradê, brilho, vidro, neon ou sombra colorida.
2. **Laranja é destaque, não decoração.** Serve para a ação principal da tela, o que está selecionado, o foco do teclado, o "agora" e o progresso. Se tudo é laranja, nada é.
3. **Cor precisa significar algo.** Estado (erro, atraso, aviso) ou uma escolha da pessoa (área, hábito, objetivo). O resto é neutro.
4. **Hierarquia por tipografia e espaço**, não por ícones e caixas. Um rótulo, um número e uma frase bastam.
   A exceção é o menu lateral: cada ícone fica num quadrado com a cor suave do seu grupo, sem brilho.
5. **Nunca depender só de cor:** junte texto, ícone ou forma.

## 2. Cores

Use sempre o utilitário do Tailwind (`bg-card`, `text-muted-foreground`, `border-border`). Não escreva valores hexadecimais em componentes.

### Superfícies e texto

| Token | Escuro | Claro | Quando usar |
|---|---|---|---|
| `background` | `#050505` | `#f6f6f5` | fundo da página e dos campos |
| `card` | `#0c0c0d` | `#ffffff` | cartões e painéis |
| `popover`, `muted` | `#111113` | `#ffffff`, `#efefed` | menus, diálogos, blocos internos |
| `accent` | `#262626` | `#eaeae8` | hover e item selecionado |
| `border` | `#202024` | `#e2e2df` | contorno de cartões e divisórias |
| `input` | `#666666` | `#878787` | contorno de campos (precisa ser mais forte) |
| `foreground` | `#f5f5f5` | `#171717` | texto principal |
| `muted-foreground` | `#a1a1a1` | `#525252` | texto secundário |
| `subtle-foreground` | `#949494` | `#636363` | sobrelinhas e metadados |

### Destaque: `primary` e `primary-fill`

O laranja `#f39a52` não tem contraste sobre branco, por isso há dois papéis:

| Token | Escuro | Claro | Quando usar |
|---|---|---|---|
| `primary` | `#f39a52` | `#9c480b` | texto, ícones, barras, anéis, bordas e marcas |
| `primary-fill` | `#f39a52` | `#f39a52` | fundo de botão |
| `primary-fill-hover` | `#ffad6b` | `#ffad6b` | hover do botão |
| `primary-fill-foreground` | `#1c1108` | `#1c1108` | texto sobre o botão laranja (sempre escuro) |
| `primary-soft` | 14% de laranja sobre o cartão | idem | fundo de filtro ou item selecionado |

Não use `bg-primary` com texto em um botão: use o `Button` padrão.

### Semânticas

`destructive` (erro, atraso, exclusão), `warning` (passou do limite, atenção), `success` (confirmação) e `info`. Cada uma tem a variante `-soft` para fundo.

### Cores que a pessoa escolhe

Áreas (`area-*`) e a paleta de hábitos, objetivos etc. (`components/shared/palette.ts`). São dessaturadas de propósito. Aplique com `paletteTone(cor)` e use `var(--tone)` em **marcas pequenas**: ponto, ícone, barra de progresso, borda fina. Nunca como fundo de um cartão inteiro, e sempre com o nome ao lado.

"Jade" continua sendo jade (`--jade`), não vira laranja.

## 3. Tipografia

Inter, servida pelo próprio app (`@fontsource-variable/inter`, por causa da CSP `font-src 'self'`). Pesos 400, 500 e 600. Não há fonte serifada.

| Uso | Classes |
|---|---|
| Saudação do Meu Dia | `text-3xl font-semibold tracking-tight` |
| Título de página | `PageHeader` (`text-2xl`) |
| Título de seção ou cartão | `text-sm font-semibold` ou `text-xl font-semibold` |
| Corpo | `text-sm` |
| Metadado | `text-xs text-muted-foreground` |
| Sobrelinha | `eyebrow` |

Números que mudam levam `tabular`.

## 4. Forma, espaço e movimento

- Raio base 8px: botões e campos `rounded-lg`, itens internos `rounded-xl`, cartões `surface` (12px). `rounded-full` só para pontos, avatares e anéis.
- Espaços na grade de 4px. Entre blocos da página `gap-5` ou `space-y-5`; dentro do cartão `p-4 sm:p-5`.
- Sombra só no que flutua (menus, diálogos, avisos). Cartão não tem sombra.
- Movimento curto (`--duration-*`). `rise` é a única entrada de página. Nada de cartão que cresce ou sobe no hover.

## 5. Componentes

| Preciso de | Use |
|---|---|
| Cartão | `surface` |
| Ação principal (uma por tela ou bloco) | `<Button>` |
| Ação secundária ou repetida em lista | `<Button variant="outline">` ou `ghost` |
| Excluir | `<Button variant="destructive">` |
| Campo | `Input`, `Textarea`, `Select` |
| Abas de uma página | `ViewTabs` (sublinhado) |
| Alternar modo dentro de um bloco | `Tabs` |
| Progresso | `ProgressBar`, `ProgressRing` |
| Cabeçalho | `PageHeader` |
| Ícones | `lucide-react`, `size-4`, `text-muted-foreground`, só quando ajudam a reconhecer algo |

`surface-hero` e `tinted` são nomes antigos, iguais a `surface`. Existem para telas escritas antes do redesign; não use em código novo.

## 6. Estados e acessibilidade

- Foco visível sempre (há um `:focus-visible` global; os componentes base têm anel próprio).
- Selecionado: `bg-accent` ou `bg-primary-soft` com `border-primary`, mais `aria-*` correspondente.
- Desabilitado: 50% de opacidade.
- Contraste mínimo WCAG AA nos dois temas.
- Alvo de toque confortável no celular (`--spacing-touch`, 44px) e nada de rolagem horizontal na página.
- Animações respeitam `prefers-reduced-motion`.

## 7. Lista de conferência para uma tela nova

- [ ] Só tokens, nenhum valor de cor solto.
- [ ] No máximo um botão laranja por bloco.
- [ ] Sem degradê, brilho, `backdrop-blur` ou sombra colorida.
- [ ] Sem ícone em cada número ou título.
- [ ] Testada no escuro, no claro e em 390px.
- [ ] Textos longos truncam ou quebram (`min-w-0`, `truncate`).

## Tela de entrada

Login e cadastro são a exceção: têm anéis, aurora, vidro e cores vivas próprias (`styles/auth.css`, tudo dentro de `.auth-stage`). Nada disso deve vazar para o resto do sistema.

## Logo

As barras do símbolo são verdes (`components/brand/ritmo-logo.tsx` e `public/favicon.svg`), mesmo com o destaque laranja da interface.
