import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * VerificationScreen — migrated 1:1 from the original index.html markup (ids: verification-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function VerificationScreen() {
  return (
    <div
      id="verification-screen"
      className="hidden"
      style={{ position: "fixed", inset: "0", zIndex: "9998", background: "var(--card)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px", textAlign: "center", gap: "14px" }}
    >
      <div
        style={{ width: "84px", height: "84px", background: "var(--warn)", border: "1px solid rgba(217, 119, 6, .2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}
      >
        <i className="fas fa-user-lock" style={{ fontSize: "34px", color: "#fff" }}></i>
      </div>
      {" "}
      <h2
        style={{ fontSize: "24px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
      >
        একাউন্ট লক করা হয়েছে
      </h2>
      {" "}
      <p
        style={{ fontSize: "14px", color: "var(--t2)", maxWidth: "320px", lineHeight: "1.6" }}
        id="veri-msg"
      >
        {" নিরাপত্তার স্বার্থে আপনাকে সাময়িকভাবে লক করা হয়েছে। আনলক করতে আপনার পরিচিতি প্রমাণ করুন। "}
      </p>
      {" "}
      {/* Step 1: Send OTP */}
      {" "}
      <div id="veri-step-1" style={{ width: "100%", maxWidth: "300px", marginTop: "10px" }}>
        <button
          className="btn btn-primary btn-full"
          id="send-otp-btn"
          onClick={legacy(function (event) { sendVerificationOTP() })}
        >
          <i className="fas fa-envelope"></i>
          {" Send OTP to Email "}
        </button>
      </div>
      {" "}
      {/* Step 2: Verify OTP */}
      {" "}
      <div
        id="veri-step-2"
        className="hidden"
        style={{ width: "100%", maxWidth: "300px", marginTop: "10px" }}
      >
        <div
          id="veri-note"
          style={{ fontSize: "13px", lineHeight: "1.6", marginBottom: "12px", color: "var(--t2)", fontWeight: "600" }}
        ></div>
        {" "}
        <div className="form-row" style={{ marginBottom: "14px" }}>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            id="veri-otp-inp"
            className="inp"
            placeholder="6-digit OTP"
            maxLength="6"
            onInput={legacy(function (event) { this.value=this.value.replace(/\D/g,'').slice(0,6) })}
            onKeyDown={legacy(function (event) { if(event.key==='Enter')verifyEnteredOTP() })}
            style={{ textAlign: "center", fontSize: "22px", letterSpacing: "8px", fontWeight: "900" }}
          />
        </div>
        {" "}
        <button
          className="btn btn-success btn-full"
          id="verify-otp-btn"
          onClick={legacy(function (event) { verifyEnteredOTP() })}
        >
          <i className="fas fa-unlock"></i>
          {" Verify & Unlock "}
        </button>
        {" "}
        <div id="veri-resend" style={{ marginTop: "16px", fontSize: "13px", color: "var(--t3)" }}></div>
      </div>
      {" "}
      <button
        className="btn btn-ghost"
        style={{ marginTop: "16px" }}
        onClick={legacy(function (event) { doLogout() })}
      >
        <i className="fas fa-sign-out-alt"></i>
        {" Sign Out"}
      </button>
    </div>
  );
}

export default memo(VerificationScreen);
