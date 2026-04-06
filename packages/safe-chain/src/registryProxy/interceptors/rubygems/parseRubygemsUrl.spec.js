import { describe, it } from "node:test";
import assert from "node:assert";
import {
  parseRubygemsPackageUrl,
  parseGemFilename,
  parseCompactIndexInfoUrl,
} from "./parseRubygemsUrl.js";

describe("parseRubygemsPackageUrl", () => {
  it("parses a standard gem URL", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/rails-7.1.3.gem",
        "rubygems.org"
      ),
      { packageName: "rails", version: "7.1.3" }
    );
  });

  it("parses a gem with multi-part version", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/rake-13.0.6.gem",
        "rubygems.org"
      ),
      { packageName: "rake", version: "13.0.6" }
    );
  });

  it("parses a platform-specific gem (x86_64-linux)", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/nokogiri-1.14.0-x86_64-linux.gem",
        "rubygems.org"
      ),
      { packageName: "nokogiri", version: "1.14.0" }
    );
  });

  it("parses a platform-specific gem (aarch64-linux)", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/grpc-1.62.0-aarch64-linux.gem",
        "rubygems.org"
      ),
      { packageName: "grpc", version: "1.62.0" }
    );
  });

  it("parses a platform-specific gem (java)", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/ffi-1.15.5-java.gem",
        "rubygems.org"
      ),
      { packageName: "ffi", version: "1.15.5" }
    );
  });

  it("parses a platform-specific gem (x64-mingw-ucrt)", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/ffi-1.15.5-x64-mingw-ucrt.gem",
        "rubygems.org"
      ),
      { packageName: "ffi", version: "1.15.5" }
    );
  });

  it("parses a gem with hyphens in the name", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/my-cool-gem-1.0.0.gem",
        "rubygems.org"
      ),
      { packageName: "my-cool-gem", version: "1.0.0" }
    );
  });

  it("parses a gem with underscores in the name", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/my_cool_gem-2.3.1.gem",
        "rubygems.org"
      ),
      { packageName: "my_cool_gem", version: "2.3.1" }
    );
  });

  it("parses a pre-release version", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/rails-7.2.0.alpha.gem",
        "rubygems.org"
      ),
      { packageName: "rails", version: "7.2.0.alpha" }
    );
  });

  it("returns undefined for non-gem URLs", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/versions",
        "rubygems.org"
      ),
      { packageName: undefined, version: undefined }
    );
  });

  it("returns undefined for /info/ URLs", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://index.rubygems.org/info/rails",
        "index.rubygems.org"
      ),
      { packageName: undefined, version: undefined }
    );
  });

  it("returns undefined when registry is empty", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/rails-7.0.0.gem",
        ""
      ),
      { packageName: undefined, version: undefined }
    );
  });

  it("returns undefined for invalid URLs", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl("not-a-url", "rubygems.org"),
      { packageName: undefined, version: undefined }
    );
  });

  it("handles URL-encoded gem names", () => {
    assert.deepEqual(
      parseRubygemsPackageUrl(
        "https://rubygems.org/gems/my%2Dgem-1.0.0.gem",
        "rubygems.org"
      ),
      { packageName: "my-gem", version: "1.0.0" }
    );
  });
});

describe("parseGemFilename", () => {
  it("parses simple name-version", () => {
    assert.deepEqual(parseGemFilename("rails-7.1.3"), {
      packageName: "rails",
      version: "7.1.3",
    });
  });

  it("strips x86_64-linux platform", () => {
    assert.deepEqual(parseGemFilename("nokogiri-1.14.0-x86_64-linux"), {
      packageName: "nokogiri",
      version: "1.14.0",
    });
  });

  it("strips universal-darwin platform", () => {
    assert.deepEqual(parseGemFilename("ffi-1.15.5-universal-darwin"), {
      packageName: "ffi",
      version: "1.15.5",
    });
  });

  it("returns undefined for no dash", () => {
    assert.deepEqual(parseGemFilename("nodash"), {
      packageName: undefined,
      version: undefined,
    });
  });

  it("returns undefined when version doesn't start with digit", () => {
    assert.deepEqual(parseGemFilename("some-thing"), {
      packageName: undefined,
      version: undefined,
    });
  });
});

describe("parseCompactIndexInfoUrl", () => {
  it("parses /info/<gem> URL", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://index.rubygems.org/info/rails"),
      { packageName: "rails" }
    );
  });

  it("parses URL-encoded gem name", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://index.rubygems.org/info/my%2Dgem"),
      { packageName: "my-gem" }
    );
  });

  it("returns undefined for /versions URL", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://index.rubygems.org/versions"),
      { packageName: undefined }
    );
  });

  it("returns undefined for /names URL", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://index.rubygems.org/names"),
      { packageName: undefined }
    );
  });

  it("returns undefined for gem download URL", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://rubygems.org/gems/rails-7.0.0.gem"),
      { packageName: undefined }
    );
  });

  it("returns undefined for deeper paths", () => {
    assert.deepEqual(
      parseCompactIndexInfoUrl("https://index.rubygems.org/info/rails/extra"),
      { packageName: undefined }
    );
  });

  it("returns undefined for invalid URLs", () => {
    assert.deepEqual(parseCompactIndexInfoUrl("not-a-url"), {
      packageName: undefined,
    });
  });
});
