import { resolveRailForMsisdn, normalizeMsisdn } from "../../src/orchestration/router";
import { UnknownProviderError } from "../../src/utils/errors";

describe("normalizeMsisdn", () => {
  it("strips spaces, dashes, and the plus sign", () => {
    expect(normalizeMsisdn("+211 920-123-456")).toBe("211920123456");
  });
});

describe("resolveRailForMsisdn", () => {
  it("routes MTN South Sudan numbers to mtn_momo", () => {
    expect(resolveRailForMsisdn("+211920123456")).toBe("mtn_momo");
  });

  it("throws UnknownProviderError for unrecognized prefixes", () => {
    expect(() => resolveRailForMsisdn("+15551234567")).toThrow(UnknownProviderError);
  });
});
