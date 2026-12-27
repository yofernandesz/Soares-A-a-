import config from '#firebase'
import type { Edits } from './edits'

/** Conversa com o Firebase por REST: dispensa o SDK, que pesaria mais que o site inteiro. */
interface Config { projectId: string; apiKey: string; emulador?: { auth: string; firestore: string } }
export const fb = config as Config
export const enabled = !!(fb.projectId && fb.apiKey)

export const docsUrl = `${fb.emulador?.firestore ?? 'https://firestore.googleapis.com'}/v1/projects/${fb.projectId}/databases/(default)/documents`
export const editsUrl = `${docsUrl}/cardapio/edicoes?key=${fb.apiKey}`

interface FsDoc { updateTime?: string; fields?: { valores?: { mapValue?: { fields?: Record<string, { stringValue?: string; integerValue?: string }> } } } }
export interface Snapshot { edits: Edits; at: string | null }

export const readDoc = (d: FsDoc): Snapshot => ({
  at: d.updateTime ?? null,
  edits: Object.fromEntries(Object.entries(d.fields?.valores?.mapValue?.fields ?? {}).map(([k, v]): [string, string | number] =>
    [k, v.stringValue ?? Number(v.integerValue)])),
})

/** Leitura pública. 404 = nenhuma edição feita ainda. */
export async function fetchEdits(fresh = false): Promise<Snapshot> {
  const r = await fetch(editsUrl, fresh ? { cache: 'no-store' } : undefined)
  if (r.status === 404) return { edits: {}, at: null }
  if (!r.ok) throw new Error(`edições: ${r.status}`)
  return readDoc(await r.json())
}
