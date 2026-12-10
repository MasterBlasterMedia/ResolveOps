import { Component, type ReactNode } from "react";
import { Alert, Button, Container } from "@mui/material";
export class ErrorBoundary extends Component<
  {
    children: ReactNode;
  },
  {
    failed: boolean;
  }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Container sx={{ py: 6 }}>
        <Alert severity="error">
          This page encountered an unexpected error.
        </Alert>
        <Button onClick={() => window.location.reload()}>
          Reload application
        </Button>
      </Container>
    ) : (
      this.props.children
    );
  }
}
