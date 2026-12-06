import { useEffect, useState } from "react";
import { useDashboard } from "../../context/Dashboard/useDashboard";
import {
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Edit3,
  GraduationCap,
  Globe2,
  Heart,
  Languages,
  Lightbulb,
  MapPin,
  Microscope,
  Plus,
  School,
  Target,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { NavLink } from "react-router";

/* ============================================================
   DEFAULT PROFILE
============================================================ */

const defaultProfile = {
  username: "",
  personal: {
    name: "",
    email: "",
    nationality: "",
    dateOfBirth: "",
  },
  academic: {
    studyLevel: "",
    completedDegrees: [],
    institutionName: "",
    fieldOfStudy: "",
    academicPerformance: {
      gpa: null,
      scale: 4,
    },
  },
  english: {
    test: "",
    score: "",
  },
  preferences: {
  studyDestination: "",
  annualBudget: {
    currency: "USD",
    amount: "",
  },
},
  experience: {
    workExperienceMonths: null,
    leadershipExperience: null,
    communityService: null,
    researchExperience: null,
    achievements: [],
  },
  additional: {
    internationalStudent: null,
    isStudent: null,
    gdscMember: null,
    universityTeam: null,
    partnerUniversities: [],
    innovationProjects: [],
  },
};

/* ============================================================
   LOCAL STORAGE HELPERS
============================================================ */

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
};

const setStoredUsername = (username) => {
  const storedUser = getStoredUser();

  localStorage.setItem(
    "user",
    JSON.stringify({ ...storedUser, username })
  );
};

/* ============================================================
   NORMALIZE PROFILE
============================================================ */

const normalizeProfile = (profile = {}) => ({
  ...defaultProfile,
  ...profile,

  personal: {
    ...defaultProfile.personal,
    ...(profile.personal || {}),
  },

  academic: {
    ...defaultProfile.academic,
    ...(profile.academic || {}),
    completedDegrees: Array.isArray(profile.academic?.completedDegrees)
      ? profile.academic.completedDegrees
      : [],
    academicPerformance:
      typeof profile.academic?.academicPerformance === "object" &&
      profile.academic?.academicPerformance !== null
        ? {
            ...defaultProfile.academic.academicPerformance,
            ...profile.academic.academicPerformance,
          }
        : profile.academic?.academicPerformance ?? {
            gpa: null,
            scale: 4,
          },
  },

  english: {
    ...defaultProfile.english,
    ...(profile.english || {}),
  },

  preferences: {
  ...defaultProfile.preferences,
  ...(profile.preferences || {}),

  // Supports both old single-country strings and the new array format.
  studyDestination: Array.isArray(profile.preferences?.studyDestination)
    ? profile.preferences.studyDestination
    : profile.preferences?.studyDestination
      ? [profile.preferences.studyDestination]
      : [],

  annualBudget: {
    ...defaultProfile.preferences.annualBudget,
    ...(profile.preferences?.annualBudget || {}),
  },
},

  experience: {
    ...defaultProfile.experience,
    ...(profile.experience || {}),
    achievements: Array.isArray(profile.experience?.achievements)
      ? profile.experience.achievements
      : [],
  },

  additional: {
    ...defaultProfile.additional,
    ...(profile.additional || {}),
    partnerUniversities: Array.isArray(
      profile.additional?.partnerUniversities
    )
      ? profile.additional.partnerUniversities
      : [],
    innovationProjects: Array.isArray(
      profile.additional?.innovationProjects
    )
      ? profile.additional.innovationProjects
      : [],
  },
});

/* ============================================================
   PROFILE → FORM DATA
============================================================ */

const profileToFormData = (rawProfile = {}) => {
  const profile = normalizeProfile(rawProfile);
  const storedUser = getStoredUser();

  const academicPerformance = profile.academic.academicPerformance;

  return {
    username: profile.username || storedUser.username || "",
    name: profile.personal.name || storedUser.name || "",
    email: profile.personal.email || storedUser.email || "",
    nationality: profile.personal.nationality || "",
    dateOfBirth: profile.personal.dateOfBirth || "",

    studyLevel: profile.academic.studyLevel || "",
    completedDegrees: profile.academic.completedDegrees,
    institutionName: profile.academic.institutionName || "",
    fieldOfStudy: profile.academic.fieldOfStudy || "",

    academicPerformance:
      typeof academicPerformance === "object"
        ? academicPerformance?.gpa ?? ""
        : academicPerformance ?? "",

    gpaScale:
      typeof academicPerformance === "object"
        ? academicPerformance?.scale ?? "4"
        : "4",

    englishTest: profile.english.test || "",
    englishScore: profile.english.score ?? "",

    studyDestination: profile.preferences.studyDestination,
    budgetCurrency:
      profile.preferences.annualBudget.currency || "USD",
    annualBudget:
      profile.preferences.annualBudget.amount ?? "",

    workExperienceMonths:
      profile.experience.workExperienceMonths ?? "",

    leadershipExperience:
      profile.experience.leadershipExperience ?? false,
    communityService:
      profile.experience.communityService ?? false,
    researchExperience:
      profile.experience.researchExperience ?? false,

    achievements: profile.experience.achievements,

    internationalStudent:
      profile.additional.internationalStudent ?? false,
    isStudent: profile.additional.isStudent ?? false,
    gdscMember: profile.additional.gdscMember ?? false,
    universityTeam: profile.additional.universityTeam ?? false,

    partnerUniversities: profile.additional.partnerUniversities,
    innovationProjects: profile.additional.innovationProjects,
  };
};

/* ============================================================
   FORM DATA → PROFILE
============================================================ */

