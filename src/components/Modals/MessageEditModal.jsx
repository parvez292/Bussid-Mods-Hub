import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * MessageEditModal — migrated 1:1 from the original index.html markup (ids: msg-edit-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function MessageEditModal() {
  return (
    <div id="msg-edit-modal" className="modal-backdrop hidden">
      <div className="modal-sheet" style={{ maxWidth: "420px" }}>
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "16px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "12px" }}
        >
          <i className="fas fa-edit"></i>
          {" Edit Message"}
        </div>
        {" "}
        <textarea id="msg-edit-inp" className="inp" rows="3" maxLength="1000" />
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { closeMsgActionModal() })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
          {" "}
          <button
            className="btn btn-primary"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { saveEditedMessage() })}
          >
            <i className="fas fa-check"></i>
            {" Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(MessageEditModal);
