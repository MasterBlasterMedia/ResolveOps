import { Alert, Box, Button, Skeleton, Typography } from "@mui/material";
import type { ReactNode } from "react";
export function Loading() {
  return (
    <Box aria-label="Loading content" aria-busy="true">
      <Skeleton height={70} />
      <Skeleton height={220} />
      <Skeleton height={80} />
    </Box>
  );
}
export function Failure({
  error,
  retry,
}: {
  error: Error;
  retry?: () => void;
}) {
  return (
    <Alert
      severity="error"
      action={
        retry ? (
          <Button color="inherit" onClick={retry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {error.message}
    </Alert>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ py: 7, textAlign: "center" }}>
      <Typography color="text.secondary">{children}</Typography>
    </Box>
  );
}
