import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * UserView — migrated 1:1 from the original index.html markup (ids: user-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function UserView() {
  return (
    <div id="user-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          User Profile
        </h2>
      </div>
      {" "}
      <div id="user-content" style={{ paddingBottom: "20px" }}></div>
    </div>
  );
}

export default memo(UserView);
