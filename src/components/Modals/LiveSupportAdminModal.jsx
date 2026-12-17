import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * LiveSupportAdminModal — migrated 1:1 from the original index.html markup (ids: livesupport-admin-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function LiveSupportAdminModal() {
  return (
    <div id="livesupport-admin-modal" className="modal-backdrop hidden">
      <div
        className="modal-sheet"
        style={{ display: "flex", flexDirection: "column", maxHeight: "88vh" }}
      >
        <div className="modal-handle"></div>
        {" "}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <div
            className="ls-support-icon"
            style={{ width: "34px", height: "34px", fontSize: "14px" }}
          >
            <i className="fas fa-headset"></i>
          </div>
          {" "}
          <div style={{ flex: "1", minWidth: "0" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", fontFamily: "var(--fd)", color: "var(--t1)" }}
              id="ls-admin-modal-title"
            >
              User
            </div>
            {" "}
            <div
              style={{ fontSize: "11.5px", color: "var(--t3)", fontWeight: "600" }}
              id="ls-admin-modal-sub"
            >
              Waiting…
            </div>
          </div>
        </div>
        {" "}
        <div
          id="ls-admin-modal-messages"
          style={{ flex: "1", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px", minHeight: "220px", maxHeight: "48vh", padding: "8px 0" }}
        ></div>
        {" "}
        <div
          style={{ display: "flex", gap: "8px", marginTop: "10px", alignItems: "flex-end", flexShrink: "0" }}
        >
          <button
            className="chat-attach-btn"
            onClick={legacy(function (event) { $('ls-admin-img-inp').click() })}
            title="Send photo"
          >
            <i className="fas fa-image"></i>
          </button>
          {" "}
          <input
            type="file"
            id="ls-admin-img-inp"
            accept="image/*"
            className="hidden"
            onChange={legacy(function (event) { admHandleLiveSupportImageSelect(this.files[0]) })}
          />
          {" "}
          <textarea
            className="chat-input"
            id="ls-admin-inp"
            rows="1"
            placeholder="Reply as support…"
            onInput={legacy(function (event) { autoGrowChatInput(this) })}
            onKeyDown={legacy(function (event) { if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();admSendLiveSupportMsg()} })}
            style={{ maxHeight: "80px" }}
          />
          {" "}
          <button
            className="chat-send-btn"
            onClick={legacy(function (event) { admSendLiveSupportMsg() })}
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "12px", flexShrink: "0" }}>
          <button
            className="btn btn-outline"
            style={{ flex: "1" }}
            id="ls-admin-export-btn"
            onClick={legacy(function (event) { admExportLiveSupportChat() })}
          >
            <i className="fas fa-file-export"></i>
            {" Export .txt"}
          </button>
          {" "}
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { admCloseLiveSupportModal() })}
          >
            <i className="fas fa-times"></i>
            {" Close"}
          </button>
          {" "}
          <button
            className="btn btn-danger"
            style={{ flex: "1" }}
            id="ls-admin-end-btn"
            onClick={legacy(function (event) { admEndLiveSupportChat() })}
          >
            <i className="fas fa-flag-checkered"></i>
            {" End Conversation"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(LiveSupportAdminModal);
