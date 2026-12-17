import { memo } from 'react';

/**
 * LoadingScreen — migrated 1:1 from the original index.html markup (ids: loading-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function LoadingScreen() {
  return (
    <div id="loading-screen">
      <div style={{ textAlign: "center" }}>
        <div className="loading-logo">
          <i className="fas fa-bus"></i>
        </div>
        {" "}
        <div
          className="loading-brand"
          style={{ marginTop: "16px", background: "none", WebkitTextFillColor: "initial" }}
        >
          <span className="brand-text-custom" style={{ fontSize: "26px" }}>
            {" "}
            <span className="bt-bussid">
              BUSSID
            </span>
            {" "}
            <span className="bt-mods">
              Mods
            </span>
            {" "}
            <span className="bt-hub">
              Hub
            </span>
            {" "}
          </span>
        </div>
        {" "}
        <div className="loading-sub" style={{ marginTop: "6px" }}>
          Loading your experience…
        </div>
        {" "}
        <div
          style={{ marginTop: "8px", display: "inline-flex", alignItems: "center", gap: "6px", background: "var(--grd)", padding: "3px 12px", borderRadius: "50px", boxShadow: "0 4px 12px rgba(109, 74, 255,.3)" }}
        >
          <span
            style={{ color: "#fff", fontWeight: "800", fontSize: "11px", fontFamily: "var(--fd)" }}
          >
            APK V6.0
          </span>
        </div>
      </div>
      {" "}
      <div className="spin"></div>
    </div>
  );
}

export default memo(LoadingScreen);
