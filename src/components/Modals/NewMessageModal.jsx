import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * NewMessageModal — migrated 1:1 from the original index.html markup (ids: new-msg-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function NewMessageModal() {
  return (
    <div id="new-msg-modal" className="modal-backdrop hidden">
      <div className="modal-sheet">
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "19px", fontWeight: "800", marginBottom: "6px", color: "var(--t1)", fontFamily: "var(--fd)" }}
        >
          💬 New Message
        </div>
        {" "}
        <div
          style={{ fontSize: "12.5px", color: "var(--t3)", marginBottom: "16px", fontWeight: "500" }}
        >
          All users of the app are shown below. Tap any user to start chatting.
        </div>
        {" "}
        <div className="form-row">
          <div style={{ position: "relative" }}>
            <input
              id="new-msg-search"
              type="text"
              className="inp"
              placeholder="Search by name or email…"
              onInput={legacy(function (event) { searchUsersForMsg(this.value) })}
            />
            {" "}
            <i
              className="fas fa-search"
              style={{ position: "absolute", right: "15px", top: "50%", transform: "translateY(-50%)", color: "var(--t3)" }}
            ></i>
          </div>
        </div>
        {" "}
        <div id="user-search-results" style={{ maxHeight: "260px", overflowY: "auto" }}></div>
        {" "}
        <button
          className="btn btn-ghost btn-full"
          style={{ marginTop: "12px" }}
          onClick={legacy(function (event) { $('new-msg-modal').classList.add('hidden') })}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export default memo(NewMessageModal);
