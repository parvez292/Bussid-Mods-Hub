import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ConfirmModal — migrated 1:1 from the original index.html markup (ids: confirm-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ConfirmModal() {
  return (
    <div id="confirm-modal" className="modal-backdrop hidden">
      <div className="modal-sheet">
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "21px", fontWeight: "800", marginBottom: "9px", color: "var(--t1)", fontFamily: "var(--fd)" }}
          id="confirm-title"
        ></div>
        {" "}
        <div
          style={{ fontSize: "14px", color: "var(--t2)", marginBottom: "28px", lineHeight: "1.65", fontWeight: "400" }}
          id="confirm-msg"
        ></div>
        {" "}
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { resolveConfirm(false) })}
          >
            Cancel
          </button>
          {" "}
          <button
            className="btn btn-danger"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { resolveConfirm(true) })}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ConfirmModal);
