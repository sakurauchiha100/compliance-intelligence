
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  ClipboardList,
  Search,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  X,
  CalendarDays,
  UserRound,
  FileText,
} from "lucide-react";
import "./PlanosAcao.css";

type ActionStatus =
  | "Não iniciada"
  | "Em andamento"
  | "Concluída"
  | "Atrasada";

type Assessment = {
  id: string;
  regulationId: string;
  regulationName: string;
  institution: string;
  obligation: string;
  impactDescription: string;
  areas: string;
  processes: string;
  controls: string;
  impactLevel: string;
  action: string;
  responsible: string;
  deadline: string;
  status: ActionStatus;
  notes: string;
};

type AssessmentWithStatus = Assessment & {
  effectiveStatus: ActionStatus;
};

const STORAGE_KEY = "compliance-intelligence-impact-assessments";

const statusOptions: ActionStatus[] = [
  "Não iniciada",
  "Em andamento",
  "Concluída",
  "Atrasada",
];

function loadActions(): Assessment[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Assessment =>
        item !== null &&
        typeof item === "object" &&
        typeof item.id === "string"
    );
  } catch {
    return [];
  }
}

function isOverdue(item: Assessment): boolean {
  if (!item.deadline || item.status === "Concluída") {
    return false;
  }

  const deadline = new Date(`${item.deadline}T23:59:59`);

  return !isNaN(deadline.getTime()) && deadline < new Date();
}

function getEffectiveStatus(item: Assessment): ActionStatus {
  if (item.status === "Concluída") return "Concluída";

  if (item.status === "Atrasada" || isOverdue(item)) {
    return "Atrasada";
  }

  return item.status || "Não iniciada";
}

function formatDate(value: string): string {
  if (!value) return "Sem prazo";

  const date = new Date(`${value}T12:00:00`);

  if (isNaN(date.getTime())) return "Sem prazo";

  return date.toLocaleDateString("pt-BR");
}

function statusClass(status: string): string {
  return status.toLowerCase().replaceAll(" ", "-");
}

