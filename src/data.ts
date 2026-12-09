// Todo o conteúdo do site fica aqui. Edite este arquivo para atualizar textos e projetos.

export const profile = {
  firstName: 'Fábio',
  lastName: 'Moretão',
  fullName: 'Fábio José Moretão de Souza',
  role: 'Desenvolvedor Full-Stack',
  position: 'Estágio em P&D de Telemetria — Software',
  company: 'Chiptronic Tecnologia Automotiva',
  email: 'fabiojosemoretaodesouza@gmail.com',
  github: 'https://github.com/fabiomoretao',
  linkedin: 'https://www.linkedin.com/in/fabiomoretao',
  education: 'Análise e Desenvolvimento de Sistemas — FATEC Ourinhos',
  location: 'Timburi, SP',
  seeking: 'Desenvolvedor full-stack júnior ou pleno, ou desenvolvimento em geral',
  workModel: 'Remoto ou híbrido'
};

// a stack, agrupada para quem lê com pressa
export const stackGroups: { label: string; items: string[] }[] = [
  { label: 'Front-end', items: ['React', 'Next.js', 'TypeScript', 'Tailwind', 'Vite'] },
  { label: 'Back-end', items: ['Node.js', 'Fastify', 'Express', 'Zod'] },
  { label: 'Dados', items: ['PostgreSQL', 'MySQL', 'MikroORM', 'Supabase'] },
  { label: 'Ferramentas', items: ['Git', 'Docker', 'Vercel'] },
  { label: 'Qualidade', items: ['Vitest', 'Playwright', 'Testing Library'] }
];

export const stack = [
  'React',
  'Next.js',
  'Node.js',
  'TypeScript',
  'PostgreSQL',
  'MySQL',
  'Express',
  'Supabase',
  'AWS',
  'Vite',
  'Zod',
  'Vitest'
];

export const path = [
  {
    n: '01',
    title: 'Suporte de TI',
    where: 'Prefeitura de Timburi · 2024–2025',
    text: 'Atendimento a secretarias, escolas e unidades de saúde: diagnóstico de hardware, software e rede, manutenção de computadores e suporte aos usuários.'
  },
  {
    n: '02',
    title: 'Graduação',
    where: 'FATEC Ourinhos · 2024–2026',
    text: 'Análise e Desenvolvimento de Sistemas. Projetos em React, Node.js e PostgreSQL, do levantamento de requisitos ao deploy.'
  },
  {
    n: '03',
    title: 'P&D de Telemetria',
    where: 'Chiptronic · 2025–hoje',
    text: 'APIs REST em Node.js e TypeScript, consultas em tabelas de 18 milhões de registros, migração de dados legados e interfaces com mapas, gráficos e geocercas.'
  },
  {
    n: '04',
    title: 'Engenharia de software',
    where: 'O próximo passo',
    text: 'Qualidade, arquitetura e escala, com o olhar voltado para engenharia de produto e liderança técnica.'
  }
];

export type Visual = 'haversine' | 'transport' | 'workflow' | 'tenants' | 'stepper' | 'stock' | 'portal';

export type Project = {
  id: string;
  name: string;
  kind: string;
  problem: string;
  approach: string[];
  stack: string[];
  visual: Visual;
  team?: string;
  links?: { label: string; href: string }[];
  note?: string;
};

