// Todo o conteúdo do site fica aqui, em português e inglês: tr('português', 'english').
// Edite este arquivo para atualizar textos e projetos.
import { tr } from './i18n';

export const profile = {
  firstName: 'Fábio',
  lastName: 'Moretão',
  fullName: 'Fábio José Moretão de Souza',
  role: tr('Desenvolvedor Full-Stack', 'Full-Stack Developer'),
  email: 'fabiojosemoretaodesouza@gmail.com',
  github: 'https://github.com/fabiomoretao',
  linkedin: 'https://www.linkedin.com/in/fabiomoretao',
  location: tr('Timburi, SP', 'Timburi, SP, Brazil')
};

// currículo em PDF, no idioma do site (fonte editável em cv/, ver cv/LEIA-ME.md)
export const cvHref = tr('./curriculo-fabio-moretao.pdf', './resume-fabio-moretao.pdf');

// a stack, agrupada para quem lê com pressa
export const stackGroups: { label: string; items: string[] }[] = [
  { label: 'Front-end', items: ['React', 'Next.js', 'TypeScript', 'Tailwind', 'Vite'] },
  { label: 'Back-end', items: ['Node.js', 'Fastify', 'Express', 'Zod'] },
  { label: tr('Dados', 'Data'), items: ['PostgreSQL', 'MySQL', 'SQL Server', 'MikroORM', 'Supabase'] },
  { label: tr('Ferramentas', 'Tools'), items: ['Git', 'Docker', 'Vercel'] },
  { label: tr('Qualidade', 'Quality'), items: ['Vitest', 'Playwright', 'Testing Library'] }
];

export const path = [
  {
    n: '01',
    title: tr('Suporte de TI', 'IT Support'),
    where: tr('Prefeitura de Timburi · 2024–2025', 'Timburi City Hall · 2024–2025'),
    text: tr('Diagnóstico de hardware, software e rede para secretarias, escolas e unidades de saúde. Foi onde aprendi a investigar antes de mexer e a explicar a solução para quem usa.', 'Hardware, software and network troubleshooting for city departments, schools and health units. It taught me to investigate before changing anything and to explain the fix to the people who use it.')
  },
  {
    n: '02',
    title: tr('Graduação', 'Degree'),
    where: 'FATEC Ourinhos · 2024–2026',
    text: tr('Análise e Desenvolvimento de Sistemas, concluída em 2026. Projetos do levantamento de requisitos ao deploy, quase sempre em equipe.', 'Systems Analysis and Development, completed in 2026. Projects from requirements gathering to deployment, mostly as part of a team.')
  },
  {
    n: '03',
    title: tr('P&D de Telemetria', 'Telemetry R&D'),
    where: tr('Chiptronic · 2025–hoje', 'Chiptronic · 2025–present'),
    text: tr('APIs REST em Node.js, TypeScript e Fastify numa plataforma com grande volume de dados. Padronizei erros e validações com Zod, migrei dados legados com regras de consistência e construí interfaces com mapas, gráficos e geocercas.', 'REST APIs in Node.js, TypeScript and Fastify on a platform with high data volume. I standardized errors and validation with Zod, migrated legacy data with consistency rules and built interfaces with maps, charts and geofences.')
  },
  {
    n: '04',
    title: tr('Engenharia de produto', 'Product engineering'),
    where: tr('O próximo passo', 'The next step'),
    text: tr('Entender o problema de quem usa, decidir o que construir e garantir que funcione em escala.', 'Understanding the problem of the people who use it, deciding what to build and making sure it works at scale.')
  }
];

export type Project = {
  id: string;
  name: string;
  kind: string;
  problem: string;
  approach: string[];
  stack: string[];
  links?: { label: string; href: string }[];
  note?: string;
};

