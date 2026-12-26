// Vymyslené rodné číslo s platným kontrolným súčtom
export const mkRC = base => { for (let i = 0; i < 10; i++) if (+(base + i) % 11 === 0) return base + i; };
