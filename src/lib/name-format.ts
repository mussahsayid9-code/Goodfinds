export function capitalizeNameInitials(value: string) {
  return value.replace(/(^|\s)\p{L}/gu, (initial) => initial.toUpperCase());
}
