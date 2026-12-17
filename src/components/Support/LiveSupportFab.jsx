import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * LiveSupportFab — migrated 1:1 from the original index.html markup (ids: live-support-fab, fab-menu).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function LiveSupportFab() {
  return (
    <>
      <button
        id="live-support-fab"
        type="button"
        aria-haspopup="menu"
        aria-expanded="false"
        aria-controls="fab-menu"
        aria-label="Quick menu: Live Support, Tutorial, Daily Mission, Settings"
        title="Quick menu"
        onClick={legacy(function (event) { bmhToggleFabMenu(event) })}
      >
        <i className="fas fa-headset fab-fallback" aria-hidden="true"></i>
        {" "}
        <img
          className="fab-logo"
          src="https://i.postimg.cc/FsXJkKyF/IMG-20261111-231822-774.jpg"
          alt=""
          width="56"
          height="56"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable="false"
          onError={legacy(function (event) { this.style.display='none' })}
        />
        {" "}
        <span id="fab-main-dot" className="hidden" aria-hidden="true"></span>
      </button>
      {" "}
      <div id="fab-menu" role="menu" aria-label="Quick menu" aria-hidden="true">
        <button
          type="button"
          role="menuitem"
          className="fab-item"
          data-fab="support"
          tabIndex="-1"
          style={{ "--i": "0", "--tx": "-120px", "--ty": "0px" }}
          onClick={legacy(function (event) { bmhFabGo('support') })}
          aria-label="Live Support"
        >
          <i className="fas fa-headset fab-ic" aria-hidden="true"></i>
          <span className="fab-lb">
            Live Support
          </span>
          <span id="ls-unread-dot" className="fab-dot hidden"></span>
        </button>
        {" "}
        <button
          type="button"
          role="menuitem"
          className="fab-item"
          data-fab="tutorial"
          tabIndex="-1"
          style={{ "--i": "1", "--tx": "-104px", "--ty": "-60px" }}
          onClick={legacy(function (event) { bmhFabGo('tutorial') })}
          aria-label="Tutorial"
        >
          <i className="fab fa-youtube fab-ic" aria-hidden="true"></i>
          <span className="fab-lb">
            Tutorial
          </span>
          <span id="tut-unread-dot" className="fab-dot hidden"></span>
        </button>
        {" "}
        <button
          type="button"
          role="menuitem"
          className="fab-item"
          data-fab="mission"
          tabIndex="-1"
          style={{ "--i": "2", "--tx": "-60px", "--ty": "-104px" }}
          onClick={legacy(function (event) { bmhFabGo('mission') })}
          aria-label="Daily Mission"
        >
          <i className="fas fa-bolt fab-ic" aria-hidden="true"></i>
          <span className="fab-lb">
            Daily Mission
          </span>
          <span id="dm-unread-dot" className="fab-dot hidden"></span>
        </button>
        {" "}
        <button
          type="button"
          role="menuitem"
          className="fab-item"
          data-fab="settings"
          tabIndex="-1"
          style={{ "--i": "3", "--tx": "0px", "--ty": "-120px" }}
          onClick={legacy(function (event) { bmhFabGo('settings') })}
          aria-label="Settings"
        >
          <i className="fas fa-gear fab-ic" aria-hidden="true"></i>
          <span className="fab-lb">
            Settings
          </span>
          <span id="set-unread-dot" className="fab-dot hidden"></span>
        </button>
      </div>
    </>
  );
}

export default memo(LiveSupportFab);
