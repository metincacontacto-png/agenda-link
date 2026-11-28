import test from "node:test";
import assert from "node:assert/strict";
import { hashMetaField, parseCookies } from "../src/server/meta-conversions.ts";

test("hashMetaField computes valid SHA-256 in lowercase hex", async () => {
  const hash1 = await hashMetaField("test@example.com");
  assert.equal(typeof hash1, "string");
  assert.equal(hash1?.length, 64);
  // Known SHA-256 for "test@example.com":
  assert.equal(hash1, "973dfe463ec85785f5f95af5ba3906eedb2d931c24e69824a89ea65dba4e813b");

  // Handles whitespace and casing normalization:
  const hash2 = await hashMetaField("  TEST@EXAMPLE.COM  ");
  assert.equal(hash2, hash1);

  // Handles empty or null values:
  assert.equal(await hashMetaField(null), undefined);
  assert.equal(await hashMetaField(""), undefined);
});

test("parseCookies parses _fbp and _fbc correctly", () => {
  const cookieHeader = "session=xyz123; _fbp=fb.1.1712345678.123456; _fbc=fb.1.1712345678.AbCdEf";
  const cookies = parseCookies(cookieHeader);

  assert.equal(cookies["session"], "xyz123");
  assert.equal(cookies["_fbp"], "fb.1.1712345678.123456");
  assert.equal(cookies["_fbc"], "fb.1.1712345678.AbCdEf");

  assert.deepEqual(parseCookies(null), {});
  assert.deepEqual(parseCookies(""), {});
});
