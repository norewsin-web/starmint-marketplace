import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog } from '../public/catalog.js'
import { summarize } from '../public/summary.js'

const today = '2026-12-31'

test('all translated examples produce the same summaries', () => {
  for (const locale of ['en', 'zh-CN', 'ja', 'ko']) {
    const { projects, talents } = catalog(locale)
    assert.deepEqual(summarize(projects, false, today), {
      count: 9,
      medianDays: 10,
      medianBudget: 1275,
      currency: 'USD',
      budgetCount: 4,
    })
    assert.deepEqual(summarize(talents, true, today), {
      count: 6,
      availableCount: 6,
      skillCount: 15,
      languageCount: 4,
    })
  }
})

test('changing the selected currency updates both medians without changing the input order', () => {
  const projects = catalog().projects.filter((p) => p.currency === 'CNY')
  const before = structuredClone(projects)
  assert.deepEqual(summarize(projects, false, today), {
    count: 2,
    medianDays: 7.5,
    medianBudget: 5200,
    currency: 'CNY',
    budgetCount: 2,
  })
  assert.deepEqual(projects, before)
})

test('calendar lengths follow UTC+8 midnight, with today as the missing start date', () => {
  const deadline = '2027-01-02'
  for (const [createdAt, days] of [
    ['2026-12-31T15:59:59.999Z', 2],
    ['2026-12-31T16:00:00.000Z', 1],
    ['2027-01-01T00:02:00+08:00', 1],
    [undefined, 2],
  ]) {
    assert.equal(summarize([{ createdAt, deadline }], false, today).medianDays, days)
  }
})

test('use the largest currency group, then USD or the first currency in a tie', () => {
  const entries = [
    { currency: 'JPY', budget: 60000 },
    { currency: 'EUR', budget: 833 },
    { currency: 'USD', budget: 1 },
    { currency: 'EUR', budget: 1000 },
  ]
  assert.equal(summarize(entries.slice(0, 2), false, today).currency, 'JPY')
  assert.equal(summarize(entries.slice(0, 3), false, today).currency, 'USD')
  assert.deepEqual(summarize(entries, false, today), {
    count: 4,
    medianDays: null,
    medianBudget: 916.5,
    currency: 'EUR',
    budgetCount: 2,
  })
})

test('profile totals count unique skills and languages and only available people', () => {
  const selected = [
    { available: true, skills: ['ml', 'UI'], languages: ['English'] },
    { available: false, skills: ['ml'], languages: ['English', '中文'] },
  ]
  assert.deepEqual(summarize(selected, true, today), {
    count: 2,
    availableCount: 1,
    skillCount: 2,
    languageCount: 2,
  })
})

test('empty results have zero counts and no invented medians', () => {
  assert.deepEqual(summarize([], false, today), {
    count: 0,
    medianDays: null,
    medianBudget: null,
    currency: null,
    budgetCount: 0,
  })
  assert.deepEqual(summarize([], true, today), {
    count: 0,
    availableCount: 0,
    skillCount: 0,
    languageCount: 0,
  })
})
