package utils

import (
	"math"
	"time"
)

const (
	lunchStartHour = 12
	lunchEndHour   = 13
)

// SplitHours chia số giờ làm việc thành giờ hành chính (regular) và giờ tăng ca (OT).
//
// Quy ước:
//   - workStartHour, workEndHour là khung giờ hành chính trong ngày, ví dụ 9 và 18.
//   - Nghỉ trưa 12:00-13:00 không được tính lương nếu ca làm chạm khung này.
//   - Giờ ngoài cửa sổ hành chính được tính là OT.
//   - Một ngày có thể có nhiều timesheet rời nhau; hàm này chỉ tính cho một ca.
func SplitHours(clockIn, clockOut time.Time, workStartHour, workEndHour int) (regular, ot float64) {
	if !clockOut.After(clockIn) {
		return 0, 0
	}

	total := clockOut.Sub(clockIn).Hours()
	unpaid := 0.0
	if workEndHour <= workStartHour {
		return 0, roundHours(total)
	}

	startDay := dayStart(clockIn)
	for day := startDay; day.Before(clockOut); day = day.AddDate(0, 0, 1) {
		workStart := time.Date(day.Year(), day.Month(), day.Day(), workStartHour, 0, 0, 0, clockIn.Location())
		workEnd := time.Date(day.Year(), day.Month(), day.Day(), workEndHour, 0, 0, 0, clockIn.Location())
		regular += overlapHours(clockIn, clockOut, workStart, workEnd)

		lunchStart := time.Date(day.Year(), day.Month(), day.Day(), lunchStartHour, 0, 0, 0, clockIn.Location())
		lunchEnd := time.Date(day.Year(), day.Month(), day.Day(), lunchEndHour, 0, 0, 0, clockIn.Location())
		unpaidStart := maxTime(workStart, lunchStart)
		unpaidEnd := minTime(workEnd, lunchEnd)
		if unpaidEnd.After(unpaidStart) {
			lunchOverlap := overlapHours(clockIn, clockOut, unpaidStart, unpaidEnd)
			regular -= lunchOverlap
			unpaid += lunchOverlap
		}
	}

	ot = total - regular - unpaid
	if ot < 0 {
		ot = 0
	}

	return roundHours(regular), roundHours(ot)
}

// CalcSalary = regular * rate + ot * rate * otMultiplier
func CalcSalary(regularHours, otHours, hourlyRate, otMultiplier float64) float64 {
	salary := regularHours*hourlyRate + otHours*hourlyRate*otMultiplier
	return math.Round(salary*100) / 100
}

func dayStart(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, t.Location())
}

func overlapHours(start, end, windowStart, windowEnd time.Time) float64 {
	overlapStart := maxTime(start, windowStart)
	overlapEnd := minTime(end, windowEnd)
	if !overlapEnd.After(overlapStart) {
		return 0
	}
	return overlapEnd.Sub(overlapStart).Hours()
}

func maxTime(a, b time.Time) time.Time {
	if a.After(b) {
		return a
	}
	return b
}

func minTime(a, b time.Time) time.Time {
	if a.Before(b) {
		return a
	}
	return b
}

func roundHours(v float64) float64 {
	return math.Round(v*100) / 100
}
