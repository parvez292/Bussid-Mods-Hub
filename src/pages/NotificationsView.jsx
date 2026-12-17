import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * NotificationsView — migrated 1:1 from the original index.html markup (ids: notifications-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function NotificationsView() {
  return (
    <div id="notifications-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          Notifications
        </h2>
        {" "}
        <button
          onClick={legacy(function (event) { markAllRead() })}
          style={{ fontSize: "13px", fontWeight: "800", color: "var(--accent)", background: "none", border: "none", cursor: "pointer", flexShrink: "0", fontFamily: "var(--fd)" }}
        >
          Mark all read
        </button>
      </div>
      {" "}
      <div id="notif-list"></div>
    </div>
  );
}

export default memo(NotificationsView);
