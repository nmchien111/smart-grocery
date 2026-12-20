const Module = require("module");
const load = Module._load;
const database = {
  isInitialized: false,
  async initialize() {
    this.isInitialized = true;
  },
  async destroy() {
    this.isInitialized = false;
    console.log("TEST_DATABASE_CLOSED");
  },
};
const logger = {
  info: (message) => console.log(message),
  warn: (message) => console.log(message),
  error: (message) => console.error(message),
};

if (process.send) process.send({ fixtureWorker: process.pid });

Module._load = function (request, parent, isMain) {
  if (request === "@/config/database") return { DatabaseConfig: database };
  if (request === "@/config/env") {
    return { config: { PORT: Number(process.env.TEST_HTTP_PORT), NODE_ENV: "test" } };
  }
  if (request === "./database/models") return { entities: [] };
  if (request === "@/shared/utils/logger" || request === "./shared/utils/logger") return logger;
  if (request === "./config/passport") return { initializePassport() {} };
  if (request === "./job/autoClearTemp.job") {
    return { AutoClearTempJob: { start() {}, stop() { console.log("TEST_JOB_STOPPED"); } } };
  }
  if (request === "./routes/v1.route") {
    const router = require("express").Router();
    router.get("/test-shutdown", (_req, res) => {
      res.sendStatus(200);
      setImmediate(() => process.emit("SIGINT"));
    });
    return router;
  }
  return load.apply(this, arguments);
};

setTimeout(() => {
  console.error("TEST_CHILD_TIMEOUT");
  process.exit(1);
}, 30000).unref();
