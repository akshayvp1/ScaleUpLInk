/** Pure helpers that turn a Mongo URI / connection error into safe, actionable log lines. */

export interface MongoTargetSummary {
  scheme: string;
  hosts: string;
  database: string;
  replicaSet: string;
  authSource: string;
  tls: string;
  hasCredentials: boolean;
}

export interface MongoErrorDetails {
  name: string;
  message: string;
  code: string;
  reason?: string;
  cause?: string;
}

/** Splits a Mongo URI into loggable parts. Credentials are never returned. */
export function describeMongoTarget(uri: string): MongoTargetSummary {
  const schemeMatch = uri.match(/^(mongodb(?:\+srv)?):\/\//i);
  const scheme = schemeMatch?.[1]?.toLowerCase() ?? "mongodb";

  const withoutScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//i, "");
  const credentialsEnd = withoutScheme.lastIndexOf("@");
  const hasCredentials = credentialsEnd >= 0;
  const hostAndDb = hasCredentials ? withoutScheme.slice(credentialsEnd + 1) : withoutScheme;

  const queryStart = hostAndDb.indexOf("?");
  const beforeQuery = queryStart >= 0 ? hostAndDb.slice(0, queryStart) : hostAndDb;
  const query = queryStart >= 0 ? hostAndDb.slice(queryStart + 1) : "";

  const dbStart = beforeQuery.indexOf("/");
  const hosts = dbStart >= 0 ? beforeQuery.slice(0, dbStart) : beforeQuery;
  const database = dbStart >= 0 ? beforeQuery.slice(dbStart + 1) : "";

  const params = new URLSearchParams(query);

  return {
    scheme,
    hosts,
    database,
    replicaSet: params.get("replicaSet") ?? "default",
    authSource: params.get("authSource") ?? "default",
    tls:
      params.get("tls") ??
      params.get("ssl") ??
      (scheme === "mongodb+srv" ? "enabled by srv" : "default"),
    hasCredentials,
  };
}

export function redactMongoUri(value: string): string {
  return value
    .replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, "$1***:***@")
    .replace(/password=[^&\s]*/gi, "password=***");
}

const describeError = (value: Error): string => {
  const code = (value as NodeJS.ErrnoException).code;
  return `${value.name}: ${value.message}${code ? ` (${code})` : ""}`;
};

export function errorDetails(error: unknown): MongoErrorDetails {
  const record =
    error && typeof error === "object" ? (error as Record<string, unknown>) : null;

  const name =
    error instanceof Error ? error.name : typeof error === "string" ? "Error" : "UnknownError";
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : JSON.stringify(error);

  const codeValue = record?.code;
  const code =
    typeof codeValue === "string" || typeof codeValue === "number" ? String(codeValue) : "";

  const reasonValue = record?.reason;
  const reason =
    reasonValue instanceof Error
      ? `${reasonValue.name}: ${reasonValue.message}`
      : typeof reasonValue === "string"
        ? reasonValue
        : undefined;

  const causeValue = record?.cause;
  const cause = causeValue instanceof Error ? describeError(causeValue) : undefined;

  return {
    name,
    message: redactMongoUri(message),
    code,
    reason: reason ? redactMongoUri(reason) : undefined,
    cause,
  };
}

const HINTS: Array<{ needles: string[]; hint: string }> = [
  {
    needles: ["authentication failed", "bad auth", "scram", "invalid credentials", "auth error"],
    hint: "Atlas rejected the database credentials. Verify the MongoDB user/password in MONGO_URI and that authSource=admin is correct. Percent-encode special characters in the password.",
  },
  {
    needles: ["enotfound", "eai_again", "dns", "querysrv"],
    hint: "The Atlas hostname could not be resolved. Check DNS/network connectivity and that the cluster hostnames in MONGO_URI are current.",
  },
  {
    needles: ["econnrefused", "connection refused"],
    hint: "The Atlas host refused the connection. Confirm outbound TCP 27017 is allowed and the cluster is running.",
  },
  {
    needles: ["server selection", "etimedout", "connection timed out", "timeout"],
    hint: "Atlas did not accept the connection before the timeout. Add this machine's public IP to Atlas Network Access (or 0.0.0.0/0 for local development), confirm the cluster is not paused, and allow outbound TCP 27017.",
  },
  {
    needles: ["not authorized", "unauthorized"],
    hint: "The Atlas user is authenticated but lacks permission on this database. Check the user's Atlas roles and the database name in MONGO_URI.",
  },
];

const DEFAULT_HINT =
  "Check MONGO_URI, Atlas Network Access/IP allowlist, cluster status, and outbound network access to port 27017.";

/** Picks the first troubleshooting hint whose keywords appear in the error. */
export function connectionHint(details: MongoErrorDetails): string {
  const text = `${details.name} ${details.message} ${details.reason ?? ""} ${details.code}`.toLowerCase();
  const match = HINTS.find(({ needles }) => needles.some((needle) => text.includes(needle)));
  return match?.hint ?? DEFAULT_HINT;
}
