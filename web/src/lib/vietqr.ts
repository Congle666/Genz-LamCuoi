// Sinh URL ảnh VietQR quick-link (img.vietqr.io) — không cần API key.
// QR scan ra prefill: ngân hàng + STK + số tiền + nội dung chuyển khoản.
// Doc: https://www.vietqr.io/danh-sach-api/link-tao-ma-nhanh/

export interface VietQrParams {
  bin: string;
  accountNo: string;
  accountName?: string;
  amount?: number; // VND, số nguyên
  addInfo?: string; // nội dung chuyển khoản
  template?: "compact" | "compact2" | "qr_only" | "print";
}

export function buildVietQrUrl({
  bin,
  accountNo,
  accountName,
  amount,
  addInfo,
  template = "compact2",
}: VietQrParams): string {
  const base = `https://img.vietqr.io/image/${bin}-${accountNo}-${template}.png`;
  const qs = new URLSearchParams();
  if (amount && amount > 0) qs.set("amount", String(Math.round(amount)));
  if (addInfo) qs.set("addInfo", addInfo);
  if (accountName) qs.set("accountName", accountName);
  const query = qs.toString();
  return query ? `${base}?${query}` : base;
}

export function hasBankInfo(bin?: string, accountNo?: string): boolean {
  return !!bin && !!accountNo && bin.length >= 4 && accountNo.length >= 4;
}
