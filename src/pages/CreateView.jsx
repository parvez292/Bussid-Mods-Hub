import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * CreateView — migrated 1:1 from the original index.html markup (ids: create-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function CreateView() {
  return (
    <div id="create-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2 id="create-view-title">
          Upload Mod
        </h2>
      </div>
      {" "}
      <div style={{ padding: "18px" }}>
        <div id="edit-pending-notice" className="pending-edit-notice" style={{ display: "none" }}>
          <i className="fas fa-info-circle"></i>
          {" "}
          <span>
            {"You're editing an approved post. After saving, it will go to "}
            <strong>
              Pending Review
            </strong>
            {" until admin approves. Current version stays live."}
          </span>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Title "}
            <span className="req">
              *
            </span>
          </label>
          {" "}
          <input
            id="cr-title"
            type="text"
            className="inp"
            placeholder="e.g. Jakarta Busway Skin v2.0"
            maxLength="100"
            onInput={legacy(function (event) { updateCounter('cr-title','cr-title-count',100) })}
          />
          {" "}
          <div className="char-counter" id="cr-title-count">
            0 / 100
          </div>
          {" "}
          <div className="err-msg" id="cr-title-err">
            Title is required
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Category "}
            <span className="req">
              *
            </span>
          </label>
          {" "}
          <select id="cr-cat" className="inp">
            <option value="">
              — Select category —
            </option>
            <option>
              Skins
            </option>
            <option>
              Car Mods
            </option>
            <option>
              Road Mods
            </option>
            <option>
              Templates
            </option>
            <option>
              Codenames
            </option>
            <option>
              Creator Tools
            </option>
            <option>
              OBB
            </option>
          </select>
          {" "}
          <div className="err-msg" id="cr-cat-err">
            Please select a category
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Description "}
            <span className="req">
              *
            </span>
          </label>
          {" "}
          <textarea
            id="cr-desc"
            className="inp"
            rows="5"
            placeholder="Describe your mod, features, compatibility…"
            maxLength="1000"
            onInput={legacy(function (event) { updateCounter('cr-desc','cr-desc-count',1000) })}
          />
          {" "}
          <div className="char-counter" id="cr-desc-count">
            0 / 1000
          </div>
          {" "}
          <div className="err-msg" id="cr-desc-err">
            Description must be at least 10 characters
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Promotional Link (Optional)
          </label>
          {" "}
          <input
            type="url"
            className="inp"
            id="cr-promo-link"
            placeholder="e.g. YouTube video or Social link"
          />
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Keywords / Tags (একাধিক কিওয়ার্ড)
          </label>
          {" "}
          <input
            type="text"
            className="inp"
            id="cr-keywords"
            placeholder="e.g. bus, skin, dhaka, viral"
          />
          {" "}
          <div style={{ fontSize: "11.5px", color: "var(--t3)", marginTop: "4px" }}>
            একাধিক কিওয়ার্ড দিতে কমা (
            <strong>
              ,
            </strong>
            ) ব্যবহার করুন। এগুলো পোস্টের কার্ডে সুন্দর ট্যাগ আকারে দেখাবে।
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Download Links "}
            <span className="req">
              *
            </span>
            {" "}
            <span style={{ fontWeight: "500", color: "var(--t3)", fontSize: "12px" }}>
              (max 4)
            </span>
          </label>
          {" "}
          <div id="download-links-container"></div>
          {" "}
          <button
            type="button"
            id="add-dl-btn"
            className="btn btn-ghost btn-sm btn-full"
            onClick={legacy(function (event) { addDownloadLink() })}
            style={{ marginTop: "10px", borderStyle: "dashed", borderWidth: "1.5px" }}
          >
            <i className="fas fa-plus-circle"></i>
            {" Add Another Link "}
          </button>
          {" "}
          <div className="err-msg" id="cr-dl-err">
            At least one valid download link with platform is required
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Resource File Size (Optional)
          </label>
          {" "}
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type="number"
              min="0"
              step="0.01"
              className="inp"
              id="cr-filesize-val"
              placeholder="e.g. 150"
              style={{ flex: "1" }}
            />
            {" "}
            <select className="inp" id="cr-filesize-unit" style={{ width: "100px", flex: "0 0 100px" }}>
              <option value="MB">
                MB
              </option>
              <option value="GB">
                GB
              </option>
            </select>
          </div>
          {" "}
          <div style={{ fontSize: "11.5px", color: "var(--t3)", marginTop: "6px" }}>
            ডাউনলোড রিসোর্সের আনুমানিক সাইজ লিখুন, ইউজাররা পোস্টে সেটা দেখতে পাবে
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            ফাইল পাসওয়ার্ড (যদি থাকে)
          </label>
          {" "}
          <input type="text" className="inp" id="cr-filepass-val" placeholder="e.g. bussidmodshub" />
          {" "}
          <div style={{ fontSize: "11.5px", color: "var(--t3)", marginTop: "6px" }}>
            ডাউনলোড করা ফাইল extract/open করতে পাসওয়ার্ড লাগলে এখানে দিন — এটা পোস্টে আলাদাভাবে দেখানো হবে
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Images "}
            <span className="req">
              *
            </span>
            {" "}
            <span style={{ fontWeight: "500", color: "var(--t3)", fontSize: "12px" }}>
              (multiple allowed)
            </span>
          </label>
          {" "}
          <input
            type="file"
            id="post-images"
            accept="image/*"
            multiple
            className="inp"
            style={{ padding: "12px" }}
            onChange={legacy(function (event) { onImagesSelected(this) })}
          />
          {" "}
          <div className="img-preview-row" id="img-preview-row"></div>
          {" "}
          <div className="upload-progress-wrap" id="upload-progress">
            <progress id="upload-bar" value="0" max="100"></progress>
            {" "}
            <div className="upload-progress-label" id="upload-status">
              Uploading…
            </div>
          </div>
          {" "}
          <div className="err-msg" id="cr-img-err">
            Select at least one image
          </div>
        </div>
        {" "}
        <div className="info-box" style={{ marginBottom: "24px" }}>
          <i className="fas fa-info-circle"></i>
          {" "}
          <span>
            Images are uploaded to ImgBB. Recommended: max 5 images. Posts go to pending review until approved by admin.
          </span>
        </div>
        {" "}
        <input type="hidden" id="edit-post-id" defaultValue="" />
        {" "}
        <button
          id="cr-btn"
          className="btn btn-primary btn-full"
          onClick={legacy(function (event) { submitPost() })}
        >
          <i className="fas fa-paper-plane"></i>
          {" Submit for Review "}
        </button>
      </div>
    </div>
  );
}

export default memo(CreateView);
