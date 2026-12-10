import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { repositoryUrl } from "./PortfolioIntroduction";
export default function AboutPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <Typography variant="h4">Built with intention.</Typography>
          <Typography className="page-subtitle" color="text.secondary">
            The engineering behind ResolveOps.
          </Typography>
        </div>
      </div>
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 } }}>
        <Typography variant="overline" color="primary">
          FULL-STACK ENGINEERING PORTFOLIO
        </Typography>
        <Typography variant="h4" sx={{ my: 2, maxWidth: 650 }}>
          Real workflows. Persistent data. Explicit security boundaries.
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ maxWidth: 780, lineHeight: 1.8 }}
        >
          ResolveOps is an enterprise IT service management application by
          MasterBlasterMedia. It brings tickets, incidents, assets, knowledge,
          and service commitments into one workspace. The public demo uses
          synthetic data and read-only permissions enforced by the backend.
        </Typography>
        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", my: 3 }}>
          {[
            "React",
            "TypeScript",
            "Spring Boot",
            "Java 21",
            "PostgreSQL",
            "Redis",
            "Docker",
            "Playwright",
          ].map((s) => (
            <Chip key={s} label={s} variant="outlined" />
          ))}
        </Stack>
        <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap" }}>
          {repositoryUrl && (
            <Button
              component="a"
              href={repositoryUrl}
              target="_blank"
              rel="noreferrer"
              variant="contained"
            >
              GitHub repository
            </Button>
          )}
          <Button href="/project-docs/index.html" variant="contained">
            Technical documentation
          </Button>
          <Button
            component="a"
            href="/swagger-ui/index.html"
            target="_blank"
            rel="noreferrer"
            variant="outlined"
          >
            API documentation
          </Button>
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 1 }}
        >
          {repositoryUrl
            ? "Source and verification evidence are available in the repository."
            : "Repository publication is pending owner approval. Technical documentation is available locally."}
        </Typography>
      </Paper>
      <Box className="resource-grid" sx={{ mt: 3 }}>
        {[
          {
            title: "A modular monolith",
            body: "One Spring Boot service owns business transactions. Domain packages keep responsibilities clear without the operational overhead of microservices.",
          },
          {
            title: "Security by design",
            body: "HttpOnly session cookies, CSRF protection, server-side role and resource checks, password hashing, rate limiting, and audited operational history.",
          },
          {
            title: "Data that tells a story",
            body: "Flyway manages a normalized PostgreSQL schema. Dashboard metrics come from SQL aggregation. Optimistic version checks protect concurrent edits.",
          },
          {
            title: "Accessible workflows",
            body: "Labeled forms, keyboard focus, responsive navigation, explicit errors, and text-based status indicators. Automated checks supplement manual review.",
          },
          {
            title: "Built to be studied",
            body: "The repository includes architecture decisions, an interview study guide, code references, hands-on exercises, and a record of executed tests.",
          },
          {
            title: "Honest capabilities",
            body: "This is an AI-assisted portfolio implementation. Review the engineering report for verified workflows, limitations, and release readiness. It is not a claim of independent professional experience.",
          },
        ].map((item) => (
          <Paper variant="outlined" key={item.title} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              {item.title}
            </Typography>
            <Typography
              color="text.secondary"
              sx={{ fontSize: 13, lineHeight: 1.8 }}
            >
              {item.body}
            </Typography>
          </Paper>
        ))}
      </Box>
    </>
  );
}
