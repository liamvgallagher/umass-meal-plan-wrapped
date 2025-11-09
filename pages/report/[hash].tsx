import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import styles from "./report.module.css";
import type { GetServerSideProps } from "next";

export default function ReportPage({
  reportDataSSR,
  ogUrl,
}: {
  reportDataSSR: any | null;
  ogUrl: string;
}) {
  const router = useRouter();
  const { hash } = router.query;

  const [formattedReport, setFormattedReport] = useState(
    reportDataSSR
      ? JSON.stringify(reportDataSSR, null, 2)
      : "Fetching report..."
  );
  const [reportData, setReportData] = useState<any>(reportDataSSR);
  const [activeTab, setActiveTab] = useState<"json" | "source">("json");
  const [copied, setCopied] = useState(false); // added
  const [shareStatus, setShareStatus] = useState<"" | "shared" | "copied">(""); // added
  const [visibleSections, setVisibleSections] = useState<boolean[]>([]);
  const sectionRefs = useRef<HTMLElement[]>([]);
  const snapContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reportData || !hash || Array.isArray(hash)) return; // already have SSR data
    const controller = new AbortController();
    const loadReport = async () => {
      try {
        const response = await fetch(`/api/report/${hash}`, {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error(`Request failed with status ${response.status}`);
        const data = await response.json();
        setReportData(data);
        setFormattedReport(JSON.stringify(data, null, 2));
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return;
        console.log(error);
        setFormattedReport("Unable to load report at this time.");
      }
    };
    loadReport();
    return () => controller.abort();
  }, [hash, reportData]);

  useEffect(() => {
    if (!snapContainerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setVisibleSections((prev) => {
          const next = [...prev];
          entries.forEach((e) => {
            const idx = sectionRefs.current.indexOf(e.target as HTMLElement);
            if (idx >= 0) {
              next[idx] = e.isIntersecting;
              // Force a reflow to guarantee CSS animation restarts when becoming visible
              if (e.isIntersecting) {
                e.target
                  .querySelectorAll(
                    `.${styles.barInner}, .${styles.weekBarInner}`
                  )
                  .forEach((el) => {
                    // Remove and re-add class to restart in edge cases
                    el.classList.remove("replay");
                    // trigger reflow
                    void (el as HTMLElement).offsetWidth;
                    el.classList.add("replay");
                  });
              }
            }
          });
          return next;
        });
      },
      { root: snapContainerRef.current, threshold: 0.2 }
    );
    sectionRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  console.log(reportData);
  const displayName = reportData?.name?.trim() || null;
  const toNumber = (v: any) => (typeof v === "number" ? v : parseFloat(v)) || 0;

  // Formatting + one-time count-up
  const formatCurrency = (n: number) =>
    (isFinite(n) ? n : 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const formatPercentWhole = (n: number) =>
    Math.round(isFinite(n) ? n : 0).toLocaleString("en-US");

  // One-time trigger when value section first becomes visible
  const [valueAnimStarted, setValueAnimStarted] = useState(false);
  useEffect(() => {
    if (visibleSections[4] && !valueAnimStarted) setValueAnimStarted(true);
  }, [visibleSections[4], valueAnimStarted]);

  // JSON syntax highlighting
  const renderJson = (value: any, depth = 0): React.ReactNode => {
    if (value === null) return <span className={styles.tokenNull}>null</span>;

    if (Array.isArray(value)) {
      return (
        <>
          <span className={styles.tokenPunc}>[</span>
          {value.map((v, i) => (
            <div
              key={i}
              className={styles.jsonLine}
              style={{ paddingLeft: depth + 1 }}
            >
              {renderJson(v, depth + 1)}
              {i < value.length - 1 && (
                <span className={styles.tokenPunc}>,</span>
              )}
            </div>
          ))}
          <div className={styles.jsonLine} style={{ paddingLeft: depth }}>
            <span className={styles.tokenPunc}>]</span>
          </div>
        </>
      );
    }

    if (typeof value === "object") {
      const entries = Object.entries(value);
      return (
        <>
          <span className={styles.tokenPunc}>{"{"}</span>
          {entries.map(([k, v], i) => (
            <div
              key={k}
              className={styles.jsonLine}
              style={{ paddingLeft: depth + 1 }}
            >
              <span className={styles.tokenKey}>"{k}"</span>
              <span className={styles.tokenColon}>: </span>
              {renderJson(v, depth + 1)}
              {i < entries.length - 1 && (
                <span className={styles.tokenPunc}>,</span>
              )}
            </div>
          ))}
          <div className={styles.jsonLine} style={{ paddingLeft: depth }}>
            <span className={styles.tokenPunc}>{"}"}</span>
          </div>
        </>
      );
    }

    if (typeof value === "string")
      return <span className={styles.tokenString}>"{value}"</span>;
    if (typeof value === "number")
      return <span className={styles.tokenNumber}>{value}</span>;
    if (typeof value === "boolean")
      return <span className={styles.tokenBool}>{String(value)}</span>;
    return <span className={styles.tokenOther}>{String(value)}</span>;
  };

  const handleCopyJson = async () => {
    const text = reportData
      ? JSON.stringify(reportData, null, 2)
      : formattedReport || "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopied(true);
      } finally {
        document.body.removeChild(ta);
      }
    } finally {
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const scrollToTop = () => {
    const scroller = snapContainerRef.current;
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${displayName || "UMass Dining"} Wrapped`,
          url,
          text: "Check out my UMass.FOOD Meal Plan Wrapped!",
        });
        setShareStatus("shared");
      } catch {
        // ignore cancel
      } finally {
        setTimeout(() => setShareStatus(""), 1800);
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setShareStatus("copied");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setShareStatus("copied");
      } finally {
        setTimeout(() => setShareStatus(""), 1800);
      }
    }
  };

  // helper to mark visible
  const v = (i: number) => (visibleSections[i] ? styles.visible : "");

  // Count-up hook
  const useCountUp = (target: number, animate: boolean, duration = 1100) => {
    const [val, setVal] = useState(0);
    useEffect(() => {
      if (!animate) return;
      let start: number | null = null;
      const from = 0;
      const diff = target - from;
      let raf: number;
      const ease = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t); // easeInOutQuad
      const step = (ts: number) => {
        if (start === null) start = ts;
        const prog = Math.min((ts - start) / duration, 1);
        const current = from + diff * ease(prog);
        setVal(current);
        if (prog < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }, [target, animate, duration]);
    return val;
  };

  const firstName = displayName ? displayName.split(/\s+/)[0] : null;
  const possessiveName = firstName
    ? firstName.endsWith("s")
      ? `${firstName}'`
      : `${firstName}'s`
    : null;

  // Numeric source values (raw)
  const payRaw = toNumber(reportData?.hypothetical_cost_pay_per_swipe);
  const planRaw = toNumber(reportData?.meal_plan_cost);
  const ddGivenRaw = toNumber(reportData?.dining_dollars_given);
  const ddAddedRaw = toNumber(reportData?.dining_dollars_added_manual);
  const ddSpentRaw = toNumber(reportData?.dining_dollars_spent);
  const totalSwipesRaw = toNumber(reportData?.swipes?.total);
  const totalPlanOutlayRaw = planRaw + ddAddedRaw;
  const savingsRaw = payRaw - planRaw;
  const utilPctRaw =
    ddSpentRaw && ddGivenRaw + ddAddedRaw
      ? (ddSpentRaw / (ddGivenRaw + ddAddedRaw)) * 100
      : 0;
  const effectiveSwipeCostRaw =
    totalSwipesRaw > 0 ? totalPlanOutlayRaw / totalSwipesRaw : 0;

  // Animate when value breakdown section (index 4) becomes visible
  const animateValueBreakdown = visibleSections[4] === true;

  const payAnim = useCountUp(payRaw, animateValueBreakdown);
  const planAnim = useCountUp(planRaw, animateValueBreakdown);
  const savingsAnim = useCountUp(savingsRaw, animateValueBreakdown);
  const utilPctAnim = useCountUp(utilPctRaw, animateValueBreakdown, 900);
  const effectiveSwipeAnim = useCountUp(
    effectiveSwipeCostRaw,
    animateValueBreakdown,
    1200
  );

  return (
    <div className={styles.root}>
      <Head>
        <title>
          {possessiveName
            ? `${possessiveName} Meal Plan Wrapped`
            : "Meal Plan Wrapped"}
        </title>
        <meta
          name="description"
          content={`${possessiveName ? possessiveName : "Your"} Meal Plan Wrapped report`}
        />
        <link rel="icon" type="image/png" href="/favicon.png" />

        <meta
          name="title"
          content={
            possessiveName
              ? `${possessiveName} Meal Plan Wrapped`
              : "UMass Meal Plan Wrapped"
          }
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={ogUrl} />
        <meta
          property="og:title"
          content={
            possessiveName
              ? `${possessiveName} Meal Plan Wrapped`
              : "UMass Meal Plan Wrapped"
          }
        />
        <meta
          property="og:description"
          content="See where, when, and how you ate. Track value vs pay-per-swipe."
        />
        <meta property="og:image" content="https://umass.food/banner.png" />

        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content={ogUrl} />
        <meta
          property="twitter:title"
          content={
            possessiveName
              ? `${possessiveName} Meal Plan Wrapped`
              : "UMass Meal Plan Wrapped"
          }
        />
        <meta
          property="twitter:description"
          content="See where, when, and how you ate. Track value vs pay-per-swipe."
        />
        <meta
          property="twitter:image"
          content="https://umass.food/banner.png"
        />
      </Head>
      <div className={styles.snapContainer} ref={snapContainerRef}>
        <section
          ref={(el) => {
            if (el) sectionRefs.current[0] = el;
          }}
          className={`${styles.snapItem} ${styles.hero} ${v(0)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampSingle}>
              DATA FROM
              <span className={styles.stampAccent}>UMASS.FOOD</span>
            </span>
          </div>
          <img src="/logo.png" alt="Logo" />
          <h1>
            Meal Plan <span className={styles.accent}>Wrapped 🌯</span>
          </h1>
          <h1>{displayName ? `${displayName}` : "Dining Wrapped"}</h1>
          <p className={styles.kicker}>
            {reportData &&
              `Active ${reportData.meal_plan_active_days} days • ${reportData.swipes?.total ?? 0} swipes`}
          </p>

          <div className={styles.heroActions}>
            <button
              type="button"
              onClick={handleShare}
              className={styles.actionBtn}
              aria-live="polite"
            >
              {shareStatus === "copied"
                ? "Link Copied!"
                : shareStatus === "shared"
                  ? "Shared!"
                  : "Share report"}
            </button>
            <a
              href="/"
              className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
            >
              Create Your Own
            </a>
          </div>

          <div className={styles.scrollHint}>Scroll ↓</div>
        </section>

        {/* Swipe Overview */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[1] = el;
          }}
          className={`${styles.snapItem} ${styles.theme1} ${v(1)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>dining hall mix</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Your Dining Hall Mix</h2>
            <p className={styles.subtitle}>
              {reportData?.swipes?.total} total swipes across halls
            </p>
            <div className={styles.barChart}>
              {(() => {
                const halls = reportData?.swipes?.by_dining_hall || {};
                const max = Math.max(
                  ...Object.values(halls).map((h: any) => h.total || 0),
                  1
                );
                return Object.entries(halls).map(([hall, data]: any) => {
                  const pct = (data.total / max) * 100;
                  return (
                    <div key={hall} className={styles.barItem}>
                      <div className={styles.barOuter}>
                        <div
                          className={styles.barInner}
                          style={{ ["--h" as any]: `${pct}%` }}
                          title={`${data.total} swipes`}
                        />
                      </div>
                      <span className={styles.barLabel}>{hall}</span>
                      <span className={styles.barValue}>{data.total}</span>
                    </div>
                  );
                });
              })()}
            </div>
            <p className={styles.note}>
              Most visited:{" "}
              {(() => {
                const halls = reportData?.swipes?.by_dining_hall || {};
                const sorted = Object.entries(halls).sort(
                  (a: any, b: any) => b[1].total - a[1].total
                );
                return sorted[0]?.[0] || "—";
              })()}
            </p>
          </div>
        </section>

        {/* Meal Type Breakdown */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[2] = el;
          }}
          className={`${styles.snapItem} ${styles.theme2} ${v(2)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Meal types</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Meal Types</h2>
            <div className={styles.flexCols}>
              {(() => {
                const halls = reportData?.swipes?.by_dining_hall || {};
                const agg: Record<string, number> = {};
                Object.values(halls).forEach((h: any) => {
                  Object.entries(h.by_meal_type).forEach(([k, v]: any) => {
                    agg[k] = (agg[k] || 0) + v;
                  });
                });
                const total =
                  Object.values(agg).reduce((a, b) => a + b, 0) || 1;
                return (
                  <ul className={styles.pillList}>
                    {Object.entries(agg).map(([type, count]) => {
                      const pct = Math.round((count / total) * 100);
                      return (
                        <li key={type} className={styles.pill}>
                          {type}{" "}
                          <span>
                            {count} • {pct}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                );
              })()}
              <div className={styles.weekChartWrap}>
                <h3 className={styles.smallHeading}>Average Meals / Day</h3>
                <div className={styles.weekBars}>
                  {(() => {
                    const days =
                      reportData?.swipes?.average_meals_per_day_of_week || {};
                    const max = Math.max(
                      1,
                      ...Object.values(
                        days as Record<string, number | string>
                      ).map((v) => Number(v) || 0)
                    );
                    const order = [
                      "sun",
                      "mon",
                      "tue",
                      "wed",
                      "thu",
                      "fri",
                      "sat",
                    ];
                    return order.map((d) => {
                      const val = (days as any)[d] ?? 0;
                      return (
                        <div key={d} className={styles.weekCol}>
                          <div className={styles.weekBarOuter}>
                            <div
                              className={styles.weekBarInner}
                              style={{
                                ["--h" as any]: `${(val / max) * 100}%`,
                              }}
                              title={`${d} ${val}`}
                            />
                          </div>
                          <span className={styles.weekLabel}>{d}</span>
                          <span className={styles.weekVal}>{val}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline / Earliest Latest */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[3] = el;
          }}
          className={`${styles.snapItem} ${styles.theme3} ${v(3)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Timeline highlights</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Your Dining Timeline</h2>
            <div className={styles.timelineGrid}>
              <div className={styles.timeCard}>
                <h3>First Swipe</h3>
                <p className={styles.bigNum}>
                  {reportData?.earliest_dining_swipe?.time || "—"}
                </p>
                <p className={styles.meta}>
                  {reportData?.earliest_dining_swipe?.date}
                </p>
                <p className={styles.meta}>
                  {reportData?.earliest_dining_swipe?.location}
                </p>
              </div>
              <div className={styles.timeCard}>
                <h3>Latest Swipe</h3>
                <p className={styles.bigNum}>
                  {reportData?.latest_dining_swipe?.time || "—"}
                </p>
                <p className={styles.meta}>
                  {reportData?.latest_dining_swipe?.date}
                </p>
                <p className={styles.meta}>
                  {reportData?.latest_dining_swipe?.location}
                </p>
              </div>
              <div className={styles.timeCard}>
                <h3>Active Days</h3>
                <p className={styles.bigNum}>
                  {reportData?.meal_plan_active_days || "—"}
                </p>
                <p className={styles.meta}>On plan</p>
              </div>
            </div>

            {/* Semester 1 progress to Dec 9 */}
            {(() => {
              const startStr =
                reportData?.first_meal_after_plan_loaded ||
                reportData?.earliest_dining_swipe?.date ||
                null;
              const startDate = startStr
                ? new Date(`${startStr}T00:00:00`)
                : null;
              const year = startDate
                ? startDate.getFullYear()
                : new Date().getFullYear();
              const endDate = new Date(year, 11, 9); // Dec (11) 9
              const refStr = reportData?.most_recent_meal_this_year || null;
              const refDate = refStr
                ? new Date(`${refStr}T00:00:00`)
                : new Date();

              const s = startDate ?? new Date(year, 7, 31); // fallback Aug 31
              const e = endDate;
              const r = refDate > e ? e : refDate;
              const totalDays = Math.max(
                1,
                Math.round((e.getTime() - s.getTime()) / 86400000)
              );
              const elapsedDays = Math.max(
                0,
                Math.round((r.getTime() - s.getTime()) / 86400000)
              );
              const pct = Math.min(
                100,
                Math.max(0, (elapsedDays / totalDays) * 100)
              );

              return (
                <div className={styles.semesterBox}>
                  <div className={styles.semesterHeader}>
                    <span>Semester 1 Progress</span>
                    <span>{Math.round(pct)}%</span>
                  </div>
                  <div className={styles.semesterTimeline}>
                    <div
                      className={styles.semesterFill}
                      style={{ ["--p" as any]: `${pct}%` }}
                      aria-label={`Semester progress ${Math.round(pct)} percent`}
                    />
                    <div className={styles.semesterMarks}>
                      <span
                        className={styles.semesterMark}
                        style={{ left: "0%" }}
                      >
                        {startStr || "Start"}
                      </span>
                      <span
                        className={`${styles.semesterMark} ${styles.semesterMarkCurrent}`}
                        style={{ left: `${pct}%` }}
                      >
                        {refStr || new Date().toISOString().slice(0, 10)}
                      </span>
                      <span
                        className={styles.semesterMark}
                        style={{ left: "100%" }}
                      >
                        {`${year}-12-09`}
                      </span>
                    </div>
                  </div>
                  <div className={styles.semesterMeta}>
                    <span>
                      {elapsedDays} of {totalDays} days
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* Cost Efficiency (Value Snapshot) */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[4] = el;
          }}
          className={`${styles.snapItem} ${styles.theme4} ${v(4)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Value</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Value Snapshot</h2>
            {(() => {
              const payRaw = toNumber(
                reportData?.hypothetical_cost_pay_per_swipe
              );
              const planRaw = toNumber(reportData?.meal_plan_cost);
              const ddGivenRaw = toNumber(reportData?.dining_dollars_given);
              const ddAddedRaw = toNumber(
                reportData?.dining_dollars_added_manual
              );
              const ddSpentRaw = toNumber(reportData?.dining_dollars_spent);
              const totalSwipesRaw = toNumber(reportData?.swipes?.total);
              const totalPlanOutlayRaw = planRaw + ddAddedRaw;
              const savingsRaw = payRaw - planRaw;
              const utilPctRaw =
                ddSpentRaw && ddGivenRaw + ddAddedRaw
                  ? (ddSpentRaw / (ddGivenRaw + ddAddedRaw)) * 100
                  : 0;

              const effSwipeRaw =
                totalSwipesRaw > 0 ? totalPlanOutlayRaw / totalSwipesRaw : 0;
              const avgPayPerSwipeRaw =
                totalSwipesRaw > 0 ? payRaw / totalSwipesRaw : 0;

              // Count-up once
              const effAnim = useCountUp(effSwipeRaw, valueAnimStarted, 900);
              const avgAnim = useCountUp(
                avgPayPerSwipeRaw,
                valueAnimStarted,
                900
              );
              const planAnim = useCountUp(planRaw, valueAnimStarted, 900);
              const payAnim = useCountUp(payRaw, valueAnimStarted, 900);
              const savingsAnim = useCountUp(savingsRaw, valueAnimStarted, 900);
              const utilPctAnim = useCountUp(utilPctRaw, valueAnimStarted, 800);

              const ratio =
                avgPayPerSwipeRaw > 0
                  ? Math.min(1, Math.max(0, effSwipeRaw / avgPayPerSwipeRaw))
                  : 0;

              return (
                <div className={styles.valueCompact}>
                  {/* Cost per swipe highlight (no donut) */}
                  <div className={styles.swipeCard}>
                    <div className={styles.swipeValue}>
                      $
                      {formatCurrency(valueAnimStarted ? effAnim : effSwipeRaw)}
                      <span className={styles.swipeLabel}>per swipe</span>
                    </div>
                    <div className={styles.swipeCompare}>
                      vs $
                      {formatCurrency(
                        valueAnimStarted ? avgAnim : avgPayPerSwipeRaw
                      )}{" "}
                      avg pay-per
                    </div>
                    <div className={styles.swipeMeter}>
                      <div
                        className={styles.swipeMeterFill}
                        style={{
                          width: valueAnimStarted ? `${ratio * 100}%` : "0%",
                        }}
                        aria-label={`Effective vs avg ${Math.round(ratio * 100)}%`}
                      />
                    </div>
                  </div>

                  {/* Compact metric chips */}
                  <div className={styles.metricChips}>
                    <div className={styles.metricChip}>
                      <span className={styles.mcLabel}>Plan</span>
                      <span className={styles.mcValue}>
                        ${formatCurrency(valueAnimStarted ? planAnim : planRaw)}
                      </span>
                    </div>
                    <div className={styles.metricChip}>
                      <span className={styles.mcLabel}>Hypothetical</span>
                      <span className={styles.mcValue}>
                        ${formatCurrency(valueAnimStarted ? payAnim : payRaw)}
                      </span>
                    </div>
                    <div
                      className={`${styles.metricChip} ${
                        savingsRaw > 0 ? styles.goodChip : styles.badChip
                      }`}
                    >
                      <span className={styles.mcLabel}>Savings</span>
                      <span
                        className={`${styles.mcValue} ${
                          savingsRaw > 0 ? styles.good : styles.bad
                        }`}
                      >
                        $
                        {formatCurrency(
                          valueAnimStarted ? savingsAnim : savingsRaw
                        )}
                      </span>
                    </div>
                    <div className={styles.metricChip}>
                      <span className={styles.mcLabel}>Dining $ Used</span>
                      <span className={styles.mcValue}>
                        {formatPercentWhole(
                          valueAnimStarted ? utilPctAnim : utilPctRaw
                        )}
                        %
                      </span>
                    </div>
                    {/* <div className={styles.metricChipWide}>
                      <span className={styles.mcLabel}>Suggested Plan</span>
                      <span className={styles.mcValueSmall}>
                        {reportData?.ideal_meal_plan_based_on_swipes || "—"}
                      </span>
                    </div> */}
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* Dining Dollars Donut */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[5] = el;
          }}
          className={`${styles.snapItem} ${styles.theme5} ${v(5)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Dining dollars</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Dining Dollars</h2>
            {(() => {
              const locs = reportData?.dining_dollars_spent_by_location || {};
              const rawEntries = Object.entries(locs).map(
                ([k, v]) => [k, toNumber(v)] as [string, number]
              );
              const total = rawEntries.reduce((sum, [, v]) => sum + v, 0);
              const den = total > 0 ? total : 1;

              const palette = [
                "#a20033",
                "#e11d48",
                "#f59e0b",
                "#0ea5e9",
                "#6366f1",
                "#10b981",
                "#f472b6",
                "#f97316",
              ];

              let acc = 0;
              const sliceMeta = rawEntries.map(([label, value], i) => {
                const start = (acc / den) * 100;
                acc += value;
                const end = (acc / den) * 100;
                return {
                  label,
                  value,
                  start,
                  end,
                  color: palette[i % palette.length],
                };
              });

              const slices =
                total > 0
                  ? sliceMeta
                      .map(
                        (m) =>
                          `${m.color} ${m.start.toFixed(2)}% ${m.end.toFixed(2)}%`
                      )
                      .join(", ")
                  : `${palette[0]} 0% 100%`;

              const legendEntries = [...sliceMeta].sort(
                (a, b) => b.value - a.value
              );

              return (
                <div className={styles.donutWrap}>
                  <div
                    className={styles.donut}
                    style={{ background: `conic-gradient(${slices})` }}
                    aria-label="Dining dollars distribution"
                  >
                    <div className={styles.donutHole}>
                      ${total.toFixed(2)}
                      <span>Spent</span>
                    </div>
                  </div>
                  <ul className={styles.legend}>
                    {legendEntries.map((m) => {
                      const pct = (m.value / den) * 100;
                      return (
                        <li key={m.label}>
                          <span
                            className={styles.swatch}
                            style={{ background: m.color }}
                          />
                          {m.label} <em>{pct.toFixed(1)}%</em>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })()}
          </div>
        </section>

        {/* Guest Meals */}
        <section
          ref={(el) => {
            if (el) sectionRefs.current[6] = el;
          }}
          className={`${styles.snapItem} ${styles.theme6} ${styles.stack} ${v(6)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Guest meals</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Guest Meals</h2>
            {(() => {
              const g = reportData?.guest_meals || { given: 0, spent: 0 };
              const given = toNumber(g.given);
              const spent = toNumber(g.spent);
              const pct = given > 0 ? (spent / given) * 100 : 0;
              return (
                <div className={styles.guestWrap}>
                  <div className={styles.ring}>
                    <svg viewBox="0 0 36 36" className={styles.ringSvg}>
                      <circle
                        className={styles.ringTrack}
                        cx="18"
                        cy="18"
                        r="16"
                        pathLength={100}
                      />
                      <circle
                        className={styles.ringProgress}
                        cx="18"
                        cy="18"
                        r="16"
                        pathLength={100}
                        style={{
                          strokeDashoffset: visibleSections[6]
                            ? 100 - pct
                            : 100,
                        }}
                      />
                    </svg>
                    <div className={styles.ringCenter}>
                      {spent}/{given}
                      <span>used</span>
                    </div>
                  </div>
                  <p className={styles.meta}>
                    {given === 0
                      ? "No guest meals allocated"
                      : `${pct.toFixed(0)}% of guest meals shared.`}
                  </p>
                </div>
              );
            })()}
          </div>
          {/* Back to top button BELOW the card */}
          <button
            type="button"
            className={styles.backTopBtn}
            onClick={scrollToTop}
          >
            Back to Top
          </button>
        </section>

        {/* Raw report with tabs
        <section
          ref={(el) => (sectionRefs.current[7] = el!)}
          className={`${styles.snapItem} ${styles.themeEnd} ${v(7)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Raw data</span>
          </div>
          <div className={styles.panel}>
            <h2 className={styles.sectionTitle}>Raw Report</h2>

            <div className={styles.tabs}>
              <div
                className={styles.tabList}
                role="tablist"
                aria-label="Raw report tabs"
              >
                <button
                  role="tab"
                  id="tab-json"
                  aria-selected={activeTab === "json"}
                  aria-controls="panel-json"
                  className={`${styles.tab} ${activeTab === "json" ? styles.tabActive : ""}`}
                  onClick={() => setActiveTab("json")}
                  type="button"
                >
                  JSON
                </button>
                <button
                  role="tab"
                  id="tab-source"
                  aria-selected={activeTab === "source"}
                  aria-controls="panel-source"
                  className={`${styles.tab} ${activeTab === "source" ? styles.tabActive : ""}`}
                  onClick={() => setActiveTab("source")}
                  type="button"
                >
                  Source
                </button>
              </div>

              <div
                role="tabpanel"
                id="panel-json"
                aria-labelledby="tab-json"
                hidden={activeTab !== "json"}
              >
                <div
                  className={styles.jsonWrap}
                  role="region"
                  aria-label="Report JSON"
                >
                  <button
                    type="button"
                    className={`${styles.copyBtn} ${styles.copyBtnFloating} ${copied ? styles.copyBtnSuccess : ""}`}
                    onClick={handleCopyJson}
                    aria-live="polite"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                  {reportData ? (
                    renderJson(reportData)
                  ) : (
                    <pre className={styles.pre}>{formattedReport}</pre>
                  )}
                </div>
              </div>

              <div
                role="tabpanel"
                id="panel-source"
                aria-labelledby="tab-source"
                hidden={activeTab !== "source"}
              >
                <div className={styles.iframeWrap}>
                  {typeof hash === "string" ? (
                    <iframe
                      title="Original report"
                      src={`/source.html`}
                      className={styles.iframe}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={styles.iframeFallback}>
                      Unable to load source URL.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          ref={(el) => (sectionRefs.current[8] = el!)}
          className={`${styles.snapItem} ${styles.end} ${v(8)}`}
        >
          <div className={styles.stamp}>
            <span className={styles.stampMain}>UMASS.FOOD</span>
            <span className={styles.stampSub}>Thanks for dining</span>
          </div>
          <p style={{ opacity: 0.9 }}>
            Scroll again anytime. Thanks for dining.
          </p>
        </section> */}
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const { hash } = ctx.query as { hash: string };
  const proto = (ctx.req.headers["x-forwarded-proto"] as string) || "http";
  const host = ctx.req.headers.host!;
  const base = `${proto}://${host}`;

  let reportDataSSR: any = null;
  try {
    const res = await fetch(`${base}/api/report/${encodeURIComponent(hash)}`);
    if (res.ok) reportDataSSR = await res.json();
  } catch {
    // ignore
  }

  return {
    props: {
      reportDataSSR,
      ogUrl: `${base}${ctx.resolvedUrl}`,
    },
  };
};
