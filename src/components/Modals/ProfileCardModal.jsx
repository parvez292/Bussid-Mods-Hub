import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ProfileCardModal — migrated 1:1 from the original index.html markup (ids: profile-card-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ProfileCardModal() {
  return (
    <div id="profile-card-modal" className="modal-backdrop hidden">
      <div className="modal-sheet" style={{ textAlign: "center", maxWidth: "420px" }}>
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "16px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "16px" }}
        >
          <i className="fas fa-id-badge" style={{ color: "var(--accent)" }}></i>
          {" Your Profile Card"}
        </div>
        {" "}
        <div className="profile-card-frame">
          <img id="profile-card-preview-img" src="" alt="Profile Card" />
        </div>
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
          <button
            className="btn btn-outline"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { downloadProfileCard() })}
          >
            <i className="fas fa-download"></i>
            {" Download"}
          </button>
          {" "}
          <button
            className="btn btn-primary"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { shareProfileCardImage() })}
          >
            <i className="fas fa-share-alt"></i>
            {" Share"}
          </button>
        </div>
        {" "}
        <button
          className="btn btn-ghost btn-full"
          style={{ marginTop: "10px" }}
          onClick={legacy(function (event) { closeProfileCardModal() })}
        >
          <i className="fas fa-times"></i>
          {" Close"}
        </button>
      </div>
    </div>
  );
}

export default memo(ProfileCardModal);
