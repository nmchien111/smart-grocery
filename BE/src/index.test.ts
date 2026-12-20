import { describe, expect, it } from "@jest/globals";
import { spawn } from "child_process";
import { get } from "http";
import { createServer } from "net";
import path from "path";

const root = path.resolve(__dirname, "..");

function request(port: number, pathname: string): Promise<void> {
  return new Promise((resolve, reject) => {
    get(`http://127.0.0.1:${port}${pathname}`, (response) => {
      response.resume();
      response.on("end", () => response.statusCode === 200 ? resolve() : reject(new Error(`HTTP ${response.statusCode}`)));
    }).on("error", reject);
  });
}

async function waitForHealth(port: number): Promise<void> {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      await request(port, "/health");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("Server did not become ready");
}

function launch(port: number) {
  const child = spawn(process.execPath, [
    "-r", path.join(root, "src", "tests", "fixtures", "server-preload.cjs"),
    path.join(root, "scripts", "dev-server.cjs"),
  ], {
    cwd: root,
    env: { ...process.env, TEST_HTTP_PORT: String(port), NODE_ENV: "test" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout?.on("data", (chunk: Buffer) => { output += chunk.toString(); });
  child.stderr?.on("data", (chunk: Buffer) => { output += chunk.toString(); });
  const exited = new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", resolve);
  });
  return { exited, getOutput: () => output };
}

function bind(): Promise<ReturnType<typeof createServer>> {
  const server = createServer();
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, () => resolve(server));
  });
}

describe("server lifecycle", () => {
  it("releases the port and closes jobs and database on SIGINT", async () => {
    const reservation = await bind();
    const address = reservation.address();
    if (!address || typeof address === "string") throw new Error("Missing port");
    const port = address.port;
    await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
    const child = launch(port);
    await waitForHealth(port);
    await request(port, "/v1/test-shutdown");
    expect(await child.exited).toBe(0);
    expect(child.getOutput()).toContain("TEST_JOB_STOPPED");
    expect(child.getOutput()).toContain("TEST_DATABASE_CLOSED");
    await new Promise<void>((resolve, reject) => {
      const server = createServer();
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => server.close((error) => error ? reject(error) : resolve()));
    });
  }, 40000);

  it("exits with an error when the port is occupied", async () => {
    const reservation = await bind();
    const address = reservation.address();
    if (!address || typeof address === "string") throw new Error("Missing port");
    const child = launch(address.port);
    try {
      expect(await child.exited).toBe(1);
      expect(child.getOutput()).toContain("EADDRINUSE");
      expect(child.getOutput()).toContain("TEST_DATABASE_CLOSED");
    } finally {
      await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
    }
  }, 40000);

  it("restarts and quits the directly forked nodemon worker without leaving it running", async () => {
    const reservation = await bind();
    const address = reservation.address();
    if (!address || typeof address === "string") throw new Error("Missing port");
    const port = address.port;
    await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));

    const child = spawn(process.execPath, [
      path.join(root, "src", "tests", "fixtures", "nodemon-harness.cjs"),
    ], {
      cwd: root,
      env: { ...process.env, TEST_HTTP_PORT: String(port), NODE_ENV: "test" },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    const workers: number[] = [];
    child.on("message", (message: unknown) => {
      if (message && typeof message === "object" && "fixtureWorker" in message &&
        typeof message.fixtureWorker === "number") workers.push(message.fixtureWorker);
    });
    let output = "";
    child.stdout?.on("data", (chunk: Buffer) => { output += chunk.toString(); });
    child.stderr?.on("data", (chunk: Buffer) => { output += chunk.toString(); });
    const exited = new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", resolve);
    });
    const waitForWorker = async (count: number) => {
      const deadline = Date.now() + 20000;
      while (workers.length < count && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (workers.length < count) throw new Error(`Expected ${count} worker(s): ${output}`);
    };

    try {
      await waitForWorker(1);
      await waitForHealth(port);
      child.send("restart");
      await waitForWorker(2);
      await waitForHealth(port);
      expect(workers[0]).not.toBe(workers[1]);
      expect(() => process.kill(workers[0], 0)).toThrow();
    } finally {
      if (child.connected) child.send("quit");
      expect(await exited).toBe(0);
    }
    expect(() => process.kill(workers[1], 0)).toThrow();
    await new Promise<void>((resolve, reject) => {
      const server = createServer();
      server.once("error", reject);
      server.listen(port, () => server.close((error) => error ? reject(error) : resolve()));
    });
  }, 60000);
});
