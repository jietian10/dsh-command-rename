import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, inject, name } from '../index.js'

function setup(sessionTitle = {}) {
  let definition
  const ctx = {
    commands: {
      register(value) {
        definition = value
      },
    },
    sessionTitle,
  }
  apply(ctx)
  return definition
}

test('registers the global rename command without recording raw input', () => {
  const definition = setup()
  assert.equal(name, 'command-rename')
  assert.deepEqual(inject, ['commands', 'sessionTitle'])
  assert.equal(definition.name, 'rename')
  assert.equal(definition.recordInput, false)
  assert.equal(typeof definition.handler, 'function')
  assert.match(definition.description, /rename|重命名/i)
})

test('explicit title is trimmed, passed to sessionTitle.rename, and reported', async () => {
  const calls = []
  const session = { id: 'session-test' }
  const definition = setup({
    rename(target, title) {
      calls.push({ target, title })
      return { title, eventSeq: 42 }
    },
  })
  const result = await definition.handler({ agent: { session }, rawInput: '  发布 v1.0  ', signal: undefined })
  assert.deepEqual(calls, [{ target: session, title: '发布 v1.0' }])
  assert.deepEqual(result, { kind: 'success', text: '会话标题已改为「发布 v1.0」', sourceEventSeq: 42 })
})

test('explicit rename errors are returned without a success event', async () => {
  const definition = setup({
    rename() {
      throw new Error('标题不合法')
    },
  })
  const result = await definition.handler({ agent: { session: {} }, rawInput: '???', signal: undefined })
  assert.deepEqual(result, { kind: 'error', text: '标题不合法' })
})

test('empty input regenerates through sessionTitle.refresh with the same signal', async () => {
  const calls = []
  const session = { id: 'session-test' }
  const signal = new AbortController().signal
  const definition = setup({
    async refresh(target, receivedSignal) {
      calls.push({ target, signal: receivedSignal })
      return { title: '自动总结的标题', source: { kind: 'provider' }, eventSeq: 7 }
    },
  })
  const result = await definition.handler({ agent: { session }, rawInput: '   ', signal })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].target, session)
  assert.equal(calls[0].signal, signal)
  assert.deepEqual(result, { kind: 'success', text: '已根据对话生成标题：「自动总结的标题」', sourceEventSeq: 7 })
})

test('fallback title and missing content are reported as distinct outcomes', async () => {
  const fallback = setup({
    async refresh() {
      return { title: '新会话', source: { kind: 'fallback' }, eventSeq: 8 }
    },
  })
  assert.deepEqual(
    await fallback.handler({ agent: { session: {} }, rawInput: '', signal: undefined }),
    { kind: 'success', text: '未挂载 AI 标题生成器，已回退为默认标题：「新会话」', sourceEventSeq: 8 },
  )

  const empty = setup({ async refresh() { return undefined } })
  const emptyResult = await empty.handler({ agent: { session: {} }, rawInput: '', signal: undefined })
  assert.equal(emptyResult.kind, 'error')
  assert.match(emptyResult.text, /会话还没有可用来命名的内容/)

  const failed = setup({ async refresh() { throw new Error('provider unavailable') } })
  const failedResult = await failed.handler({ agent: { session: {} }, rawInput: '', signal: undefined })
  assert.deepEqual(failedResult, { kind: 'error', text: '自动生成标题失败：provider unavailable' })
})
