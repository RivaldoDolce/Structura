/**
 * Sérialise des données structurées destinées à une balise script. Les
 * guillemets sont déjà échappés par JSON.stringify, mais pas les chevrons :
 * une valeur contenant `</script>` fermerait la balise et permettrait une
 * injection HTML. Les séquences \uXXXX restent du JSON valide et sont
 * décodées normalement par les consommateurs.
 */
export function serialiserJsonLd(valeur: unknown): string {
  return (JSON.stringify(valeur) ?? "null")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
