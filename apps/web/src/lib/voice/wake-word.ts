/**
 * Wake-word matching for the background speech recogniser.
 *
 * Kept apart from the hook that drives recognition so the matching rules can be reasoned
 * about (and exercised) on their own — every "the wake word is dead" report so far turned out
 * to be a matching problem, not a recognition problem.
 */

/**
 * Serbian Cyrillic → Latin, the standard one-to-one mapping (digraphs included).
 *
 * This is the fix for the wake word being completely deaf in Serbian: Chrome's `sr-RS`
 * recogniser transcribes in Cyrillic ("Хеј Нова"), the keyword is typed in Latin ("hey nova"),
 * and the old normaliser dropped every character outside `a-z` — so the whole transcript
 * collapsed to an empty string and nothing could ever match.
 */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i',
  ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's',
};

/** `đ` has no NFD decomposition, so the generic diacritic strip below never reaches it. */
const LATIN_SPECIAL: Record<string, string> = { đ: 'dj', ð: 'dj', ł: 'l', ø: 'o' };

/** Lowercase, transliterate, strip diacritics, and reduce to letters, digits and spaces. */
export function normalize(text: string): string {
  const folded = Array.from(text.toLowerCase())
    .map((char) => CYRILLIC_TO_LATIN[char] ?? LATIN_SPECIAL[char] ?? char)
    .join('');
  return folded
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toTokens(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

/** Filler words people put in front of the name ("hey Nova", "hej Nova", "ok Nova"). They are
 *  stripped from both sides of the comparison so the name alone is enough to wake the assistant. */
const GREETING_WORDS = new Set([
  'hey', 'hej', 'hay', 'ej', 'aj', 'hi', 'hello', 'halo', 'alo', 'yo',
  'ok', 'oke', 'okej', 'okay', 'hola',
]);

/** Drop leading greeting fillers, but never the last token (that's the name itself). */
function stripGreeting(tokens: string[]): string[] {
  let i = 0;
  while (i < tokens.length - 1 && GREETING_WORDS.has(tokens[i])) i++;
  return tokens.slice(i);
}

/** Levenshtein distance — only ever used on short single words. */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length];
}

function within(spoken: string, target: string, tolerance: number): boolean {
  if (Math.abs(spoken.length - target.length) > tolerance) return false;
  return editDistance(spoken, target) <= tolerance;
}

/** Tolerance scales with word length: no fuzzing on tiny words, 2 edits from 7 chars up. */
function soundsLike(spoken: string, target: string): boolean {
  return within(spoken, target, target.length >= 7 ? 2 : target.length >= 4 ? 1 : 0);
}

/**
 * The name on its own is a much weaker signal than "greeting + name", so it gets a stricter
 * tolerance. Without this, a 4-letter name like "Nova" also fires on "sova", "nove" and "novo"
 * — and "nova" means "new" in Serbian, so the assistant woke up mid-sentence.
 */
function isTheName(spoken: string, name: string): boolean {
  return within(spoken, name, name.length >= 8 ? 2 : name.length >= 6 ? 1 : 0);
}

/**
 * Does `transcript` contain the wake word?
 *
 * Free-form dictation almost never returns a name cleanly — "Nova" comes back as "Nova,",
 * "nova.", "no va" or (in Serbian) "Нова", and a Serbian recogniser writes the greeting as
 * "hej", not "hey". Demanding the exact configured phrase ("hey nova") is why the wake word
 * appeared dead. So: the transcript is transliterated to Latin first, the greeting is optional
 * on both sides, every word is matched with a small edit-distance tolerance, a name split
 * across tokens is rejoined, and the name on its own is enough to trigger.
 */
export function matchesWakeWord(transcript: string, keyword: string): boolean {
  const spoken = toTokens(transcript);
  const target = stripGreeting(toTokens(keyword));
  if (!spoken.length || !target.length) return false;
  const name = target[target.length - 1];

  // A multi-word trigger ("computer wake up") is matched as a phrase. Note the padding: an
  // unpadded `includes` matched the name inside unrelated words, so "inovacija" woke it up.
  if (target.length > 1) {
    const phrase = target.join(' ');
    if (` ${normalize(transcript)} `.includes(` ${phrase} `)) return true;
    for (let i = 0; i + target.length <= spoken.length; i++) {
      if (target.every((word, j) => soundsLike(spoken[i + j], word))) return true;
    }
  }

  // The name itself — with or without the greeting, which is what people actually say. Skipped
  // for very short names, where anything fuzzy would collide with ordinary speech.
  if (name.length < 4) return false;
  if (spoken.some((word) => isTheName(word, name))) return true;

  // The recogniser sometimes splits a name it doesn't know into pieces ("no va", "no wa").
  // Only adjacent tokens are rejoined, and the join has to *be* the name — searching for the
  // name inside the whole de-spaced transcript would fire on "inovacija" or "renovation".
  for (let size = 2; size <= 3; size++) {
    for (let i = 0; i + size <= spoken.length; i++) {
      if (isTheName(spoken.slice(i, i + size).join(''), name)) return true;
    }
  }

  return false;
}

/** True if any of the configured trigger phrases is in the transcript. */
export function matchesAnyWakeWord(transcript: string, keywords: string[]): boolean {
  return keywords.some((keyword) => matchesWakeWord(transcript, keyword));
}
