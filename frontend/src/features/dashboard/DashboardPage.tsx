import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import {
  ArrowForward,
  DownloadOutlined,
  ConfirmationNumberOutlined,
  TaskAltOutlined,
  TimerOutlined,
  WarningAmberOutlined,
  DevicesOutlined,
  PersonOutlined,
  SpeedOutlined,
  CalendarTodayOutlined,
} from "@mui/icons-material";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { api, download } from "../../services/api";
import { type DashboardData, label } from "../../types/domain";
import { Loading, Failure, Empty } from "../../components/Feedback";
export default function DashboardPage({
  report = false,
}: {
  report?: boolean;
}) {
  const theme = useTheme();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(today);
  const [exportError, setExportError] = useState("");
  const data = useQuery({
    queryKey: ["dashboard", report, from, to],
    queryFn: () =>
      api<DashboardData>(
        report ? `/reports?from=${from}&to=${to}` : "/dashboard",
      ),
    enabled: !report || (!!from && !!to),
  });
  const cards = [
    {
      key: "open_tickets",
      title: "Open tickets",
      icon: <ConfirmationNumberOutlined />,
      color: "#376ae6",
      note: "Awaiting resolution",
    },
    {
      key: "assigned_to_me",
      title: "Assigned to me",
      icon: <PersonOutlined />,
      color: "#8460c5",
      note: "Your active workload",
    },
    {
      key: "critical_incidents",
      title: "Critical incidents",
      icon: <WarningAmberOutlined />,
      color: "#d27336",
      note: "Require immediate attention",
    },
    {
      key: "resolved_today",
      title: "Resolved today",
      icon: <TaskAltOutlined />,
      color: "#289c82",
      note: "Confirmed resolutions · UTC",
    },
    {
      key: "average_resolution_hours",
      title: "Avg. resolution",
      icon: <TimerOutlined />,
      color: "#376ae6",
      unit: "h",
      note: "Across resolved tickets",
    },
    {
      key: "sla_compliance",
      title: "SLA compliance",
      icon: <SpeedOutlined />,
      color: "#289c82",
      unit: "%",
      note: "Resolved within target",
    },
    {
      key: "active_assets",
      title: "Active IT assets",
      icon: <DevicesOutlined />,
      color: "#8460c5",
      note: "Current inventory",
    },
    {
      key: "range",
      title: "Reporting window",
      icon: <CalendarTodayOutlined />,
      color: "#7186a3",
      note: report ? "Selected date range" : "Today plus previous 30 days",
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <Typography variant="h4">
            {report ? "Reports & analytics" : "Operations overview"}
          </Typography>
          <Typography
            className="page-subtitle"
            color="text.secondary"
            sx={{ fontSize: 14 }}
          >
            {report
              ? "Turn service activity into actionable insight."
              : "A clear view of your service desk. Every issue, every team, one workspace."}
          </Typography>
        </div>
        <Stack direction="row" spacing={1}>
          {report ? (
            <Button
              variant="outlined"
              startIcon={<DownloadOutlined />}
              onClick={() =>
                void download(
                  `/reports/export?from=${from}&to=${to}`,
                  "resolveops-report.csv",
                ).catch((e) => setExportError((e as Error).message))
              }
            >
              Export report
            </Button>
          ) : (
            <Button
              component={Link}
              to="/tickets"
              variant="contained"
              endIcon={<ArrowForward />}
            >
              View tickets
            </Button>
          )}
        </Stack>
      </div>
      {report && (
        <div className="toolbar">
          <TextField
            label="From date"
            type="date"
            size="small"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To date"
            type="date"
            size="small"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Chip label="UTC reporting dates" size="small" />
        </div>
      )}
      {exportError && <Alert severity="error">{exportError}</Alert>}
      <Typography color="text.secondary" sx={{ fontSize: 12, mb: 2 }}>
        {report
          ? "Ticket cards and charts use the selected creation-date cohort. Asset totals and critical incidents are current snapshots."
          : "Operational cards include all authorized tickets. Charts show tickets created in the displayed window."}
      </Typography>
      {data.isPending ? (
        <Loading />
      ) : data.error ? (
        <Failure error={data.error} retry={() => void data.refetch()} />
      ) : (
        <>
          <div className="metric-grid">
            {cards.map((card) => (
              <Paper
                variant="outlined"
                key={card.key}
                sx={{ p: 2.4, borderColor: "divider" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Typography
                    color="text.secondary"
                    sx={{ fontSize: 12, fontWeight: 600 }}
                  >
                    {card.title}
                  </Typography>
                  <Box
                    sx={{
                      color: card.color,
                      bgcolor: card.color + "16",
                      width: 32,
                      height: 32,
                      borderRadius: 2,
                      display: "grid",
                      placeItems: "center",
                      "& svg": { fontSize: 18 },
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
                <Typography
                  sx={{ fontSize: 30, fontWeight: 750, letterSpacing: -1 }}
                >
                  {card.key === "range"
                    ? `${Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1} days`
                    : data.data.metrics[card.key] === null
                      ? "—"
                      : `${Number(data.data.metrics[card.key] ?? 0).toLocaleString()}${card.unit ?? ""}`}
                </Typography>
                <Typography
                  color="text.secondary"
                  sx={{ fontSize: 11, mt: 0.8 }}
                >
                  {card.note}
                </Typography>
              </Paper>
            ))}
          </div>
          <div className="chart-grid">
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}
              >
                <div>
                  <Typography variant="h6">Ticket activity</Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                    Created and resolved tickets, grouped by creation date
                  </Typography>
                </div>
                <Chip label="Daily volume" size="small" variant="outlined" />
              </Box>
              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.data.volume}
                    margin={{ left: -22, right: 8 }}
                  >
                    <defs>
                      <linearGradient
                        id="volumeFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#4a7aec"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor="#4a7aec"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="4 5"
                      vertical={false}
                      opacity={0.2}
                    />
                    <XAxis
                      dataKey="name"
                      tickFormatter={(v) => String(v).slice(5)}
                      tick={{
                        fontSize: 10,
                        fill: theme.palette.text.secondary,
                      }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={35}
                    />
                    <YAxis
                      tick={{
                        fontSize: 10,
                        fill: theme.palette.text.secondary,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Area
                      name="Created"
                      type="monotone"
                      dataKey="value"
                      stroke="#4a7aec"
                      strokeWidth={2.5}
                      fill="url(#volumeFill)"
                    />
                    <Area
                      name="Resolved"
                      type="monotone"
                      dataKey="resolved"
                      stroke="#27a997"
                      fill="transparent"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
              <Stack
                direction="row"
                spacing={3}
                sx={{ justifyContent: "center", mt: 1, fontSize: 11 }}
              >
                <span style={{ color: theme.palette.primary.main }}>
                  ● Created tickets
                </span>
                <span
                  style={{
                    color:
                      theme.palette.mode === "dark" ? "#60caba" : "#187969",
                  }}
                >
                  ● Resolved tickets
                </span>
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6">Tickets by priority</Typography>
              <Typography color="text.secondary" sx={{ fontSize: 12, mb: 3 }}>
                Workload distribution
              </Typography>
              {data.data.priorities.map((p) => {
                const total = data.data.priorities.reduce(
                  (sum, row) => sum + row.value,
                  0,
                );
                const color =
                  p.name === "CRITICAL"
                    ? "#d96164"
                    : p.name === "HIGH"
                      ? "#d99b3c"
                      : p.name === "MEDIUM"
                        ? "#4c80ed"
                        : "#8ba5ca";
                return (
                  <Box key={p.name} sx={{ mb: 3 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        mb: 1,
                      }}
                    >
                      <span>{label(p.name)}</span>
                      <strong>{p.value}</strong>
                    </Box>
                    <Box
                      sx={{
                        height: 7,
                        bgcolor: "action.hover",
                        borderRadius: 2,
                      }}
                    >
                      <Box
                        sx={{
                          height: "100%",
                          width: `${(100 * p.value) / Math.max(total, 1)}%`,
                          bgcolor: color,
                          borderRadius: 2,
                        }}
                      />
                    </Box>
                  </Box>
                );
              })}
              <Typography color="text.secondary" sx={{ fontSize: 11 }}>
                Calculated from authorized ticket records.
              </Typography>
            </Paper>
          </div>
          <div className="chart-grid">
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Tickets by department
              </Typography>
              <Box sx={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.data.departments}
                    layout="vertical"
                    margin={{ left: 0, right: 15 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fontSize: 11,
                        fill: theme.palette.text.secondary,
                      }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="value"
                      name="Tickets"
                      fill="#5685e8"
                      radius={[0, 4, 4, 0]}
                      barSize={12}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Paper>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Recent activity
              </Typography>
              {data.data.activity.length === 0 ? (
                <Empty>No activity yet.</Empty>
              ) : (
                data.data.activity.map((entry, index) => (
                  <Box
                    key={String(entry.id)}
                    sx={{
                      display: "flex",
                      gap: 1.5,
                      py: 1.4,
                      borderBottom: index < 5 ? "1px solid" : "none",
                      borderColor: "divider",
                    }}
                  >
                    <Box
                      sx={{
                        width: 7,
                        height: 7,
                        bgcolor: "#5083ef",
                        borderRadius: "50%",
                        mt: 1,
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 650 }}>
                        {label(entry.action)} ·{" "}
                        <Link to={"/tickets/" + entry.resource_id}>
                          TKT-{String(entry.resource_id).padStart(4, "0")}
                        </Link>
                      </Typography>
                      <Typography
                        color="text.secondary"
                        noWrap
                        sx={{ fontSize: 11 }}
                      >
                        {String(entry.detail)}
                      </Typography>
                      <Typography
                        color="text.secondary"
                        sx={{ fontSize: 10, mt: 0.4 }}
                      >
                        {new Date(String(entry.created_at)).toLocaleString()}
                      </Typography>
                    </Box>
                  </Box>
                ))
              )}
            </Paper>
          </div>
          <Paper variant="outlined" sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Technician workload
            </Typography>
            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
              {data.data.workload.map((row) => (
                <Chip
                  key={row.name}
                  label={`${row.name} · ${row.value} active`}
                  variant="outlined"
                />
              ))}
            </Stack>
            {data.data.workload.length === 0 && (
              <Empty>No assigned tickets in this period.</Empty>
            )}
          </Paper>
          {report && (
            <div className="chart-grid">
              {(["incidents", "assets", "asset_lifecycle"] as const).map(
                (section) => (
                  <Paper key={section} variant="outlined" sx={{ p: 3 }}>
                    <Typography variant="h6" gutterBottom>
                      {label(section)}
                    </Typography>
                    {data.data[section]?.map((row) => (
                      <Box
                        key={row.name}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          py: 1,
                        }}
                      >
                        <Typography sx={{ fontSize: 13 }}>
                          {label(row.name)}
                          {section === "asset_lifecycle" && (
                            <Typography
                              component="span"
                              sx={{
                                display: "block",
                                fontSize: 12,
                                color: "text.secondary",
                              }}
                            >
                              {row.expired_warranties ?? 0} expired warranties ·{" "}
                              {row.average_age_days ?? 0} days average age
                            </Typography>
                          )}
                        </Typography>
                        <strong>{row.value}</strong>
                      </Box>
                    ))}
                  </Paper>
                ),
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
