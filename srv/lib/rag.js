import cds from '@sap/cds'

const { SELECT } = cds.ql
const LOG = cds.log('policy-search')
const MODEL = 'Xenova/all-MiniLM-L6-v2'
const MIN_SCORE = Number(process.env.RAG_MIN_SCORE ?? 0.3)

let extractorP, indexP
const getExtractor = () =>
  (extractorP ??= import('@huggingface/transformers').then(m => m.pipeline('feature-extraction', MODEL)))

async function embed(text) {
  const ex = await getExtractor()
  const out = await ex(text, { pooling: 'mean', normalize: true })
  return Array.from(out.data)
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)

async function buildIndex() {
  const { Policies, PolicySections, Holidays, Roles, OnboardingSteps } = cds.entities('hr.helpdesk')
  const run = q => cds.db.run(q)
  const [policies, sections, holidays, roles, steps] = await Promise.all([
    run(SELECT.from(Policies)), run(SELECT.from(PolicySections)), run(SELECT.from(Holidays)),
    run(SELECT.from(Roles)), run(SELECT.from(OnboardingSteps))
  ])
  const policyTitle = Object.fromEntries(policies.map(p => [p.ID, p.title]))
  const roleName = Object.fromEntries(roles.map(r => [r.ID, r.name]))

  const rows = [
    ...sections.map(s => ({ origin: 'PolicySections', policy: policyTitle[s.policy_ID],
      sectionNo: s.sectionNo, heading: s.heading, text: s.content })),
    ...holidays.map(h => ({ origin: 'Holidays', policy: 'Holiday Calendar',
      sectionNo: String(h.date), heading: h.name,
      text: `${h.name} is a holiday on ${h.date}${h.location ? ' in ' + h.location : ''}.` })),
    ...steps.map(s => ({ origin: 'OnboardingSteps', policy: `Onboarding: ${roleName[s.role_ID] ?? s.role_ID}`,
      sectionNo: String(s.step), heading: s.title, text: s.description }))
  ]
  const items = []
  for (const r of rows) items.push({ ...r, vec: await embed(`${r.policy}. ${r.heading}. ${r.text}`) })
    LOG.info(`indexed ${items.length} rows`)
//   console.log('embeddings', items)
//   console.dir(items, { depth: null, maxArrayLength: null })
  return items
}

export const warmUp = () =>
  (indexP ??= buildIndex().catch(err => { indexP = null; throw err }))


export async function search(question, topK = 3, scope) {
  const index = await warmUp()
  const q = await embed(question)
  const hits = index
    .filter(i => !scope || i.origin === scope)
    .map(({ vec, ...rest }) => ({ ...rest, score: Number(dot(q, vec).toFixed(3)) }))
    .sort((a, b) => b.score - a.score)
  LOG.info('best score', hits[0]?.score)
  return hits.filter(h => h.score >= MIN_SCORE).slice(0, topK)
}