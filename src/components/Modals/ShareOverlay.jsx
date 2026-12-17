import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ShareOverlay — migrated 1:1 from the original index.html markup (ids: share-overlay).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ShareOverlay() {
  return (
    <div
      id="share-overlay"
      className="share-overlay hidden"
      onClick={legacy(function (event) { closeShareSheet(event) })}
    >
      <div
        className="share-sheet"
        onClick={legacy(function (event) { event.stopPropagation() })}
      >
        <div className="modal-handle"></div>
        {" "}
        <div className="share-title">
          <i className="fas fa-share-alt" style={{ color: "var(--accent)" }}></i>
          {" Share This Mod"}
        </div>
        {" "}
        <div className="share-opts">
          <div
            className="share-opt"
            onClick={legacy(function (event) { shareTo('copy') })}
          >
            <div className="share-opt-icon" style={{ background: "var(--bg2)", color: "var(--t1)" }}>
              <i className="fas fa-link"></i>
            </div>
            <span className="share-opt-label">
              Copy Link
            </span>
          </div>
          {" "}
          <div
            className="share-opt"
            onClick={legacy(function (event) { shareTo('whatsapp') })}
          >
            <div className="share-opt-icon" style={{ background: "#e8f8ee", color: "#25d366" }}>
              <i className="fab fa-whatsapp"></i>
            </div>
            <span className="share-opt-label">
              WhatsApp
            </span>
          </div>
          {" "}
          <div
            className="share-opt"
            onClick={legacy(function (event) { shareTo('telegram') })}
          >
            <div className="share-opt-icon" style={{ background: "#e3f2fd", color: "#0088cc" }}>
              <i className="fab fa-telegram-plane"></i>
            </div>
            <span className="share-opt-label">
              Telegram
            </span>
          </div>
          {" "}
          <div
            className="share-opt"
            onClick={legacy(function (event) { shareTo('native') })}
          >
            <div
              className="share-opt-icon"
              style={{ background: "var(--accent-light)", color: "var(--accent)" }}
            >
              <i className="fas fa-share-nodes"></i>
            </div>
            <span className="share-opt-label">
              More…
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(ShareOverlay);
