import {
  Bell,
  CalendarDays,
  ChevronRight,
  FileCheck2,
  FileText,
  GraduationCap,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Target,
  UserRound,
  X,
  ArrowUp,
  House,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useState } from "react";
import { DashboardProvider } from "../../context/Dashboard/DashboardProvider";
import ScrollToTop from "../../components/ReusableComp/ScrollToTop";
import StudentNotificationBell from "../../components/Notifications/StudentNotificationBell";
import { useChatbot } from "../../context/AiChatbot/useChatbot";

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    {
      label: "Overview",
      path: "/dashboard",
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: "My Profile",
      path: "/dashboard/profile",
      icon: UserRound,
    },
    {
      label: "Documents",
      path: "/dashboard/documents",
      icon: FileText,
    },
    {
      label: "Matchmaking",
      path: "/dashboard/matches",
      icon: Target,
    },
    {
      label: "Favorites",
      path: "/dashboard/favorites",
      icon: Heart,
    },
    {
      label: "Applications",
      path: "/dashboard/applications",
      icon: FileCheck2,
    },
    {
      label: "Deadlines",
      path: "/dashboard/deadlines",
      icon: CalendarDays,
    },
    {
      label: "Notifications",
      path: "/dashboard/notifications",
      icon: Bell,
    },
    {
      label: "Eligibility Analysis",
      path: "/dashboard/eligibility-analysis",
      icon: GraduationCap,
    },
  ];

  const bottomNavigation = [
    {
      label: "Settings",
      path: "/dashboard/settings",
      icon: Settings,
    },
  ];

  return (
    <DashboardProvider>
      <DashboardContent
        navigation={navigation}
        bottomNavigation={bottomNavigation}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />
    </DashboardProvider>
  );
};

const DashboardContent = ({
  navigation,
  bottomNavigation,
  sidebarOpen,
  setSidebarOpen,
}) => {
  const navigate = useNavigate();
  const { openChatbot } = useChatbot();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f5f9fc] text-slate-900">
      <ScrollToTop></ScrollToTop>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-72 flex-col
          border-r border-slate-200
          bg-white
          transition-transform duration-300
          lg:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <NavLink to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 shadow-lg shadow-sky-200">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>

            <div>
              <h1 className="text-xl font-bold font-[Outfit] tracking-tight text-slate-900">
                Scholar<span className="text-sky-500">X</span>
              </h1>

              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Student Workspace
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.label}
                  to={item.path}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `
                    group flex items-center gap-3
                    rounded-xl px-3 py-3
                    text-sm font-medium
                    transition-all duration-200
                    ${
                      isActive
                        ? "bg-sky-50 text-sky-600 shadow-sm"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }
                    `
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div
                        className={`
                          flex h-9 w-9 items-center justify-center rounded-lg
                          transition
                          ${
                            isActive
                              ? "bg-sky-500 text-white shadow-md shadow-sky-200"
                              : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                          }
                        `}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>

                      <span className="flex-1">{item.label}</span>

                      {item.badge && (
                        <span
                          className={`
                            rounded-full px-2 py-0.5
                            text-[10px] font-bold
                            ${
                              isActive
                                ? "bg-sky-100 text-sky-600"
                                : "bg-slate-100 text-slate-500"
                            }
                          `}
                        >
                          {item.badge}
                        </span>
                      )}

                      {isActive && <ChevronRight className="h-4 w-4" />}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* AI Assistant Card */}
          <div className="mt-8 rounded-2xl bg-linear-to-br from-sky-500 to-cyan-500 p-5 text-white shadow-lg shadow-sky-100">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Sparkles className="h-5 w-5" />
            </div>

            <h3 className="text-sm font-bold">Need help?</h3>

            <p className="mt-1 text-xs leading-5 text-sky-50">
              Ask ScholarX AI about scholarships, eligibility, documents, or
              applications.
            </p>

            <button
              type="button"
              onClick={openChatbot}
              className="mt-4 cursor-pointer flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-sky-600 transition hover:bg-sky-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ask ScholarX
            </button>
          </div>

          {/* Bottom navigation */}
          <div className="mt-8 border-t border-slate-100 pt-5">
            {bottomNavigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.label}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `
                    flex items-center gap-3 rounded-xl px-3 py-3
                    text-sm font-medium transition
                    ${
                      isActive
                        ? "bg-sky-50 text-sky-600"
                        : "text-slate-600 hover:bg-slate-50"
                    }
                    `
                  }
                >
                  <Icon className="h-4.5 w-4.5" />

                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* User section */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-600">
              TA
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                Student
              </p>

              <p className="truncate text-xs text-slate-400">
                Complete your profile
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              aria-label="Logout"
              title="Logout"
              className="rounded-lg cursor-pointer p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="lg:pl-72">
        {/* Dashboard top bar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div>
              <p className="text-xs font-medium text-slate-400">
                Student Dashboard
              </p>

              <h2 className="text-lg font-bold text-slate-900">
                Your Scholarship Journey
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification */}
            {/* API-connected Notification Bell */}
            <StudentNotificationBell />

            {/* Profile */}
            <NavLink
              to="/dashboard/profile"
              className="hidden items-center gap-3 rounded-xl border border-slate-200 bg-white px-2 py-1.5 sm:flex"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-600">
                TA
              </div>

              <div className="text-left">
                <p className="text-xs font-semibold text-slate-800">Student</p>

                <p className="text-[10px] text-slate-400">My Account</p>
              </div>
            </NavLink>
          </div>
        </header>

        {/* Page content */}
        <main className="min-h-[calc(100vh-5rem)]">
          <Outlet />
        </main>
      </div>

      {/* Floating Dashboard Actions */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-center gap-2 sm:bottom-7 sm:right-7">
        {/* Scroll to Top */}
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            })
          }
          aria-label="Scroll to top"
          title="Scroll to top"
          className="group flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-white/95 text-sky-600 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:bg-sky-500 hover:text-white hover:shadow-sky-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
        >
          <ArrowUp className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </button>

        {/* Go to Home */}
        <NavLink
          to="/"
          aria-label="Go to ScholarX home"
          title="Go to home"
          className="group flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-white/95 text-sky-600 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-sky-300 hover:bg-sky-500 hover:text-white hover:shadow-sky-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
        >
          <House className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
        </NavLink>
      </div>

      {/* Logout Confirmation Modal */}
{showLogoutModal && (
  <div
    className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm"
    onClick={() => setShowLogoutModal(false)}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white p-7 shadow-2xl shadow-slate-900/20 animate-in fade-in zoom-in-95 duration-200"
    >
      {/* Decorative Background */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-red-100/70 blur-3xl" />

      {/* Icon */}
      <div className="relative mb-6 flex justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 ring-8 ring-red-50/50">
          <LogOut className="h-7 w-7 text-red-500" />
        </div>
      </div>

      {/* Content */}
      <div className="relative text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Ready to leave?
        </h2>

        <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-500">
          Are you sure you want to log out of your ScholarX account?
          You'll need to sign in again to continue your scholarship journey.
        </p>
      </div>

      {/* Actions */}
      <div className="relative mt-8 flex flex-col-reverse gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setShowLogoutModal(false)}
          className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
        >
          No, Stay Here
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex-1 cursor-pointer rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-600 hover:shadow-red-300"
        >
          Yes, Log Out
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
};

export default DashboardLayout;
