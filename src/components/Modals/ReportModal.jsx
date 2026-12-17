import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ReportModal — migrated 1:1 from the original index.html markup (ids: report-modal).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ReportModal() {
  return (
    <div id="report-modal" className="modal-backdrop hidden">
      <div className="modal-sheet">
        <div className="modal-handle"></div>
        {" "}
        <div
          style={{ fontSize: "19px", fontWeight: "800", marginBottom: "4px", color: "var(--t1)", fontFamily: "var(--fd)" }}
          id="report-modal-title"
        >
          <i className="fas fa-flag" style={{ color: "var(--danger)" }}></i>
          {" Report Post"}
        </div>
        {" "}
        <div
          id="report-post-title-lbl"
          style={{ fontSize: "12.5px", color: "var(--t3)", marginBottom: "16px", fontWeight: "600" }}
        ></div>
        {" "}
        <div id="report-reason-list">
          <div
            className="report-reason-opt active"
            data-reason="Spam or misleading"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Spam or misleading
            </span>
          </div>
          {" "}
          <div
            className="report-reason-opt"
            data-reason="Inappropriate content"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Inappropriate content
            </span>
          </div>
          {" "}
          <div
            className="report-reason-opt"
            data-reason="Harassment / abuse"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Harassment / abuse
            </span>
          </div>
          {" "}
          <div
            className="report-reason-opt"
            data-reason="Copyright / stolen work"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Copyright / stolen work
            </span>
          </div>
          {" "}
          <div
            className="report-reason-opt"
            data-reason="Broken / fake download link"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Broken / fake download link
            </span>
          </div>
          {" "}
          <div
            className="report-reason-opt"
            data-reason="Other"
            onClick={legacy(function (event) { selectReportReason(this) })}
          >
            <div className="rr-dot"></div>
            <span>
              Other (write below)
            </span>
          </div>
        </div>
        {" "}
        <div className="form-row">
          <label className="fl">
            Additional details (optional)
          </label>
          {" "}
          <textarea
            id="report-details"
            className="inp"
            rows="3"
            placeholder="Describe the issue…"
            maxLength="500"
          />
        </div>
        {" "}
        <input type="hidden" id="report-post-id" />
        {" "}
        <input type="hidden" id="report-type" defaultValue="post" />
        {" "}
        <input type="hidden" id="report-user-id" />
        {" "}
        <input type="hidden" id="report-user-name" />
        {" "}
        <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
          <button
            className="btn btn-ghost"
            style={{ flex: "1" }}
            onClick={legacy(function (event) { $('report-modal').classList.add('hidden') })}
          >
            <i className="fas fa-times"></i>
            {" Cancel"}
          </button>
          {" "}
          <button
            className="btn btn-danger"
            style={{ flex: "1" }}
            id="report-submit-btn"
            onClick={legacy(function (event) { submitReport() })}
          >
            <i className="fas fa-flag"></i>
            {" Submit Report"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ReportModal);
