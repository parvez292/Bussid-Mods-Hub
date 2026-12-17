import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * EditProfileView — migrated 1:1 from the original index.html markup (ids: edit-profile-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function EditProfileView() {
  return (
    <div id="edit-profile-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          Edit Profile
        </h2>
      </div>
      {" "}
      <div style={{ padding: "18px" }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "22px 0 30px", gap: "12px" }}
        >
          <div style={{ position: "relative" }}>
            <img
              id="ep-photo-preview"
              src=""
              className="avatar"
              style={{ width: "100px", height: "100px", display: "none", border: "3px solid var(--accent)", boxShadow: "0 8px 26px rgba(109, 74, 255,.28)" }}
            />
            {" "}
            <div
              id="ep-photo-placeholder"
              style={{ width: "100px", height: "100px", borderRadius: "50%", background: "var(--bg2)", border: "2px dashed var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <i className="fas fa-user" style={{ fontSize: "38px", color: "var(--t3)" }}></i>
            </div>
          </div>
          {" "}
          <p style={{ fontSize: "13px", color: "var(--t3)", fontWeight: "500" }}>
            Upload a photo from your device
          </p>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Full Name "}
            <span className="req">
              *
            </span>
          </label>
          {" "}
          <input id="ep-name" type="text" className="inp" autoComplete="name" />
          {" "}
          <div className="err-msg" id="ep-name-err">
            Name cannot be empty
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Date of Birth
          </label>
          {" "}
          <input id="ep-dob" type="date" className="inp" />
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Bio
          </label>
          {" "}
          <textarea
            id="ep-bio"
            className="inp"
            rows="3"
            maxLength="200"
            placeholder="নিজের সম্পর্কে কিছু লিখুন… (কোনো লিংক দেওয়া যাবে না)"
            onInput={legacy(function (event) { updateCounter('ep-bio','ep-bio-count',200) })}
          />
          {" "}
          <div
            style={{ display: "flex", justifyContent: "flex-end", fontSize: "11px", color: "var(--t3)", marginTop: "4px" }}
          >
            <span id="ep-bio-count">
              0/200
            </span>
          </div>
          {" "}
          <div className="err-msg" id="ep-bio-err">
            বায়োতে কোনো লিংক দেওয়া যাবে না
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Profile Photo
          </label>
          {" "}
          <input
            type="file"
            id="ep-photo-file"
            accept="image/*"
            className="inp"
            style={{ padding: "12px" }}
            onChange={legacy(function (event) { previewProfilePhoto(this) })}
          />
          {" "}
          <div className="upload-progress-wrap" id="profile-upload-progress">
            <progress id="profile-upload-bar" value="0" max="100"></progress>
            {" "}
            <div className="upload-progress-label" id="profile-upload-status">
              Uploading…
            </div>
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Cover Photo
          </label>
          {" "}
          <img id="ep-cover-preview" src="" className="cover-upload-preview" />
          {" "}
          <div id="ep-cover-placeholder" className="cover-upload-placeholder">
            <i className="fas fa-image"></i>
          </div>
          {" "}
          <input
            type="file"
            id="ep-cover-file"
            accept="image/*"
            className="inp"
            style={{ padding: "12px" }}
            onChange={legacy(function (event) { previewCoverPhoto(this) })}
          />
          {" "}
          <div className="upload-progress-wrap" id="cover-upload-progress">
            <progress id="cover-upload-bar" value="0" max="100"></progress>
            {" "}
            <div className="upload-progress-label" id="cover-upload-status">
              Uploading…
            </div>
          </div>
        </div>
        {" "}
        <div className="social-section">
          <div className="social-section-title">
            <i className="fas fa-share-alt"></i>
            {" Social Links"}
          </div>
          {" "}
          <div className="social-item">
            <div className="social-item-icon si-facebook">
              <i className="fab fa-facebook-f"></i>
            </div>
            <input id="ep-facebook" type="url" placeholder="https://facebook.com/your-profile" />
          </div>
          {" "}
          <div className="social-item">
            <div className="social-item-icon si-whatsapp">
              <i className="fab fa-whatsapp"></i>
            </div>
            <input id="ep-whatsapp" type="url" placeholder="https://wa.me/your-number" />
          </div>
          {" "}
          <div className="social-item">
            <div className="social-item-icon si-telegram">
              <i className="fab fa-telegram-plane"></i>
            </div>
            <input id="ep-telegram" type="url" placeholder="https://t.me/your-username" />
          </div>
          {" "}
          <div className="social-item">
            <div className="social-item-icon si-youtube">
              <i className="fab fa-youtube"></i>
            </div>
            <input id="ep-youtube" type="url" placeholder="https://youtube.com/@your-channel" />
          </div>
        </div>
        {" "}
        <button
          id="ep-btn"
          className="btn btn-primary btn-full"
          onClick={legacy(function (event) { saveProfileWithImage() })}
        >
          <i className="fas fa-save"></i>
          {" Save Changes"}
        </button>
      </div>
    </div>
  );
}

export default memo(EditProfileView);
