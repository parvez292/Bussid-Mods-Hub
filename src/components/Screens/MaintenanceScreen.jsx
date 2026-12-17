import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * MaintenanceScreen — migrated 1:1 from the original index.html markup (ids: maintenance-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function MaintenanceScreen() {
  return (
    <div id="maintenance-screen" className="hidden">
      <div
        style={{ width: "84px", height: "84px", background: "var(--accent-light)", border: "1px solid rgba(109, 74, 255,.2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}
      >
        <i className="fas fa-tools" style={{ fontSize: "34px", color: "var(--accent)" }}></i>
      </div>
      {" "}
      <h2
        style={{ fontSize: "24px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
      >
        Under Maintenance
      </h2>
      {" "}
      <p
        style={{ fontSize: "14px", color: "var(--t2)", maxWidth: "320px", lineHeight: "1.6" }}
        id="maintenance-screen-msg"
      >
        We're doing some quick upgrades to make Bussid Mods Hub even better. Please check back soon!
      </p>
      {" "}
      <div
        id="maintenance-countdown-wrap"
        className="hidden"
        style={{ marginTop: "16px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}
      >
        <div
          style={{ fontSize: "11px", fontWeight: "700", color: "var(--t3)", textTransform: "uppercase", letterSpacing: ".06em" }}
        >
          আবার চালু হতে বাকি
        </div>
        {" "}
        <div className="flip-clock" id="maintenance-countdown">
          <div className="flip-group">
            <div className="flip-digit">
              <span id="fd-h1">
                0
              </span>
            </div>
            {" "}
            <div className="flip-digit">
              <span id="fd-h2">
                0
              </span>
            </div>
          </div>
          {" "}
          <div className="flip-colon">
            :
          </div>
          {" "}
          <div className="flip-group">
            <div className="flip-digit">
              <span id="fd-m1">
                0
              </span>
            </div>
            {" "}
            <div className="flip-digit">
              <span id="fd-m2">
                0
              </span>
            </div>
          </div>
          {" "}
          <div className="flip-colon">
            :
          </div>
          {" "}
          <div className="flip-group">
            <div className="flip-digit">
              <span id="fd-s1">
                0
              </span>
            </div>
            {" "}
            <div className="flip-digit">
              <span id="fd-s2">
                0
              </span>
            </div>
          </div>
        </div>
      </div>
      {" "}
      <button
        className="btn btn-ghost"
        style={{ marginTop: "16px" }}
        onClick={legacy(function (event) { location.reload() })}
      >
        <i className="fas fa-sync-alt"></i>
        {" Retry"}
      </button>
      {" "}
      <a
        onClick={legacy(function (event) { $('maintenance-screen').classList.add('hidden');$('auth-screen').classList.remove('hidden') })}
        style={{ marginTop: "14px", fontSize: "11.5px", color: "var(--t3)", cursor: "pointer", textDecoration: "underline" }}
      >
        Admin sign in
      </a>
    </div>
  );
}

export default memo(MaintenanceScreen);
