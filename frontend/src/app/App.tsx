import { lazy, Suspense, useMemo, useState, useEffect } from "react";
import {
  CssBaseline,
  ThemeProvider,
  createTheme,
  Container,
} from "@mui/material";
import { Navigate, Route, Routes } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, SESSION_EXPIRED } from "../services/api";
import type { SessionUser } from "../types/domain";
import { SessionContext } from "../hooks/useSession";
import { Loading, Failure } from "../components/Feedback";
import Shell from "../layouts/Shell";
import LoginPage from "../features/authentication/LoginPage";
const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const TicketListPage = lazy(() => import("../features/tickets/TicketListPage"));
const TicketDetailPage = lazy(
  () => import("../features/tickets/TicketDetailPage"),
);
const ResourcePage = lazy(() => import("../features/resources/ResourcePage"));
const KnowledgePage = lazy(() => import("../features/knowledge/KnowledgePage"));
const AboutPage = lazy(() => import("../features/about/AboutPage"));
export default function App() {
  const cache = useQueryClient();
  useEffect(() => {
    const expire = () => {
      // Clear private cached records before showing another account's sign-in screen.
      cache.removeQueries({
        predicate: (query) => query.queryKey[0] !== "session",
      });
      cache.setQueryData(["session"], null);
    };
    window.addEventListener(SESSION_EXPIRED, expire);
    return () => window.removeEventListener(SESSION_EXPIRED, expire);
  }, [cache]);
  const [dark, setDark] = useState(
    () => localStorage.getItem("resolveops-theme") === "dark",
  );
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: dark ? "dark" : "light",
          primary: { main: dark ? "#78a5ff" : "#245ce0" },
          info: { main: dark ? "#4fc3f7" : "#006da8" },
          warning: { main: dark ? "#ffb74d" : "#a84b00" },
          background: {
            default: dark ? "#111b2b" : "#f5f7fb",
            paper: dark ? "#19263a" : "#ffffff",
          },
          text: {
            primary: dark ? "#eef3fc" : "#17263e",
            secondary: dark ? "#adbbd0" : "#5c6b80",
          },
        },
        typography: {
          fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
          h4: { fontWeight: 750, fontSize: "1.8rem", letterSpacing: "-.7px" },
          h5: { fontWeight: 700 },
          h6: { fontSize: "1.05rem", fontWeight: 700 },
          button: { textTransform: "none", fontWeight: 650 },
        },
        shape: { borderRadius: 12 },
        components: {
          MuiTypography: {
            defaultProps: { variantMapping: { h4: "h1", h5: "h2", h6: "h2" } },
          },
          MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: { root: { transition: "box-shadow 150ms ease" } },
          },
          MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
          MuiTableCell: {
            styleOverrides: {
              head: {
                fontWeight: 700,
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: ".7px",
                color: dark ? "#adbbd0" : "#69778b",
              },
              body: { fontSize: 13 },
            },
          },
          MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 8 } } },
        },
      }),
    [dark],
  );
  const session = useQuery({
    queryKey: ["session"],
    queryFn: () => api<SessionUser>("/auth/me"),
    retry: false,
  });
  const toggle = () =>
    setDark((value) => {
      localStorage.setItem("resolveops-theme", value ? "light" : "dark");
      return !value;
    });
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {session.isPending ? (
        <Container sx={{ py: 8 }}>
          <Loading />
        </Container>
      ) : session.error &&
        !(
          session.error instanceof ApiError &&
          [401, 403].includes(session.error.status)
        ) ? (
        <Container sx={{ py: 8 }}>
          <Failure error={session.error} retry={() => void session.refetch()} />
        </Container>
      ) : !session.data ? (
        <LoginPage />
      ) : (
        <SessionContext.Provider value={session.data}>
          <Shell dark={dark} toggleTheme={toggle}>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/tickets" element={<TicketListPage />} />
                <Route path="/tickets/:id" element={<TicketDetailPage />} />
                <Route
                  path="/assets"
                  element={<ResourcePage kind="assets" />}
                />
                <Route
                  path="/incidents"
                  element={<ResourcePage kind="incidents" />}
                />
                <Route
                  path="/employees"
                  element={<ResourcePage kind="users" />}
                />
                <Route
                  path="/departments"
                  element={<ResourcePage kind="departments" />}
                />
                <Route
                  path="/sla"
                  element={<ResourcePage kind="sla-policies" />}
                />
                <Route
                  path="/audit"
                  element={<ResourcePage kind="audit-events" />}
                />
                <Route path="/knowledge" element={<KnowledgePage />} />
                <Route path="/reports" element={<DashboardPage report />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Shell>
        </SessionContext.Provider>
      )}
    </ThemeProvider>
  );
}
