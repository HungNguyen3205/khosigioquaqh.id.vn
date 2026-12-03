#!/usr/bin/env bash
# ============================================================
#  Kho Sỉ Giỏ Quà Đà Nẵng — deploy 1 lệnh
#
#  Dùng:   bash deploy.sh            (tự chọn Docker, không có thì PM2)
#          bash deploy.sh docker     (ép dùng Docker)
#          bash deploy.sh pm2        (ép dùng Node.js + PM2)
#
#  Lần đầu: hỏi mật khẩu admin + tên miền, tạo .env, build, chạy,
#           có tên miền thì cài Nginx + HTTPS (Let's Encrypt).
#  Lần sau: chép đè mã nguồn mới rồi chạy lại đúng lệnh này để cập nhật.
#  Dữ liệu trong data/ và cấu hình .env luôn được giữ nguyên.
# ============================================================
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
APP_DIR="$(pwd)"
APP_NAME="kho-si-gio-qua"

# ---------- tiện ích ----------
if [ -t 1 ]; then R=$'\e[31m'; G=$'\e[32m'; Y=$'\e[33m'; B=$'\e[36m'; N=$'\e[0m'; else R= G= Y= B= N=; fi
step() { echo; echo "${B}==> $*${N}"; }
ok()   { echo "${G}✓ $*${N}"; }
warn() { echo "${Y}! $*${N}"; }
die()  { echo "${R}✗ $*${N}" >&2; exit 1; }
has()  { command -v "$1" >/dev/null 2>&1; }
TTY=0; [ -t 0 ] && TTY=1
ask()  { # ask "Câu hỏi" "mặc định" -> REPLY
  local def="${2:-}"
  if [ "$TTY" = 1 ]; then read -r -p "$1${def:+ [$def]}: " REPLY || true; fi
  REPLY="${REPLY:-$def}"
}
confirm() { # confirm "Câu hỏi" -> 0 nếu đồng ý (mặc định: có)
  [ "$TTY" = 1 ] || return 0
  local a; read -r -p "$1 [Y/n]: " a || true
  [[ ! "$a" =~ ^[nNkK] ]]
}

SUDO=""
if [ "$(id -u)" -ne 0 ]; then has sudo && SUDO="sudo"; fi
need_root() { [ "$(id -u)" -eq 0 ] || [ -n "$SUDO" ] || die "Cần quyền root/sudo để $1"; }

# đọc / ghi 1 biến trong .env (giữ nguyên các dòng khác)
env_get() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^['\"](.*)['\"]$/\1/" || true; }
env_set() {
  local key="$1" val="$2" tmp; tmp="$(mktemp)"
  KEY="$key" VAL="$val" awk '
    BEGIN { k = ENVIRON["KEY"]; line = k "='\''" ENVIRON["VAL"] "'\''" }
    $0 ~ "^#? *" k "=" { if (!done) print line; done = 1; next }
    { print }
    END { if (!done) print line }
  ' .env > "$tmp" && cat "$tmp" > .env && rm -f "$tmp"
}
env_del() { local tmp; tmp="$(mktemp)"; grep -vE "^$1=" .env > "$tmp" || true; cat "$tmp" > .env; rm -f "$tmp"; }
rand_hex() { if has openssl; then openssl rand -hex "$1"; else head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; fi; }

MODE="${1:-auto}"
case "$MODE" in auto|docker|pm2) ;; -h|--help) sed -n '2,13p' "$0"; exit 0 ;; *) die "Không hiểu '$MODE'. Dùng: bash deploy.sh [docker|pm2]" ;; esac

[ -f package.json ] && [ -f .env.example ] || die "Chạy script trong thư mục dự án (nơi có package.json)."

