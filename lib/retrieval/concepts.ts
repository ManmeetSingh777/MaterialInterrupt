/**
 * Find concepts in a query using simple string matching
 * Returns array of matched concept keys
 */
export function findConceptsInQuery(
  conceptIndex: Record<string, string[]>,
  query: string
): string[] {
  const queryLower = query.toLowerCase();
  const matched: string[] = [];
  
  for (const concept of Object.keys(conceptIndex)) {
    const conceptLower = concept.toLowerCase();
    if (queryLower.includes(conceptLower)) {
      matched.push(concept);
    }
  }
  
  return matched;
}

/**
 * Get unique values from array
 */
export function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

