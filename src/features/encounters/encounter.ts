export interface Monster {
  id: string
  name: string
  hp: number | null
  ac: number | null
  initiativeModifier: number | null
}

export interface Combatant extends Monster {
  instanceId: string
  copyNumber: number
  customName?: string
  initiative: number | null
  currentHp: number | null
}

export interface Encounter {
  combatants: Combatant[]
  round: number
  turn: number
}

export const emptyEncounter: Encounter = { combatants: [], round: 0, turn: 0 }

export function loadEncounter(key: string): Encounter {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved?.combatants) && Number.isSafeInteger(saved.round) &&
      saved.round >= 0 && Number.isSafeInteger(saved.turn) && saved.turn >= 0 &&
      saved.turn < Math.max(1, saved.combatants.length) &&
      (saved.round === 0 || saved.combatants.length > 0)) {
      const combatants: Combatant[] = saved.combatants
      const numbers = highestCopyNumbers(combatants)
      return {
        ...saved,
        combatants: combatants.map((combatant) => {
          if (Number.isSafeInteger(combatant.copyNumber) && combatant.copyNumber > 0) return combatant
          const copyNumber = (numbers.get(combatant.id) ?? 0) + 1
          numbers.set(combatant.id, copyNumber)
          return { ...combatant, copyNumber }
        }),
      }
    }
  } catch {
    // Storage may be unavailable or contain data from an older format.
  }
  return emptyEncounter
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
