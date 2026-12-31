/** Two-digit number of a section, from its zero-based position. */
export const sectionNumber = (index: number) =>
  String(index + 1).padStart(2, '0')
