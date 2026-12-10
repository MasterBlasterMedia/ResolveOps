import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Button,
  DialogActions,
  DialogContent,
  MenuItem,
  TextField,
} from "@mui/material";
import { api, send } from "../../services/api";
import {
  type DataRecord,
  type DirectoryEntry,
  label,
  staff,
} from "../../types/domain";
import type { ResourceDefinition } from "./resourceDefinitions";
export default function ResourceForm({
  kind,
  definition,
  record,
  onClose,
}: {
  kind: string;
  definition: ResourceDefinition;
  record?: DataRecord;
  onClose: () => void;
}) {
  const cache = useQueryClient();
  const directory = useQuery({
    queryKey: ["directory"],
    queryFn: () => api<DirectoryEntry[]>("/users/directory"),
  });
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => api<DataRecord[]>("/departments"),
  });
  const defaults = Object.fromEntries(
    definition.fields.map((f) => [
      f.name,
      f.type === "date"
        ? String(record?.[f.source ?? f.name] ?? f.default ?? "").slice(0, 10)
        : String(record?.[f.source ?? f.name] ?? f.default ?? ""),
    ]),
  );
  const schema = useMemo(
    () =>
      z.record(z.string(), z.string()).superRefine((values, context) => {
        for (const f of definition.fields) {
          const value = values[f.name] ?? "";
          if (f.required && !value.trim())
            context.addIssue({
              code: "custom",
              path: [f.name],
              message: `${f.label} is required`,
            });
          if (f.max && value.length > f.max)
            context.addIssue({
              code: "custom",
              path: [f.name],
              message: `Use at most ${f.max} characters`,
            });
          if (
            f.type === "number" &&
            value !== "" &&
            !Number.isFinite(Number(value))
          )
            context.addIssue({
              code: "custom",
              path: [f.name],
              message: "Enter a valid number",
            });
          if (f.name === "email" && !z.email().safeParse(value).success)
            context.addIssue({
              code: "custom",
              path: [f.name],
              message: "Enter a valid email address",
            });
        }
      }),
    [definition],
  );
  const form = useForm<Record<string, string>>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const mutation = useMutation({
    mutationFn: (values: Record<string, string>) => {
      const body: Record<string, unknown> = {};
      if (kind !== "departments" && kind !== "sla-policies")
        body.version = Number(record?.version ?? 0);
      for (const field of definition.fields) {
        const value = values[field.name];
        body[field.name] =
          field.type === "boolean"
            ? value === "true"
            : field.type === "holidays"
              ? value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : field.lookup || field.type === "number"
                ? value
                  ? Number(value)
                  : null
                : value || null;
      }
      return send(
        `/${kind}${record ? "/" + record[definition.idKey ?? "id"] : ""}`,
        record ? "PUT" : "POST",
        body,
      );
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: [kind] });
      await cache.invalidateQueries({ queryKey: ["directory"] });
      await cache.invalidateQueries({ queryKey: ["dashboard"] });
      if (kind === "knowledge-articles")
        await cache.invalidateQueries({ queryKey: ["article-versions"] });
      onClose();
    },
  });
  return (
    <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
      <DialogContent>
        {(directory.error || departments.error) && (
          <Alert severity="error">
            Directory options could not load. Close and retry before saving.
          </Alert>
        )}
        <div className="form-grid">
          {definition.fields.map((field) => {
            const options =
              field.lookup === "departments"
                ? departments.data?.map((d) => ({
                    value: String(d.id),
                    label: String(d.name),
                  }))
                : field.lookup
                  ? directory.data
                      ?.filter((u) => field.lookup !== "staff" || staff(u.role))
                      .map((u) => ({
                        value: String(u.id),
                        label: u.display_name,
                      }))
                  : field.type === "boolean"
                    ? [
                        { value: "true", label: "Yes" },
                        { value: "false", label: "No" },
                      ]
                    : field.options?.map((v) => ({
                        value: v,
                        label: label(v),
                      }));
            return (
              <TextField
                key={field.name}
                label={field.label}
                className={field.type === "multiline" ? "form-wide" : undefined}
                select={!!options || !!field.lookup}
                type={
                  field.type === "date"
                    ? "date"
                    : field.type === "number"
                      ? "number"
                      : "text"
                }
                multiline={field.type === "multiline"}
                minRows={field.type === "multiline" ? 3 : undefined}
                defaultValue={defaults[field.name]}
                {...form.register(field.name)}
                error={!!form.formState.errors[field.name]}
                helperText={form.formState.errors[field.name]?.message}
                slotProps={{
                  inputLabel:
                    field.type === "date" ? { shrink: true } : undefined,
                }}
              >
                {(!!options || field.lookup) && [
                  <MenuItem key="empty" value="">
                    Select…
                  </MenuItem>,
                  ...(options ?? []).map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  )),
                ]}
              </TextField>
            );
          })}
        </div>
        {mutation.error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {mutation.error.message}
          </Alert>
        )}
        {kind === "users" && !record && (
          <Alert severity="info" sx={{ mt: 2 }}>
            New accounts have no usable password. Issue a recovery token from
            the employee details after verifying identity.
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={mutation.isPending}>
          Save {definition.singular}
        </Button>
      </DialogActions>
    </form>
  );
}
