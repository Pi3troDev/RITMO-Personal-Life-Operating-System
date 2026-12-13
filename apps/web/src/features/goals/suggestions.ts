import type { GoalInput } from '@ritmo/shared';

/** Ideias para começar. Tocar só preenche o formulário: nada é criado antes de salvar. */
export const GOAL_SUGGESTIONS: (GoalInput & { hint: string })[] = [
  {
    name: 'Viajar para fora',
    icon: 'plane',
    color: 'sky',
    category: 'personal',
    progressMode: 'milestones',
    hint: 'Por etapas',
    milestones: [
      { title: 'Tirar o passaporte' },
      { title: 'Juntar o dinheiro' },
      { title: 'Comprar a passagem' },
    ],
  },
  {
    name: 'Reserva de emergência',
    icon: 'money',
    color: 'green',
    category: 'financial',
    progressMode: 'metric',
    metric: { kind: 'money', target: 500_000, unit: '' },
    hint: 'Por valor guardado',
  },
  {
    name: 'Inglês fluente',
    icon: 'languages',
    color: 'pink',
    category: 'academic',
    progressMode: 'milestones',
    hint: 'Por etapas',
    milestones: [{ title: 'Ver uma série sem legenda' }, { title: 'Conversar por 15 minutos' }],
  },
  {
    name: 'Primeira vaga como dev',
    icon: 'code',
    color: 'violet',
    category: 'professional',
    progressMode: 'milestones',
    hint: 'Por etapas',
    milestones: [
      { title: 'Publicar o portfólio' },
      { title: 'Atualizar o currículo' },
      { title: 'Candidatar-se a 10 vagas' },
    ],
  },
  {
    name: 'Ler 12 livros',
    icon: 'book',
    color: 'amber',
    category: 'intellectual',
    progressMode: 'metric',
    metric: { kind: 'count', target: 12, unit: 'livros' },
    hint: 'Por quantidade',
  },
  {
    name: 'Cuidar da saúde',
    icon: 'dumbbell',
    color: 'coral',
    category: 'health',
    progressMode: 'manual',
    hint: 'Você informa o avanço',
  },
];
