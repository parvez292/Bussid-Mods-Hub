import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * UserModal — migrated 1:1 from the original index.html markup (ids: user-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function UserModal() {
  return (
    <div id="user-modal" className="modal-backdrop hidden">
      <div className="modal-sheet">
        <div className="modal-handle"></div>
        {" "}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "18px" }}>
          <img
            id="user-modal-photo"
            className="avatar"
            style={{ width: "52px", height: "52px", border: "2px solid var(--border)" }}
            src=""
            data-name=""
          />
          {" "}
          <div>
            <div
              id="user-modal-name"
              style={{ fontSize: "17px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "2px" }}
            >
              User
            </div>
            {" "}
            <div
              style={{ fontSize: "12px", color: "var(--t3)", fontWeight: "500" }}
              id="user-modal-email"
            ></div>
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Name
          </label>
          {" "}
          <input
            type="text"
            className="inp"
            id="user-modal-name-inp"
            maxLength="40"
            placeholder="User's display name"
          />
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Role
          </label>
          {" "}
          <select id="user-modal-role" className="inp">
            <option value="user">
              User
            </option>
            <option value="admin">
              Admin
            </option>
          </select>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Badge
          </label>
          {" "}
          <select id="user-modal-badge" className="inp">
            <option value="newbie">
              ⭐ Newbie
            </option>
            <option value="rookie">
              🔥 Rookie
            </option>
            <option value="regular">
              ✅ Regular
            </option>
            <option value="veteran">
              🏅 Veteran
            </option>
            <option value="legend">
              👑 Legend
            </option>
            <option value="admin">
              🛡️ Admin
            </option>
          </select>
        </div>
        {" "}
        <div
          className="adm-toggle-wrap"
          onClick={legacy(function (event) { admToggleBanToggle() })}
        >
          <div className="adm-toggle" id="user-modal-ban-toggle"></div>
          {" "}
          <div>
            <div style={{ fontSize: "13.5px", fontWeight: "700", color: "var(--t1)" }}>
              Ban this user
            </div>
            {" "}
            <div style={{ fontSize: "12px", color: "var(--t3)" }}>
              Banned users cannot log in, post, or sign out to switch accounts
            </div>
          </div>
        </div>
        {" "}
        <div id="ban-duration-wrap" style={{ display: "none" }}>
          <label className="fl" style={{ marginTop: "10px" }} htmlFor="user-modal-ban-reason">
            Ban Reason (shown to the user, max 200 chars)
          </label>
          {" "}
          <textarea
            id="user-modal-ban-reason"
            className="inp"
            maxLength="200"
            rows="2"
            placeholder="Optional reason"
          />
          {" "}
          <label className="fl" style={{ marginTop: "10px" }}>
            Ban Duration
          </label>
          {" "}
          <div className="ban-duration-row">
            <div
              className="ban-dur-btn"
              data-h="1"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              1 Hour
            </div>
            {" "}
            <div
              className="ban-dur-btn"
              data-h="24"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              1 Day
            </div>
            {" "}
            <div
              className="ban-dur-btn"
              data-h="72"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              3 Days
            </div>
            {" "}
            <div
              className="ban-dur-btn"
              data-h="168"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              7 Days
            </div>
            {" "}
            <div
              className="ban-dur-btn"
              data-h="720"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              30 Days
            </div>
            {" "}
            <div
              className="ban-dur-btn active"
              data-h="0"
              onClick={legacy(function (event) { selectBanDuration(this) })}
            >
              Permanent
            </div>
          </div>
        </div>
        {" "}
        <input type="hidden" id="user-modal-uid" />
        <button
          className="btn btn-warn btn-full"
          style={{ marginTop: "16px", background: "#d97706", color: "#fff", border: "none" }}
          onClick={legacy(function (event) { admForceVerification() })}
        >
          <i className="fas fa-user-lock"></i>
          {" Force OTP Verification "}
        </button>
        {" "}
        <button
          className="btn btn-danger btn-full"
          style={{ marginTop: "16px", marginBottom: "12px", borderRadius: "12px" }}
          id="user-modal-delete-btn"
          onClick={legacy(function (event) { admDeleteUserFromModal() })}
        >
          <i className="fas fa-user-times"></i>
          {" Delete Account & Data "}
        </button>
        {" "}
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { admCloseUserModal() })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
          {" "}
          <button
            className="btn btn-primary"
            style={{ flex: "1" }}
            id="user-modal-save"
            onClick={legacy(function (event) { admSaveUserChanges() })}
          >
            <i className="fas fa-save"></i>
            {" Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(UserModal);
