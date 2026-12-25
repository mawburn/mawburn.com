import {
  education,
  experience,
  militaryService,
  resumeProfile,
  selectedProjects,
  skills,
} from '~/data/resume'
import { cacheHeaders, cachePolicies } from '~/utils/cache'

function bullet(text: string) {
  return `- ${text}`
}

function renderResumeMarkdown() {
  const lines: string[] = [
    `# ${resumeProfile.name}`,
    '',
    resumeProfile.title,
    '',
    resumeProfile.location,
    '',
    resumeProfile.summary,
    '',
    '## Links',
    '',
    bullet(`[Website](${resumeProfile.website})`),
    bullet(`[LinkedIn](${resumeProfile.linkedinUrl})`),
    bullet(`[GitHub](${resumeProfile.githubUrl})`),
    '',
    '## Experience',
    '',
  ]

  for (const job of experience) {
    lines.push(`### ${job.company}`, '', job.dates, '')
    if (job.location) lines.push(job.location, '')
    for (const role of job.roles) {
      lines.push(`#### ${role.name}`, '')
      if (role.dates) lines.push(role.dates, '')
      lines.push(...role.bullets.map(bullet), '')
    }
  }

  lines.push('## Selected projects', '')
  for (const project of selectedProjects) {
    lines.push(`### ${project.name}`, '', project.role, '', project.dates, '')
    lines.push(...project.bullets.map(bullet), bullet(`Source: ${project.githubUrl}`), '')
  }

  lines.push('## Skills', '')
  lines.push(...skills.map(group => bullet(`${group.category}: ${group.items.join(', ')}`)), '')

  lines.push('## Military service', '')
  lines.push(`### ${militaryService.organization}`, '', militaryService.dates, '')
  lines.push(...militaryService.bullets.map(bullet), '')

  lines.push('## Education', '')
  for (const school of education) {
    lines.push(`### ${school.institution}`, '', school.detail, '', school.dates, '')
  }

  return `${lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`
}

export function loader() {
  return new Response(renderResumeMarkdown(), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      ...cacheHeaders(cachePolicies.text),
    },
  })
}
