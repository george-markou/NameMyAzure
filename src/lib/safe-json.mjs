// JSON for <script type="application/json"> blocks: escapes characters that could close the
// script element or start HTML, so upstream text can never break out of the data block.
export const safeJson = (x) =>
  JSON.stringify(x)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
