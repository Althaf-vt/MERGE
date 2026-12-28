#!/usr/bin/env bash
set -euo pipefail

# Idempotent Ubuntu EC2 bootstrap for MERGE Backend (1 GB Free Tier):
# - 2 GB swapfile + conservative swappiness
# - Docker Engine + Docker Compose v2 plugin
# - Doppler CLI (secrets injected via DOPPLER_TOKEN at runtime)
# - UFW firewall (SSH 22, HTTP 80, HTTPS 443 TCP/UDP)

if [[ "${EUID}" -ne 0 ]]; then
  echo "Error: run this script as root (e.g. sudo bash backend/scripts/ec2-bootstrap.sh)." >&2
  exit 1
fi

TARGET_USER="${SUDO_USER:-ubuntu}"
SWAP_FILE="/swapfile"
SWAP_SYSCTL_CONF="/etc/sysctl.d/99-merge-swap.conf"

echo "[1/5] Configuring 2 GB swapfile..."
if ! swapon --show | grep -q "^${SWAP_FILE} "; then
  if [[ ! -f "${SWAP_FILE}" ]]; then
    fallocate -l 2G "${SWAP_FILE}" || dd if=/dev/zero of="${SWAP_FILE}" bs=1M count=2048 status=progress
  fi
  chmod 600 "${SWAP_FILE}"
  mkswap "${SWAP_FILE}"
  swapon "${SWAP_FILE}"
fi

if ! grep -q "^${SWAP_FILE} " /etc/fstab; then
  echo "${SWAP_FILE} none swap sw 0 0" >> /etc/fstab
fi

cat <<'EOF' > "${SWAP_SYSCTL_CONF}"
vm.swappiness=10
vm.vfs_cache_pressure=50
EOF
sysctl -p "${SWAP_SYSCTL_CONF}" >/dev/null

echo "[2/5] Installing base packages..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg ufw

echo "[3/5] Installing Docker Engine & Compose plugin..."
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  # shellcheck source=/dev/null
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable --now docker
fi

if id "${TARGET_USER}" >/dev/null 2>&1; then
  if ! id -nG "${TARGET_USER}" | grep -qw docker; then
    usermod -aG docker "${TARGET_USER}"
  fi
fi

echo "[4/5] Installing Doppler CLI..."
if ! command -v doppler >/dev/null 2>&1; then
  curl -sLf --retry 3 --tlsv1.2 --proto "=https" \
    https://packages.doppler.com/public/cli/gpg.DE2A7741A397C129.key \
    | gpg --dearmor -o /usr/share/keyrings/doppler-archive-keyring.gpg
  echo "deb [signed-by=/usr/share/keyrings/doppler-archive-keyring.gpg] https://packages.doppler.com/public/cli/deb/debian any-version main" \
    > /etc/apt/sources.list.d/doppler-cli.list
  apt-get update -y
  apt-get install -y doppler
fi

echo "[5/5] Configuring UFW firewall (22, 80, 443)..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo ""
echo "=== Bootstrap Complete ==="
docker --version
docker compose version
doppler --version
free -h
swapon --show
ufw status

echo ""
echo "Next steps (run as ${TARGET_USER} after re-logging in for docker group):"
echo "  1. export DOPPLER_TOKEN=\"<your-prd-service-token>\""
echo "  2. cd /path/to/MERGE-Inclusive/backend"
echo "  3. doppler run -- docker compose -f docker-compose.prod.yml up -d --build"
echo "  4. curl -i https://api.merge.althaf.site/api/v1/health"
