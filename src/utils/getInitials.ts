// bloom-deps:

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') return '';

  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  const first = words[0].charAt(0).toUpperCase();
  const last = words[words.length - 1].charAt(0).toUpperCase();
  return first + last;
}