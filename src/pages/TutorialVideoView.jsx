import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * TutorialVideoView — migrated 1:1 from the original index.html markup (ids: tutorialVideo-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function TutorialVideoView() {
  return (
    <div id="tutorialVideo-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2 id="tv-title" className="c1">
          Video Title
        </h2>
      </div>
      {" "}
      {/* ইউটিউব ভিডিও কন্টেইনার (টিকটকের মতো প্রোট্রেট সাইজ - ফিক্সড সাইজ) */}
      {" "}
      <div style={{ width: "100%", maxWidth: "280px", margin: "16px auto" }}>
        <div
          style={{ position: "relative", width: "100%", paddingTop: "177.77%", background: "#000", borderRadius: "18px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.25)" }}
        >
          <iframe
            id="tv-iframe"
            style={{ position: "absolute", top: "0", left: "0", width: "100%", height: "100%", border: "none" }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>
      </div>
      {" "}
      {/* ডেসক্রিপশন বক্স */}
      {" "}
      <div style={{ padding: "16px" }}>
        <div className="card" style={{ padding: "16px" }}>
          <h3
            style={{ fontSize: "16px", fontWeight: "800", color: "var(--t1)", marginBottom: "12px", fontFamily: "var(--fd)" }}
          >
            Description
          </h3>
          {" "}
          <div
            id="tv-desc"
            style={{ fontSize: "14px", color: "var(--t2)", lineHeight: "1.7", whiteSpace: "pre-wrap" }}
          >
            {/* White-space pre-wrap এর কারণে অ্যাডমিন যেমন গ্যাপ দিবে, তেমনই শো করবে */}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(TutorialVideoView);
