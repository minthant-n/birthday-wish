import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PUBLISH_LIMIT,
  DEFAULT_UPLOAD_SIGN_LIMIT,
  HOUR_MS,
  createMemoryRateLimiter,
  getPublishLimitPerHour,
  getUploadSignLimitPerHour,
  uploadSignLimiter,
} from "../src/lib/rate-limit";

test("createMemoryRateLimiter allows up to the limit per window and then rejects", () => {
  let current = 1_000_000;
  const limiter = createMemoryRateLimiter({
    limit: 2,
    windowMs: 1000,
    now: () => current,
  });

  assert.equal(limiter.allow("a"), true);
  assert.equal(limiter.allow("a"), true);
  assert.equal(limiter.allow("a"), false);
  // Rejections do not consume quota.
  assert.equal(limiter.allow("a"), false);

  // Other keys have their own buckets.
  assert.equal(limiter.allow("b"), true);
  assert.equal(limiter.allow("b"), true);
  assert.equal(limiter.allow("b"), false);

  // Still inside the window: rejected.
  current += 999;
  assert.equal(limiter.allow("a"), false);

  // Window elapsed: allowed again.
  current += 1;
  assert.equal(limiter.allow("a"), true);
  assert.equal(limiter.allow("a"), true);
  assert.equal(limiter.allow("a"), false);
});

test("createMemoryRateLimiter uses a sliding window", () => {
  let current = 0;
  const limiter = createMemoryRateLimiter({
    limit: 2,
    windowMs: 1000,
    now: () => current,
  });

  assert.equal(limiter.allow("key"), true); // t=0
  current = 600;
  assert.equal(limiter.allow("key"), true); // t=600
  assert.equal(limiter.allow("key"), false);
  current = 1000; // the t=0 hit expires, the t=600 hit remains
  assert.equal(limiter.allow("key"), true); // t=1000
  assert.equal(limiter.allow("key"), false);
  current = 1600; // the t=600 hit expires
  assert.equal(limiter.allow("key"), true);
});

test("getUploadSignLimitPerHour reads RATE_LIMIT_UPLOADS_PER_HOUR with a default of 60", () => {
  assert.equal(DEFAULT_UPLOAD_SIGN_LIMIT, 60);
  assert.equal(HOUR_MS, 3_600_000);
  assert.equal(getUploadSignLimitPerHour({}), 60);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "" }), 60);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "5" }), 5);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "120" }), 120);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "abc" }), 60);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "0" }), 60);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "-3" }), 60);
  assert.equal(getUploadSignLimitPerHour({ RATE_LIMIT_UPLOADS_PER_HOUR: "2.5" }), 2);

  // Publish limit (counted by the store in route handlers): 10/hour by default.
  assert.equal(DEFAULT_PUBLISH_LIMIT, 10);
  assert.equal(getPublishLimitPerHour({}), 10);
  assert.equal(getPublishLimitPerHour({ RATE_LIMIT_WISHES_PER_HOUR: "25" }), 25);
  assert.equal(getPublishLimitPerHour({ RATE_LIMIT_WISHES_PER_HOUR: "nope" }), 10);
  assert.equal(getPublishLimitPerHour({ RATE_LIMIT_WISHES_PER_HOUR: "0" }), 10);
});

test("default uploadSignLimiter follows RATE_LIMIT_UPLOADS_PER_HOUR", () => {
  const previous = process.env.RATE_LIMIT_UPLOADS_PER_HOUR;
  try {
    process.env.RATE_LIMIT_UPLOADS_PER_HOUR = "2";
    const key = `env-limit-test-${Date.now()}-${Math.random()}`;
    assert.equal(uploadSignLimiter.allow(key), true);
    assert.equal(uploadSignLimiter.allow(key), true);
    assert.equal(uploadSignLimiter.allow(key), false);
    assert.equal(uploadSignLimiter.allow(`${key}-other`), true);
  } finally {
    if (previous === undefined) {
      delete process.env.RATE_LIMIT_UPLOADS_PER_HOUR;
    } else {
      process.env.RATE_LIMIT_UPLOADS_PER_HOUR = previous;
    }
  }
});
