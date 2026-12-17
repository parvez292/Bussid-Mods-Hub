import { memo } from 'react';

/**
 * Toast — migrated 1:1 from the original index.html markup (ids: toast).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function Toast() {
  return (
    <div id="toast"></div>
  );
}

export default memo(Toast);
