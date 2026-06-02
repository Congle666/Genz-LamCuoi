// Port client-side của internal/utils/payroll.go (SplitHours + CalcSalary).
// Dùng để preview HC/OT/lương ngay khi nhập, KHỚP với cách backend tính.
// Quy ước: khung HC [workStartH, workEndH], nghỉ trưa 12:00-13:00 không tính lương,
// giờ ngoài khung HC = OT. Ca qua nửa đêm: clock_out <= clock_in (hoặc "24:00") → +1 ngày.

const LUNCH_START_MIN = 12 * 60;
const LUNCH_END_MIN = 13 * 60;

export interface HoursSplit {
  regular: number;
  ot: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function overlapHours(s: number, e: number, ws: number, we: number): number {
  const os = Math.max(s, ws);
  const oe = Math.min(e, we);
  return oe > os ? (oe - os) / 60 : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Tách số giờ HC (regular) và OT cho 1 ca, mirror utils.SplitHours. */
export function splitHours(clockIn: string, clockOut: string, workStartH: number, workEndH: number): HoursSplit {
  const start = toMinutes(clockIn);
  let end = clockOut === "24:00" ? 1440 : toMinutes(clockOut);
  if (end <= start) end += 1440; // qua nửa đêm

  const total = (end - start) / 60;
  if (total <= 0) return { regular: 0, ot: 0 };
  if (workEndH <= workStartH) return { regular: 0, ot: round2(total) };

  let regular = 0;
  let unpaid = 0;
  const firstDay = Math.floor(start / 1440);
  for (let day = firstDay; day * 1440 < end; day++) {
    const base = day * 1440;
    const ws = base + workStartH * 60;
    const we = base + workEndH * 60;
    regular += overlapHours(start, end, ws, we);

    const unpaidStart = Math.max(ws, base + LUNCH_START_MIN);
    const unpaidEnd = Math.min(we, base + LUNCH_END_MIN);
    if (unpaidEnd > unpaidStart) {
      const lunch = overlapHours(start, end, unpaidStart, unpaidEnd);
      regular -= lunch;
      unpaid += lunch;
    }
  }

  let ot = total - regular - unpaid;
  if (ot < 0) ot = 0;
  return { regular: round2(regular), ot: round2(ot) };
}

/** Lương = HC*rate + OT*rate*hệ số, mirror utils.CalcSalary. */
export function calcSalary(regularHours: number, otHours: number, hourlyRate: number, otMultiplier: number): number {
  return round2(regularHours * hourlyRate + otHours * hourlyRate * otMultiplier);
}

/** Khoảng nghỉ giữa 2 ca (phút) — để cảnh báo / hiển thị. */
export function isOvernight(clockIn: string, clockOut: string): boolean {
  const start = toMinutes(clockIn);
  const end = clockOut === "24:00" ? 1440 : toMinutes(clockOut);
  return end <= start;
}
