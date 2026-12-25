
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Plus, Search, ClipboardCheck, FileText, Pencil,
  Trash2, X, CalendarDays, ExternalLink, ShieldCheck,
  AlertTriangle, Clock3, CheckCircle2
} from "lucide-react";
import "./AnaliseImpacto.css";

type ImpactLevel = "Baixo" | "Médio" | "Alto" | "Crítico";
type ActionStatus = "Não iniciada" | "Em andamento" | "Concluída" | "Atrasada";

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
  impactLevel: ImpactLevel;
  action: string;
  responsible: string;
  deadline: string;
  status: ActionStatus;
  notes: string;
};

type RegulationOption = {
  id: string;
  title: string;
  number: string;
  institution: string;
};

const STORAGE_KEY = "compliance-intelligence-impact-assessments";
const REGULATIONS_KEY = "compliance-intelligence-regulations";

const emptyForm: Omit<Assessment, "id"> = {
  regulationId: "",
  regulationName: "",
  institution: "",
  obligation: "",
  impactDescription: "",
  areas: "",
  processes: "",
  controls: "",
  impactLevel: "Médio",
  action: "",
  responsible: "",
  deadline: "",
  status: "Não iniciada",
  notes: "",
};

const impactOptions: ImpactLevel[] = ["Baixo", "Médio", "Alto", "Crítico"];
const statusOptions: ActionStatus[] = ["Não iniciada", "Em andamento", "Concluída", "Atrasada"];

