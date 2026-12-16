import { describe, expect, it } from "vitest";

import { assainirNomAffichage, detecterMime } from "./schema";

describe("détection de type MIME par octets magiques", () => {
  it("reconnaît un PDF par son en-tête %PDF", () => {
    expect(detecterMime(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe(
      "application/pdf"
    );
  });

  it("reconnaît un PNG, un JPEG et un WEBP", () => {
    expect(detecterMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe("image/png");
    expect(detecterMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    const webp = new Uint8Array(12);
    webp.set([0x52, 0x49, 0x46, 0x46], 0);
    webp.set([0x57, 0x45, 0x42, 0x50], 8);
    expect(detecterMime(webp)).toBe("image/webp");
  });

  it("refuse un exécutable ou un HTML déguisé : le Content-Type déclaré ne suffit jamais", () => {
    // En-tête ELF d'un binaire Linux.
    expect(detecterMime(new Uint8Array([0x7f, 0x45, 0x4c, 0x46]))).toBeNull();
    // MZ (exécutable Windows).
    expect(detecterMime(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBeNull();
    // "<html>" déguisé en .pdf.
    expect(
      detecterMime(new TextEncoder().encode("<html><script>alert(1)</script></html>"))
    ).toBeNull();
    // Script shell renommé .png.
    expect(detecterMime(new TextEncoder().encode("#!/bin/sh\nrm -rf /\n"))).toBeNull();
    expect(detecterMime(new Uint8Array(0))).toBeNull();
  });
});

describe("assainissement du nom d'affichage", () => {
  it("retire les répertoires, caractères de contrôle et bornes la longueur", () => {
    expect(assainirNomAffichage("../../etc/passwd.pdf")).toBe("passwd.pdf");
    expect(assainirNomAffichage("C:\\Users\\vol\\plan.dwg")).toBe("plan.dwg");
    expect(assainirNomAffichage("mon\u0000plan\u001f.pdf")).toBe("monplan.pdf");
    expect(assainirNomAffichage("   villa-bonapriso.PDF   ")).toBe("villa-bonapriso.PDF");
    expect(assainirNomAffichage("a".repeat(300) + ".pdf")).toHaveLength(120);
    expect(assainirNomAffichage("")).toBe("fichier");
  });
});
