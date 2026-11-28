/**
 * Scaffold Studio — Host half.
 *
 * Registers one token-gated POST route and injects the route binding into the
 * page so the left-sidebar panel can read and update the scaffold of a
 * registered workspace.
 */
import { randomUUID } from 'node:crypto'
import { ROUTE_PATH, createApi } from './lib/api.js'

export const name = 'scaffold-studio'

/**
 * Activate the plugin.
 * @param {object} ctx - Cordis context.
 */
export function apply(ctx) {
  const token = randomUUID()
  const api = createApi(ctx)

  ctx.inject(['webServer'], webCtx => {
    webCtx.effect(
      () =>
        webCtx.webServer.register({
          kind: 'exact',
          path: ROUTE_PATH,
          handler: (req, res) => api.handleRequest(req, res, token),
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

  ctx.logger.info('scaffold-studio: sidebar panel ready')
}
