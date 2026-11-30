import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const source = await readFile(new URL('../common/workbench-link.js', import.meta.url), 'utf8')
const { workbenchUrl } = await import(`data:text/javascript,${encodeURIComponent(source)}`)

test('only uses fixed first-party workbench and registration routes', () => {
  assert.equal(workbenchUrl('http://127.0.0.1:18080', 'workbench'), 'http://127.0.0.1:18080/divination/index')
  assert.equal(workbenchUrl('https://workbench.example.test/', 'register'), 'https://workbench.example.test/regist')
  assert.equal(workbenchUrl('https://workbench.example.test', '//other.example.test'), 'https://workbench.example.test/divination/index')
})

test('rejects non-loopback HTTP, URL credentials, query strings and arbitrary paths', () => {
  for (const origin of ['http://workbench.example.test', 'https://user:pass@example.test', 'https://example.test?token=test', 'https://example.test/app', 'javascript:alert(1)', '//example.test', 'http://localhost.example.test']) {
    assert.equal(workbenchUrl(origin, 'register'), '', origin)
  }
})