const formDataToProfile = (formData) => ({
  personal: {
    name: formData.name.trim(),
    email: formData.email.trim(),
    nationality: formData.nationality.trim(),
    dateOfBirth: formData.dateOfBirth || null,
  },

  academic: {
    studyLevel: formData.studyLevel,
    completedDegrees: formData.completedDegrees,
    institutionName: formData.institutionName.trim(),
    fieldOfStudy: formData.fieldOfStudy.trim(),

    academicPerformance: {
      gpa:
        formData.academicPerformance !== ""
          ? Number(formData.academicPerformance)
          : null,
      scale:
        formData.gpaScale !== ""
          ? Number(formData.gpaScale)
          : null,
    },
  },

  english: {
    test: formData.englishTest,
    score:
      formData.englishScore !== ""
        ? Number(formData.englishScore)
        : "",
  },

  preferences: {
  studyDestination: formData.studyDestination,
  annualBudget: {
    currency: formData.budgetCurrency,
    amount:
      formData.annualBudget !== ""
        ? Number(formData.annualBudget)
        : "",
  },
},

  experience: {
    workExperienceMonths:
      formData.workExperienceMonths !== ""
        ? Number(formData.workExperienceMonths)
        : null,
    leadershipExperience: formData.leadershipExperience,
    communityService: formData.communityService,
    researchExperience: formData.researchExperience,
    achievements: formData.achievements,
  },

  additional: {
    internationalStudent: formData.internationalStudent,
    isStudent: formData.isStudent,
    gdscMember: formData.gdscMember,
    universityTeam: formData.universityTeam,
    partnerUniversities: formData.partnerUniversities,
    innovationProjects: formData.innovationProjects,
  },
});

/* ============================================================
   HELPERS
============================================================ */

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;

  const birth = new Date(`${dateOfBirth}T00:00:00`);

  if (Number.isNaN(birth.getTime())) return null;

  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();

  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate());

  if (beforeBirthday) age -= 1;

  return age >= 0 ? age : null;
};

const LANGUAGE_OPTIONS = [
  "Chinese", "English", "French", "German", "Japanese", "Korean",
  "Spanish", "Italian", "Russian", "Dutch", "Portuguese", "Arabic",
  "Hindi", "Bengali", "Other",
];

const LANGUAGE_TESTS = {
  Chinese: ["HSK", "HSKK"],
  English: ["IELTS", "TOEFL iBT", "PTE Academic", "Duolingo English Test", "Cambridge English", "TOEIC"],
  French: ["DELF", "DALF", "TCF", "TEF"],
  German: ["Goethe-Zertifikat", "TestDaF", "DSH", "telc", "ÖSD"],
  Japanese: ["JLPT", "EJU", "J-Test", "NAT-TEST"],
  Korean: ["TOPIK", "TOPIK IBT"],
  Spanish: ["DELE", "SIELE"],
  Italian: ["CILS", "CELI", "PLIDA"],
  Russian: ["TORFL / TRKI"],
  Dutch: ["Staatsexamen NT2", "CNaVT"],
  Portuguese: ["CAPLE"],
  Arabic: ["ALPT", "ACTFL Arabic"],
  Hindi: ["Official language certificate", "University certificate"],
  Bengali: ["Official language certificate", "University certificate"],
  Other: ["Other / Not listed"],
};

const LANGUAGE_LEVELS = {
  Chinese: { HSK: ["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7–9"], HSKK: ["Beginner", "Intermediate", "Advanced"] },
  English: {
    IELTS: ["A1", "A2", "B1", "B2", "C1", "C2"],
    "TOEFL iBT": ["A2", "B1", "B2", "C1", "C2"],
    "PTE Academic": ["A1", "A2", "B1", "B2", "C1", "C2"],
    "Duolingo English Test": ["A1", "A2", "B1", "B2", "C1", "C2"],
    "Cambridge English": ["A2", "B1", "B2", "C1", "C2"],
    TOEIC: ["A1", "A2", "B1", "B2", "C1", "C2"],
  },
  French: { DELF: ["A1", "A2", "B1", "B2"], DALF: ["C1", "C2"], TCF: ["A1", "A2", "B1", "B2", "C1", "C2"], TEF: ["A1", "A2", "B1", "B2", "C1", "C2"] },
  German: { "Goethe-Zertifikat": ["A1", "A2", "B1", "B2", "C1", "C2"], TestDaF: ["TDN 3", "TDN 4", "TDN 5"], DSH: ["DSH-1", "DSH-2", "DSH-3"], telc: ["A1", "A2", "B1", "B2", "C1", "C2"], "ÖSD": ["A1", "A2", "B1", "B2", "C1", "C2"] },
  Japanese: { JLPT: ["N5", "N4", "N3", "N2", "N1"], EJU: ["Basic", "Intermediate", "Advanced"], "J-Test": ["F", "E", "D", "C", "B", "A"], "NAT-TEST": ["5Q", "4Q", "3Q", "2Q", "1Q"] },
  Korean: { TOPIK: ["TOPIK 1", "TOPIK 2", "TOPIK 3", "TOPIK 4", "TOPIK 5", "TOPIK 6"], "TOPIK IBT": ["TOPIK 1", "TOPIK 2", "TOPIK 3", "TOPIK 4", "TOPIK 5", "TOPIK 6"] },
  Spanish: { DELE: ["A1", "A2", "B1", "B2", "C1", "C2"], SIELE: ["A1", "A2", "B1", "B2", "C1", "C2"] },
  Italian: { CILS: ["A1", "A2", "B1", "B2", "C1", "C2"], CELI: ["A1", "A2", "B1", "B2", "C1", "C2"], PLIDA: ["A1", "A2", "B1", "B2", "C1", "C2"] },
  Russian: { "TORFL / TRKI": ["A1", "A2", "B1", "B2", "C1", "C2"] },
  Dutch: { "Staatsexamen NT2": ["Programma I (B1)", "Programma II (B2)"], CNaVT: ["A2", "B1", "B2", "C1"] },
  Portuguese: { CAPLE: ["A1", "A2", "B1", "B2", "C1", "C2"] },
};

