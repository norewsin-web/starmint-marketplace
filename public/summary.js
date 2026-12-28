// Summaries use the entire filtered result, before pagination.
const DAY = 86_400_000
const UTC_PLUS_EIGHT = 8 * 3_600_000

export function duration(project, today) {
  if (Number.isFinite(project.days)) return project.days
  // Deadlines are calendar dates. Map the UTC timestamp onto the same UTC+8 calendar.
  const start = project.createdAt
    ? Math.floor((Date.parse(project.createdAt) + UTC_PLUS_EIGHT) / DAY)
    : Date.parse(today) / DAY
  return Date.parse(project.deadline) / DAY - start
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!sorted.length) return null
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function summarize(rows, talent, today) {
  const count = rows.length
  if (talent) {
    return {
      count,
      availableCount: rows.filter((profile) => profile.available).length,
      skillCount: new Set(rows.flatMap((profile) => profile.skills)).size,
      languageCount: new Set(rows.flatMap((profile) => profile.languages)).size,
    }
  }

  // Compare amounts only within the most common currency. Keep insertion order on non-USD ties.
  const groups = new Map()
  for (const { currency, budget } of rows) {
    if (!currency || !Number.isFinite(budget)) continue
    if (!groups.has(currency)) groups.set(currency, [])
    groups.get(currency).push(budget)
  }
  let currency = null
  let budgets = []
  for (const [code, group] of groups) {
    if (group.length > budgets.length || (group.length === budgets.length && code === 'USD')) {
      currency = code
      budgets = group
    }
  }
  return {
    count,
    medianDays: median(rows.map((project) => duration(project, today))),
    medianBudget: median(budgets),
    currency,
    budgetCount: budgets.length,
  }
}
