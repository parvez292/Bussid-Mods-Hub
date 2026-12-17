import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * TutorialListView — migrated 1:1 from the original index.html markup (ids: tutorialList-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function TutorialListView() {
  return (
    <div id="tutorialList-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          🎥 Tutorials
        </h2>
      </div>
      {" "}
      <div id="tutorial-list-content" style={{ padding: "16px" }}>
        {/* টিউটোরিয়াল কার্ডগুলো এখানে লোড হবে */}
        {" "}
        <div style={{ textAlign: "center", marginTop: "50px", color: "var(--t3)" }}>
          <div className="spin spin-sm"></div>
          {" "}
          <p style={{ marginTop: "10px", fontWeight: "600" }}>
            Loading tutorials...
          </p>
        </div>
      </div>
    </div>
  );
}

export default memo(TutorialListView);
