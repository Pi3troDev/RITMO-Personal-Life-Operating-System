/**
 * "O que estudar": uma lista fixa, escrita à mão. Sem IA e sem chamadas externas.
 * Cada área vira uma trilha com o mesmo nome quando a pessoa adiciona um tópico.
 */
import type { PaletteColor } from '@ritmo/shared';

export type Level = 'Começo' | 'Intermediário' | 'Avançado';

export interface CatalogTopic {
  title: string;
  level: Level;
  why: string;
}

export interface CatalogArea {
  id: string;
  name: string;
  color: PaletteColor;
  topics: CatalogTopic[];
}

const topic = (level: Level, title: string, why: string): CatalogTopic => ({ level, title, why });

export const CATALOG: CatalogArea[] = [
  {
    id: 'java',
    name: 'Java',
    color: 'coral',
    topics: [
      topic(
        'Começo',
        'Classes, objetos e encapsulamento',
        'É a base de tudo o que vem depois em Java.',
      ),
      topic(
        'Começo',
        'Coleções: List, Set e Map',
        'Quase todo programa guarda e procura coisas numa coleção.',
      ),
      topic(
        'Começo',
        'Exceções e tratamento de erros',
        'Errar de um jeito claro economiza horas de depuração.',
      ),
      topic(
        'Intermediário',
        'Streams e expressões lambda',
        'Deixa o código que filtra e transforma listas curto e legível.',
      ),
      topic(
        'Intermediário',
        'Interfaces, herança e composição',
        'Ajuda a decidir como juntar as peças sem criar um nó.',
      ),
      topic(
        'Avançado',
        'Concorrência e threads virtuais',
        'Um servidor atende muita gente ao mesmo tempo, e é aqui que os bugs se escondem.',
      ),
    ],
  },
  {
    id: 'spring',
    name: 'Spring',
    color: 'green',
    topics: [
      topic(
        'Começo',
        'Injeção de dependências',
        'É a ideia central do Spring: entender isto tira a sensação de mágica.',
      ),
      topic(
        'Começo',
        'Controllers REST e validação',
        'É a porta de entrada da sua API, onde os dados ruins devem parar.',
      ),
      topic(
        'Intermediário',
        'Spring Data JPA e relacionamentos',
        'Grava e busca no banco sem repetir SQL em cada lugar.',
      ),
      topic(
        'Intermediário',
        'Transações com @Transactional',
        'Evita que uma operação fique pela metade quando algo falha.',
      ),
      topic(
        'Intermediário',
        'Tratamento global de erros com ProblemDetail',
        'Faz a API responder erros sempre no mesmo formato.',
      ),
      topic(
        'Avançado',
        'Spring Security: filtros e autorização',
        'Protege os dados de cada pessoa, o ponto em que errar custa caro.',
      ),
    ],
  },
  {
    id: 'sql',
    name: 'SQL',
    color: 'sky',
    topics: [
      topic(
        'Começo',
        'SELECT, filtros e ordenação',
        'É o jeito de fazer perguntas aos seus dados.',
      ),
      topic(
        'Começo',
        'JOINs entre tabelas',
        'As informações ficam separadas, e é o JOIN que junta de novo.',
      ),
      topic(
        'Intermediário',
        'GROUP BY e funções de agregação',
        'Transforma linhas em totais, médias e relatórios.',
      ),
      topic(
        'Intermediário',
        'Modelagem e normalização',
        'Um bom desenho de tabelas evita dados repetidos e contraditórios.',
      ),
      topic(
        'Avançado',
        'Índices e plano de execução',
        'Explica por que uma consulta está lenta e como consertar.',
      ),
    ],
  },
  {
    id: 'git',
    name: 'Git',
    color: 'amber',
    topics: [
      topic(
        'Começo',
        'Commits, histórico e diff',
        'Permite experimentar sem medo, porque dá para voltar.',
      ),
      topic(
        'Começo',
        'Branches e pull requests',
        'É como times entregam mudanças sem atrapalhar uns aos outros.',
      ),
      topic(
        'Intermediário',
        'Resolver conflitos de merge',
        'Conflito vai acontecer, e com prática ele deixa de assustar.',
      ),
      topic('Avançado', 'Rebase, reflog e recuperação', 'Salva o trabalho que parecia perdido.'),
    ],
  },
  {
    id: 'testes',
    name: 'Testes',
    color: 'violet',
    topics: [
      topic(
        'Começo',
        'Testes unitários com JUnit',
        'Prova que a regra funciona antes de o usuário descobrir.',
      ),
      topic(
        'Intermediário',
        'Mocks com Mockito',
        'Testa uma peça sem precisar ligar o resto do sistema.',
      ),
      topic(
        'Intermediário',
        'Testes de integração com Testcontainers',
        'Testa contra um banco de verdade, sem sujar o seu.',
      ),
      topic(
        'Intermediário',
        'Testes de tela com Testing Library',
        'Confere o que a pessoa vê e toca, não os detalhes internos.',
      ),
      topic(
        'Avançado',
        'TDD: teste antes do código',
        'Obriga a pensar no comportamento antes de escrever a solução.',
      ),
    ],
  },
  {
    id: 'seguranca',
    name: 'Segurança',
    color: 'pink',
    topics: [
      topic('Começo', 'OWASP Top 10', 'É o mapa das falhas mais comuns em aplicações web.'),
      topic(
        'Começo',
        'Senhas e hashing',
        'Senha nunca se guarda em texto puro: entenda o porquê e o como.',
      ),
      topic(
        'Intermediário',
        'Autenticação com JWT e refresh token',
        'É o que mantém a pessoa logada sem expor a sessão.',
      ),
      topic(
        'Intermediário',
        'CORS, CSRF e XSS',
        'Três siglas que aparecem em qualquer site com login.',
      ),
      topic(
        'Avançado',
        'Gestão de segredos',
        'Chave vazada no repositório é um dos acidentes mais caros e mais evitáveis.',
      ),
    ],
  },
  {
    id: 'react',
    name: 'React',
    color: 'jade',
    topics: [
      topic(
        'Começo',
        'Componentes, props e estado',
        'São as três ideias que sustentam qualquer tela.',
      ),
      topic(
        'Começo',
        'Listas, formulários e eventos',
        'É o dia a dia de quem constrói interfaces.',
      ),
      topic(
        'Intermediário',
        'useEffect e quando não usar',
        'Evita laços infinitos e estados fora de sincronia.',
      ),
      topic(
        'Intermediário',
        'Dados do servidor com React Query',
        'Cuida de carregamento, erro e cache por você.',
      ),
      topic(
        'Intermediário',
        'Acessibilidade em componentes',
        'Faz a tela funcionar com teclado e leitor de tela.',
      ),
      topic(
        'Avançado',
        'Desempenho e renderizações',
        'Ajuda a achar o que deixa a tela lenta antes de sair otimizando.',
      ),
    ],
  },
  {
    id: 'docker',
    name: 'Docker',
    color: 'sky',
    topics: [
      topic(
        'Começo',
        'Imagens e containers',
        'Faz o programa rodar igual no seu computador e no servidor.',
      ),
      topic('Começo', 'Dockerfile', 'É a receita escrita de como montar a sua aplicação.'),
      topic('Intermediário', 'Docker Compose', 'Sobe banco, API e tela juntos com um comando.'),
      topic(
        'Avançado',
        'Imagens menores e seguras',
        'Build em etapas e usuário sem privilégios reduzem tamanho e risco.',
      ),
    ],
  },
  {
    id: 'aws',
    name: 'AWS e filas',
    color: 'amber',
    topics: [
      topic(
        'Começo',
        'IAM: usuários, papéis e políticas',
        'Define quem pode fazer o quê, e é o primeiro cuidado na nuvem.',
      ),
      topic('Começo', 'S3 para arquivos', 'É o lugar padrão para guardar fotos, anexos e backups.'),
      topic(
        'Começo',
        'Custos e alertas de gasto',
        'Evita a surpresa na fatura enquanto você aprende.',
      ),
      topic(
        'Intermediário',
        'Filas com SQS e fila de mensagens mortas',
        'Tira o trabalho demorado da requisição e não perde o que falhou.',
      ),
      topic(
        'Intermediário',
        'Funções com Lambda',
        'Roda código só quando algo acontece, sem cuidar de servidor.',
      ),
      topic(
        'Avançado',
        'Mensageria: entrega repetida e idempotência',
        'Uma mensagem pode chegar duas vezes, e o sistema precisa aguentar.',
      ),
    ],
  },
  {
    id: 'estruturas',
    name: 'Estruturas de dados',
    color: 'violet',
    topics: [
      topic(
        'Começo',
        'Notação Big O',
        'Dá palavras para comparar se uma solução vai aguentar muitos dados.',
      ),
      topic('Começo', 'Pilhas e filas', 'Aparecem do "desfazer" ao processamento de tarefas.'),
      topic('Intermediário', 'Tabelas hash', 'Explica por que procurar num Map é tão rápido.'),
      topic(
        'Intermediário',
        'Busca binária e ordenação',
        'São os algoritmos que mais caem em entrevistas.',
      ),
      topic('Avançado', 'Árvores e grafos', 'Estão por trás de índices, pastas, menus e rotas.'),
    ],
  },
];
