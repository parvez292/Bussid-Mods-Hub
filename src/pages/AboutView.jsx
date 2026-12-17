import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * AboutView — migrated 1:1 from the original index.html markup (ids: about-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function AboutView() {
  return (
    <div id="about-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          About Us
        </h2>
      </div>
      {" "}
      <div className="legal-page">
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div
            style={{ width: "72px", height: "72px", borderRadius: "22px", background: "var(--grd)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", boxShadow: "0 10px 26px rgba(109, 74, 255,.35)" }}
          >
            <i className="fas fa-bus" style={{ fontSize: "30px", color: "#fff" }}></i>
          </div>
          {" "}
          <div
            style={{ fontSize: "19px", fontWeight: "900", fontFamily: "var(--fd)", color: "var(--t1)" }}
          >
            Bussid Mods Hub
          </div>
          {" "}
          <div
            style={{ fontSize: "12.5px", color: "var(--t3)", fontWeight: "600", marginTop: "2px" }}
          >
            V6.0 — Frozen Winter Edition
          </div>
        </div>
        {" "}
        <p>
          Bussid Mods Hub হলো Bus Simulator Indonesia (BUSSID) গেমের একটি বাংলাদেশ-কেন্দ্রিক মড কমিউনিটি প্ল্যাটফর্ম, যেখানে মড ক্রিয়েটর ও গেমাররা একসাথে বাস স্কিন, কার মড, ম্যাপ/রোড মড, লিভারি এবং আরও নানা ধরনের কনটেন্ট শেয়ার করতে পারেন।
        </p>
        {" "}
        <h3>
          আমাদের লক্ষ্য
        </h3>
        {" "}
        <p>
          বাংলাদেশী BUSSID কমিউনিটির জন্য একটি নির্ভরযোগ্য, সংগঠিত এবং ব্যবহারবান্ধব জায়গা তৈরি করা, যেখানে সবাই সহজে মানসম্মত মড খুঁজে পেতে এবং নিজেদের কাজ শেয়ার করতে পারে — লিডারবোর্ড, র‍্যাংক ব্যাজ এবং Hall of Fame-এর মাধ্যমে সেরা ক্রিয়েটরদের স্বীকৃতি দেওয়ার পাশাপাশি।
        </p>
        {" "}
        <h3>
          যা যা রয়েছে
        </h3>
        {" "}
        <p>
          মড আপলোড ও ডাউনলোড, রিয়েল-টাইম মেসেজিং, মাসিক লিডারবোর্ড ও Hall of Fame, র‍্যাংক-ভিত্তিক অ্যানিমেটেড অ্যাভাটার ফ্রেম, লাইভ সাপোর্ট চ্যাট, এবং একটি সক্রিয় মডারেশন সিস্টেম যা কমিউনিটিকে নিরাপদ রাখে।
        </p>
        {" "}
        <h3>
          যোগাযোগ
        </h3>
        {" "}
        <p>
          {"যেকোনো প্রশ্ন, পরামর্শ বা সহযোগিতার জন্য আমাদের "}
          <a
            onClick={legacy(function (event) { navTo('contact') })}
            style={{ color: "var(--accent)", fontWeight: "700", cursor: "pointer" }}
          >
            Contact Us
          </a>
          {" পেজ থেকে যোগাযোগ করুন।"}
        </p>
      </div>
    </div>
  );
}

export default memo(AboutView);
