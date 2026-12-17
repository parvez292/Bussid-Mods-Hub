import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * DeleteAccountModal — migrated 1:1 from the original index.html markup (ids: delete-account-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function DeleteAccountModal() {
  return (
    <div id="delete-account-modal" className="modal-backdrop hidden">
      <div className="modal-sheet" style={{ maxWidth: "420px" }}>
        <div className="modal-handle"></div>
        {" "}
        <div id="del-acc-step-1">
          <div style={{ textAlign: "center", marginBottom: "6px" }}>
            <div
              style={{ width: "60px", height: "60px", borderRadius: "50%", background: "var(--danger-light)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}
            >
              <i
                className="fas fa-triangle-exclamation"
                style={{ fontSize: "24px", color: "var(--danger)" }}
              ></i>
            </div>
            {" "}
            <div
              style={{ fontSize: "17px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
            >
              অ্যাকাউন্ট স্থায়ীভাবে ডিলিট করবেন?
            </div>
          </div>
          {" "}
          <p style={{ fontSize: "13px", color: "var(--t2)", lineHeight: "1.7", margin: "14px 0" }}>
            {"এই কাজটি সম্পূর্ণ "}
            <strong>
              অপরিবর্তনযোগ্য
            </strong>
            । ডিলিট করলে:
          </p>
          {" "}
          <ul
            style={{ fontSize: "12.5px", color: "var(--t2)", lineHeight: "2", paddingLeft: "20px", marginBottom: "16px" }}
          >
            <li>
              আপনার প্রোফাইল ও লগইন অ্যাক্সেস স্থায়ীভাবে মুছে যাবে
            </li>
            {" "}
            <li>
              আপনি আর এই অ্যাকাউন্ট দিয়ে লগইন করতে পারবেন না
            </li>
            {" "}
            <li>
              আপনার আগের পোস্টগুলো থাকবে, কিন্তু সেগুলো ম্যানেজ করতে পারবেন না
            </li>
          </ul>
          {" "}
          <div className="form-row">
            <label className="fl">
              {"নিশ্চিত করতে নিচে "}
              <strong>
                DELETE
              </strong>
              {" লিখুন"}
            </label>
            {" "}
            <input
              type="text"
              className="inp"
              id="del-acc-confirm-inp"
              placeholder="DELETE"
              onInput={legacy(function (event) { $('del-acc-confirm-btn').disabled = this.value.trim() !== 'DELETE' })}
            />
          </div>
          {" "}
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <button
              className="btn btn-ghost"
              style={{ flex: "1" }}
              onClick={legacy(function (event) { closeDeleteAccountModal() })}
            >
              <i className="fas fa-times"></i>
              {" Cancel"}
            </button>
            {" "}
            <button
              className="btn btn-danger"
              style={{ flex: "1" }}
              id="del-acc-confirm-btn"
              disabled
              onClick={legacy(function (event) { confirmDeleteAccount() })}
            >
              <i className="fas fa-trash-can"></i>
              {" Delete Forever"}
            </button>
          </div>
        </div>
        {" "}
        <div id="del-acc-step-2" className="hidden">
          <div style={{ textAlign: "center", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "16px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
            >
              <i className="fas fa-lock"></i>
              {" Confirm Your Password"}
            </div>
            {" "}
            <p style={{ fontSize: "12.5px", color: "var(--t3)", marginTop: "6px" }}>
              সুরক্ষার জন্য, অনুগ্রহ করে আপনার পাসওয়ার্ড আবার দিন
            </p>
          </div>
          {" "}
          <div className="form-row">
            <label className="fl">
              Password
            </label>
            {" "}
            <input type="password" className="inp" id="del-acc-pass-inp" placeholder="••••••••" />
          </div>
          {" "}
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <button
              className="btn btn-ghost"
              style={{ flex: "1" }}
              onClick={legacy(function (event) { closeDeleteAccountModal() })}
            >
              <i className="fas fa-times"></i>
              {" Cancel"}
            </button>
            {" "}
            <button
              className="btn btn-danger"
              style={{ flex: "1" }}
              id="del-acc-reauth-btn"
              onClick={legacy(function (event) { reauthAndDeleteAccount() })}
            >
              <i className="fas fa-trash-can"></i>
              {" Confirm & Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(DeleteAccountModal);
