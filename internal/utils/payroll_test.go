package utils

import (
	"testing"
	"time"
)

func TestSplitHoursSubtractsLunchBreak(t *testing.T) {
	day := time.Date(2026, 5, 28, 0, 0, 0, 0, time.Local)
	in := time.Date(day.Year(), day.Month(), day.Day(), 9, 0, 0, 0, time.Local)
	out := time.Date(day.Year(), day.Month(), day.Day(), 18, 0, 0, 0, time.Local)

	regular, ot := SplitHours(in, out, 9, 18)

	if regular != 8 {
		t.Fatalf("regular hours = %v, want 8", regular)
	}
	if ot != 0 {
		t.Fatalf("ot hours = %v, want 0", ot)
	}
}

func TestSplitHoursHandlesSeparatedOvertimeShift(t *testing.T) {
	in := time.Date(2026, 5, 28, 21, 0, 0, 0, time.Local)
	out := time.Date(2026, 5, 29, 0, 0, 0, 0, time.Local)

	regular, ot := SplitHours(in, out, 9, 18)

	if regular != 0 {
		t.Fatalf("regular hours = %v, want 0", regular)
	}
	if ot != 3 {
		t.Fatalf("ot hours = %v, want 3", ot)
	}
}

func TestSplitHoursOnlySubtractsWorkedLunchOverlap(t *testing.T) {
	firstIn := time.Date(2026, 5, 28, 9, 0, 0, 0, time.Local)
	firstOut := time.Date(2026, 5, 28, 12, 0, 0, 0, time.Local)
	secondIn := time.Date(2026, 5, 28, 13, 0, 0, 0, time.Local)
	secondOut := time.Date(2026, 5, 28, 18, 0, 0, 0, time.Local)

	regularAM, otAM := SplitHours(firstIn, firstOut, 9, 18)
	regularPM, otPM := SplitHours(secondIn, secondOut, 9, 18)

	if regularAM+regularPM != 8 {
		t.Fatalf("combined regular hours = %v, want 8", regularAM+regularPM)
	}
	if otAM+otPM != 0 {
		t.Fatalf("combined ot hours = %v, want 0", otAM+otPM)
	}
}
