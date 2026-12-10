import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alert,
  Button,
  DialogActions,
  DialogContent,
  MenuItem,
  TextField,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, send } from "../../services/api";
import {
  type DirectoryEntry,
  type Ticket,
  label,
  staff,
} from "../../types/domain";
import { useSession } from "../../hooks/useSession";
export const ticketSchema = z.object({
  title: z.string().trim().min(5, "Use at least 5 characters").max(180),
  description: z
    .string()
    .min(10, "Describe the issue in at least 10 characters")
    .max(10000),
  category: z.string().min(1),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  status: z.enum([
    "OPEN",
    "ASSIGNED",
    "IN_PROGRESS",
    "PENDING",
    "RESOLVED",
    "CLOSED",
    "REOPENED",
  ]),
  assigneeId: z.string(),
  resolution: z.string().max(10000),
});
type FormValues = z.infer<typeof ticketSchema>;
export default function TicketForm({
  ticket,
  onSaved,
  onCancel,
}: {
  ticket?: Ticket;
  onSaved: (ticket: Ticket) => void;
  onCancel: () => void;
}) {
  const actor = useSession();
  const cache = useQueryClient();
  const directory = useQuery({
    queryKey: ["directory"],
    queryFn: () => api<DirectoryEntry[]>("/users/directory"),
  });
  const form = useForm<FormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: ticket?.title ?? "",
      description: ticket?.description ?? "",
      category: ticket?.category ?? "Software",
      priority: ticket?.priority ?? "MEDIUM",
      status: ticket?.status ?? "OPEN",
      assigneeId: ticket?.assigneeId?.toString() ?? "",
      resolution: ticket?.resolution ?? "",
    },
  });
  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      ticket
        ? send<Ticket>(`/tickets/${ticket.id}`, "PUT", {
            ...values,
            assigneeId: values.assigneeId ? Number(values.assigneeId) : null,
            version: ticket.version,
          })
        : send<Ticket>("/tickets", "POST", {
            title: values.title,
            description: values.description,
            category: values.category,
            priority: values.priority,
          }),
    onSuccess: async (saved) => {
      await cache.invalidateQueries({ queryKey: ["tickets"] });
      await cache.invalidateQueries({ queryKey: ["ticket", saved.id] });
      await cache.invalidateQueries({ queryKey: ["dashboard"] });
      onSaved(saved);
    },
  });
  const field = (name: keyof FormValues) => ({
    ...form.register(name),
    error: !!form.formState.errors[name],
    helperText: form.formState.errors[name]?.message,
  });
  return (
    <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
      <DialogContent>
        <div className="form-grid">
          <TextField
            className="form-wide"
            label="Ticket title"
            autoFocus
            {...field("title")}
          />
          <TextField
            className="form-wide"
            label="Description"
            multiline
            minRows={4}
            {...field("description")}
          />
          <TextField
            select
            label="Category"
            defaultValue={ticket?.category ?? "Software"}
            {...field("category")}
          >
            {[
              "Network",
              "Hardware",
              "Access",
              "Software",
              "Email",
              "Security",
              "Other",
            ].map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Priority"
            defaultValue={ticket?.priority ?? "MEDIUM"}
            disabled={!!ticket && !staff(actor.role)}
            {...field("priority")}
          >
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => (
              <MenuItem key={p} value={p}>
                {label(p)}
              </MenuItem>
            ))}
          </TextField>
          {ticket && (
            <>
              <TextField
                select
                label="Status"
                defaultValue={ticket.status}
                {...field("status")}
              >
                {(staff(actor.role)
                  ? [
                      "OPEN",
                      "ASSIGNED",
                      "IN_PROGRESS",
                      "PENDING",
                      "RESOLVED",
                      "CLOSED",
                      "REOPENED",
                    ]
                  : [ticket.status, "CLOSED", "REOPENED"]
                )
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .map((s) => (
                    <MenuItem key={s} value={s}>
                      {label(s)}
                    </MenuItem>
                  ))}
              </TextField>
              <TextField
                select
                label="Assigned technician"
                defaultValue={ticket.assigneeId?.toString() ?? ""}
                disabled={!staff(actor.role)}
                {...field("assigneeId")}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {directory.data
                  ?.filter((u) => staff(u.role))
                  .map((u) => (
                    <MenuItem key={u.id} value={String(u.id)}>
                      {u.display_name}
                    </MenuItem>
                  ))}
              </TextField>
              <TextField
                className="form-wide"
                label="Resolution details"
                multiline
                minRows={3}
                disabled={!staff(actor.role)}
                {...field("resolution")}
              />
            </>
          )}
        </div>
        {mutation.error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {mutation.error.message}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" type="submit" disabled={mutation.isPending}>
          {mutation.isPending
            ? "Saving…"
            : ticket
              ? "Save changes"
              : "Create ticket"}
        </Button>
      </DialogActions>
    </form>
  );
}
