export interface Monster {
  id: string
  name: string
  hp: number | null
  ac: number | null
  initiativeModifier: number | null
}

export interface Combatant extends Monster {
  instanceId: string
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
      (saved.round === 0 || saved.combatants.length > 0)) return saved
  } catch {
    // Storage may be unavailable or contain data from an older format.
  }
  return emptyEncounter
}

export function newCombatant(monster: Monster): Combatant {
  return {
    id: monster.id,
    name: monster.name,
    hp: monster.hp,
    ac: monster.ac,
    initiativeModifier: monster.initiativeModifier,
    instanceId: crypto.randomUUID(),
    initiative: null,
    currentHp: monster.hp,
  }
}
