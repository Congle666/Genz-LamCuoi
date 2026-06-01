#!/bin/bash
# Smoke test toàn bộ API endpoints.
# Output: PASS/FAIL cho từng case + summary.
# Yêu cầu: server chạy ở http://localhost:9090, DB genz_lamcuoi sạch.

export LC_ALL=C.UTF-8
set +e

BASE=http://localhost:9090
PASS=0
FAIL=0
FAILED_TESTS=""

# tok holds latest token
ADMIN_TOK=""
USER_TOK=""
USER2_TOK=""

check() {
  local name="$1"; local expected="$2"; local actual="$3"; local body="$4"
  if [ "$expected" = "$actual" ]; then
    echo "  PASS  [$actual] $name"
    PASS=$((PASS+1))
  else
    echo "  FAIL  expected=$expected got=$actual  $name"
    echo "        body: $body"
    FAIL=$((FAIL+1))
    FAILED_TESTS="$FAILED_TESTS\n  - $name (expected $expected, got $actual)"
  fi
}

req() {
  # req METHOD PATH [TOKEN] [JSON_BODY]
  local method="$1"; local path="$2"; local token="$3"; local body="$4"
  local auth=()
  [ -n "$token" ] && auth=(-H "Authorization: Bearer $token")
  if [ -n "$body" ]; then
    curl -s -o /tmp/body.txt -w "%{http_code}" -X "$method" "$BASE$path" \
      -H "Content-Type: application/json" "${auth[@]}" -d "$body"
  else
    curl -s -o /tmp/body.txt -w "%{http_code}" -X "$method" "$BASE$path" "${auth[@]}"
  fi
}

# Trích token từ /tmp/body.txt
extract_token() {
  sed -n 's/.*"token":"\([^"]*\)".*/\1/p' /tmp/body.txt
}

extract_id() {
  sed -n 's/.*"id":\([0-9]*\).*/\1/p' /tmp/body.txt | head -1
}

echo ""
echo "==================================================="
echo "  GenZ-LamCuoi — Full API Smoke Test"
echo "==================================================="
echo ""

# ----------- 1. HEALTH -----------
echo "[1] Health check"
code=$(req GET /api/health); check "GET /api/health" 200 "$code" "$(cat /tmp/body.txt)"

# ----------- 2. AUTH: REGISTER -----------
echo ""
echo "[2] Auth — Register"
code=$(req POST /api/auth/register "" '{"email":"admin@genz.vn","password":"admin1234","name":"Admin Boss","phone":"0901111111"}')
check "register admin" 201 "$code" "$(cat /tmp/body.txt)"
ADMIN_TOK=$(extract_token)

code=$(req POST /api/auth/register "" '{"email":"alice@genz.vn","password":"alice1234","name":"Alice Tran","phone":"0902222222","address":"Hanoi"}')
check "register alice (user)" 201 "$code" "$(cat /tmp/body.txt)"
USER_TOK=$(extract_token)

code=$(req POST /api/auth/register "" '{"email":"bob@genz.vn","password":"bob12345","name":"Bob Nguyen"}')
check "register bob (user)" 201 "$code" "$(cat /tmp/body.txt)"
USER2_TOK=$(extract_token)

code=$(req POST /api/auth/register "" '{"email":"alice@genz.vn","password":"x1234567","name":"Duplicate"}')
check "register duplicate email -> 409" 409 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/register "" '{"email":"not-email","password":"abcdef","name":"X"}')
check "register invalid email -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/register "" '{"email":"short@test.com","password":"abc","name":"X"}')
check "register password<6 -> 422" 422 "$code" "$(cat /tmp/body.txt)"

# Promote admin via SQL
"C:/xampp/mysql/bin/mysql.exe" -u root -e "USE genz_lamcuoi; UPDATE users SET role='admin' WHERE email='admin@genz.vn';" 2>/dev/null

# Re-login admin để token có role=admin
code=$(req POST /api/auth/login "" '{"email":"admin@genz.vn","password":"admin1234"}')
check "login admin after promote" 200 "$code" "$(cat /tmp/body.txt)"
ADMIN_TOK=$(extract_token)

# ----------- 3. AUTH: LOGIN -----------
echo ""
echo "[3] Auth — Login & Logout"
code=$(req POST /api/auth/login "" '{"email":"alice@genz.vn","password":"alice1234"}')
check "login alice OK" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/login "" '{"email":"alice@genz.vn","password":"WRONG"}')
check "login wrong password -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/login "" '{"email":"ghost@x.com","password":"any"}')
check "login non-existing -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/logout)
check "logout no token -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/logout "$USER_TOK")
check "logout with token -> 200" 200 "$code" "$(cat /tmp/body.txt)"

