import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ArrowForward, ShieldOutlined } from "@mui/icons-material";
import { send, refreshCsrf } from "../../services/api";
import type { SessionUser } from "../../types/domain";
import PortfolioIntroduction from "../about/PortfolioIntroduction";
export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
export default function LoginPage() {
  const cache = useQueryClient();
  const [mode, setMode] = useState<"login" | "request" | "reset">("login");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });
  const login = useMutation({
    mutationFn: async (input: z.infer<typeof loginSchema> | null) => {
      const user = await send<SessionUser>(
        input ? "/auth/login" : "/auth/demo",
        "POST",
        input ?? undefined,
      );
      await refreshCsrf();
      return user;
    },
    onSuccess: (user) => {
      cache.removeQueries({
        predicate: (query) => query.queryKey[0] !== "session",
      });
      cache.setQueryData(["session"], user);
    },
  });
  const reset = useMutation({
    mutationFn: () =>
      mode === "request"
        ? send("/auth/password-reset/request", "POST", { email })
        : send("/auth/password-reset/complete", "POST", { token, password }),
  });
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
      }}
    >
      <Box
        sx={{
          bgcolor: "#101e35",
          color: "white",
          p: { xs: 5, lg: 9 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Typography sx={{ fontSize: 23, fontWeight: 800, mb: 10 }}>
          ▧ ResolveOps
        </Typography>
        <Typography
          sx={{
            fontSize: { xs: 36, lg: 52 },
            fontWeight: 750,
            lineHeight: 1.1,
            letterSpacing: -2,
            maxWidth: 530,
          }}
        >
          Less friction.
          <br />
          <span style={{ color: "#80aaff" }}>Better service.</span>
        </Typography>
        <Typography
          sx={{ color: "#afc0d8", mt: 3, maxWidth: 430, lineHeight: 1.8 }}
        >
          A connected workspace for the people, systems, and decisions that keep
          your organization moving.
        </Typography>
        <Stack
          direction="row"
          spacing={3}
          sx={{ mt: 6, color: "#b8cbe6", fontSize: 12 }}
        >
          <span>Tickets & incidents</span>
          <span>Assets & knowledge</span>
        </Stack>
        <Typography sx={{ fontSize: 11, color: "#8197b6", mt: 10 }}>
          A full-stack Java & React engineering portfolio by MasterBlasterMedia
        </Typography>
      </Box>
      <Container
        maxWidth="sm"
        sx={{ display: "flex", alignItems: "center", py: 6 }}
      >
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, width: "100%" }}>
          <ShieldOutlined color="primary" sx={{ fontSize: 34, mb: 2 }} />
          <Typography variant="h4">
            {mode === "login"
              ? "Welcome to your workspace"
              : mode === "request"
                ? "Request password recovery"
                : "Set a new password"}
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ mt: 1, mb: 4, fontSize: 14 }}
          >
            {mode === "login"
              ? "Explore the live platform, or sign in to your local account."
              : "Recovery is verified by a local administrator. External email is disabled."}
          </Typography>
          {mode === "login" ? (
            <>
              <Button
                size="large"
                fullWidth
                variant="contained"
                endIcon={<ArrowForward />}
                disabled={login.isPending}
                onClick={() => login.mutate(null)}
              >
                Explore Live Demo
              </Button>
              <Typography
                align="center"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 1, mb: 4 }}
              >
                No account needed · Read-only synthetic workspace
              </Typography>
              <Box
                component="form"
                onSubmit={form.handleSubmit((input) => login.mutate(input))}
              >
                <Stack spacing={2.5}>
                  <TextField
                    label="Email address"
                    autoComplete="username"
                    {...form.register("email")}
                    error={!!form.formState.errors.email}
                    helperText={form.formState.errors.email?.message}
                  />
                  <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    {...form.register("password")}
                    error={!!form.formState.errors.password}
                    helperText={form.formState.errors.password?.message}
                  />
                  {login.error && (
                    <Alert severity="error">{login.error.message}</Alert>
                  )}
                  <Button
                    variant="outlined"
                    size="large"
                    type="submit"
                    disabled={login.isPending}
                  >
                    Sign in
                  </Button>
                  <Button onClick={() => setMode("request")}>
                    Forgot your password?
                  </Button>
                </Stack>
              </Box>
            </>
          ) : (
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                reset.mutate();
              }}
            >
              <Stack spacing={2}>
                {mode === "request" ? (
                  <TextField
                    label="Account email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                ) : (
                  <>
                    <TextField
                      label="Recovery token"
                      required
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                    />
                    <TextField
                      label="New password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      slotProps={{
                        htmlInput: { minLength: 14, maxLength: 72 },
                      }}
                      helperText="14–72 characters"
                    />
                  </>
                )}
                {reset.error && (
                  <Alert severity="error">{reset.error.message}</Alert>
                )}
                {reset.isSuccess && (
                  <Alert severity="success">
                    {mode === "request"
                      ? "If the account exists, the request has been recorded. Contact your administrator."
                      : "Password changed. Sign in with your new password."}
                  </Alert>
                )}
                <Button
                  type="submit"
                  variant="contained"
                  disabled={reset.isPending}
                >
                  Continue
                </Button>
                {mode === "request" && (
                  <Button
                    onClick={() => {
                      reset.reset();
                      setMode("reset");
                    }}
                  >
                    I have a recovery token
                  </Button>
                )}
                <Button
                  onClick={() => {
                    reset.reset();
                    setMode("login");
                  }}
                >
                  Back to sign in
                </Button>
              </Stack>
            </Box>
          )}
        </Paper>
      </Container>
      <PortfolioIntroduction />
    </Box>
  );
}
