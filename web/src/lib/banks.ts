// Danh sách ngân hàng VN phổ biến + mã BIN dùng cho VietQR (img.vietqr.io).
// BIN là mã 6 số NAPAS — ổn định, dùng làm định danh ngân hàng trong link QR.
export interface BankInfo {
  bin: string;
  shortName: string;
  fullName: string;
}

export const VN_BANKS: BankInfo[] = [
  { bin: "970436", shortName: "Vietcombank", fullName: "NH TMCP Ngoại Thương Việt Nam (Vietcombank)" },
  { bin: "970415", shortName: "VietinBank", fullName: "NH TMCP Công Thương Việt Nam (VietinBank)" },
  { bin: "970418", shortName: "BIDV", fullName: "NH TMCP Đầu Tư & Phát Triển Việt Nam (BIDV)" },
  { bin: "970405", shortName: "Agribank", fullName: "NH NN&PTNT Việt Nam (Agribank)" },
  { bin: "970407", shortName: "Techcombank", fullName: "NH TMCP Kỹ Thương Việt Nam (Techcombank)" },
  { bin: "970422", shortName: "MB Bank", fullName: "NH TMCP Quân Đội (MB Bank)" },
  { bin: "970416", shortName: "ACB", fullName: "NH TMCP Á Châu (ACB)" },
  { bin: "970432", shortName: "VPBank", fullName: "NH TMCP Việt Nam Thịnh Vượng (VPBank)" },
  { bin: "970403", shortName: "Sacombank", fullName: "NH TMCP Sài Gòn Thương Tín (Sacombank)" },
  { bin: "970423", shortName: "TPBank", fullName: "NH TMCP Tiên Phong (TPBank)" },
  { bin: "970443", shortName: "SHB", fullName: "NH TMCP Sài Gòn - Hà Nội (SHB)" },
  { bin: "970426", shortName: "MSB", fullName: "NH TMCP Hàng Hải Việt Nam (MSB)" },
  { bin: "970448", shortName: "OCB", fullName: "NH TMCP Phương Đông (OCB)" },
  { bin: "970441", shortName: "VIB", fullName: "NH TMCP Quốc Tế Việt Nam (VIB)" },
  { bin: "970437", shortName: "HDBank", fullName: "NH TMCP Phát Triển TP.HCM (HDBank)" },
  { bin: "970440", shortName: "SeABank", fullName: "NH TMCP Đông Nam Á (SeABank)" },
  { bin: "970431", shortName: "Eximbank", fullName: "NH TMCP Xuất Nhập Khẩu Việt Nam (Eximbank)" },
  { bin: "970428", shortName: "Nam A Bank", fullName: "NH TMCP Nam Á (Nam A Bank)" },
  { bin: "970429", shortName: "SCB", fullName: "NH TMCP Sài Gòn (SCB)" },
  { bin: "970409", shortName: "BacABank", fullName: "NH TMCP Bắc Á (BacABank)" },
];

export function bankByBin(bin: string): BankInfo | undefined {
  return VN_BANKS.find((b) => b.bin === bin);
}