# ----------- 4. USERS -----------
echo ""
echo "[4] Users — Profile & Change Password"
code=$(req GET /api/users/profile)
check "profile no auth -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/users/profile "$USER_TOK")
check "alice get profile" 200 "$code" "$(cat /tmp/body.txt)"
ALICE_BODY=$(cat /tmp/body.txt)
echo "$ALICE_BODY" | grep -q '"password"' && check "alice profile NOT contains password" "leak" "ok" "" || check "alice profile no password leak" "ok" "ok" ""

code=$(req PUT /api/users/profile "$USER_TOK" '{"name":"Alice T. Updated","phone":"0908888888","address":"Saigon","email":"hacker@x.com","role":"admin"}')
check "alice update profile (try escalate)" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/users/profile "$USER_TOK")
NEW_BODY=$(cat /tmp/body.txt)
echo "$NEW_BODY" | grep -q 'hacker@x.com' && check "escalation: email NOT changed" "leaked" "blocked" "$NEW_BODY" || check "escalation: email NOT changed" "blocked" "blocked" ""
echo "$NEW_BODY" | grep -q '"role":"admin"' && check "escalation: role NOT changed" "leaked" "blocked" "$NEW_BODY" || check "escalation: role NOT changed" "blocked" "blocked" ""
echo "$NEW_BODY" | grep -q 'Saigon' && check "address WAS updated" "ok" "ok" "" || check "address WAS updated" "ok" "miss" ""

code=$(req PUT /api/users/change-password "$USER_TOK" '{"old_password":"WRONG","new_password":"newpass123"}')
check "change password wrong old -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req PUT /api/users/change-password "$USER_TOK" '{"old_password":"alice1234","new_password":"alice5678"}')
check "change password OK" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/login "" '{"email":"alice@genz.vn","password":"alice1234"}')
check "old password reject -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/auth/login "" '{"email":"alice@genz.vn","password":"alice5678"}')
check "new password login OK" 200 "$code" "$(cat /tmp/body.txt)"
USER_TOK=$(extract_token)

# ----------- 5. SERVICES (Admin CRUD + Public List) -----------
echo ""
echo "[5] Services CRUD"
code=$(req POST /api/services "$USER_TOK" '{"name":"X","price":100,"category":"x"}')
check "user POST service -> 403" 403 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/services "$ADMIN_TOK" '{"name":"Cong chao hoa hong","description":"Cong chao trang tri hoa tuoi","price":5000000,"category":"cong-chao","provider":"Hoa Tuoi Saigon","image_url":"https://example.com/cong.jpg"}')
check "admin create service 1" 201 "$code" "$(cat /tmp/body.txt)"
SID1=$(extract_id)

code=$(req POST /api/services "$ADMIN_TOK" '{"name":"Ban tiec co dien","description":"Trang tri sang trong","price":15000000,"category":"ban-tiec","provider":"Wedding Pro"}')
check "admin create service 2" 201 "$code" "$(cat /tmp/body.txt)"
SID2=$(extract_id)

code=$(req POST /api/services "$ADMIN_TOK" '{"name":"Phong khach toi gian","description":"Phong cach minimalism","price":3000000,"category":"phong-khach","provider":"Minimal Decor"}')
check "admin create service 3" 201 "$code" "$(cat /tmp/body.txt)"
SID3=$(extract_id)

code=$(req POST /api/services "$ADMIN_TOK" '{}')
check "admin create empty -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/services)
check "public list services" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/services/$SID1")
check "public get service detail" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/services/999)
check "get non-existing -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/services?category=cong-chao")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total":1' && check "filter category=cong-chao -> 1 result" "ok" "ok" "" || check "filter category=cong-chao -> 1 result" "ok" "fail" "$RESP"

code=$(req GET "/api/services?min_price=4000000&max_price=10000000")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total":1' && check "price range 4M-10M -> 1 result" "ok" "ok" "" || check "price range 4M-10M -> 1 result" "ok" "fail" "$RESP"

code=$(req GET "/api/services?sort=price_asc")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"price":3000000.*"price":5000000.*"price":15000000' && check "sort price_asc order correct" "ok" "ok" "" || check "sort price_asc order correct" "ok" "fail" "$RESP"

code=$(req GET "/api/services?q=hoa")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total":1' && check "search q=hoa -> 1 result" "ok" "ok" "" || check "search q=hoa" "ok" "fail" "$RESP"

code=$(req GET "/api/services?page=1&limit=2")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total":3' && check "pagination meta total=3" "ok" "ok" "" || check "pagination meta" "ok" "fail" "$RESP"
echo "$RESP" | grep -q '"total_pages":2' && check "pagination total_pages=2" "ok" "ok" "" || check "pagination total_pages" "ok" "fail" "$RESP"

