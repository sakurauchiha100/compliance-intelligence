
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
} from "lucide-react";
import "./MonitorRegulatorio.css";

type Status = "Não analisada" | "Em análise" | "Concluída" | "Não aplicável";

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
};

const STORAGE_KEY = "compliance-intelligence-regulations";

const emptyForm: Omit<Regulation, "id"> = {
  institution: "Banco Central do Brasil",
  number: "",
  title: "",
  publicationDate: "",
  subject: "",
  status: "Não analisada",
  officialUrl: "",
  notes: "",
};

const institutions = [
  "Banco Central do Brasil",
  "Conselho Monetário Nacional",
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

function formatDate(date: string) {
  if (!date) return "Não informada";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export default function MonitorRegulatorio({
  onBack,
}: {
  onBack: () => void;
}) {
  const [regulations, setRegulations] = useState<Regulation[]>(loadRegulations);
  const [search, setSearch] = useState("");
  const [institutionFilter, setInstitutionFilter] = useState("Todas");
  const [statusFilter, setStatusFilter] = useState("Todas");
  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState<Regulation | null>(null);
  const [editing, setEditing] = useState<Regulation | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(regulations));
  }, [regulations]);

  const filtered = useMemo(() => {
    return regulations.filter((item) => {
      const searchMatch = [
        item.institution,
        item.number,
        item.title,
        item.subject,
      ].join(" ").toLowerCase().includes(search.toLowerCase());

      const institutionMatch =
        institutionFilter === "Todas" || item.institution === institutionFilter;

      const statusMatch =
        statusFilter === "Todas" || item.status === statusFilter;

      return searchMatch && institutionMatch && statusMatch;
    });
  }, [regulations, search, institutionFilter, statusFilter]);

  const pendingCount = regulations.filter(
    (item) => item.status === "Não analisada" || item.status === "Em análise"
  ).length;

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
          item.id === editing.id ? { ...form, id: editing.id } : item
        )
      );
    } else {
      const newItem: Regulation = {
        ...form,
        id: `${Date.now()}`,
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

    setRegulations((current) => current.filter((item) => item.id !== id));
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
      item.officialUrl,
      item.notes,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";")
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
            Organize, consulte e acompanhe normas e atualizações regulatórias.
          </p>
        </div>
        <button className="monitor-primary" onClick={openNewForm}>
          <Plus size={17} /> Cadastrar norma
        </button>
      </div>

      <div className="monitor-info">
        <div className="monitor-info-icon"><FileText size={19} /></div>
        <div>
          <strong>Registro manual de normas</strong>
          <span>
            Nesta versão, os registros são inseridos por você e salvos neste
            navegador. A integração automática com fontes oficiais será
            desenvolvida em uma próxima etapa.
          </span>
        </div>
      </div>

      <div className="monitor-stats">
        <div className="monitor-stat">
          <span className="monitor-stat-icon purple"><FileText size={18} /></span>
          <span>Total de registros</span>
          <strong>{regulations.length}</strong>
        </div>
        <div className="monitor-stat">
          <span className="monitor-stat-icon orange"><CalendarDays size={18} /></span>
          <span>Pendentes de análise</span>
          <strong>{pendingCount}</strong>
        </div>
        <div className="monitor-stat">
          <span className="monitor-stat-icon green"><ShieldCheck size={18} /></span>
          <span>Concluídas</span>
          <strong>{regulations.filter((item) => item.status === "Concluída").length}</strong>
        </div>
        <div className="monitor-stat">
          <span className="monitor-stat-icon blue"><Landmark size={18} /></span>
          <span>Órgãos monitorados</span>
          <strong>{new Set(regulations.map((item) => item.institution)).size}</strong>
        </div>
      </div>

      <section className="monitor-table-panel">
        <div className="monitor-table-heading">
          <div>
            <h2>Base de normas</h2>
            <p>Consulte e gerencie os registros regulatórios cadastrados.</p>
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por norma, número, assunto ou órgão..."
            />
          </div>
          <div className="monitor-filter">
            <Filter size={15} />
            <select
              value={institutionFilter}
              onChange={(event) => setInstitutionFilter(event.target.value)}
            >
              <option value="Todas">Todos os órgãos</option>
              {institutions.map((institution) => (
                <option key={institution} value={institution}>{institution}</option>
              ))}
            </select>
          </div>
          <div className="monitor-filter">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="Todas">Todos os status</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="monitor-results">
          Exibindo <strong>{filtered.length}</strong> de{" "}
          <strong>{regulations.length}</strong> registros
        </div>

        {filtered.length > 0 ? (
          <div className="monitor-table-scroll">
            <table className="monitor-table">
              <thead>
                <tr>
                  <th>ÓRGÃO EMISSOR</th>
                  <th>NÚMERO / IDENTIFICAÇÃO</th>
                  <th>ASSUNTO</th>
                  <th>PUBLICAÇÃO</th>
                  <th>STATUS</th>
                  <th>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="monitor-institution">
                        <span className="monitor-institution-icon">
                          {item.institution.includes("Banco Central") ? (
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
                      <span className="monitor-title-small">{item.title}</span>
                    </td>
                    <td>{item.subject || "Não informado"}</td>
                    <td>{formatDate(item.publicationDate)}</td>
                    <td>
                      <span className={`monitor-status ${item.status.replaceAll(" ", "-").toLowerCase()}`}>
                        <span /> {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="monitor-row-actions">
                        <button title="Ver detalhes" onClick={() => setDetail(item)}>
                          <Eye size={16} />
                        </button>
                        <button title="Editar" onClick={() => openEditForm(item)}>
                          <Pencil size={15} />
                        </button>
                        <button title="Excluir" onClick={() => deleteRegulation(item.id)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="monitor-empty">
            <div className="monitor-empty-icon"><FileText size={25} /></div>
            <h3>{regulations.length === 0 ? "Sua base regulatória está vazia" : "Nenhum registro encontrado"}</h3>
            <p>
              {regulations.length === 0
                ? "Cadastre a primeira norma para começar a organizar seu monitoramento regulatório."
                : "Tente alterar os termos da pesquisa ou os filtros selecionados."}
            </p>
            {regulations.length === 0 && (
              <button className="monitor-primary" onClick={openNewForm}>
                <Plus size={16} /> Cadastrar primeira norma
              </button>
            )}
          </div>
        )}
      </section>

      <div className="monitor-footer">
        <span>Compliance Intelligence · Monitor regulatório</span>
        <span>Os dados cadastrados ficam salvos neste navegador.</span>
      </div>

      {modalOpen && (
        <div className="monitor-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="monitor-modal" onClick={(event) => event.stopPropagation()}>
            <div className="monitor-modal-heading">
              <div>
                <span className="monitor-eyebrow">BASE REGULATÓRIA</span>
                <h2>{editing ? "Editar registro" : "Cadastrar nova norma"}</h2>
                <p>Preencha as informações disponíveis sobre o normativo.</p>
              </div>
              <button className="monitor-modal-close" onClick={() => setModalOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveRegulation}>
              <label>
                Órgão emissor *
                <select
                  value={form.institution}
                  onChange={(event) => setForm({ ...form, institution: event.target.value })}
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
                    onChange={(event) => setForm({ ...form, number: event.target.value })}
                    placeholder="Ex.: Resolução nº..."
                  />
                </label>
                <label>
                  Data de publicação
                  <input
                    type="date"
                    value={form.publicationDate}
                    onChange={(event) => setForm({ ...form, publicationDate: event.target.value })}
                  />
                </label>
              </div>

              <label>
                Assunto ou título da norma *
                <input
                  required
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="Descreva o assunto ou título do normativo"
                />
              </label>

              <label>
                Categoria / tema
                <input
                  value={form.subject}
                  onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  placeholder="Ex.: Controles internos, LGPD, riscos..."
                />
              </label>

              <label>
                Status da análise
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value as Status })}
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
                  onChange={(event) => setForm({ ...form, officialUrl: event.target.value })}
                  placeholder="https://..."
                />
              </label>

              <label>
                Observações da análise
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                  placeholder="Registre impactos, áreas envolvidas, providências..."
                />
              </label>

              <div className="monitor-form-actions">
                <button type="button" className="monitor-cancel" onClick={() => setModalOpen(false)}>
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
        <div className="monitor-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="monitor-modal monitor-detail-modal" onClick={(event) => event.stopPropagation()}>
            <div className="monitor-modal-heading">
              <div>
                <span className="monitor-eyebrow">DETALHES DO REGISTRO</span>
                <h2>{detail.number || "Norma sem identificação"}</h2>
                <p>{detail.institution}</p>
              </div>
              <button className="monitor-modal-close" onClick={() => setDetail(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="monitor-detail-content">
              <span className={`monitor-status ${detail.status.replaceAll(" ", "-").toLowerCase()}`}>
                <span /> {detail.status}
              </span>
              <h3>{detail.title}</h3>
              <div className="monitor-detail-grid">
                <div><small>Data de publicação</small><strong>{formatDate(detail.publicationDate)}</strong></div>
                <div><small>Categoria / tema</small><strong>{detail.subject || "Não informado"}</strong></div>
              </div>
              <div className="monitor-detail-notes">
                <small>Observações da análise</small>
                <p>{detail.notes || "Nenhuma observação cadastrada."}</p>
              </div>
              {detail.officialUrl && (
                <a className="monitor-official-link" href={detail.officialUrl} target="_blank" rel="noreferrer">
                  Consultar fonte oficial <ExternalLink size={15} />
                </a>
              )}
            </div>
            <div className="monitor-form-actions">
              <button className="monitor-cancel" onClick={() => deleteRegulation(detail.id)}>
                <Trash2 size={15} /> Excluir
              </button>
              <button className="monitor-primary" onClick={() => openEditForm(detail)}>
                <Pencil size={15} /> Editar registro
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
