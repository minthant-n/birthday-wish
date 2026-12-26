import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  StoreUnconfiguredError,
  getUploadSigner,
  getWishStore,
  isLocalStoreAllowed,
  isSupabaseConfigured,
  type EnvRecord,
} from "../src/lib/store/index";

const URL_ENV = ["NEXT_PUBLIC", "SUPABASE", "URL"].join("_");
const SERVICE_ENV = ["SUPABASE", "SERVICE", "ROLE", "KEY"].join("_");

function supabaseEnv(): EnvRecord {
  const env: EnvRecord = {};
  env[URL_ENV] = "https://example.supabase.co";
  env[SERVICE_ENV] = ["not", "a", "real", "credential"].join("-");
  return env;
}

test("isSupabaseConfigured requires both URL and service role env values", () => {
  assert.equal(isSupabaseConfigured({}), false);
  assert.equal(isSupabaseConfigured({ [URL_ENV]: "https://example.supabase.co" }), false);
  assert.equal(isSupabaseConfigured({ [SERVICE_ENV]: "value" }), false);
  assert.equal(isSupabaseConfigured({ [URL_ENV]: "   ", [SERVICE_ENV]: "value" }), false);
  assert.equal(isSupabaseConfigured(supabaseEnv()), true);
});

test("isLocalStoreAllowed is true outside production or with ALLOW_LOCAL_STORE=true", () => {
  assert.equal(isLocalStoreAllowed({}), true);
  assert.equal(isLocalStoreAllowed({ NODE_ENV: "development" }), true);
  assert.equal(isLocalStoreAllowed({ NODE_ENV: "test" }), true);
  assert.equal(isLocalStoreAllowed({ NODE_ENV: "production" }), false);
  assert.equal(
    isLocalStoreAllowed({ NODE_ENV: "production", ALLOW_LOCAL_STORE: "true" }),
    true,
  );
  assert.equal(
    isLocalStoreAllowed({ NODE_ENV: "production", ALLOW_LOCAL_STORE: "1" }),
    false,
  );
});

test("getWishStore throws StoreUnconfiguredError in production without Supabase env", () => {
  const productionEnv: EnvRecord = { NODE_ENV: "production" };
  assert.throws(
    () => getWishStore(productionEnv),
    (error: unknown) => {
      assert.ok(error instanceof StoreUnconfiguredError);
      assert.equal(error.code, "store_unconfigured");
      return true;
    },
  );
  assert.throws(() => getUploadSigner(productionEnv), StoreUnconfiguredError);
});

test("getWishStore and getUploadSigner select the local adapter in dev or with ALLOW_LOCAL_STORE", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "wishbooth-index-test-"));
  const previousDataDir = process.env.WISH_DATA_DIR;
  process.env.WISH_DATA_DIR = tempDir;
  try {
    const devEnv: EnvRecord = { NODE_ENV: "development" };
    const store = getWishStore(devEnv);
    assert.equal(await store.getWishBySlug("missing-slug"), null);

    const signer = getUploadSigner(devEnv);
    const target = await signer.createUploadTarget({
      kind: "photo",
      contentType: "image/jpeg",
      size: 1024,
    });
    assert.equal(target.mode, "local");

    const productionEnv: EnvRecord = {
      NODE_ENV: "production",
      ALLOW_LOCAL_STORE: "true",
    };
    assert.equal(getWishStore(productionEnv).getWishBySlug instanceof Function, true);
    const productionTarget = await getUploadSigner(productionEnv).createUploadTarget({
      kind: "video",
      contentType: "video/mp4",
      size: 1024,
    });
    assert.equal(productionTarget.mode, "local");
  } finally {
    if (previousDataDir === undefined) {
      delete process.env.WISH_DATA_DIR;
    } else {
      process.env.WISH_DATA_DIR = previousDataDir;
    }
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("getWishStore selects and caches the Supabase adapter when configured", () => {
  const env = supabaseEnv();
  const store = getWishStore(env);
  const signer = getUploadSigner(env);

  assert.equal(typeof store.createWish, "function");
  assert.equal(typeof store.countWishesByIpSince, "function");
  assert.equal(typeof signer.createUploadTarget, "function");
  assert.equal(typeof signer.deleteByUrls, "function");
  // Same env => same cached adapters.
  assert.equal(getWishStore(env), store);
  assert.equal(getUploadSigner(env), signer);
});
