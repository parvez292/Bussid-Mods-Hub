import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * Lightbox — migrated 1:1 from the original index.html markup (ids: lightbox).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function Lightbox() {
  return (
    <div
      id="lightbox"
      className="hidden"
      onClick={legacy(function (event) { closeLightbox() })}
    >
      <img id="lb-img" src="" alt="" />
      {" "}
      <div
        className="lb-nav"
        onClick={legacy(function (event) { event.stopPropagation() })}
      >
        <button
          onClick={legacy(function (event) { lbPrev() })}
        >
          <i className="fas fa-chevron-left"></i>
        </button>
        {" "}
        <button
          onClick={legacy(function (event) { lbNext() })}
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>
  );
}

export default memo(Lightbox);
