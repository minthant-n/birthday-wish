import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import {
  PHOTO_MAX_BYTES,
  VIDEO_MAX_BYTES,
  UploadValidationError,
  isAllowedMediaUrl,
  type UploadKind,
  type UploadValidationErrorCode,
} from "../src/lib/media";
import {
  createLocalStore,
  createLocalUploadSigner,
  getLocalDataDir,
  getLocalUploadsDir,
} from "../src/lib/store/local";
import {
  SlugCollisionError,
  type CreateWishData,
  type LocalUploadTarget,
  type UpdateWishData,
  type UploadSigner,
  type WishStore,
} from "../src/lib/store/types";
import type { WishRecord } from "../src/lib/types";

const ORIGINAL_DATA_DIR = process.env.WISH_DATA_DIR;
const signer: UploadSigner = createLocalUploadSigner();

let tempDir = "";
let store: WishStore;

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "wishbooth-test-"));
  process.env.WISH_DATA_DIR = tempDir;
  store = createLocalStore();
});

afterEach(async () => {
  if (ORIGINAL_DATA_DIR === undefined) {
    delete process.env.WISH_DATA_DIR;
  } else {
    process.env.WISH_DATA_DIR = ORIGINAL_DATA_DIR;
  }
  await rm(tempDir, { recursive: true, force: true });
});

function createData(overrides: Partial<CreateWishData> = {}): CreateWishData {
  return {
    slug: "abc234def567",
    vibe: "romantic",
    language: "en",
    recipientName: "Myat Noe",
    senderName: "Aung",
    messageParagraphs: ["First paragraph.", "Second paragraph."],
    photos: [
      {
        url: "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg",
        label: "our memory",
        side: "left",
      },
      {
        url: "/api/media/22222222-2222-4222-8222-222222222222-photo.png",
        label: "sweet moments",
        side: "right",
      },
    ],
    videoUrl: null,
    coverUrl: "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg",
    musicId: "romantic-bloom",
    manageTokenHash: "hash-one",
    ipHash: "ip-hash-a",
    ...overrides,
  };
}

function updateData(overrides: Partial<UpdateWishData> = {}): UpdateWishData {
  return {
    vibe: "bestie",
    language: "my",
    recipientName: "Updated Name",
    senderName: "Updated Sender",
    messageParagraphs: ["Updated paragraph one.", "Updated paragraph two."],
    photos: [
      {
        url: "/api/media/aaaa1111-1111-4111-8111-111111111111-photo.webp",
        label: "updated label x",
        side: "left",
      },
      {
        url: "/api/media/bbbb2222-2222-4222-8222-222222222222-photo.webp",
        label: "updated label y",
        side: "right",
      },
    ],
    videoUrl: "/api/media/cccc3333-3333-4333-8333-333333333333-video.mp4",
    coverUrl: "/api/media/bbbb2222-2222-4222-8222-222222222222-photo.webp",
    musicId: "bestie-confetti",
    ...overrides,
  };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function createLocalTarget(
  kind: UploadKind,
  contentType: string,
  size = 1024,
): Promise<LocalUploadTarget> {
  const target = await signer.createUploadTarget({ kind, contentType, size });
  assert.equal(target.mode, "local");
  if (target.mode !== "local") throw new Error("expected local upload target");
  return target;
}

async function expectUploadError(
  promise: Promise<unknown>,
  code: UploadValidationErrorCode,
): Promise<void> {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof UploadValidationError, "expected UploadValidationError");
    assert.equal(error.code, code);
    return true;
  });
}

function fileNameFromMediaUrl(url: string): string {
  const parts = url.split("/");
  return parts[parts.length - 1];
}

test("data dir helpers read WISH_DATA_DIR at call time", () => {
  const resolved = path.resolve(tempDir);
  assert.equal(getLocalDataDir(), resolved);
  assert.equal(getLocalUploadsDir(), path.join(resolved, "uploads"));
});

