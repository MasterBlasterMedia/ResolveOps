import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";
import { Add, MenuBookOutlined, ArrowForward } from "@mui/icons-material";
import { api } from "../../services/api";
import { type DataRecord, type Page, staff, manager } from "../../types/domain";
import { useSession } from "../../hooks/useSession";
import { Loading, Failure, Empty } from "../../components/Feedback";
import ResourceForm from "../resources/ResourceForm";
import type { ResourceDefinition } from "../resources/resourceDefinitions";
import StatusChip from "../../components/StatusChip";
export default function KnowledgePage() {
  const actor = useSession();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<DataRecord>();
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const result = useQuery({
    queryKey: ["knowledge-articles", page, search],
    queryFn: () =>
      api<Page<DataRecord>>(
        `/knowledge-articles?page=${page}&search=${encodeURIComponent(search)}`,
      ),
  });
  const versions = useQuery({
    queryKey: ["article-versions", selected?.id],
    queryFn: () =>
      api<DataRecord[]>(`/knowledge-articles/${selected?.id}/versions`),
    enabled: !!selected && staff(actor.role),
  });
  const definition: ResourceDefinition = {
    title: "Knowledge base",
    singular: "article",
    description: "",
    writeRoles: ["ADMIN", "MANAGER", "TECHNICIAN"],
    columns: [],
    fields: [
      { name: "title", label: "Article title", required: true, max: 180 },
      { name: "category", label: "Category", required: true, max: 60 },
      { name: "tags", label: "Tags (comma-separated)", max: 300 },
      {
        name: "status",
        label: "Publication status",
        type: "select",
        options: manager(actor.role) ? ["DRAFT", "PUBLISHED"] : ["DRAFT"],
        default: "DRAFT",
      },
      {
        name: "body",
        label: "Article content (plain text)",
        type: "multiline",
        required: true,
        max: 30000,
      },
    ],
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <Typography variant="h4">Knowledge base</Typography>
          <Typography
            className="page-subtitle"
            color="text.secondary"
            sx={{ fontSize: 14 }}
          >
            Practical answers. Shared experience. Fewer repeat requests.
          </Typography>
        </div>
        {staff(actor.role) && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreating(true)}
          >
            New article
          </Button>
        )}
      </div>
      <Paper
        variant="outlined"
        sx={{ p: 3, mb: 3, display: "flex", alignItems: "center", gap: 3 }}
      >
        <MenuBookOutlined color="primary" sx={{ fontSize: 38 }} />
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            How can we help?
          </Typography>
          <TextField
            fullWidth
            label="Search articles, topics, or keywords"
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </Box>
      </Paper>
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <Failure error={result.error} />
      ) : (
        <>
          <div className="resource-grid">
            {result.data.items.map((article) => (
              <Paper
                key={String(article.id)}
                variant="outlined"
                sx={{ p: 3, display: "flex", flexDirection: "column" }}
              >
                <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                  <Chip label={String(article.category)} size="small" />
                  <StatusChip value={article.status} />
                </Stack>
                <Typography variant="h6">{String(article.title)}</Typography>
                <Typography
                  color="text.secondary"
                  sx={{
                    fontSize: 12,
                    my: 2,
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {String(article.body)}
                </Typography>
                <Box
                  sx={{
                    mt: "auto",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography color="text.secondary" sx={{ fontSize: 11 }}>
                    {String(article.author_name)}
                  </Typography>
                  <Button
                    size="small"
                    endIcon={<ArrowForward />}
                    onClick={() => setSelected(article)}
                  >
                    Read article
                  </Button>
                </Box>
              </Paper>
            ))}
          </div>
          {result.data.items.length === 0 && (
            <Empty>No published articles match your search.</Empty>
          )}
          <TablePagination
            component="div"
            count={result.data.total}
            rowsPerPage={20}
            rowsPerPageOptions={[20]}
            page={page}
            onPageChange={(_, p) => setPage(p)}
          />
        </>
      )}
      <Dialog
        open={!!selected && !editing}
        onClose={() => setSelected(undefined)}
        maxWidth="md"
        fullWidth
        aria-labelledby="article-title"
      >
        <DialogTitle id="article-title">
          {String(selected?.title ?? "")}
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ fontSize: 12, mb: 3 }}>
            {String(selected?.author_name ?? "")} · Version{" "}
            {Number(selected?.version ?? 0) + 1}
          </Typography>
          <Typography className="prose" sx={{ fontSize: 14 }}>
            {String(selected?.body ?? "").replaceAll("\\n", "\n")}
          </Typography>
          {staff(actor.role) && (
            <Alert severity="info" sx={{ mt: 3 }}>
              {versions.data?.length ?? 0} stored versions. Edits preserve prior
              content.
            </Alert>
          )}
          {versions.error && <Failure error={versions.error} />}
          {staff(actor.role) &&
            versions.data?.map((version) => (
              <Accordion key={String(version.version)}>
                <AccordionSummary>
                  Version {Number(version.version) + 1} ·{" "}
                  {String(version.title)}
                </AccordionSummary>
                <AccordionDetails>
                  <Typography className="prose">
                    {String(version.body)}
                  </Typography>
                </AccordionDetails>
              </Accordion>
            ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(undefined)}>Close</Button>
          {staff(actor.role) &&
            (manager(actor.role) ||
              (selected?.status === "DRAFT" &&
                selected?.author_id === actor.id)) && (
              <Button variant="contained" onClick={() => setEditing(true)}>
                Edit article
              </Button>
            )}
        </DialogActions>
      </Dialog>
      <Dialog
        open={creating || editing}
        onClose={() => {
          setCreating(false);
          setEditing(false);
        }}
        maxWidth="md"
        fullWidth
        aria-labelledby="article-edit-title"
      >
        <DialogTitle id="article-edit-title">
          {creating ? "Create article" : "Edit article"}
        </DialogTitle>
        {(creating || editing) && (
          <ResourceForm
            kind="knowledge-articles"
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
    </>
  );
}
