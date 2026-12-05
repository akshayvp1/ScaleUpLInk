import "./env";
import mongoose from "mongoose";
import {
  connectionHint,
  describeMongoTarget,
  errorDetails,
  MongoTargetSummary,
} from "./mongo/mongoDiagnostics";

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

const CONNECT_ATTEMPTS = positiveInt(process.env.MONGO_CONNECT_ATTEMPTS, 3);
const CONNECT_RETRY_DELAY_MS = positiveInt(process.env.MONGO_CONNECT_RETRY_DELAY_MS, 2000);

export function getMongoUri(): string {
  const uri = (process.env.MONGO_URI ?? "").trim();

  if (!uri) {
    throw new Error("MONGO_URI is not set. Add it to backend/.env or the process environment.");
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    throw new Error("MONGO_URI must start with mongodb:// or mongodb+srv://.");
  }

  return uri;
}

function logConnectionFailure(error: unknown, attempt: number, target: MongoTargetSummary): void {
  const details = errorDetails(error);

  console.error(`[mongo] Connection attempt ${attempt}/${CONNECT_ATTEMPTS} failed`);
  console.error(
    `[mongo] Target: ${target.scheme}://${target.hosts}/${target.database} ` +
      `(replicaSet=${target.replicaSet}, authSource=${target.authSource}, tls=${target.tls}, credentials=${target.hasCredentials ? "present" : "missing"})`
  );
  console.error(`[mongo] ${details.name}: ${details.message}`);

  if (details.code) console.error(`[mongo] code: ${details.code}`);
  if (details.reason) console.error(`[mongo] reason: ${details.reason}`);
  if (details.cause) console.error(`[mongo] cause: ${details.cause}`);

  console.error(`[mongo] Hint: ${connectionHint(details)}`);
}

function attachConnectionLogging(): void {
  mongoose.connection.on("connected", () => {
    console.log("[mongo] Connection established");
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("[mongo] Connection lost");
  });
  mongoose.connection.on("error", (error) => {
    const details = errorDetails(error);
    console.error(`[mongo] Connection error: ${details.name}: ${details.message}`);
  });
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Connects with retries (linear back-off) and verifies the connection with a ping. */
export async function connectToDatabase(uri: string = getMongoUri()): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const target = describeMongoTarget(uri);
  attachConnectionLogging();

  let lastError: unknown;

  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 15000,
        connectTimeoutMS: Number(process.env.MONGO_CONNECT_TIMEOUT_MS) || 15000,
        maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 10,
      });

      await mongoose.connection.db?.admin().command({ ping: 1 });
      console.log(`[mongo] Connected to ${target.hosts}/${target.database}`);
      return mongoose;
    } catch (error) {
      lastError = error;
      logConnectionFailure(error, attempt, target);

      if (attempt < CONNECT_ATTEMPTS) {
        await wait(CONNECT_RETRY_DELAY_MS * attempt);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("MongoDB connection failed");
}

export async function disconnectFromDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
