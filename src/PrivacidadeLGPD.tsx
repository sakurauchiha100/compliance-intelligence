import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  ShieldCheck,
  Database,
  ClipboardCheck,
  Pencil,
  Trash2,
  X,
  Users,
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
} from "lucide-react";
import "./PrivacidadeLGPD.css";

type ProcessingStatus = "Mapeado" | "Em revisão" | "Pendente";
type ControlStatus = "Atendido" | "Parcialmente atendido" | "Não atendido";

type Processing = {
  id: string;
  name: string;
  area: string;
  purpose: string;
  dataTypes: string;
  legalBasis: string;
  sharing: string;
  status: ProcessingStatus;
  notes: string;
};

type PrivacyControl = {
  id: string;
  name: string;
  category: string;
  responsible: string;
  status: ControlStatus;
  evidence: string;
};

type Tab = "overview" | "inventory" | "controls";
type Modal = "processing" | "control" | null;

const INVENTORY_KEY = "compliance-intelligence-privacy-inventory";
const CONTROLS_KEY = "compliance-intelligence-privacy-controls";

const demoInventory: Processing[] = [
  {
    id: "demo-1",
    name: "Cadastro e relacionamento com clientes",
    area: "Comercial",
    purpose: "Identificação, cadastro e manutenção do relacionamento com clientes.",
    dataTypes: "Nome, CPF, endereço, telefone e e-mail",
    legalBasis: "Execução de contrato",
    sharing: "Sistemas internos e prestadores de tecnologia",
    status: "Mapeado",
    notes: "Registro demonstrativo para apresentação do módulo.",
  },
  {
    id: "demo-2",
    name: "Gestão de colaboradores",
    area: "Recursos Humanos",
    purpose: "Administração do vínculo trabalhista e da folha de pagamento.",
    dataTypes: "Dados cadastrais, profissionais e bancários",
    legalBasis: "Cumprimento de obrigação legal",
    sharing: "Folha de pagamento e fornecedores de benefícios",
    status: "Em revisão",
    notes: "Registro demonstrativo para apresentação do módulo.",
  },
  {
    id: "demo-3",
    name: "Atendimento ao titular",
    area: "Compliance",
    purpose: "Recebimento e tratamento de solicitações relacionadas a dados pessoais.",
    dataTypes: "Dados de identificação e informações da solicitação",
    legalBasis: "Cumprimento de obrigação legal e regulatória",
    sharing: "Áreas internas responsáveis pelo atendimento",
    status: "Pendente",
    notes: "Registro demonstrativo para apresentação do módulo.",
  },
];

const demoControls: PrivacyControl[] = [
  {
    id: "control-1",
    name: "Aviso de privacidade disponível",
    category: "Transparência",
    responsible: "Jurídico / Compliance",
    status: "Atendido",
    evidence: "Aviso de privacidade publicado nos canais institucionais.",
  },
  {
    id: "control-2",
    name: "Processo para atendimento dos direitos dos titulares",
    category: "Direitos dos titulares",
    responsible: "Privacidade",
    status: "Parcialmente atendido",
    evidence: "Fluxo interno documentado; revisão periódica pendente.",
  },
  {
    id: "control-3",
    name: "Inventário de operações de tratamento atualizado",
    category: "Governança",
    responsible: "Compliance",
    status: "Não atendido",
    evidence: "Necessário validar informações com as áreas de negócio.",
  },
  {
    id: "control-4",
    name: "Acesso restrito a dados pessoais",
    category: "Segurança",
    responsible: "Tecnologia",
    status: "Atendido",
    evidence: "Acessos concedidos conforme perfil de usuário.",
  },
];

