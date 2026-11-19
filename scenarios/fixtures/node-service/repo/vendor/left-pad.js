/* Vendored copy of left-pad 1.3.0 (WTFPL). Do not modify; update by re-vendoring. */
module.exports = function leftPad(str, len, ch) { str = String(str); while (str.length < len) str = (ch || ' ') + str; return str; };
