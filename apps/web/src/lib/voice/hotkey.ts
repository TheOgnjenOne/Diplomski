/**
 * Push-to-talk hotkeys, stored as a canonical string like `Ctrl+Space` or `Alt+KeyV`.
 *
 * The main key is a physical `KeyboardEvent.code`, not `key`: `key` changes with the keyboard
 * layout and with which modifiers are held, so a combo recorded on one layout would stop
 * matching on another.
 */

/** Modifier order is fixed so the same combo always serialises to the same string. */
const MODIFIER_ORDER = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const;

const MODIFIER_CODES = new Set([
  'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight',
  'ShiftLeft', 'ShiftRight',
  'MetaLeft', 'MetaRight',
]);

/**
 * Space alone: it is the key people reach for without being told, and holding it is the whole
 * point of push-to-talk. Ctrl+Space was the old default and turned out to be a poor one — some
 * IMEs and Windows shortcuts eat it, so the hold silently never arrived.
 */
export const DEFAULT_PUSH_TO_TALK_KEY = 'Space';

export interface KeyLike {
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}

/** True while the pressed key is only a modifier — not yet a usable combo on its own. */
export function isModifierOnly(code: string): boolean {
  return MODIFIER_CODES.has(code);
}

/** Serialise a key event into the stored form, e.g. `Ctrl+Shift+KeyV`. */
export function comboFromEvent(event: KeyLike): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (event.metaKey) parts.push('Meta');
  parts.push(event.code);
  return parts.join('+');
}

/** The physical key of a combo, without its modifiers. */
export function mainKeyOf(combo: string): string {
  const parts = combo.split('+');
  return parts[parts.length - 1] ?? '';
}

function modifiersOf(combo: string): Set<string> {
  const parts = combo.split('+');
  return new Set(parts.slice(0, -1));
}

/** Does this keydown match the combo exactly, modifiers included? */
export function matchesCombo(event: KeyLike, combo: string): boolean {
  if (!combo) return false;
  if (event.code !== mainKeyOf(combo)) return false;
  const wanted = modifiersOf(combo);
  return (
    event.ctrlKey === wanted.has('Ctrl') &&
    event.altKey === wanted.has('Alt') &&
    event.shiftKey === wanted.has('Shift') &&
    event.metaKey === wanted.has('Meta')
  );
}

/**
 * Does this keyup end the combo? Only the main key counts. Letting go of Ctrl a moment before
 * Space is normal — treating that as the end of the turn cut people off mid-sentence, since
 * the main key's own keyup always arrives afterwards and ends the hold properly.
 */
export function releasesCombo(event: { code: string }, combo: string): boolean {
  if (!combo) return false;
  return event.code === mainKeyOf(combo);
}

/** Human-readable label for the UI, e.g. `Ctrl + Space` or `Alt + V`. */
export function formatCombo(combo: string): string {
  if (!combo) return '—';
  const parts = combo.split('+');
  const main = parts.pop() ?? '';
  const pretty = main
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace(/^Numpad/, 'Num ')
    .replace(/^Arrow/, '')
    .replace(/^Backquote$/, '`')
    .replace(/^Semicolon$/, ';')
    .replace(/^Backslash$/, '\\')
    .replace(/^Bracket(Left|Right)$/, (_m, side: string) => (side === 'Left' ? '[' : ']'));
  return [...parts, pretty].join(' + ');
}

/** Text fields must keep their keystrokes — never steal a hotkey from someone who is typing. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Reject combos that would swallow ordinary typing (a bare letter or digit). */
export function isSafeCombo(combo: string): boolean {
  const main = mainKeyOf(combo);
  if (!main || isModifierOnly(main)) return false;
  const hasModifier = combo.includes('+');
  if (hasModifier) return true;
  // Without a modifier, only keys that are never typed as content. Space is on the list
  // because it is the hold-to-talk key people reach for, and it is safe here: typing is
  // already excluded by `isEditableTarget`, and `usesSpaceKey` covers the controls that
  // would otherwise be activated by it.
  return /^(Space|F\d{1,2}|Insert|ScrollLock|Pause)$/.test(main);
}

/** Controls that a bare Space would operate — a push-to-talk hold must not press them. */
export function usesSpaceKey(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || tag === 'DETAILS') return true;
  const role = target.getAttribute('role');
  return role === 'button' || role === 'checkbox' || role === 'switch' || role === 'radio';
}
