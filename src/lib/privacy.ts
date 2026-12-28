import { Problem } from "./config";

// Pattern checks are deliberately local. Never include matched values in errors.
const indicators: [string, RegExp][] = [
  [
    "password or secret",
    /\b(?:password|passwd|pwd|passcode|secret|api[_ -]?key|access[_ -]?token)["']?\s*(?:[:=]|\bis\b)\s*["']?\S+|\bBearer\s+[\w.-]{10,}|-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:AIza[\w-]{30,}|gh[pousr]_\w{20,}|sk-[\w-]{16,}|sb_secret_[\w-]{12,})/i,
  ],
  ["payment card number", /(?<![\w-])(?:\d[ -]?){12,18}\d(?![\w-])/],
  [
    "personal ID",
    /\b(?:sin|ssn|social (?:insurance|security) number|passport|driver'?s licen[cs]e|employee id)\s*(?:number|no\.?)?\s*[:#=-]?\s*[a-z]{0,3}\d{3,}|\b\d{3}[- ]\d{2}[- ]\d{4}\b|(?<![\w-])\d{3}[ -]?\d{3}[ -]?\d{3}(?![\w-])/i,
  ],
  ["email address", /[\w.+-]{1,64}@[\w.-]{1,253}\.[a-z]{2,}/i],
  [
    "phone number",
    /(?<![\w-])(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}(?![\w-])/,
  ],
];
export function checkPrivacy(value: string) {
  const text = value
    .normalize("NFKC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ");
  for (const [label, pattern] of indicators) {
    if (pattern.test(text))
      throw new Problem(
        "Possible " +
          label +
          " detected. Remove it and use fictional examples only.",
        422,
      );
  }
}
