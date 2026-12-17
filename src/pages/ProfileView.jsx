import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * ProfileView — migrated 1:1 from the original index.html markup (ids: profile-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ProfileView() {
  return (
    <div id="profile-view" className="view">
      <div className="page-hdr">
        <h2 style={{ flex: "1" }}>
          My Profile
        </h2>
        {" "}
        <button
          className="back-btn"
          onClick={legacy(function (event) { navTo('edit-profile') })}
          style={{ width: "auto", padding: "0 14px", borderRadius: "12px", gap: "6px", fontSize: "13px", fontWeight: "700" }}
        >
          <i className="fas fa-edit"></i>
          {" Edit"}
        </button>
      </div>
      {" "}
      <div id="profile-content"></div>
    </div>
  );
}

export default memo(ProfileView);
