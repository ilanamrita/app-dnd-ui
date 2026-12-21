export type UserType = 'dm' | 'player'

export interface SessionProfile {
  firstName?: string
  accountId?: string
  userType: UserType
}

export function readSessionProfile(result: { accountId?: unknown; firstName?: unknown; userType?: unknown }): SessionProfile {
  return {
    accountId: typeof result.accountId === 'string' ? result.accountId : undefined,
    firstName: typeof result.firstName === 'string' ? result.firstName : undefined,
    userType: result.userType === 'dm' ? 'dm' : 'player',
  }
}
