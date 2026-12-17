import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * PostModal — migrated 1:1 from the original index.html markup (ids: post-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function PostModal() {
  return (
    <div id="post-modal" className="modal-backdrop hidden">
      <div className="modal-sheet">
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "19px", fontWeight: "800", marginBottom: "14px", color: "var(--t1)", fontFamily: "var(--fd)" }}
        >
          Edit Post
        </div>
        {" "}
        <input type="hidden" id="pm-post-id" />
        {" "}
        <div className="form-row">
          <label className="fl">
            Title
          </label>
          {" "}
          <input type="text" className="inp" id="pm-title" maxLength="100" placeholder="Post title" />
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Category
          </label>
          {" "}
          <select className="inp" id="pm-cat">
            <option value="Skins">
              🎨 Skins
            </option>
            <option value="Car Mods">
              🚗 Car Mods
            </option>
            <option value="Road Mods">
              🛣️ Road Mods
            </option>
            <option value="Templates">
              📄 Templates
            </option>
            <option value="Codenames">
              🔤 Codenames
            </option>
            <option value="Creator Tools">
              🛠️ Creator Tools
            </option>
            <option value="OBB">
              📦 OBB
            </option>
          </select>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Description
          </label>
          {" "}
          <textarea className="inp" id="pm-desc" rows="5" placeholder="Post description" />
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Status
          </label>
          {" "}
          <select className="inp" id="pm-status">
            <option value="pending">
              ⏳ Pending
            </option>
            <option value="approved">
              ✅ Approved
            </option>
            <option value="rejected">
              ❌ Rejected
            </option>
          </select>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Images "}
            <span style={{ color: "var(--t3)", fontWeight: "500" }}>
              (tap × to remove)
            </span>
          </label>
          {" "}
          <div id="pm-images-list" className="adm-review-gallery" style={{ position: "relative" }}></div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            {"Download Links "}
            <span style={{ color: "var(--t3)", fontWeight: "500" }}>
              (tap × to remove)
            </span>
          </label>
          {" "}
          <div id="pm-links-list"></div>
        </div>
        {" "}
        <div id="pm-edit-diff" style={{ display: "none" }}>
          <div className="adm-sec-title" style={{ padding: "0 0 10px" }}>
            ⚠️ Pending Edit Request
          </div>
          {" "}
          <div id="pm-diff-content"></div>
        </div>
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { admClosePostModal() })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
          {" "}
          <button
            className="btn btn-primary"
            style={{ flex: "1" }}
            id="pm-save"
            onClick={legacy(function (event) { admSavePostChanges() })}
          >
            <i className="fas fa-save"></i>
            {" Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(PostModal);
