/**
 * Helpers that let the migrated JSX keep the ORIGINAL inline-handler semantics.
 *
 * The original markup used inline attributes such as  onclick="openPost(this.dataset.id)".
 * Those handlers rely on three things that a plain arrow function would lose:
 *   1. `this` === the element the handler is attached to
 *   2. an `event` variable
 *   3. `return false` cancelling the default action
 * `legacy()` restores all three. Bare identifiers inside the handlers (openPost, $, …)
 * resolve against `window`, because the legacy scripts are classic scripts (see index.html).
 */
export function legacy(fn) {
  return function handler(event) {
    const result = fn.call(event.currentTarget, event);
    if (result === false) event.preventDefault();
  };
}

/**
 * Attach a NATIVE DOM listener via a ref callback.
 * Used where React's synthetic event differs from the browser's: React's `onChange`
 * fires on every keystroke for text inputs, whereas the original `onchange=""`
 * fires only when the value is committed (blur / Enter).
 */
export function nativeOn(type, fn) {
  return function ref(el) {
    if (!el) return;
    el.addEventListener(type, function (event) {
      const result = fn.call(el, event);
      if (result === false) event.preventDefault();
    });
  };
}
