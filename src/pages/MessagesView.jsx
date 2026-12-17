import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * MessagesView — migrated 1:1 from the original index.html markup (ids: messages-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function MessagesView() {
  return (
    <div id="messages-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          💬 Messages
        </h2>
        {" "}
        <button
          className="icon-btn"
          onClick={legacy(function (event) { openNewMsgSheet() })}
          title="New message"
        >
          <i className="fas fa-edit"></i>
        </button>
      </div>
      {" "}
      <div id="msg-threads-container"></div>
    </div>
  );
}

export default memo(MessagesView);