function readList<T,>(key: string, fallback: T[]): T[] {
  try {
    const value = localStorage.getItem(key);
    if (!value) return fallback;
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

const emptyProcessing: Processing = {
  id: "",
  name: "",
  area: "",
  purpose: "",
  dataTypes: "",
  legalBasis: "Execução de contrato",
  sharing: "",
  status: "Pendente",
  notes: "",
};

const emptyControl: PrivacyControl = {
  id: "",
  name: "",
  category: "Governança",
  responsible: "",
  status: "Não atendido",
  evidence: "",
};

function PrivacidadeLGPD({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [inventory, setInventory] = useState<Processing[]>(() =>
    readList(INVENTORY_KEY, demoInventory)
  );
  const [controls, setControls] = useState<PrivacyControl[]>(() =>
    readList(CONTROLS_KEY, demoControls)
  );
  const [search, setSearch] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState("Todos");
  const [controlFilter, setControlFilter] = useState("Todos");
  const [modal, setModal] = useState<Modal>(null);
  const [processingForm, setProcessingForm] =
    useState<Processing>(emptyProcessing);
  const [controlForm, setControlForm] =
    useState<PrivacyControl>(emptyControl);

  useEffect(() => {
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem(CONTROLS_KEY, JSON.stringify(controls));
  }, [controls]);

  const mappedCount = inventory.filter((item) => item.status === "Mapeado").length;
  const reviewCount = inventory.filter((item) => item.status === "Em revisão").length;
  const pendingCount = inventory.filter((item) => item.status === "Pendente").length;
  const attendedCount = controls.filter((item) => item.status === "Atendido").length;
  const controlScore = controls.length
    ? Math.round((attendedCount / controls.length) * 100)
    : 0;

  const filteredInventory = useMemo(() => {
    const term = search.toLowerCase();
    return inventory.filter((item) => {
      const matchesSearch =
        `${item.name} ${item.area} ${item.purpose} ${item.dataTypes}`
          .toLowerCase()
          .includes(term);
      const matchesStatus =
        inventoryFilter === "Todos" || item.status === inventoryFilter;
      return matchesSearch && matchesStatus;
    });
  }, [inventory, search, inventoryFilter]);

  const filteredControls = useMemo(() => {
    const term = search.toLowerCase();
    return controls.filter((item) => {
      const matchesSearch =
        `${item.name} ${item.category} ${item.responsible}`
          .toLowerCase()
          .includes(term);
      const matchesStatus =
        controlFilter === "Todos" || item.status === controlFilter;
      return matchesSearch && matchesStatus;
    });
  }, [controls, search, controlFilter]);

  function openProcessing(item?: Processing) {
    setProcessingForm(item ? { ...item } : { ...emptyProcessing });
    setModal("processing");
  }

  function openControl(item?: PrivacyControl) {
    setControlForm(item ? { ...item } : { ...emptyControl });
    setModal("control");
  }

  function saveProcessing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const record = {
      ...processingForm,
      id: processingForm.id || crypto.randomUUID(),
    };
    setInventory((current) =>
      processingForm.id
        ? current.map((item) => (item.id === record.id ? record : item))
        : [record, ...current]
    );
    setModal(null);
  }

  function saveControl(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const record = {
      ...controlForm,
      id: controlForm.id || crypto.randomUUID(),
    };
    setControls((current) =>
      controlForm.id
        ? current.map((item) => (item.id === record.id ? record : item))
        : [record, ...current]
    );
    setModal(null);
  }

  function deleteProcessing(id: string) {
    if (window.confirm("Deseja excluir este registro do inventário?")) {
      setInventory((current) => current.filter((item) => item.id !== id));
    }
  }

  function deleteControl(id: string) {
    if (window.confirm("Deseja excluir este controle?")) {
      setControls((current) => current.filter((item) => item.id !== id));
    }
  }

  function statusClass(status: string) {
    if (status === "Mapeado" || status === "Atendido") return "done";
    if (status === "Em revisão" || status === "Parcialmente atendido") return "review";
    return "pending";
  }

  return (
    <main className="privacy-page">
      <button className="privacy-back" onClick={onBack}>
        <ArrowLeft size={14} /> Voltar à visão geral
      </button>

      <header className="privacy-heading">
        <div>
          <div className="privacy-eyebrow"><span /> GOVERNANÇA DE DADOS E PRIVACIDADE</div>
          <h1>Privacidade e LGPD</h1>
          <p>Visão demonstrativa do inventário de dados pessoais e dos controles de privacidade.</p>
        </div>
        <div className="privacy-heading-actions">
          {tab === "inventory" && (
            <button className="privacy-primary" onClick={() => openProcessing()}>
              <Plus size={15} /> Novo tratamento
            </button>
          )}
          {tab === "controls" && (
            <button className="privacy-primary" onClick={() => openControl()}>
              <Plus size={15} /> Novo controle
            </button>
          )}
        </div>
      </header>

      <nav className="privacy-tabs">
        <button className={tab === "overview" ? "active" : ""} onClick={() => { setTab("overview"); setSearch(""); }}>
          <ShieldCheck size={14} /> Visão geral
        </button>
        <button className={tab === "inventory" ? "active" : ""} onClick={() => { setTab("inventory"); setSearch(""); }}>
          <Database size={14} /> Inventário de dados
        </button>
        <button className={tab === "controls" ? "active" : ""} onClick={() => { setTab("controls"); setSearch(""); }}>
          <ClipboardCheck size={14} /> Controles de privacidade
        </button>
      </nav>

      <section className="privacy-notice">
        <ShieldCheck size={21} />
        <div>
          <strong>Ambiente demonstrativo</strong>
          <span>Os dados apresentados são fictícios e servem para demonstrar funcionalidades de governança e acompanhamento de privacidade.</span>
        </div>
      </section>

      {tab === "overview" && (
        <>
          <section className="privacy-stats">
            <Stat icon={<Database size={18} />} color="purple" label="Operações mapeadas" value={String(mappedCount)} />
            <Stat icon={<Clock3 size={18} />} color="orange" label="Em revisão" value={String(reviewCount)} />
            <Stat icon={<AlertCircle size={18} />} color="blue" label="Pendentes" value={String(pendingCount)} />
            <Stat icon={<ShieldCheck size={18} />} color="green" label="Controles atendidos" value={`${controlScore}%`} />
          </section>

          <section className="privacy-overview-grid">
            <div className="privacy-panel">
              <div className="privacy-panel-title">
                <div><h2>Inventário de dados pessoais</h2><p>Operações de tratamento cadastradas</p></div>
                <button className="privacy-link" onClick={() => setTab("inventory")}>Ver inventário <ArrowLeft size={13} /></button>
              </div>
              <div className="privacy-progress-summary">
                <div className="privacy-progress-number"><strong>{inventory.length}</strong><span>operações registradas</span></div>
                <div className="privacy-progress-track"><div style={{ width: `${inventory.length ? (mappedCount / inventory.length) * 100 : 0}%` }} /></div>
                <div className="privacy-legend">
                  <span><i className="dot-green" /> {mappedCount} mapeadas</span>
                  <span><i className="dot-orange" /> {reviewCount} em revisão</span>
                  <span><i className="dot-red" /> {pendingCount} pendentes</span>
                </div>
              </div>
              <div className="privacy-mini-list">
                {inventory.slice(0, 4).map((item) => (
                  <div key={item.id}>
                    <div className="privacy-mini-icon"><Database size={15} /></div>
                    <div><strong>{item.name}</strong><span>{item.area}</span></div>
                    <span className={`privacy-status ${statusClass(item.status)}`}>{item.status}</span>
                  </div>
                ))}
                {inventory.length === 0 && <p className="privacy-empty">Nenhuma operação cadastrada.</p>}
              </div>
            </div>

            <div className="privacy-panel">
              <div className="privacy-panel-title">
                <div><h2>Controles de privacidade</h2><p>Acompanhamento demonstrativo de práticas e salvaguardas</p></div>
                <button className="privacy-link" onClick={() => setTab("controls")}>Ver controles <ArrowLeft size={13} /></button>
              </div>
              <div className="privacy-control-score">
                <div className="privacy-score-ring" style={{ background: `conic-gradient(#8069d5 ${controlScore}%, #f0eef5 0)` }}>
                  <div><strong>{controlScore}%</strong><span>Atendidos</span></div>
                </div>
                <div className="privacy-score-details">
                  <strong>{attendedCount} de {controls.length}</strong>
                  <span>controles atendidos</span>
                  <small>Percentual demonstrativo, baseado nos registros deste módulo.</small>
                </div>
              </div>
              <div className="privacy-control-breakdown">
                <span><i className="dot-green" /> Atendidos <strong>{attendedCount}</strong></span>
                <span><i className="dot-orange" /> Parcialmente atendidos <strong>{controls.filter((item) => item.status === "Parcialmente atendido").length}</strong></span>
                <span><i className="dot-red" /> Não atendidos <strong>{controls.filter((item) => item.status === "Não atendido").length}</strong></span>
              </div>
            </div>
          </section>
        </>
      )}

      {tab === "inventory" && (
        <section className="privacy-panel privacy-list-panel">
          <div className="privacy-panel-title">
            <div><h2>Inventário de operações de tratamento</h2><p>Registro resumido das atividades que envolvem dados pessoais.</p></div>
            <span className="privacy-total">{inventory.length} registros</span>
          </div>
          <div className="privacy-filters">
            <div className="privacy-search"><Search size={15} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar operação, área ou finalidade..." /></div>
            <select value={inventoryFilter} onChange={(e) => setInventoryFilter(e.target.value)}>
              <option>Todos</option><option>Mapeado</option><option>Em revisão</option><option>Pendente</option>
            </select>
          </div>
          <div className="privacy-record-list">
            {filteredInventory.map((item) => (
              <article className="privacy-record" key={item.id}>
                <div className="privacy-record-icon"><Database size={18} /></div>
                <div className="privacy-record-main">
                  <div className="privacy-record-meta"><span>{item.area}</span><span>·</span><span>{item.legalBasis}</span></div>
                  <h3>{item.name}</h3>
                  <p>{item.purpose}</p>
                  <div className="privacy-record-tags"><span><Users size={12} /> {item.dataTypes}</span><span><FileText size={12} /> Compartilhamento: {item.sharing || "Não informado"}</span></div>
                </div>
                <div className="privacy-record-side">
                  <span className={`privacy-status ${statusClass(item.status)}`}>{item.status}</span>
                  <div className="privacy-row-actions">
                    <button aria-label="Editar operação" onClick={() => openProcessing(item)}><Pencil size={14} /></button>
                    <button aria-label="Excluir operação" onClick={() => deleteProcessing(item.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              </article>
            ))}
            {filteredInventory.length === 0 && <p className="privacy-empty">Nenhuma operação encontrada.</p>}
          </div>
        </section>
      )}

      {tab === "controls" && (
        <section className="privacy-panel privacy-list-panel">
          <div className="privacy-panel-title">
            <div><h2>Controles de privacidade</h2><p>Práticas e medidas organizacionais relacionadas à proteção de dados.</p></div>
            <span className="privacy-total">{controls.length} controles</span>
          </div>
          <div className="privacy-filters">
            <div className="privacy-search"><Search size={15} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar controle, categoria ou responsável..." /></div>
            <select value={controlFilter} onChange={(e) => setControlFilter(e.target.value)}>
              <option>Todos</option><option>Atendido</option><option>Parcialmente atendido</option><option>Não atendido</option>
            </select>
          </div>
          <div className="privacy-record-list">
            {filteredControls.map((item) => (
              <article className="privacy-record" key={item.id}>
                <div className="privacy-record-icon"><ClipboardCheck size={18} /></div>
                <div className="privacy-record-main">
                  <div className="privacy-record-meta"><span>{item.category}</span></div>
                  <h3>{item.name}</h3>
                  <p>{item.evidence || "Nenhuma evidência registrada."}</p>
                  <div className="privacy-record-tags"><span><Users size={12} /> Responsável: {item.responsible || "Não definido"}</span></div>
                </div>
                <div className="privacy-record-side">
                  <span className={`privacy-status ${statusClass(item.status)}`}>{item.status}</span>
                  <div className="privacy-row-actions">
                    <button aria-label="Editar controle" onClick={() => openControl(item)}><Pencil size={14} /></button>
                    <button aria-label="Excluir controle" onClick={() => deleteControl(item.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              </article>
            ))}
            {filteredControls.length === 0 && <p className="privacy-empty">Nenhum controle encontrado.</p>}
          </div>
        </section>
      )}

      <footer className="privacy-footer">
        <span>Compliance Intelligence · Privacidade e LGPD</span>
        <span>Dados demonstrativos armazenados neste navegador.</span>
      </footer>

      {modal === "processing" && (
        <div className="privacy-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <section className="privacy-modal">
            <div className="privacy-modal-heading">
              <div><h2>{processingForm.id ? "Editar operação" : "Nova operação de tratamento"}</h2><p>Preencha as informações principais do inventário.</p></div>
              <button className="privacy-close" onClick={() => setModal(null)} aria-label="Fechar"><X size={17} /></button>
            </div>
            <form onSubmit={saveProcessing}>
              <label>Nome da operação<input required value={processingForm.name} onChange={(e) => setProcessingForm({ ...processingForm, name: e.target.value })} placeholder="Ex.: Cadastro de clientes" /></label>
              <div className="privacy-form-grid">
                <label>Área responsável<input required value={processingForm.area} onChange={(e) => setProcessingForm({ ...processingForm, area: e.target.value })} placeholder="Ex.: Comercial" /></label>
                <label>Status<select value={processingForm.status} onChange={(e) => setProcessingForm({ ...processingForm, status: e.target.value as ProcessingStatus })}><option>Mapeado</option><option>Em revisão</option><option>Pendente</option></select></label>
              </div>
              <label>Finalidade do tratamento<textarea required value={processingForm.purpose} onChange={(e) => setProcessingForm({ ...processingForm, purpose: e.target.value })} rows={2} /></label>
              <label>Tipos de dados pessoais<input value={processingForm.dataTypes} onChange={(e) => setProcessingForm({ ...processingForm, dataTypes: e.target.value })} placeholder="Ex.: Nome, CPF e e-mail" /></label>
              <div className="privacy-form-grid">
                <label>Base legal<select value={processingForm.legalBasis} onChange={(e) => setProcessingForm({ ...processingForm, legalBasis: e.target.value })}><option>Execução de contrato</option><option>Cumprimento de obrigação legal</option><option>Legítimo interesse</option><option>Consentimento</option><option>Exercício regular de direitos</option><option>Outra hipótese legal</option></select></label>
                <label>Compartilhamento<input value={processingForm.sharing} onChange={(e) => setProcessingForm({ ...processingForm, sharing: e.target.value })} placeholder="Áreas ou terceiros envolvidos" /></label>
              </div>
              <label>Observações<textarea rows={2} value={processingForm.notes} onChange={(e) => setProcessingForm({ ...processingForm, notes: e.target.value })} /></label>
              <div className="privacy-form-actions"><button type="button" className="privacy-secondary" onClick={() => setModal(null)}>Cancelar</button><button type="submit" className="privacy-primary">Salvar operação</button></div>
            </form>
          </section>
        </div>
      )}

      {modal === "control" && (
        <div className="privacy-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <section className="privacy-modal">
            <div className="privacy-modal-heading">
              <div><h2>{controlForm.id ? "Editar controle" : "Novo controle"}</h2><p>Cadastre uma prática ou medida de privacidade.</p></div>
              <button className="privacy-close" onClick={() => setModal(null)} aria-label="Fechar"><X size={17} /></button>
            </div>
            <form onSubmit={saveControl}>
              <label>Nome do controle<input required value={controlForm.name} onChange={(e) => setControlForm({ ...controlForm, name: e.target.value })} placeholder="Ex.: Aviso de privacidade disponível" /></label>
              <div className="privacy-form-grid">
                <label>Categoria<select value={controlForm.category} onChange={(e) => setControlForm({ ...controlForm, category: e.target.value })}><option>Governança</option><option>Transparência</option><option>Segurança</option><option>Direitos dos titulares</option><option>Gestão de terceiros</option><option>Treinamento</option></select></label>
                <label>Status<select value={controlForm.status} onChange={(e) => setControlForm({ ...controlForm, status: e.target.value as ControlStatus })}><option>Atendido</option><option>Parcialmente atendido</option><option>Não atendido</option></select></label>
              </div>
              <label>Responsável<input value={controlForm.responsible} onChange={(e) => setControlForm({ ...controlForm, responsible: e.target.value })} placeholder="Área ou responsável" /></label>
              <label>Evidência / observação<textarea rows={3} value={controlForm.evidence} onChange={(e) => setControlForm({ ...controlForm, evidence: e.target.value })} placeholder="Descreva brevemente a evidência do controle." /></label>
              <div className="privacy-form-actions"><button type="button" className="privacy-secondary" onClick={() => setModal(null)}>Cancelar</button><button type="submit" className="privacy-primary">Salvar controle</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function Stat({ icon, color, label, value }: { icon: React.ReactNode; color: string; label: string; value: string }) {
  return <article className="privacy-stat"><span className={`privacy-stat-icon ${color}`}>{icon}</span><span>{label}</span><strong>{value}</strong></article>;
}

export default PrivacidadeLGPD;
