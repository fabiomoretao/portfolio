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
  { label: tr('Dados', 'Data'), items: ['PostgreSQL', 'MySQL', 'MikroORM', 'Supabase'] },
  { label: tr('Ferramentas', 'Tools'), items: ['Git', 'Docker', 'Vercel'] },
  { label: tr('Qualidade', 'Quality'), items: ['Vitest', 'Playwright', 'Testing Library'] }
];

export const path = [
  {
    n: '01',
    title: tr('Suporte de TI', 'IT Support'),
    where: tr('Prefeitura de Timburi · 2024–2025', 'Timburi City Hall · 2024–2025'),
    text: tr('Atendimento a secretarias, escolas e unidades de saúde: diagnóstico de hardware, software e rede, manutenção de computadores e suporte aos usuários.', 'Support for city departments, schools and health units: hardware, software and network troubleshooting, computer maintenance and user support.')
  },
  {
    n: '02',
    title: tr('Graduação', 'Degree'),
    where: 'FATEC Ourinhos · 2024–2026',
    text: tr('Análise e Desenvolvimento de Sistemas. Projetos em React, Node.js e PostgreSQL, do levantamento de requisitos ao deploy.', 'Systems Analysis and Development. Projects in React, Node.js and PostgreSQL, from requirements gathering to deployment.')
  },
  {
    n: '03',
    title: tr('P&D de Telemetria', 'Telemetry R&D'),
    where: tr('Chiptronic · 2025–hoje', 'Chiptronic · 2025–present'),
    text: tr('APIs REST em Node.js e TypeScript, consultas em tabelas de 18 milhões de registros, migração de dados legados e interfaces com mapas, gráficos e geocercas.', 'REST APIs in Node.js and TypeScript, queries on tables with 18 million records, legacy data migration, and interfaces with maps, charts and geofences.')
  },
  {
    n: '04',
    title: tr('Engenharia de software', 'Software engineering'),
    where: tr('O próximo passo', 'The next step'),
    text: tr('Qualidade, arquitetura e escala, com o olhar voltado para engenharia de produto e liderança técnica.', 'Quality, architecture and scale, with an eye on product engineering and technical leadership.')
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
      tr('Código separado em rotas, domínios, componentes e infraestrutura, com o histórico das alterações do banco versionado junto.', 'Code split into routes, domains, components and infrastructure, with the history of database changes versioned alongside it.'),
      tr('Supabase concentra o banco PostgreSQL, o login dos parceiros e o armazenamento de arquivos.', 'Supabase hosts the PostgreSQL database, partner sign-in and file storage.'),
      tr('Testes de unidade, de banco, de HTTP, de ponta a ponta e de acessibilidade, com Vitest, PGlite e Playwright.', 'Unit, database, HTTP, end-to-end and accessibility tests, with Vitest, PGlite and Playwright.'),
      tr('Documentação de requisitos, arquitetura, banco de dados, design system e desenvolvimento.', 'Documentation of requirements, architecture, database, design system and development.')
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
      tr('A ordem de serviço percorre uma máquina de estados compartilhada entre front e API, da entrada até a entrega.', 'Each work order moves through a state machine shared by the front end and the API, from intake to delivery.'),
      tr('Orçamento com versões, para saber qual está valendo. O cliente acompanha e responde por um link privado, sem criar conta.', 'Versioned quotes, so it is always clear which one is current. Customers follow along and respond through a private link, without creating an account.'),
      tr('Planos Solo e Equipe, com o limite de acessos garantido pela API, não só pela interface.', 'Solo and Team plans, with the seat limit enforced by the API, not just the interface.')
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
      tr('Páginas só compõem a tela; regra de negócio, validação e HTTP vivem em hooks, schemas e serviços.', 'Pages only compose the screen; business rules, validation and HTTP live in hooks, schemas and services.'),
      tr('Toda chamada passa por um cliente HTTP central, consumindo apenas endpoints documentados.', 'Every call goes through a central HTTP client and uses only documented endpoints.'),
      tr('Formulários com React Hook Form e Zod, testes com Vitest e Testing Library.', 'Forms with React Hook Form and Zod, tests with Vitest and Testing Library.')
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
    lead: tr('Sou desenvolvedor full-stack e trabalho no time de P&D da Chiptronic, numa plataforma de telemetria veicular que processa dados de frotas em grande volume. Antes disso, fui estagiário de suporte de TI na Prefeitura de Timburi.', 'I\'m a full-stack developer on the R&D team at Chiptronic, working on a vehicle telemetry platform that processes fleet data at high volume. Before that, I was an IT support intern at Timburi City Hall.'),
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
