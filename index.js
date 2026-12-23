/**
 * `/rename [title]`: rename the receiving session directly from the composer.
 * With a title the handler accepts it through the first-party `sessionTitle`
 * service, which pins the session against automatic revisions. Without one it
 * calls `refresh()`, re-running the registered title provider (model-backed
 * when mounted) over the conversation — the same path as the settings page's
 * "regenerate" button. Either way the change is one durable `session/title`
 * event and the UI list row follows the same projection as a sidebar rename.
 * @module dsh-command-rename
 */

export const name = 'command-rename'
export const inject = ['commands', 'sessionTitle']

const USAGE = '用法：/rename <新标题>（不带参数则由 AI 根据对话自动总结命名）'

const errorText = (error) => (error instanceof Error ? error.message : String(error))

/**
 * Accept an explicit title. Returning an error leaves no title event.
 * @param ctx - Host context carrying `sessionTitle`.
 * @param session - exact live session to rename.
 * @param title - trimmed user input.
 * @returns the accepted title, or the service failure.
 */
function renameExplicitly(ctx, session, title) {
  try {
    const snapshot = ctx.sessionTitle.rename(session, title)
    return {
      kind: 'success',
      text: `会话标题已改为「${snapshot.title}」`,
      sourceEventSeq: snapshot.eventSeq,
    }
  } catch (error) {
    return { kind: 'error', text: errorText(error) }
  }
}

/**
 * Re-run the registered title provider over the conversation.
 * @param ctx - Host context carrying `sessionTitle`.
 * @param session - exact live session to re-title.
 * @param signal - cancellation owned by the dispatching UI request.
 * @returns the generated title, a no-content notice, or the provider failure.
 */
async function regenerateTitle(ctx, session, signal) {
  try {
    const snapshot = await ctx.sessionTitle.refresh(session, signal)
    if (snapshot === undefined) {
      return { kind: 'error', text: `会话还没有可用来命名的内容。${USAGE}` }
    }
    const lead = snapshot.source.kind === 'provider'
      ? '已根据对话生成标题'
      : '未挂载 AI 标题生成器，已回退为默认标题'
    return { kind: 'success', text: `${lead}：「${snapshot.title}」`, sourceEventSeq: snapshot.eventSeq }
  } catch (error) {
    return { kind: 'error', text: `自动生成标题失败：${errorText(error)}` }
  }
}

/**
 * Register the global `/rename` command for every composed command adapter.
 * @param ctx - Host context carrying `commands` and `sessionTitle`.
 */
export function apply(ctx) {
  ctx.commands.register({
    name: 'rename',
    description: '重命名当前会话（不带参数时由 AI 自动总结命名）',
    input: { hint: '<新标题，留空则由 AI 总结>' },
    // The accepted `session/title` event already carries the payload.
    recordInput: false,
    handler: ({ agent, rawInput, signal }) => {
      const title = rawInput.trim()
      return title.length === 0
        ? regenerateTitle(ctx, agent.session, signal)
        : renameExplicitly(ctx, agent.session, title)
    },
  })
}
