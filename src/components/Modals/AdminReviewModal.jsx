import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * AdminReviewModal — migrated 1:1 from the original index.html markup (ids: adm-review-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function AdminReviewModal() {
  return (
    <div id="adm-review-modal" className="modal-backdrop hidden">
      <div
        className="modal-sheet"
        style={{ padding: "0", maxHeight: "92vh", display: "flex", flexDirection: "column" }}
      >
        <div className="modal-handle" style={{ margin: "14px auto 10px" }}></div>
        {" "}
        <div
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px 10px" }}
        >
          <div
            style={{ fontSize: "16px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
          >
            <i
              className="fas fa-magnifying-glass"
              style={{ color: "var(--accent)", marginRight: "6px" }}
            ></i>
            Review Submission
          </div>
          {" "}
          <button
            className="icon-btn"
            onClick={legacy(function (event) { admCloseReviewModal() })}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
        {" "}
        <div id="adm-review-content" style={{ overflowY: "auto", flex: "1" }}></div>
        {" "}
        <div
          id="adm-review-actions"
          style={{ display: "flex", gap: "10px", padding: "14px 18px", borderTop: "1px solid var(--border)" }}
        ></div>
      </div>
    </div>
  );
}

export default memo(AdminReviewModal);
