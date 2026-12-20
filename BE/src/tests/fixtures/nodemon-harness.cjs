const nodemon = require("nodemon");

nodemon({
  script: "scripts/dev-server.cjs",
  exec: "node",
  watch: false,
  stdin: false,
  env: {
    TEST_HTTP_PORT: process.env.TEST_HTTP_PORT,
    NODE_ENV: "test",
    NODE_PATH: __dirname,
    NODE_OPTIONS: "--require server-preload.cjs",
  },
})
  .on("message", (message) => {
    if (message && message.fixtureWorker && process.send) process.send(message);
  })
  .on("start", () => console.log("TEST_NODEMON_START"))
  .on("restart", () => console.log("TEST_NODEMON_RESTART"))
  .on("exit", () => {
    if (!nodemon.config.run) process.exit(0);
  });
setTimeout(() => nodemon.emit("quit"), 35000).unref();