export const projects: Project[] = [
  {
    id: 'timburi',
    name: 'Turismo Timburi',
    kind: 'Portal oficial de turismo · Timburi, SP',
    problem:
      'Um portal com dois públicos. O visitante navega sem criar conta e encontra pontos turísticos, serviços, eventos, guias e artesanato. Gestores, guias e artesãos entram na Área de Parceiros para cuidar do próprio conteúdo.',
    approach: [
      'Código separado em rotas, domínios, componentes e infraestrutura, com o histórico das alterações do banco versionado junto.',
      'Supabase concentra o banco PostgreSQL, o login dos parceiros e o armazenamento de arquivos.',
      'Testes de unidade, de banco, de HTTP, de ponta a ponta e de acessibilidade, com Vitest, PGlite e Playwright.',
      'Documentação de requisitos, arquitetura, banco de dados, design system e desenvolvimento.'
    ],
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind 4', 'Supabase', 'GSAP', 'Three.js', 'Playwright'],
    visual: 'portal',
    links: [{ label: 'Ver online', href: 'https://timburiturismo-dev.vercel.app/' }]
  },
  {
    id: 'encontros',
    name: 'Detecção de Encontros',
    kind: 'Algoritmo · Node.js puro',
    problem:
      'Arquivos de geolocalização de pessoas monitoradas por tornozeleira e de vítimas com rastreador. A tarefa: achar todo par a menos de 20 metros no mesmo instante e classificar o encontro como protetiva, facção ou genérico.',
    approach: [
      'Agrupo as posições por timestamp, o que elimina de cara qualquer par de horários diferentes.',
      'Dentro do grupo, ordeno por latitude e só comparo enquanto a diferença ainda permite menos de 20 m. A fórmula de Haversine dá a palavra final.',
      'Leitura em blocos e ordenação externa (lotes de 100 mil registros em disco) quando a entrada vem fora de ordem.'
    ],
    stack: ['JavaScript', 'Node.js 22', 'Zero dependências'],
    visual: 'haversine',
    note: '7 datasets processados · os 2 com gabarito batem campo a campo, distâncias incluídas'
  },
  {
    id: 'transport',
    name: 'TransportSolver',
    kind: 'Programação linear · Web',
    problem:
      'Origens com oferta, destinos com demanda e um custo por rota: quanto enviar por cada caminho para gastar o mínimo?',
    approach: [
      'Cada rota vira uma variável xᵢⱼ ≥ 0, e o modelo é montado e resolvido no próprio navegador, sem servidor.',
      'Quando oferta e demanda não fecham, crio uma origem ou um destino fictício com custo zero e explico na tela o excesso ou a falta.',
      'O resultado sai em três visões: tabela de alocações, diagrama de fluxo e a formulação matemática. Exporta em PDF.'
    ],
    stack: ['React 18', 'Vite', 'Zustand', 'javascript-lp-solver', 'jsPDF'],
    visual: 'transport'
  },
  {
    id: 'bancada',
    name: 'Bancada',
    kind: 'SaaS · Trabalho de graduação',
    problem:
      'Oficinas de reparo de instrumentos perdem o controle quando orçamento, aprovação e andamento ficam espalhados em mensagens, papel e planilha.',
    approach: [
      'A ordem de serviço percorre uma máquina de estados compartilhada entre front e API, da entrada até a entrega.',
      'Orçamento com versões, para saber qual está valendo. O cliente acompanha e responde por um link privado, sem criar conta.',
      'Planos Solo e Equipe, com o limite de acessos garantido pela API, não só pela interface.'
    ],
    stack: ['React 19', 'Express 5', 'Kysely', 'TanStack Query', 'Zod', 'React Bits'],
    visual: 'workflow',
    links: [{ label: 'Repositório', href: 'https://github.com/fabiomoretao/bancada-saas' }]
  },
  {
    id: 'mindflow',
    name: 'MindFlow',
    kind: 'SaaS multi-tenant · Saúde mental',
    problem:
      'Clínicas diferentes no mesmo sistema, cada uma com profissionais, pacientes, agenda e financeiro próprios. Nada pode vazar de uma para outra.',
    approach: [
      'Páginas só compõem a tela; regra de negócio, validação e HTTP vivem em hooks, schemas e serviços.',
      'Toda chamada passa por um cliente HTTP central, consumindo apenas endpoints documentados.',
      'Formulários com React Hook Form e Zod, testes com Vitest e Testing Library.'
    ],
    stack: ['Next.js 15', 'TypeScript', 'Tailwind 4', 'HeroUI', 'Zod', 'Vitest'],
    visual: 'tenants'
  },
  {
    id: 'kyf',
    name: 'Know Your Fan',
    kind: 'Front-end · Processo seletivo',
    problem:
      'Uma organização de e-sports quer conhecer o próprio fã a fundo para oferecer experiências personalizadas.',
    approach: [
      'Cadastro guiado em 4 etapas: dados e interesses, verificação de identidade, redes sociais e perfis de e-sports.',
      'Back-end fora do escopo por prazo: as integrações foram simuladas na interface, e a especificação (SRS) foi documentada.'
    ],
    stack: ['React 18', 'TypeScript', 'Tailwind', 'shadcn/ui', 'React Query'],
    visual: 'stepper'
  },
  {
    id: 'estoque',
    name: 'Gestor de Estoque',
    kind: 'SPA · Offline',
    problem: 'Controlar um inventário completo sem nenhuma infraestrutura de back-end.',
    approach: [
      'Dashboard com total de tipos, unidades em estoque, itens dos últimos 10 dias e alerta de estoque abaixo de 10.',
      'CRUD completo com rotas no cliente e persistência em localStorage.'
    ],
    stack: ['React', 'TypeScript', 'React Router', 'CSS Modules'],
    visual: 'stock',
    links: [{ label: 'Ver online', href: 'https://gestor-de-estoque-umber.vercel.app' }]
  }
];

