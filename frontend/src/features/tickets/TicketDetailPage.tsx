import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { api, send } from "../../services/api";
import { type Ticket, type DataRecord, staff } from "../../types/domain";
import { useSession } from "../../hooks/useSession";
import { Loading, Failure } from "../../components/Feedback";
import StatusChip from "../../components/StatusChip";
import TicketForm from "./TicketForm";
interface Comment {
  id: number;
  author: string;
  body: string;
  internal: boolean;
  createdAt: string;
}
export default function TicketDetailPage() {
  const id = Number(useParams().id);
  const actor = useSession();
  const cache = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const result = useQuery({
    queryKey: ["ticket", id],
    queryFn: () => api<Ticket>(`/tickets/${id}`),
  });
  const comments = useQuery({
    queryKey: ["comments", id],
    queryFn: () => api<Comment[]>(`/tickets/${id}/comments`),
  });
  const history = useQuery({
    queryKey: ["history", id],
    queryFn: () => api<DataRecord[]>(`/tickets/${id}/history`),
  });
  const refresh = async () => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["ticket", id] }),
      cache.invalidateQueries({ queryKey: ["comments", id] }),
      cache.invalidateQueries({ queryKey: ["history", id] }),
      cache.invalidateQueries({ queryKey: ["tickets"] }),
    ]);
  };
  const comment = useMutation({
    mutationFn: () =>
      send(`/tickets/${id}/comments`, "POST", { body, internal }),
    onSuccess: async () => {
      setBody("");
      await refresh();
    },
  });
  const escalate = useMutation({
    mutationFn: () =>
      send(`/tickets/${id}/escalate`, "POST", {
        version: result.data?.version,
      }),
    onSuccess: async () => {
      setEscalating(false);
      await refresh();
    },
  });
  if (result.isPending) return <Loading />;
  if (result.error)
    return <Failure error={result.error} retry={() => void result.refetch()} />;
  const ticket = result.data;
  const remaining = Math.round(
    (Date.parse(ticket.resolutionDueAt) - now) / 60000,
  );
  return (
    <>
      <Button component={Link} to="/tickets" sx={{ mb: 2 }}>
        ← Back to tickets
      </Button>
      <div className="page-heading">
        <div>
          <Typography
            color="primary"
            sx={{ fontSize: 12, fontWeight: 700, mb: 1 }}
          >
            TKT-{String(id).padStart(4, "0")}
          </Typography>
          <Typography variant="h4">{ticket.title}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <StatusChip value={ticket.status} />
            <StatusChip value={ticket.priority} />
            {ticket.escalated && <StatusChip value="ESCALATED" />}
          </Stack>
        </div>
        {actor.role !== "DEMO" && (
          <Stack direction="row" spacing={1}>
            {staff(actor.role) &&
              !ticket.escalated &&
              !["RESOLVED", "CLOSED"].includes(ticket.status) && (
                <Button
                  color="warning"
                  variant="outlined"
                  onClick={() => setEscalating(true)}
                >
                  Escalate
                </Button>
              )}
            <Button variant="contained" onClick={() => setEditing(true)}>
              Edit ticket
            </Button>
          </Stack>
        )}
      </div>
      <div className="chart-grid">
        <Box>
          <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Description
            </Typography>
            <Typography className="prose" sx={{ fontSize: 14 }}>
              {ticket.description}
            </Typography>
            {ticket.resolution && (
              <>
                <Typography variant="h6" sx={{ mt: 3 }}>
                  Resolution
                </Typography>
                <Typography className="prose" sx={{ fontSize: 14 }}>
                  {ticket.resolution}
                </Typography>
              </>
            )}
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Conversation
            </Typography>
            {comments.error && <Failure error={comments.error} />}{" "}
            {comments.data?.length === 0 && (
              <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                No comments yet.
              </Typography>
            )}
            {comments.data?.map((c) => (
              <Box
                key={c.id}
                sx={{
                  py: 2,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center" }}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                    {c.author}
                  </Typography>
                  {c.internal && <StatusChip value="INTERNAL_NOTE" />}
                  <Typography color="text.secondary" sx={{ fontSize: 11 }}>
                    {new Date(c.createdAt).toLocaleString()}
                  </Typography>
                </Stack>
                <Typography className="prose" sx={{ fontSize: 13, mt: 1 }}>
                  {c.body}
                </Typography>
              </Box>
            ))}
            {actor.role !== "DEMO" && (
              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  comment.mutate();
                }}
                sx={{ mt: 3 }}
              >
                <TextField
                  label={
                    internal
                      ? "Internal technician note"
                      : "Add a public comment"
                  }
                  fullWidth
                  multiline
                  minRows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  slotProps={{ htmlInput: { maxLength: 5000 } }}
                />
                {staff(actor.role) && (
                  <FormControlLabel
                    label="Internal note (staff only)"
                    control={
                      <Checkbox
                        checked={internal}
                        onChange={(e) => setInternal(e.target.checked)}
                      />
                    }
                  />
                )}
                <Button
                  type="submit"
                  variant="contained"
                  disabled={comment.isPending || !body.trim()}
                  sx={{ mt: 2, display: "block" }}
                >
                  Post comment
                </Button>
                {comment.error && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    {comment.error.message}
                  </Alert>
                )}
              </Box>
            )}
          </Paper>
        </Box>
        <Box>
          <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Service commitment
            </Typography>
            <Typography
              color={
                remaining < 0 && !["RESOLVED", "CLOSED"].includes(ticket.status)
                  ? "error"
                  : "primary"
              }
              sx={{ fontSize: 24, fontWeight: 700 }}
            >
              {["RESOLVED", "CLOSED"].includes(ticket.status)
                ? "Resolution recorded"
                : remaining < 0
                  ? `${Math.abs(remaining)} min overdue`
                  : `${remaining} min remaining`}
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: 12, mt: 1 }}>
              Resolution target:{" "}
              {new Date(ticket.resolutionDueAt).toLocaleString()}
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: 12, mt: 1 }}>
              Response target: {new Date(ticket.responseDueAt).toLocaleString()}
            </Typography>
            <Typography sx={{ fontSize: 12, mt: 2 }}>
              Category: {ticket.category}
            </Typography>
            <Typography sx={{ fontSize: 12, mt: 1 }}>
              Created: {new Date(ticket.createdAt).toLocaleString()}
            </Typography>
            <Typography sx={{ fontSize: 12, mt: 1 }}>
              Requester #{ticket.requesterId} · Assignee{" "}
              {ticket.assigneeId ? "#" + ticket.assigneeId : "unassigned"}
            </Typography>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Ticket history
            </Typography>
            {history.error && <Failure error={history.error} />}{" "}
            {history.data?.map((h, i) => (
              <Box
                key={i}
                sx={{
                  py: 1.5,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                  {String(h.action).replaceAll("_", " ")}
                </Typography>
                <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                  {String(h.detail)}
                </Typography>
                <Typography color="text.secondary" sx={{ fontSize: 10 }}>
                  {new Date(String(h.created_at)).toLocaleString()}
                </Typography>
              </Box>
            ))}
          </Paper>
        </Box>
      </div>
      <Dialog
        open={editing}
        onClose={() => setEditing(false)}
        fullWidth
        maxWidth="sm"
        aria-labelledby="edit-ticket-title"
      >
        <DialogTitle id="edit-ticket-title">Edit support ticket</DialogTitle>
        {editing && (
          <TicketForm
            ticket={ticket}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              void refresh();
            }}
          />
        )}
      </Dialog>
      <Dialog
        open={escalating}
        onClose={() => setEscalating(false)}
        aria-labelledby="escalate-title"
      >
        <DialogTitle id="escalate-title">Escalate this ticket?</DialogTitle>
        <DialogContent>
          Managers will be notified that this ticket needs attention.
          {escalate.error && (
            <Alert severity="error">{escalate.error.message}</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEscalating(false)}>Cancel</Button>
          <Button
            color="warning"
            variant="contained"
            disabled={escalate.isPending}
            onClick={() => escalate.mutate()}
          >
            Confirm escalation
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
