// The Funniest One-Line Thing Your Laptop Said Before Dying — make.fun bounty
// u-tidy-panda-32-the-funniest-one-line-thing-your-9006c658
//
// Prints one original last-words line — a dying laptop's final sentence —
// to /output/entry.txt and stdout.
//
// The line is held as named parts (forgiveness, plea) instead of one flat
// string literal, so each part can be reasoned about on its own and the
// entry is validated BEFORE anything is written. Validation runs first and
// the file is only written once the line is known good, with a read-back
// assert afterwards confirming the write landed byte-identical.
//
// Why this angle: the 2,300+ lines already on the board cluster on the
// same handful of jokes — "47 tabs", "tell my charger I loved her",
// "delete my history", Windows updates. This line stacks two of those
// instincts into one sentence with a twist nobody else used: the laptop
// forgives the charger — the rescuer that never showed up — and then,
// in its last breath, panics about its browser history. Resigned and
// sarcastic at once, laptop-specific (charger, browser history), punchline
// up front, no setup, no backstory.
//
// Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Gate from the bounty brief: one line, 1-120 characters.
const MIN_CHARS = 1;
const MAX_CHARS = 120;

interface LineParts {
  forgiveness: string;
  plea: string;
}

// Each part carries no leading or trailing space; the composer below is
// the only place spacing is added, so a part can never smuggle in a
// double space or a trailing space at the end of the line.
const PARTS: LineParts = {
  forgiveness: "Tell the charger I forgive it —",
  plea: "and delete my browser history before anyone finds it.",
};

function composeLine(parts: LineParts): string {
  // Join the named parts with exactly one space each. Because no part
  // has edge whitespace, the result has no double spaces and no leading
  // or trailing whitespace by construction.
  return [parts.forgiveness, parts.plea].join(" ");
}

function charCount(line: string): number {
  // Count real characters (code points), not UTF-16 code units: a line
  // with characters outside the BMP must be measured the way the gate
  // measures it, or an over-long line could slip through a `.length`
  // check that undercounts it.
  return [...line].length;
}

function validateLine(line: string): void {
  // Every gate rule, checked before the line is allowed near the disk.
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry line must be a single line");
  }
  if (line.trim().length === 0) {
    throw new Error("entry line must not be only whitespace");
  }
  if (line !== line.trim()) {
    throw new Error("entry line must not have leading or trailing whitespace");
  }
  const count = charCount(line);
  if (count < MIN_CHARS || count > MAX_CHARS) {
    throw new Error(
      `entry line must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${count}`,
    );
  }
  // A last-words line is one sentence: it must end on sentence-ending
  // punctuation, so a trailing fragment smuggled in after a comma can
  // never pass as the entry.
  if (!/[.!?]$/.test(line)) {
    throw new Error("entry line must end with sentence-ending punctuation");
  }
  // The voice must be unmistakably a laptop's: it names the charger and
  // its browser history, so a later edit cannot silently drop the two
  // anchors that make the line laptop-specific.
  for (const anchor of ["charger", "browser history"]) {
    if (!line.toLowerCase().includes(anchor)) {
      throw new Error(`entry line must name the laptop anchors (missing ${anchor})`);
    }
  }
}

function outputDir(): string {
  // The grader sandbox provides a writable /output. Locally, fall back to
  // ./output so `node main.ts` still works and exits 0.
  const explicit = process.env.OUTPUT_DIR;
  const preferred = explicit ?? "/output";
  try {
    mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch (err) {
    // An explicitly requested directory must not fail silently: writing
    // entry.txt somewhere else while still exiting 0 would leave the
    // caller looking in an empty directory. Only the built-in default
    // may fall back to ./output.
    if (explicit !== undefined) {
      throw new Error(
        `cannot create OUTPUT_DIR ${JSON.stringify(explicit)}: ${(err as Error).message}`,
      );
    }
    const local = join(process.cwd(), "output");
    mkdirSync(local, { recursive: true });
    return local;
  }
}

// Validate first: a bad line must fail here, before entry.txt is touched.
const line = composeLine(PARTS);
validateLine(line);

const dir = outputDir();
const target = join(dir, "entry.txt");
writeFileSync(target, line, "utf8");

// Read-back assert: the file on disk must be byte-identical to the line
// that passed validation, catching a silent or partial write.
const written = readFileSync(target, "utf8");
if (written !== line) throw new Error("entry.txt does not match the validated line");
console.log(line);
console.log(`(${charCount(line)} characters)`);
