import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * DeviceLimitScreen — migrated 1:1 from the original index.html markup (ids: device-limit-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function DeviceLimitScreen() {
  return (
    <div id="device-limit-screen" className="hidden">
      <div
        style={{ width: "84px", height: "84px", background: "var(--danger-light)", border: "1px solid rgba(220,38,38,.2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}
      >
        <i
          className="fas fa-mobile-screen-button"
          style={{ fontSize: "34px", color: "var(--danger)" }}
        ></i>
      </div>
      {" "}
      <h2
        style={{ fontSize: "22px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
      >
        ডিভাইস লিমিট শেষ
      </h2>
      {" "}
      <p style={{ fontSize: "14px", color: "var(--t2)", maxWidth: "320px", lineHeight: "1.6" }}>
        এই ডিভাইস থেকে ইতিমধ্যে সর্বোচ্চ ৩টি অ্যাকাউন্ট ব্যবহৃত হয়েছে। এই ডিভাইস থেকে নতুন কোনো অ্যাকাউন্টে লগইন করা সম্ভব নয়।
      </p>
      {" "}
      <button
        className="btn btn-ghost"
        style={{ marginTop: "16px" }}
        onClick={legacy(function (event) { _dismissDeviceLimitScreen() })}
      >
        <i className="fas fa-sign-out-alt"></i>
        {" Sign Out"}
      </button>
    </div>
  );
}

export default memo(DeviceLimitScreen);
