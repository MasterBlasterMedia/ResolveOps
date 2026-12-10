import { Chip } from "@mui/material";
import { label } from "../types/domain";
export default function StatusChip({ value }: { value: unknown }) {
  const text = String(value ?? "");
  const color = ["CRITICAL", "RETIRED"].includes(text)
    ? "error"
    : ["HIGH", "PENDING", "MAINTENANCE", "INVESTIGATING"].includes(text)
      ? "warning"
      : ["RESOLVED", "CLOSED", "PUBLISHED", "AVAILABLE"].includes(text)
        ? "success"
        : ["IN_PROGRESS", "ASSIGNED", "IDENTIFIED"].includes(text)
          ? "info"
          : "default";
  return (
    <Chip
      size="small"
      label={label(value)}
      color={color}
      variant="outlined"
      sx={{ fontSize: 11, fontWeight: 700, borderRadius: 1.5, height: 25 }}
    />
  );
}
