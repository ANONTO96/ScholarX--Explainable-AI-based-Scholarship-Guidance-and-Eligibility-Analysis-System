import { createBrowserRouter } from "react-router";

import Home from "../pages/Home";
import Root from "../pages/Root";
import ErrorPage from "../pages/ErrorPage";
import AllPrograms from "../pages/AllPrograms";
import AllCountries from "../pages/AllCountries";
import Features from "../pages/Features";
import Pricing from "../pages/Pricing";
import Contact from "../pages/Contact";
import FAQ from "../pages/FAQ";
import Support from "../pages/Support";
import Blog from "../pages/Blog";
import CountryDetails from "../pages/CountryDetails";
import ProgramDetails from "../pages/ProgramDetails";
import AdmissionsFAQ from "../pages/AdmissionsFAQ";
import ScholarshipsFAQ from "../pages/ScholarshipsFAQ";
import ScholarXAiFAQ from "../pages/ScholarXAiFAQ";
import VisaFAQ from "../pages/VisaFAQ";
import AccountBillingFAQ from "../pages/AccountBillingFAQ";
import GeneralSupportFAQ from "../pages/GeneralSupportFAQ";
import BookConsultation from "../pages/BookConsultation";
import ReportIssue from "../pages/ReportIssues";
import LearnMoreAboutScholarshipSearch from "../pages/LearnMoreAboutScholarshipSearch";
import LearnMoreAboutEligibilityAnalysis from "../pages/LearnMoreAboutEligibilityAnalysis";
import LearnMoreAboutWholeProcess from "../pages/LearnMoreAboutWholeProcess";
import AboutUs from "../pages/AboutUs";
import TermsOfService from "../pages/TermsOfService";
import PrivacyPolicy from "../pages/PrivacyPolicy";
import UniversityDetails from "../pages/UniversityDetails";
import OpportunityDetails from "../pages/OpportunityDetails";

// Authentication
import Login from "../pages/Login";
import Register from "../pages/Register";
import OAuthGoogleCallback from "../pages/OAuthGoogleCallback";

// Dashboard
import DashboardLayout from "../pages/Dashboard/DashboardLayout";
import DashboardOverview from "../pages/Dashboard/DashboardOverview";
import Profile from "../pages/Dashboard/Profile";
import Matches from "../pages/Dashboard/Matches";
import Favorites from "../pages/Dashboard/Favorites";
import Applications from "../pages/Dashboard/Applications";
import Deadlines from "../pages/Dashboard/Deadlines";
import Documents from "../pages/Dashboard/Documents";
import Notifications from "../pages/Dashboard/Notifications";
import Settings from "../pages/Dashboard/Settings";
import EligibilityAnalysis from "../pages/Dashboard/EligibilitiyAnalysis";
import EligibilityAnalysisPage from "../pages/Dashboard/EligibilityAnalysisPage";

// Scholarships
import AllScholarships from "../pages/AllScholarships";

// Admin
import AdminLayout from "../components/Admin/AdminLayout";
import AdminOverview from "../pages/Admin/AdminOverview";
import ManageScholarships from "../pages/Admin/Scholarships/ManageScholarships";
import CreateScholarship from "../pages/Admin/Scholarships/CreateScholarship";
import EditScholarships from "../pages/Admin/Scholarships/EditScholarships";
import CrawlerManagement from "../pages/Admin/CrawlerManagement";
import AdminNotifications from "../pages/Admin/AdminNotifications";

// Route Protection
import ProtectedRoute from "../components/ProtectedRoute";

// Shared Chatbot Layout
import ChatbotLayout from "../components/Layouts/ChatbotLayout";
import EligibilityCheckPage from "../pages/Dashboard/EligibilityCheckPage";

export const router = createBrowserRouter([
  // Shared Chatbot Layout
  {
    element: <ChatbotLayout />,
    children: [
      // Public Website
      {
        path: "/",
        Component: Root,
        errorElement: <ErrorPage />,
        children: [
          { index: true, Component: Home },

          {
            path: "learn-more-about-eligibility-analysis",
            Component: LearnMoreAboutEligibilityAnalysis,
          },
          {
            path: "learn-more-about-scholarship-search",
            Component: LearnMoreAboutScholarshipSearch,
          },
          {
            path: "learn-more-about-whole-process",
            Component: LearnMoreAboutWholeProcess,
          },

          { path: "features", Component: Features },
          { path: "countries", Component: AllCountries },
          { path: "countries/:slug", Component: CountryDetails },
          { path: "scholarships", Component: AllScholarships },

          // Programs
          { path: ":type", Component: AllPrograms },
          { path: "programDetails/:slug", Component: ProgramDetails },
          { path: "universityDetails/:slug", Component: UniversityDetails },
          { path: "opportunityDetails/:slug", Component: OpportunityDetails },

          // General Pages
          { path: "pricing", Component: Pricing },
          { path: "blog", Component: Blog },
          { path: "FAQ", Component: FAQ },
          { path: "support", Component: Support },
          { path: "book-consultation", Component: BookConsultation },
          { path: "report-issue", Component: ReportIssue },

          // FAQs
          { path: "admissionsFAQ", Component: AdmissionsFAQ },
          { path: "scholarshipsFAQ", Component: ScholarshipsFAQ },
          { path: "scholarXaiFAQ", Component: ScholarXAiFAQ },
          { path: "studentVisaFAQ", Component: VisaFAQ },
          { path: "account&BillingFAQ", Component: AccountBillingFAQ },
          { path: "generalSupportFAQ", Component: GeneralSupportFAQ },

          // Other Pages
          { path: "contact", Component: Contact },
          { path: "about-us", Component: AboutUs },
          { path: "privacy-policy", Component: PrivacyPolicy },
          { path: "terms-of-service", Component: TermsOfService },
        ],
      },

      // Protected Student Dashboard
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: "dashboard",
            element: <DashboardLayout />,
            children: [
              { index: true, element: <DashboardOverview /> },
              { path: "profile", element: <Profile /> },
              { path: "matches", element: <Matches /> },
              { path: "favorites", element: <Favorites /> },
              { path: "applications", element: <Applications /> },
              { path: "deadlines", element: <Deadlines /> },
              { path: "documents", element: <Documents /> },
              { path: "notifications", element: <Notifications /> },
              {
                path: "eligibility-analysis",
                element: <EligibilityAnalysis />,
              },

              // JSON opportunity eligibility analysis
              {
                path: "eligibility-check/opportunity/:slug",
                element: <EligibilityCheckPage />,
                errorElement: <ErrorPage />,
              },

              // Existing database scholarship eligibility analysis
              {
                path: "eligibility-check/:scholarshipId",
                element: <EligibilityAnalysisPage />,
                errorElement: <ErrorPage />,
              },
              { path: "settings", element: <Settings /> },
            ],
          },
        ],
      },
    ],
  },

  // Authentication Pages (Outside of Chatbot Provider)
  { path: "logIn", Component: Login },
  { path: "register", Component: Register },
  { path: "oauth/google/callback", Component: OAuthGoogleCallback },

  // Protected Admin Dashboard (Without Chatbot)
  {
    element: <ProtectedRoute requiredRole="admin" />,
    children: [
      {
        path: "admin",
        element: <AdminLayout />,
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <AdminOverview /> },
          { path: "scholarships", element: <ManageScholarships /> },
          { path: "scholarships/create", element: <CreateScholarship /> },
          { path: "crawlers", element: <CrawlerManagement /> },
          { path: "notifications", element: <AdminNotifications /> },
          {
            path: "scholarships/:scholarshipId",
            element: <EditScholarships />,
          },
        ],
      },
    ],
  },
]);
