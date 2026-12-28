import type {
  CollectionConfig,
  Config,
  GlobalConfig,
  PayloadRequest,
} from "payload";
import { describe, expect, it, vi } from "vitest";

/**
 * Who may do what – for every collection and global of the real config, as
 * written. Each must be in the tables below with every access set by itself:
 * a new one without a rule fails here at once. And nothing of the games may
 * turn up: teams, players and drawings stay out of the CMS.
 */

// The config as written: Payload would fill in its defaults – exactly what
// this test is here to catch.
vi.mock("payload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("payload")>()),
  buildConfig: (config: Config) => config,
}));
// Only read at a request – never while the config is put together.
vi.mock("@payload-config", () => ({ default: {} }));

const config = (
  (await import("@/payload.config")) as unknown as { default: Config }
).default;

type Who = "nobody" | "anyone" | "admin";

const VISITOR = { user: null } as PayloadRequest;
const ADMIN = {
  user: { id: "1", collection: "users" },
} as unknown as PayloadRequest;

const ADMINS_ALL = {
  read: "admin",
  create: "admin",
  update: "admin",
  delete: "admin",
} as const;

const COLLECTIONS: Record<string, Record<string, Who>> = {
  users: { ...ADMINS_ALL, admin: "admin", unlock: "admin" },
  words: ADMINS_ALL,
  "word-suggestions": {
    read: "admin",
    create: "nobody",
    update: "nobody",
    delete: "admin",
  },
  "page-views": {
    read: "admin",
    create: "nobody",
    update: "nobody",
    delete: "admin",
  },
  actions: {
    read: "admin",
    create: "nobody",
    update: "nobody",
    delete: "admin",
  },
};

const GLOBALS: Record<string, Record<string, Who>> = {
  site: { read: "anyone", update: "admin" },
  legal: { read: "anyone", update: "admin" },
  translations: { read: "anyone", update: "admin" },
  analytics: { read: "admin", update: "admin" },
};

const check = (
  { access }: CollectionConfig | GlobalConfig,
  rules: Record<string, Who>
) => {
  for (const [op, who] of Object.entries(rules)) {
    const rule = (access as Record<string, unknown>)?.[op];
    expect(rule, op).toBeTypeOf("function");
    const may = (req: PayloadRequest) =>
      (rule as (args: { req: PayloadRequest }) => unknown)({ req });
    expect(may(VISITOR), `${op}, visitor`).toBe(who === "anyone");
    expect(may(ADMIN), `${op}, admin`).toBe(who !== "nobody");
  }
};

describe("access", () => {
  it("covers every collection and global there is", () => {
    expect(config.collections?.map((c) => c.slug).sort()).toEqual(
      Object.keys(COLLECTIONS).sort()
    );
    expect(config.globals?.map((g) => g.slug).sort()).toEqual(
      Object.keys(GLOBALS).sort()
    );
  });

  for (const collection of config.collections ?? []) {
    it(`of ${collection.slug}`, () =>
      check(collection, COLLECTIONS[collection.slug]));
  }
  for (const global of config.globals ?? []) {
    it(`of ${global.slug}`, () => check(global, GLOBALS[global.slug]));
  }

  it("lets only admins decide on a suggested word", async () => {
    const suggestions = config.collections?.find(
      (c) => c.slug === "word-suggestions"
    );
    const endpoints = suggestions?.endpoints || [];
    expect(endpoints).toHaveLength(2);
    for (const { handler } of endpoints) {
      expect((await handler(VISITOR)).status).toBe(401);
    }
  });

  it("keeps GraphQL off", () => {
    expect(config.graphQL?.disable).toBe(true);
  });
});
