import { describe, expect, it } from "vitest";

import { jsonResponse } from "../response";

describe("reponses HTTP", () => {
  it("impose les en-tetes de securite meme si un gestionnaire les surcharge", () => {
    const reponse = jsonResponse(
      { valeur: 1 },
      {
        requestId: "req-attendu",
        headers: {
          "Cache-Control": "public, max-age=3600",
          "X-Frame-Options": "SAMEORIGIN",
          "X-Content-Type-Options": "sniff",
          "X-Request-Id": "req-forge",
        },
      }
    );

    expect(reponse.headers.get("cache-control")).toBe("no-store");
    expect(reponse.headers.get("x-frame-options")).toBe("DENY");
    expect(reponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(reponse.headers.get("x-request-id")).toBe("req-attendu");
  });
});