function loadAssessments(): Assessment[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function loadRegulations(): RegulationOption[] {
  try {
    const items = JSON.parse(localStorage.getItem(REGULATIONS_KEY) || "[]");
    return items.map((item: any) => ({
      id: item.id,
      title: item.title || "",
      number: item.number || "",
      institution: item.institution || "",
    }));
  } catch {
    return [];
  }
}

function dateLabel(value: string) {
  if (!value) return "Sem prazo";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export default function AnaliseImpacto({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<Assessment[]>(loadAssessments);
  const [regulations] = useState<RegulationOption[]>(loadRegulations);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Assessment | null>(null);
  const [detail, setDetail] = useState<Assessment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const selectedRegulation = regulations.find(
  (item) => item.id === form.regulationId
);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const filtered = useMemo(() => items.filter((item) => {
    const text = [
      item.regulationName, item.institution, item.obligation,
      item.areas, item.action, item.responsible
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase()) &&
      (levelFilter === "Todos" || item.impactLevel === levelFilter) &&
      (statusFilter === "Todos" || item.status === statusFilter);
  }), [items, search, levelFilter, statusFilter]);

  const pending = items.filter((item) => item.status !== "Concluída").length;
  const critical = items.filter((item) => item.impactLevel === "Crítico").length;
  const completed = items.filter((item) => item.status === "Concluída").length;

  function newAssessment() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function editAssessment(item: Assessment) {
    setEditing(item);
    setForm({
      regulationId: item.regulationId,
      regulationName: item.regulationName,
      institution: item.institution,
      obligation: item.obligation,
      impactDescription: item.impactDescription,
      areas: item.areas,
      processes: item.processes,
      controls: item.controls,
      impactLevel: item.impactLevel,
      action: item.action,
      responsible: item.responsible,
      deadline: item.deadline,
      status: item.status,
      notes: item.notes,
    });
    setDetail(null);
    setModalOpen(true);
  }

  function chooseRegulation(id: string) {
    const regulation = regulations.find((item) => item.id === id);
    setForm((current) => ({
      ...current,
      regulationId: id,
      regulationName: regulation
        ? `${regulation.number ? regulation.number + " — " : ""}${regulation.title}`
        : "",
      institution: regulation?.institution || "",
    }));
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const record: Assessment = {
      ...form,
      id: editing?.id || String(Date.now()),
    };

    if (editing) {
      setItems((current) => current.map((item) =>
        item.id === editing.id ? record : item
      ));
    } else {
      setItems((current) => [record, ...current]);
    }

    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  }

  function remove(id: string) {
    if (!window.confirm("Deseja excluir esta análise de impacto?")) return;
    setItems((current) => current.filter((item) => item.id !== id));
    setDetail(null);
  }

  function statusClass(value: string) {
    return value.toLowerCase().replaceAll(" ", "-");
  }

  return (
    <div className="impact-page">
      <div className="impact-heading">
        <div>
          <button className="impact-back" onClick={onBack}>
            <ArrowLeft size={15} /> Voltar à visão geral
          </button>
          <div className="impact-eyebrow"><span /> INTELIGÊNCIA REGULATÓRIA</div>
          <h1>Análise de impacto regulatório</h1>
          <p>Identifique impactos, avalie obrigações e acompanhe planos de adequação.</p>
        </div>
        <button className="impact-primary" onClick={newAssessment}>
          <Plus size={17} /> Nova análise
        </button>
      </div>

      <div className="impact-notice">
        <ClipboardCheck size={20} />
        <div>
          <strong>Gestão de obrigações e adequações</strong>
          <span>Registre os impactos identificados e acompanhe as providências necessárias para cada obrigação regulatória.</span>
        </div>
      </div>

      <div className="impact-stats">
        <div className="impact-stat">
          <span className="impact-stat-icon purple"><FileText size={18} /></span>
          <span>Análises registradas</span>
          <strong>{items.length}</strong>
        </div>
        <div className="impact-stat">
          <span className="impact-stat-icon orange"><Clock3 size={18} /></span>
          <span>Ações pendentes</span>
          <strong>{pending}</strong>
        </div>
        <div className="impact-stat">
          <span className="impact-stat-icon red"><AlertTriangle size={18} /></span>
          <span>Impactos críticos</span>
          <strong>{critical}</strong>
        </div>
        <div className="impact-stat">
          <span className="impact-stat-icon green"><CheckCircle2 size={18} /></span>
          <span>Adequações concluídas</span>
          <strong>{completed}</strong>
        </div>
      </div>

      <section className="impact-panel">
        <div className="impact-panel-heading">
          <div>
            <h2>Registro de impactos e adequações</h2>
            <p>Consulte as avaliações e acompanhe os planos de ação.</p>
          </div>
        </div>

        <div className="impact-filters">
          <div className="impact-search">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar norma, obrigação, área ou responsável..." />
          </div>
          <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            <option value="Todos">Todos os impactos</option>
            {impactOptions.map((value) => <option key={value}>{value}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="Todos">Todos os status</option>
            {statusOptions.map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>

        <div className="impact-count">
          Exibindo <strong>{filtered.length}</strong> de <strong>{items.length}</strong> análises
        </div>

        {filtered.length ? (
          <div className="impact-table-wrap">
            <table className="impact-table">
              <thead>
                <tr>
                  <th>NORMA / OBRIGAÇÃO</th>
                  <th>ÁREAS IMPACTADAS</th>
                  <th>NÍVEL DE IMPACTO</th>
                  <th>RESPONSÁVEL</th>
                  <th>PRAZO</th>
                  <th>STATUS</th>
                  <th>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.regulationName || "Norma não vinculada"}</strong>
                      <span>{item.obligation}</span>
                    </td>
                    <td>{item.areas || "Não informado"}</td>
                    <td><span className={`impact-level ${statusClass(item.impactLevel)}`}>{item.impactLevel}</span></td>
                    <td>{item.responsible || "Não definido"}</td>
                    <td>{dateLabel(item.deadline)}</td>
                    <td><span className={`impact-status ${statusClass(item.status)}`}>{item.status}</span></td>
                    <td>
                      <div className="impact-actions">
                        <button title="Ver detalhes" onClick={() => setDetail(item)}><FileText size={15} /></button>
                        <button title="Editar" onClick={() => editAssessment(item)}><Pencil size={15} /></button>
                        <button title="Excluir" onClick={() => remove(item.id)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="impact-empty">
            <div><ClipboardCheck size={25} /></div>
            <h3>{items.length ? "Nenhuma análise encontrada" : "Nenhuma análise cadastrada"}</h3>
            <p>{items.length ? "Altere os filtros ou a pesquisa." : "Crie sua primeira análise para registrar os impactos de uma obrigação regulatória."}</p>
            {!items.length && <button className="impact-primary" onClick={newAssessment}><Plus size={16} /> Criar primeira análise</button>}
          </div>
        )}
      </section>

      <div className="impact-footer">
        <span>Compliance Intelligence · Análise de impacto</span>
        <span>Registros salvos neste navegador.</span>
      </div>

      {modalOpen && (
        <div className="impact-overlay" onClick={() => setModalOpen(false)}>
          <div className="impact-modal" onClick={(e) => e.stopPropagation()}>
            <div className="impact-modal-heading">
              <div>
                <span className="impact-eyebrow">AVALIAÇÃO REGULATÓRIA</span>
                <h2>{editing ? "Editar análise" : "Nova análise de impacto"}</h2>
                <p>Preencha as informações da obrigação e seu plano de adequação.</p>
              </div>
              <button className="impact-close" onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>

            <form onSubmit={save}>
              <div className="impact-form-section">1. Identificação da obrigação</div>
              <label>
  Norma do Monitor Regulatório
  <select
    value={form.regulationId}
    onChange={(e) => chooseRegulation(e.target.value)}
  >
    <option value="">Selecionar norma cadastrada (opcional)</option>

    {regulations.map((reg) => (
      <option key={reg.id} value={reg.id}>
        {reg.number ? reg.number + " — " : ""}
        {reg.title}
      </option>
    ))}
  </select>
</label>

{selectedRegulation && (
  <div className="selected-regulation-card">
    <div className="selected-regulation-header">
      <ShieldCheck size={17} />
      <strong>Norma vinculada ao Monitor Regulatório</strong>
    </div>

    <div className="selected-regulation-details">
      <div>
        <small>Órgão emissor</small>
        <strong>{selectedRegulation.institution}</strong>
      </div>

      <div>
        <small>Número / identificação</small>
        <strong>{selectedRegulation.number || "Não informado"}</strong>
      </div>

      <div>
        <small>Título da norma</small>
        <strong>{selectedRegulation.title}</strong>
      </div>
    </div>
  </div>
)}

{regulations.length === 0 && (
  <p className="impact-hint">
    Você ainda não cadastrou normas no Monitor Regulatório.
    É possível registrar a análise sem vinculá-la a uma norma.
  </p>
)}
              <label>Identificação da norma, caso não esteja cadastrada
                <input value={form.regulationName} onChange={(e) => setForm({ ...form, regulationName: e.target.value, regulationId: "" })}
                  placeholder="Ex.: Resolução CMN nº..." />
              </label>
              <label>Obrigação regulatória identificada *
                <textarea required rows={3} value={form.obligation}
                  onChange={(e) => setForm({ ...form, obligation: e.target.value })}
                  placeholder="Descreva o requisito ou obrigação que a empresa deverá cumprir..." />
              </label>
              <label>Descrição do impacto para a empresa
                <textarea rows={3} value={form.impactDescription}
                  onChange={(e) => setForm({ ...form, impactDescription: e.target.value })}
                  placeholder="Explique como a obrigação pode afetar a instituição..." />
              </label>

              <div className="impact-form-section">2. Avaliação do impacto</div>
              <div className="impact-form-grid">
                <label>Áreas impactadas
                  <input value={form.areas} onChange={(e) => setForm({ ...form, areas: e.target.value })}
                    placeholder="Ex.: Compliance, Jurídico, TI" />
                </label>
                <label>Processos afetados
                  <input value={form.processes} onChange={(e) => setForm({ ...form, processes: e.target.value })}
                    placeholder="Ex.: Gestão de terceiros" />
                </label>
              </div>
              <label>Controles internos a revisar
                <textarea rows={2} value={form.controls} onChange={(e) => setForm({ ...form, controls: e.target.value })}
                  placeholder="Descreva controles, políticas ou procedimentos envolvidos..." />
              </label>
              <label>Nível de impacto
                <select value={form.impactLevel} onChange={(e) => setForm({ ...form, impactLevel: e.target.value as ImpactLevel })}>
                  {impactOptions.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>

              <div className="impact-form-section">3. Plano de adequação</div>
              <label>Providência / ação necessária *
                <textarea required rows={3} value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })}
                  placeholder="Descreva a medida necessária para adequação..." />
              </label>
              <div className="impact-form-grid">
                <label>Responsável
                  <input value={form.responsible} onChange={(e) => setForm({ ...form, responsible: e.target.value })}
                    placeholder="Nome ou área responsável" />
                </label>
                <label>Prazo de adequação
                  <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </label>
              </div>
              <label>Status do plano
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ActionStatus })}>
                  {statusOptions.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label>Observações
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Informações complementares..." />
              </label>
              <div className="impact-form-actions">
                <button type="button" className="impact-cancel" onClick={() => setModalOpen(false)}>Cancelar</button>
                <button type="submit" className="impact-primary">Salvar análise</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detail && (
        <div className="impact-overlay" onClick={() => setDetail(null)}>
          <div className="impact-modal impact-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="impact-modal-heading">
              <div>
                <span className="impact-eyebrow">DETALHES DA AVALIAÇÃO</span>
                <h2>{detail.regulationName || "Análise sem norma vinculada"}</h2>
                <p>{detail.institution}</p>
              </div>
              <button className="impact-close" onClick={() => setDetail(null)}><X size={19} /></button>
            </div>
            <div className="impact-detail-content">
              <span className={`impact-level ${statusClass(detail.impactLevel)}`}>Impacto {detail.impactLevel}</span>
              <h3>Obrigação regulatória</h3><p>{detail.obligation}</p>
              <h3>Impacto identificado</h3><p>{detail.impactDescription || "Não informado."}</p>
              <div className="impact-detail-grid">
                <div><small>Áreas impactadas</small><strong>{detail.areas || "Não informado"}</strong></div>
                <div><small>Processos afetados</small><strong>{detail.processes || "Não informado"}</strong></div>
                <div><small>Controles a revisar</small><strong>{detail.controls || "Não informado"}</strong></div>
                <div><small>Responsável</small><strong>{detail.responsible || "Não definido"}</strong></div>
                <div><small>Prazo</small><strong>{dateLabel(detail.deadline)}</strong></div>
                <div><small>Status</small><strong>{detail.status}</strong></div>
              </div>
              <h3>Providência necessária</h3><p>{detail.action}</p>
              <h3>Observações</h3><p>{detail.notes || "Nenhuma observação."}</p>
            </div>
            <div className="impact-form-actions">
              <button className="impact-cancel" onClick={() => remove(detail.id)}><Trash2 size={15} /> Excluir</button>
              <button className="impact-primary" onClick={() => editAssessment(detail)}><Pencil size={15} /> Editar análise</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