export const projects: Project[] = [
  {
    id: 'timburi',
    name: 'Turismo Timburi',
    kind: tr('Portal de turismo · Em parceria com a Prefeitura de Timburi', 'Tourism portal · Built with Timburi City Hall, Brazil'),
    problem:
      tr('Um portal com dois públicos. O visitante navega sem criar conta e encontra pontos turísticos, serviços, eventos, guias e artesanato. Gestores, guias e artesãos entram na Área de Parceiros para cuidar do próprio conteúdo.', 'A portal with two audiences. Visitors browse without an account and find attractions, services, events, guides and local crafts. Managers, guides and artisans sign in to the Partner Area to manage their own content.'),
    approach: [
      tr('Código separado em rotas, domínios, componentes e infraestrutura, e as alterações do banco versionadas junto com o código, para o banco evoluir junto com o sistema.', 'Code split into routes, domains, components and infrastructure, with database changes versioned alongside the code so the database evolves with the system.'),
      tr('Supabase concentra banco PostgreSQL, login dos parceiros e arquivos num serviço só, o que mantém a operação simples.', 'Supabase hosts the PostgreSQL database, partner sign-in and file storage in a single service, which keeps operations simple.'),
      tr('Testes de unidade, banco, HTTP, ponta a ponta e acessibilidade com Vitest, PGlite e Playwright, porque um portal público precisa funcionar para qualquer visitante.', 'Unit, database, HTTP, end-to-end and accessibility tests with Vitest, PGlite and Playwright, because a public portal has to work for every visitor.'),
      tr('Documentação de requisitos, arquitetura, banco de dados e design system, para outra pessoa conseguir continuar o projeto.', 'Documentation of requirements, architecture, database and design system, so someone else can pick up the project.')
    ],
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind 4', 'Supabase', 'GSAP', 'Three.js', 'Playwright'],
    links: [{ label: tr('Ver online', 'View live'), href: 'https://timburiturismo-dev.vercel.app/' }]
  },
  {
    id: 'bancada',
    name: 'Bancada',
    kind: tr('SaaS · Trabalho de graduação', 'SaaS · Capstone project'),
    problem:
      tr('Oficinas de reparo de instrumentos perdem o controle quando orçamento, aprovação e andamento ficam espalhados em mensagens, papel e planilha.', 'Instrument repair shops lose track of jobs when quotes, approvals and progress are scattered across messages, paper and spreadsheets.'),
    approach: [
      tr('A ordem de serviço segue uma máquina de estados compartilhada entre front e API, da entrada até a entrega. Assim a tela e o servidor nunca discordam sobre o que pode acontecer em cada etapa.', 'Each work order follows a state machine shared by the front end and the API, from intake to delivery. That way the screen and the server never disagree about what can happen at each step.'),
      tr('Orçamento com versões, para saber qual está valendo. O cliente acompanha e responde por um link privado, sem criar conta.', 'Versioned quotes, so it is always clear which one is current. Customers follow along and respond through a private link, without creating an account.'),
      tr('Limite de acessos dos planos Solo e Equipe validado na API, porque uma regra que existe só na tela pode ser contornada.', 'The seat limit of the Solo and Team plans is enforced by the API, because a rule that only exists on screen can be bypassed.')
    ],
    stack: ['React 19', 'Express 5', 'Kysely', 'TanStack Query', 'Zod', 'React Bits'],
    links: [{ label: tr('Repositório', 'Repository'), href: 'https://github.com/fabiomoretao/bancada-saas' }]
  },
  {
    id: 'mindflow',
    name: 'MindFlow',
    kind: tr('SaaS multi-tenant · Saúde mental', 'Multi-tenant SaaS · Mental health'),
    problem:
      tr('Clínicas diferentes no mesmo sistema, cada uma com profissionais, pacientes, agenda e financeiro próprios. Nada pode vazar de uma para outra.', 'Different clinics in the same system, each with its own professionals, patients, schedule and finances. Nothing can leak from one clinic to another.'),
    approach: [
      tr('Páginas só montam a tela. Regra de negócio, validação e HTTP ficam em hooks, schemas e serviços, onde podem ser testados sem a interface.', 'Pages only build the screen. Business rules, validation and HTTP live in hooks, schemas and services, where they can be tested without the interface.'),
      tr('Toda chamada passa por um cliente HTTP central e usa apenas endpoints documentados, então uma mudança na API se ajusta num lugar só.', 'Every call goes through a central HTTP client and uses only documented endpoints, so a change in the API is handled in one place.'),
      tr('Formulários validados com React Hook Form e Zod antes de chegar à API, e testes com Vitest e Testing Library.', 'Forms validated with React Hook Form and Zod before reaching the API, and tests with Vitest and Testing Library.')
    ],
    stack: ['Next.js 15', 'TypeScript', 'Tailwind 4', 'HeroUI', 'Zod', 'Vitest']
  },
  {
    id: 'encontros',
    name: tr('Detecção de Encontros', 'Encounter Detection'),
    kind: tr('Algoritmo · Node.js puro', 'Algorithm · Plain Node.js'),
    problem:
      tr('Arquivos de geolocalização de pessoas monitoradas por tornozeleira e de vítimas com rastreador. A tarefa: achar todo par a menos de 20 metros no mesmo instante e classificar o encontro como protetiva, facção ou genérico.', 'Geolocation files for people monitored with ankle bracelets and for victims carrying trackers. The task: find every pair less than 20 meters apart at the same instant and classify the encounter as restraining order, gang or generic.'),
    approach: [
      tr('Agrupo as posições por timestamp, o que elimina de cara qualquer par de horários diferentes.', 'I group positions by timestamp, which rules out any pair from different times right away.'),
      tr('Dentro do grupo, ordeno por latitude e só comparo enquanto a diferença ainda permite menos de 20 m. A fórmula de Haversine dá a palavra final.', 'Within each group, I sort by latitude and only compare while the difference still allows less than 20 m. The Haversine formula has the final say.'),
      tr('Leitura em blocos e ordenação externa (lotes de 100 mil registros em disco) quando a entrada vem fora de ordem.', 'Chunked reading and external sorting (batches of 100,000 records on disk) when the input arrives out of order.')
    ],
    stack: ['JavaScript', 'Node.js 22', tr('Zero dependências', 'Zero dependencies')],
    note: tr('7 datasets processados · os 2 com gabarito batem campo a campo, distâncias incluídas', '7 datasets processed · the 2 with answer keys match field by field, distances included')
  }
];

