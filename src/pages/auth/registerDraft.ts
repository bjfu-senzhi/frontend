export interface RegisterDraft {
  username: string
  realName: string
  password: string
  confirmPassword: string
  email: string
  phone: string
  securityQuestion: string
  securityAnswer: string
}

const EMPTY_DRAFT: RegisterDraft = {
  username: '',
  realName: '',
  password: '',
  confirmPassword: '',
  email: '',
  phone: '',
  securityQuestion: '',
  securityAnswer: '',
}

let memoryDraft: RegisterDraft | null = null

export function getRegisterDraft(): RegisterDraft | null {
  return memoryDraft ? { ...memoryDraft } : null
}

export function saveRegisterDraft(
  partial: Partial<RegisterDraft>,
): RegisterDraft {
  memoryDraft = {
    ...(memoryDraft ?? EMPTY_DRAFT),
    ...partial,
  }
  return { ...memoryDraft }
}

export function clearRegisterDraft(): void {
  memoryDraft = null
}

export function hasRequiredAccountDraft(
  draft: RegisterDraft | null,
): draft is RegisterDraft {
  if (!draft) return false
  return Boolean(
    draft.username.trim() && draft.realName.trim() && draft.password,
  )
}
