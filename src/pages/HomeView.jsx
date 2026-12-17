import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * HomeView — migrated 1:1 from the original index.html markup (ids: home-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function HomeView() {
  return (
    <div id="home-view" className="view active">
      <div id="bmh-lang-bar" className="bmh-lang-bar" data-no-i18n="">
        <div className="bmh-lang-sw" role="group" aria-label="Language">
          <i className="fas fa-language bmh-lang-ic" aria-hidden="true"></i>
          {" "}
          <button type="button" data-lang="en" aria-pressed="true" className="on" lang="en">
            EN
          </button>
          {" "}
          <button type="button" data-lang="bn" aria-pressed="false" lang="bn">
            বাংলা
          </button>
        </div>
      </div>
      {" "}
      <div className="featured-wrapper" id="featured-wrapper" style={{ display: "none" }}>
        <div
          className="featured-slider"
          id="featured-slider"
          onScroll={legacy(function (event) { updateSliderDots(this) })}
        ></div>
      </div>
      {" "}
      <div id="marquee-container" style={{ display: "none" }}>
        <div
          className="marquee-wrap"
          onClick={legacy(function (event) { handleMarqueeClick() })}
        >
          <div className="marquee-icon">
            <i className="fas fa-bullhorn"></i>
          </div>
          {" "}
          <div className="marquee-content">
            <div className="marquee-track" id="marquee-track">
              <span id="marquee-text">
                Loading notice...
              </span>
              {" "}
              <span id="marquee-text-dup" aria-hidden="true">
                Loading notice...
              </span>
            </div>
          </div>
          {" "}
          <i className="fas fa-chevron-right" style={{ fontSize: "14px", opacity: "0.7" }}></i>
        </div>
      </div>
      {" "}
      <div id="home-cat-carousel" className="cat-carousel no-sb">
        <div
          className="cc-card active"
          data-cat="All"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#6d4aff,#4fd1ff)" }}>
            <i className="fas fa-layer-group"></i>
          </div>
          {" "}
          <div className="cc-label">
            All Mods
          </div>
          {" "}
          <div className="cc-count" data-cc-count="All">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Car Mods"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#e11d48,#f97316)" }}>
            <i className="fas fa-bus-alt"></i>
          </div>
          {" "}
          <div className="cc-label">
            Bus Mods
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Car Mods">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Road Mods"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#059669,#22c55e)" }}>
            <i className="fas fa-road"></i>
          </div>
          {" "}
          <div className="cc-label">
            Map / Road
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Road Mods">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Skins"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#2563eb,#38bdf8)" }}>
            <i className="fas fa-paint-brush"></i>
          </div>
          {" "}
          <div className="cc-label">
            Skins / Livery
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Skins">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Templates"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#d97706,#f59e0b)" }}>
            <i className="fas fa-file-alt"></i>
          </div>
          {" "}
          <div className="cc-label">
            Templates
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Templates">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Codenames"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#6d28d9,#a855f7)" }}>
            <i className="fas fa-code"></i>
          </div>
          {" "}
          <div className="cc-label">
            Codenames
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Codenames">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="Creator Tools"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#0891b2,#06b6d4)" }}>
            <i className="fas fa-magic"></i>
          </div>
          {" "}
          <div className="cc-label">
            Creator Tools
          </div>
          {" "}
          <div className="cc-count" data-cc-count="Creator Tools">
            •
          </div>
        </div>
        {" "}
        <div
          className="cc-card"
          data-cat="OBB"
          onClick={legacy(function (event) { setCatCarousel(this) })}
        >
          <div className="cc-icon" style={{ background: "linear-gradient(135deg,#be123c,#fb7185)" }}>
            <i className="fas fa-box-archive"></i>
          </div>
          {" "}
          <div className="cc-label">
            OBB
          </div>
          {" "}
          <div className="cc-count" data-cc-count="OBB">
            •
          </div>
        </div>
      </div>
      {" "}
      <div style={{ padding: "12px" }}>
        <div className="sort-bar no-sb" style={{ paddingBottom: "8px" }}>
          <span className="sort-lbl">
            Sort:
          </span>
          {" "}
          <button
            className="sort-btn active"
            data-sort="newest"
            onClick={legacy(function (event) { setSort(this) })}
          >
            ✨ Newest
          </button>
          {" "}
          <button
            className="sort-btn"
            data-sort="popular"
            onClick={legacy(function (event) { setSort(this) })}
          >
            🔥 Popular
          </button>
          {" "}
          <button
            className="sort-btn"
            data-sort="downloads"
            onClick={legacy(function (event) { setSort(this) })}
          >
            ⬇️ Downloads
          </button>
          {" "}
          <button
            className="sort-btn"
            data-sort="liked"
            onClick={legacy(function (event) { setSort(this) })}
          >
            ❤️ Liked
          </button>
        </div>
        {" "}
        <div style={{ padding: "12px" }}>
          <div id="home-loading" className="sk-fade" style={{ display: "none" }}>
            <div className="card" style={{ marginBottom: "12px" }}>
              <div className="sk" style={{ height: "220px", animationDelay: "0ms" }}></div>
              {" "}
              <div style={{ padding: "16px" }}>
                <div className="sk-row">
                  <div
                    className="sk sk-avatar"
                    style={{ width: "36px", height: "36px", animationDelay: "80ms" }}
                  ></div>
                  {" "}
                  <div className="sk" style={{ height: "11px", width: "40%", animationDelay: "80ms" }}></div>
                </div>
                {" "}
                <div
                  className="sk"
                  style={{ height: "14px", width: "55%", marginBottom: "10px", animationDelay: "120ms" }}
                ></div>
                {" "}
                <div className="sk" style={{ height: "12px", width: "80%", animationDelay: "160ms" }}></div>
              </div>
            </div>
            {" "}
            <div className="card" style={{ marginBottom: "12px" }}>
              <div className="sk" style={{ height: "220px", animationDelay: "120ms" }}></div>
              {" "}
              <div style={{ padding: "16px" }}>
                <div className="sk-row">
                  <div
                    className="sk sk-avatar"
                    style={{ width: "36px", height: "36px", animationDelay: "200ms" }}
                  ></div>
                  {" "}
                  <div className="sk" style={{ height: "11px", width: "35%", animationDelay: "200ms" }}></div>
                </div>
                {" "}
                <div
                  className="sk"
                  style={{ height: "14px", width: "65%", marginBottom: "10px", animationDelay: "240ms" }}
                ></div>
                {" "}
                <div className="sk" style={{ height: "12px", width: "75%", animationDelay: "280ms" }}></div>
              </div>
            </div>
            {" "}
            <div className="card">
              <div className="sk" style={{ height: "220px", animationDelay: "240ms" }}></div>
              {" "}
              <div style={{ padding: "16px" }}>
                <div className="sk-row">
                  <div
                    className="sk sk-avatar"
                    style={{ width: "36px", height: "36px", animationDelay: "320ms" }}
                  ></div>
                  {" "}
                  <div className="sk" style={{ height: "11px", width: "45%", animationDelay: "320ms" }}></div>
                </div>
                {" "}
                <div
                  className="sk"
                  style={{ height: "14px", width: "50%", marginBottom: "10px", animationDelay: "360ms" }}
                ></div>
                {" "}
                <div className="sk" style={{ height: "12px", width: "70%", animationDelay: "400ms" }}></div>
              </div>
            </div>
          </div>
          {" "}
          <div id="home-posts"></div>
          {" "}
          <div id="home-empty" className="empty" style={{ display: "none" }}>
            <div className="empty-icon">
              <i className="fas fa-box-open"></i>
            </div>
            {" "}
            <h3>
              No mods yet
            </h3>
            {" "}
            <p>
              Be the first to upload a mod in this category!
            </p>
            {" "}
            <button
              className="btn btn-primary"
              onClick={legacy(function (event) { openNewPost() })}
              style={{ marginTop: "8px" }}
            >
              <i className="fas fa-plus"></i>
              {" Upload Mod"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(HomeView);
