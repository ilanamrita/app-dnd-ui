export type UserType = 'dm' | 'player'

export interface SessionProfile {
  firstName?: string
  userType: UserType
}

export function readSessionProfile(result: { firstName?: unknown; userType?: unknown }): SessionProfile {
  return {
    firstName: typeof result.firstName === 'string' ? result.firstName : undefined,
    userType: result.userType === 'dm' ? 'dm' : 'player',
  }
}
