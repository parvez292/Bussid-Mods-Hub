import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * FavoritesView — migrated 1:1 from the original index.html markup (ids: favorites-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function FavoritesView() {
  return (
    <div id="favorites-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          🔖 Saved Mods
        </h2>
      </div>
      {" "}
      <div id="fav-content" style={{ padding: "12px" }}></div>
    </div>
  );
}

export default memo(FavoritesView);
