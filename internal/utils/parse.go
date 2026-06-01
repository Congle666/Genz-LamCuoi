package utils

import "strconv"

// ParseUint parses a string to uint and assigns to out via pointer.
// Returns (parsed uint, error).
func ParseUint(s string, out *uint) (uint, error) {
	v, err := strconv.ParseUint(s, 10, 64)
	if err != nil {
		return 0, err
	}
	*out = uint(v)
	return uint(v), nil
}
