import { describe, it } from "node:test";
import assert from "node:assert";
import { modifyRubygemsCompactIndexResponse } from "./modifyRubygemsInfo.js";

describe("modifyRubygemsCompactIndexResponse", () => {
  it("removes a newly released version line", () => {
    const body = Buffer.from(
      [
        "---",
        "1.0.0 rake:>= 0.7.1|checksum:sha256=abc123",
        "1.1.0 rake:>= 0.8.0|checksum:sha256=def456",
        "",
      ].join("\n")
    );

    const headers = {
      etag: '"abc"',
      "content-length": "100",
    };

    const isNewlyReleasedPackage = (_name, version) => version === "1.1.0";

    const result = modifyRubygemsCompactIndexResponse(
      body,
      headers,
      "some-gem",
      isNewlyReleasedPackage
    );

    const text = result.toString("utf8");
    assert.ok(text.includes("1.0.0 rake:>= 0.7.1|checksum:sha256=abc123"));
    assert.ok(!text.includes("1.1.0"));
    assert.ok(text.includes("---"));
  });

  it("preserves the --- header line", () => {
    const body = Buffer.from(["---", "1.0.0 |checksum:sha256=abc", ""].join("\n"));
    const isNewlyReleasedPackage = () => false;

    const result = modifyRubygemsCompactIndexResponse(
      body,
      {},
      "gem",
      isNewlyReleasedPackage
    );

    assert.ok(result.toString("utf8").startsWith("---"));
  });

  it("returns original body when no modifications needed", () => {
    const body = Buffer.from(
      ["---", "1.0.0 |checksum:sha256=abc", ""].join("\n")
    );
    const isNewlyReleasedPackage = () => false;

    const result = modifyRubygemsCompactIndexResponse(
      body,
      {},
      "gem",
      isNewlyReleasedPackage
    );

    assert.strictEqual(result, body);
  });

  it("clears caching headers when body is modified", () => {
    const body = Buffer.from(
      ["---", "1.0.0 |checksum:sha256=abc", ""].join("\n")
    );

    const headers = {
      etag: '"old"',
      "cache-control": "max-age=300",
      "content-length": "50",
      "content-type": "text/plain",
    };

    const isNewlyReleasedPackage = (_name, version) => version === "1.0.0";

    modifyRubygemsCompactIndexResponse(
      body,
      headers,
      "gem",
      isNewlyReleasedPackage
    );

    assert.strictEqual(headers["etag"], undefined);
    assert.strictEqual(headers["cache-control"], undefined);
    assert.strictEqual(headers["content-length"], undefined);
    assert.strictEqual(headers["content-type"], "text/plain");
  });

  it("handles empty body gracefully", () => {
    const body = Buffer.from("");
    const isNewlyReleasedPackage = () => false;

    const result = modifyRubygemsCompactIndexResponse(
      body,
      {},
      "gem",
      isNewlyReleasedPackage
    );

    assert.strictEqual(result, body);
  });

  it("handles versions with no dependencies (pipe-only format)", () => {
    const body = Buffer.from(
      ["---", "1.0.0 |checksum:sha256=abc", "2.0.0|checksum:sha256=def", ""].join("\n")
    );

    const isNewlyReleasedPackage = (_name, version) => version === "2.0.0";

    const result = modifyRubygemsCompactIndexResponse(
      body,
      {},
      "gem",
      isNewlyReleasedPackage
    );

    const text = result.toString("utf8");
    assert.ok(text.includes("1.0.0"));
    assert.ok(!text.includes("2.0.0"));
  });

  it("removes multiple newly released versions", () => {
    const body = Buffer.from(
      [
        "---",
        "1.0.0 |checksum:sha256=aaa",
        "2.0.0 |checksum:sha256=bbb",
        "3.0.0 |checksum:sha256=ccc",
        "",
      ].join("\n")
    );

    const isNewlyReleasedPackage = (_name, version) =>
      version === "2.0.0" || version === "3.0.0";

    const result = modifyRubygemsCompactIndexResponse(
      body,
      {},
      "gem",
      isNewlyReleasedPackage
    );

    const text = result.toString("utf8");
    assert.ok(text.includes("1.0.0"));
    assert.ok(!text.includes("2.0.0"));
    assert.ok(!text.includes("3.0.0"));
  });
});
