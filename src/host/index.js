/**
 * Scaffold Studio — Host half.
 *
 * Registers one token-gated POST route and injects the route binding into the
 * page so the left-sidebar panel can create a project from the shipped
 * template.
 */
import { randomUUID } from 'node:crypto'
import { ROUTE_PATH, createHandler } from './generate.js'

export const name = 'scaffold-studio'

/**
 * Activate the plugin.
 * @param {object} ctx - Cordis context.
 */
export function apply(ctx) {
  const token = randomUUID()
  const handler = createHandler(ctx, token)

  ctx.inject(['webServer'], webCtx => {
    webCtx.effect(
      () =>
        webCtx.webServer.register({
          kind: 'exact',
          path: ROUTE_PATH,
          handler,
        }),
      'scaffold-studio: api route',
    )

    webCtx.on('webserver/index-inject', table => {
      table.push({
        kind: 'global',
        name: '__SCAFFOLD_STUDIO__',
        value: { endpoint: ROUTE_PATH, token },
      })
    })
  })

  ctx.logger.info('scaffold-studio: project generator ready')
}
