import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * LiveSupportView — migrated 1:1 from the original index.html markup (ids: livesupport-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function LiveSupportView() {
  return (
    <div id="livesupport-view">
      <div className="chat-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { closeLiveSupport() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <div className="chat-hdr-clickable" style={{ cursor: "default" }}>
          <div className="ls-support-icon">
            <i className="fas fa-headset"></i>
          </div>
          {" "}
          <div className="chat-hdr-info">
            <div className="chat-hdr-name">
              Live Support
            </div>
            {" "}
            <div className="chat-hdr-status" id="ls-status-text">
              Connecting…
            </div>
          </div>
        </div>
      </div>
      {" "}
      <div className="chat-messages" id="ls-messages"></div>
      {" "}
      <div className="chat-input-bar" id="ls-input-bar">
        <button
          className="chat-attach-btn"
          onClick={legacy(function (event) { escalateToHuman() })}
          title="একজন মানুষ এজেন্টের সাথে কথা বলুন"
          id="ls-escalate-btn"
        >
          <i className="fas fa-user-headset"></i>
        </button>
        {" "}
        <button
          className="chat-attach-btn"
          onClick={legacy(function (event) { $('ls-img-inp').click() })}
          title="Send photo"
          id="ls-attach-btn"
        >
          <i className="fas fa-image"></i>
        </button>
        {" "}
        <input
          type="file"
          id="ls-img-inp"
          accept="image/*"
          className="hidden"
          onChange={legacy(function (event) { handleLiveSupportImageSelect(this.files[0]) })}
        />
        {" "}
        <textarea
          className="chat-input"
          id="ls-inp"
          rows="1"
          placeholder="একজন এডমিন যুক্ত না হওয়া পর্যন্ত অপেক্ষা করুন…"
          onInput={legacy(function (event) { autoGrowChatInput(this) })}
          onKeyDown={legacy(function (event) { handleLiveSupportInputKeydown(event) })}
          onClick={legacy(function (event) { lsInputClickGuard() })}
          readOnly
        />
        {" "}
        <button
          className="chat-send-btn"
          onClick={legacy(function (event) { sendLiveSupportMsg() })}
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>
  );
}

export default memo(LiveSupportView);
