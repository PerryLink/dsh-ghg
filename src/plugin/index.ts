import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { createTools } from './tools.js'
import { openGhgTables } from './storage.js'
export const name = 'dsh-ghg'
export const inject = ['tools', 'storageDomain']
export async function apply(ctx: Context): Promise<void> {
  const baseDir = process.env.DSH_GHG_HOME ?? path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-ghg')
  const fiber = (ctx as { fiber?: { uid?: number | null; signal?: AbortSignal } }).fiber
  const { facilities, activities, lines } = await openGhgTables(ctx)
  if (fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ facilities, activities, lines, baseDir }).map((tool) => ctx.tools.register(tool))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-ghg: tools')
  else registerTools()
}
