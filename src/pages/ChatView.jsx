import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * ChatView — migrated 1:1 from the original index.html markup (ids: chat-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ChatView() {
  return (
    <div id="chat-view">
      <div className="chat-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { closeChat() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <div
          className="chat-hdr-clickable"
          onClick={legacy(function (event) { currentChatOther && viewUser(currentChatOther.id) })}
        >
          <img
            id="chat-other-avatar"
            className="avatar"
            style={{ width: "40px", height: "40px" }}
            src=""
          />
          {" "}
          <div className="chat-hdr-info">
            <div className="chat-hdr-name" id="chat-other-name">
              User
            </div>
            {" "}
            <div className="chat-hdr-status" id="chat-status-text">
              ● Online
            </div>
          </div>
        </div>
        {" "}
        <button
          className="icon-btn"
          onClick={legacy(function (event) { openChatOptionsSheet() })}
          title="Options"
        >
          <i className="fas fa-ellipsis-vertical"></i>
        </button>
      </div>
      {" "}
      <div id="chat-blocked-banner" className="chat-blocked-banner hidden"></div>
      {" "}
      <div className="chat-messages" id="chat-messages"></div>
      {" "}
      <div className="chat-input-bar">
        <button
          className="chat-attach-btn"
          onClick={legacy(function (event) { $('chat-img-inp').click() })}
          title="Send photo"
        >
          <i className="fas fa-image"></i>
        </button>
        {" "}
        <input
          type="file"
          id="chat-img-inp"
          accept="image/*"
          className="hidden"
          onChange={legacy(function (event) { handleChatImageSelect(this.files[0]) })}
        />
        {" "}
        <textarea
          className="chat-input"
          id="chat-inp"
          rows="1"
          placeholder="Type a message…"
          onInput={legacy(function (event) { autoGrowChatInput(this) })}
          onKeyDown={legacy(function (event) { handleChatInputKeydown(event) })}
        />
        {" "}
        <button
          className="chat-send-btn"
          onClick={legacy(function (event) { sendMsg() })}
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>
  );
}

export default memo(ChatView);
