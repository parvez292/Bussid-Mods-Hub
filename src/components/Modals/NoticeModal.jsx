import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * NoticeModal — migrated 1:1 from the original index.html markup (ids: notice-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function NoticeModal() {
  return (
    <div id="notice-modal" className="modal-backdrop hidden" style={{ zIndex: "99999" }}>
      <div
        className="auth-box"
        style={{ margin: "auto", transform: "none", animation: "popIn 0.3s cubic-bezier(.16, 1, .3, 1)" }}
      >
        <div style={{ textAlign: "center", marginBottom: "16px" }}>
          <div
            id="notice-icon-wrap"
            style={{ width: "64px", height: "64px", background: "var(--accent-light)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px", color: "var(--accent)", fontSize: "26px" }}
          >
            <i className="fas fa-bullhorn" id="notice-icon"></i>
          </div>
          {" "}
          <h2
            style={{ fontSize: "20px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
            id="notice-title"
          >
            Notice
          </h2>
        </div>
        {" "}
        <div
          style={{ fontSize: "14.5px", color: "var(--t2)", lineHeight: "1.6", textAlign: "center", marginBottom: "24px", whiteSpace: "pre-line" }}
          id="notice-msg"
        ></div>
        {" "}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <a
            id="notice-action-btn"
            href="#"
            target="_blank"
            className="btn btn-primary btn-full hidden"
          >
            Action
          </a>
          {" "}
          <button
            className="btn btn-ghost btn-full"
            onClick={legacy(function (event) { document.getElementById('notice-modal').classList.add('hidden') })}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(NoticeModal);