test("createWish round-trips through getWishBySlug and getWishByManageTokenHash", async () => {
  const originalFriends = [
    { name: "Myint Mon", message: "Happy Birthday!", avatar: "/seed/myat-noe/avatars/myint-mon.png" },
    { name: "Myat Aung", message: "Have a great year!" },
  ];
  const created = await store.createWish(
    createData({
      songUrl: "https://res.cloudinary.com/demo/video/upload/song.mp3",
      friendsWishes: originalFriends,
    }),
  );

  assert.match(created.id, UUID_PATTERN);
  assert.equal(created.slug, "abc234def567");
  assert.equal(created.vibe, "romantic");
  assert.equal(created.language, "en");
  assert.equal(created.recipientName, "Myat Noe");
  assert.equal(created.senderName, "Aung");
  assert.deepEqual(created.messageParagraphs, ["First paragraph.", "Second paragraph."]);
  assert.deepEqual(created.photos, createData().photos);
  assert.equal(created.videoUrl, null);
  assert.equal(created.coverUrl, "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg");
  assert.equal(created.musicId, "romantic-bloom");
  assert.equal(created.songUrl, "https://res.cloudinary.com/demo/video/upload/song.mp3");
  assert.deepEqual(created.friendsWishes, originalFriends);
  assert.equal(created.manageTokenHash, "hash-one");
  assert.equal(created.ipHash, "ip-hash-a");
  assert.ok(!Number.isNaN(Date.parse(created.createdAt)));
  assert.equal(created.createdAt, created.updatedAt);

  // Persisted as `<dataDir>/wishes/<slug>.json`.
  const files = await readdir(path.join(tempDir, "wishes"));
  assert.deepEqual(files, ["abc234def567.json"]);
  const onDisk = JSON.parse(
    await readFile(path.join(tempDir, "wishes", "abc234def567.json"), "utf8"),
  ) as WishRecord;
  assert.deepEqual(onDisk, created);

  assert.deepEqual(await store.getWishBySlug("abc234def567"), created);
  assert.deepEqual(await store.getWishByManageTokenHash("hash-one"), created);

  assert.equal(await store.getWishBySlug("zzzz9999zzzz"), null);
  assert.equal(await store.getWishByManageTokenHash("missing-hash"), null);
  assert.equal(await store.getWishByManageTokenHash(""), null);
});

test("createWish defaults songUrl to null and omits friendsWishes when absent", async () => {
  const created = await store.createWish(createData());
  assert.equal(created.songUrl, null);
  assert.equal("friendsWishes" in created, false);
});

test("createWish refuses to overwrite an existing slug", async () => {
  const first = await store.createWish(createData({ recipientName: "Original" }));

  await assert.rejects(
    store.createWish(createData({ recipientName: "Overwriter" })),
    (error: unknown) => {
      assert.ok(error instanceof SlugCollisionError);
      assert.equal(error.code, "slug_collision");
      return true;
    },
  );

  const stillThere = await store.getWishBySlug("abc234def567");
  assert.deepEqual(stillThere, first);
});

test("updateWish replaces editable fields and preserves slug, createdAt, songUrl, friendsWishes and secrets", async () => {
  const originalFriends = [
    { name: "Friend One", message: "Wish one", avatar: "/seed/myat-noe/avatars/f1.png" },
  ];
  const original = await store.createWish(
    createData({
      songUrl: "https://res.cloudinary.com/demo/video/upload/original.mp3",
      friendsWishes: originalFriends,
      ipHash: "ip-hash-original",
      manageTokenHash: "hash-original",
    }),
  );

  // Attempt to smuggle legacy fields through the update payload: they must be ignored.
  const changes = updateData({
    songUrl: "https://evil.example/overwrite.mp3",
    friendsWishes: [],
  });
  const updated = await store.updateWish(original.slug, changes);
  assert.ok(updated);

  assert.equal(updated.id, original.id);
  assert.equal(updated.slug, original.slug);
  assert.equal(updated.createdAt, original.createdAt);
  assert.equal(updated.manageTokenHash, "hash-original");
  assert.equal(updated.ipHash, "ip-hash-original");
  assert.equal(updated.songUrl, "https://res.cloudinary.com/demo/video/upload/original.mp3");
  assert.deepEqual(updated.friendsWishes, originalFriends);
  assert.ok(Date.parse(updated.updatedAt) >= Date.parse(original.updatedAt));

  assert.equal(updated.vibe, "bestie");
  assert.equal(updated.language, "my");
  assert.equal(updated.recipientName, "Updated Name");
  assert.equal(updated.senderName, "Updated Sender");
  assert.deepEqual(updated.messageParagraphs, [
    "Updated paragraph one.",
    "Updated paragraph two.",
  ]);
  assert.deepEqual(updated.photos, changes.photos);
  assert.equal(updated.videoUrl, changes.videoUrl);
  assert.equal(updated.coverUrl, changes.coverUrl);
  assert.equal(updated.musicId, "bestie-confetti");

  assert.deepEqual(await store.getWishBySlug(original.slug), updated);
  assert.deepEqual(await store.getWishByManageTokenHash("hash-original"), updated);
  assert.equal(await store.getWishByManageTokenHash("hash-one"), null);
});

