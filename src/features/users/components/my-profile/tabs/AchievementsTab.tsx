import { memo } from "react";

import { BadgeGallery } from "../BadgeGallery";
import { RankingPanel } from "../RankingPanel";

export const AchievementsTab = memo(function AchievementsTab({
  refreshInterval,
}: {
  refreshInterval?: number;
}) {
  return (
    <div className="mt-6 space-y-6">
      {/* Ranking Section */}
      <RankingPanel refreshInterval={refreshInterval} />

      {/* Badges Section */}
      <section className="space-y-3" aria-labelledby="profile-badges-heading">
        <h2
          id="profile-badges-heading"
          className="text-base font-bold tracking-tight text-foreground"
        >
          Badges
        </h2>
        <BadgeGallery />
      </section>
    </div>
  );
});
