import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * MessageActionModal — migrated 1:1 from the original index.html markup (ids: msg-action-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function MessageActionModal() {
  return (
    <div id="msg-action-modal" className="modal-backdrop hidden">
      <div className="modal-sheet" style={{ maxWidth: "380px" }}>
        <div className="modal-handle"></div>
        {" "}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <button
            className="opt-sheet-btn"
            id="msg-edit-opt-btn"
            onClick={legacy(function (event) { openEditMessageModal() })}
          >
            <i className="fas fa-edit"></i>
            {" Edit Message"}
          </button>
          {" "}
          <button
            className="opt-sheet-btn"
            style={{ color: "var(--danger)" }}
            onClick={legacy(function (event) { deleteMessageForEveryone() })}
          >
            <i className="fas fa-trash"></i>
            {" Delete for Everyone"}
          </button>
          {" "}
          <button
            className="opt-sheet-btn"
            onClick={legacy(function (event) { closeMsgActionModal() })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(MessageActionModal);
