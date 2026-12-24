/**
 * Unicode Devanagari hygiene utilities:
 * 1. Detects legacy non-Unicode / detached-matra PDF text extractions.
 * 2. Strips orphan combining marks (virama, vowel matras, anusvara/visarga
 *    without a valid Devanagari base) that force Unicode renderers to display
 *    dotted circles (◌ U+25CC) between Sanskrit words.
 */

function isDevanagariConsonant(cp: number): boolean {
  return (
    (cp >= 0x0915 && cp <= 0x0939) ||
    (cp >= 0x0958 && cp <= 0x095f) ||
    (cp >= 0x0978 && cp <= 0x097f)
  );
}

function isDevanagariIndependentVowelOrSignBase(cp: number): boolean {
  return (
    (cp >= 0x0904 && cp <= 0x0914) ||
    cp === 0x0950 || // Om
    cp === 0x0960 ||
    cp === 0x0961 ||
    (cp >= 0x0972 && cp <= 0x0977)
  );
}

function isDependentVowelMatra(cp: number): boolean {
  return (
    cp === 0x093a ||
    cp === 0x093b ||
    (cp >= 0x093e && cp <= 0x094c) ||
    cp === 0x094e ||
    cp === 0x094f ||
    (cp >= 0x0955 && cp <= 0x0957) ||
    cp === 0x0962 ||
    cp === 0x0963
  );
}

function isChandrabinduAnusvaraVisarga(cp: number): boolean {
  return cp >= 0x0900 && cp <= 0x0903;
}

function isVedicTone(cp: number): boolean {
  return cp >= 0x0951 && cp <= 0x0954;
}

/**
 * Removes orphan Devanagari combining characters and literal dotted circles
 * that cannot form a valid Devanagari akshara cluster in Unicode.
 * Preserves all well-formed Sanskrit conjuncts, matras, chandrabindu, anusvara, and visarga.
 */
export function stripOrphanDevanagariMarks(input: string): string {
  if (!input) return "";
  const normalized = input
    .normalize("NFC")
    .replace(/\u25CC/g, "")
    .replace(/[\u200B\uFEFF]/g, "");

  type ClusterState = "none" | "consonant" | "vowel" | "matra" | "halant" | "nasal";
  let state: ClusterState = "none";
  let out = "";

  const chars = Array.from(normalized);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0) ?? 0;

    if (cp === 0x093c) {
      // Nukta only valid directly after a consonant
      if (state === "consonant") {
        out += ch;
      }
      continue;
    }

    if (cp === 0x094d) {
      // Virama/Halant only valid directly after a consonant
      if (state === "consonant") {
        out += ch;
        state = "halant";
      }
      continue;
    }

    if (isDependentVowelMatra(cp)) {
      // Matra only valid after a consonant (never after space, halant, vowel, or another matra)
      if (state === "consonant") {
        out += ch;
        state = "matra";
      }
      continue;
    }

    if (isChandrabinduAnusvaraVisarga(cp)) {
      // Anusvara/Visarga/Chandrabindu valid after consonant, independent vowel, or matra
      if (state === "consonant" || state === "vowel" || state === "matra") {
        out += ch;
        state = "nasal";
      }
      continue;
    }

    if (isVedicTone(cp)) {
      if (state !== "none" && state !== "halant") {
        out += ch;
      }
      continue;
    }

    if (cp === 0x200d || cp === 0x200c) {
      // Keep ZWJ/ZWNJ only inside consonant-halant ligatures
      if (state === "halant") {
        out += ch;
      }
      continue;
    }

    out += ch;
    if (isDevanagariConsonant(cp)) {
      state = "consonant";
    } else if (isDevanagariIndependentVowelOrSignBase(cp)) {
      state = "vowel";
    } else {
      state = "none";
    }
  }

  return out.replace(/[ \t]{2,}/g, " ").trim();
}

/**
 * Returns true when extracted PDF Devanagari contains detached vowel signs,
 * broken halants, or literal dotted circles indicative of legacy PDF font encodings.
 */
export function hasCorruptedDevanagari(text: string): boolean {
  if (!text) return false;
  if (text.includes("\u25CC")) return true;

  // Combining mark directly at start or after whitespace/punctuation (produces ◌)
  const detachedMarks = text.match(
    /(?:^|[\s.,!?;:'"()\-–—।॥])[\u0900-\u0903\u093C\u093E-\u094F\u0955-\u0957\u0962\u0963]/g
  );
  if ((detachedMarks?.length ?? 0) >= 2) {
    return true;
  }

  // Halant followed by space+combining mark, or halant followed directly by combining mark/halant
  if (
    /\u094D\s*[\u0900-\u0903\u093C\u093E-\u094F\u0955-\u0957\u0962\u0963]/.test(
      text
    )
  ) {
    return true;
  }

  // Two dependent vowel matras stacked directly on each other
  if (/[\u093E-\u094C\u0962\u0963][\u093E-\u094F]/.test(text)) {
    return true;
  }

  return false;
}

export function cleanDevanagariOptional(text?: string): string | undefined {
  if (typeof text !== "string") return text;
  return stripOrphanDevanagariMarks(text);
}
