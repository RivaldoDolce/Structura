import { describe, expect, it } from "vitest";

import { serialiserJsonLd } from "../json-ld";

describe("sérialisation JSON-LD", () => {
  it("neutralise une fermeture de balise script dans les données", () => {
    const donnees = {
      nom: "</script><script>alert(1)</script>",
      url: "https://structura.test/?a=1&b=2",
      texte: "ligne\u2028séparée",
    };

    const sortie = serialiserJsonLd(donnees);

    expect(sortie).not.toContain("</script>");
    expect(sortie).not.toContain("<");
    expect(sortie).toContain("\\u003c/script\\u003e");
    expect(sortie).toContain("\\u0026");
    expect(sortie).toContain("\\u2028");
    expect(JSON.parse(sortie)).toEqual(donnees);
  });
});
