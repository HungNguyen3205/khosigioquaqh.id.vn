#!/usr/bin/env bash
# ============================================================
#  Kho Sỉ Giỏ Quà — deploy lên hosting cPanel (AZDIGI) bằng 1 lệnh
#
#  Mở cPanel → Terminal, dán:
#    bash <(curl -fsSL https://raw.githubusercontent.com/HungNguyen3205/khosigioquaqh.id.vn/main/deploy-cpanel.sh)
#
#  Hoặc bằng git (script này có sẵn trong nhánh release):
#    git clone -b release https://github.com/HungNguyen3205/khosigioquaqh.id.vn.git ~/khosigioquaqh
#    cd ~/khosigioquaqh && bash deploy-cpanel.sh
#  Cập nhật bằng git:  cd ~/khosigioquaqh && git pull && touch tmp/restart.txt
#
#  Lần đầu: tải code, tạo cơ sở dữ liệu MySQL + user, tạo .env, tạo Node.js App, khởi động.
#  Lần sau: chạy lại đúng lệnh trên để cập nhật bản mới nhất (dữ liệu & .env giữ nguyên).
#
#  Đổi mặc định (nếu cần): DOMAIN=... APP_ROOT=... bash <(curl ...)
# ============================================================
set -euo pipefail

REPO="${REPO:-https://github.com/HungNguyen3205/khosigioquaqh.id.vn.git}"
BRANCH="${BRANCH:-release}"
DOMAIN="${DOMAIN:-khosigioquaqh.id.vn}"
APP_ROOT="${APP_ROOT:-khosigioquaqh}"          # thư mục app, tính từ $HOME
APP_DIR="$HOME/$APP_ROOT"
MIN_NODE=20

# ---------- tiện ích ----------
if [ -t 1 ]; then R=$'\e[31m'; G=$'\e[32m'; Y=$'\e[33m'; B=$'\e[36m'; N=$'\e[0m'; else R= G= Y= B= N=; fi
step() { echo; echo "${B}==> $*${N}"; }
ok()   { echo "${G}✓ $*${N}"; }
warn() { echo "${Y}! $*${N}"; }
die()  { echo "${R}✗ $*${N}" >&2; exit 1; }
has()  { command -v "$1" >/dev/null 2>&1; }
TTY=0; [ -t 0 ] && TTY=1
rand() { od -An -tx1 -N "$(( $1 / 2 + 1 ))" /dev/urandom | tr -d ' \n' | cut -c1-"$1"; }
json_str() { grep -o "\"$1\" *: *\"[^\"]*\"" | head -1 | sed -E 's/.*: *"(.*)"/\1/'; }

