import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * AuthScreen — migrated 1:1 from the original index.html markup (ids: auth-screen).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function AuthScreen() {
  return (
    <div id="auth-screen" className="hidden">
      <div className="auth-bg"></div>
      {" "}
      <div className="auth-box">
        <button
          type="button"
          className="auth-close-btn"
          id="auth-close-btn"
          onClick={legacy(function (event) { closeAuthOverlay() })}
          title="Close"
          aria-label="Close"
        >
          <i className="fas fa-times"></i>
        </button>
        {" "}
        <div className="auth-logo-wrap">
          <div className="auth-logo-icon">
            <i className="fas fa-bus"></i>
          </div>
          {" "}
          <div className="auth-brand" style={{ background: "none", WebkitTextFillColor: "initial" }}>
            <span className="brand-text-custom">
              {" "}
              <span className="bt-bussid">
                BUSSID
              </span>
              {" "}
              <span className="bt-mods">
                Mods
              </span>
              {" "}
              <span className="bt-hub">
                Hub
              </span>
              {" "}
            </span>
          </div>
          {" "}
          <div className="auth-sub">
            Bus Simulator Indonesia Mod Platform
          </div>
        </div>
        {" "}
        <div id="login-form">
          <div className="auth-title">
            Welcome back 👋
          </div>
          {" "}
          <div className="form-row">
            <label className="fl">
              Email address
            </label>
            {" "}
            <input
              id="li-email"
              type="email"
              className="inp"
              placeholder="you@example.com"
              autoComplete="email"
              onKeyDown={legacy(function (event) { if(event.key==='Enter')doLogin() })}
            />
          </div>
          {" "}
          <div className="form-row">
            <label className="fl">
              Password
            </label>
            {" "}
            <div className="pwd-wrap">
              <input
                id="li-pass"
                type="password"
                className="inp"
                placeholder="••••••••"
                autoComplete="current-password"
                onKeyDown={legacy(function (event) { if(event.key==='Enter')doLogin() })}
              />
              {" "}
              <button
                className="pwd-toggle"
                onClick={legacy(function (event) { togglePwd('li-pass',this) })}
                type="button"
              >
                <i className="fas fa-eye"></i>
              </button>
            </div>
            {" "}
            <div style={{ textAlign: "right", marginTop: "6px" }}>
              <a
                onClick={legacy(function (event) { switchAuth('forgot') })}
                style={{ fontSize: "12.5px", color: "var(--accent)", fontWeight: "700", cursor: "pointer" }}
              >
                Forgot password?
              </a>
            </div>
          </div>
          {" "}
          <div className="auth-err" id="li-err"></div>
          {" "}
          <button
            id="li-btn"
            className="btn btn-primary btn-full"
            style={{ marginTop: "12px" }}
            onClick={legacy(function (event) { doLogin() })}
          >
            <i className="fas fa-sign-in-alt"></i>
            {" Sign In"}
          </button>
          {" "}
          <div style={{ display: "flex", alignItems: "center", margin: "16px 0" }}>
            <div style={{ flex: "1", height: "1px", background: "var(--border)" }}></div>
            {" "}
            <div style={{ padding: "0 10px", fontSize: "12px", color: "var(--t3)", fontWeight: "700" }}>
              OR
            </div>
            {" "}
            <div style={{ flex: "1", height: "1px", background: "var(--border)" }}></div>
          </div>
          {" "}
          <button
            id="google-login-btn"
            className="btn btn-ghost btn-full"
            style={{ color: "var(--t1)", border: "1.5px solid var(--border)" }}
            onClick={legacy(function (event) { loginWithGoogle() })}
          >
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              style={{ width: "18px", height: "18px", marginRight: "8px" }}
            />
            {" Sign in with Google "}
          </button>
          {" "}
          <div className="auth-toggle">
            {"Don't have an account? "}
            <a
              onClick={legacy(function (event) { switchAuth('register') })}
            >
              Register here
            </a>
          </div>
        </div>
        {" "}
        <div id="forgot-form" style={{ display: "none" }}>
          <div className="auth-title">
            Reset Password 🔑
          </div>
          {" "}
          <p
            style={{ fontSize: "12.5px", color: "var(--t3)", marginBottom: "14px", lineHeight: "1.5" }}
          >
            {"আপনার জিমেইল অ্যাড্রেস দিন — একটা পাসওয়ার্ড রিসেট লিংক পাঠানো হবে (ইনবক্স না পেলে "}
            <strong>
              Spam
            </strong>
            {" ফোল্ডার চেক করুন)।"}
          </p>
          {" "}
          <div className="form-row">
            <label className="fl">
              Email address
            </label>
            {" "}
            <input
              id="fp-email"
              type="email"
              className="inp"
              placeholder="you@example.com"
              autoComplete="email"
              onKeyDown={legacy(function (event) { if(event.key==='Enter')doForgotPassword() })}
            />
          </div>
          {" "}
          <div className="auth-err" id="fp-err"></div>
          {" "}
          <div
            className="auth-succ"
            id="fp-succ"
            style={{ display: "none", fontSize: "12.5px", color: "var(--success)", fontWeight: "700", marginBottom: "10px" }}
          >
            <i className="fas fa-check-circle"></i>
            {" রিসেট লিংক পাঠানো হয়েছে! আপনার ইমেইল (Spam ফোল্ডার সহ) চেক করুন।"}
          </div>
          {" "}
          <button
            id="fp-btn"
            className="btn btn-primary btn-full"
            style={{ marginTop: "4px" }}
            onClick={legacy(function (event) { doForgotPassword() })}
          >
            <i className="fas fa-paper-plane"></i>
            {" Send Reset Link"}
          </button>
          {" "}
          <div className="auth-toggle">
            {"Remembered it? "}
            <a
              onClick={legacy(function (event) { switchAuth('login') })}
            >
              Back to Sign In
            </a>
          </div>
        </div>
        {" "}
        <div id="register-form" style={{ display: "none" }}>
          <div className="auth-title">
            Create Account 🚀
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
            <input
              id="rg-name"
              type="text"
              className="inp"
              placeholder="Your full name"
              autoComplete="name"
            />
            {" "}
            <div className="err-msg" id="rg-name-err">
              Name is required
            </div>
          </div>
          {" "}
          <div className="form-row">
            <label className="fl">
              {"Email Address "}
              <span className="req">
                *
              </span>
            </label>
            {" "}
            <input
              id="rg-email"
              type="email"
              className="inp"
              placeholder="you@example.com"
              autoComplete="email"
            />
            {" "}
            <div className="err-msg" id="rg-email-err">
              Valid email is required
            </div>
          </div>
          {" "}
          <div className="form-row">
            <label className="fl">
              {"Password "}
              <span className="req">
                *
              </span>
            </label>
            {" "}
            <div className="pwd-wrap">
              <input
                id="rg-pass"
                type="password"
                className="inp"
                placeholder="At least 6 characters"
                autoComplete="new-password"
                onInput={legacy(function (event) { updatePasswordStrength(this.value) })}
                onKeyDown={legacy(function (event) { if(event.key==='Enter')doRegister() })}
              />
              {" "}
              <button
                className="pwd-toggle"
                onClick={legacy(function (event) { togglePwd('rg-pass',this) })}
                type="button"
              >
                <i className="fas fa-eye"></i>
              </button>
            </div>
            {" "}
            <div id="pwd-strength-wrap" style={{ display: "none", marginTop: "8px" }}>
              <div className="pwd-strength-track">
                <div className="pwd-strength-fill" id="pwd-strength-fill"></div>
              </div>
              {" "}
              <div
                id="pwd-strength-label"
                style={{ fontSize: "11px", fontWeight: "700", marginTop: "4px" }}
              ></div>
            </div>
            {" "}
            <div className="err-msg" id="rg-pass-err">
              Password must be at least 6 characters
            </div>
          </div>
          {" "}
          <div className="auth-err" id="rg-err"></div>
          {" "}
          <button
            id="rg-btn"
            className="btn btn-primary btn-full"
            style={{ marginTop: "12px" }}
            onClick={legacy(function (event) { doRegister() })}
          >
            <i className="fas fa-user-plus"></i>
            {" Create Account"}
          </button>
          {" "}
          <div className="auth-toggle">
            {"Already have an account? "}
            <a
              onClick={legacy(function (event) { switchAuth('login') })}
            >
              Sign in
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(AuthScreen);
