import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * LeaderboardView — migrated 1:1 from the original index.html markup (ids: leaderboard-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function LeaderboardView() {
  return (
    <div id="leaderboard-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          🏆 Leaderboard
        </h2>
      </div>
      {" "}
      <div className="tab-row">
        <button
          id="lb-w-btn"
          className="tab-btn"
          onClick={legacy(function (event) { loadLB('weekly',this) })}
        >
          <i className="fas fa-calendar-week"></i>
          {" This Week"}
        </button>
        {" "}
        <button
          id="lb-a-btn"
          className="tab-btn"
          onClick={legacy(function (event) { loadLB('alltime',this) })}
        >
          <i className="fas fa-infinity"></i>
          {" All Time"}
        </button>
        {" "}
        <button
          id="lb-h-btn"
          className="tab-btn"
          onClick={legacy(function (event) { loadLB('halloffame',this) })}
        >
          <i className="fas fa-trophy"></i>
          {" Hall of Fame"}
        </button>
        {" "}
        <button
          id="lb-m-btn"
          className="tab-btn"
          onClick={legacy(function (event) { loadLB('members',this) })}
        >
          <i className="fas fa-medal"></i>
          {" Members"}
        </button>
      </div>
      {" "}
      <div id="lb-content" style={{ padding: "12px" }}></div>
    </div>
  );
}

export default memo(LeaderboardView);
