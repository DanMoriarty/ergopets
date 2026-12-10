// Wardrobe unlocks and visit streaks. Pure functions over a plain stats object.

export const ACCESSORIES = [
  { id: 'party-hat', name: 'Party hat', slot: 'head', unlock: 'free' },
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

export function isUnlocked(acc, stats, date) {
  switch (acc.unlock) {
    case 'free': return true;
    case 'streak7': return (stats.bestStreak || 0) >= 7;
    case 'pet100': return (stats.petCount || 0) >= 100;
    case 'december': return date.getMonth() === 11;
    default: return false;
  }
}

export function lockReason(acc, stats) {
  switch (acc.unlock) {
    case 'streak7': return `Visit 7 days in a row (best so far: ${stats.bestStreak || 0})`;
    case 'pet100': return `Pet your pets 100 times (${stats.petCount || 0}/100)`;
    case 'december': return 'Comes out in December';
    default: return '';
  }
}

function isoDay(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