code=$(req GET "/api/services?page=0")
check "page=0 -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req PUT "/api/services/$SID3" "$ADMIN_TOK" '{"name":"Phong khach (UPDATED)","price":3500000,"category":"phong-khach"}')
check "admin update service" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req PUT "/api/services/$SID3" "$USER_TOK" '{"name":"X","price":1,"category":"x"}')
check "user PUT service -> 403" 403 "$code" "$(cat /tmp/body.txt)"

# ----------- 6. PROJECTS -----------
echo ""
echo "[6] Projects + ProjectServices"
code=$(req POST /api/projects "$USER_TOK" '{"project_name":"Dam cuoi Alice","wedding_date":"2027-01-15T10:00:00Z","location":"Hanoi","budget":50000000}')
check "alice create project" 201 "$code" "$(cat /tmp/body.txt)"
PID_A=$(extract_id)

code=$(req POST /api/projects "$USER2_TOK" '{"project_name":"Dam cuoi Bob","location":"Saigon","budget":80000000}')
check "bob create project" 201 "$code" "$(cat /tmp/body.txt)"
PID_B=$(extract_id)

code=$(req POST /api/projects "$USER_TOK" '{"project_name":"A","status":"invalid-status"}')
check "create with invalid status -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/projects "$USER_TOK")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total":1' && check "alice list shows only her project (total=1)" "ok" "ok" "" || check "alice list scope" "ok" "fail" "$RESP"

code=$(req GET "/api/projects/$PID_A" "$USER_TOK")
check "alice get own project" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/projects/$PID_A" "$USER2_TOK")
check "bob get alice's project -> 404 (not 403!)" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req PUT "/api/projects/$PID_A" "$USER2_TOK" '{"project_name":"Hijacked!"}')
check "bob update alice's project -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req DELETE "/api/projects/$PID_A" "$USER2_TOK")
check "bob delete alice's project -> 404" 404 "$code" "$(cat /tmp/body.txt)"

# Alice add services to her project
code=$(req POST "/api/projects/$PID_A/services" "$USER_TOK" "{\"service_id\":$SID1,\"quantity\":2}")
check "alice add SID1 qty=2 (total 10M)" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/projects/$PID_A/services" "$USER_TOK" "{\"service_id\":$SID2,\"quantity\":1}")
check "alice add SID2 qty=1 (total 15M)" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/projects/$PID_A/services" "$USER_TOK" '{"service_id":999,"quantity":1}')
check "add non-existing service -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/projects/$PID_A/services" "$USER_TOK" '{"service_id":1,"quantity":0}')
check "add qty=0 -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/projects/$PID_A" "$USER_TOK")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total_cost":25000000' && check "total_cost = 25M (2*5M + 1*15M)" "ok" "ok" "" || check "total_cost calc" "25M" "wrong" "$RESP"

code=$(req PUT "/api/projects/$PID_A" "$USER_TOK" '{"project_name":"Dam cuoi Alice & Long","budget":60000000,"status":"confirmed"}')
check "alice update own project" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req DELETE "/api/projects/$PID_A/services/$SID2" "$USER_TOK")
check "remove SID2 from project" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/projects/$PID_A" "$USER_TOK")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"total_cost":10000000' && check "total_cost recomputed = 10M" "ok" "ok" "" || check "total_cost recompute" "10M" "wrong" "$RESP"

# ----------- 7. FAVORITES -----------
echo ""
echo "[7] Favorites"
code=$(req POST "/api/favorites/$SID1" "$USER_TOK")
check "alice favorite SID1" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/favorites/$SID1" "$USER_TOK")
check "alice favorite SID1 AGAIN (idempotent)" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/favorites/$SID1" "$USER_TOK")
check "alice favorite SID1 3rd time (idempotent)" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/favorites/$SID2" "$USER_TOK")
check "alice favorite SID2" 201 "$code" "$(cat /tmp/body.txt)"

# Verify DB only has 2 rows for alice
COUNT=$("C:/xampp/mysql/bin/mysql.exe" -u root -sNe "USE genz_lamcuoi; SELECT COUNT(*) FROM favorites WHERE user_id=(SELECT id FROM users WHERE email='alice@genz.vn');" 2>/dev/null)
[ "$COUNT" = "2" ] && check "DB has exactly 2 favorite rows for alice" "2" "$COUNT" "" || check "DB favorite count" "2" "$COUNT" ""

code=$(req POST /api/favorites/999 "$USER_TOK")
check "favorite non-existing service -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/favorites "$USER_TOK")
check "alice list favorites" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/favorites "$USER2_TOK")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"data":\[\]' && check "bob list favorites (empty)" "ok" "ok" "" || check "bob list empty" "ok" "fail" "$RESP"

code=$(req DELETE "/api/favorites/$SID1" "$USER_TOK")
check "alice remove favorite SID1" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req DELETE "/api/favorites/$SID1" "$USER_TOK")
check "remove again -> 404" 404 "$code" "$(cat /tmp/body.txt)"

