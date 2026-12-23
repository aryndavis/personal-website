import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bodyHtml, ORIGIN } from './page-html.mjs'

const linkTo = (href) => bodyHtml([{ type: 'p', text: [{ text: 'here', href }] }]).trim()

test('web links stay as they are', () => {
  assert.equal(linkTo('https://example.com/a'), '<p><a href="https://example.com/a">here</a></p>')
})

test('pages on this site become full addresses', () => {
  assert.equal(linkTo('/portfolio/curriculum/x'), `<p><a href="${ORIGIN}/portfolio/curriculum/x">here</a></p>`)
})

test('other links are dropped to #', () => {
  for (const href of ['javascript:alert(1)', '//evil.example', '/\\evil.example', '/\t/evil.example', 'mailto:a@b.c', 'files/x.pdf'])
    assert.equal(linkTo(href), '<p><a href="#">here</a></p>', href)
})
