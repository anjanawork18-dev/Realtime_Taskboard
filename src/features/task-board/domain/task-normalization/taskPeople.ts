export function normalizePersonName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function mergePeople(currentPeople: readonly string[], newPeople: readonly string[]): string[] {
  const peopleByKey = new Map<string, string>();

  for (const value of [...currentPeople, ...newPeople]) {
    const person = normalizePersonName(value);
    if (!person) {
      continue;
    }

    const key = person.toLocaleLowerCase();
    if (!peopleByKey.has(key)) {
      peopleByKey.set(key, person);
    }
  }

  return Array.from(peopleByKey.values()).sort((a, b) => a.localeCompare(b));
}
