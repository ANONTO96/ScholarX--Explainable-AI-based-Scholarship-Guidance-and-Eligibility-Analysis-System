
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  GraduationCap,
} from "lucide-react";

import opportunities from "../../data/opportunities.json";
import { analyzeOpportunity } from "../../utils/eligibility";
import { useDashboard } from "../../context/Dashboard/useDashboard";

// ============================================================
// API CONFIGURATION
// ============================================================

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const JSON_HISTORY_ENDPOINT =
  `${API_BASE_URL}/api/matching/json-history`;

// ============================================================
// API HELPERS
// ============================================================

function getToken() {
  return localStorage.getItem("token");
}

async function saveJsonAnalysis(payload) {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const response = await fetch(JSON_HISTORY_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof body.detail === "string"
        ? body.detail
        : body.message || "Could not save the analysis history."
    );
  }

  if (body.success === false) {
    throw new Error(
      body.message || "Could not save the analysis history."
    );
  }

  return body;
}

// ============================================================
// OPPORTUNITY HELPERS
// ============================================================

function getOpportunityList() {
  if (Array.isArray(opportunities)) {
    return opportunities;
  }

  if (Array.isArray(opportunities?.opportunities)) {
    return opportunities.opportunities;
  }

  return [];
}

function getOpportunitySlug(item) {
  return String(item?.slug || item?.id || "");
}

function getOpportunityId(item) {
  return String(item?.id || item?.slug || "");
}

function getOpportunityTitle(item) {
  return (
    item?.title ||
    item?.scholarship_title ||
    item?.name ||
    item?.basic_information?.scholarship_title ||
    "Scholarship opportunity"
  );
}

function getOpportunityCountry(item) {
  return (
    item?.country ||
    item?.country_name ||
    item?.basic_information?.country ||
    item?.destination_country ||
    ""
  );
}

function getProgramName(item) {
  const value =
    item?.program_name ||
    item?.program ||
    item?.degree ||
    item?.basic_information?.program_name ||
    "";

  return Array.isArray(value) ? value.join(", ") : String(value);
}

// ============================================================
// DISPLAY HELPERS
// ============================================================

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.map(displayValue).join(", ");
  }

  if (typeof value === "object") {
    return (
      value.explanation ||
      value.description ||
      value.message ||
      value.name ||
      JSON.stringify(value)
    );
  }

  return String(value);
}

function getRequirementStatus(status) {
  const value = String(status || "").toLowerCase();

  if (value === "pass") {
    return "pass";
  }

  if (value === "fail") {
    return "fail";
  }

  return "review";
}

function getAnalysisStatus(status) {
  const value = String(status || "").toLowerCase();

  if (value === "strong") {
    return "strong";
  }

  if (value === "not-eligible") {
    return "not-eligible";
  }

  return "review";
}

function getAnalysisStatusLabel(status) {
  const normalized = getAnalysisStatus(status);

  const labels = {
    strong: "Strong match",
    review: "Needs review",
    "not-eligible": "Not eligible",
  };

  return labels[normalized];
}

function StatusIcon({ status }) {
  const normalized = getRequirementStatus(status);

  if (normalized === "pass") {
    return (
      <CheckCircle2
        size={18}
        className="text-green-600"
      />
    );
  }

  if (normalized === "fail") {
    return (
      <XCircle
        size={18}
        className="text-rose-600"
      />
    );
  }

  return (
    <AlertCircle
      size={18}
      className="text-amber-500"
    />
  );
}

