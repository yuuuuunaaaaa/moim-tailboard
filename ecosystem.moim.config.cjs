module.exports = {
  apps: [{
    name: "moim-tailboard",
    cwd: "/home/yuna/apps/moim-tailboard",
    script: "server.moim.mjs",
    interpreter: "/home/yuna/.nvm/versions/node/v22.23.5/bin/node",
    env: { NODE_ENV: "production" },
    max_memory_restart: "600M",
    time: true,
  }],
};
