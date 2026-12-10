// Wardrobe unlocks and visit streaks. Pure functions over a plain stats object.

export const ACCESSORIES = [
  { id: 'party-hat', name: 'Party hat', slot: 'head', unlock: 'birthday' },
  { id: 'flower', name: 'Flower', slot: 'head', unlock: 'free' },
  { id: 'bow-tie', name: 'Bow tie', slot: 'neck', unlock: 'free' },
  { id: 'shades', name: 'Shades', slot: 'eyes', unlock: 'streak7' },
  { id: 'scarf', name: 'Scarf', slot: 'neck', unlock: 'pet100' },
  { id: 'santa-hat', name: 'Santa hat', slot: 'head', unlock: 'december' },
];

export function newStats() {
  return { petCount: 0, lastVisit: null, streak: 0, bestStreak: 0 };
}

/** Record a visit on `date` (a Date). Consecutive days extend the streak. */
export function recordVisit(stats, date) {
  const day = isoDay(date);
  if (stats.lastVisit === day) return stats;
  const yesterday = isoDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  const streak = stats.lastVisit === yesterday ? stats.streak + 1 : 1;
  return { ...stats, lastVisit: day, streak, bestStreak: Math.max(stats.bestStreak || 0, streak) };
}

/** pet: { birthday: 'YYYY-MM-DD' } (the day the pet joined) */
export function isUnlocked(acc, stats, date, pet = {}) {
  switch (acc.unlock) {
    case 'free': return true;
    case 'streak7': return (stats.bestStreak || 0) >= 7;
    case 'pet100': return (stats.petCount || 0) >= 100;
    case 'december': return date.getMonth() === 11;
    case 'birthday': return isBirthday(pet.birthday, date);
    default: return false;
  }
}

export function lockReason(acc, stats, pet = {}) {
  switch (acc.unlock) {
    case 'streak7': return `Visit 7 days in a row (best so far: ${stats.bestStreak || 0})`;
    case 'pet100': return `Pet your pets 100 times (${stats.petCount || 0}/100)`;
    case 'december': return 'Comes out in December';
    case 'birthday': return pet.birthday ? `Party time on ${birthdayLabel(pet.birthday)}` : 'Comes out on your pet’s birthday';
    default: return '';
  }
}

function isoDay(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** True on the anniversary of `iso` (not on the day itself). */
export function isBirthday(iso, date) {
  if (!iso) return false;
  const [y, m, d] = iso.split('-').map(Number);
  return date.getFullYear() > y && date.getMonth() + 1 === m && date.getDate() === d;
}

function birthdayLabel(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return new Date(2000, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
}
