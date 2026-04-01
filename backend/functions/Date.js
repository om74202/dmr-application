export function normalizeDateOnly(yyyyMmDd) {
  // Creates a Date at 00:00:00 local time.
  // If you prefer UTC, I can give a UTC version.
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function parseDDMMYYYY(input) {
  if (!input) return null;

  const s = String(input).trim().replace(/[^0-9]/g, ""); // keep only digits
  if (s.length !== 8) return null;

  const dd = Number(s.slice(0, 2));
  const mm = Number(s.slice(2, 4));
  const yyyy = Number(s.slice(4, 8));

  if (!Number.isInteger(dd) || !Number.isInteger(mm) || !Number.isInteger(yyyy)) return null;
  if (yyyy < 1900 || yyyy > 2500) return null;
  if (mm < 1 || mm > 12) return null;

  const d = new Date(yyyy, mm - 1, dd, 0, 0, 0, 0);

  // Validate (e.g. 31022026 should fail)
  if (
    d.getFullYear() !== yyyy ||
    d.getMonth() !== mm - 1 ||
    d.getDate() !== dd
  ) {
    return null;
  }

  return d;
}