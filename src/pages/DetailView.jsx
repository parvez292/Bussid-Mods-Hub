import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * DetailView — migrated 1:1 from the original index.html markup (ids: detail-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function DetailView() {
  return (
    <div id="detail-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          Mod Details
        </h2>
        {" "}
        <button
          className="icon-btn"
          onClick={legacy(function (event) { downloadPostImage() })}
          title="Download Image"
        >
          <i className="fas fa-download"></i>
        </button>
      </div>
      {" "}
      <div id="detail-content" style={{ paddingBottom: "28px" }}></div>
    </div>
  );
}

export default memo(DetailView);
