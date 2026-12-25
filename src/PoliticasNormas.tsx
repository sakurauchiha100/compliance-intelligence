
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  FileText,
  ShieldCheck,
  Clock3,
  AlertCircle,
  CheckCircle2,
  Pencil,
  Trash2,
  X,
  CalendarDays,
} from "lucide-react";
import "./PoliticasNormas.css";

type DocumentStatus = "Vigente" | "Em revisão" | "Vencida";

type PolicyDocument = {
  id: string;
  name: string;
  category: string;
  description: string;
  responsible: string;
  approvalDate: string;
  expirationDate: string;
  status: DocumentStatus;
};

type Props = {
  onBack: () => void;
};

const STORAGE_KEY = "compliance-intelligence-policies";

const categories = [
  "Compliance",
  "Controles Internos",
  "LGPD",
  "Segurança da Informação",
  "Regulatório",
  "Governança",
  "Outros",
];

const emptyForm = {
  name: "",
  category: "Compliance",
  description: "",
  responsible: "",
  approvalDate: "",
  expirationDate: "",
  status: "Vigente" as DocumentStatus,
};

function readDocuments(): PolicyDocument[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getEffectiveStatus(document: PolicyDocument): DocumentStatus {
  if (document.status === "Em revisão") return "Em revisão";

  if (document.expirationDate) {
    const expiration = new Date(`${document.expirationDate}T23:59:59`);

    if (!isNaN(expiration.getTime()) && expiration < new Date()) {
      return "Vencida";
    }
  }

  return document.status;
}

function formatDate(value: string) {
  if (!value) return "Não informada";

  const date = new Date(`${value}T12:00:00`);

  if (isNaN(date.getTime())) return "Não informada";

  return date.toLocaleDateString("pt-BR");
}

function PoliticasNormas({ onBack }: Props) {
  const [documents, setDocuments] = useState<PolicyDocument[]>(readDocuments);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  }, [documents]);

  const documentsWithStatus = useMemo(
    () =>
      documents.map((document) => ({
        ...document,
        effectiveStatus: getEffectiveStatus(document),
      })),
    [documents]
  );

  const totalDocuments = documents.length;

  const activeDocuments = documentsWithStatus.filter(
    (document) => document.effectiveStatus === "Vigente"
  ).length;

  const reviewDocuments = documentsWithStatus.filter(
    (document) => document.effectiveStatus === "Em revisão"
  ).length;

  const expiredDocuments = documentsWithStatus.filter(
    (document) => document.effectiveStatus === "Vencida"
  ).length;

  const filteredDocuments = documentsWithStatus
    .filter((document) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        document.name.toLowerCase().includes(searchText) ||
        document.category.toLowerCase().includes(searchText) ||
        document.responsible.toLowerCase().includes(searchText);

      const matchesCategory =
        categoryFilter === "Todas" ||
        document.category === categoryFilter;

      const matchesStatus =
        statusFilter === "Todos" ||
        document.effectiveStatus === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  function openNewDocument() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEditDocument(document: PolicyDocument) {
    setEditingId(document.id);
    setForm({
      name: document.name,
      category: document.category,
      description: document.description,
      responsible: document.responsible,
      approvalDate: document.approvalDate,
      expirationDate: document.expirationDate,
      status: document.status,
    });
    setModalOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const documentData: PolicyDocument = {
      id: editingId || crypto.randomUUID(),
      ...form,
    };

    if (editingId) {
      setDocuments((current) =>
        current.map((document) =>
          document.id === editingId ? documentData : document
        )
      );
    } else {
      setDocuments((current) => [documentData, ...current]);
    }

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function deleteDocument(id: string) {
    const confirmed = window.confirm(
      "Tem certeza de que deseja excluir este documento?"
    );

    if (!confirmed) return;

    setDocuments((current) =>
      current.filter((document) => document.id !== id)
    );
  }

  return (
    <div className="policies-page">
      <header className="policies-header">
        <button className="policies-back" onClick={onBack}>
          <ArrowLeft size={18} />
          Voltar ao painel
        </button>

        <div className="policies-heading">
          <div>
            <div className="policies-eyebrow">
              <span />
              GOVERNANÇA E COMPLIANCE
            </div>
            <h1>Políticas e normas</h1>
            <p>
              Centralize e acompanhe os documentos e diretrizes institucionais.
            </p>
          </div>

          <button className="policies-primary-button" onClick={openNewDocument}>
            <Plus size={17} />
            Novo documento
          </button>
        </div>
      </header>

      <section className="policies-metrics">
        <div className="policies-metric-card">
          <div className="policies-metric-icon purple">
            <FileText size={20} />
          </div>
          <span>Total de documentos</span>
          <strong>{totalDocuments}</strong>
          <small>Documentos cadastrados</small>
        </div>

        <div className="policies-metric-card">
          <div className="policies-metric-icon green">
            <ShieldCheck size={20} />
          </div>
          <span>Vigentes</span>
          <strong>{activeDocuments}</strong>
          <small>Documentos dentro da validade</small>
        </div>

        <div className="policies-metric-card">
          <div className="policies-metric-icon blue">
            <Clock3 size={20} />
          </div>
          <span>Em revisão</span>
          <strong>{reviewDocuments}</strong>
          <small>Documentos em atualização</small>
        </div>

        <div className="policies-metric-card">
          <div className="policies-metric-icon orange">
            <AlertCircle size={20} />
          </div>
          <span>Vencidas</span>
          <strong>{expiredDocuments}</strong>
          <small>Documentos que exigem atenção</small>
        </div>
      </section>

      <section className="policies-panel">
        <div className="policies-panel-heading">
          <div>
            <h2>Documentos cadastrados</h2>
            <p>Consulte e gerencie políticas internas e normas regulatórias.</p>
          </div>
          <span className="policies-total-tag">
            {filteredDocuments.length} registros
          </span>
        </div>

        <div className="policies-filters">
          <div className="policies-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Buscar por documento, categoria ou responsável..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="Todas">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="Todos">Todos os status</option>
            <option value="Vigente">Vigente</option>
            <option value="Em revisão">Em revisão</option>
            <option value="Vencida">Vencida</option>
          </select>
        </div>

        {filteredDocuments.length > 0 ? (
          <div className="policies-table-wrapper">
            <table className="policies-table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Categoria</th>
                  <th>Responsável</th>
                  <th>Validade</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filteredDocuments.map((document) => (
                  <tr key={document.id}>
                    <td>
                      <div className="policies-document-cell">
                        <div className="policies-file-icon">
                          <FileText size={18} />
                        </div>
                        <div>
                          <strong>{document.name}</strong>
                          <small>
                            {document.description || "Sem descrição"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{document.category}</td>

                    <td>{document.responsible || "Não informado"}</td>

                    <td>
                      <span className="policies-date">
                        <CalendarDays size={14} />
                        {formatDate(document.expirationDate)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`policies-status ${document.effectiveStatus
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        <span />
                        {document.effectiveStatus}
                      </span>
                    </td>

                    <td>
                      <div className="policies-row-actions">
                        <button
                          aria-label="Editar documento"
                          title="Editar"
                          onClick={() => openEditDocument(document)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          aria-label="Excluir documento"
                          title="Excluir"
                          onClick={() => deleteDocument(document.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="policies-empty">
            <div>
              <FileText size={25} />
            </div>
            <strong>Nenhum documento encontrado</strong>
            <p>
              {documents.length === 0
                ? "Cadastre sua primeira política ou norma para começar o acompanhamento."
                : "Tente alterar os filtros ou os termos da busca."}
            </p>
            {documents.length === 0 && (
              <button
                className="policies-primary-button"
                onClick={openNewDocument}
              >
                <Plus size={16} />
                Cadastrar documento
              </button>
            )}
          </div>
        )}
      </section>

      <div className="policies-note">
        <CheckCircle2 size={17} />
        <span>
          Os registros são armazenados localmente neste navegador. Esta é uma
          versão demonstrativa, sem fluxo formal de aprovação documental.
        </span>
      </div>

      {modalOpen && (
        <div
          className="policies-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form className="policies-modal" onSubmit={handleSubmit}>
            <div className="policies-modal-header">
              <div>
                <h2>{editingId ? "Editar documento" : "Novo documento"}</h2>
                <p>Preencha as informações principais do documento.</p>
              </div>
              <button
                type="button"
                className="policies-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <div className="policies-form-grid">
              <label className="policies-field full">
                Nome do documento *
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Ex.: Política de Compliance"
                />
              </label>

              <label className="policies-field">
                Categoria *
                <select
                  required
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="policies-field">
                Responsável
                <input
                  value={form.responsible}
                  onChange={(event) =>
                    setForm({ ...form, responsible: event.target.value })
                  }
                  placeholder="Área ou responsável"
                />
              </label>

              <label className="policies-field">
                Data de aprovação
                <input
                  type="date"
                  value={form.approvalDate}
                  onChange={(event) =>
                    setForm({ ...form, approvalDate: event.target.value })
                  }
                />
              </label>

              <label className="policies-field">
                Data de validade / revisão
                <input
                  type="date"
                  value={form.expirationDate}
                  onChange={(event) =>
                    setForm({ ...form, expirationDate: event.target.value })
                  }
                />
              </label>

              <label className="policies-field">
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as DocumentStatus,
                    })
                  }
                >
                  <option value="Vigente">Vigente</option>
                  <option value="Em revisão">Em revisão</option>
                  <option value="Vencida">Vencida</option>
                </select>
              </label>

              <label className="policies-field full">
                Descrição / observações
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Descreva brevemente a finalidade do documento..."
                />
              </label>
            </div>

            <div className="policies-modal-footer">
              <button
                type="button"
                className="policies-cancel-button"
                onClick={() => setModalOpen(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="policies-primary-button">
                {editingId ? "Salvar alterações" : "Cadastrar documento"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default PoliticasNormas;
