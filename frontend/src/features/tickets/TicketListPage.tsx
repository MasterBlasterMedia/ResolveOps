import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Dialog,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import { Add, DownloadOutlined } from "@mui/icons-material";
import { api, download } from "../../services/api";
import { type Page, type Ticket, label, staff } from "../../types/domain";
import { useSession } from "../../hooks/useSession";
import { DataTable } from "../../components/DataTable";
import StatusChip from "../../components/StatusChip";
import { Loading, Failure } from "../../components/Feedback";
import TicketForm from "./TicketForm";
export default function TicketListPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get("page")) || 0);
  const setPage = (value: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(value));
    setParams(next);
  };
  const [creating, setCreating] = useState(false);
  const [exportError, setExportError] = useState("");
  const user = useSession();
  const navigate = useNavigate();
  const query = params.toString();
  const result = useQuery({
    queryKey: ["tickets", query, page],
    queryFn: () => api<Page<Ticket>>(`/tickets?${query}`),
  });
  const filter = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    setParams(next);
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <Typography variant="h4">Support tickets</Typography>
          <Typography
            className="page-subtitle"
            color="text.secondary"
            sx={{ fontSize: 14 }}
          >
            Track requests from first contact to a confirmed resolution.
          </Typography>
        </div>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<DownloadOutlined />}
            onClick={() =>
              void download(`/tickets/export?${query}`, "tickets.csv").catch(
                (e) => setExportError((e as Error).message),
              )
            }
          >
            Export
          </Button>
          {user.role !== "DEMO" && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setCreating(true)}
            >
              New ticket
            </Button>
          )}
        </Stack>
      </div>
      <div className="toolbar">
        <TextField
          label="Search tickets"
          size="small"
          value={params.get("search") ?? ""}
          onChange={(e) => filter("search", e.target.value)}
          sx={{ minWidth: 240 }}
        />
        <TextField
          label="Status"
          select
          size="small"
          value={params.get("status") ?? ""}
          onChange={(e) => filter("status", e.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All statuses</MenuItem>
          {[
            "OPEN",
            "ASSIGNED",
            "IN_PROGRESS",
            "PENDING",
            "RESOLVED",
            "CLOSED",
            "REOPENED",
          ].map((s) => (
            <MenuItem key={s} value={s}>
              {label(s)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Priority"
          select
          size="small"
          value={params.get("priority") ?? ""}
          onChange={(e) => filter("priority", e.target.value)}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">All priorities</MenuItem>
          {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((s) => (
            <MenuItem key={s} value={s}>
              {label(s)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Sort by"
          select
          size="small"
          value={params.get("sort") ?? "created"}
          onChange={(e) => filter("sort", e.target.value)}
          sx={{ minWidth: 145 }}
        >
          <MenuItem value="created">Newest first</MenuItem>
          <MenuItem value="deadline">SLA deadline</MenuItem>
          <MenuItem value="title">Title</MenuItem>
        </TextField>
        {staff(user.role) && (
          <FormControlLabel
            label="Assigned to me"
            control={
              <Checkbox
                checked={params.get("mine") === "true"}
                onChange={(e) => filter("mine", e.target.checked ? "true" : "")}
              />
            }
          />
        )}
      </div>
      {exportError && <Alert severity="error">{exportError}</Alert>}
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <Failure error={result.error} retry={() => void result.refetch()} />
      ) : (
        <DataTable
          rows={result.data.items}
          total={result.data.total}
          page={page}
          onPage={setPage}
          rowKey={(t) => t.id}
          onOpen={(t) => navigate(`/tickets/${t.id}`)}
          columns={[
            {
              key: "id",
              title: "Ticket",
              render: (t) => (
                <Typography
                  color="primary"
                  sx={{ fontSize: 12, fontWeight: 700 }}
                >
                  TKT-{String(t.id).padStart(4, "0")}
                </Typography>
              ),
            },
            {
              key: "title",
              title: "Subject",
              render: (t) => (
                <div>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {t.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 11 }}>
                    {t.category}
                    {t.escalated ? " · Escalated" : ""}
                  </Typography>
                </div>
              ),
            },
            {
              key: "priority",
              title: "Priority",
              render: (t) => <StatusChip value={t.priority} />,
            },
            {
              key: "status",
              title: "Status",
              render: (t) => <StatusChip value={t.status} />,
            },
            {
              key: "deadline",
              title: "Resolution due",
              render: (t) => (
                <Typography
                  color={
                    !["RESOLVED", "CLOSED"].includes(t.status) &&
                    Date.parse(t.resolutionDueAt) < Date.now()
                      ? "error"
                      : "text.secondary"
                  }
                  sx={{ fontSize: 12 }}
                >
                  {new Date(t.resolutionDueAt).toLocaleDateString()}
                </Typography>
              ),
            },
          ]}
        />
      )}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mt: 1 }}
      >
        CSV exports include the first 100 authorized matching records.
      </Typography>
      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="new-ticket-title"
      >
        <DialogTitle id="new-ticket-title">Create support ticket</DialogTitle>
        {creating && (
          <TicketForm
            onCancel={() => setCreating(false)}
            onSaved={(t) => {
              setCreating(false);
              navigate(`/tickets/${t.id}`);
            }}
          />
        )}
      </Dialog>
    </>
  );
}
