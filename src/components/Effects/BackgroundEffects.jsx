import { memo } from 'react';

/**
 * BackgroundEffects — migrated 1:1 from the original index.html markup (ids: bmh-aurora, bmh-frost, bmh-snow, bg-fx, reading-progress-bar, bump-stack).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function BackgroundEffects() {
  return (
    <>
      <div id="bmh-aurora" aria-hidden="true"></div>
      {" "}
      <div id="bmh-frost" aria-hidden="true"></div>
      <canvas id="bmh-snow" aria-hidden="true"></canvas>
      {" "}
      <div id="bg-fx" aria-hidden="true">
        <div className="bg-mesh"></div>
        {" "}
        <div className="bg-grid"></div>
      </div>
      {" "}
      <div id="reading-progress-bar"></div>
      {" "}
      <div id="bump-stack"></div>
    </>
  );
}

export default memo(BackgroundEffects);