export default function PlanosAcao({
  onBack,
}: {
  onBack: () => void;
}) {
  const [items, setItems] = useState<Assessment[]>(loadActions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [editing, setEditing] = useState<Assessment | null>(null);

  const [form, setForm] = useState({
    action: "",
    responsible: "",
    deadline: "",
    status: "Não iniciada" as ActionStatus,
    notes: "",
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Erro ao salvar planos de ação:", error);
    }
  }, [items]);

  const actions = useMemo<AssessmentWithStatus[]>(() => {
    return items.map((item) => ({
      ...item,
      effectiveStatus: getEffectiveStatus(item),
    }));
  }, [items]);

  const filtered = useMemo(() => {
    return actions.filter((item) => {
      const searchable = [
        item.regulationName,
        item.institution,
        item.obligation,
        item.action,
        item.responsible,
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(search.toLowerCase()) &&
        (statusFilter === "Todos" ||
          item.effectiveStatus === statusFilter)
      );
    });
  }, [actions, search, statusFilter]);

  const pending = actions.filter(
    (item) => item.effectiveStatus !== "Concluída"
  ).length;

  const overdue = actions.filter(
    (item) => item.effectiveStatus === "Atrasada"
  ).length;

  const completed = actions.filter(
    (item) => item.effectiveStatus === "Concluída"
  ).length;

  function openEdit(item: Assessment) {
    setEditing(item);

    setForm({
      action: item.action || "",
      responsible: item.responsible || "",
      deadline: item.deadline || "",
      status: getEffectiveStatus(item),
      notes: item.notes || "",
    });
  }

  function closeEdit() {
    setEditing(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editing) return;

    const updatedItems = items.map((item) =>
      item.id === editing.id
        ? {
            ...item,
            action: form.action,
            responsible: form.responsible,
            deadline: form.deadline,
            status: form.status,
            notes: form.notes,
          }
        : item
    );

    setItems(updatedItems);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedItems)
      );
    } catch (error) {
      console.error("Erro ao salvar alterações:", error);
    }

    closeEdit();
  }

  return (
    <div className="action-page">
      <div className="action-heading">
        <div>
          <button className="action-back" onClick={onBack}>
            <ArrowLeft size={15} />
            Voltar à visão geral
          </button>

          <div className="action-eyebrow">
            <span />
            INTELIGÊNCIA REGULATÓRIA
          </div>

          <h1>Planos de ação</h1>

          <p>
            Gerencie as providências, os responsáveis e os prazos
            de adequação regulatória.
          </p>
        </div>
      </div>

      <section className="action-notice">
        <ClipboardList size={21} />

        <div>
          <strong>Acompanhamento integrado</strong>
          <span>
            As ações exibidas aqui são originadas das análises de
            impacto. As alterações realizadas neste módulo também
            serão refletidas na análise original.
          </span>
        </div>
      </section>

      <section className="action-stats">
        <div className="action-stat">
          <span className="action-stat-icon purple">
            <ClipboardList size={19} />
          </span>
          <span>Total de ações</span>
          <strong>{items.length}</strong>
        </div>

        <div className="action-stat">
          <span className="action-stat-icon orange">
            <Clock3 size={19} />
          </span>
          <span>Ações pendentes</span>
          <strong>{pending}</strong>
        </div>

        <div className="action-stat">
          <span className="action-stat-icon red">
            <AlertTriangle size={19} />
          </span>
          <span>Ações atrasadas</span>
          <strong>{overdue}</strong>
        </div>

        <div className="action-stat">
          <span className="action-stat-icon green">
            <CheckCircle2 size={19} />
          </span>
          <span>Concluídas</span>
          <strong>{completed}</strong>
        </div>
      </section>

      <section className="action-panel">
        <div className="action-panel-heading">
          <div>
            <h2>Controle de providências</h2>
            <p>
              Consulte e atualize as ações relacionadas às obrigações
              regulatórias.
            </p>
          </div>
        </div>

        <div className="action-filters">
          <div className="action-search">
            <Search size={16} />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar ação, norma ou responsável..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="Todos">Todos os status</option>

            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="action-count">
          Exibindo <strong>{filtered.length}</strong> de{" "}
          <strong>{items.length}</strong> ações
        </div>

        {filtered.length > 0 ? (
          <div className="action-list">
            {filtered.map((item) => (
              <article className="action-item" key={item.id}>
                <div className="action-item-main">
                  <div className="action-item-icon">
                    <FileText size={18} />
                  </div>

                  <div className="action-item-content">
                    <span className="action-institution">
                      {item.institution || "Órgão não informado"}
                    </span>

                    <h3>
                      {item.action || "Providência não descrita"}
                    </h3>

                    <p>
                      {item.regulationName ||
                        item.obligation ||
                        "Obrigação não identificada"}
                    </p>

                    <div className="action-metadata">
                      <span>
                        <UserRound size={13} />
                        {item.responsible || "Responsável não definido"}
                      </span>

                      <span>
                        <CalendarDays size={13} />
                        {formatDate(item.deadline)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="action-item-side">
                  <span
                    className={`action-status ${statusClass(
                      item.effectiveStatus
                    )}`}
                  >
                    {item.effectiveStatus}
                  </span>

                  <button
                    className="action-edit"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil size={14} />
                    Atualizar
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="action-empty">
            <div>
              <ClipboardList size={26} />
            </div>

            <h3>
              {items.length > 0
                ? "Nenhuma ação encontrada"
                : "Nenhum plano de ação cadastrado"}
            </h3>

            <p>
              {items.length > 0
                ? "Altere os filtros ou os termos da pesquisa."
                : "As providências cadastradas nas análises de impacto aparecerão aqui automaticamente."}
            </p>
          </div>
        )}
      </section>

      <footer className="action-footer">
        <span>Compliance Intelligence · Planos de ação</span>
        <span>Dados integrados à Análise de Impacto.</span>
      </footer>

      {editing && (
        <div className="action-overlay" onClick={closeEdit}>
          <div
            className="action-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="action-modal-heading">
              <div>
                <span className="action-eyebrow">
                  ATUALIZAÇÃO DE PROVIDÊNCIA
                </span>

                <h2>Editar plano de ação</h2>

                <p>
                  Atualize os dados da ação e acompanhe sua execução.
                </p>
              </div>

              <button
                className="action-close"
                onClick={closeEdit}
                aria-label="Fechar"
              >
                <X size={19} />
              </button>
            </div>

            <div className="action-linked-regulation">
              <small>Norma / obrigação relacionada</small>
              <strong>
                {editing.regulationName ||
                  editing.obligation ||
                  "Não identificada"}
              </strong>
            </div>

            <form onSubmit={save}>
              <label>
                Providência / ação necessária
                <textarea
                  required
                  rows={3}
                  value={form.action}
                  onChange={(event) =>
                    setForm({ ...form, action: event.target.value })
                  }
                />
              </label>

              <div className="action-form-grid">
                <label>
                  Responsável
                  <input
                    value={form.responsible}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        responsible: event.target.value,
                      })
                    }
                    placeholder="Nome ou área responsável"
                  />
                </label>

                <label>
                  Prazo
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        deadline: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Status da ação
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as ActionStatus,
                    })
                  }
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Observações
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Registre atualizações ou informações complementares..."
                />
              </label>

              <div className="action-form-buttons">
                <button
                  type="button"
                  className="action-cancel"
                  onClick={closeEdit}
                >
                  Cancelar
                </button>

                <button type="submit" className="action-primary">
                  Salvar alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
