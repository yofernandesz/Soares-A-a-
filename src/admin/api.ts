import type { Edits } from '../lib/edits'
import { docsUrl, fb, fetchEdits, readDoc, type Snapshot } from '../lib/firebase'

const authUrl = (host: string, path: string) => `${fb.emulador ? `${fb.emulador.auth}/` : 'https://'}${host}/v1/${path}?key=${fb.apiKey}`
const SESSION = 'soares:painel'

interface Session { token: string; refresh: string; exp: number; email: string }
let session: Session | null = null

export class PanelError extends Error {}
/** A sessão acabou ou o acesso foi retirado: volta para a tela de entrada. */
export class SessionError extends PanelError {}

const MESSAGES: Record<string, string> = {
  INVALID_LOGIN_CREDENTIALS: 'E-mail ou senha incorretos.', EMAIL_NOT_FOUND: 'E-mail ou senha incorretos.', INVALID_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_EMAIL: 'Confira o e-mail digitado.', MISSING_PASSWORD: 'Digite a senha.', USER_DISABLED: 'Este perfil foi desativado.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas. Espere alguns minutos e tente de novo.',
}

async function request(url: string, init: RequestInit) {
  let r: Response
  try { r = await fetch(url, { ...init, cache: 'no-store' }) } catch { throw new PanelError('Sem conexão. Verifique a internet e tente de novo.') }
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) }
}
const post = (url: string, body: unknown) => request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const authError = (body: { error?: { message?: string } }) => {
  const code = (body.error?.message ?? '').split(' ')[0]
  return new PanelError(MESSAGES[code] ?? 'Não foi possível entrar agora. Tente de novo em instantes.')
}

function keep(s: Session | null) {
  session = s
  // só nesta aba: fechar a aba encerra o acesso
  try { s ? sessionStorage.setItem(SESSION, JSON.stringify({ refresh: s.refresh, email: s.email })) : sessionStorage.removeItem(SESSION) } catch { /* segue só em memória */ }
}

async function renew(refresh: string, email: string) {
  const r = await post(authUrl('securetoken.googleapis.com', 'token'), { grant_type: 'refresh_token', refresh_token: refresh })
  if (!r.ok) { keep(null); throw new SessionError('Seu acesso expirou. Entre de novo.') }
  keep({ token: r.body.id_token, refresh: r.body.refresh_token, exp: Date.now() + Number(r.body.expires_in) * 1000, email })
  return r.body.user_id as string
}

async function auth() {
  if (!session) throw new SessionError('Entre de novo para continuar.')
  if (session.exp - Date.now() < 60_000) await renew(session.refresh, session.email)
  return { authorization: `Bearer ${session!.token}` }
}

/** Ter conta não basta: o servidor precisa ter este perfil na lista de administradores. */
async function assertAdmin(uid: string) {
  const r = await request(`${docsUrl}/administradores/${encodeURIComponent(uid)}`, { headers: await auth() })
  if (r.ok) return
  if (r.status !== 404 && r.status !== 403) throw new PanelError('Não foi possível conferir seu acesso agora. Tente de novo.')
  keep(null)
  throw new SessionError('Este perfil não tem permissão de administrador.')
}

export async function login(email: string, password: string) {
  const r = await post(authUrl('identitytoolkit.googleapis.com', 'accounts:signInWithPassword'), { email, password, returnSecureToken: true })
  if (!r.ok) throw authError(r.body)
  keep({ token: r.body.idToken, refresh: r.body.refreshToken, exp: Date.now() + Number(r.body.expiresIn) * 1000, email: r.body.email })
  await assertAdmin(r.body.localId)
  return r.body.email as string
}

export async function resume(): Promise<string | null> {
  let s: { refresh?: string; email?: string } | null = null
  try { s = JSON.parse(sessionStorage.getItem(SESSION) ?? 'null') } catch { /* sem sessão */ }
  if (!s?.refresh || !s.email) return null
  await assertAdmin(await renew(s.refresh, s.email))
  return s.email
}
export const logout = () => keep(null)

/** A resposta é igual exista ou não o e-mail, para não revelar quem é administrador. */
export async function resetPassword(email: string) {
  const r = await post(authUrl('identitytoolkit.googleapis.com', 'accounts:sendOobCode'), { requestType: 'PASSWORD_RESET', email })
  if (!r.ok && !/^EMAIL_NOT_FOUND/.test(r.body.error?.message ?? '')) throw authError(r.body)
}

const field = (k: string) => `valores.\`${k.replace(/[\\`]/g, '\\$&')}\``

/** Grava só os campos alterados, então dois administradores não apagam o trabalho um do outro. `undefined` volta ao original. */
export async function save(changes: Record<string, string | number | undefined>): Promise<Snapshot> {
  const keys = Object.keys(changes)
  const q = (keys.length ? keys.map(field) : ['valores']).map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&')
  const fields = Object.fromEntries(keys.filter((k) => changes[k] !== undefined).map((k) => {
    const v = changes[k]!
    return [k, typeof v === 'string' ? { stringValue: v } : { integerValue: String(v) }]
  }))
  const r = await request(`${docsUrl}/cardapio/edicoes?${q}`, {
    method: 'PATCH', headers: { ...(await auth()), 'content-type': 'application/json' }, body: JSON.stringify({ fields: { valores: { mapValue: { fields } } } }),
  })
  if (r.status === 401 || r.status === 403) { keep(null); throw new SessionError('Seu acesso de administrador não vale mais. Nada foi salvo.') }
  if (!r.ok) throw new PanelError('Não foi possível salvar. Suas alterações continuam aqui; tente de novo.')
  return readDoc(r.body)
}

export async function load(): Promise<Edits> {
  let s: Snapshot
  try { s = await fetchEdits(true) } catch { throw new PanelError('Não foi possível carregar as edições. Verifique a internet.') }
  if (s.at === null) s = await save({}) // primeira entrada: cria o documento vazio
  return s.edits
}
