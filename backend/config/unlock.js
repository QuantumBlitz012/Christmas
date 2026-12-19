// Christmas midnight in India. Public wishes stay sealed on the server until then.
export const UNLOCK_AT = new Date('2026-12-25T00:00:00+05:30').getTime();

export const wishesUnlocked = () => Date.now() >= UNLOCK_AT;