# ----------- 8. REVIEWS -----------
echo ""
echo "[8] Reviews"
code=$(req POST "/api/services/$SID1/reviews" "$USER_TOK" '{"rating":5,"comment":"Trang tri tuyet voi!"}')
check "alice review SID1 rating=5" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/services/$SID1/reviews" "$USER_TOK" '{"rating":3,"comment":"Doi cam nhan: kha hon trung binh"}')
check "alice update review (upsert) rating=3" 201 "$code" "$(cat /tmp/body.txt)"

# Verify DB only has 1 review row for alice on SID1
COUNT=$("C:/xampp/mysql/bin/mysql.exe" -u root -sNe "USE genz_lamcuoi; SELECT COUNT(*) FROM reviews WHERE service_id=$SID1 AND user_id=(SELECT id FROM users WHERE email='alice@genz.vn');" 2>/dev/null)
[ "$COUNT" = "1" ] && check "DB has 1 review row (upsert, not duplicate)" "1" "$COUNT" "" || check "DB review unique" "1" "$COUNT" ""

code=$(req POST "/api/services/$SID1/reviews" "$USER2_TOK" '{"rating":4,"comment":"Tot, gia hop ly"}')
check "bob review SID1 rating=4" 201 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/services/$SID1/reviews" "$USER_TOK" '{"rating":6}')
check "review rating=6 -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/services/$SID1/reviews" "$USER_TOK" '{"rating":0}')
check "review rating=0 -> 422" 422 "$code" "$(cat /tmp/body.txt)"

code=$(req POST /api/services/999/reviews "$USER_TOK" '{"rating":5}')
check "review non-existing service -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req POST "/api/services/$SID1/reviews" "" '{"rating":5}')
check "review without auth -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/services/$SID1/reviews")
check "list reviews public (no auth)" 200 "$code" "$(cat /tmp/body.txt)"
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -q '"password"' && check "review list no password leak" "leak" "ok" "$RESP" || check "review list no password leak" "ok" "ok" ""
echo "$RESP" | grep -q 'alice@genz.vn' && check "review list no email leak" "leak" "ok" "$RESP" || check "review list no email leak" "ok" "ok" ""
echo "$RESP" | grep -q '"user_name"' && check "review list has user_name" "ok" "ok" "" || check "review list has user_name" "ok" "fail" "$RESP"

code=$(req GET "/api/services/$SID1/reviews?sort=highest")
RESP=$(cat /tmp/body.txt)
# Bob rating=4 nên đến trước, Alice rating=3 sau
echo "$RESP" | grep -oE '"rating":[0-9]' | head -1 | grep -q '"rating":4' && check "sort=highest: rating 4 first" "ok" "ok" "" || check "sort=highest order" "ok" "fail" "$RESP"

code=$(req GET "/api/services/$SID1/reviews?sort=lowest")
RESP=$(cat /tmp/body.txt)
echo "$RESP" | grep -oE '"rating":[0-9]' | head -1 | grep -q '"rating":3' && check "sort=lowest: rating 3 first" "ok" "ok" "" || check "sort=lowest order" "ok" "fail" "$RESP"

code=$(req GET "/api/services/$SID1/reviews?sort=invalid")
check "invalid sort -> 422" 422 "$code" "$(cat /tmp/body.txt)"

# ----------- 9. SERVICES DELETE -----------
echo ""
echo "[9] Services delete (cleanup admin)"
code=$(req DELETE "/api/services/$SID3" "$ADMIN_TOK")
check "admin delete service 3" 200 "$code" "$(cat /tmp/body.txt)"

code=$(req GET "/api/services/$SID3")
check "deleted service -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req DELETE /api/services/999 "$ADMIN_TOK")
check "delete non-existing -> 404" 404 "$code" "$(cat /tmp/body.txt)"

code=$(req DELETE "/api/services/$SID1" "$USER_TOK")
check "user DELETE service -> 403" 403 "$code" "$(cat /tmp/body.txt)"

# ----------- 10. INVALID JWT -----------
echo ""
echo "[10] JWT edge cases"
code=$(req GET /api/users/profile "invalid.jwt.token")
check "garbage token -> 401" 401 "$code" "$(cat /tmp/body.txt)"

code=$(req GET /api/users/profile "Bearer-no-space")
check "malformed header -> 401" 401 "$code" "$(cat /tmp/body.txt)"

# ----------- SUMMARY -----------
echo ""
echo "==================================================="
echo "  RESULT: $PASS passed / $FAIL failed"
echo "==================================================="
if [ $FAIL -gt 0 ]; then
  echo ""
  echo "Failed tests:"
  echo -e "$FAILED_TESTS"
fi
exit $FAIL
