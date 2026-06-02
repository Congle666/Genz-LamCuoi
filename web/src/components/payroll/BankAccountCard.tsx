import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Banknote, QrCode } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { VN_BANKS, bankByBin } from "@/lib/banks";
import { buildVietQrUrl, hasBankInfo } from "@/lib/vietqr";
import { formatVND } from "@/lib/format";

interface Props {
  netAmount: number;
  addInfo?: string;
}

// Thẻ thông tin nhận lương (VietQR) cho staff/leader: nhập ngân hàng + STK + tên,
// xem trước mã QR kèm đúng số tiền thực nhận để admin quét chuyển khoản.
export function BankAccountCard({ netAmount, addInfo }: Props) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["bank-account"],
    queryFn: payrollApi.getBankAccount,
  });

  const [bin, setBin] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [accountName, setAccountName] = useState("");

  useEffect(() => {
    if (data) {
      setBin(data.bank_bin || "");
      setAccountNo(data.bank_account_no || "");
      setAccountName(data.bank_account_name || "");
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      payrollApi.updateBankAccount({
        bank_bin: bin,
        bank_account_no: accountNo.trim(),
        bank_account_name: accountName.trim(),
      }),
    onSuccess: () => {
      toast.success("Đã lưu thông tin nhận lương");
      void qc.invalidateQueries({ queryKey: ["bank-account"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ready = hasBankInfo(bin, accountNo);
  const qrUrl = ready
    ? buildVietQrUrl({ bin, accountNo, accountName, amount: netAmount, addInfo, template: "compact2" })
    : "";

  return (
    <section className="rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-cream-200 px-4 py-3 dark:border-plum-700">
        <Banknote className="h-4 w-4 text-gold-500" />
        <div>
          <h2 className="text-base font-bold text-ink-900 dark:text-cream-100">Thông tin nhận lương</h2>
          <p className="text-xs text-ink-500 dark:text-cream-200/60">Admin quét mã VietQR này để chuyển lương cho bạn.</p>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {isLoading ? (
          <p className="py-6 text-center text-sm text-ink-500 dark:text-cream-200/60">Đang tải…</p>
        ) : (
          <>
            <Select
              label="Ngân hàng"
              value={bin}
              onChange={(e) => setBin(e.target.value)}
              options={[{ value: "", label: "— Chọn ngân hàng —" }, ...VN_BANKS.map((b) => ({ value: b.bin, label: b.shortName }))]}
            />
            <Input
              label="Số tài khoản"
              value={accountNo}
              inputMode="numeric"
              placeholder="VD: 0123456789"
              onChange={(e) => setAccountNo(e.target.value)}
            />
            <Input
              label="Tên chủ tài khoản"
              value={accountName}
              placeholder="VD: NGUYEN VAN A"
              hint="Viết hoa không dấu (tự chuẩn hoá khi lưu)."
              onChange={(e) => setAccountName(e.target.value)}
            />
            <Button fullWidth onClick={() => save.mutate()} loading={save.isPending} disabled={!ready}>
              Lưu thông tin
            </Button>

            <div className="mt-2 rounded-lg border border-dashed border-cream-300 bg-cream-50 p-3 text-center dark:border-plum-600 dark:bg-plum-900/40">
              <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase text-ink-500 dark:text-cream-200/60">
                <QrCode className="h-4 w-4" /> Mã VietQR · {formatVND(netAmount)}
              </div>
              {ready && qrUrl ? (
                <img
                  src={qrUrl}
                  alt="Mã VietQR nhận lương"
                  className="mx-auto h-56 w-56 rounded-md bg-white object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <p className="py-10 text-sm text-ink-500 dark:text-cream-200/60">Nhập ngân hàng + STK để tạo mã QR.</p>
              )}
              {bankByBin(bin) && (
                <p className="mt-2 text-xs text-ink-500 dark:text-cream-200/60">{bankByBin(bin)?.shortName} · {accountNo}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
