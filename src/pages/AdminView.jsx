import { memo } from 'react';
import { legacy, nativeOn } from '../utils/legacyHandlers.js';

/**
 * AdminView — migrated 1:1 from the original index.html markup (ids: admin-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function AdminView() {
  return (
    <div id="admin-view" className="view">
      <div className="page-hdr">
        <h2>
          <i className="fas fa-shield-alt" style={{ color: "var(--accent)" }}></i>
          {" Admin Panel"}
        </h2>
        {" "}
        <button
          className="adm-switch-btn"
          onClick={legacy(function (event) { switchToUserPanel() })}
        >
          <i className="fas fa-user"></i>
          {" User Panel"}
        </button>
      </div>
      {" "}
      <div className="adm-tab-row no-sb">
        <button
          className="adm-tab-btn active"
          id="adm-nav-dashboard"
          onClick={legacy(function (event) { adminNavTo('dashboard') })}
        >
          <i className="fas fa-chart-line"></i>
          {" Dashboard"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-posts"
          onClick={legacy(function (event) { adminNavTo('posts') })}
        >
          <i className="fas fa-file-alt"></i>
          {" Posts "}
          <span id="adm-pending-badge" className="adm-tab-badge hidden">
            0
          </span>
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-users"
          onClick={legacy(function (event) { adminNavTo('users') })}
        >
          <i className="fas fa-users"></i>
          {" Users"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-reports"
          onClick={legacy(function (event) { adminNavTo('reports') })}
        >
          <i className="fas fa-flag"></i>
          {" Reports "}
          <span id="adm-reports-badge" className="adm-tab-badge hidden">
            0
          </span>
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-imgscan"
          onClick={legacy(function (event) { adminNavTo('imgscan') })}
        >
          <i className="fas fa-image"></i>
          {" Images"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-notifications"
          onClick={legacy(function (event) { adminNavTo('notifications') })}
        >
          <i className="fas fa-bell"></i>
          {" Notify"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-messages"
          onClick={legacy(function (event) { adminNavTo('messages') })}
        >
          <i className="fas fa-comments"></i>
          {" Chats"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-livesupport"
          onClick={legacy(function (event) { adminNavTo('livesupport') })}
          style={{ position: "relative" }}
        >
          <i className="fas fa-headset"></i>
          {" Live Support"}
          <span id="ls-admin-badge" className="notif-badge notif-badge-live hidden"></span>
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-tutorials"
          onClick={legacy(function (event) { adminNavTo('tutorials') })}
        >
          <i className="fab fa-youtube" style={{ color: "#ef4444" }}></i>
          {" Tutorials"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-security"
          onClick={legacy(function (event) { adminNavTo('security'); admLoadForceVerifiedUsers(); admLoadSecurityLogs(); })}
          style={{ position: "relative" }}
        >
          <i className="fas fa-shield-alt"></i>
          {" Security Logs"}
          <span id="sec-admin-badge" className="notif-badge notif-badge-live hidden"></span>
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-devices"
          onClick={legacy(function (event) { adminNavTo('devices') })}
        >
          <i className="fas fa-gauge-high"></i>
          {" Z+ Device Intelligence"}
        </button>
        {" "}
        <button
          className="adm-tab-btn"
          id="adm-nav-settings"
          onClick={legacy(function (event) { adminNavTo('settings') })}
        >
          <i className="fas fa-cog"></i>
          {" Settings"}
        </button>
      </div>
      {" "}
      <div id="adm-dashboard-view" className="adm-sub active">
        <div className="adm-stat-grid">
          <div
            className="adm-stat-card"
            onClick={legacy(function (event) { adminNavTo('users') })}
          >
            <div className="adm-stat-icon" style={{ background: "rgba(109, 74, 255,.12)" }}>
              👥
            </div>
            {" "}
            <div>
              <div className="adm-stat-val" id="ds-users">
                —
              </div>
              {" "}
              <div className="adm-stat-lbl">
                Users
              </div>
            </div>
          </div>
          {" "}
          <div
            className="adm-stat-card"
            onClick={legacy(function (event) { adminNavTo('posts') })}
          >
            <div className="adm-stat-icon" style={{ background: "rgba(5,150,105,.12)" }}>
              📦
            </div>
            {" "}
            <div>
              <div className="adm-stat-val" id="ds-posts">
                —
              </div>
              {" "}
              <div className="adm-stat-lbl">
                Posts
              </div>
            </div>
          </div>
          {" "}
          <div
            className="adm-stat-card"
            onClick={legacy(function (event) { adminNavTo('posts') })}
          >
            <div className="adm-stat-icon" style={{ background: "rgba(217,119,6,.12)" }}>
              ⏳
            </div>
            {" "}
            <div>
              <div className="adm-stat-val" id="ds-pending" style={{ color: "var(--warn)" }}>
                —
              </div>
              {" "}
              <div className="adm-stat-lbl">
                Pending
              </div>
            </div>
          </div>
          {" "}
          <div
            className="adm-stat-card"
            onClick={legacy(function (event) { adminNavTo('messages') })}
          >
            <div className="adm-stat-icon" style={{ background: "rgba(8,145,178,.12)" }}>
              💬
            </div>
            {" "}
            <div>
              <div className="adm-stat-val" id="ds-chats">
                —
              </div>
              {" "}
              <div className="adm-stat-lbl">
                Chats
              </div>
            </div>
          </div>
        </div>
        {" "}
        <div className="adm-sec-title">
          Recent Posts
        </div>
        {" "}
        <div id="dash-activity"></div>
      </div>
      {" "}
      <div id="adm-posts-view" className="adm-sub">
        <div className="adm-tab-row no-sb" style={{ position: "static", top: "auto" }}>
          <button
            className="adm-tab-btn active"
            data-pt="pending"
            onClick={legacy(function (event) { admSetPostTab(this) })}
          >
            ⏳ Pending
          </button>
          {" "}
          <button
            className="adm-tab-btn"
            data-pt="pending_edit"
            onClick={legacy(function (event) { admSetPostTab(this) })}
          >
            ✏️ Edit Requests
          </button>
          {" "}
          <button
            className="adm-tab-btn"
            data-pt="approved"
            onClick={legacy(function (event) { admSetPostTab(this) })}
          >
            ✅ Approved
          </button>
          {" "}
          <button
            className="adm-tab-btn"
            data-pt="all"
            onClick={legacy(function (event) { admSetPostTab(this) })}
          >
            🗂 All
          </button>
        </div>
        {" "}
        <div id="posts-content"></div>
      </div>
      {" "}
      <div id="adm-users-view" className="adm-sub">
        <div
          className="adm-search-bar"
          style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}
        >
          <input
            type="search"
            className="inp"
            id="user-search-inp"
            placeholder="Search by name or email…"
            onInput={legacy(function (event) { admFilterAndSortUsers() })}
            style={{ flex: "1", minWidth: "120px" }}
          />
          {" "}
          <select
            id="adm-user-sort"
            className="inp adm-sort-select"
            onChange={legacy(function (event) { admFilterAndSortUsers() })}
            defaultValue="name-asc"
          >
            <option value="name-asc">
              Name (A-Z)
            </option>
            <option value="date-desc">
              Newest First
            </option>
            <option value="date-asc">
              Oldest First
            </option>
            <option value="role">
              Admin First
            </option>
          </select>
          {" "}
          <span
            id="user-count"
            style={{ fontSize: "12px", color: "var(--t3)", fontWeight: "700", flexShrink: "0" }}
          ></span>
        </div>
        {" "}
        <div id="users-content"></div>
      </div>
      {" "}
      <div id="adm-notifications-view" className="adm-sub">
        <div style={{ padding: "16px" }}>
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "14px" }}
            >
              <i className="fas fa-paper-plane" style={{ color: "var(--accent)" }}></i>
              {" Compose Notification"}
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                Send To
              </label>
              {" "}
              <div className="adm-notif-target-row">
                <button
                  className="adm-notif-target-btn active"
                  id="notif-all-btn"
                  onClick={legacy(function (event) { admSetNotifTarget('all',this) })}
                >
                  <i className="fas fa-users"></i>
                  {" Everyone"}
                </button>
                {" "}
                <button
                  className="adm-notif-target-btn"
                  id="notif-user-btn"
                  onClick={legacy(function (event) { admSetNotifTarget('user',this) })}
                >
                  <i className="fas fa-user"></i>
                  {" Specific User"}
                </button>
              </div>
              {" "}
              <div id="notif-user-picker" style={{ display: "none", marginTop: "8px" }}>
                <input
                  type="text"
                  className="inp"
                  id="notif-search-inp"
                  placeholder="Search user name…"
                  onInput={legacy(function (event) { admSearchNotifUser(this.value) })}
                  style={{ marginBottom: "8px" }}
                />
                {" "}
                <div
                  id="notif-user-results"
                  style={{ maxHeight: "200px", overflowY: "auto", background: "var(--bg2)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}
                ></div>
                {" "}
                <div
                  id="notif-selected"
                  style={{ display: "none", marginTop: "8px", padding: "10px 14px", background: "var(--accent-light)", border: "1px solid rgba(109, 74, 255,.2)", borderRadius: "var(--radius-sm)", fontSize: "13px", fontWeight: "700", color: "var(--accent)" }}
                ></div>
              </div>
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                Title
              </label>
              {" "}
              <input
                type="text"
                className="inp"
                id="notif-title"
                placeholder="e.g. New Feature Available! 🎉"
              />
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                Message
              </label>
              {" "}
              <textarea
                className="inp"
                id="notif-msg"
                placeholder="Write your notification message…"
                rows="4"
              />
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                Button Text (Optional)
              </label>
              {" "}
              <input type="text" className="inp" id="notif-btn-text" placeholder="e.g. Update Now" />
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                Button Link (Optional)
              </label>
              {" "}
              <input type="url" className="inp" id="notif-btn-link" placeholder="https://example.com" />
            </div>
            {" "}
            <button
              id="notif-send-btn"
              className="btn btn-primary btn-full"
              onClick={legacy(function (event) { admSendNotification() })}
            >
              <i className="fas fa-paper-plane"></i>
              {" Send Notification "}
            </button>
          </div>
          {" "}
          <div className="adm-sec-title" style={{ padding: "0 0 10px" }}>
            Recent Notifications Sent
          </div>
          {" "}
          <div id="notif-history"></div>
        </div>
      </div>
      {" "}
      <div id="adm-reports-view" className="adm-sub">
        <div className="adm-tab-row no-sb" style={{ position: "static", top: "auto" }}>
          <button
            className="adm-tab-btn active"
            data-rt="pending"
            onClick={legacy(function (event) { admSetReportTab(this) })}
          >
            🚩 Pending
          </button>
          {" "}
          <button
            className="adm-tab-btn"
            data-rt="resolved"
            onClick={legacy(function (event) { admSetReportTab(this) })}
          >
            ✅ Resolved
          </button>
          {" "}
          <button
            className="adm-tab-btn"
            data-rt="all"
            onClick={legacy(function (event) { admSetReportTab(this) })}
          >
            🗂 All
          </button>
        </div>
        {" "}
        <div id="reports-content"></div>
      </div>
      {" "}
      <div id="adm-imgscan-view" className="adm-sub">
        <div className="imgscan-intro">
          <div
            style={{ width: "60px", height: "60px", background: "var(--accent-light)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}
          >
            <i className="fas fa-image" style={{ fontSize: "24px", color: "var(--accent)" }}></i>
          </div>
          {" "}
          <div
            style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "4px" }}
          >
            Broken Image Scanner
          </div>
          {" "}
          <div
            style={{ fontSize: "12.5px", color: "var(--t3)", lineHeight: "1.5", marginBottom: "14px" }}
          >
            সব পোস্টের ছবি চেক করে দেখবে কোনগুলো সত্যিকারভাবে ImgBB থেকে মুছে গেছে (শুধু নিশ্চিত প্রমাণ পেলেই "ব্রোকেন" দেখাবে — রঙ অনুমান করে নয়, তাই ভুলভাবে ভালো ছবি ধরা পড়বে না)।
          </div>
          {" "}
          <button
            className="btn btn-primary"
            id="imgscan-start-btn"
            onClick={legacy(function (event) { admStartImageScan() })}
          >
            <i className="fas fa-magnifying-glass"></i>
            {" Scan All Posts"}
          </button>
        </div>
        {" "}
        <div className="imgscan-progress-wrap" id="imgscan-progress-wrap">
          <div className="imgscan-progress-track">
            <div className="imgscan-progress-fill" id="imgscan-progress-fill"></div>
          </div>
          {" "}
          <div className="imgscan-progress-label" id="imgscan-progress-label">
            Scanning…
          </div>
        </div>
        {" "}
        <div className="imgscan-summary" id="imgscan-summary" style={{ display: "none" }}></div>
        {" "}
        <div id="imgscan-results"></div>
      </div>
      {" "}
      <div id="adm-messages-view" className="adm-sub">
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px 16px 0" }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={legacy(function (event) { admLoadAllChats() })}
          >
            <i className="fas fa-sync-alt"></i>
            {" Refresh"}
          </button>
        </div>
        {" "}
        <div id="msg-content"></div>
      </div>
      {" "}
      <div id="adm-livesupport-view" className="adm-sub">
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px 16px 0" }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={legacy(function (event) { admLoadLiveSupportSessions() })}
          >
            <i className="fas fa-sync-alt"></i>
            {" Refresh"}
          </button>
        </div>
        {" "}
        <div id="ls-admin-content"></div>
      </div>
      {" "}
      <div id="adm-devices-view" className="adm-sub">
        <div style={{ padding: "14px 16px" }}>
          <h3 style={{ margin: "0 0 10px", font: "800 16px var(--fd)", color: "var(--t1)" }}>
            <i className="fas fa-gauge-high" style={{ color: "var(--accent)" }}></i>
            {" Z+ Device Intelligence"}
          </h3>
          {" "}
          <div id="adm-devices-body"></div>
        </div>
      </div>
      {" "}
      <div id="adm-security-view" className="adm-sub">
        <div style={{ padding: "16px" }}>
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
          >
            <div className="adm-sec-title" style={{ padding: "0", border: "none" }}>
              <i className="fas fa-user-lock" style={{ color: "var(--accent)" }}></i>
              {" Force Verification-এ পাঠানো অ্যাকাউন্টস"}
            </div>
            {" "}
            <button
              className="btn btn-ghost btn-sm"
              onClick={legacy(function (event) { admLoadForceVerifiedUsers() })}
            >
              <i className="fas fa-sync-alt"></i>
              {" Refresh"}
            </button>
          </div>
          {" "}
          <div id="force-verified-container" style={{ marginBottom: "26px" }}></div>
          {" "}
          <div
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
          >
            <div className="adm-sec-title" style={{ padding: "0", border: "none" }}>
              {"OTP Security Logs & Alerts"}
            </div>
            {" "}
            <button
              className="btn btn-ghost btn-sm"
              onClick={legacy(function (event) { admLoadSecurityLogs() })}
            >
              <i className="fas fa-sync-alt"></i>
              {" Refresh"}
            </button>
          </div>
          {" "}
          <div id="otp-logs-container"></div>
        </div>
      </div>
      {" "}
      <div id="adm-settings-view" className="adm-sub">
        <div style={{ padding: "16px" }}>
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
            >
              <div>
                <div
                  style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
                >
                  <i className="fas fa-robot" style={{ color: "var(--accent)" }}></i>
                  {" AI Reply (Live Support)"}
                </div>
                {" "}
                <div style={{ fontSize: "12px", color: "var(--t3)", marginTop: "4px", lineHeight: "1.5" }}>
                  অফ থাকলে Live Support-এ কোনো ইউজারকে AI রিপ্লাই দেওয়া হবে না — মেসেজ সরাসরি অ্যাডমিনের জন্য অপেক্ষা করবে। অন না করা পর্যন্ত এটি ডিফল্টভাবে বন্ধ থাকে।
                </div>
              </div>
              {" "}
              <label className="toggle-switch">
                {" "}
                <input
                  type="checkbox"
                  id="ai-reply-toggle"
                  onChange={legacy(function (event) { saveAiReplySettings() })}
                />
                {" "}
                <span className="toggle-slider"></span>
                {" "}
              </label>
            </div>
          </div>
          {" "}
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
            >
              <div>
                <div
                  style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
                >
                  <i className="fas fa-tools" style={{ color: "var(--danger)" }}></i>
                  {" Maintenance Mode"}
                </div>
                {" "}
                <div style={{ fontSize: "12px", color: "var(--t3)", marginTop: "4px", lineHeight: "1.5" }}>
                  অন করলে সব ইউজারের কাছে অ্যাপ বন্ধ দেখাবে (Under Maintenance)। শুধুমাত্র অ্যাডমিনরা অ্যাপ ব্যবহার করতে পারবে।
                </div>
              </div>
              {" "}
              <label className="toggle-switch">
                {" "}
                <input
                  type="checkbox"
                  id="maint-toggle"
                  onChange={legacy(function (event) { saveMaintenanceSettings() })}
                />
                {" "}
                <span className="toggle-slider"></span>
                {" "}
              </label>
            </div>
            {" "}
            <div className="form-row" style={{ marginTop: "14px" }}>
              <label className="fl">
                Maintenance Message (Optional)
              </label>
              {" "}
              <input
                type="text"
                className="inp"
                id="maint-msg-inp"
                placeholder="We're doing some quick upgrades…"
                onBlur={legacy(function (event) { saveMaintenanceSettings() })}
              />
            </div>
            {" "}
            <div className="form-row" style={{ marginTop: "10px" }}>
              <label className="fl">
                নির্দিষ্ট সময় পর্যন্ত চালু রাখুন (Optional)
              </label>
              {" "}
              <input
                type="datetime-local"
                className="inp"
                id="maint-end-inp"
                ref={nativeOn('change', function (event) { saveMaintenanceSettings() })}
              />
              {" "}
              <div style={{ fontSize: "11px", color: "var(--t3)", marginTop: "6px", lineHeight: "1.5" }}>
                সেট করলে ইউজাররা কাউন্টডাউন টাইমার দেখবে এবং এই সময় পার হলে অ্যাপ অটোমেটিক আবার চালু হয়ে যাবে। খালি রাখলে আপনি ম্যানুয়ালি অফ না করা পর্যন্ত চালু থাকবে।
              </div>
              {" "}
              <button
                className="btn btn-ghost btn-sm"
                style={{ marginTop: "8px" }}
                onClick={legacy(function (event) { $('maint-end-inp').value='';saveMaintenanceSettings() })}
              >
                <i className="fas fa-times"></i>
                {" Clear scheduled end time"}
              </button>
            </div>
          </div>
          {" "}
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
            >
              <i className="fas fa-database" style={{ color: "var(--accent)" }}></i>
              {" Data Export"}
            </div>
            {" "}
            <div style={{ fontSize: "12px", color: "var(--t3)", marginTop: "4px", lineHeight: "1.5" }}>
              উক্ত অ্যাপের সকল ডেটা এক ক্লিকে ডাউনলোড করে নিন, JSON ফরম্যাটে (কোন প্রকার পাসওয়ার্ড ডায়ালের প্রয়োজন নেই)।
            </div>
            {" "}
            <button
              className="btn btn-outline btn-full"
              style={{ marginTop: "12px" }}
              id="direct-export-btn"
              onClick={legacy(function (event) { executeAutoDataExport() })}
            >
              <i className="fas fa-download"></i>
              {" Download All Data (JSON) "}
            </button>
          </div>
          {" "}
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
            >
              <i className="fas fa-images" style={{ color: "var(--accent)" }}></i>
              {" Home Slider Management"}
            </div>
            {" "}
            <div style={{ fontSize: "12px", color: "var(--t3)", marginTop: "4px", lineHeight: "1.5" }}>
              পোস্ট ছাড়া আলাদা কাস্টম ছবি/ব্যানার হোম স্লাইডারে যোগ করুন — এগুলো সবসময় সবার আগে দেখানো হবে। উপরে-নিচে করে ক্রম ঠিক করতে পারবেন, চাইলে লিংকও যোগ করতে পারবেন।
            </div>
            {" "}
            <div
              id="slider-admin-list"
              style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "10px" }}
            ></div>
            {" "}
            <div
              style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px dashed var(--border)" }}
            >
              <label className="fl">
                নতুন স্লাইড ছবি
              </label>
              {" "}
              <input
                type="file"
                id="slider-img-file"
                accept="image/*"
                className="inp"
                style={{ padding: "10px" }}
              />
              {" "}
              <label className="fl" style={{ marginTop: "10px" }}>
                ক্লিক করলে যেখানে যাবে (Optional লিংক)
              </label>
              {" "}
              <input type="url" id="slider-img-link" className="inp" placeholder="https://…" />
              {" "}
              <button
                className="btn btn-primary btn-full"
                style={{ marginTop: "12px" }}
                id="slider-add-btn"
                onClick={legacy(function (event) { admAddSliderImage() })}
              >
                <i className="fas fa-plus"></i>
                {" Add Slide"}
              </button>
            </div>
          </div>
          {" "}
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)" }}
            >
              <i className="fas fa-stamp" style={{ color: "var(--danger)" }}></i>
              {" Retroactive Watermarking"}
            </div>
            {" "}
            <div style={{ fontSize: "12px", color: "var(--t3)", marginTop: "4px", lineHeight: "1.5" }}>
              যেসব পুরনো পোস্টের ছবিতে ওয়াটারমার্ক নেই (এই ফিচার আসার আগে আপলোড হয়েছিল, বা কোনো কারণে বসেনি) — সেগুলো এক ক্লিকে সব খুঁজে বের করে ওয়াটারমার্ক বসিয়ে দেবে। এতে কিছুটা সময় লাগতে পারে, পেজ বন্ধ করবেন না।
            </div>
            {" "}
            <div id="watermark-progress-wrap" className="hidden" style={{ marginTop: "14px" }}>
              <div className="season-progress-track">
                <div className="season-progress-fill" id="watermark-progress-fill" style={{ width: "0%" }}></div>
              </div>
              {" "}
              <div
                id="watermark-progress-text"
                style={{ fontSize: "11.5px", color: "var(--t3)", marginTop: "6px", fontWeight: "600" }}
              ></div>
            </div>
            {" "}
            <button
              className="btn btn-outline btn-full"
              style={{ marginTop: "12px" }}
              id="watermark-all-btn"
              onClick={legacy(function (event) { admWatermarkAllPosts() })}
            >
              <i className="fas fa-stamp"></i>
              {" Watermark All Old Posts"}
            </button>
          </div>
        </div>
      </div>
      {" "}
      {/* ── ADMIN TUTORIALS VIEW ── */}
      {" "}
      <div id="adm-tutorials-view" className="adm-sub">
        <div style={{ padding: "16px" }}>
          {/* Add New Tutorial */}
          {" "}
          <div className="card" style={{ padding: "18px", marginBottom: "14px" }}>
            <div
              style={{ fontSize: "15px", fontWeight: "800", color: "var(--t1)", fontFamily: "var(--fd)", marginBottom: "14px" }}
            >
              <i className="fas fa-plus-circle" style={{ color: "var(--accent)" }}></i>
              {" Add New Tutorial"}
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                {"Tutorial Title (শিরোনাম) "}
                <span className="req">
                  *
                </span>
              </label>
              {" "}
              <input
                type="text"
                className="inp"
                id="adm-tut-title"
                placeholder="e.g. কিভাবে স্কিন সেট আপ করবেন?"
              />
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                {"YouTube Video ID "}
                <span className="req">
                  *
                </span>
              </label>
              {" "}
              <input type="text" className="inp" id="adm-tut-vid" placeholder="e.g. dQw4w9WgXcQ" />
              {" "}
              <div style={{ fontSize: "11px", color: "var(--t3)", marginTop: "4px" }}>
                শুধু ভিডিও এর ID দিন (যেমন: youtube.com/watch?v=
                <b>
                  ID
                </b>
                )
              </div>
            </div>
            {" "}
            <div className="form-row">
              <label className="fl">
                {"Description (বিস্তারিত) "}
                <span className="req">
                  *
                </span>
              </label>
              {" "}
              <textarea
                className="inp"
                id="adm-tut-desc"
                rows="5"
                placeholder="লিখে এন্টার/গ্যাপ দিন, ইউজারের কাছে ঠিক সেভাবেই শো করবে..."
              />
            </div>
            {" "}
            <button
              className="btn btn-primary btn-full"
              id="adm-tut-btn"
              onClick={legacy(function (event) { admAddTutorial() })}
            >
              <i className="fas fa-upload"></i>
              {" Publish Tutorial"}
            </button>
          </div>
          {" "}
          {/* Manage Existing Tutorials */}
          {" "}
          <div className="adm-sec-title" style={{ padding: "0 0 10px" }}>
            Manage Tutorials
          </div>
          {" "}
          <div id="adm-tut-list"></div>
        </div>
      </div>
    </div>
  );
}

export default memo(AdminView);
