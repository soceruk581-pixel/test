export function toman(n) {
  return `${new Intl.NumberFormat("fa-IR").format(Number(n) || 0)} تومان`;
}

export function faDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("fa-IR");
}

export function faDay(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("fa-IR");
}
