import { useState } from "react";
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  BillingPage,
  ReportsPage,
  SettingsPage,
} from "./pages/AdminPages";
import {
  CustomersPage,
  DashboardPage,
  SlipsPage,
} from "./pages/OperationsPages";
import {
  ReservationsPage,
  WaitlistPage,
} from "./pages/ReservationPages";
import {
  FuelPage,
  ServicePage,
} from "./pages/ServicePages";
import { AdvancedOperationsPage } from "./pages/AdvancedOperationsPage";
import { HelpPage } from "./pages/HelpPage";
import { useStore } from "./store";
import "./design.css";

const navigation = [
  {
    section: "Operate",
    links: [
      {
        to: "/",
        label:
          "Dashboard",
        icon: "⌂",
      },
      {
        to: "/slips",
        label: "Slips",
        icon: "▦",
      },
      {
        to: "/customers",
        label:
          "Boats & customers",
        icon: "◉",
      },
      {
        to: "/reservations",
        label:
          "Reservations",
        icon: "▣",
      },
      {
        to: "/waitlist",
        label:
          "Waitlist",
        icon: "≋",
      },
      {
        to: "/operations",
        label:
          "Operations control",
        icon: "⌘",
      },
    ],
  },
  {
    section:
      "Service & sales",
    links: [
      {
        to: "/service",
        label:
          "Work orders",
        icon: "◇",
      },
      {
        to: "/fuel",
        label:
          "Fuel sales",
        icon: "◒",
      },
      {
        to: "/billing",
        label:
          "Invoices",
        icon: "＄",
      },
    ],
  },
  {
    section: "Manage",
    links: [
      {
        to: "/reports",
        label: "Reports",
        icon: "⌁",
      },
      {
        to: "/settings",
        label:
          "Settings & audit",
        icon: "⚙",
      },
      {
        to: "/help",
        label:
          "Help & onboarding",
        icon: "?",
      },
    ],
  },
];

export default function Shell() {
  const {
    data,
    error,
    clearError,
  } = useStore();
  const [
    menuOpen,
    setMenuOpen,
  ] = useState(false);
  const location =
    useLocation();
  const active =
    navigation
      .flatMap(
        (group) =>
          group.links,
      )
      .find(
        (link) =>
          link.to ===
          location.pathname,
      );
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main"
      >
        Skip to main
        content
      </a>
      <aside
        className={`sidebar ${menuOpen ? "sidebar--open" : ""}`}
      >
        <div className="brand">
          <div
            className="brand__mark"
            aria-hidden="true"
          >
            <span>
              ≈
            </span>
          </div>
          <div>
            <strong>
              Slipway
            </strong>
            <small>
              Marina
              operations
            </small>
          </div>
          <button
            className="sidebar__close"
            onClick={() =>
              setMenuOpen(
                false,
              )
            }
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>
        <nav aria-label="Primary navigation">
          {navigation.map(
            (group) => (
              <div
                className="nav-group"
                key={
                  group.section
                }
              >
                <span className="nav-group__label">
                  {
                    group.section
                  }
                </span>
                {group.links.map(
                  (
                    link,
                  ) => (
                    <NavLink
                      key={
                        link.to
                      }
                      to={
                        link.to
                      }
                      end={
                        link.to ===
                        "/"
                      }
                      onClick={() =>
                        setMenuOpen(
                          false,
                        )
                      }
                    >
                      <span
                        className="nav-icon"
                        aria-hidden="true"
                      >
                        {
                          link.icon
                        }
                      </span>
                      {
                        link.label
                      }
                    </NavLink>
                  ),
                )}
              </div>
            ),
          )}
        </nav>
        <div className="sidebar__footer">
          <span className="online-dot" />
          <div>
            <strong>
              Local demo
            </strong>
            <small>
              Saved in
              this
              browser
            </small>
          </div>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="sidebar-scrim"
          onClick={() =>
            setMenuOpen(
              false,
            )
          }
          aria-label="Close navigation"
        />
      )}
      <div className="app-main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() =>
              setMenuOpen(
                true,
              )
            }
            aria-label="Open navigation"
          >
            ☰
          </button>
          <div>
            <span className="topbar__context">
              {active?.label ??
                "Slipway"}
            </span>
            <span className="topbar__date">
              {new Date().toLocaleDateString(
                "en-US",
                {
                  weekday:
                    "long",
                  month:
                    "long",
                  day: "numeric",
                },
              )}
            </span>
          </div>
          <div className="topbar__right">
            <span className="demo-pill">
              Fictional
              demo data
            </span>
            <div className="avatar avatar--small">
              HO
            </div>
          </div>
        </header>
        {error && (
          <div
            className="global-error"
            role="alert"
          >
            {error}
            <button
              onClick={
                clearError
              }
            >
              Dismiss
            </button>
          </div>
        )}
        <main id="main">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage />
              }
            />
            <Route
              path="/slips"
              element={
                <SlipsPage />
              }
            />
            <Route
              path="/customers"
              element={
                <CustomersPage />
              }
            />
            <Route
              path="/reservations"
              element={
                <ReservationsPage />
              }
            />
            <Route
              path="/waitlist"
              element={
                <WaitlistPage />
              }
            />
            <Route
              path="/operations"
              element={
                <AdvancedOperationsPage />
              }
            />
            <Route
              path="/service"
              element={
                <ServicePage />
              }
            />
            <Route
              path="/fuel"
              element={
                <FuelPage />
              }
            />
            <Route
              path="/billing"
              element={
                <BillingPage />
              }
            />
            <Route
              path="/reports"
              element={
                <ReportsPage />
              }
            />
            <Route
              path="/settings"
              element={
                <SettingsPage />
              }
            />
            <Route
              path="/help"
              element={
                <HelpPage />
              }
            />
            <Route
              path="*"
              element={
                <Navigate
                  to="/"
                  replace
                />
              }
            />
          </Routes>
        </main>
        <footer className="app-footer">
          <span>
            {
              data
                .settings
                .marinaName
            }
          </span>
          <span>
            Slipway v1.0
            · local-first
            demo
          </span>
        </footer>
      </div>
    </div>
  );
}
