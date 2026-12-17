import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * Topbar — migrated 1:1 from the original index.html markup (ids: topbar).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function Topbar() {
  return (
    <div id="topbar">
      <div className="inner">
        <button
          className="topbar-logo"
          onClick={legacy(function (event) { navTo('home') })}
          style={{ background: "none", WebkitTextFillColor: "initial" }}
        >
          <div className="logo-icon">
            <i className="fas fa-bus"></i>
          </div>
          {" "}
          <div className="logo-animation-wrapper">
            {/* ১. নিচের লেয়ার (শুধু ফ্রেম বা আউটলাইন থাকবে) */}
            {" "}
            <span className="brand-text-custom logo-outline">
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
            {" "}
            {/* ২. ওপরের লেয়ার (রঙ দিয়ে ভরবে এবং মুছবে) */}
            {" "}
            <span className="brand-text-custom logo-fill">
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
          <span
            style={{ fontSize: "9.5px", fontWeight: "800", padding: "2px 7px", borderRadius: "20px", background: "var(--accent)", color: "#fff", WebkitTextFillColor: "#fff", fontFamily: "var(--fb)", letterSpacing: ".04em", flexShrink: "0", marginLeft: "2px" }}
          >
            V6.0
          </span>
        </button>
        {" "}
        <div className="topbar-actions">
          <button
            className="icon-btn"
            id="topbar-login-btn"
            onClick={legacy(function (event) { showLoginScreen('login') })}
            title="Login"
          >
            <i className="fas fa-sign-in-alt"></i>
          </button>
          {" "}
          <button
            className="icon-btn"
            id="theme-btn"
            onClick={legacy(function (event) { toggleTheme(event) })}
            title="Toggle theme"
          >
            <i id="theme-ico" className="fas fa-moon"></i>
          </button>
          {" "}
          <button
            className="icon-btn"
            onClick={legacy(function (event) { navTo('search') })}
            title="Search"
          >
            <i className="fas fa-search"></i>
          </button>
          {" "}
          <button
            className="icon-btn"
            onClick={legacy(function (event) { navTo('notifications') })}
            title="Notifications"
          >
            <i className="fas fa-bell"></i>
            {" "}
            <span id="notif-dot" className="notif-badge"></span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(Topbar);
