import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
  Breadcrumbs,
  Alert,
} from "@mui/material";
import {
  DashboardOutlined,
  ConfirmationNumberOutlined,
  DevicesOutlined,
  WarningAmberOutlined,
  MenuBookOutlined,
  BarChartOutlined,
  PeopleOutlined,
  AccountTreeOutlined,
  TimerOutlined,
  HistoryOutlined,
  InfoOutlined,
  Menu as MenuIcon,
  DarkModeOutlined,
  LightModeOutlined,
  NotificationsNoneOutlined,
  SearchOutlined,
  ChevronLeft,
  LogoutOutlined,
} from "@mui/icons-material";
import { useSession } from "../hooks/useSession";
import { api, refreshCsrf, send } from "../services/api";
import { manager, staff, type DataRecord } from "../types/domain";
import styles from "./Shell.module.scss";
export default function Shell({
  children,
  dark,
  toggleTheme,
}: {
  children: ReactNode;
  dark: boolean;
  toggleTheme: () => void;
}) {
  const user = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const cache = useQueryClient();
  const mobile = useMediaQuery("(max-width:900px)");
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<DataRecord[]>("/notifications"),
    refetchInterval: 30000,
  });
  const logout = useMutation({
    mutationFn: async () => {
      await send("/auth/logout", "POST");
      await refreshCsrf();
    },
    onSuccess: () => {
      cache.clear();
      navigate("/");
      window.location.reload();
    },
  });
  const items = [
    { path: "/", title: "Overview", icon: <DashboardOutlined /> },
    {
      path: "/tickets",
      title: "Support tickets",
      icon: <ConfirmationNumberOutlined />,
    },
    {
      path: "/incidents",
      title: "Incidents",
      icon: <WarningAmberOutlined />,
      allowed: staff(user.role) || user.role === "DEMO",
    },
    { path: "/assets", title: "IT assets", icon: <DevicesOutlined /> },
    { path: "/knowledge", title: "Knowledge base", icon: <MenuBookOutlined /> },
    {
      path: "/reports",
      title: "Reports & analytics",
      icon: <BarChartOutlined />,
      allowed: manager(user.role) || user.role === "DEMO",
    },
    {
      path: "/employees",
      title: "Employees",
      icon: <PeopleOutlined />,
      allowed: manager(user.role) || user.role === "DEMO",
    },
    {
      path: "/departments",
      title: "Departments",
      icon: <AccountTreeOutlined />,
    },
    { path: "/sla", title: "SLA policies", icon: <TimerOutlined /> },
    {
      path: "/audit",
      title: "Audit log",
      icon: <HistoryOutlined />,
      allowed: manager(user.role),
    },
    { path: "/about", title: "About this project", icon: <InfoOutlined /> },
  ].filter((x) => x.allowed !== false);
  const current =
    items.find((x) =>
      x.path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(x.path),
    )?.title ?? "Workspace";
  const width = collapsed && !mobile ? 80 : 248;
  const navigation = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className={styles.brand}>
        <span className={styles.mark}>R</span>
        {width > 80 && "ResolveOps"}
      </div>
      {width > 80 && (
        <>
          <div className={styles.workspace}>
            <Typography sx={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>
              Service workspace
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#9caec7", mt: 0.5 }}>
              MasterBlasterMedia
            </Typography>
          </div>
          <div className={styles.navLabel}>WORKSPACE</div>
        </>
      )}
      <List component="nav" aria-label="Main navigation" sx={{ px: 1.5 }}>
        {items.map((item) => (
          <ListItemButton
            component={Link}
            to={item.path}
            key={item.path}
            selected={
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path)
            }
            onClick={() => setOpen(false)}
            aria-label={item.title}
            sx={{
              borderRadius: 2,
              mb: 0.7,
              py: 1.1,
              color: "#b7c5da",
              "&.Mui-selected": { color: "#fff", background: "#25466e" },
              "&:hover": { background: "#1b2e49" },
            }}
          >
            <ListItemIcon
              sx={{ minWidth: 38, color: "inherit", "& svg": { fontSize: 21 } }}
            >
              {item.icon}
            </ListItemIcon>
            {width > 80 && (
              <ListItemText
                primary={item.title}
                slotProps={{
                  primary: { sx: { fontSize: 13, fontWeight: 500 } },
                }}
              />
            )}
          </ListItemButton>
        ))}
      </List>
      <div className={styles.footer}>
        {width > 80 && (
          <>
            <Chip
              label="PORTFOLIO PROJECT"
              size="small"
              sx={{
                fontSize: 9,
                letterSpacing: 1,
                color: "#adc8ff",
                background: "#223957",
                mb: 1,
              }}
            />
            <div>Built to resolve. Designed to scale.</div>
          </>
        )}
      </div>
    </Box>
  );
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Drawer
        variant={mobile ? "temporary" : "permanent"}
        open={mobile ? open : true}
        onClose={() => setOpen(false)}
        sx={{ width: mobile ? 0 : width, flexShrink: 0 }}
        slotProps={{
          paper: {
            className: styles.sidebar,
            sx: {
              width,
              transition: "width .15s",
              bgcolor: "#101e35",
              color: "#9caec7",
            },
          },
        }}
      >
        {navigation}
      </Drawer>
      <div className={styles.main}>
        <Box className={styles.topbar} sx={{ bgcolor: "background.paper" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <IconButton
              aria-label={mobile ? "Open navigation" : "Toggle navigation"}
              onClick={() =>
                mobile ? setOpen(true) : setCollapsed(!collapsed)
              }
            >
              {mobile ? (
                <MenuIcon />
              ) : (
                <ChevronLeft
                  sx={{ transform: collapsed ? "rotate(180deg)" : undefined }}
                />
              )}
            </IconButton>
            <Breadcrumbs
              sx={{ display: { xs: "none", sm: "block" }, fontSize: 12 }}
            >
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                Workspace
              </Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                {current}
              </Typography>
            </Breadcrumbs>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                navigate("/tickets?search=" + encodeURIComponent(search));
              }}
              sx={{ display: { xs: "none", md: "block" } }}
            >
              <TextField
                placeholder="Search tickets…"
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  htmlInput: { "aria-label": "Global ticket search" },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchOutlined fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
            <IconButton aria-label="Toggle color theme" onClick={toggleTheme}>
              {dark ? <LightModeOutlined /> : <DarkModeOutlined />}
            </IconButton>
            <IconButton
              aria-label="Notifications"
              onClick={() => setNotificationsOpen(true)}
            >
              <Badge
                color="primary"
                variant="dot"
                invisible={!notifications.data?.some((n) => !n.read_at)}
              >
                <NotificationsNoneOutlined />
              </Badge>
            </IconButton>
            <IconButton
              aria-label="Account menu"
              onClick={(e) => setAnchor(e.currentTarget)}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  fontSize: 13,
                  bgcolor: "#dfe9ff",
                  color: "#245ce0",
                }}
              >
                {user.displayName
                  .split(" ")
                  .map((x) => x[0])
                  .slice(0, 2)
                  .join("")}
              </Avatar>
            </IconButton>
          </Box>
        </Box>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
          <MenuItem disabled>{user.displayName}</MenuItem>
          <MenuItem onClick={() => logout.mutate()}>
            <LogoutOutlined sx={{ mr: 1 }} />
            Sign out
          </MenuItem>
        </Menu>
        <main id="main-content" className={styles.content}>
          {user.role === "DEMO" && (
            <Alert
              icon={<InfoOutlined fontSize="small" />}
              severity="info"
              sx={{
                mb: 3,
                py: 0,
                bgcolor: dark ? "#203953" : "#edf4ff",
                "& .MuiAlert-message": { fontSize: 12 },
              }}
            >
              Demo workspace · Synthetic data · Read-only access{" "}
              <Link to="/about" style={{ marginLeft: 8 }}>
                Explore the engineering
              </Link>
            </Alert>
          )}
          {logout.error && (
            <Alert severity="error">{logout.error.message}</Alert>
          )}
          {notificationError && (
            <Alert severity="error" onClose={() => setNotificationError("")}>
              {notificationError}
            </Alert>
          )}
          {children}
          <Box
            sx={{
              mt: 5,
              pt: 2,
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              justifyContent: "space-between",
              fontSize: 11,
              color: "text.secondary",
            }}
          >
            <span>ResolveOps · Enterprise service management</span>
            <Link to="/about">Project documentation ↗</Link>
          </Box>
        </main>
      </div>
      <Drawer
        anchor="right"
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      >
        <Box sx={{ width: { xs: 320, sm: 390 }, p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notifications
          </Typography>
          {notifications.error && (
            <Alert severity="error">{notifications.error.message}</Alert>
          )}
          {notifications.data?.length === 0 && (
            <Typography>No notifications yet.</Typography>
          )}
          {notifications.data?.map((n) => (
            <Box
              key={String(n.id)}
              sx={{ py: 2, borderBottom: "1px solid", borderColor: "divider" }}
            >
              <Typography sx={{ fontWeight: 700, fontSize: 14 }}>
                {String(n.title)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                {String(n.message)}
              </Typography>
              <Button
                onClick={async () => {
                  navigate(String(n.link));
                  setNotificationsOpen(false);
                  if (user.role !== "DEMO") {
                    try {
                      await send("/notifications/" + n.id + "/read", "POST");
                      await cache.invalidateQueries({
                        queryKey: ["notifications"],
                      });
                    } catch (error) {
                      setNotificationError((error as Error).message);
                    }
                  }
                }}
              >
                Open
              </Button>
            </Box>
          ))}
        </Box>
      </Drawer>
    </div>
  );
}
