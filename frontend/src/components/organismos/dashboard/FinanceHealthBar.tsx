import { useState } from "react";
import { ChevronDown, Gauge, Info } from "lucide-react";
import { PageSection } from "@/components/moleculas/PageSection";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/atoms/popover";
import {
  financeHealthScoreBadgeStyle,
  type FinanceHealthTopic,
  type FinanceScoreContentProps,
} from "@/components/organismos/dashboard/FinanceScore";
import {
  financeHealthZoneSegments,
  getFinanceHealthZoneColor,
} from "@/components/organismos/dashboard/FinanceHealthGauge";
import { useHideValues } from "@/hooks/useHideValues";
import { cn } from "@/lib/utils";
import styles from "./dashboard.module.css";

const TOPICS_ID = "finance-health-topics";
const TOPICS_OPEN_BY_DEFAULT = false;

function TopicInfoButton({
  hidden,
  topic,
  topicScore,
}: {
  hidden: boolean;
  topic: FinanceHealthTopic;
  topicScore: number;
}) {
  const shortLabel = topic.label;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Sobre ${shortLabel}`}
        className={styles.healthBarTopicInfo}
        type="button"
      >
        <Info aria-hidden size={12} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2.5rem))] gap-2 p-3" side="top">
        <PopoverHeader>
          <PopoverTitle className="text-sm font-semibold">{topic.label}</PopoverTitle>
          {hidden ? null : (
            <PopoverDescription className="text-xs font-medium tabular-nums text-foreground">
              {topic.value}
            </PopoverDescription>
          )}
        </PopoverHeader>
        <p className="text-sm leading-relaxed text-muted-foreground">{topic.detail}</p>
        <p className="text-xs font-semibold tabular-nums text-muted-foreground">
          {hidden ? "••" : topicScore} pts
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function FinanceHealthBar({
  score,
  label,
  topics,
}: FinanceScoreContentProps) {
  const { hidden } = useHideValues();
  const [topicsOpen, setTopicsOpen] = useState(TOPICS_OPEN_BY_DEFAULT);
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const activeColor = getFinanceHealthZoneColor(clampedScore);
  const zones = financeHealthZoneSegments();
  const topicRows = topics ?? [];
  const fillWidth = hidden ? 0 : clampedScore;
  const summaryLabel = hidden
    ? topicsOpen
      ? "Minimizar tópicos da saúde financeira oculta"
      : "Expandir tópicos da saúde financeira oculta"
    : topicsOpen
      ? `Minimizar tópicos da saúde financeira: ${label}, ${clampedScore} pontos de 100`
      : `Expandir tópicos da saúde financeira: ${label}, ${clampedScore} pontos de 100`;

  return (
    <PageSection icon={Gauge} title="Saúde financeira">
      <article className={styles.healthBarCard}>
        <button
          aria-controls={topicRows.length > 0 ? TOPICS_ID : undefined}
          aria-expanded={topicRows.length > 0 ? topicsOpen : undefined}
          aria-label={summaryLabel}
          className={styles.healthBarSummary}
          onClick={() => setTopicsOpen((current) => !current)}
          type="button"
        >
          <div className={styles.healthBarHeadline}>
            <span className={styles.healthBarScore}>
              <span
                className={hidden ? styles.healthBarScoreMasked : undefined}
                style={hidden ? undefined : { color: activeColor }}
              >
                {hidden ? "••" : clampedScore}
              </span>
              <span className={styles.healthBarScoreUnit}>pts</span>
            </span>
            <span
              className={cn(styles.healthBarBadge, hidden && styles.healthBarBadgeMasked)}
              style={hidden ? undefined : financeHealthScoreBadgeStyle(clampedScore)}
            >
              {hidden ? "Oculto" : label}
            </span>
            {topicRows.length > 0 ? (
              <ChevronDown
                aria-hidden
                className={cn(
                  styles.healthBarChevron,
                  styles.balanceHeroChevron,
                  topicsOpen && styles.balanceHeroChevronOpen
                )}
                size={18}
              />
            ) : null}
          </div>

          <div
            aria-hidden={hidden}
            aria-label={hidden ? "Progresso da saúde financeira oculto" : `${clampedScore} pontos de 100`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={hidden ? undefined : clampedScore}
            className={styles.healthBarTrack}
            role="progressbar"
          >
            <div className={styles.healthBarTrackInner}>
              <div className={styles.healthBarZones}>
                {zones.map((zone) => (
                  <span
                    key={zone.label}
                    className={styles.healthBarZone}
                    style={{ backgroundColor: zone.color, flex: `${zone.width} 1 0` }}
                  />
                ))}
              </div>
              <div
                className={cn(styles.healthBarFill, "finansee-progress-fill")}
                style={{
                  backgroundColor: hidden ? "var(--finansee-muted)" : activeColor,
                  width: `${fillWidth}%`,
                }}
              />
            </div>
            {hidden ? null : (
              <span
                className={styles.healthBarMarker}
                style={{ left: `${clampedScore}%`, backgroundColor: activeColor }}
              />
            )}
          </div>
          <div aria-hidden className={styles.healthBarScale}>
            <span>Péssimo</span>
            <span>Excelente</span>
          </div>
        </button>

        {topicsOpen && topicRows.length > 0 ? (
          <ul className={styles.healthBarTopics} id={TOPICS_ID}>
            {topicRows.map((topic) => {
              const topicScore = Math.max(0, Math.min(100, Math.round(topic.score)));
              const topicColor = getFinanceHealthZoneColor(topicScore);
              const Icon = topic.icon;

              return (
                <li className={styles.healthBarTopic} key={topic.id}>
                  <span
                    className={styles.healthBarTopicIcon}
                    style={{ color: hidden ? "var(--finansee-muted)" : topicColor }}
                  >
                    <Icon aria-hidden size={13} />
                  </span>
                  <span className={styles.healthBarTopicLabelRow}>
                    <span className={styles.healthBarTopicLabel}>{topic.label}</span>
                    <TopicInfoButton hidden={hidden} topic={topic} topicScore={topicScore} />
                  </span>
                  <span className={styles.healthBarTopicScore}>
                    {hidden ? "••" : topicScore}
                    <span className={styles.healthBarTopicUnit}> pts</span>
                  </span>
                  <div className={styles.healthBarTopicTrack}>
                    <div
                      className={cn(styles.healthBarTopicFill, "finansee-progress-fill")}
                      style={{
                        backgroundColor: hidden ? "var(--finansee-muted)" : topicColor,
                        width: `${hidden ? 0 : topicScore}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </article>
    </PageSection>
  );
}
