/**
 * O mapa de habilidades: uma lista fixa, escrita à mão. O servidor guarda só o que a pessoa marcou,
 * pela chave (`key`), então ela não pode mudar depois de publicada.
 */
import type { PaletteColor, SkillArea } from '@ritmo/shared';

export interface CatalogSkill {
  key: string;
  name: string;
}

export interface SkillGroupDef {
  name: string;
  skills: CatalogSkill[];
}

export const AREA_COLORS: Record<SkillArea, PaletteColor> = {
  backend: 'coral',
  frontend: 'sky',
  aws: 'amber',
  tools: 'violet',
};

/** `['chave', 'Nome']` para cada habilidade do grupo. */
const group = (name: string, ...skills: [string, string][]): SkillGroupDef => ({
  name,
  skills: skills.map(([key, label]) => ({ key, name: label })),
});

export const SKILL_CATALOG: Record<SkillArea, SkillGroupDef[]> = {
  backend: [
    group(
      'Java',
      ['java', 'Java'],
      ['java-oop', 'Orientação a objetos'],
      ['java-colecoes', 'Coleções'],
      ['java-streams', 'Streams e lambdas'],
      ['java-concorrencia', 'Concorrência'],
    ),
    group(
      'Spring',
      ['spring-boot', 'Spring Boot'],
      ['spring-rest', 'APIs REST'],
      ['spring-data', 'Spring Data JPA'],
      ['spring-security', 'Spring Security'],
    ),
    group(
      'Dados',
      ['sql', 'SQL'],
      ['modelagem-dados', 'Modelagem de dados'],
      ['postgresql', 'PostgreSQL'],
      ['migracoes', 'Migrações de banco'],
    ),
    group(
      'Qualidade',
      ['testes-unitarios', 'Testes unitários'],
      ['testes-integracao', 'Testes de integração'],
      ['seguranca', 'Segurança'],
      ['padroes-projeto', 'Padrões de projeto'],
    ),
  ],
  frontend: [
    group(
      'Base da web',
      ['html', 'HTML semântico'],
      ['css', 'CSS'],
      ['css-layout', 'Flexbox e Grid'],
      ['design-responsivo', 'Design responsivo'],
    ),
    group(
      'Linguagem',
      ['javascript', 'JavaScript'],
      ['typescript', 'TypeScript'],
      ['async-await', 'Promises e async/await'],
    ),
    group(
      'React',
      ['react', 'React'],
      ['react-hooks', 'Hooks'],
      ['react-rotas', 'Rotas'],
      ['react-dados', 'Dados do servidor'],
      ['formularios', 'Formulários'],
    ),
    group('Qualidade', ['testes-front', 'Testes de interface'], ['acessibilidade', 'Acessibilidade']),
  ],
  aws: [
    group('Computação', ['lambda', 'Lambda'], ['ec2', 'EC2'], ['ecs', 'Containers no ECS']),
    group('Dados', ['s3', 'S3'], ['rds', 'RDS'], ['dynamodb', 'DynamoDB']),
    group('Mensagens', ['sqs', 'SQS'], ['sns', 'SNS'], ['eventbridge', 'EventBridge']),
    group(
      'Acesso e operação',
      ['iam', 'IAM'],
      ['vpc', 'Redes (VPC)'],
      ['api-gateway', 'API Gateway'],
      ['cloudwatch', 'CloudWatch'],
      ['iac', 'Infraestrutura como código'],
    ),
  ],
  tools: [
    group('Versionamento', ['git', 'Git'], ['github', 'GitHub e pull requests']),
    group('Ambiente', ['linux', 'Linux'], ['terminal', 'Terminal'], ['docker', 'Docker']),
    group('Entrega', ['ci', 'CI (integração contínua)'], ['deploy', 'Deploy'], ['maven', 'Maven']),
  ],
};