function StatusLabel({ status }) {
  const normalized = getRequirementStatus(status);

  const styles = {
    pass: "bg-green-50 text-green-700",
    fail: "bg-rose-50 text-rose-700",
    review: "bg-amber-50 text-amber-700",
  };

  const labels = {
    pass: "Passed",
    fail: "Not met",
    review: "Needs verification",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${styles[normalized]}`}
    >
      {labels[normalized]}
    </span>
  );
}

// ============================================================
// REQUIREMENT CARD
// ============================================================

function RequirementCard({ item }) {
  const status = getRequirementStatus(item?.status);

  const requirementTitle =
    item?.label ||
    item?.requirement ||
    item?.key ||
    "Eligibility requirement";

  const requirementDetail =
    item?.detail ||
    (typeof item?.requirement === "string"
      ? item.requirement
      : "");

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5">
            <StatusIcon status={status} />
          </div>

          <div className="min-w-0">
            <h4 className="font-bold text-slate-900">
              {displayValue(requirementTitle)}
            </h4>

            {requirementDetail && (
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {displayValue(requirementDetail)}
              </p>
            )}
          </div>
        </div>

        <StatusLabel status={status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {item?.category && (
          <span
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              item.category === "mandatory"
                ? "bg-sky-50 text-sky-700"
                : "bg-violet-50 text-violet-700"
            }`}
          >
            {item.category === "mandatory"
              ? "Mandatory"
              : "Preferred"}
          </span>
        )}

        {item?.weight !== undefined && item?.weight !== null && (
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
            Weight: {item.weight}
          </span>
        )}

        {item?.type && (
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
            {displayValue(item.type)}
          </span>
        )}
      </div>
    </article>
  );
}

// ============================================================
// REQUIREMENT SECTION
// ============================================================

