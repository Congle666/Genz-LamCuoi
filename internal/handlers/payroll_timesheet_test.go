package handlers

import (
	"testing"
	"time"
)

func TestNormalizeClockOutTreatsMidnightAsNextDay(t *testing.T) {
	workDate, err := parseWorkDate("2026-05-28")
	if err != nil {
		t.Fatal(err)
	}

	clockIn, err := parseClockTime(workDate, "21:00")
	if err != nil {
		t.Fatal(err)
	}
	clockOut, err := parseClockTime(workDate, "00:00")
	if err != nil {
		t.Fatal(err)
	}

	clockOut = normalizeClockOut(clockIn, clockOut, "00:00")

	if got := clockOut.Sub(clockIn); got != 3*time.Hour {
		t.Fatalf("duration = %s, want 3h", got)
	}
}

func TestParseClockTimeAcceptsTwentyFourHundred(t *testing.T) {
	workDate, err := parseWorkDate("2026-05-28")
	if err != nil {
		t.Fatal(err)
	}

	clockOut, err := parseClockTime(workDate, "24:00")
	if err != nil {
		t.Fatal(err)
	}

	if clockOut.Day() != 29 || clockOut.Hour() != 0 || clockOut.Minute() != 0 {
		t.Fatalf("clockOut = %s, want next day midnight", clockOut)
	}
}
