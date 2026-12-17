import { memo } from 'react';
import { legacy } from '../../utils/legacyHandlers.js';

/**
 * ScrollTopButton — migrated 1:1 from the original index.html markup (ids: scroll-top).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function ScrollTopButton() {
  return (
    <div
      id="scroll-top"
      onClick={legacy(function (event) { window.scrollTo({top: 0, behavior: 'smooth'}) })}
      style={{ padding: "0", display: "flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent" }}
    >
      <svg
        className="scroll-ring"
        width="48"
        height="48"
        style={{ transform: "rotate(-90deg)", position: "absolute" }}
      >
        {" "}
        <circle cx="24" cy="24" r="21" fill="var(--card)" stroke="var(--border)" strokeWidth="2.5" />
        {" "}
        <circle
          className="scroll-ring-fill"
          cx="24"
          cy="24"
          r="21"
          fill="transparent"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeDasharray="132"
          strokeDashoffset="132"
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.1s linear" }}
        />
        {" "}
      </svg>
      {" "}
      <i className="fas fa-arrow-up" style={{ zIndex: "2" }}></i>
    </div>
  );
}

export default memo(ScrollTopButton);
