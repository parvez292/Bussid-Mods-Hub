import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * ContactView — migrated 1:1 from the original index.html markup (ids: contact-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ContactView() {
  return (
    <div id="contact-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          Contact Us
        </h2>
      </div>
      {" "}
      <div className="legal-page">
        <p>
          যেকোনো প্রশ্ন, অভিযোগ, রিপোর্ট বা সহযোগিতার প্রয়োজনে নিচের যেকোনো মাধ্যমে আমাদের সাথে যোগাযোগ করতে পারেন — আমরা যত দ্রুত সম্ভব রিপ্লাই দেওয়ার চেষ্টা করি।
        </p>
        {" "}
        <div className="contact-card-list">
          <a
            href="https://t.me/bussidmodshubcommunity"
            target="_blank"
            rel="noopener"
            className="contact-card"
          >
            {" "}
            <div
              className="contact-card-icon"
              style={{ background: "linear-gradient(135deg,#2ea6de,#0088cc)" }}
            >
              <i className="fab fa-telegram"></i>
            </div>
            {" "}
            <div className="contact-card-info">
              <div className="contact-card-label">
                Telegram Community
              </div>
              {" "}
              <div className="contact-card-value">
                t.me/bussidmodshubcommunity
              </div>
            </div>
            {" "}
            <i className="fas fa-chevron-right contact-card-arrow"></i>
            {" "}
          </a>
          {" "}
          <a href="tel:+8801600039783" className="contact-card">
            {" "}
            <div
              className="contact-card-icon"
              style={{ background: "linear-gradient(135deg,#34d399,#059669)" }}
            >
              <i className="fas fa-phone"></i>
            </div>
            {" "}
            <div className="contact-card-info">
              <div className="contact-card-label">
                Phone / WhatsApp
              </div>
              {" "}
              <div className="contact-card-value">
                +৮৮০১৬০০-০৩৯৭৮৩
              </div>
            </div>
            {" "}
            <i className="fas fa-chevron-right contact-card-arrow"></i>
            {" "}
          </a>
          {" "}
          <a href="mailto:bussidmodshub@gmail.com" className="contact-card">
            {" "}
            <div
              className="contact-card-icon"
              style={{ background: "linear-gradient(135deg,#f87171,#dc2626)" }}
            >
              <i className="fas fa-envelope"></i>
            </div>
            {" "}
            <div className="contact-card-info">
              <div className="contact-card-label">
                Email
              </div>
              {" "}
              <div className="contact-card-value">
                bussidmodshub@gmail.com
              </div>
            </div>
            {" "}
            <i className="fas fa-chevron-right contact-card-arrow"></i>
            {" "}
          </a>
        </div>
        {" "}
        <div className="alert-box alert-warn" style={{ marginTop: "20px" }}>
          <i className="fas fa-info-circle"></i>
          {" কোনো পোস্ট বা ইউজার সংক্রান্ত অভিযোগ থাকলে অ্যাপের ভেতরের Report ফিচার ব্যবহার করলে দ্রুত সমাধান পাবেন।"}
        </div>
      </div>
    </div>
  );
}

export default memo(ContactView);
