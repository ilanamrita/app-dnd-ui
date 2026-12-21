export interface Monster {
  id: string
  name: string
  hp: number | null
  ac: number | null
  initiativeModifier: number | null
}

export interface Condition {
  id: string
  name: string
  rounds: number | null
}

export type HealthAction = 'damage' | 'temp' | 'heal'

export interface CombatEvent {
  id: string
  round: number
  text: string
}

export interface SpellSlot {
  level: number
  total: number
  remaining: number
}

export interface EncounterNote {
  id: string
  text: string
}

export interface Combatant extends Monster {
  kind?: 'player'
  instanceId: string
  copyNumber: number
  customName?: string
  initiative: number | null
  currentHp: number | null
  tempHp?: number
  conditions?: Condition[]
  spellSlots?: SpellSlot[]
}

export interface Campaign {
  id: string
  name: string
  partyName: string | null
  playerCount: number
}

export interface Encounter {
  name?: string
  combatants: Combatant[]
  round: number
  turn: number
  notes?: EncounterNote[]
  combatLog?: CombatEvent[]
  campaign?: Campaign
}

export const emptyEncounter: Encounter = { combatants: [], round: 0, turn: 0 }

export function nextEncounterSetup(encounter: Encounter): Encounter {
  return {
    ...emptyEncounter,
    campaign: encounter.campaign,
    combatants: encounter.combatants
      .filter((combatant) => combatant.kind === 'player')
      .map((combatant) => ({ ...combatant, initiative: null, tempHp: 0, conditions: [] })),
  }
}

export function restoreEncounter(value: unknown): Encounter | null {
  const saved = value as Partial<Encounter> | null
  if (!Array.isArray(saved?.combatants) || typeof saved.round !== 'number' ||
    !Number.isSafeInteger(saved.round) || saved.round < 0 || typeof saved.turn !== 'number' ||
    !Number.isSafeInteger(saved.turn) || saved.turn < 0 ||
    saved.turn >= Math.max(1, saved.combatants.length) || (saved.round > 0 && saved.combatants.length === 0)) return null

  const numbers = highestCopyNumbers(saved.combatants)
  const restored: Encounter = {
    ...saved,
    turn: saved.turn,
    round: saved.round,
    combatants: saved.combatants.map((combatant) => {
      if (Number.isSafeInteger(combatant.copyNumber) && combatant.copyNumber > 0) return combatant
      const copyNumber = (numbers.get(combatant.id) ?? 0) + 1
      numbers.set(combatant.id, copyNumber)
      return { ...combatant, copyNumber }
    }),
  }
  if (restored.round > 0 && restored.combatants[restored.turn].currentHp === 0) {
    restored.turn = nextLivingTurn(restored) ?? restored.turn
  }
  return restored
}

export function highestCopyNumbers(combatants: Combatant[]): Map<string, number> {
  const numbers = new Map<string, number>()
  for (const { id, copyNumber } of combatants) {
    if (Number.isSafeInteger(copyNumber) && copyNumber > (numbers.get(id) ?? 0)) {
      numbers.set(id, copyNumber)
    }
  }
  return numbers
}

export function newCombatant(monster: Monster, copyNumber: number): Combatant {
  return {
    id: monster.id,
    name: monster.name,
    hp: monster.hp,
    ac: monster.ac,
    initiativeModifier: monster.initiativeModifier,
    instanceId: crypto.randomUUID(),
    copyNumber,
    initiative: null,
    currentHp: monster.hp,
  }
}

export function rollInitiative(modifier: Monster['initiativeModifier']): number {
  return Math.floor(Math.random() * 20) + 1 + (modifier ?? 0)
}

export function nextLivingTurn(encounter: Encounter): number | undefined {
  const after = encounter.combatants.findIndex((combatant, index) => index > encounter.turn && combatant.currentHp !== 0)
  if (after !== -1) return after
  const first = encounter.combatants.findIndex((combatant) => combatant.currentHp !== 0)
  return first === -1 ? undefined : first
}

export function advanceTurn(encounter: Encounter): Encounter {
  const turn = nextLivingTurn(encounter)
  if (turn === undefined) return encounter
  if (turn > encounter.turn) return { ...encounter, turn }

  const round = encounter.round + 1
  const expired: CombatEvent[] = []
  const combatants = encounter.combatants.map((combatant) => ({
    ...combatant,
    conditions: combatant.conditions?.flatMap((condition) => {
      if (condition.rounds === null) return [condition]
      if (condition.rounds > 1) return [{ ...condition, rounds: condition.rounds - 1 }]
      const hasCopies = encounter.combatants.some((card) => card.id === combatant.id && card.instanceId !== combatant.instanceId)
      const label = combatant.customName?.trim() || defaultCombatantName(combatant, hasCopies)
      expired.push({ id: `expired:${condition.id}`, round, text: `${condition.name} expires on ${label}.` })
      return []
    }),
  }))

  return {
    ...encounter,
    turn,
    round,
    combatants,
    combatLog: expired.length ? [...(encounter.combatLog ?? []), ...expired] : encounter.combatLog,
  }
}

export type CombatantChanges = Partial<Pick<Combatant,
  'initiative' | 'currentHp' | 'customName' | 'tempHp' | 'hp' | 'ac' | 'conditions' | 'spellSlots'
>>

export function defaultCombatantName(combatant: Combatant, hasCopies: boolean): string {
  return combatant.copyNumber > 1 || hasCopies ? `${combatant.name} ${combatant.copyNumber}` : combatant.name
}

export function encounterComplete(encounter: Encounter): boolean {
  const monsters = encounter.combatants.filter((combatant) => combatant.kind !== 'player')
  return encounter.round > 0 && monsters.length > 0 && monsters.every((monster) => monster.currentHp === 0)
}

export function changeCombatant(encounter: Encounter, id: string, changes: CombatantChanges): Encounter {
  const combatants = encounter.combatants.map((combatant) =>
    combatant.instanceId === id ? { ...combatant, ...changes } : combatant)
  const updated = { ...encounter, combatants }
  if (encounter.round === 0 || combatants[encounter.turn]?.currentHp !== 0 || encounterComplete(updated)) return updated

  if (encounter.combatants[encounter.turn]?.currentHp !== 0) return advanceTurn(updated)
  return { ...updated, turn: nextLivingTurn(updated) ?? encounter.turn }
}

export function applyHealthAction(combatant: Combatant, action: HealthAction, amount: number): CombatantChanges {
  const tempHp = combatant.tempHp ?? 0
  if (action === 'temp') return { tempHp: Math.max(tempHp, amount) }
  if (combatant.currentHp === null) return {}
  if (action === 'heal') {
    if (combatant.hp === null) return {}
    return { currentHp: Math.min(combatant.hp, combatant.currentHp + amount) }
  }
  return {
    tempHp: Math.max(0, tempHp - amount),
    currentHp: Math.max(0, combatant.currentHp - Math.max(0, amount - tempHp)),
  }
}
