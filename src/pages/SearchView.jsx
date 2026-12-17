import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * SearchView — migrated 1:1 from the original index.html markup (ids: search-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function SearchView() {
  return (
    <div id="search-view" className="view">
      <div className="search-header">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <div className="search-input-wrap">
          <input
            id="search-inp"
            type="search"
            className="inp"
            placeholder="Search mods, categories, authors…"
            onInput={legacy(function (event) { onSearch() })}
          />
          {" "}
          <i className="fas fa-search search-icon"></i>
        </div>
      </div>
      {" "}
      <div id="search-suggest-box" className="search-suggest-box hidden"></div>
      {" "}
      <div id="search-filter-bar" className="search-filter-bar no-sb" style={{ display: "none" }}>
        <button
          className="filter-chip active"
          data-scat="All"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          All
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Car Mods"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          🚗 Car
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Road Mods"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          🛣️ Road
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Skins"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          🎨 Skins
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Templates"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          📄 Templates
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Codenames"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          🏷️ Codenames
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="Creator Tools"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          🛠️ Tools
        </button>
        {" "}
        <button
          className="filter-chip"
          data-scat="OBB"
          onClick={legacy(function (event) { setSearchCat(this) })}
        >
          📦 OBB
        </button>
      </div>
      {" "}
      <div id="search-sort-bar" className="sort-bar no-sb" style={{ display: "none" }}>
        <span className="sort-lbl">
          Sort:
        </span>
        {" "}
        <button
          className="sort-btn active"
          data-ssort="newest"
          onClick={legacy(function (event) { setSearchSort(this) })}
        >
          ✨ Newest
        </button>
        {" "}
        <button
          className="sort-btn"
          data-ssort="downloads"
          onClick={legacy(function (event) { setSearchSort(this) })}
        >
          ⬇️ Most Downloaded
        </button>
        {" "}
        <button
          className="sort-btn"
          data-ssort="liked"
          onClick={legacy(function (event) { setSearchSort(this) })}
        >
          ❤️ Most Liked
        </button>
      </div>
      {" "}
      <div id="trending-searches-section" style={{ padding: "14px 18px 0", display: "none" }}>
        <div
          style={{ fontSize: "11px", fontWeight: "800", color: "var(--t3)", letterSpacing: ".06em", textTransform: "uppercase", marginBottom: "10px", fontFamily: "var(--fd)" }}
        >
          <i className="fas fa-fire" style={{ color: "var(--warn)" }}></i>
          {" Trending Searches"}
        </div>
        {" "}
        <div className="trending-chip-row" id="trending-searches-list"></div>
      </div>
      {" "}
      <div id="recent-searches-section" style={{ padding: "14px 18px 0", display: "none" }}>
        <div id="recent-searches-list"></div>
      </div>
      {" "}
      <div id="search-hint" className="empty">
        <div className="empty-icon">
          <i className="fas fa-search"></i>
        </div>
        {" "}
        <h3>
          Search Mods
        </h3>
        {" "}
        <p>
          Find by title, category, or author name
        </p>
      </div>
      {" "}
      <div id="search-results" style={{ padding: "12px" }}></div>
    </div>
  );
}

export default memo(SearchView);
