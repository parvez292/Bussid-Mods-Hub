import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ChatModal — migrated 1:1 from the original index.html markup (ids: chat-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ChatModal() {
  return (
    <div id="chat-modal" className="modal-backdrop hidden">
      <div
        className="modal-sheet"
        style={{ display: "flex", flexDirection: "column", maxHeight: "88vh" }}
      >
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "15px", fontWeight: "800", fontFamily: "var(--fd)", color: "var(--t1)", marginBottom: "4px" }}
          id="chat-modal-title"
        >
          Conversation
        </div>
        {" "}
        <div
          style={{ fontSize: "12px", color: "var(--t3)", marginBottom: "14px" }}
          id="chat-modal-sub"
        ></div>
        {" "}
        <div
          id="chat-modal-messages"
          style={{ flex: "1", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px", minHeight: "200px", maxHeight: "50vh", padding: "4px 0" }}
        ></div>
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexShrink: "0" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { admCloseChatModal() })}
          >
            <i className="fas fa-times"></i>
            {" Close"}
          </button>
          {" "}
          <button
            className="btn btn-danger btn-sm"
            id="delete-chat-btn"
            onClick={legacy(function (event) { admDeleteChatFromModal() })}
          >
            <i className="fas fa-trash"></i>
            {" Delete Chat"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ChatModal);
