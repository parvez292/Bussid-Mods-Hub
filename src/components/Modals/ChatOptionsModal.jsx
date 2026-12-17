import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ChatOptionsModal — migrated 1:1 from the original index.html markup (ids: chat-options-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ChatOptionsModal() {
  return (
    <div id="chat-options-modal" className="modal-backdrop hidden">
      <div className="modal-sheet" style={{ maxWidth: "380px" }}>
        <div className="modal-handle"></div>
        {" "}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <button
            className="opt-sheet-btn"
            onClick={legacy(function (event) { closeChatOptionsSheet();currentChatOther&&viewUser(currentChatOther.id) })}
          >
            <i className="fas fa-user"></i>
            {" View Profile"}
          </button>
          {" "}
          <button
            className="opt-sheet-btn"
            onClick={legacy(function (event) { currentChatOther&&openReportUserModal(currentChatOther.id,currentChatOther.name) })}
          >
            <i className="fas fa-flag" style={{ color: "var(--danger)" }}></i>
            {" Report User"}
          </button>
          {" "}
          <button
            className="opt-sheet-btn"
            id="chat-block-btn"
            onClick={legacy(function (event) { toggleBlockUser() })}
          >
            <i className="fas fa-ban" style={{ color: "var(--danger)" }}></i>
            {" Block User"}
          </button>
          {" "}
          <button
            className="opt-sheet-btn"
            onClick={legacy(function (event) { closeChatOptionsSheet() })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ChatOptionsModal);