test("updateWish returns null for unknown or unsafe slugs", async () => {
  assert.equal(await store.updateWish("zzzz9999zzzz", updateData()), null);
  assert.equal(await store.updateWish("../escape", updateData()), null);
  assert.equal(await store.updateWish("", updateData()), null);
});

test("deleteWish removes the wish and reports whether it existed", async () => {
  await store.createWish(createData());
  assert.equal(await store.deleteWish("abc234def567"), true);
  assert.equal(await store.getWishBySlug("abc234def567"), null);
  assert.equal(await store.getWishByManageTokenHash("hash-one"), null);
  assert.equal(await store.deleteWish("abc234def567"), false);
  assert.deepEqual(await readdir(path.join(tempDir, "wishes")), []);
});

test("countWishesByIpSince counts matching IP hashes created at or after the cutoff", async () => {
  const makeWish = (slug: string, ipHash: string | null) =>
    store.createWish(
      createData({
        slug,
        ipHash,
        manageTokenHash: `hash-${slug}`,
        recipientName: `Recipient ${slug}`,
      }),
    );

  await makeWish("aaaa1111aaaa", "ip-a");
  await makeWish("bbbb2222bbbb", "ip-a");
  await makeWish("cccc3333cccc", "ip-a");
  await makeWish("dddd4444dddd", "ip-b");
  await makeWish("eeee5555eeee", "ip-b");
  await makeWish("ffff6666ffff", null);

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  assert.equal(await store.countWishesByIpSince("ip-a", hourAgo), 3);
  assert.equal(await store.countWishesByIpSince("ip-b", hourAgo), 2);
  assert.equal(await store.countWishesByIpSince("ip-c", hourAgo), 0);
  assert.equal(await store.countWishesByIpSince("", hourAgo), 0);

  // Backdate one of ip-a's records by two hours: it falls outside a one-hour window.
  const filePath = path.join(tempDir, "wishes", "aaaa1111aaaa.json");
  const record = JSON.parse(await readFile(filePath, "utf8")) as WishRecord;
  record.createdAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  await writeFile(filePath, JSON.stringify(record), "utf8");

  assert.equal(await store.countWishesByIpSince("ip-a", hourAgo), 2);
  assert.equal(
    await store.countWishesByIpSince("ip-a", new Date(Date.now() - 3 * 60 * 60 * 1000)),
    3,
  );
  assert.equal(
    await store.countWishesByIpSince("ip-a", new Date(Date.now() + 60 * 1000)),
    0,
  );
});

test("unsafe slugs never touch the filesystem", async () => {
  await store.createWish(createData());
  for (const slug of ["../escape", "a/b", "UPPER", "with space", "", "."]) {
    assert.equal(await store.getWishBySlug(slug), null, slug);
    assert.equal(await store.deleteWish(slug), false, slug);
  }
  assert.equal(await store.getWishBySlug("abc234def567") !== null, true);
});

