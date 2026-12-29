// Site-wide settings and links. Page content (roles, projects, skills) lives in src/data/

export const SITE_URL = 'https://taisirhassan.netlify.app';

export const RESUMES = {
  software: { label: 'Software resume', file: '/Taisir-Hassan-Resume-Software.pdf' },
  hardware: { label: 'Hardware resume', file: '/Taisir-Hassan-Resume-Hardware.pdf' },
} as const;

export const CONTACT_EMAIL = 'taisir.hassan@uwaterloo.ca';

export const SOCIAL_LINKS = {
  github: 'https://github.com/taisirhassan',
  linkedin: 'https://linkedin.com/in/taisir-hassan',
  sourceCode: 'https://github.com/taisirhassan/Online-Portfolio-React',
} as const;

/** Whose local time the footer shows */
export const HOME_BASE = { city: 'Waterloo', timeZone: 'America/Toronto' } as const;
