// 자체 호스팅용 실행 스크립트: 127.0.0.1:3100 에서 받고,
// Next 에는 공개 주소(Funnel)를 알려줘 리다이렉트 URL이 localhost 로 만들어지지 않게 한다.
import http from "node:http";
import next from "next";
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd(), false);

const PUBLIC = new URL(process.env.NEXT_PUBLIC_APP_URL || "https://ubuntu-server.tailbbae01.ts.net:8443");
const BIND_HOST = "127.0.0.1";
const BIND_PORT = Number(process.env.BIND_PORT || 3100);

const app = next({
  dev: false,
  dir: process.cwd(),
  hostname: PUBLIC.hostname,
  port: Number(PUBLIC.port || 443),
});
const handle = app.getRequestHandler();
await app.prepare();
http.createServer((req, res) => handle(req, res)).listen(BIND_PORT, BIND_HOST, () => {
  console.log(`> moim-tailboard listening on http://${BIND_HOST}:${BIND_PORT} (public ${PUBLIC.origin})`);
});
