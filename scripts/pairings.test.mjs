// Run with `npm test`. The built-in pairing ideas texted tasting notes get when they don't bring their own.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { builtInPairings, withBuiltInPairings } from '../src/content/pairings.ts'

test('a grape gets two classic matches and one unconventional snack, each with a reason', () => {
  const ideas = builtInPairings('Chardonnay', 'white')
  assert.deepEqual(ideas.map((idea) => [idea.food, Boolean(idea.snack)]), [['roast chicken', false], ['lobster', false], ['buttered popcorn', true]])
  assert.ok(ideas.every((idea) => idea.why.length > 20 && !/—/.test(idea.why)))
})

test('blends go by their first grape, accents and case are ignored', () => {
  assert.equal(builtInPairings('Grenache, Syrah, Mourvèdre', 'red')[0].food, 'roast vegetables')
  assert.equal(builtInPairings('GEWÜRZTRAMINER')[2].food, 'lychee jelly cups')
})

test('unknown grapes, sparkling and dessert wines go by style', () => {
  assert.equal(builtInPairings('Xinomavro', 'red')[2].food, 'dark chocolate')
  assert.equal(builtInPairings('Chardonnay', 'sparkling')[0].food, 'fried food')
  assert.equal(builtInPairings('Riesling', 'dessert')[0].food, 'blue cheese')
  assert.equal(builtInPairings('Xinomavro'), undefined)
})

test('a red grape made as a white or rosé goes by style, and white grapes also suit orange wine', () => {
  assert.equal(builtInPairings('Grenache Blanc', 'white')[0].food, 'seafood')
  assert.equal(builtInPairings('Grenache Blanc'), undefined, 'no style to fall back on')
  assert.equal(builtInPairings('Syrah', 'rosé')[0].food, 'salads')
  assert.equal(builtInPairings('Muscat Hamburg', 'rosé')[0].food, 'salads')
  assert.equal(builtInPairings('Rkatsiteli', 'orange')[2].food, 'honey-roasted cashews')
  assert.equal(builtInPairings('Syrah', 'red')[0].food, 'barbecue')
})

test('an idea for what the note was already paired with is left out', () => {
  assert.deepEqual(builtInPairings('Chardonnay', 'white', 'Lobster rolls').map((idea) => idea.food), ['roast chicken', 'buttered popcorn'])
})

test('a note keeps its own ideas; otherwise it gets the built-in ones', () => {
  const base = { wine: 'Silver Reserve', grape: 'Chardonnay', vintage: '2023', date: '2026-12-12' }
  const own = { ...base, pairingIdeas: [{ food: 'tacos', why: 'Because.' }] }
  assert.equal(withBuiltInPairings(own, 'white'), own)
  const listed = { ...base, suggestedPairings: ['tacos'] }
  assert.equal(withBuiltInPairings(listed, 'white'), listed)
  assert.equal(withBuiltInPairings(base, 'white').pairingIdeas[2].food, 'buttered popcorn')
  const unknown = { ...base, grape: 'Xinomavro' }
  assert.equal(withBuiltInPairings(unknown), unknown, 'no grape match and no style: left as is')
})
