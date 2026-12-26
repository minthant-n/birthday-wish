import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { getClientIp, hashIp } from "../src/lib/request";
import { getSiteUrl } from "../src/lib/site";

const SITE_KEYS = [
  "NEXT_PUBLIC_SITE_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_URL",
] as const;

function withSiteEnv<T>(
  values: Partial<Record<(typeof SITE_KEYS)[number], string | undefined>>,
  fn: () => T,
): T {
  const previous = new Map<string, string | undefined>();
  for (const key of SITE_KEYS) {
    previous.set(key, process.env[key]);
    const next = values[key];
    if (next === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = next;
    }
  }
  try {
    return fn();
  } finally {
    for (const key of SITE_KEYS) {
      const old = previous.get(key);
      if (old === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = old;
      }
    }
  }
}

test("getSiteUrl precedence: NEXT_PUBLIC_SITE_URL → VERCEL_PROJECT_PRODUCTION_URL → VERCEL_URL → localhost", () => {
  withSiteEnv({}, () => {
    assert.equal(getSiteUrl(), "http://localhost:3000");
  });

  withSiteEnv({ VERCEL_URL: "wishbooth-git-main.vercel.app" }, () => {
    assert.equal(getSiteUrl(), "https://wishbooth-git-main.vercel.app");
  });

  withSiteEnv(
    {
      VERCEL_URL: "wishbooth-git-main.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "wishbooth.vercel.app",
    },
    () => {
      assert.equal(getSiteUrl(), "https://wishbooth.vercel.app");
    },
  );

  withSiteEnv(
    {
      NEXT_PUBLIC_SITE_URL: "https://wishbooth.example/",
      VERCEL_PROJECT_PRODUCTION_URL: "wishbooth.vercel.app",
      VERCEL_URL: "wishbooth-git-main.vercel.app",
    },
    () => {
      assert.equal(getSiteUrl(), "https://wishbooth.example");
    },
  );

  // Trailing slashes are stripped and whitespace-only values are skipped.
  withSiteEnv(
    {
      NEXT_PUBLIC_SITE_URL: "   ",
      VERCEL_URL: "  wishbooth-git-main.vercel.app///  ",
    },
    () => {
      assert.equal(getSiteUrl(), "https://wishbooth-git-main.vercel.app");
    },
  );

  withSiteEnv({ NEXT_PUBLIC_SITE_URL: "http://localhost:4000//" }, () => {
    assert.equal(getSiteUrl(), "http://localhost:4000");
  });
});

test("getClientIp prefers the first x-forwarded-for entry, then x-real-ip, then 0.0.0.0", () => {
  const forwarded = new Request("http://localhost/api/wishes", {
    headers: { "x-forwarded-for": "203.0.113.7, 70.41.3.18, 150.172.238.178" },
  });
  assert.equal(getClientIp(forwarded), "203.0.113.7");

  const forwardedWithSpaces = new Request("http://localhost/api/wishes", {
    headers: {
      "x-forwarded-for": "  198.51.100.4 , 10.0.0.1",
      "x-real-ip": "192.0.2.99",
    },
  });
  assert.equal(getClientIp(forwardedWithSpaces), "198.51.100.4");

  const realIpOnly = new Request("http://localhost/api/wishes", {
    headers: { "x-real-ip": " 192.0.2.10 " },
  });
  assert.equal(getClientIp(realIpOnly), "192.0.2.10");

  const emptyForwarded = new Request("http://localhost/api/wishes", {
    headers: { "x-forwarded-for": " , 10.0.0.2", "x-real-ip": "192.0.2.11" },
  });
  assert.equal(getClientIp(emptyForwarded), "192.0.2.11");

  const neither = new Request("http://localhost/api/wishes");
  assert.equal(getClientIp(neither), "0.0.0.0");
});

test("hashIp is a salted sha256 hex using IP_HASH_SALT with the dev default", () => {
  const previousSalt = process.env.IP_HASH_SALT;
  try {
    delete process.env.IP_HASH_SALT;
    const defaultHash = hashIp("203.0.113.7");
    assert.match(defaultHash, /^[0-9a-f]{64}$/);
    assert.equal(
      defaultHash,
      createHash("sha256").update("203.0.113.7:wishbooth-dev-salt").digest("hex"),
    );
    assert.equal(hashIp("203.0.113.7"), defaultHash, "deterministic");
    assert.notEqual(hashIp("203.0.113.8"), defaultHash, "different IP differs");
    assert.equal(defaultHash.includes("203.0.113.7"), false, "raw IP never appears");

    process.env.IP_HASH_SALT = "wishbooth-dev-salt";
    assert.equal(hashIp("203.0.113.7"), defaultHash, "explicit default salt matches");

    process.env.IP_HASH_SALT = "another-salt-value";
    const salted = hashIp("203.0.113.7");
    assert.match(salted, /^[0-9a-f]{64}$/);
    assert.notEqual(salted, defaultHash, "salt changes the hash");
    assert.equal(
      salted,
      createHash("sha256").update("203.0.113.7:another-salt-value").digest("hex"),
    );
  } finally {
    if (previousSalt === undefined) {
      delete process.env.IP_HASH_SALT;
    } else {
      process.env.IP_HASH_SALT = previousSalt;
    }
  }
});
