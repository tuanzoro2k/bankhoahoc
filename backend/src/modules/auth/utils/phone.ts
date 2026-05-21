// Chuẩn hóa SĐT Việt Nam về E.164 (+84xxxxxxxxx).
// Trả về null nếu input không hợp lệ.
export function normalizeVnPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = String(input).replace(/\D/g, '');
  let national: string;
  if (digits.startsWith('84')) national = digits.slice(2);
  else if (digits.startsWith('0')) national = digits.slice(1);
  else return null;
  // SĐT di động VN: 9 chữ số, đầu là 3/5/7/8/9 (sau số 0).
  if (!/^[35789]\d{8}$/.test(national)) return null;
  return `+84${national}`;
}
