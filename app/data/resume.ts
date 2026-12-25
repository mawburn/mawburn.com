export const resumeProfile = {
  name: 'Matt Burnett',
  title: 'Senior Software Engineer',
  location: 'Portland, Oregon',
  email: 'mawburn7@gmail.com',
  website: 'https://mawburn.com',
  resumeUrl: 'https://mawburn.com/resume',
  linkedinUrl: 'https://www.linkedin.com/in/burnettmatt/',
  githubUrl: 'https://github.com/mawburn',
  summary:
    'Senior software engineer and technical leader with nearly 15 years building production web applications, developer platforms, and AI-powered systems. At Shopify, drove architecture for core Checkout Editor experiences and independently launched an internal AI platform used by thousands of employees. Combines hands-on engineering with technical direction, cross-team collaboration, and ownership of complex systems from concept through production.',
  focus: ['Senior/Staff IC roles', 'Full-stack', 'Architecture', 'Developer Platforms'],
  knowsAbout: [
    'TypeScript',
    'React',
    'Node.js',
    'JavaScript',
    'GraphQL',
    'REST APIs',
    'SQL',
    'PostgreSQL',
    'Go',
    'Java',
    'AWS',
    'GCP',
    'Docker',
    'Software Architecture',
    'AI/LLM applications',
  ],
}

export const skills = [
  {
    category: 'Frontend',
    items: ['React', 'TypeScript', 'JavaScript', 'Next.js', 'Remix'],
  },
  {
    category: 'Backend & APIs',
    items: ['Node.js', 'Express', 'GraphQL', 'REST', 'Go', 'Java/Spring'],
  },
  {
    category: 'AI & LLM engineering',
    items: [
      'Agentic workflows',
      'LangChain',
      'MCP',
      'RAG',
      'LLM integrations',
      'tool/function calling',
    ],
  },
  {
    category: 'AI-assisted development',
    items: ['Claude Code', 'OpenAI Codex', 'Cursor', 'Pi (pi.dev)'],
  },
  {
    category: 'Data & messaging',
    items: [
      'PostgreSQL',
      'MySQL',
      'Microsoft SQL Server',
      'IBM Db2',
      'MongoDB',
      'Redis',
      'RabbitMQ',
    ],
  },
  {
    category: 'Cloud & platform',
    items: ['GCP', 'AWS', 'Docker', 'Cloudflare'],
  },
]

export const education = [
  {
    institution: 'Henderson State University',
    detail: 'B.S., Computer Science',
    dates: '2011',
  },
]

export type ExperienceRole = {
  name: string
  dates?: string
  bullets: string[]
}

export type ExperienceEntry = {
  company: string
  dates: string
  location?: string
  roles: ExperienceRole[]
}

export const experience: ExperienceEntry[] = [
  {
    company: 'Shopify',
    dates: 'April 2021 – August 2026',
    roles: [
      {
        name: 'Senior Engineer, Dev AI',
        dates: 'March 2025 – August 2026',
        bullets: [
          "Independently proposed, launched, and operated LibreChat as Shopify's company-wide internal AI chat platform, used daily by thousands of employees.",
          'Owned reliability and scalability of the Node.js/MongoDB platform, improving backend performance and Shopify-specific integrations while contributing fixes and features upstream to LibreChat.',
          'Addressed MCP reconnection storms across 37 internal servers using throttling, backoff, circuit breakers, and OAuth recovery to improve platform resilience.',
          'Served as a subject-matter expert on applied AI, AI-assisted development, and LLM application engineering, advising engineers on practical usage and integrations.',
        ],
      },
      {
        name: 'Senior Engineer, Checkout Extensibility',
        dates: 'April 2021 – March 2025',
        bullets: [
          'Drove architecture for major areas of Shopify Checkout Editor, including state management and its migration to signals, Shop Pay integration, and real-time synchronization between editor changes and checkout preview.',
          'Aligned integrations across Checkout, Shop Pay, Admin, and Customer Accounts; the Customer Accounts team adopted the Checkout Editor platform for its own experiences. Mentored and onboarded engineers as the team grew.',
          'Helped migrate tens of thousands of merchants from Checkout.liquid to React-based checkout with individualized AI-assisted migration plans, analytics migration tooling, metafield support, and compatibility improvements.',
        ],
      },
    ],
  },
  {
    company: 'Red Ventures',
    dates: 'March 2018 – April 2021',
    location: 'Charlotte, NC',
    roles: [
      {
        name: 'Senior Software Engineer, Tech Lead',
        bullets: [
          'Led a seven-engineer team rebuilding ExpertFlyer for The Points Guy, replacing legacy systems with a React/TypeScript frontend and Go backend integrated with existing Java services.',
          'Set frontend architecture and established TypeScript patterns that contributed to broader TypeScript adoption across Red Ventures.',
          'Guided backend architecture and migration decisions, defining how Go services would replace legacy Java workflows.',
          'Launched a CreditCards.com advertising portal and built Java data-processing and event-tracking systems used across acquired businesses.',
        ],
      },
    ],
  },
  {
    company: 'ABC Financial Services',
    dates: 'September 2016 – March 2018',
    location: 'Sherwood, AR',
    roles: [
      {
        name: 'Senior Software Engineer',
        bullets: [
          'Owned the React component library and Node.js backend services for a greenfield platform, connecting user workflows to Java/Spring services and PostgreSQL.',
          'Built user-facing experiences and contributed to application architecture, API design, AWS infrastructure, and product strategy.',
        ],
      },
    ],
  },
  {
    company: 'Arkansas Blue Cross Blue Shield',
    dates: 'October 2013 – September 2016',
    location: 'Little Rock, AR',
    roles: [
      {
        name: 'Systems Analyst Programmer III (Senior Software Engineer)',
        bullets: [
          'Developed and maintained a critical database-backed healthcare application used daily by medical facilities across Arkansas and designed for thousands of users.',
          'Led modernization, performance, usability, and feature work across data-intensive workflows and relational database integrations; mentored junior engineers.',
        ],
      },
    ],
  },
  {
    company: 'Baptist Health',
    dates: 'January 2012 – October 2013',
    location: 'Little Rock, AR',
    roles: [
      {
        name: 'Web Analyst (Software Engineer)',
        bullets: [
          'Built an internal full-stack application suite for hospital operations with single sign-on, configurable roles, granular permissions, and database-backed workflows.',
          'Moved critical workflows from mainframe systems to web applications and supported more than a dozen existing applications and databases.',
        ],
      },
    ],
  },
]

export const selectedProjects = [
  {
    name: 'Portaler',
    role: 'Creator & Lead Developer',
    dates: 'Open source, 2020 – 2021',
    githubUrl: 'https://github.com/mawburn/portaler-core',
    bullets: [
      'Independently architected, built, deployed, and operated a multi-tenant collaborative mapping platform serving approximately 23,000 monthly active users and 15 million API requests per month.',
      'Built a Discord-integrated authorization system monitoring roles for 75,000 users across 500 Discord servers, enabling guild- and alliance-specific access controls.',
      'Developed the TypeScript-based platform with React, Node.js, PostgreSQL, Redis, and interactive graph visualization for real-time collaborative mapping.',
    ],
  },
]

export const militaryService = {
  organization: 'Army National Guard',
  dates: 'April 2004 – April 2011',
  bullets: [
    'Deployed in support of Operation Iraqi Freedom (2008); developed leadership, adaptability, teamwork, and decision-making skills in high-pressure environments.',
  ],
}
