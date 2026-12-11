import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

export const repositoryUrl =
  (import.meta.env.VITE_REPOSITORY_URL as string | undefined) ||
  "https://github.com/MasterBlasterMedia/ResolveOps";

export default function PortfolioIntroduction() {
  return (
    <Box
      component="section"
      aria-labelledby="portfolio-title"
      sx={{
        gridColumn: "1 / -1",
        bgcolor: "background.default",
        py: { xs: 5, md: 8 },
      }}
    >
      <Container maxWidth="lg">
        <Typography variant="overline" color="primary">
          React + Java Spring Boot · Engineering portfolio
        </Typography>
        <Typography
          id="portfolio-title"
          variant="h4"
          component="h2"
          sx={{ my: 2 }}
        >
          One workspace for every service decision.
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ maxWidth: 800, lineHeight: 1.8 }}
        >
          Support requests, incident response, asset ownership, and previous
          fixes often live in disconnected tools. ResolveOps connects them
          through persistent workflows, explicit permissions, and a traceable
          operational history.
        </Typography>
        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", my: 3 }}>
          {[
            "React",
            "TypeScript",
            "Java 21",
            "Spring Boot",
            "PostgreSQL",
            "Redis",
            "Docker",
          ].map((name) => (
            <Chip key={name} label={name} variant="outlined" />
          ))}
        </Stack>
        <Box
          component="img"
          src="/portfolio/dashboard.png"
          alt="ResolveOps dashboard showing ticket volume, service commitments, and technician workload"
          loading="lazy"
          width="1440"
          height="1891"
          sx={{
            width: "100%",
            height: "auto",
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
          }}
        />
        <Box className="resource-grid" sx={{ my: 4 }}>
          {[
            [
              "Business rules you can inspect",
              "Controlled ticket transitions, optimistic concurrency, transactional history, and role plus ownership checks on every protected workflow.",
            ],
            [
              "Tests against real services",
              "The reviewed release passed 100 backend tests, 25 frontend tests, and 14 browser scenarios, with 93.51% backend line coverage. See the release review for scope, measurements, and limitations.",
            ],
            [
              "A deliberately bounded demo",
              "Synthetic records, read-only visitor access, independent expiring sessions, and no external email. AI-assisted implementation; no customer or production-adoption claims.",
            ],
          ].map(([title, body]) => (
            <Paper key={title} variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6">{title}</Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 1, lineHeight: 1.8, fontSize: 14 }}
              >
                {body}
              </Typography>
            </Paper>
          ))}
        </Box>
        <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6">How the pieces connect</Typography>
          <Typography sx={{ mt: 1, lineHeight: 1.8 }}>
            Browser → Nginx → Spring Boot modular monolith → PostgreSQL and
            Redis
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.8 }}>
            React owns the interface. Spring owns authorization and business
            transactions. PostgreSQL stores business records; Redis holds
            sessions, rate limits, and short-lived policy caches. Docker Compose
            connects the services on private networks.
          </Typography>
        </Paper>
        <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap" }}>
          <Button href="/project-docs/index.html" variant="contained">
            Technical documentation
          </Button>
          <Button href="/swagger-ui/index.html" variant="outlined">
            API documentation
          </Button>
          {repositoryUrl ? (
            <Button href={repositoryUrl} variant="outlined">
              GitHub repository
            </Button>
          ) : (
            <Chip
              label="GitHub publication pending owner approval"
              variant="outlined"
            />
          )}
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 2 }}
        >
          Verified local capabilities and remaining release gates are
          documented. This project does not claim production certification or
          complete accessibility conformance.
        </Typography>
      </Container>
    </Box>
  );
}
