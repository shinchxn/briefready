import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  enforceRateLimit,
  resetIpRateLimitForTests,
  verifySignedRateCookie,
} from "../../src/lib/security/rateLimit";
import {
  checkCloudQuota,
  recordCloudCall,
  resetQuotaBreakerForTests,
} from "../../src/lib/security/quotaBreaker";
import { POST as reviewPOST } from "../../src/app/api/v1/brief-reviews/route";

describe("Rate Limit, Signed Cookie & Quota Breaker Security", () => {
  it("rejects forged, truncated, and tampered br_rl cookies", () => {
    assert.equal(verifySignedRateCookie(null), null);
    assert.equal(verifySignedRateCookie("onlyonepart"), null);
    assert.equal(verifySignedRateCookie("ZmFrZTp0ZXN0.bad_sig"), null);
  });

  it("blocks 11th request in same session cookie with 429 + Retry-After", async () => {
    resetIpRateLimitForTests();
    resetQuotaBreakerForTests();
    process.env.RATE_LIMIT_SESSION_PER_HOUR = "10";

    let cookieHeader = "";
    for (let i = 0; i < 10; i++) {
      const rl = enforceRateLimit(
        new Request("http://localhost:3000/api/v1/brief-reviews", {
          method: "POST",
          headers: { cookie: cookieHeader },
        })
      );
      assert.equal(rl.allowed, true);
      cookieHeader = rl.setCookieHeader.split(";")[0];
    }

    const res = await reviewPOST(
      new Request("http://localhost:3000/api/v1/brief-reviews", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({ text: "Build a clean 5-page website by March 20." }),
      })
    );
    assert.equal(res.status, 429);
    assert.ok(res.headers.get("retry-after"));
    const json = await res.json();
    assert.equal(json.error.code, "RATE_LIMITED");
    assert.equal(json.error.fallbackAvailable, true);
  });

  it("returns 503 DAILY_QUOTA_REACHED with fallbackAvailable=true when cap hits", async () => {
    resetIpRateLimitForTests();
    resetQuotaBreakerForTests();
    process.env.DAILY_CLOUD_CALL_CAP = "1";
    recordCloudCall();

    assert.equal(checkCloudQuota().allowed, false);
    const res = await reviewPOST(
      new Request("http://localhost:3000/api/v1/brief-reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "Build a clean 5-page website by March 20." }),
      })
    );
    assert.equal(res.status, 503);
    const json = await res.json();
    assert.equal(json.error.code, "DAILY_QUOTA_REACHED");
    assert.equal(json.error.fallbackAvailable, true);

    process.env.DAILY_CLOUD_CALL_CAP = "500";
    resetQuotaBreakerForTests();
  });
});