function ResultSection({ title, icon: Icon, items, emptyMessage }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={19} className="text-sky-600" />

        <h2 className="text-lg font-bold text-slate-900">
          {title}
        </h2>

        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
          {items.length}
        </span>
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item, index) => (
            <RequirementCard
              key={`${item?.key || item?.type || "requirement"}-${index}`}
              item={item}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

// ============================================================
// RECOMMENDATIONS
// ============================================================

function getRecommendationText(item) {
  if (typeof item === "string") {
    return item;
  }

  return (
    item?.suggestion ||
    item?.recommendation ||
    item?.message ||
    item?.description ||
    item?.reason ||
    "Review this requirement in your student profile."
  );
}

function Recommendations({ items }) {
  const recommendations = Array.isArray(items) ? items : [];

  if (!recommendations.length) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2">
        <Sparkles size={19} className="text-amber-500" />

        <h2 className="text-lg font-bold text-slate-900">
          Improvement recommendations
        </h2>
      </div>

      <ul className="mt-4 space-y-3">
        {recommendations.map((item, index) => (
          <li
            key={item?.rule_id || item?.id || index}
            className="flex gap-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-xs font-bold text-amber-700">
              {index + 1}
            </span>

            <p className="text-sm leading-6 text-slate-700">
              {getRecommendationText(item)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function EligibilityCheckPage() {
  const { slug } = useParams();

  // Shared profile from DashboardProvider.
  const {
    profile,
    profileLoading,
    profileError,
    loadProfile,
  } = useDashboard();

  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(true);
  const [analysisError, setAnalysisError] = useState("");

  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveError, setSaveError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // ----------------------------------------------------------
  // FIND OPPORTUNITY
  // ----------------------------------------------------------

  const opportunity = useMemo(() => {
    return getOpportunityList().find(
      (item) => getOpportunitySlug(item) === String(slug)
    );
  }, [slug]);

  // ----------------------------------------------------------
  // RUN FRONTEND ANALYSIS AND SAVE SNAPSHOT
  // ----------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function runAnalysis() {
      setAnalysisResult(null);
      setAnalysisError("");
      setSaveStatus("idle");
      setSaveError("");

      if (!opportunity) {
        setAnalysisError(
          "The requested opportunity could not be found in the opportunity dataset."
        );

        setAnalysisLoading(false);
        return;
      }

      // Wait for the shared profile to finish loading.
      if (profileLoading) {
        setAnalysisLoading(true);
        return;
      }

      if (profileError) {
        setAnalysisError(profileError);
        setAnalysisLoading(false);
        return;
      }

      setAnalysisLoading(true);

      try {
        // 1. Run the existing frontend eligibility evaluator.
        const evaluated = analyzeOpportunity(
          opportunity,
          profile
        );

        if (
          !evaluated ||
          !evaluated.analysis ||
          typeof evaluated.analysis !== "object"
        ) {
          throw new Error(
            "The eligibility evaluator returned an invalid result."
          );
        }

        const analysis = evaluated.analysis;

        if (cancelled) return;

        // 2. Display the result immediately.
        // Saving history is handled separately below.
        setAnalysisResult({
          ...opportunity,
          analysis,
        });

        setAnalysisLoading(false);
        setSaveStatus("saving");

        // 3. Save a complete snapshot in the separate JSON history.
        const payload = {
          opportunity_id: getOpportunityId(opportunity),
          opportunity_slug: getOpportunitySlug(opportunity),
          opportunity_title: getOpportunityTitle(opportunity),
          country: getOpportunityCountry(opportunity),
          program_name: getProgramName(opportunity),

          // Preserve the opportunity data used for this analysis.
          opportunity_snapshot: opportunity,

          // Preserve the complete evaluated result.
          analysis,
        };

        try {
          const saved = await saveJsonAnalysis(payload);

          if (cancelled) return;

          setAnalysisResult((current) => {
            if (!current) return current;

            return {
              ...current,
              check_uuid:
                saved.check_uuid ||
                saved.history?.check_uuid ||
                saved.data?.check_uuid ||
                null,
            };
          });

          setSaveStatus("saved");
        } catch (error) {
          if (cancelled) return;

          console.error(
            "Failed to save JSON eligibility history:",
            error
          );

          // The analysis remains visible even if history saving fails.
          setSaveStatus("failed");
          setSaveError(
            error.message ||
              "The analysis was completed, but its history could not be saved."
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            "JSON opportunity analysis failed:",
            error
          );

          setAnalysisError(
            error.message ||
              "Unable to analyze this opportunity."
          );

          setAnalysisLoading(false);
        }
      }
    }

    runAnalysis();

    return () => {
      cancelled = true;
    };
  }, [
    opportunity,
    profile,
    profileLoading,
    profileError,
    retryCount,
  ]);

  // ----------------------------------------------------------
  // RETRY
  // ----------------------------------------------------------

  const handleRetry = async () => {
    if (profileError && loadProfile) {
      await loadProfile();
    }

    setRetryCount((current) => current + 1);
  };

  // ----------------------------------------------------------
  // ANALYSIS DATA
  // ----------------------------------------------------------

  const title = opportunity
    ? getOpportunityTitle(opportunity)
    : "Opportunity";

  const country = opportunity
    ? getOpportunityCountry(opportunity)
    : "";

  const analysis = analysisResult?.analysis || {};

  const requirements = Array.isArray(analysis.requirements)
    ? analysis.requirements
    : [];

  const recommendations = Array.isArray(analysis.recommendations)
    ? analysis.recommendations
    : [];

  const overallScore =
    analysis.score !== undefined &&
    analysis.score !== null &&
    Number.isFinite(Number(analysis.score))
      ? Number(analysis.score)
      : null;

  const status = getAnalysisStatus(analysis.status);

  const statusStyles = {
    strong: "bg-green-50 text-green-700 border-green-200",
    review: "bg-amber-50 text-amber-700 border-amber-200",
    "not-eligible": "bg-rose-50 text-rose-700 border-rose-200",
  };

  const passedCount = analysis.passedCount ?? 0;
  const reviewCount = analysis.reviewCount ?? 0;
  const failedCount = analysis.failedCount ?? 0;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <main
      translate="no"
      className="notranslate mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* PAGE HEADER */}

      <div>
        <Link
          to="/dashboard/eligibility-analysis"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-sky-700"
        >
          <ArrowLeft size={16} />
          <span>Back to eligibility overview</span>
        </Link>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-600">
            Scholarship eligibility check
          </p>

          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>

          {country && (
            <p className="mt-2 text-sm text-slate-500">
              Country: {country}
            </p>
          )}
        </div>
      </div>

      {/* LOADING */}

      {(profileLoading || analysisLoading) && !analysisResult && (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm">
          <LoaderCircle
            size={34}
            className="animate-spin text-sky-600"
          />

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            {profileLoading
              ? "Loading your student profile"
              : "Analyzing your eligibility"}
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            {profileLoading
              ? "Retrieving your saved profile from ScholarX."
              : "Comparing your saved student profile with this opportunity's requirements."}
          </p>
        </section>
      )}

      {/* ANALYSIS ERROR */}

      {analysisError && !analysisResult && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-rose-600"
            />

            <div className="flex-1">
              <h2 className="font-bold text-rose-800">
                Unable to complete eligibility analysis
              </h2>

              <p className="mt-1 text-sm leading-6 text-rose-700">
                {analysisError}
              </p>

              <button
                type="button"
                onClick={handleRetry}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700"
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ANALYSIS RESULT */}

      {analysisResult && (
        <div className="space-y-6">
          {/* OVERVIEW */}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
                  Analysis overview
                </p>

                <h2 className="mt-1 text-xl font-black text-slate-900">
                  Analysis completed
                </h2>

                {analysisResult.check_uuid && (
                  <p className="mt-1 text-xs text-slate-400">
                    Analysis reference: {analysisResult.check_uuid}
                  </p>
                )}
              </div>

              <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700">
                <GraduationCap size={15} />
                JSON opportunity
              </span>
            </div>

            {/* OVERALL SCORE */}

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Eligibility score
                </p>

                <p className="mt-2 text-4xl font-black tabular-nums text-slate-900">
                  {overallScore === null
                    ? "—"
                    : `${overallScore}%`}
                </p>

                <span
                  className={`mt-3 inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${statusStyles[status]}`}
                >
                  {getAnalysisStatusLabel(analysis.status)}
                </span>

                {analysis.statusReason && (
                  <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
                    {analysis.statusReason}
                  </p>
                )}
              </div>

              {/* REQUIREMENT COUNTS */}

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-200 pt-5">
                <div className="text-center">
                  <p className="text-2xl font-black text-green-600">
                    {passedCount}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    Passed
                  </p>
                </div>

                <div className="text-center">
                  <p className="text-2xl font-black text-amber-600">
                    {reviewCount}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    Needs review
                  </p>
                </div>

                <div className="text-center">
                  <p className="text-2xl font-black text-rose-600">
                    {failedCount}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    Not met
                  </p>
                </div>
              </div>
            </div>

            {/* HISTORY SAVE STATUS */}

            <div className="mt-4">
              {saveStatus === "saving" && (
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <LoaderCircle
                    size={14}
                    className="animate-spin"
                  />
                  Saving analysis to your history...
                </div>
              )}

              {saveStatus === "saved" && (
                <div className="flex items-center gap-2 text-xs font-medium text-green-700">
                  <CheckCircle2 size={14} />
                  Analysis saved to your history.
                </div>
              )}

              {saveStatus === "failed" && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-200 bg-amber-50 p-3"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-amber-600"
                    />

                    <div className="flex-1">
                      <p className="text-xs font-semibold text-amber-800">
                        Analysis completed, but history could not be saved.
                      </p>

                      <p className="mt-1 text-xs leading-5 text-amber-700">
                        {saveError}
                      </p>

                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-2 text-xs font-bold text-amber-800 underline"
                      >
                        Run analysis again
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* REQUIREMENTS */}

          <ResultSection
            title="Eligibility requirements"
            icon={GraduationCap}
            items={requirements}
            emptyMessage="No individual eligibility requirements were evaluated for this opportunity."
          />

          {/* RECOMMENDATIONS */}

          <Recommendations items={recommendations} />

          {/* DISCLAIMER */}

          <p className="rounded-xl bg-slate-100 p-4 text-xs leading-5 text-slate-500">
            This result is an indicative assessment based on your saved
            student profile and the opportunity information currently
            available in ScholarX. Requirements marked as needing
            verification may need additional information. Always verify
            the final requirements with the official scholarship provider.
          </p>
        </div>
      )}
    </main>
  );
}