test("local upload signer returns local upload and public media URLs", async () => {
  const cases: Array<[UploadKind, string, RegExp]> = [
    ["photo", "image/jpeg", /-photo\.jpg$/],
    ["photo", "image/png", /-photo\.png$/],
    ["photo", "image/webp", /-photo\.webp$/],
    ["video", "video/mp4", /-video\.mp4$/],
    ["video", "video/webm", /-video\.webm$/],
    ["video", "video/quicktime", /-video\.mov$/],
  ];

  const names = new Set<string>();
  for (const [kind, contentType, pattern] of cases) {
    const target = await createLocalTarget(kind, contentType);
    assert.equal("uploadToken" in target, false);
    assert.match(target.publicUrl, /^\/api\/media\/[0-9a-f-]+-(photo|video)\.[a-z0-9]+$/);
    assert.match(target.publicUrl, pattern, `${kind} ${contentType}`);
    const name = fileNameFromMediaUrl(target.publicUrl);
    assert.match(target.uploadUrl, /^\/api\/uploads\/local\/[0-9a-f-]+-(photo|video)\.[a-z0-9]+$/);
    assert.equal(target.uploadUrl, `/api/uploads/local/${name}`);
    assert.equal(target.publicUrl, `/api/media/${name}`);
    assert.equal(isAllowedMediaUrl(target.publicUrl), true);
    names.add(name);
  }
  assert.equal(names.size, cases.length, "each signed target gets a fresh name");
});

test("local upload signer enforces kind, content type and size caps", async () => {
  assert.equal(
    (await createLocalTarget("photo", "image/jpeg", PHOTO_MAX_BYTES)).mode,
    "local",
  );
  assert.equal(
    (await createLocalTarget("video", "video/mp4", VIDEO_MAX_BYTES)).mode,
    "local",
  );

  await expectUploadError(
    signer.createUploadTarget({ kind: "photo", contentType: "video/mp4", size: 1024 }),
    "unsupported_type",
  );
  await expectUploadError(
    signer.createUploadTarget({ kind: "photo", contentType: "image/gif", size: 1024 }),
    "unsupported_type",
  );
  await expectUploadError(
    signer.createUploadTarget({ kind: "video", contentType: "image/jpeg", size: 1024 }),
    "unsupported_type",
  );
  await expectUploadError(
    signer.createUploadTarget({ kind: "photo", contentType: "image/jpeg", size: PHOTO_MAX_BYTES + 1 }),
    "file_too_large",
  );
  await expectUploadError(
    signer.createUploadTarget({ kind: "video", contentType: "video/webm", size: VIDEO_MAX_BYTES + 1 }),
    "file_too_large",
  );
});

test("deleteByUrls removes local upload files and ignores foreign or unsafe URLs", async () => {
  const uploadsDir = path.join(tempDir, "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const photoOne = await createLocalTarget("photo", "image/jpeg");
  const photoTwo = await createLocalTarget("photo", "image/png");
  const video = await createLocalTarget("video", "video/mp4");

  const names = [photoOne, photoTwo, video].map((target) => fileNameFromMediaUrl(target.publicUrl));
  for (const name of names) {
    await writeFile(path.join(uploadsDir, name), `bytes-${name}`);
  }
  await writeFile(path.join(uploadsDir, "note.txt"), "not a media upload");

  await signer.deleteByUrls([
    photoOne.publicUrl,
    photoTwo.publicUrl,
    video.publicUrl,
    "/seed/myat-noe/photo-1.jpg",
    "https://res.cloudinary.com/demo/video/upload/song.mp3",
    "https://demo.supabase.co/storage/v1/object/public/wish-media/photos/remote.jpg",
    "/api/media/../../outside.txt",
    "/api/media/note.txt",
    "/api/media/00000000-0000-4000-8000-000000000000-photo.jpg",
  ]);

  assert.deepEqual(await readdir(uploadsDir), ["note.txt"]);

  // Deleting again is a harmless no-op.
  await signer.deleteByUrls([photoOne.publicUrl]);
});

test("a flower gift survives reopening, editing and resetting to the original bouquet", async () => {
  const { slug } = await store.createWish(createData({ featuredFlower: "rose", flowerNote: "For you" }));
  const first = await store.getWishBySlug(slug);
  assert.equal(first?.featuredFlower, "rose");
  assert.equal(first?.flowerNote, "For you");
  await store.updateWish(slug, updateData({ featuredFlower: "tulip", flowerNote: "Always" }));
  assert.equal((await store.getWishBySlug(slug))?.featuredFlower, "tulip");
  await store.updateWish(slug, updateData({ featuredFlower: null, flowerNote: "" }));
  const reset = await store.getWishBySlug(slug);
  assert.equal(reset?.featuredFlower, null);
  assert.equal(reset?.flowerNote, "");
});