// O site está sempre em construção: atualize a cada publicação.
export const site = {
  build: 20,
  updated: '2026-12-07',
  changelog: [
    { date: '07 dez 2026', text: 'Paleta grafite e carmim, e nova transição do hero' },
    { date: '07 dez 2026', text: 'Transições refinadas e um hero mais limpo' },
    { date: '07 dez 2026', text: 'A trajetória virou uma história em cinco capítulos' },
    { date: '07 dez 2026', text: 'Transição do hero e seções que se constroem na tela' },
    { date: '07 dez 2026', text: 'Davi em 3D: arraste para girar 360°' },
    { date: '07 dez 2026', text: 'A luz da estátua segue o cursor' },
    { date: '07 dez 2026', text: 'Tipografia nova: Gloock, Cormorant Garamond e Helvetica' },
    { date: '07 dez 2026', text: 'Linha do tempo também na vertical, no celular' },
    { date: '06 dez 2026', text: 'Primeira versão no ar' }
  ]
};

// A história em capítulos. Cada capítulo aponta para os projetos (por id) que o ilustram.
export type Chapter = {
  id: string;
  n: string;
  kind: 'about' | 'projects' | 'contact';
  title: string;
  kicker: string;
  lead: string;
  /** gravura da capa: arquivo em public/plates, proporção largura/altura e legenda de museu */
  /** detalhe da gravura desenhado na janela gótica do capítulo (fração da prancha) */
  /**
   * Como a gravura termina na capa escura:
   *   (nada)   → a impressão, sob luz baixa
   *   'invert' → desenho de linha invertido: o papel some no preto do site (a catedral)
   *   'line'   → versão desenho de linha gerada da gravura (testada e descartada nas gravuras com hachura)
   */
  plate: { name: string; ar: number; fig: string; work: string; author: string; date: string; frag: [number, number, number, number]; art?: 'line' | 'invert' };
  projects: string[];
};

export const chapters: Chapter[] = [
  {
    id: 'cap-1',
    n: 'I',
    kind: 'about',
    title: 'Sobre mim',
    kicker: 'Trajetória e stack',
    lead: 'Sou desenvolvedor full-stack e trabalho no time de P&D da Chiptronic, numa plataforma de telemetria veicular que processa dados de frotas em grande volume. Antes disso, fui estagiário de suporte de TI na Prefeitura de Timburi.',
    plate: { name: 'melencolia', ar: 1398 / 1800, frag: [0.52, 0, 1, 0.62], fig: '02', work: 'Melencolia I', author: 'Albrecht Dürer', date: '1514' },
    projects: []
  },
  {
    id: 'cap-2',
    n: 'II',
    kind: 'projects',
    title: 'Projetos',
    kicker: 'Três em destaque',
    lead: 'Três projetos escolhidos para mostrar como trabalho: um portal público com área de parceiros e dois SaaS desenvolvidos em equipe.',
    plate: { name: 'ramelli', ar: 1241 / 1800, frag: [0.05, 0.2, 0.62, 0.9], fig: '03', work: 'A roda de livros', author: 'Agostino Ramelli', date: '1588' },
    projects: ['timburi', 'bancada', 'mindflow']
  },
  {
    id: 'cap-3',
    n: 'III',
    kind: 'contact',
    title: 'Contato',
    kicker: 'Vamos conversar',
    lead: 'Para falar comigo, escreva por e-mail ou pelo LinkedIn.',
    plate: { name: 'catedral', art: 'invert', ar: 835 / 1500, frag: [0.3, 0.05, 1, 0.75], fig: '04', work: 'Corte da catedral de Paris', author: 'E. Viollet-le-Duc', date: '1856' },
    projects: []
  }
];
