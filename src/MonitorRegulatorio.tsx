
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  FileText,
  Landmark,
  ShieldCheck,
  LockKeyhole,
  Eye,
  Pencil,
  Trash2,
  X,
  ExternalLink,
  CalendarDays,
  Filter,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import "./MonitorRegulatorio.css";

type Status =
  | "Não analisada"
  | "Em análise"
  | "Concluída"
  | "Não aplicável";

type SourceType = "automatic" | "manual";

type Regulation = {
  id: string;
  institution: string;
  number: string;
  title: string;
  publicationDate: string;
  subject: string;
  status: Status;
  officialUrl: string;
  notes: string;
  sourceType?: SourceType;
  source?: string;
  capturedAt?: string;
};

const STORAGE_KEY = "compliance-intelligence-regulations";
const DELETED_KEY = "compliance-intelligence-deleted-regulations";

const DATA_URL = "/data/regulations.json";
const PAGE_SIZE = 50;

const emptyForm: Omit<Regulation, "id"> = {
  institution: "Banco Central do Brasil",
  number: "",
  title: "",
  publicationDate: "",
  subject: "",
  status: "Não analisada",
  officialUrl: "",
  notes: "",
  sourceType: "manual",
  source: "Cadastro manual",
};

const institutions = [
  "Banco Central do Brasil",
  "Conselho Monetário Nacional",
  "Comissão de Valores Mobiliários",
  "Autoridade Nacional de Proteção de Dados",
  "Outro",
];

const statusOptions: Status[] = [
  "Não analisada",
  "Em análise",
  "Concluída",
  "Não aplicável",
];

function loadRegulations(): Regulation[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) as Regulation[] : [];
  } catch {
    return [];
  }
}

function loadDeletedIds(): string[] {
  try {
    const saved = localStorage.getItem(DELETED_KEY);
    return saved ? JSON.parse(saved) as string[] : [];
  } catch {
    return [];
  }
}

