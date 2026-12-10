import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Add, DownloadOutlined } from "@mui/icons-material";
import { api, download, send } from "../../services/api";
import { type DataRecord, type Page, label } from "../../types/domain";
import { useSession } from "../../hooks/useSession";
import { DataTable } from "../../components/DataTable";
import { Loading, Failure } from "../../components/Feedback";
import StatusChip from "../../components/StatusChip";
import { resources } from "./resourceDefinitions";
import ResourceForm from "./ResourceForm";
export default function ResourcePage({ kind }: { kind: string }) {
  return <ResourceContent key={kind} kind={kind} />;
}
function ResourceContent({ kind }: { kind: string }) {
  const definition = resources[kind];
  const actor = useSession();
  const cache = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<DataRecord>();
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [token, setToken] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [actionError, setActionError] = useState("");
  const allowed =
    !definition.readRoles || definition.readRoles.includes(actor.role);
  const write = definition.writeRoles.includes(actor.role);
  const result = useQuery({
    queryKey: [kind, page, search],
    queryFn: async () => {
      const data = await api<Page<DataRecord> | DataRecord[]>(
        `/${kind}?page=${page}&search=${encodeURIComponent(search)}`,
      );
      return Array.isArray(data)
        ? {
            items: data.slice(page * 20, page * 20 + 20),
            total: data.length,
            page,
            size: 20,
          }
        : data;
    },
    enabled: allowed,
  });
  const detail = useQuery({
    queryKey: [kind, "history", selected?.id],
    queryFn: () =>
      api<
        | DataRecord[]
        | {
            events: DataRecord[];
            tickets: DataRecord[];
          }
      >(
        `/${kind}/${selected?.id}/${kind === "incidents" ? "timeline" : "history"}`,
      ),
    enabled: !!selected && ["assets", "incidents"].includes(kind),
  });
  const action = useMutation({
    mutationFn: async () => {
      if (kind === "incidents")
        await send(`/incidents/${selected?.id}/escalate`, "POST", {
          version: selected?.version,
        });
      else if (kind === "users") {
        const response = await send<{
          token: string;
        }>(`/auth/password-reset/issue/${selected?.id}`, "POST");
        setToken(response.token);
      }
    },
    onSuccess: async () => {
      setConfirm(false);
      if (kind === "incidents") setSelected(undefined);
      await cache.invalidateQueries({ queryKey: [kind] });
    },
  });
  if (!allowed)
    return (
      <Alert severity="warning">Your role cannot access this section.</Alert>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <Typography variant="h4">{definition.title}</Typography>
          <Typography
            className="page-subtitle"
            color="text.secondary"
            sx={{ fontSize: 14 }}
          >
            {definition.description}
          </Typography>
        </div>
        <Stack direction="row" spacing={1}>
          {kind === "assets" && (
            <Button
              variant="outlined"
              startIcon={<DownloadOutlined />}
              onClick={() =>
                void download(
                  "/assets/export?search=" + encodeURIComponent(search),
                  "assets.csv",
                ).catch((e) => setActionError((e as Error).message))
              }
            >
              Export
            </Button>
          )}
          {write && !["sla-policies", "audit-events"].includes(kind) && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setCreating(true)}
            >
              New {definition.singular}
            </Button>
          )}
        </Stack>
      </div>
      {["assets", "incidents"].includes(kind) && (
        <div className="toolbar">
          <TextField
            size="small"
            label={`Search ${definition.title.toLowerCase()}`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
      )}
      {actionError && <Alert severity="error">{actionError}</Alert>}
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
          rowKey={(r) => String(r[definition.idKey ?? "id"])}
          onOpen={(r) => {
            setSelected(r);
            setToken("");
            setActionError("");
          }}
          columns={definition.columns.map((c) => ({
            key: c.key,
            title: c.title,
            render: (r: DataRecord) =>
              c.status ? (
                <StatusChip value={r[c.key]} />
              ) : typeof r[c.key] === "boolean" ? (
                r[c.key] ? (
                  "Yes"
                ) : (
                  "No"
                )
              ) : (
                String(r[c.key] ?? "—")
              ),
          }))}
        />
      )}
      <Dialog
        open={creating || editing}
        onClose={() => {
          setCreating(false);
          setEditing(false);
        }}
        maxWidth="sm"
        fullWidth
        aria-labelledby="resource-edit-title"
      >
        <DialogTitle id="resource-edit-title">
          {creating ? "Create" : "Edit"} {definition.singular}
        </DialogTitle>
        {(creating || editing) && (
          <ResourceForm
            kind={kind}
            definition={definition}
            record={editing ? selected : undefined}
            onClose={() => {
              setCreating(false);
              setEditing(false);
              setSelected(undefined);
            }}
          />
        )}
      </Dialog>
      <Dialog
        open={!!selected && !editing}
        onClose={() => setSelected(undefined)}
        maxWidth="md"
        fullWidth
        aria-labelledby="resource-detail-title"
      >
        <DialogTitle id="resource-detail-title">
          {label(definition.singular)} details
        </DialogTitle>
        <DialogContent>
          {selected && (
            <Box className="form-grid">
              {Object.entries(selected)
                .filter(([key]) => !["version", "id"].includes(key))
                .map(([key, value]) => (
                  <Box
                    key={key}
                    className={
                      [
                        "description",
                        "resolution",
                        "root_cause",
                        "review",
                        "detail",
                      ].includes(key)
                        ? "form-wide"
                        : undefined
                    }
                  >
                    <Typography
                      color="text.secondary"
                      sx={{ fontSize: 11, fontWeight: 700 }}
                    >
                      {label(key)}
                    </Typography>
                    <Typography className="prose" sx={{ fontSize: 13 }}>
                      {String(value ?? "—")}
                    </Typography>
                  </Box>
                ))}
            </Box>
          )}
          {kind === "incidents" && write && (
            <Box
              component="form"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const ticket = await api<{ version: number }>(
                    `/tickets/${Number(ticketId)}`,
                  );
                  await send(`/incidents/${selected?.id}/tickets`, "POST", {
                    ticketId: Number(ticketId),
                    ticketVersion: ticket.version,
                  });
                  await detail.refetch();
                  setTicketId("");
                } catch (error) {
                  setActionError((error as Error).message);
                }
              }}
              sx={{ mt: 3 }}
            >
              <Typography variant="h6" gutterBottom>
                Link a related ticket
              </Typography>
              <Stack direction="row" spacing={1}>
                <TextField
                  label="Ticket ID"
                  size="small"
                  type="number"
                  required
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                />
                <Button type="submit">Link ticket</Button>
              </Stack>
            </Box>
          )}
          {detail.data && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                History & related records
              </Typography>
              {(Array.isArray(detail.data)
                ? detail.data
                : detail.data.events
              ).map((e, i) => (
                <Typography key={i} sx={{ fontSize: 12, py: 1 }}>
                  {String(e.action)} · {String(e.detail)}
                </Typography>
              ))}
              {!Array.isArray(detail.data) &&
                detail.data.tickets.map((t) => (
                  <Typography key={String(t.id)} sx={{ fontSize: 13 }}>
                    TKT-{String(t.id)} · {String(t.title)}
                  </Typography>
                ))}
            </Box>
          )}
          {detail.isError && (
            <Failure error={detail.error} retry={() => void detail.refetch()} />
          )}
          {token && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Single-use recovery token (15 minutes):{" "}
              <Box
                component="code"
                sx={{ display: "block", overflowWrap: "anywhere", my: 1 }}
              >
                {token}
              </Box>
              Share only with the verified account owner. It will not be shown
              again after closing.
            </Alert>
          )}
          {(action.error || actionError) && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {action.error?.message ?? actionError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(undefined)}>Close</Button>
          {write &&
            kind === "incidents" &&
            selected?.status !== "RESOLVED" &&
            !selected?.escalated && (
              <Button color="warning" onClick={() => setConfirm(true)}>
                Escalate incident
              </Button>
            )}
          {write && kind === "users" && (
            <Button onClick={() => setConfirm(true)}>
              Issue recovery token
            </Button>
          )}
          {write && (
            <Button variant="contained" onClick={() => setEditing(true)}>
              Edit {definition.singular}
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        aria-labelledby="resource-confirm-title"
      >
        <DialogTitle id="resource-confirm-title">
          {kind === "users"
            ? "Issue a recovery token?"
            : "Escalate this incident?"}
        </DialogTitle>
        <DialogContent>
          {kind === "users"
            ? "Verify the employee’s identity before issuing a single-use token. Existing unused tokens will be invalidated."
            : "The incident becomes critical and managers receive a notification."}
          {action.error && (
            <Alert severity="error">{action.error.message}</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={action.isPending}
            onClick={() => action.mutate()}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
