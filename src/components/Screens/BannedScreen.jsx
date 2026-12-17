import { memo } from 'react';

/**
 * BannedScreen — migrated 1:1 from the original index.html markup (ids: banned-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function BannedScreen() {
  return (
    <div id="banned-screen" className="hidden">
      <div
        style={{ width: "84px", height: "84px", background: "var(--danger-light)", border: "1px solid rgba(220,38,38,.2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}
      >
        <i className="fas fa-ban" style={{ fontSize: "34px", color: "var(--danger)" }}></i>
      </div>
      {" "}
      <h2
        style={{ fontSize: "24px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
      >
        Account Banned
      </h2>
      {" "}
      <p
        style={{ fontSize: "14px", color: "var(--t2)", maxWidth: "300px", lineHeight: "1.6" }}
        id="banned-screen-msg"
      >
        Your account has been suspended. Please contact support.
      </p>
      {" "}
      <div id="banned-reason" className="hidden" role="note"></div>
      {" "}
      <div className="ban-countdown hidden" id="banned-countdown"></div>
      {" "}
      <a
        href="https://t.me/annonymous707"
        target="_blank"
        className="btn btn-ghost"
        style={{ marginTop: "16px", color: "var(--t2)", borderColor: "var(--border)", textDecoration: "none" }}
      >
        {" "}
        <i className="fab fa-telegram" style={{ color: "#0088cc" }}></i>
        {" Contact Helpline "}
      </a>
    </div>
  );
}

export default memo(BannedScreen);
