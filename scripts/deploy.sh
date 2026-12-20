#!/usr/bin/env bash
set -euo pipefail

# moim-tailboard 자체 호스팅 서버(PM2 + Tailscale Funnel) 배포 스크립트
# 사용법:
#   ./scripts/deploy.sh              # 기본 main 브랜치 배포
#   ./scripts/deploy.sh main         # 특정 브랜치 지정
#   FORCE_INSTALL=1 ./scripts/deploy.sh  # lockfile 변경 여부와 무관하게 npm ci 강제 실행

BRANCH="${1:-main}"
APP_NAME="moim-tailboard"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NODE_BIN_DIR="${NODE_BIN_DIR:-/home/yuna/.nvm/versions/node/v22.23.5/bin}"
BIND_PORT="${BIND_PORT:-3100}"
HEALTH_URL="http://127.0.0.1:${BIND_PORT}/api/health"

if [ -d "$NODE_BIN_DIR" ]; then
  export PATH="$NODE_BIN_DIR:$PATH"
fi

cd "$APP_DIR"

echo "==> [1/5] 작업 디렉토리 상태 확인 ($APP_DIR)"
if [ -n "$(git status --porcelain)" ]; then
  echo "오류: 커밋되지 않은 변경 사항이 있어 배포를 중단합니다." >&2
  git status --short >&2
  exit 1
fi

PREV_COMMIT="$(git rev-parse HEAD)"

echo "==> [2/5] 최신 코드 가져오기 (origin/$BRANCH)"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

NEW_COMMIT="$(git rev-parse HEAD)"

echo "==> [3/5] 의존성 확인"
NEED_INSTALL=0
if [ ! -d node_modules ] || [ "${FORCE_INSTALL:-0}" = "1" ]; then
  NEED_INSTALL=1
elif [ "$PREV_COMMIT" != "$NEW_COMMIT" ] && git diff --name-only "$PREV_COMMIT" "$NEW_COMMIT" | grep -Eq '^(package\.json|package-lock\.json)$'; then
  NEED_INSTALL=1
fi

if [ "$NEED_INSTALL" = "1" ]; then
  echo "    package 변경 감지 (또는 강제 실행) → npm ci 실행"
  npm ci
else
  echo "    의존성 변경 없음 → npm ci 건너뜀"
fi

echo "==> [4/5] 프로덕션 빌드 (Node $(node -v))"
npm run build

echo "==> [5/5] PM2 재시작 및 헬스체크"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 restart "$APP_NAME" --update-env
else
  pm2 start ecosystem.moim.config.cjs
fi
pm2 save

echo "    헬스체크 대기 중 ($HEALTH_URL)..."
for i in $(seq 1 20); do
  if curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
    echo ""
    echo "✅ 배포 완료: $(git log -1 --oneline)"
    pm2 status "$APP_NAME"
    exit 0
  fi
  sleep 1
done

echo "" >&2
echo "❌ 헬스체크 실패: $HEALTH_URL 응답 없음" >&2
pm2 logs "$APP_NAME" --nostream --lines 30 >&2 || true
exit 1
