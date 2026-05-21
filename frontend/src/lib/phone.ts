// Chuẩn hóa SĐT Việt Nam về E.164 (+84xxxxxxxxx).
// Trả null nếu input không hợp lệ.
export function normalizeVnPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = String(input).replace(/\D/g, "");
  let national: string;
  if (digits.startsWith("84")) national = digits.slice(2);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else return null;
  if (!/^[35789]\d{8}$/.test(national)) return null;
  return `+84${national}`;
}

// Hiển thị thân thiện: +84899666898 → 0899 666 898
export function formatVnPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return "";
  const n = normalizeVnPhone(phone);
  if (!n) return phone;
  const local = "0" + n.slice(3);
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
