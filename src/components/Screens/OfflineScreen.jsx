import { memo } from 'react';

/**
 * OfflineScreen — migrated 1:1 from the original index.html markup (ids: offline-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function OfflineScreen() {
  return (
    <div
      id="offline-screen"
      className="hidden"
      style={{ position: "fixed", inset: "0", zIndex: "999999", background: "var(--bg)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "24px" }}
    >
      <div
        style={{ fontSize: "60px", color: "var(--danger)", marginBottom: "20px", animation: "float 3s ease infinite", position: "relative" }}
      >
        <i className="fas fa-wifi"></i>
        {" "}
        <i
          className="fas fa-slash"
          style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", color: "var(--bg)", fontSize: "70px" }}
        ></i>
        {" "}
        <i
          className="fas fa-slash"
          style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", color: "var(--danger)", fontSize: "60px" }}
        ></i>
      </div>
      {" "}
      <h2
        style={{ fontSize: "22px", fontWeight: "900", color: "var(--t1)", fontFamily: "var(--fd)" }}
      >
        No Internet Connection
      </h2>
      {" "}
      <p style={{ fontSize: "14px", color: "var(--t2)", marginTop: "8px", lineHeight: "1.6" }}>
        আপনার ইন্টারনেট কানেকশনটি বিচ্ছিন্ন হয়ে গেছে। কানেকশন ফিরে এলে এটি অটোমেটিক চলে যাবে।
      </p>
      {" "}
      <div className="spin" style={{ marginTop: "24px", borderTopColor: "var(--danger)" }}></div>
    </div>
  );
}

export default memo(OfflineScreen);