function formatDate(date: string) {
  if (!date) return "Não informada";

  const parts = date.split("-");

  if (parts.length !== 3) return date;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function isValidStatus(value: unknown): value is Status {
  return statusOptions.includes(value as Status);
}

function isAutomatic(item: Regulation) {
  return item.sourceType === "automatic";
}

export default function MonitorRegulatorio({
  onBack,
}: {
  onBack: () => void;
}) {
  const [regulations, setRegulations] = useState<Regulation[]>(loadRegulations);
  const [deletedIds, setDeletedIds] = useState<string[]>(loadDeletedIds);

  const [search, setSearch] = useState("");
  const [institutionFilter, setInstitutionFilter] = useState("Todas");
  const [statusFilter, setStatusFilter] = useState("Todas");
  const [sourceFilter, setSourceFilter] = useState("Todas");

  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState<Regulation | null>(null);
  const [editing, setEditing] = useState<Regulation | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState("");
  const [lastSync, setLastSync] = useState("");
  const [page, setPage] = useState(1);

  // Busca a base oficial publicada pelo GitHub Actions.
  useEffect(() => {
    let active = true;

    async function fetchOfficialRegulations() {
      setLoading(true);
      setSyncError("");

      try {
        const response = await fetch(
          `${DATA_URL}?t=${Date.now()}`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(
            `Não foi possível carregar a base oficial (HTTP ${response.status}).`
          );
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("O arquivo de normas possui um formato inválido.");
        }

        const officialItems: Regulation[] = data
          .filter((item): item is Record<string, unknown> => {
            return (
              typeof item === "object" &&
              item !== null &&
              typeof item.id === "string" &&
              typeof item.title === "string"
            );
          })
          .map((item) => ({
            id: String(item.id),
            institution: String(item.institution ?? "Outro"),
            number: String(item.number ?? ""),
            title: String(item.title ?? ""),
            publicationDate: String(item.publicationDate ?? ""),
            subject: String(item.subject ?? ""),
            status: isValidStatus(item.status)
              ? item.status
              : "Não analisada",
            officialUrl: String(item.officialUrl ?? ""),
            notes: String(item.notes ?? ""),
            sourceType: "automatic",
            source: String(item.source ?? "Fonte oficial"),
            capturedAt: String(item.capturedAt ?? ""),
          }));

        if (!active) return;

        const removed = new Set(deletedIds);

        setRegulations((current) => {
          const existingById = new Map(
            current.map((item) => [item.id, item])
          );

          const merged = new Map<string, Regulation>();

          for (const official of officialItems) {
            if (removed.has(official.id)) continue;

            const existing = existingById.get(official.id);

            if (existing) {
              merged.set(official.id, {
                ...official,
                ...existing,
                sourceType: "automatic",
                source: official.source,
                capturedAt: official.capturedAt,
                status: existing.status,
                notes: existing.notes,
              });
            } else {
              merged.set(official.id, official);
            }
          }

          // Mantém registros manuais e registros locais anteriores.
          for (const item of current) {
            if (removed.has(item.id)) continue;

            if (!merged.has(item.id)) {
              merged.set(item.id, item);
            }
          }

          return Array.from(merged.values()).sort((a, b) =>
            b.publicationDate.localeCompare(a.publicationDate)
          );
        });

        setLastSync(new Date().toLocaleString("pt-BR"));
      } catch (error) {
        if (!active) return;

        setSyncError(
          error instanceof Error
            ? error.message
            : "Erro desconhecido ao consultar a base oficial."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchOfficialRegulations();

    return () => {
      active = false;
    };
  }, [deletedIds]);

  // Salva os registros e as análises no navegador.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(regulations));
  }, [regulations]);

  useEffect(() => {
    localStorage.setItem(DELETED_KEY, JSON.stringify(deletedIds));
  }, [deletedIds]);

  const filtered = useMemo(() => {
    return regulations.filter((item) => {
      const searchMatch = [
        item.institution,
        item.number,
        item.title,
        item.subject,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const institutionMatch =
        institutionFilter === "Todas" ||
        item.institution === institutionFilter;

      const statusMatch =
        statusFilter === "Todas" ||
        item.status === statusFilter;

      const sourceMatch =
        sourceFilter === "Todas" ||
        (sourceFilter === "Automáticos" && isAutomatic(item)) ||
        (sourceFilter === "Manuais" && !isAutomatic(item));

      return (
        searchMatch &&
        institutionMatch &&
        statusMatch &&
        sourceMatch
      );
    });
  }, [
    regulations,
    search,
    institutionFilter,
    statusFilter,
    sourceFilter,
  ]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const pendingCount = regulations.filter(
    (item) =>
      item.status === "Não analisada" ||
      item.status === "Em análise"
  ).length;

  const automaticCount = regulations.filter(isAutomatic).length;

  function openNewForm() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditForm(item: Regulation) {
    setEditing(item);

    setForm({
      institution: item.institution,
      number: item.number,
      title: item.title,
      publicationDate: item.publicationDate,
      subject: item.subject,
      status: item.status,
      officialUrl: item.officialUrl,
      notes: item.notes,
      sourceType: item.sourceType,
      source: item.source,
      capturedAt: item.capturedAt,
    });

    setDetail(null);
    setModalOpen(true);
  }

  function saveRegulation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) {
      alert("Informe o assunto ou título da norma.");
      return;
    }

    if (editing) {
      setRegulations((current) =>
        current.map((item) =>
          item.id === editing.id
            ? { ...item, ...form, id: editing.id }
            : item
        )
      );
    } else {
      const newItem: Regulation = {
        ...form,
        id: `manual-${Date.now()}`,
        sourceType: "manual",
        source: "Cadastro manual",
      };

      setRegulations((current) => [newItem, ...current]);
    }

    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  }

  function deleteRegulation(id: string) {
    const confirmed = window.confirm(
      "Tem certeza de que deseja excluir este registro?"
    );

    if (!confirmed) return;

    const item = regulations.find((regulation) => regulation.id === id);

    if (item && isAutomatic(item)) {
      setDeletedIds((current) =>
        current.includes(id) ? current : [...current, id]
      );
    }

    setRegulations((current) =>
      current.filter((item) => item.id !== id)
    );

    setDetail(null);
  }

  function exportCSV() {
    const header = [
      "Órgão emissor",
      "Número",
      "Título",
      "Data de publicação",
      "Assunto",
      "Status",
      "Origem",
      "Fonte",
      "Link oficial",
      "Observações",
    ];

    const rows = filtered.map((item) => [
      item.institution,
      item.number,
      item.title,
      item.publicationDate,
      item.subject,
      item.status,
      isAutomatic(item) ? "Automático" : "Manual",
      item.source ?? "",
      item.officialUrl,
      item.notes,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(";")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "monitor-regulatorio.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function resetFilters() {
    setSearch("");
    setInstitutionFilter("Todas");
    setStatusFilter("Todas");
    setSourceFilter("Todas");
    setPage(1);
  }

  return (
    <div className="monitor-page">
      <div className="monitor-heading">
        <div>
          <button className="monitor-back" onClick={onBack}>
            <ArrowLeft size={15} /> Voltar à visão geral
          </button>

          <div className="monitor-eyebrow">
            <span /> INTELIGÊNCIA REGULATÓRIA
          </div>

          <h1>Monitor regulatório</h1>

          <p>
            Consulte e acompanhe atualizações de fontes regulatórias oficiais.
          </p>
        </div>

        <button className="monitor-primary" onClick={openNewForm}>
          <Plus size={17} /> Cadastrar norma
        </button>
      </div>

      <div className={`monitor-info ${syncError ? "monitor-info-error" : ""}`}>
        <div className="monitor-info-icon">
          {syncError ? (
            <FileText size={19} />
          ) : (
            <RefreshCw size={19} />
          )}
        </div>

        <div className="monitor-info-text">
          <strong>
            {loading
              ? "Consultando base regulatória..."
              : syncError
                ? "Não foi possível atualizar a base oficial"
                : "Monitoramento automático ativo"}
          </strong>

          <span>
            {syncError
              ? `${syncError} Os registros já salvos neste navegador continuam disponíveis.`
              : loading
                ? "Aguarde enquanto os normativos oficiais são carregados."
                : `A base oficial é consultada ao abrir este módulo. Última atualização: ${lastSync}. Seus status e observações ficam salvos neste navegador.`}
          </span>
        </div>
      </div>

      <div className="monitor-stats">
        <div className="monitor-stat">
          <span className="monitor-stat-icon purple">
            <FileText size={18} />
          </span>
          <span>Total de registros</span>
          <strong>{regulations.length.toLocaleString("pt-BR")}</strong>
        </div>

        <div className="monitor-stat">
          <span className="monitor-stat-icon orange">
            <CalendarDays size={18} />
          </span>
          <span>Pendentes de análise</span>
          <strong>{pendingCount.toLocaleString("pt-BR")}</strong>
        </div>

        <div className="monitor-stat">
          <span className="monitor-stat-icon green">
            <ShieldCheck size={18} />
          </span>
          <span>Concluídas</span>
          <strong>
            {regulations
              .filter((item) => item.status === "Concluída")
              .length.toLocaleString("pt-BR")}
          </strong>
        </div>

        <div className="monitor-stat">
          <span className="monitor-stat-icon blue">
            <Landmark size={18} />
          </span>
          <span>Registros automáticos</span>
          <strong>{automaticCount.toLocaleString("pt-BR")}</strong>
        </div>
      </div>

      <section className="monitor-table-panel">
        <div className="monitor-table-heading">
          <div>
            <h2>Base de normas</h2>
            <p>
              Normativos importados de fontes oficiais e registros manuais.
            </p>
          </div>

          <button className="monitor-export" onClick={exportCSV}>
            <Download size={15} /> Exportar CSV
          </button>
        </div>

        <div className="monitor-filters">
          <div className="monitor-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar por norma, número, assunto ou órgão..."
            />
          </div>

          <div className="monitor-filter">
            <Filter size={15} />
            <select
              value={institutionFilter}
              onChange={(event) => {
                setInstitutionFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="Todas">Todos os órgãos</option>
              {institutions.map((institution) => (
                <option key={institution} value={institution}>
                  {institution}
                </option>
              ))}
            </select>
          </div>

          <div className="monitor-filter">
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="Todas">Todos os status</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="monitor-filter">
            <select
              value={sourceFilter}
              onChange={(event) => {
                setSourceFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="Todas">Todas as origens</option>
              <option value="Automáticos">Automáticos</option>
              <option value="Manuais">Manuais</option>
            </select>
          </div>
        </div>

        <div className="monitor-results">
          Exibindo{" "}
          <strong>{filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}</strong>
          {" "}a{" "}
          <strong>{Math.min(page * PAGE_SIZE, filtered.length)}</strong>
          {" "}de{" "}
          <strong>{filtered.length.toLocaleString("pt-BR")}</strong>
          {" "}registros filtrados
          {loading && <span className="monitor-loading-label"> · Atualizando...</span>}
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="monitor-table-scroll">
              <table className="monitor-table">
                <thead>
                  <tr>
                    <th>ÓRGÃO EMISSOR</th>
                    <th>NÚMERO / IDENTIFICAÇÃO</th>
                    <th>ASSUNTO</th>
                    <th>PUBLICAÇÃO</th>
                    <th>ORIGEM</th>
                    <th>STATUS</th>
                    <th>AÇÕES</th>
                  </tr>
                </thead>

                <tbody>
                  {paginated.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="monitor-institution">
                          <span className="monitor-institution-icon">
                            {item.institution.includes("Banco Central") ||
                            item.institution.includes("Monetário") ? (
                              <Landmark size={16} />
                            ) : item.institution.includes("Proteção") ? (
                              <LockKeyhole size={16} />
                            ) : (
                              <FileText size={16} />
                            )}
                          </span>

                          <span>{item.institution}</span>
                        </div>
                      </td>

                      <td>
                        <strong className="monitor-number">
                          {item.number || "Não informado"}
                        </strong>
                        <span className="monitor-title-small">
                          {item.title}
                        </span>
                      </td>

                      <td>{item.subject || "Não informado"}</td>

                      <td>{formatDate(item.publicationDate)}</td>

                      <td>
                        <span
                          className={`monitor-source ${
                            isAutomatic(item) ? "automatic" : "manual"
                          }`}
                        >
                          {isAutomatic(item) ? "Automático" : "Manual"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`monitor-status ${item.status
                            .replaceAll(" ", "-")
                            .toLowerCase()}`}
                        >
                          <span /> {item.status}
                        </span>
                      </td>

                      <td>
                        <div className="monitor-row-actions">
                          <button
                            title="Ver detalhes"
                            onClick={() => setDetail(item)}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            title="Editar"
                            onClick={() => openEditForm(item)}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            title="Excluir"
                            onClick={() => deleteRegulation(item.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pageCount > 1 && (
              <div className="monitor-pagination">
                <span>
                  Página {page} de {pageCount}
                </span>

                <div>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    title="Página anterior"
                  >
                    <ChevronLeft size={16} />
                    Anterior
                  </button>

                  <button
                    disabled={page >= pageCount}
                    onClick={() =>
                      setPage((current) => Math.min(pageCount, current + 1))
                    }
                    title="Próxima página"
                  >
                    Próxima
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="monitor-empty">
            <div className="monitor-empty-icon">
              <FileText size={25} />
            </div>

            <h3>
              {loading
                ? "Carregando base regulatória"
                : regulations.length === 0
                  ? "Sua base regulatória está vazia"
                  : "Nenhum registro encontrado"}
            </h3>

            <p>
              {loading
                ? "Os registros oficiais estão sendo consultados."
                : regulations.length === 0
                  ? "Cadastre uma norma ou verifique a conexão com a base oficial."
                  : "Tente alterar os termos da pesquisa ou os filtros selecionados."}
            </p>

            {!loading && regulations.length === 0 && (
              <button className="monitor-primary" onClick={openNewForm}>
                <Plus size={16} /> Cadastrar primeira norma
              </button>
            )}

            {!loading && regulations.length > 0 && (
              <button className="monitor-cancel" onClick={resetFilters}>
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </section>

      <div className="monitor-footer">
        <span>Compliance Intelligence · Monitor regulatório</span>
        <span>
          Dados oficiais sincronizados do GitHub · Análises salvas neste navegador
        </span>
      </div>

      {modalOpen && (
        <div
          className="monitor-modal-backdrop"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="monitor-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="monitor-modal-heading">
              <div>
                <span className="monitor-eyebrow">BASE REGULATÓRIA</span>
                <h2>{editing ? "Editar registro" : "Cadastrar nova norma"}</h2>
                <p>
                  Preencha as informações disponíveis sobre o normativo.
                </p>
              </div>

              <button
                className="monitor-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveRegulation}>
              <label>
                Órgão emissor *
                <select
                  value={form.institution}
                  onChange={(event) =>
                    setForm({ ...form, institution: event.target.value })
                  }
                >
                  {institutions.map((institution) => (
                    <option key={institution}>{institution}</option>
                  ))}
                </select>
              </label>

              <div className="monitor-form-grid">
                <label>
                  Número / identificação
                  <input
                    value={form.number}
                    onChange={(event) =>
                      setForm({ ...form, number: event.target.value })
                    }
                    placeholder="Ex.: Resolução nº..."
                  />
                </label>

                <label>
                  Data de publicação
                  <input
                    type="date"
                    value={form.publicationDate}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        publicationDate: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Assunto ou título da norma *
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Descreva o assunto ou título do normativo"
                />
              </label>

              <label>
                Categoria / tema
                <input
                  value={form.subject}
                  onChange={(event) =>
                    setForm({ ...form, subject: event.target.value })
                  }
                  placeholder="Ex.: Controles internos, LGPD, riscos..."
                />
              </label>

              <label>
                Status da análise
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as Status,
                    })
                  }
                >
                  {statusOptions.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>

              <label>
                Link da fonte oficial
                <input
                  type="url"
                  value={form.officialUrl}
                  onChange={(event) =>
                    setForm({ ...form, officialUrl: event.target.value })
                  }
                  placeholder="https://..."
                />
              </label>

              <label>
                Observações da análise
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Registre impactos, áreas envolvidas, providências..."
                />
              </label>

              <div className="monitor-form-actions">
                <button
                  type="button"
                  className="monitor-cancel"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>

                <button type="submit" className="monitor-primary">
                  {editing ? "Salvar alterações" : "Salvar norma"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detail && (
        <div
          className="monitor-modal-backdrop"
          onClick={() => setDetail(null)}
        >
          <div
            className="monitor-modal monitor-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="monitor-modal-heading">
              <div>
                <span className="monitor-eyebrow">DETALHES DO REGISTRO</span>
                <h2>{detail.number || "Norma sem identificação"}</h2>
                <p>{detail.institution}</p>
              </div>

              <button
                className="monitor-modal-close"
                onClick={() => setDetail(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="monitor-detail-content">
              <div className="monitor-detail-tags">
                <span
                  className={`monitor-status ${detail.status
                    .replaceAll(" ", "-")
                    .toLowerCase()}`}
                >
                  <span /> {detail.status}
                </span>

                <span
                  className={`monitor-source ${
                    isAutomatic(detail) ? "automatic" : "manual"
                  }`}
                >
                  {isAutomatic(detail) ? "Origem automática" : "Cadastro manual"}
                </span>
              </div>

              <h3>{detail.title}</h3>

              <div className="monitor-detail-grid">
                <div>
                  <small>Data de publicação</small>
                  <strong>{formatDate(detail.publicationDate)}</strong>
                </div>

                <div>
                  <small>Categoria / tema</small>
                  <strong>{detail.subject || "Não informado"}</strong>
                </div>
              </div>

              {detail.source && (
                <div className="monitor-detail-notes">
                  <small>Fonte do registro</small>
                  <p>{detail.source}</p>
                </div>
              )}

              <div className="monitor-detail-notes">
                <small>Observações da análise</small>
                <p>{detail.notes || "Nenhuma observação cadastrada."}</p>
              </div>

              {detail.officialUrl && (
                <a
                  className="monitor-official-link"
                  href={detail.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Consultar fonte oficial <ExternalLink size={15} />
                </a>
              )}
            </div>

            <div className="monitor-form-actions">
              <button
                className="monitor-cancel"
                onClick={() => deleteRegulation(detail.id)}
              >
                <Trash2 size={15} /> Excluir
              </button>

              <button
                className="monitor-primary"
                onClick={() => openEditForm(detail)}
              >
                <Pencil size={15} /> Editar registro
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