const emptyLanguageQualification = () => ({
  language_code: "Chinese",
  proficiency_type: "test",
  test_name: "HSK",
  score_numeric: "",
  proficiency_level: "HSK 1",
  test_date: "",
  expiry_date: "",
});

/* ============================================================
   LANGUAGE QUALIFICATIONS
============================================================ */

const LanguageQualificationsPanel = ({ apiBaseUrl }) => {
  const [qualifications, setQualifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchQualifications = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        if (!cancelled) {
          setError("Your session has expired. Please log in again.");
          setLoading(false);
        }
        return;
      }
      try {
        const response = await fetch(`${apiBaseUrl}/api/profile/languages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || "Could not load language qualifications.");
        if (!cancelled) {
          setQualifications((body.qualifications || []).map((item) => ({
            ...item,
            language_code: item.language_code || "English",
            score_numeric: item.score_numeric ?? "",
            test_date: item.test_date ?? "",
            expiry_date: item.expiry_date ?? "",
          })));
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load language qualifications.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchQualifications();
    return () => { cancelled = true; };
  }, [apiBaseUrl]);

  const updateQualification = (index, key, value) => {
    setQualifications((current) => current.map((item, i) => {
      if (i !== index) return item;
      const updated = { ...item, [key]: value };
      if (key === "language_code") {
        const tests = LANGUAGE_TESTS[value] || ["Other / Not listed"];
        updated.test_name = tests[0];
        updated.proficiency_level = "";
      }
      if (key === "test_name") updated.proficiency_level = "";
      if (key === "proficiency_type" && value === "native") {
        updated.test_name = "Native speaker";
        updated.proficiency_level = "Native";
        updated.score_numeric = "";
      } else if (key === "proficiency_type" && value === "course") {
        updated.test_name = "Course certificate";
        updated.proficiency_level = "";
      } else if (key === "proficiency_type" && value === "level") {
        updated.test_name = "Self-assessed";
      }
      return updated;
    }));
  };

  const addQualification = () => setQualifications((current) => [...current, emptyLanguageQualification()]);
  const removeQualification = (index) => setQualifications((current) => current.filter((_, i) => i !== index));

  const saveQualifications = async () => {
    const token = localStorage.getItem("token");
    if (!token) { setError("Your session has expired. Please log in again."); return; }

    const cleaned = qualifications
      .filter((item) => item.language_code && item.proficiency_type)
      .map((item) => ({
        language_code: item.language_code.trim(),
        proficiency_type: item.proficiency_type,
        test_name: item.test_name?.trim() || null,
        score_numeric: item.score_numeric === "" || item.score_numeric == null ? null : Number(item.score_numeric),
        proficiency_level: item.proficiency_level?.trim() || null,
        test_date: item.test_date || null,
        expiry_date: item.expiry_date || null,
      }));

    if (cleaned.some((item) => item.score_numeric !== null && !Number.isFinite(item.score_numeric))) {
      setError("Numeric score must be a valid number.");
      return;
    }

    try {
      setSaving(true); setError(""); setMessage("");
      const response = await fetch(`${apiBaseUrl}/api/profile/languages`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ qualifications: cleaned }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.detail || "Could not save language qualifications.");
      setQualifications((body.qualifications || []).map((item) => ({
        ...item, score_numeric: item.score_numeric ?? "", test_date: item.test_date ?? "", expiry_date: item.expiry_date ?? "",
      })));
      setMessage("Language qualifications saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save language qualifications.");
    } finally { setSaving(false); }
  };

  const inputClass = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm";
  const labelClass = "block text-xs font-medium text-slate-600";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><Languages className="h-5 w-5" /></div>
          <div><h2 className="font-bold text-slate-900">Language Qualifications</h2><p className="mt-1 text-xs leading-5 text-slate-500">Add language tests, certificates, proficiency levels, or native-language information.</p></div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={addQualification} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Plus className="h-4 w-4" />Add qualification</button>
          <button type="button" onClick={saveQualifications} disabled={saving || loading} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">{saving ? "Saving…" : "Save languages"}</button>
        </div>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {loading && <p className="text-sm text-slate-500">Loading language qualifications…</p>}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
        {!loading && qualifications.length === 0 && <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">No language qualifications added yet. Add one if you have a language test, certificate, or relevant proficiency.</p>}

        {qualifications.map((item, index) => {
          const tests = LANGUAGE_TESTS[item.language_code] || ["Other / Not listed"];
          const levels = (LANGUAGE_LEVELS[item.language_code] || {})[item.test_name] || [];
          const isCustomTest = item.test_name && (!tests.includes(item.test_name) || item.test_name === "Other / Not listed");
          const isCustomLevel = item.proficiency_level && !levels.includes(item.proficiency_level);
          return (
            <div key={item.id || `qualification-${index}`} className="rounded-xl border border-slate-200 p-4">
              <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-800">Qualification {index + 1}</h3><button type="button" onClick={() => removeQualification(index)} aria-label={`Remove qualification ${index + 1}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><X className="h-4 w-4" /></button></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className={labelClass}>Language<select value={item.language_code || ""} onChange={(e) => updateQualification(index, "language_code", e.target.value)} className={inputClass}>{LANGUAGE_OPTIONS.map((language) => <option key={language} value={language}>{language}</option>)}</select></label>

                <label className={labelClass}>Proficiency Type<select value={item.proficiency_type || "test"} onChange={(e) => updateQualification(index, "proficiency_type", e.target.value)} className={inputClass}><option value="test">Standardized test</option><option value="level">Proficiency level</option><option value="native">Native language</option><option value="course">Course certificate</option></select></label>

                {item.proficiency_type !== "native" && item.proficiency_type !== "level" && <label className={labelClass}>Test / Certificate<select value={isCustomTest ? "__custom__" : (item.test_name || "")} onChange={(e) => updateQualification(index, "test_name", e.target.value === "__custom__" ? "Other / Not listed" : e.target.value)} className={inputClass}><option value="">Select test / certificate</option>{tests.map((test) => <option key={test} value={test}>{test}</option>)}<option value="__custom__">Other / Not listed</option></select></label>}

                {item.proficiency_type === "native" ? (
                  <label className={labelClass}>Proficiency Level<input value="Native" readOnly className={`${inputClass} bg-slate-50`} /></label>
                ) : (
                  <label className={labelClass}>Proficiency Level<select value={isCustomLevel ? "__custom__" : (item.proficiency_level || "")} onChange={(e) => updateQualification(index, "proficiency_level", e.target.value === "__custom__" ? "" : e.target.value)} className={inputClass}><option value="">Select level</option>{levels.map((level) => <option key={level} value={level}>{level}</option>)}{isCustomLevel && <option value="__custom__">Other / Not listed</option>}<option value="__custom__">Other / Not listed</option></select></label>
                )}

                {isCustomTest && <label className={labelClass}>Custom Test / Certificate<input value={item.test_name || ""} onChange={(e) => updateQualification(index, "test_name", e.target.value)} placeholder="Enter test or certificate name" className={inputClass} /></label>}
                {(item.proficiency_type !== "native") && (isCustomLevel || !levels.length || item.proficiency_level === "") && <label className={labelClass}>Custom Proficiency Level<input value={item.proficiency_level || ""} onChange={(e) => updateQualification(index, "proficiency_level", e.target.value)} placeholder="e.g. B2, HSK 3, JLPT N2" className={inputClass} /></label>}

                <label className={labelClass}>Numeric Score<input type="number" step="0.01" value={item.score_numeric ?? ""} onChange={(e) => updateQualification(index, "score_numeric", e.target.value)} placeholder="e.g. 7.5 (optional)" className={inputClass} /></label>
                <label className={labelClass}>Test / Certificate Date<input type="date" value={item.test_date || ""} onChange={(e) => updateQualification(index, "test_date", e.target.value)} className={inputClass} /></label>
                <label className={labelClass}>Expiry Date<input type="date" value={item.expiry_date || ""} onChange={(e) => updateQualification(index, "expiry_date", e.target.value)} className={inputClass} /></label>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};


/* ============================================================
   PROFILE PAGE
============================================================ */

const Profile = () => {
  const {
    profile,
    updateProfile,
    profileCompletion,
  } = useDashboard();

  const safeProfile = normalizeProfile(profile || {});

  const [formData, setFormData] = useState(() =>
    profileToFormData(safeProfile)
  );
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [pageError, setPageError] = useState("");

  const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
  ).replace(/\/+$/, "");

  const PROFILE_ENDPOINT = `${API_BASE_URL}/api/profile/me`;
  const USERNAME_ENDPOINT = `${API_BASE_URL}/api/profile/me/username`;

  // Shared completion value from DashboardProvider.
  // Overview and Profile should display this same value.
  const completionPercentage = Math.min(
    100,
    Math.max(0, Number(profileCompletion?.percentage) || 0)
  );

  /* ==========================================================
     LOAD PROFILE
  ========================================================== */

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setPageError("Your session has expired. Please log in again.");
        setLoadingProfile(false);
        return;
      }

      try {
        setLoadingProfile(true);
        setPageError("");

        const response = await fetch(PROFILE_ENDPOINT, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            body.detail ||
              body.message ||
              "Could not load your profile."
          );
        }

        const serverProfile =
          body.profile ?? body.data ?? body;

        const storedUser = getStoredUser();

        const normalizedServerProfile = normalizeProfile({
          ...serverProfile,
          username:
            serverProfile.username ||
            body.user?.username ||
            storedUser.username ||
            "",
          personal: {
            ...serverProfile.personal,
            name:
              serverProfile.personal?.name ||
              body.user?.name ||
              storedUser.name ||
              "",
            email:
              serverProfile.personal?.email ||
              body.user?.email ||
              storedUser.email ||
              "",
          },
        });

        if (
          !cancelled &&
          normalizedServerProfile &&
          typeof normalizedServerProfile === "object"
        ) {
          // Update the shared DashboardProvider state.
          // Its derived completion value is the single source of truth.
          updateProfile(normalizedServerProfile);

          setFormData(profileToFormData(normalizedServerProfile));
        }
      } catch (error) {
        if (!cancelled) {
          setPageError(
            error.message || "Could not load your profile."
          );
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };

    // Load once when this component mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [PROFILE_ENDPOINT]);

  /* ==========================================================
     EDIT / CANCEL
  ========================================================== */

  const handleEditProfile = () => {
    setFormData(profileToFormData(safeProfile));
    setEditing(true);
    setSaved(false);
  };

  const handleCancel = () => {
    setFormData(profileToFormData(safeProfile));
    setEditing(false);
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  /* ==========================================================
     SAVE PROFILE
  ========================================================== */

  const handleSave = async () => {
  const token = localStorage.getItem("token");

  if (!token) {
    setPageError("Your session has expired. Please log in again.");
    return;
  }

  try {
    setSavingProfile(true);
    setPageError("");

    const storedUser = getStoredUser();

    const nextUsername = (formData.username || "").trim();
    const currentUsername = (storedUser.username || "").trim();

    // Keep a separate local value instead of mutating formData.
    let confirmedUsername = currentUsername;

    // Update username only if it has actually changed.
    if (nextUsername !== currentUsername) {
      if (!nextUsername) {
        throw new Error("Username cannot be empty.");
      }

      if (!/^[a-zA-Z0-9._-]{3,30}$/.test(nextUsername)) {
        throw new Error(
          "Username must be 3–30 characters and may contain letters, numbers, dots, underscores, or hyphens."
        );
      }

      const usernameResponse = await fetch(USERNAME_ENDPOINT, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: nextUsername }),
      });

      const usernameBody = await usernameResponse
        .json()
        .catch(() => ({}));

      if (!usernameResponse.ok) {
        throw new Error(
          usernameBody.detail ||
            usernameBody.message ||
            "Could not update username."
        );
      }

      confirmedUsername =
        usernameBody.username ||
        usernameBody.user?.username ||
        nextUsername;

      setStoredUsername(confirmedUsername);
    }

    // Create a new object with the confirmed username.
    const profileFormData = {
      ...formData,
      username: confirmedUsername || nextUsername,
    };

    const normalizedProfile = formDataToProfile(profileFormData);

    const response = await fetch(PROFILE_ENDPOINT, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalizedProfile),
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        body.detail ||
          body.message ||
          "Could not save your profile."
      );
    }

    const savedProfile =
      body.profile ?? body.data ?? normalizedProfile;

    const latestStoredUser = getStoredUser();

    const finalUsername =
      savedProfile.username ||
      latestStoredUser.username ||
      profileFormData.username;

    if (finalUsername) {
      setStoredUsername(finalUsername);
    }

    const completeSavedProfile = normalizeProfile({
      ...savedProfile,
      username: finalUsername || "",
      personal: {
        ...savedProfile.personal,
        name:
          savedProfile.personal?.name ||
          profileFormData.name,
        email:
          savedProfile.personal?.email ||
          profileFormData.email,
      },
    });

    // Update shared DashboardProvider state.
    updateProfile(completeSavedProfile);

    // Update React form state through its setter.
    setFormData(profileToFormData(completeSavedProfile));

    setEditing(false);
    setSaved(true);

    window.setTimeout(() => setSaved(false), 2500);
  } catch (error) {
    setPageError(
      error.message || "Could not save your profile."
    );
  } finally {
    setSavingProfile(false);
  }
};

  /* ==========================================================
     FORMATTING
  ========================================================== */

  const formatBudget = () => {
    const budget = safeProfile.preferences.annualBudget;

    if (
      budget.amount === "" ||
      budget.amount === null ||
      budget.amount === undefined
    ) {
      return "Not specified";
    }

    return `${budget.currency} ${Number(
      budget.amount
    ).toLocaleString()}`;
  };

  const formatWorkExperience = () => {
    const months =
      safeProfile.experience.workExperienceMonths;

    if (months === "" || months === null || months === undefined) {
      return "Not specified";
    }

    if (Number(months) === 0) return "No experience";

    if (Number(months) < 12) {
      return `${months} month${Number(months) > 1 ? "s" : ""}`;
    }

    const years = Math.floor(Number(months) / 12);
    const remainingMonths = Number(months) % 12;

    if (!remainingMonths) {
      return `${years} year${years > 1 ? "s" : ""}`;
    }

    return `${years}y ${remainingMonths}m`;
  };

  /* ==========================================================
     LOADING / EMPTY STATES
  ========================================================== */

  if (loadingProfile) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-slate-500">
        Loading your profile…
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-slate-500">
        Your profile is not available yet.
      </div>
    );
  }

  const personal = safeProfile.personal;
  const academic = safeProfile.academic;
  const experience = safeProfile.experience;
  const additional = safeProfile.additional;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      {pageError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {pageError}
        </div>
      )}

      {/* PAGE HEADER */}

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-500">
          Account
        </p>

        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Profile
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Keep your information up to date to improve your
              scholarship matches.
            </p>
          </div>

          <button
            type="button"
            onClick={handleEditProfile}
            className="flex cursor-pointer w-fit items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Edit3 className="h-4 w-4" />
            Edit Profile
          </button>
        </div>
      </div>

      {/* SAVE SUCCESS */}

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Profile updated successfully.
        </div>
      )}

      {/* PROFILE HERO */}

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="h-15 bg-linear-to-r from-sky-500 via-sky-500 to-cyan-500" />

        <div className="px-5 py-6 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-sky-100 text-2xl font-bold text-sky-600 shadow-md">
                {personal.name
                  ? personal.name
                      .split(" ")
                      .map((word) => word[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "U"}
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-slate-900">
                  {personal.name || "Your Name"}
                </h2>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span>
                    @{getStoredUser().username ||
                      formData.username ||
                      "username-not-set"}
                  </span>

                  <span className="hidden sm:inline">•</span>

                  <span>{personal.email || "Email not added"}</span>

                  <span className="hidden sm:inline">•</span>

                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {personal.nationality || "Nationality not added"}
                  </span>
                </div>
              </div>
            </div>

            {/* SHARED PROFILE COMPLETION */}

            <div className="w-full sm:w-56">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Profile completion
                </span>

                <span className="text-sm font-bold text-sky-600">
                  {completionPercentage}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all duration-500"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>

              <p className="mt-2 text-[11px] text-slate-400">
                A complete profile gives ScholarX more data for
                accurate matching.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PERSONAL INFORMATION */}

      <ProfileSection
        icon={UserRound}
        title="Personal Information"
        description="Basic information used to personalize your scholarship recommendations."
      >
        <InfoItem
          icon={UserRound}
          label="Full Name"
          value={personal.name || "Not specified"}
        />

        <InfoItem
          icon={Languages}
          label="Email"
          value={personal.email || "Not specified"}
        />

        <InfoItem
          icon={Globe2}
          label="Nationality"
          value={personal.nationality || "Not specified"}
        />

        <InfoItem
          icon={UserRound}
          label="Date of Birth"
          value={personal.dateOfBirth || "Not specified"}
        />

        <InfoItem
          icon={UserRound}
          label="Age"
          value={
            calculateAge(personal.dateOfBirth) !== null
              ? `${calculateAge(personal.dateOfBirth)} years`
              : "Not specified"
          }
        />
      </ProfileSection>

      {/* ACADEMIC BACKGROUND */}

      <ProfileSection
        icon={GraduationCap}
        title="Academic Background"
        description="Your academic information is one of the most important factors in scholarship matching."
      >
        <InfoItem
          icon={GraduationCap}
          label="Current Study Level"
          value={academic.studyLevel || "Not specified"}
        />

        <InfoItem
          icon={School}
          label="Completed Degree"
          value={
            academic.completedDegrees.length
              ? academic.completedDegrees.join(", ")
              : "Not specified"
          }
        />

        <InfoItem
          icon={School}
          label="Institution Name"
          value={academic.institutionName || "Not specified"}
        />

        <InfoItem
          icon={Target}
          label="Field of Study"
          value={academic.fieldOfStudy || "Not specified"}
        />

        <InfoItem
          icon={Award}
          label="Academic Performance"
          value={
            typeof academic.academicPerformance === "object" &&
            academic.academicPerformance?.gpa != null
              ? `${academic.academicPerformance.gpa} / ${
                  academic.academicPerformance.scale ?? "?"
                } GPA`
              : academic.academicPerformance !== "" &&
                  typeof academic.academicPerformance !== "object"
                ? `${academic.academicPerformance} GPA`
                : "Not specified"
          }
        />
      </ProfileSection>

      <LanguageQualificationsPanel apiBaseUrl={API_BASE_URL} />

      {/* STUDY PREFERENCES */}

      <ProfileSection
        icon={Globe2}
        title="Study Preferences"
        description="Tell ScholarX where and what you are planning to study."
      >
        <InfoItem
          icon={MapPin}
          label="Preferred Destination"
          value={
            safeProfile.preferences.studyDestination || "Not specified"
          }
        />

        <InfoItem
          icon={WalletCards}
          label="Annual Budget"
          value={formatBudget()}
        />
      </ProfileSection>

      {/* EXPERIENCE & ACHIEVEMENTS */}

      <ProfileSection
        icon={BriefcaseBusiness}
        title="Experience & Achievements"
        description="Your experience, achievements, and activities can unlock additional scholarship opportunities."
      >
        <InfoItem
          icon={BriefcaseBusiness}
          label="Work Experience"
          value={formatWorkExperience()}
        />

        <BooleanInfoItem
          icon={Users}
          label="Leadership Experience"
          value={experience.leadershipExperience}
        />

        <BooleanInfoItem
          icon={Heart}
          label="Community Service"
          value={experience.communityService}
        />

        <BooleanInfoItem
          icon={Microscope}
          label="Research Experience"
          value={experience.researchExperience}
        />

        <div className="col-span-1 sm:col-span-2 lg:col-span-3 xl:col-span-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-sky-500" />

              <p className="text-xs font-semibold text-slate-500">
                Achievements
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {experience.achievements.length > 0 ? (
                experience.achievements.map((achievement, index) => (
                  <span
                    key={`${achievement}-${index}`}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200"
                  >
                    {achievement}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">
                  No achievements added yet.
                </span>
              )}
            </div>
          </div>
        </div>
      </ProfileSection>

      {/* ADDITIONAL INFORMATION */}

      <ProfileSection
        icon={Lightbulb}
        title="Additional Information"
        description="Additional information used by ScholarX when evaluating specific scholarship requirements."
      >
        <BooleanInfoItem
          icon={Globe2}
          label="International Student"
          value={additional.internationalStudent}
        />

        <BooleanInfoItem
          icon={GraduationCap}
          label="Currently a Student"
          value={additional.isStudent}
        />

        <BooleanInfoItem
          icon={Users}
          label="GDSC Member"
          value={additional.gdscMember}
        />

        <BooleanInfoItem
          icon={Users}
          label="University Team"
          value={additional.universityTeam}
        />

        <InfoItem
          icon={School}
          label="Partner Universities"
          value={
            additional.partnerUniversities.length
              ? additional.partnerUniversities.join(", ")
              : "None added"
          }
        />

        <InfoItem
          icon={Lightbulb}
          label="Innovation Projects"
          value={
            additional.innovationProjects.length
              ? additional.innovationProjects.join(", ")
              : "None added"
          }
        />
      </ProfileSection>

      {/* MATCHING CTA */}

      <section className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white sm:p-7">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-sky-400" />

              <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
                Next Step
              </span>
            </div>

            <h3 className="mt-2 text-xl font-bold">
              Find scholarships that match your profile.
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              ScholarX can compare your academic background,
              experience, preferences, and other requirements
              against available opportunities.
            </p>
          </div>

          <NavLink
            to="/dashboard/matches"
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
          >
            Explore Matches
            <ChevronRight className="h-4 w-4" />
          </NavLink>
        </div>

        <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-sky-500/10" />
        <div className="absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-cyan-500/5" />
      </section>

      {/* EDIT PROFILE MODAL */}

      {editing && (
        <ProfileEditModal
          formData={formData}
          updateField={updateField}
          onSave={handleSave}
          onCancel={handleCancel}
          saving={savingProfile}
        />
      )}
    </div>
  );
};

/* ============================================================
   EDIT PROFILE MODAL
============================================================ */
const studyLevelOptions = [
  "HSC",
  "A-Level",
  "Bachelor's",
  "Master's",
  "PhD",
];

const ProfileEditModal = ({
  formData,
  updateField,
  onSave,
  onCancel,
  saving = false,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
    <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Edit Profile
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Update your information to improve your scholarship
            matches.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Close edit profile"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-y-auto p-5 sm:p-6">
        <div className="space-y-6">
          {/* PERSONAL */}

          <EditSection title="Personal Information">
            <InputField
              label="Username"
              value={formData.username}
              placeholder="Choose a unique username"
              onChange={(value) => updateField("username", value)}
            />

            <p className="-mt-3 text-xs text-slate-500">
              3–30 characters. Letters, numbers, dots, underscores,
              and hyphens are allowed. Username availability is
              checked by the server.
            </p>

            <InputField
              label="Full Name"
              value={formData.name}
              placeholder="Enter your full name"
              onChange={(value) => updateField("name", value)}
            />

            <InputField
              label="Email (account email cannot be changed here)"
              type="email"
              value={formData.email}
              placeholder="Your account email"
              readOnly
              onChange={() => {}}
            />

            <InputField
              label="Nationality"
              value={formData.nationality}
              placeholder="e.g. Bangladeshi"
              onChange={(value) =>
                updateField("nationality", value)
              }
            />

            <InputField
              label="Date of Birth"
              type="date"
              value={formData.dateOfBirth}
              onChange={(value) =>
                updateField("dateOfBirth", value)
              }
            />

            <p className="-mt-3 text-xs text-slate-500">
              Your age is calculated automatically from your date
              of birth for scholarship age requirements.
            </p>
          </EditSection>

          {/* ACADEMIC */}

          <EditSection title="Academic Background">
            <SelectField
  label="Current Study Level"
  value={formData.studyLevel}
  onChange={(value) => updateField("studyLevel", value)}
  options={studyLevelOptions}
  placeholder="Select your current study level"
/>

            <SelectField
  label="Completed Degree / Qualification"
  value={formData.completedDegrees[0] || ""}
  onChange={(value) =>
    updateField("completedDegrees", value ? [value] : [])
  }
  options={studyLevelOptions}
  placeholder="Select your completed qualification"
/>

            <InputField
              label="Institution Name"
              value={formData.institutionName}
              placeholder="e.g. Tejgaon College"
              onChange={(value) =>
                updateField("institutionName", value)
              }
            />

            <InputField
              label="Field of Study"
              value={formData.fieldOfStudy}
              placeholder="e.g. Computer Science"
              onChange={(value) =>
                updateField("fieldOfStudy", value)
              }
            />

            <InputField
              label="Academic Performance / GPA"
              type="number"
              step="0.01"
              min="0"
              value={formData.academicPerformance}
              placeholder="e.g. 3.50"
              onChange={(value) =>
                updateField("academicPerformance", value)
              }
            />

            <InputField
              label="GPA Scale"
              type="number"
              step="0.01"
              min="1"
              value={formData.gpaScale}
              placeholder="e.g. 4.00 or 5.00"
              onChange={(value) =>
                updateField("gpaScale", value)
              }
            />
          </EditSection>

          {/* STUDY PREFERENCES */}

          <EditSection title="Study Preferences">
            <InputField
  label="Preferred Destination"
  value={formData.studyDestination}
  placeholder="e.g. Australia"
  onChange={(value) =>
    updateField("studyDestination", value)
  }
/>

<p className="-mt-3 text-xs text-slate-500 sm:col-span-2">
  Add multiple countries to explore scholarship opportunities
  across different study destinations.
</p>

            <SelectField
              label="Budget Currency"
              value={formData.budgetCurrency}
              onChange={(value) =>
                updateField("budgetCurrency", value)
              }
              options={["USD", "EUR", "GBP", "AUD", "CAD"]}
            />

            <InputField
              label="Annual Budget"
              type="number"
              min="0"
              value={formData.annualBudget}
              placeholder="e.g. 50000"
              onChange={(value) =>
                updateField("annualBudget", value)
              }
            />
          </EditSection>

          {/* EXPERIENCE */}

          <EditSection title="Experience & Achievements">
            <InputField
              label="Work Experience (months)"
              type="number"
              min="0"
              value={formData.workExperienceMonths}
              placeholder="e.g. 6"
              onChange={(value) =>
                updateField("workExperienceMonths", value)
              }
            />

            <ToggleField
              label="Leadership Experience"
              checked={formData.leadershipExperience}
              onChange={(value) =>
                updateField("leadershipExperience", value)
              }
            />

            <ToggleField
              label="Community Service"
              checked={formData.communityService}
              onChange={(value) =>
                updateField("communityService", value)
              }
            />

            <ToggleField
              label="Research Experience"
              checked={formData.researchExperience}
              onChange={(value) =>
                updateField("researchExperience", value)
              }
            />

            <TagInput
              label="Achievements"
              values={formData.achievements}
              onChange={(value) =>
                updateField("achievements", value)
              }
              placeholder="e.g. Hackathon Winner"
            />
          </EditSection>

          {/* ADDITIONAL */}

          <EditSection title="Additional Information">
            <ToggleField
              label="International Student"
              checked={formData.internationalStudent}
              onChange={(value) =>
                updateField("internationalStudent", value)
              }
            />

            <ToggleField
              label="Currently a Student"
              checked={formData.isStudent}
              onChange={(value) =>
                updateField("isStudent", value)
              }
            />

            <ToggleField
              label="GDSC Member"
              checked={formData.gdscMember}
              onChange={(value) =>
                updateField("gdscMember", value)
              }
            />

            <ToggleField
              label="University Team"
              checked={formData.universityTeam}
              onChange={(value) =>
                updateField("universityTeam", value)
              }
            />

            <TagInput
              label="Partner Universities"
              values={formData.partnerUniversities}
              onChange={(value) =>
                updateField("partnerUniversities", value)
              }
              placeholder="e.g. University of Melbourne"
            />

            <TagInput
              label="Innovation Projects"
              values={formData.innovationProjects}
              onChange={(value) =>
                updateField("innovationProjects", value)
              }
              placeholder="e.g. AI Scholarship Predictor"
            />
          </EditSection>
        </div>
      </div>

      <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl cursor-pointer px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="rounded-xl cursor-pointer bg-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  </div>
);

/* ============================================================
   EDIT SECTION
============================================================ */

const EditSection = ({ title, children }) => (
  <section>
    <div className="mb-4">
      <h3 className="text-sm font-bold text-slate-900">
        {title}
      </h3>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {children}
    </div>
  </section>
);

/* ============================================================
   INPUT FIELD
============================================================ */

const InputField = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  min,
  max,
  step,
  readOnly = false,
}) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
      {label}
    </span>

    <input
      type={type}
      value={value ?? ""}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
      readOnly={readOnly}
      onChange={(e) => {
        if (!readOnly) onChange(e.target.value);
      }}
      className={`
        w-full rounded-xl
        border border-slate-200
        bg-slate-50
        px-3.5 py-2.5
        text-sm text-slate-800
        outline-none
        transition
        placeholder:text-slate-400
        focus:border-sky-400
        focus:bg-white
        focus:ring-2
        focus:ring-sky-100
        ${readOnly ? "cursor-not-allowed bg-slate-100 text-slate-500" : ""}
      `}
    />
  </label>
);

