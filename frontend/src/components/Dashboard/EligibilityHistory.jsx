import { useCallback, useEffect, useState } from "react";
import DocumentMatchingLevel from "./DocumentMatchingLevel";
import LanguageProficiencyMatching from "./LanguageProficiencyMatching";
import EligibilityMatchingLevel from "./EligibilityMatchingLevel";
import {
  History,
  ChevronDown,
  RefreshCw,
  Loader2,
  Search,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ClipboardList,
  GraduationCap,
  Info,
  ExternalLink,
  Globe,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

// Safely handles values returned as objects or JSON strings.
function parseStoredJson(value, fallback = {}) {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  if (typeof value === "object") {
    return value;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  return fallback;
}

function formatPercentage(value) {
  if (value === null || value === undefined || value === "") return "—";

  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${number.toFixed(2)}%`;
}

// JSON eligibility score is already calculated on a 0-100 scale.
function formatEligibilityScore(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${number.toFixed(2)}%`;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const normalizedValue =
    typeof value === "string" && !/(Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? `${value}Z`
      : value;

  const date = new Date(normalizedValue);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getLanguageMatching(item) {
  return item?.summary?.language_proficiency_matching || null;
}

function getSavedDocumentResult(item) {
  const summary = item?.summary || {};
  const raw = summary.document_matching || summary.document_readiness || null;

  const savedDocuments = Array.isArray(item?.documents) ? item.documents : [];

  const unreliableIds = ["b9543954-3999-45f6-a9ab-6ba1c85af882"];

  if (unreliableIds.includes(item?.check_uuid)) return null;
  if (!raw && savedDocuments.length === 0) return null;

  const savedResults = Array.isArray(raw?.results)
    ? raw.results
    : savedDocuments;

  return {
    ...(raw || {}),
    results: savedResults.map((document) => ({
      ...document,
      status:
        document.status === "matched"
          ? "met"
          : document.status === "missing"
            ? "not_met"
            : document.status,
      score: document.score ?? document.document_score ?? 0,
      maximum_score:
        document.maximum_score ??
        document.document_max_score ??
        document.max_score ??
        0,
      percentage: document.percentage ?? document.document_percentage ?? null,
    })),
    percentage: raw?.percentage ?? raw?.matching_percentage ?? null,
    score: raw?.score ?? raw?.points_earned ?? null,
    maximum_score: raw?.maximum_score ?? raw?.points_possible ?? null,
    matched_documents:
      raw?.matched_documents ??
      savedDocuments.filter((doc) => ["matched", "met"].includes(doc.status))
        .length,
    missing_documents:
      raw?.missing_documents ??
      savedDocuments.filter((doc) =>
        ["missing", "not_met"].includes(doc.status),
      ).length,
  };
}

function getSavedEligibilityResult(item) {
  const summary = item?.summary || {};
  const raw = summary.eligibility_matching || {};

  const savedRequirements = Array.isArray(item?.requirements)
    ? item.requirements
    : Array.isArray(summary.requirements)
      ? summary.requirements
      : [];

  const results = Array.isArray(raw.results) ? raw.results : savedRequirements;

  const scoreSummary = summary.eligibility_score || {};

  if (
    results.length === 0 &&
    raw.percentage == null &&
    raw.score == null &&
    scoreSummary.percentage == null &&
    scoreSummary.score == null
  ) {
    return null;
  }

  return {
    ...raw,
    results: results.map((requirement) => ({
      ...requirement,
      rule_type:
        requirement.rule_type ||
        requirement.rule_name ||
        requirement.requirement_name ||
        requirement.name ||
        "Requirement",
      required_value: requirement.required_value ?? requirement.rule_value,
      student_value: requirement.student_value ?? requirement.actual_value,
    })),
    percentage:
      raw.percentage ??
      raw.score ??
      scoreSummary.percentage ??
      scoreSummary.score ??
      null,
    points_earned: raw.points_earned ?? scoreSummary.points_earned ?? null,
    points_possible:
      raw.points_possible ?? scoreSummary.points_possible ?? null,
  };
}

function getSavedRecommendations(item) {
  const recommendations =
    item?.summary?.recommendations ?? item?.recommendations ?? [];

  return Array.isArray(recommendations)
    ? recommendations
    : recommendations
      ? [recommendations]
      : [];
}

function getHistoryKey(item, index = 0) {
  const type = item.history_type || "database";

  return `${type}-${item.check_uuid || item.id || index}`;
}

function getStatusDetails(status) {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "strong") {
    return {
      label: "Strong Match",
      icon: CheckCircle2,
      color: "bg-green-50 text-green-700 border-green-200",
      iconColor: "text-green-600",
    };
  }

  if (normalized === "not-eligible") {
    return {
      label: "Not Eligible",
      icon: XCircle,
      color: "bg-red-50 text-red-700 border-red-200",
      iconColor: "text-red-600",
    };
  }

  return {
    label: "Needs Review",
    icon: AlertCircle,
    color: "bg-amber-50 text-amber-700 border-amber-200",
    iconColor: "text-amber-600",
  };
}

function getRequirementStatusDetails(requirement) {
  const rawStatus =
    requirement?.status ??
    requirement?.result ??
    requirement?.match_status ??
    requirement?.type ??
    "";

  const normalized = String(rawStatus)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (["pass", "passed", "met", "eligible"].includes(normalized)) {
    return {
      label: "Passed",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600 border border-emerald-100",
      iconBox: "bg-emerald-50 text-emerald-600",
    };
  }

  if (["fail", "failed", "not_met", "not_eligible"].includes(normalized)) {
    return {
      label: "Not met",
      icon: XCircle,
      color: "bg-rose-50 text-rose-600 border border-rose-100",
      iconBox: "bg-rose-50 text-rose-600",
    };
  }

  return {
    label: "Review",
    icon: AlertCircle,
    color: "bg-amber-50 text-amber-600 border border-amber-100",
    iconBox: "bg-amber-50 text-amber-600",
  };
}

function getRequirementCategoryDetails(category) {
  const normalized = String(category || "").toLowerCase();

  if (normalized === "mandatory") {
    return {
      label: "Mandatory",
      color: "bg-sky-50 text-sky-600",
    };
  }

  if (normalized === "preferred") {
    return {
      label: "Preferred",
      color: "bg-violet-50 text-violet-600",
    };
  }

  return {
    label: formatRequirementCategory(category),
    color: "bg-slate-50 text-slate-600",
  };
}

function formatRequirementCategory(category) {
  if (!category) return "Requirement";

  return String(category)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatFieldLabel(value) {
  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
    .trim();
}

// Displays the additional metadata saved in the opportunity snapshot.
function flattenOpportunityFields(value, path = "", output = []) {
  if (value === null || value === undefined || value === "") {
    return output;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      output.push({ key: path, value: "Not specified" });
      return output;
    }

    if (value.every((item) => item === null || typeof item !== "object")) {
      output.push({
        key: path,
        value: value.map((item) => String(item ?? "")).join(", "),
      });

      return output;
    }

    value.forEach((item, index) => {
      flattenOpportunityFields(item, `${path} ${index + 1}`, output);
    });

    return output;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);

    if (entries.length === 0) {
      output.push({ key: path, value: "Not specified" });
      return output;
    }

    entries.forEach(([key, nestedValue]) => {
      flattenOpportunityFields(
        nestedValue,
        path ? `${path}.${key}` : key,
        output,
      );
    });

    return output;
  }

  output.push({
    key: path,
    value: typeof value === "boolean" ? (value ? "Yes" : "No") : String(value),
  });

  return output;
}

function OpportunitySnapshotDetails({ opportunity }) {
  if (!opportunity || typeof opportunity !== "object") return null;

  const excludedFields = [
    "id",
    "slug",
    "title",
    "name",
    "country",
    "program_name",
  ];

  const remainingFields = Object.fromEntries(
    Object.entries(opportunity).filter(
      ([key]) => !excludedFields.includes(key.toLowerCase()),
    ),
  );

  const details = flattenOpportunityFields(remainingFields);

  if (!details.length) {
    return (
      <p className="mt-3 text-sm text-slate-500">
        No additional opportunity information is available.
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h4 className="text-sm font-bold text-slate-800">
          Opportunity details
        </h4>

        <span className="text-xs font-medium text-slate-400">
          {details.length} information fields
        </span>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {details.map(({ key, value }, index) => (
          <div
            key={`${key}-${index}`}
            className="min-w-0 border-b border-slate-100 px-4 py-3 last:border-b-0"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {formatFieldLabel(key.replace(/\./g, " / "))}
            </p>

            <p className="mt-1 wrap-break-word text-sm font-medium leading-5 text-slate-800">
              {value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Dedicated card for JSON opportunity eligibility analysis.
function JsonEligibilityCard({
  item,
  expanded,
  onToggle,
  requirementsExpanded,
  onToggleRequirements,
}) {
  const analysis = parseStoredJson(item.analysis, {});
  const opportunity = parseStoredJson(item.opportunity, {});

  const requirements = Array.isArray(analysis.requirements)
    ? analysis.requirements
    : [];

  const status = getStatusDetails(analysis.status);
  const StatusIcon = status.icon;

  const passedCount =
    analysis.passedCount ??
    requirements.filter((requirement) => requirement.status === "pass").length;

  const reviewCount =
    analysis.reviewCount ??
    requirements.filter((requirement) => requirement.status === "review")
      .length;

  const failedCount =
    analysis.failedCount ??
    requirements.filter((requirement) => requirement.status === "fail").length;

  return (
    <article className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm">
      <div className="p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                <GraduationCap size={14} />
                Opportunity Eligibility
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${status.color}`}
              >
                <StatusIcon size={13} />
                {status.label}
              </span>
            </div>

            <h2 className="text-lg font-bold text-gray-900">
              {item.opportunity_title ||
                opportunity.title ||
                opportunity.name ||
                "Scholarship Opportunity"}
            </h2>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-500">
              <span>
                {item.country || opportunity.country || "Country unavailable"}
              </span>

              <span>
                Program:{" "}
                {item.program_name ||
                  opportunity.program_name ||
                  "Not specified"}
              </span>

              <span>{formatDate(item.created_at)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 hover:border-slate-400 hover:scale-103 cursor-pointer"
          >
            {expanded ? "Hide details" : "View details"}

            <ChevronDown
              size={17}
              className={`transition-transform ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {/* JSON-specific score overview */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-h-40 items-center gap-5 rounded-xl border border-sky-100 bg-sky-50/60 p-5">
            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-sky-200 bg-white">
              <span className="text-xl font-black tabular-nums text-slate-900">
                {formatEligibilityScore(analysis.score)}
              </span>

              <span className="text-[10px] font-bold uppercase text-slate-500">
                Eligibility
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Eligibility score
              </p>

              <p className="mt-1 text-sm leading-6 text-slate-600">
                {analysis.statusReason ||
                  "Score calculated from the saved opportunity requirements."}
              </p>
            </div>
          </div>

          <div className="grid min-h-40 grid-cols-3 gap-2">
            <div className="flex flex-col items-center justify-center rounded-xl border border-green-100 bg-green-50 p-3 text-center">
              <CheckCircle2 size={19} className="text-green-600" />
              <span className="mt-2 text-2xl font-black text-green-700">
                {passedCount}
              </span>
              <span className="text-xs font-semibold text-green-700">
                Passed
              </span>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-100 bg-amber-50 p-3 text-center">
              <AlertCircle size={19} className="text-amber-600" />
              <span className="mt-2 text-2xl font-black text-amber-700">
                {reviewCount}
              </span>
              <span className="text-xs font-semibold text-amber-700">
                Review
              </span>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-red-100 bg-red-50 p-3 text-center">
              <XCircle size={19} className="text-red-600" />
              <span className="mt-2 text-2xl font-black text-red-700">
                {failedCount}
              </span>
              <span className="text-xs font-semibold text-red-700">
                Not met
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* JSON-specific expandable details */}
      {expanded && (
        <div className="space-y-5 border-t border-sky-100 bg-slate-50/70 p-5 md:p-6">
          {/* Requirement breakdown dropdown */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={onToggleRequirements}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <ClipboardList size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Requirement breakdown
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {requirements.length} requirements assessed
                  </p>
                </div>
              </div>

              <ChevronDown
                size={19}
                className={`shrink-0 text-slate-500 transition-transform ${
                  requirementsExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {requirementsExpanded && (
              <div className="border-t border-slate-200 p-4">
                <div className="mb-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-600">
                    Mandatory:{" "}
                    {
                      requirements.filter(
                        (item) => item.category === "mandatory",
                      ).length
                    }
                  </span>

                  <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-600">
                    Preferred:{" "}
                    {
                      requirements.filter(
                        (item) => item.category === "preferred",
                      ).length
                    }
                  </span>
                </div>

                {requirements.length > 0 ? (
                  <div className="space-y-2">
                    {requirements.map((requirement, index) => {
                      const requirementStatus =
                        getRequirementStatusDetails(requirement);

                      const RequirementIcon = requirementStatus.icon;

                      const category = getRequirementCategoryDetails(
                        requirement.category,
                      );

                      return (
                        <div
                          key={requirement.key || requirement.id || index}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
                        >
                          <div className="flex items-start gap-3">
                            {/* Status icon */}
                            <div
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${requirementStatus.iconBox}`}
                            >
                              <RequirementIcon size={16} />
                            </div>

                            <div className="min-w-0 flex-1">
                              {/* Requirement title and badges */}
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-bold text-slate-900">
                                  {requirement.label ||
                                    requirement.requirement ||
                                    requirement.rule_type ||
                                    "Requirement"}
                                </h4>

                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${requirementStatus.color}`}
                                >
                                  {requirementStatus.label}
                                </span>

                                {requirement.category && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${category.color}`}
                                  >
                                    {category.label}
                                  </span>
                                )}
                              </div>

                              {/* Requirement explanation */}
                              {requirement.detail &&
                                requirement.detail !== requirement.label && (
                                  <p className="mt-2 text-xs font-semibold leading-5 text-slate-700">
                                    {requirement.detail}
                                  </p>
                                )}

                              {/* Reference */}
                              {requirement.key && (
                                <p className="mt-2 text-[11px] text-slate-400">
                                  Reference: {requirement.key}
                                </p>
                              )}

                              {/* Additional requirement metadata */}
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                {/* Requirement type */}
                                {requirement.type && (
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${requirementStatus.color}`}
                                  >
                                    {formatRequirementCategory(
                                      requirement.type,
                                    )}
                                  </span>
                                )}

                                {/* Weight */}
                                {requirement.weight !== undefined &&
                                  requirement.weight !== null && (
                                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
                                      Weight: {requirement.weight}
                                    </span>
                                  )}

                                {/* Score contribution */}
                                {requirement.affectsScore !== undefined && (
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                      requirement.affectsScore
                                        ? "bg-blue-50 text-blue-600"
                                        : "bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    {requirement.affectsScore
                                      ? "Affects score"
                                      : "Informational"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-5 text-center text-sm text-slate-500">
                    No requirement breakdown was saved for this analysis.
                  </p>
                )}
              </div>
            )}
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <GraduationCap size={17} className="text-sky-600" />
              Opportunity information
            </h3>

            <OpportunitySnapshotDetails opportunity={opportunity} />
          </section>

          

{/* Scholarship Links */}
<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

  {/* Official Website */}
  {opportunity?.website && (
    <a
      href={opportunity.website}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-xl border border-sky-100 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition group-hover:bg-sky-100">
        <Globe size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-slate-800">
          Official Website
        </h4>
        <p className="mt-0.5 text-xs text-slate-500">
          View scholarship information
        </p>
      </div>

      <ExternalLink
        size={15}
        className="shrink-0 text-slate-400 transition group-hover:text-sky-600"
      />
    </a>
  )}

  {/* Application Portal */}
  {opportunity?.applicationUrl ? (
    <a
      href={opportunity.applicationUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-xl border border-blue-100 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-100">
        <ExternalLink size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-slate-800">
          Apply Now
        </h4>
        <p className="mt-0.5 text-xs text-slate-500">
          Open application portal
        </p>
      </div>

      <ExternalLink
        size={15}
        className="shrink-0 text-slate-400 transition group-hover:text-blue-600"
      />
    </a>
  ) : (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-500">
        <Info size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-slate-700">
          Application Portal
        </h4>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">
          No direct application link is currently available.
          Follow the official application instructions below.
        </p>
      </div>
    </div>
  )}
</div>

{/* Application Information - Always Visible */}
<div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
  <div className="flex items-start gap-3">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
      <Info size={18} />
    </div>

    <div className="min-w-0 flex-1">
      <h4 className="text-sm font-bold text-amber-900">
        Application Information
      </h4>

      <p className="mt-1 text-xs leading-5 text-amber-800">
        {opportunity?.applicationNote ||
          (opportunity?.applicationUrl
            ? "Use the official application portal above and follow the scholarship provider's instructions for eligibility, required documents, and submission deadlines."
            : "A direct application link and detailed application instructions are not currently available. Please visit the official scholarship website to verify the application process, eligibility requirements, and current deadlines before applying.")}
      </p>
    </div>
  </div>
</div>


        </div>
      )}
    </article>
  );
}

function Recommendations({ items = [] }) {
  if (!items.length) return null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-base font-bold text-slate-800">
        Recommendations
      </h3>

      <div className="space-y-3">
        {items.map((item, index) => {
          const recommendation =
            typeof item === "string"
              ? item
              : item.recommendation ||
                item.message ||
                item.description ||
                item.title ||
                "Review this requirement.";

          return (
            <div
              key={item.id || index}
              className="flex items-start gap-3 rounded-lg bg-slate-50 p-3"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
                {index + 1}
              </span>

              <p className="text-sm leading-6 text-slate-700">
                {recommendation}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EligibilityHistory({ search = "" }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [expandedItems, setExpandedItems] = useState({});
  const [expandedRequirements, setExpandedRequirements] = useState({});

  const normalizedSearch = search.trim().toLowerCase();

  // Search both database scholarship history and JSON opportunity history.
  const filteredHistory = history.filter((item) => {
    if (!normalizedSearch) return true;

    const opportunity = parseStoredJson(item.opportunity, {});

    const searchableFields = [
      item.scholarship_title,
      item.title,
      item.opportunity_title,
      item.country,
      item.program_name,
      item.opportunity_slug,
      opportunity.title,
      opportunity.name,
      opportunity.country,
      opportunity.description,
    ];

    return searchableFields.some((field) =>
      String(field ?? "")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  });

  // Fetch both histories independently, then combine and sort them.
  const requestHistory = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please log in to view your eligibility history.");
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const [databaseResponse, jsonResponse] = await Promise.all([
      fetch(`${API_BASE_URL}/api/matching/history`, {
        method: "GET",
        headers,
      }),
      fetch(`${API_BASE_URL}/api/matching/json-history`, {
        method: "GET",
        headers,
      }),
    ]);

    if (!databaseResponse.ok) {
      throw new Error(
        `Unable to load scholarship history. Server returned ${databaseResponse.status}.`,
      );
    }

    if (!jsonResponse.ok) {
      throw new Error(
        `Unable to load JSON eligibility history. Server returned ${jsonResponse.status}.`,
      );
    }

    const [databaseData, jsonData] = await Promise.all([
      databaseResponse.json(),
      jsonResponse.json(),
    ]);

    const databaseRecords = Array.isArray(databaseData?.history)
      ? databaseData.history.map((item) => ({
          ...item,
          history_type: "database",
        }))
      : [];

    // Normalize JSON history field names to match JsonEligibilityCard.
    const jsonRecords = Array.isArray(jsonData?.history)
      ? jsonData.history.map((item) => {
          const opportunity = parseStoredJson(
            item.opportunity ?? item.opportunity_snapshot,
            {},
          );

          const analysis = parseStoredJson(
            item.analysis ?? item.analysis_result,
            {},
          );

          return {
            ...item,
            history_type: "json",
            opportunity,
            analysis,
          };
        })
      : [];

    const combinedRecords = [...databaseRecords, ...jsonRecords];

    combinedRecords.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();

      return dateB - dateA;
    });

    return combinedRecords;
  }, []);

  // Initial history loading.
  useEffect(() => {
    let isActive = true;

    requestHistory()
      .then((records) => {
        if (!isActive) return;

        setHistory(records);

        setExpandedItems({});

        setError("");
      })
      .catch((err) => {
        if (!isActive) return;

        console.error("Error fetching eligibility history:", err);
        setError(err.message || "Failed to load eligibility history.");
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [requestHistory]);

  // Manual refresh.
  const fetchHistory = useCallback(async () => {
    try {
      setRefreshing(true);
      setError("");

      const records = await requestHistory();

      setHistory(records);

      setExpandedItems({});

      setExpandedRequirements({});
    } catch (err) {
      console.error("Error refreshing eligibility history:", err);
      setError(err.message || "Failed to refresh eligibility history.");
    } finally {
      setRefreshing(false);
    }
  }, [requestHistory]);

  const toggleExpanded = (key) => {
    setExpandedItems((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const toggleRequirements = (key) => {
    setExpandedRequirements((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const allExpanded =
    filteredHistory.length > 0 &&
    filteredHistory.every((item, index) =>
      Boolean(expandedItems[getHistoryKey(item, index)]),
    );

  const toggleAll = () => {
    const shouldExpand = !allExpanded;

    setExpandedItems((previous) => ({
      ...previous,
      ...Object.fromEntries(
        filteredHistory.map((item, index) => [
          getHistoryKey(item, index),
          shouldExpand,
        ]),
      ),
    }));
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />

        <span className="ml-3 text-gray-600">
          Loading eligibility history...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-5">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <History className="text-blue-600" size={28} />

            <h1 className="text-2xl font-bold text-gray-900">
              Matching History
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500">
            Review your previous scholarship eligibility and document matching
            results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredHistory.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-100 hover:border-gray-400 hover:scale-103 cursor-pointer"
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}

          <button
            type="button"
            onClick={fetchHistory}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-100 hover:border-gray-400 cursor-pointer hover:scale-103 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!error && (
        <>
          {/* No history available */}
          {history.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
                <Search className="h-6 w-6" />
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-800">
                No eligibility history found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                You haven't saved any scholarship eligibility checks yet. Run an
                eligibility analysis to see your results here.
              </p>
            </div>
          )}

          {/* Search returned no results */}
          {history.length > 0 && filteredHistory.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                <Search className="h-6 w-6" />
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-800">
                No matching scholarships found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                We couldn't find any saved eligibility checks matching "{search}
                ". Try another scholarship name, country, or program.
              </p>
            </div>
          )}

          {/* Combined history */}
          {filteredHistory.length > 0 && (
            <div className="space-y-5">
              {filteredHistory.map((item, index) => {
                const checkUuid = getHistoryKey(item, index);
                const isExpanded = Boolean(expandedItems[checkUuid]);

                // Dedicated JSON opportunity history card.
                if (item.history_type === "json") {
                  return (
                    <JsonEligibilityCard
                      key={checkUuid}
                      item={item}
                      expanded={isExpanded}
                      onToggle={() => toggleExpanded(checkUuid)}
                      requirementsExpanded={Boolean(
                        expandedRequirements[checkUuid],
                      )}
                      onToggleRequirements={() => toggleRequirements(checkUuid)}
                    />
                  );
                }

                // Existing database scholarship history card.
                const summary = item.summary || {};

                const documentMatchingResult = getSavedDocumentResult(item);

                const languageMatchingResult = getLanguageMatching(item);

                const eligibilityMatchingResult =
                  getSavedEligibilityResult(item);

                const recommendations = getSavedRecommendations(item);

                return (
                  <div
                    key={checkUuid}
                    className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    {/* Existing record heading */}
                    <div className="p-5 md:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                              <GraduationCap size={14} />
                              Database Scholarship Matching
                            </span>

                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
                              <ClipboardList size={13} />
                              Saved Analysis
                            </span>
                          </div>

                          <h2 className="text-lg font-bold text-gray-900">
                            {item.scholarship_title ||
                              item.title ||
                              "Scholarship"}
                          </h2>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-500">
                            <span>{item.country || "Country unavailable"}</span>

                            <span>
                              Program: {item.program_name || "Not specified"}
                            </span>

                            <span>{formatDate(item.created_at)}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExpanded(checkUuid)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 hover:border-slate-400 cursor-pointer hover:scale-103"
                        >
                          {isExpanded ? "Hide details" : "View details"}

                          <ChevronDown
                            size={17}
                            className={`transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {/* Database matching overview - synchronized with JSON card */}
                      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Overall matching score */}
                        <div className="flex min-h-40 items-center gap-5 rounded-xl border border-sky-100 bg-sky-50/60 p-5">
                          <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-sky-200 bg-white">
                            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              Overall
                            </span>

                            <span className="mt-1 text-xl font-black tabular-nums text-slate-900">
                              {formatPercentage(
                                summary.matching_score_summary?.percentage ??
                                  summary.overall_matching_score ??
                                  summary.matching_score_summary?.score,
                              )}
                            </span>

                            <span className="text-[9px] font-semibold text-slate-500">
                              Match score
                            </span>
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-sky-700">
                              Overall matching score
                            </p>

                            <p className="mt-1 text-sm leading-6 text-slate-600">
                              Combined result of your document, language
                              proficiency, and eligibility assessments.
                            </p>
                          </div>
                        </div>

                        {/* Three matching levels */}
                        <div className="grid min-h-40 grid-cols-3 gap-2">
                          {/* Level 1 */}
                          <div className="flex flex-col items-center justify-center rounded-xl border border-sky-100 bg-sky-50 p-2 text-center">
                            <span className="text-[10px] font-black uppercase tracking-wide text-sky-700">
                              Level 1
                            </span>

                            <h4 className="mt-1 text-xs font-bold text-slate-800">
                              Document
                            </h4>

                            <span className="mt-3 text-xl font-black tabular-nums text-sky-800 sm:text-2xl">
                              {formatPercentage(
                                documentMatchingResult?.percentage,
                              )}
                            </span>

                            <span className="mt-1 text-[10px] font-semibold text-slate-500">
                              {documentMatchingResult?.score ?? 0} /{" "}
                              {documentMatchingResult?.maximum_score ?? 0}
                            </span>

                            <span className="text-[9px] text-slate-400">
                              Points
                            </span>
                          </div>

                          {/* Level 2 */}
                          <div className="flex flex-col items-center justify-center rounded-xl border border-violet-100 bg-violet-50 p-2 text-center">
                            <span className="text-[10px] font-black uppercase tracking-wide text-violet-700">
                              Level 2
                            </span>

                            <h4 className="mt-1 text-xs font-bold text-slate-800">
                              Language
                            </h4>

                            <span className="mt-3 text-xl font-black tabular-nums text-violet-800 sm:text-2xl">
                              {formatPercentage(
                                languageMatchingResult?.percentage,
                              )}
                            </span>

                            <span className="mt-1 text-[10px] font-semibold text-slate-500">
                              {languageMatchingResult?.points_earned ??
                                languageMatchingResult?.score ??
                                0}{" "}
                              /{" "}
                              {languageMatchingResult?.points_possible ??
                                languageMatchingResult?.maximum_score ??
                                0}
                            </span>

                            <span className="text-[9px] text-slate-400">
                              Points
                            </span>
                          </div>

                          {/* Level 3 */}
                          <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 p-2 text-center">
                            <span className="text-[10px] font-black uppercase tracking-wide text-emerald-700">
                              Level 3
                            </span>

                            <h4 className="mt-1 text-xs font-bold text-slate-800">
                              Eligibility
                            </h4>

                            <span className="mt-3 text-xl font-black tabular-nums text-emerald-800 sm:text-2xl">
                              {formatPercentage(
                                eligibilityMatchingResult?.percentage,
                              )}
                            </span>

                            <span className="mt-1 text-[10px] font-semibold text-slate-500">
                              {eligibilityMatchingResult?.points_earned ?? 0} /{" "}
                              {eligibilityMatchingResult?.points_possible ?? 0}
                            </span>

                            <span className="text-[9px] text-slate-400">
                              Points
                            </span>
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Existing expanded details - all database data retained */}
                    {isExpanded && (
                      <div className="space-y-6 border-t border-sky-100 bg-slate-50/70 p-5 md:p-6">
                        <DocumentMatchingLevel
                          scholarshipId={
                            item.scholarship_id ?? item.scholarshipId ?? null
                          }
                          initialResult={documentMatchingResult}
                        />

                        <LanguageProficiencyMatching
                          result={languageMatchingResult}
                        />

                        <EligibilityMatchingLevel
                          result={eligibilityMatchingResult}
                        />

                        <Recommendations items={recommendations} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default EligibilityHistory;
