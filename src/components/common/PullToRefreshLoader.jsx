import { memo } from 'react';

/**
 * PullToRefreshLoader — migrated 1:1 from the original index.html markup (ids: ptr-loader).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function PullToRefreshLoader() {
  return (
    <div
      id="ptr-loader"
      style={{ textAlign: "center", height: "0", overflow: "hidden", transition: "height 0.2s", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)" }}
    >
      <i className="fas fa-bus spin" style={{ border: "none", fontSize: "24px" }}></i>
    </div>
  );
}

export default memo(PullToRefreshLoader);