env_get() { grep -E "^$1=" "$APP_DIR/.env" 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^['\"](.*)['\"]$/\1/" || true; }
env_set() {
  local f="$APP_DIR/.env" tmp; tmp="$(mktemp)"; touch "$f"
  KEY="$1" VAL="$2" awk '
    BEGIN { k = ENVIRON["KEY"]; line = k "='\''" ENVIRON["VAL"] "'\''" }
    $0 ~ "^#? *" k "=" { if (!done) print line; done = 1; next }
    { print }
    END { if (!done) print line }
  ' "$f" > "$tmp" && cat "$tmp" > "$f" && rm -f "$tmp"
}

has git  || die "Hosting chưa có git — liên hệ AZDIGI để bật."
has curl || die "Hosting chưa có curl."
CPUSER="$(whoami)"

# ============================================================
# 1. Tải / cập nhật code (nhánh release đã build sẵn bởi GitHub Actions)
# ============================================================
step "Tải code mới nhất ($BRANCH)"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch -q --depth 1 origin "$BRANCH"
  git -C "$APP_DIR" reset -q --hard FETCH_HEAD
elif [ -d "$APP_DIR" ] && [ -n "$(ls -A "$APP_DIR" 2>/dev/null | grep -vE '^(\.env|data|tmp|public|\.htaccess|app\.js|stderr\.log)$' || true)" ]; then
  die "Thư mục $APP_DIR đã có file khác. Đổi tên/xoá nó, hoặc chạy với APP_ROOT=ten-khac."
else
  tmpc="$(mktemp -d)"
  git clone -q --depth 1 -b "$BRANCH" "$REPO" "$tmpc" \
    || die "Không tải được nhánh '$BRANCH'. Kiểm tra GitHub → Actions đã build xong chưa."
  mkdir -p "$APP_DIR"
  cp -a "$tmpc/." "$APP_DIR/"
  rm -rf "$tmpc"
fi
ok "Code: $(git -C "$APP_DIR" log -1 --format='%s (%cr)')"
mkdir -p "$APP_DIR/data" "$APP_DIR/tmp"
chmod 700 "$APP_DIR/data"

# ============================================================
# 2. Cấu hình .env + cơ sở dữ liệu MySQL
# ============================================================
step "Cấu hình (.env)"
if [ ! -f "$APP_DIR/.env" ] || [ -z "$(env_get SESSION_SECRET)" ]; then
  touch "$APP_DIR/.env"; chmod 600 "$APP_DIR/.env"

  # --- mật khẩu admin ---
  if [ "$TTY" = 1 ]; then
    while :; do
      read -r -s -p "Đặt mật khẩu vào trang /admin (ít nhất 6 ký tự): " pass; echo
      [ ${#pass} -ge 6 ] || { warn "Quá ngắn."; continue; }
      [[ "$pass" != *"'"* ]] || { warn "Không dùng dấu nháy đơn (')."; continue; }
      read -r -s -p "Nhập lại: " pass2; echo
      [ "$pass" = "$pass2" ] && break || warn "Không khớp, nhập lại."
    done
  else
    pass="$(rand 12)"; warn "Mật khẩu admin tự tạo: $pass"
  fi
  env_set ADMIN_PASSWORD "$pass"
  env_set SESSION_SECRET "$(rand 64)"

  # --- MySQL ---
  db_ok=0
  if has uapi; then
    prefix="$(uapi --output=json Mysql get_restrictions 2>/dev/null | json_str prefix || true)"
    prefix="${prefix:-${CPUSER}_}"
    DB_NAME="${prefix}kho"; DB_USER="${prefix}kho"
    DB_PASS="Kq_$(rand 20)_Z9"
    echo "Tạo cơ sở dữ liệu ${DB_NAME} và user ${DB_USER}…"
    if uapi --output=json Mysql create_database name="$DB_NAME" | grep -q '"status" *: *1' \
      && uapi --output=json Mysql create_user name="$DB_USER" password="$DB_PASS" | grep -q '"status" *: *1' \
      && uapi --output=json Mysql set_privileges_on_database user="$DB_USER" database="$DB_NAME" privileges="ALL PRIVILEGES" | grep -q '"status" *: *1'; then
      db_ok=1; ok "Đã tạo MySQL: $DB_NAME"
    else
      warn "Không tự tạo được (có thể đã tồn tại từ lần trước)."
    fi
  fi
  if [ "$db_ok" = 0 ]; then
    [ "$TTY" = 1 ] || die "Cần nhập thông tin MySQL. Chạy lại trong Terminal của cPanel."
    echo "Vào cPanel → MySQL Databases, tạo database + user (gán ALL PRIVILEGES), rồi nhập vào đây:"
    read -r -p "  Tên database: " DB_NAME
    read -r -p "  User MySQL : " DB_USER
    read -r -s -p "  Mật khẩu   : " DB_PASS; echo
    [ -n "$DB_NAME" ] && [ -n "$DB_USER" ] || die "Thiếu thông tin MySQL."
  fi
  env_set DB_HOST "localhost"
  env_set DB_NAME "$DB_NAME"
  env_set DB_USER "$DB_USER"
  env_set DB_PASSWORD "$DB_PASS"

  if [ "$TTY" = 1 ]; then
    read -r -p "Khoá Anthropic cho chatbot (Enter để bỏ qua): " key || true
    [ -n "${key:-}" ] && env_set ANTHROPIC_API_KEY "$key"
  fi
  ok "Đã tạo $APP_DIR/.env"
else
  ok "Dùng .env có sẵn (DB: $(env_get DB_NAME))"
fi

# ============================================================
# 3. Node.js App (CloudLinux "Setup Node.js App")
# ============================================================
step "Node.js App"
has cloudlinux-selector || die "Hosting không có 'Setup Node.js App' (CloudLinux). Liên hệ AZDIGI."

apps_json="$(cloudlinux-selector get --json --interpreter nodejs 2>/dev/null || true)"
if echo "$apps_json" | grep -q "\"$APP_ROOT\""; then
  ok "App '$APP_ROOT' đã có"
else
  # chọn bản Node.js mới nhất có trên hosting
  ver=""
  for d in $(ls -d /opt/alt/alt-nodejs*/root/usr/bin/node 2>/dev/null | sort -V -r); do
    v="$(echo "$d" | sed -E 's#.*alt-nodejs([0-9]+)/.*#\1#')"
    [ "$v" -ge "$MIN_NODE" ] && { ver="$v"; break; }
  done
  [ -n "$ver" ] || die "Hosting chưa có Node.js $MIN_NODE+. Vào cPanel → Setup Node.js App xem các bản có sẵn."
  echo "Tạo app Node.js $ver cho https://$DOMAIN …"
  if ! cloudlinux-selector create --json --interpreter nodejs --version "$ver" \
      --app-root "$APP_ROOT" --domain "$DOMAIN" --app-uri / \
      --app-mode production --startup-file app.js; then
    cat <<MSG
${Y}Không tự tạo được app. Tạo tay: cPanel → Setup Node.js App → Create Application:
  Node.js version     : $ver (hoặc mới nhất)
  Application mode    : Production
  Application root    : $APP_ROOT
  Application URL     : $DOMAIN
  Startup file        : app.js
Bấm Create, rồi chạy lại lệnh deploy.${N}
MSG
    exit 1
  fi
  ok "Đã tạo app"
fi

# ============================================================
# 4. Khởi động lại & kiểm tra
# ============================================================
step "Khởi động lại"
cloudlinux-selector restart --json --interpreter nodejs --app-root "$APP_ROOT" >/dev/null 2>&1 || true
touch "$APP_DIR/tmp/restart.txt"

echo "Chờ web phản hồi (lần đầu có thể mất ~30 giây)…"
code=000
for _ in $(seq 1 30); do
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://$DOMAIN/api/catalog" || true)"
  [ "$code" = 200 ] && break
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "http://$DOMAIN/api/catalog" || true)"
  [ "$code" = 200 ] && break
  sleep 3
done

echo
if [ "$code" = 200 ]; then
  echo "${G}============================================${N}"
  echo "${G}  ĐÃ DEPLOY XONG${N}"
  echo "${G}============================================${N}"
else
  warn "Web chưa trả lời 200 (mã: $code). Xem lỗi:  tail -50 $APP_DIR/stderr.log"
  warn "Nếu báo lỗi kết nối MySQL: kiểm tra DB_* trong $APP_DIR/.env"
fi
echo "  Trang khách : https://$DOMAIN"
echo "  Trang admin : https://$DOMAIN/admin"
echo "  Cấu hình    : $APP_DIR/.env"
echo "  Ảnh tải lên : $APP_DIR/data/uploads"
echo "  Cập nhật    : chạy lại đúng lệnh deploy này"
echo
echo "  Chuyển dữ liệu cũ: trên máy cũ vào Admin → Cài đặt → Sao lưu JSON,"
echo "  rồi trên web mới vào Admin → Cài đặt → Khôi phục."
echo "  Chưa có HTTPS? cPanel → SSL/TLS Status → Run AutoSSL."
echo
