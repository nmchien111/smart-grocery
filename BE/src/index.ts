import "reflect-metadata";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import cookieParser from "cookie-parser";
import { config } from "@/config/env";
import { DatabaseConfig } from "@/config/database";
// import RedisConfig from "@/config/redis";
import { errorHandler } from "@/shared/middleware/error.middleware";
import v1Router from "./routes/v1.route";
import logger from "./shared/utils/logger";
import corsMiddleware from "./shared/middleware/cors.middleware";
import { entities } from "./database/models";
import { configViewEngine } from "./config/viewEngine";
import path from "path";
import { AutoClearTempJob } from "./job/autoClearTemp.job";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import Socket from "./config/socket";
import passport from "passport";
import session from "express-session";
import { initializePassport } from "./config/passport";

class App {
  public app: express.Application;
  private readonly initialization: Promise<void>;
  private socketServer: SocketIOServer | null = null;
  private serverStart: Promise<void> | null = null;
  private stopping = false;

  constructor() {
    this.app = express();
    this.initialization = this.initializeApp();
  }

  private async initializeApp(): Promise<void> {
    await this.initializeDatabase();
    if (this.stopping) return;
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
    this.initializeJobs();
  }

  private async initializeDatabase(): Promise<void> {
    await DatabaseConfig.initialize();
    logger.info("🎲 Database connected successfully");

    const fullRepo = Object.fromEntries(
      entities.map((entity) => [
        entity.name,
        DatabaseConfig.getRepository(entity),
      ]),
    );

    this.app.use((req, res, next) => {
      res.locals.fullRepo = fullRepo;
      res.locals.dataSource = DatabaseConfig;
      next();
    });

    // if (!RedisConfig.isConnected()) {
    //   await RedisConfig.connect();
    // }
  }

  private initializeMiddleware(): void {
    this.app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
    this.app.use(corsMiddleware);
    this.app.use(compression() as any);
    this.app.use(morgan("combined"));
    this.app.use(express.json({ limit: "100mb" }));
    this.app.use(express.urlencoded({ limit: "100mb", extended: true }));
    this.app.use(cookieParser());
    configViewEngine(this.app);

    // ✅ Setup session TRƯỚC passport
    this.app.use(
      session({
        secret: process.env.SESSION_SECRET || "your-secret-key-here",
        resave: false,
        saveUninitialized: false,
        cookie: {
          secure: process.env.NODE_ENV === "production", // true nếu dùng HTTPS
          httpOnly: true,
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
        },
      }),
    );

    // ✅ Initialize Passport SAU session
    this.app.use(passport.initialize());
    this.app.use(passport.session()); // ← Quan trọng!
    initializePassport();
    logger.info("✅ Passport initialized");
  }

  private initializeRoutes(): void {
    this.app.use("/v1", v1Router);
    this.app.get("/test", async (req, res) => {
      res.status(200).json({ message: "Test function executed" });
    });
    this.app.get("/health", (req, res) => {
      res.status(200).json({
        status: "OK",
        timestamp: new Date().toISOString(),
        environment: config.NODE_ENV,
      });
    });

    this.app.use(
      "/uploads",
      express.static(path.join(__dirname, "../uploads")),
    );

    this.app.use("/welcome", (req, res) => {
      res.render("index", { title: "Welcome to API Platform" });
    });

    this.app.use("/", (req, res) => {
      res.status(200).json({
        status: "Welcome",
        message: "Welcome to the API",
        data: [],
      });
    });
  }

  private initializeJobs(): void {
    AutoClearTempJob.start();
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }

  public async listen(): Promise<void> {
    await this.initialization;
    if (this.stopping) return;

    // ✅ Tạo HTTP server duy nhất
    const httpServer = createServer(this.app);

    // Gắn socket.io vào server đó
    this.socketServer = Socket.init(httpServer);

    // Chạy server chung
    this.serverStart = new Promise((resolve, reject) => {
      httpServer.once("error", reject);
      httpServer.listen(config.PORT, () => {
        httpServer.off("error", reject);
        resolve();
      });
    });
    await this.serverStart;
    if (!this.stopping) {
      logger.info(`🚀 Server running on port ${config.PORT}`);
      logger.info(`🌍 Environment: ${config.NODE_ENV}`);
    }
  }

  public async shutdown(): Promise<void> {
    this.stopping = true;
    try {
      await this.initialization;
    } catch (error) {
      logger.error(`Initialization did not complete: ${error instanceof Error ? error.message : String(error)}`);
    }
    AutoClearTempJob.stop();
    if (this.serverStart) {
      try {
        await this.serverStart;
      } catch (error) {
        logger.error(`HTTP server did not start: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (this.socketServer) {
      const io = this.socketServer;
      await new Promise<void>((resolve, reject) => {
        io.close((error) => {
          if (error && (error as NodeJS.ErrnoException).code !== "ERR_SERVER_NOT_RUNNING") {
            reject(error);
          } else {
            resolve();
          }
        }).catch(reject);
      });
    }
    if (DatabaseConfig.isInitialized) {
      await DatabaseConfig.destroy();
    }
    logger.info("Server, jobs and database stopped");
  }
}

const app = new App();
let shutdownStarted = false;

async function shutdown(exitCode: number): Promise<void> {
  if (shutdownStarted) return;
  shutdownStarted = true;
  const timeout = setTimeout(() => {
    logger.error("Shutdown timed out; forcing exit");
    process.exit(1);
  }, 10000);
  timeout.unref();
  try {
    await app.shutdown();
  } catch (error) {
    logger.error(`Shutdown failed: ${error instanceof Error ? error.message : String(error)}`);
    exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
  process.exit(exitCode);
}

for (const signal of ["SIGINT", "SIGTERM", "SIGUSR2"] as const) {
  process.once(signal, () => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    void shutdown(0);
  });
}
process.once("uncaughtException", (error) => {
  logger.error(`Uncaught exception: ${error.message}`);
  void shutdown(1);
});
process.once("unhandledRejection", (reason) => {
  logger.error(`Unhandled rejection: ${String(reason)}`);
  void shutdown(1);
});

app.listen().catch((error: unknown) => {
  logger.error(`Server startup failed: ${error instanceof Error ? error.message : String(error)}`);
  void shutdown(1);
});
