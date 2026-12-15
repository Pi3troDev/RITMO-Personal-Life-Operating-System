/** Contas e textos do Dev Space, sem nada de tela. */
import {
  SKILL_AREAS,
  type DevBug,
  type DevIdea,
  type DevIdeaInput,
  type DevJob,
  type DevJobInput,
  type DevSkill,
  type SkillArea,
  type SkillStatus,
} from '@ritmo/shared';
import { SKILL_CATALOG } from './catalog';

/** Uma habilidade no mapa: do catálogo (marcada ou não) ou criada pela pessoa. */
export interface SkillNode {
  /** Identidade estável na tela: a chave do catálogo ou o id do registro. */
  key: string;
  catalogKey: string | null;
  area: SkillArea;
  name: string;
  status: SkillStatus;
  record: DevSkill | null;
  /** Criada pela pessoa: dá para renomear e excluir. */
  own: boolean;
}

export interface SkillGroup {
  name: string;
  nodes: SkillNode[];
}

export const OWN_GROUP = 'Minhas habilidades';

const catalogKeys = new Set(
  SKILL_AREAS.flatMap((area) => SKILL_CATALOG[area].flatMap((g) => g.skills.map((s) => s.key))),
);

/** Junta o catálogo fixo com o que o servidor guarda, por área. */
export function skillMap(area: SkillArea, records: DevSkill[]): SkillGroup[] {
  const byKey = new Map(records.flatMap((r) => (r.catalogKey ? [[r.catalogKey, r] as const] : [])));
  const groups = SKILL_CATALOG[area].map(({ name, skills }) => ({
    name,
    nodes: skills.map((skill): SkillNode => {
      const record = byKey.get(skill.key) ?? null;
      return {
        key: skill.key,
        catalogKey: skill.key,
        area,
        name: skill.name,
        status: record?.status ?? 'not_started',
        record,
        own: false,
      };
    }),
  }));
  // Uma chave que saiu do catálogo continua aparecendo, como habilidade própria.
  const own = records
    .filter((r) => r.area === area && !(r.catalogKey && catalogKeys.has(r.catalogKey)))
    .map((record): SkillNode => ({
      key: record.id,
      catalogKey: record.catalogKey,
      area,
      name: record.name,
      status: record.status,
      record,
      own: true,
    }));
  return own.length > 0 ? [...groups, { name: OWN_GROUP, nodes: own }] : groups;
}

export function skillStats(nodes: SkillNode[]) {
  const known = nodes.filter((n) => n.status === 'known').length;
  const studying = nodes.filter((n) => n.status === 'studying').length;
  const total = nodes.length;
  return { total, known, studying, percent: total ? Math.round((known / total) * 100) : 0 };
}

/** Sem acentos e sem maiúsculas, para a busca achar "seguranca" em "Segurança". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function filterBugs(bugs: DevBug[], query: string, tag: string | null): DevBug[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return bugs.filter((bug) => {
    if (tag && !bug.tags.includes(tag)) return false;
    const text = plain(
      [bug.title, bug.problem, bug.cause, bug.solution, bug.code, bug.language, ...bug.tags].join(
        ' ',
      ),
    );
    return words.every((word) => text.includes(word));
  });
}

/** Etiquetas em uso, as mais frequentes primeiro. */
export function bugTags(bugs: DevBug[]): string[] {
  const count = new Map<string, number>();
  for (const tag of bugs.flatMap((b) => b.tags)) count.set(tag, (count.get(tag) ?? 0) + 1);
  return [...count.keys()].sort(
    (a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b, 'pt-BR'),
  );
}

/** "java, spring, Java" → ["java", "spring"]. */
export function parseList(text: string): string[] {
  const seen = new Map<string, string>();
  for (const item of text.split(',').map((part) => part.trim())) {
    if (item && !seen.has(plain(item))) seen.set(plain(item), item);
  }
  return [...seen.values()];
}

// O PUT substitui tudo: partimos do que existe e trocamos só o que mudou.

export function ideaInput(idea: DevIdea, changes: Partial<DevIdeaInput> = {}): DevIdeaInput {
  const { title, description, stack, projectId } = idea;
  return { title, description, stack, projectId, ...changes };
}

export function jobInput(job: DevJob, changes: Partial<DevJobInput> = {}): DevJobInput {
  const { company, role, link, status, appliedOn, notes } = job;
  return { company, role, link, status, appliedOn, notes, ...changes };
}
