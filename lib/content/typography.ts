interface Node { type: string; value?: string; children?: Node[] }

/** "Straight" quotes to “curly” ones. */
export const curly = (text: string) => text.replace(/(^|[\s([—–-])"/g, "$1“").replace(/"/g, "”");

/** Authors type plain quotes, readers see proper ones. Code stays as it is. */
export function curlyQuotes() {
  return function walk(node: Node) {
    if (node.type === "text" && node.value) node.value = curly(node.value);
    node.children?.forEach(walk);
  };
}