// A história em capítulos. Cada capítulo aponta para os projetos (por id) que o ilustram.
export type Chapter = {
  id: string;
  n: string;
  kind: 'about' | 'projects' | 'contact';
  title: string;
  kicker: string;
  lead: string;
  /**
   * Gravura da capa: arquivo em public/plates, proporção largura/altura e legenda de museu.
   * art 'invert': desenho de linha invertido, o papel some no preto do site (a catedral);
   * sem art, a impressão aparece sob luz baixa.
   */
  plate: { name: string; ar: number; fig: string; work: string; author: string; date: string; art?: 'invert' };
  /** gravura desenhada na janela gótica, ao lado do texto de abertura (outra obra, para não repetir a capa) */
  win?: { name: string; ar: number; crop: [number, number, number, number]; work: string; author: string; date: string };
  projects: string[];
};

export const chapters: Chapter[] = [
  {
    id: 'cap-1',
    n: 'I',
    kind: 'about',
    title: tr('Sobre mim', 'About me'),
    kicker: tr('Trajetória e stack', 'Background and stack'),
    lead: tr('Sou desenvolvedor full-stack e trabalho no time de P&D da Chiptronic. Gosto de entender o problema antes de sair escrevendo código. Se algo está lento, primeiro descubro o motivo. Se uma regra é importante, ela fica na API, e não só na tela. E só considero pronto depois de testar com dados de verdade. Antes da Chiptronic, fiz estágio no suporte de TI da Prefeitura de Timburi, onde aprendi a investigar problemas com calma e a explicar a solução de um jeito que qualquer pessoa entenda.', 'I\'m a full-stack developer on the R&D team at Chiptronic. I like to understand the problem before I start writing code. If something is slow, I find out why first. If a rule matters, it lives in the API, not just on the screen. And I only call it done after testing with real data. Before Chiptronic, I interned in IT support at Timburi City Hall, where I learned to work through problems calmly and explain the fix in a way anyone can follow.'),
    plate: { name: 'melencolia', ar: 1398 / 1800, fig: '02', work: 'Melencolia I', author: 'Albrecht Dürer', date: '1514' },
    win: { name: 'faust', ar: 1129 / 1500, crop: [0.04, 0.02, 0.86, 0.88], work: tr('Fausto', 'Faust'), author: 'Rembrandt', date: 'c. 1652' },
    projects: []
  },
  {
    id: 'cap-2',
    n: 'II',
    kind: 'projects',
    title: tr('Projetos', 'Projects'),
    kicker: tr('Três em destaque', 'Three highlights'),
    lead: tr('Três projetos escolhidos para mostrar como trabalho: um portal público com área de parceiros e dois SaaS desenvolvidos em equipe.', 'Three projects chosen to show how I work: a public portal with a partner area and two SaaS products built as part of a team.'),
    plate: { name: 'ramelli', ar: 1241 / 1800, fig: '03', work: tr('A roda de livros', 'The book wheel'), author: 'Agostino Ramelli', date: '1588' },
    win: { name: 'agricola', ar: 944 / 1500, crop: [0, 0, 1, 1], work: 'De re metallica', author: 'Georgius Agricola', date: '1556' },
    projects: ['timburi', 'bancada', 'mindflow']
  },
  {
    id: 'cap-3',
    n: 'III',
    kind: 'contact',
    title: tr('Contato', 'Contact'),
    kicker: tr('Vamos conversar', 'Let\'s talk'),
    lead: tr('Para falar comigo, escreva por e-mail ou pelo LinkedIn.', 'To reach me, send an email or a message on LinkedIn.'),
    plate: { name: 'catedral', art: 'invert', ar: 835 / 1500, fig: '04', work: tr('Corte da catedral de Paris', 'Cross-section of Paris Cathedral'), author: 'E. Viollet-le-Duc', date: '1856' },
    projects: []
  }
];
