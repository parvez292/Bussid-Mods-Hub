import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * BottomNav — migrated 1:1 from the original index.html markup (ids: bottomnav).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function BottomNav() {
  return (
    <div id="bottomnav">
      <div className="bnav-inner">
        <button
          className="nav-item active"
          id="nav-home"
          onClick={legacy(function (event) { navTo('home') })}
        >
          <i className="fas fa-home ni"></i>
          <span className="nl">
            Home
          </span>
        </button>
        {" "}
        <button
          className="nav-item"
          id="nav-leaderboard"
          onClick={legacy(function (event) { navTo('leaderboard') })}
        >
          <i className="fas fa-trophy ni"></i>
          <span className="nl">
            Ranks
          </span>
        </button>
        {" "}
        <div className="nav-create-wrap" id="radial-menu-wrap">
          <button
            className="nav-create-btn"
            onClick={legacy(function (event) { toggleRadialMenu(event) })}
            id="nav-create-btn"
            style={{ transition: "transform 0.3s ease, background 0.3s ease" }}
          >
            <i className="fas fa-plus"></i>
          </button>
          {" "}
          {/* ৩টি হিডেন বাটন */}
          {" "}
          <div
            className="radial-item r-up"
            onClick={legacy(function (event) { openNewPost(); toggleRadialMenu() })}
          >
            <i className="fas fa-upload"></i>
          </div>
          {" "}
          <div
            className="radial-item r-left"
            onClick={legacy(function (event) { navTo('search'); toggleRadialMenu() })}
          >
            <i className="fas fa-search"></i>
          </div>
          {" "}
          <div
            className="radial-item r-right"
            onClick={legacy(function (event) { onclick=triggerPWAInstall(); toggleRadialMenu() })}
          >
            <i className="fas fa-download"></i>
          </div>
        </div>
        {" "}
        <button
          className="nav-item"
          id="nav-messages"
          onClick={legacy(function (event) { navTo('messages') })}
        >
          <i className="fas fa-comment-dots ni"></i>
          <span className="nl">
            Messages
          </span>
          {" "}
          <span id="msg-notif-dot" className="notif-badge" style={{ top: "4px", right: "10px" }}></span>
        </button>
        {" "}
        <button
          className="nav-item"
          id="nav-profile"
          onClick={legacy(function (event) { navTo('profile') })}
        >
          <i className="fas fa-user ni"></i>
          <span className="nl">
            Profile
          </span>
          {" "}
          <span
            id="admin-live-dot"
            className="notif-badge notif-badge-live"
            style={{ top: "4px", right: "10px" }}
          ></span>
        </button>
      </div>
    </div>
  );
}

export default memo(BottomNav);