# ============================================================
# 1. Cấu hình .env
# ============================================================
step "Cấu hình (.env)"
if [ ! -f .env ]; then
  cp .env.example .env
  chmod 600 .env

  pass=""
  if [ "$TTY" = 1 ]; then
    while :; do
      read -r -s -p "Đặt mật khẩu vào trang /admin (ít nhất 6 ký tự): " pass; echo
      [ ${#pass} -ge 6 ] || { warn "Quá ngắn, nhập lại."; continue; }
      [[ "$pass" != *"'"* ]] || { warn "Không dùng dấu nháy đơn ('), nhập lại."; continue; }
      read -r -s -p "Nhập lại mật khẩu: " pass2; echo
      [ "$pass" = "$pass2" ] && break || warn "Hai lần không khớp, nhập lại."
    done
  else
    pass="$(rand_hex 6)"
    warn "Không có bàn phím để hỏi → mật khẩu admin tự tạo: $pass"
  fi
  env_set ADMIN_PASSWORD "$pass"
  env_set SESSION_SECRET "$(rand_hex 32)"

  echo
  echo "Có tên miền trỏ về server này không? (VD: giomqua.vn — đã trỏ bản ghi A về IP server)"
  ask "Nhập tên miền, bỏ trống nếu chỉ dùng http://IP" ""
  domain="$(echo "$REPLY" | sed -E 's#^https?://##; s#/.*$##' | tr 'A-Z' 'a-z')"
  if [ -n "$domain" ]; then
    env_set DOMAIN "$domain"
    ask "Email nhận thông báo hết hạn chứng chỉ HTTPS (bỏ trống được)" ""
    [ -n "$REPLY" ] && env_set CERT_EMAIL "$REPLY"
    env_set HOSTNAME "127.0.0.1"   # chỉ cho Nginx truy cập app
  fi
  env_set INSECURE_COOKIE "1"       # tạm thời; bỏ đi khi đã có HTTPS

  echo
  ask "Khoá Anthropic cho chatbot Thần Tài (bỏ trống = bot trả lời theo quy tắc, miễn phí)" ""
  [ -n "$REPLY" ] && env_set ANTHROPIC_API_KEY "$REPLY"
  ok "Đã tạo .env"
else
  [ "$(env_get ADMIN_PASSWORD)" != "doi-mat-khau-nay" ] || die "Hãy đổi ADMIN_PASSWORD trong .env (đang là mật khẩu mẫu)."
  [ "$(env_get SESSION_SECRET)" != "chuoi-ngau-nhien-dai" ] || env_set SESSION_SECRET "$(rand_hex 32)"
  ok "Dùng .env có sẵn"
fi
DOMAIN="$(env_get DOMAIN)"
PORT="$(env_get PORT)"; PORT="${PORT:-3000}"
mkdir -p data

# ============================================================
# 2. Chọn cách chạy
# ============================================================
DOCKER=""
docker_ok() {
  if has docker && docker compose version >/dev/null 2>&1; then
    if docker info >/dev/null 2>&1; then DOCKER="docker"; else DOCKER="$SUDO docker"; fi
    return 0
  fi
  return 1
}
node_major() { has node && node -p 'process.versions.node.split(".")[0]' || echo 0; }

if [ "$MODE" = auto ]; then
  if docker_ok; then MODE=docker
  elif [ "$(node_major)" -ge 22 ]; then MODE=pm2
  else
    warn "Server chưa có Docker hay Node.js 22+."
    if confirm "Cài Docker ngay (khuyên dùng)?"; then MODE=docker; else MODE=pm2; fi
  fi
fi

# ============================================================
# 3a. Chạy bằng Docker
# ============================================================
deploy_docker() {
  if ! docker_ok; then
    step "Cài Docker"
    need_root "cài Docker"
    has curl || { $SUDO apt-get update -y && $SUDO apt-get install -y curl; }
    curl -fsSL https://get.docker.com | $SUDO sh
    $SUDO systemctl enable --now docker 2>/dev/null || true
    docker_ok || die "Cài Docker chưa thành công."
  fi
  step "Build & chạy bằng Docker (lần đầu mất vài phút)"
  # dừng bản PM2 cũ nếu có để khỏi tranh cổng
  has pm2 && pm2 describe "$APP_NAME" >/dev/null 2>&1 && { pm2 delete "$APP_NAME" && pm2 save; } || true
  $DOCKER compose up -d --build
  $DOCKER image prune -f >/dev/null 2>&1 || true
  ok "Container $APP_NAME đang chạy"
}
restart_app_docker() { $DOCKER compose up -d --force-recreate >/dev/null; }

# ============================================================
# 3b. Chạy bằng Node.js + PM2
# ============================================================
deploy_pm2() {
  if [ "$(node_major)" -lt 22 ]; then
    step "Cài Node.js 24"
    need_root "cài Node.js"
    has apt-get || die "Tự cài Node.js 24 rồi chạy lại (chỉ hỗ trợ tự cài trên Ubuntu/Debian)."
    has curl || { $SUDO apt-get update -y && $SUDO apt-get install -y curl; }
    curl -fsSL https://deb.nodesource.com/setup_24.x | $SUDO -E bash -
    $SUDO apt-get install -y nodejs
  fi
  ok "Node.js $(node -v)"

  step "Cài thư viện (npm ci)"
  npm ci --no-audit --no-fund

  step "Build"
  npm run build

  if ! has pm2; then
    step "Cài PM2"
    npm i -g pm2 2>/dev/null || $SUDO npm i -g pm2
  fi

  step "Chạy bằng PM2"
  pm2 startOrRestart ecosystem.config.cjs --update-env
  pm2 save
  # tự chạy lại khi server khởi động lại
  if ! systemctl is-enabled "pm2-$(whoami)" >/dev/null 2>&1; then
    $SUDO env PATH="$PATH:$(dirname "$(command -v node)")" "$(command -v pm2)" startup systemd -u "$(whoami)" --hp "$HOME" >/dev/null \
      && ok "Đã bật tự khởi động cùng server" \
      || warn "Chưa bật được tự khởi động — chạy 'pm2 startup' và làm theo hướng dẫn."
  fi
  ok "PM2: $APP_NAME đang chạy"
}
restart_app_pm2() { pm2 restart "$APP_NAME" --update-env >/dev/null && pm2 save >/dev/null; }

restart_app() { if [ "$MODE" = docker ]; then restart_app_docker; else restart_app_pm2; fi; }

if [ "$MODE" = docker ]; then deploy_docker; else deploy_pm2; fi

# ============================================================
# 4. Chờ app sẵn sàng
# ============================================================
wait_up() {
  for _ in $(seq 1 60); do
    curl -fs -o /dev/null "http://127.0.0.1:$PORT/" && return 0
    sleep 2
  done
  return 1
}
step "Kiểm tra app"
has curl || { $SUDO apt-get install -y curl >/dev/null 2>&1 || true; }
if wait_up; then ok "App trả lời ở cổng $PORT"
else
  warn "App chưa trả lời sau 2 phút. Xem log:"
  if [ "$MODE" = docker ]; then $DOCKER compose logs --tail 40; else pm2 logs "$APP_NAME" --lines 40 --nostream; fi
  exit 1
fi

# ============================================================
# 5. Tên miền: Nginx + HTTPS
# ============================================================
HTTPS=0
if [ -n "$DOMAIN" ]; then
  step "Nginx cho $DOMAIN"
  need_root "cài Nginx"
  if ! has nginx; then
    has apt-get || die "Tự cài Nginx rồi chạy lại (chỉ hỗ trợ tự cài trên Ubuntu/Debian)."
    $SUDO apt-get update -y && $SUDO apt-get install -y nginx
  fi
  conf="/etc/nginx/sites-available/$APP_NAME"
  if [ ! -f "$conf" ]; then
    $SUDO tee "$conf" >/dev/null <<NGINX
server {
    listen 80;
    server_name $DOMAIN;
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
NGINX
    $SUDO ln -sf "$conf" "/etc/nginx/sites-enabled/$APP_NAME"
  fi
  $SUDO nginx -t >/dev/null 2>&1 || die "Cấu hình Nginx lỗi — chạy 'sudo nginx -t' để xem."
  $SUDO systemctl enable --now nginx >/dev/null 2>&1 || true
  $SUDO systemctl reload nginx
  if has ufw && $SUDO ufw status 2>/dev/null | grep -q "Status: active"; then
    $SUDO ufw allow 'Nginx Full' >/dev/null || true
  fi
  ok "Nginx đã trỏ $DOMAIN → app"

  step "Chứng chỉ HTTPS (Let's Encrypt)"
  if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    HTTPS=1; ok "Đã có chứng chỉ cho $DOMAIN"
  else
    has certbot || $SUDO apt-get install -y certbot python3-certbot-nginx
    email="$(env_get CERT_EMAIL)"
    if [ -n "$email" ]; then mail_opt=(-m "$email"); else mail_opt=(--register-unsafely-without-email); fi
    if $SUDO certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect "${mail_opt[@]}"; then
      HTTPS=1; ok "Đã bật HTTPS cho $DOMAIN"
    else
      warn "Chưa lấy được chứng chỉ. Kiểm tra tên miền đã trỏ về IP server và mở cổng 80/443, rồi chạy lại script."
    fi
  fi
fi

# Cookie đăng nhập: chỉ bắt buộc HTTPS khi đã có HTTPS thật
if [ "$HTTPS" = 1 ] && [ -n "$(env_get INSECURE_COOKIE)" ]; then
  env_del INSECURE_COOKIE; restart_app; wait_up || true
elif [ "$HTTPS" = 0 ] && [ -z "$(env_get INSECURE_COOKIE)" ]; then
  env_set INSECURE_COOKIE "1"; restart_app; wait_up || true
fi

# ============================================================
# 6. Xong
# ============================================================
ip="$(curl -fs4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')"
if [ "$HTTPS" = 1 ]; then url="https://$DOMAIN"
elif [ -n "$DOMAIN" ]; then url="http://$DOMAIN"
else url="http://${ip:-IP-server}:$PORT"; fi

echo
echo "${G}============================================${N}"
echo "${G}  ĐÃ DEPLOY XONG (${MODE})${N}"
echo "${G}============================================${N}"
echo "  Trang khách : $url"
echo "  Trang admin : $url/admin"
echo "  Dữ liệu     : $APP_DIR/data   (nhớ sao lưu)"
if [ "$MODE" = docker ]; then
  echo "  Xem log     : docker compose logs -f"
else
  echo "  Xem log     : pm2 logs $APP_NAME"
fi
echo "  Cập nhật    : chép đè mã mới, rồi chạy lại: bash deploy.sh"
[ -z "$DOMAIN" ] && echo "  ${Y}Mở cổng $PORT trên tường lửa/nhà cung cấp VPS nếu chưa vào được.${N}"
echo