/* ============================================================
   SELECT FIELD
============================================================ */

const SelectField = ({
  label,
  value,
  onChange,
  options,
  placeholder,
}) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
      {label}
    </span>

    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
    >
      {placeholder && <option value="">{placeholder}</option>}

      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  </label>
);

/* ============================================================
   TOGGLE
============================================================ */

const ToggleField = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
    <span className="text-sm font-medium text-slate-700">
      {label}
    </span>

    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      onClick={() => onChange(!checked)}
      className={`
        relative h-6 w-11 rounded-full transition
        ${checked ? "bg-sky-500" : "bg-slate-300"}
      `}
    >
      <span
        className={`
          absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition
          ${checked ? "left-6" : "left-1"}
        `}
      />
    </button>
  </label>
);

/* ============================================================
   TAG INPUT
============================================================ */

const TagInput = ({
  label,
  values = [],
  onChange,
  placeholder,
}) => {
  const [input, setInput] = useState("");

  const addTag = () => {
    const value = input.trim();

    if (!value) return;

    if (
      values.some(
        (item) => item.toLowerCase() === value.toLowerCase()
      )
    ) {
      setInput("");
      return;
    }

    onChange([...values, value]);
    setInput("");
  };

  const removeTag = (index) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <div className="sm:col-span-2">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </span>

      <div className="flex gap-2">
        <input
          value={input}
          placeholder={placeholder}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
        />

        <button
          type="button"
          onClick={addTag}
          aria-label={`Add ${label}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white transition hover:bg-sky-600"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {values.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {values.map((value, index) => (
            <span
              key={`${value}-${index}`}
              className="flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700"
            >
              {value}

              <button
                type="button"
                onClick={() => removeTag(index)}
                aria-label={`Remove ${value}`}
                className="text-sky-400 transition hover:text-sky-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================
   PROFILE SECTION
============================================================ */

const ProfileSection = ({
  icon: Icon,
  title,
  description,
  children,
}) => (
  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-500">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-bold text-slate-900">{title}</h2>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            {description}
          </p>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  </section>
);

/* ============================================================
   INFORMATION ITEM
============================================================ */

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl bg-slate-50 p-4 transition hover:bg-sky-50/60">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-sky-500" />

      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
    </div>

    <p className="mt-2 wrap-break-word text-sm font-semibold text-slate-800">
      {value}
    </p>
  </div>
);

/* ============================================================
   BOOLEAN INFORMATION ITEM
============================================================ */

const BooleanInfoItem = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl bg-slate-50 p-4 transition hover:bg-sky-50/60">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-sky-500" />

      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
    </div>

    <div className="mt-2 flex items-center gap-1.5">
      {value ? (
        <>
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />

          <span className="text-sm font-semibold text-emerald-600">
            Yes
          </span>
        </>
      ) : (
        <>
          <span className="h-4 w-4 rounded-full border-2 border-slate-300" />

          <span className="text-sm font-semibold text-slate-500">
            No
          </span>
        </>
      )}
    </div>
  </div>
);

export default Profile;