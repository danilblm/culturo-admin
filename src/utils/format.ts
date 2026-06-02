export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(dateString))
}

export function formatRelativeTime(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `il y a ${days}j`
  if (hours > 0) return `il y a ${hours}h`
  if (minutes > 0) return `il y a ${minutes}m`
  return "à l'instant"
}

export function truncate(str: string, length = 40): string {
  return str.length > length ? str.slice(0, length) + '...' : str
}

/**
 * Capitalize the first letter of each word for display (e.g. "culture" → "Culture",
 * "italy" → "Italy"). Already-uppercase letters are preserved, so acronyms like
 * "USA" stay intact. Display-only — does not change stored backend data.
 */
export function capitalizeWords(str: string): string {
  return str.replace(/(^|\s|-|')(\p{Ll})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase())
}

export const difficultyColor: Record<string, string> = {
  easy: 'text-forest-700 bg-forest-100 border-forest-200',
  medium: 'text-gold-600 bg-gold-300/30 border-gold-300/50',
  hard: 'text-red-700 bg-red-50 border-red-200',
}

// Brand-aligned category gradients (cream/forest/gold palette + warm complements)
export const categoryColors: Record<number, string> = {
  1: 'from-forest-500 to-forest-700',       // deep forest
  2: 'from-gold-400 to-gold-500',            // gold
  3: 'from-forest-400 to-forest-600',        // sage forest
  4: 'from-orange-400 to-orange-600',        // terracotta
  5: 'from-rose-400 to-rose-600',            // rose
  6: 'from-amber-500 to-amber-700',          // amber
  7: 'from-emerald-500 to-emerald-700',      // emerald
  8: 'from-cyan-600 to-cyan-800',            // deep teal
}

export function getCategoryGradient(incid: number): string {
  return categoryColors[((incid - 1) % 8) + 1] || 'from-forest-400 to-forest-600'
}
