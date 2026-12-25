
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import PrivacidadeLGPD from "./PrivacidadeLGPD";
import MonitorRegulatorio from "./MonitorRegulatorio";
import PoliticasNormas from "./PoliticasNormas";
import AnaliseImpacto from "./AnaliseImpacto";
import PlanosAcao from "./PlanosAcao";

import {
  LayoutDashboard,
  Landmark,
  ShieldCheck,
  LockKeyhole,
  ClipboardList,
  ClipboardCheck,
  FileText,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Clock3,
  CircleAlert,
  CheckCircle2,
  CalendarDays,
  Plus,
  Menu,
  X,
  Activity,
  Settings,
  HelpCircle,
  ExternalLink,
} from "lucide-react";

import "./App.css";

const REGULATIONS_STORAGE_KEY = "compliance-intelligence-regulations";
const IMPACT_STORAGE_KEY = "compliance-intelligence-impact-assessments";

type Regulation = {
  id: string;
  institution: string;
  number: string;
  title: string;
  publicationDate: string;
  subject?: string;
  status: string;
  officialUrl?: string;
  notes?: string;
};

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

type DashboardData = {
  regulations: Regulation[];
  assessments: Assessment[];
};

function readStorage<T,>(key: string): T[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getDashboardData(): DashboardData {
  return {
    regulations: readStorage<Regulation>(REGULATIONS_STORAGE_KEY),
    assessments: readStorage<Assessment>(IMPACT_STORAGE_KEY),
  };
}

function getPeriodDays(period: string): number {
  if (period === "Últimos 7 dias") return 7;
  if (period === "Últimos 90 dias") return 90;
  return 30;
}

function isWithinPeriod(dateValue: string, period: string): boolean {
  if (!dateValue) return false;

  const date = new Date(`${dateValue}T12:00:00`);

  if (isNaN(date.getTime())) return false;

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - getPeriodDays(period));
  startDate.setHours(0, 0, 0, 0);

  return date >= startDate && date <= today;
}

function formatDate(dateValue: string): string {
  if (!dateValue) return "Data não informada";

  const date = new Date(`${dateValue}T12:00:00`);

  if (isNaN(date.getTime())) return "Data não informada";

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInstitutionGroup(institution: string): string {
  const normalized = (institution || "").toLowerCase();

  if (
    normalized.includes("banco central") ||
    normalized.includes("bacen")
  ) {
    return "BACEN";
  }

  if (
    normalized.includes("conselho monetário") ||
    normalized.includes("cmn")
  ) {
    return "CMN";
  }

  if (
    normalized.includes("autoridade nacional") ||
    normalized.includes("anpd") ||
    normalized.includes("proteção de dados")
  ) {
    return "ANPD / LGPD";
  }

  return "Outros";
}

function getInstitutionAcronym(institution: string): string {
  const group = getInstitutionGroup(institution);

  if (group === "BACEN") return "BACEN";
  if (group === "CMN") return "CMN";
  if (group === "ANPD / LGPD") return "ANPD";

  return institution
    ? institution.substring(0, 4).toUpperCase()
    : "OUT";
}

function getEffectiveStatus(item: Assessment): ActionStatus {
  if (item.status === "Concluída") return "Concluída";

  if (item.status === "Atrasada") return "Atrasada";

  if (item.deadline) {
    const deadline = new Date(`${item.deadline}T23:59:59`);

    if (!isNaN(deadline.getTime()) && deadline < new Date()) {
      return "Atrasada";
    }
  }

  return item.status;
}

function getStatusColor(status: string): string {
  if (status === "Concluída") return "green";
  if (status === "Em andamento") return "blue";
  if (status === "Atrasada") return "orange";
  return "purple";
}

function App() {
  const [activePage, setActivePage] = useState("Visão geral");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("Últimos 30 dias");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardData>(
    getDashboardData
  );

  useEffect(() => {
    if (activePage === "Visão geral") {
      setDashboardData(getDashboardData());
    }
  }, [activePage, period]);

  const allRegulations = dashboardData.regulations;
  const allAssessments = dashboardData.assessments;

  const recentRegulations = allRegulations.filter((item) =>
    isWithinPeriod(item.publicationDate, period)
  );

  const regulationsCount = allRegulations.length;
  const recentRegulationsCount = recentRegulations.length;

  const assessmentsWithStatus = allAssessments.map((item) => ({
    ...item,
    effectiveStatus: getEffectiveStatus(item),
  }));

  const pendingActionsCount = assessmentsWithStatus.filter(
    (item) => item.effectiveStatus !== "Concluída"
  ).length;

  const completedAssessments = assessmentsWithStatus.filter(
    (item) => item.effectiveStatus === "Concluída"
  ).length;

  const inProgressAssessments = assessmentsWithStatus.filter(
    (item) => item.effectiveStatus === "Em andamento"
  ).length;

  const overdueAssessments = assessmentsWithStatus.filter(
    (item) => item.effectiveStatus === "Atrasada"
  ).length;

  const notStartedAssessments = assessmentsWithStatus.filter(
    (item) => item.effectiveStatus === "Não iniciada"
  ).length;

  const totalAssessments = allAssessments.length;

  const complianceIndex =
    totalAssessments > 0
      ? Math.round((completedAssessments / totalAssessments) * 100)
      : null;

  const getPercentage = (value: number) => {
    if (totalAssessments === 0) return 0;
    return Math.round((value / totalAssessments) * 100);
  };

  const panoramaGroups = [
    {
      label: "BACEN",
      count: recentRegulations.filter(
        (item) => getInstitutionGroup(item.institution) === "BACEN"
      ).length,
      color: "#8b5cf6",
    },
    {
      label: "CMN",
      count: recentRegulations.filter(
        (item) => getInstitutionGroup(item.institution) === "CMN"
      ).length,
      color: "#60a5fa",
    },
    {
      label: "ANPD / LGPD",
      count: recentRegulations.filter(
        (item) => getInstitutionGroup(item.institution) === "ANPD / LGPD"
      ).length,
      color: "#ec4899",
    },
    {
      label: "Outros",
      count: recentRegulations.filter(
        (item) => getInstitutionGroup(item.institution) === "Outros"
      ).length,
      color: "#cbd5e1",
    },
  ];

  const panoramaTotal = panoramaGroups.reduce(
    (total, item) => total + item.count,
    0
  );

  let currentAngle = 0;

  const panoramaGradient =
    panoramaTotal === 0
      ? "#e9e7ef"
      : `conic-gradient(${panoramaGroups
          .map((item) => {
            const start = currentAngle;
            const percentage = (item.count / panoramaTotal) * 100;
            currentAngle += percentage;
            return `${item.color} ${start}% ${currentAngle}%`;
          })
          .join(", ")})`;

  const filteredRegulations = [...allRegulations]
    .sort((a, b) =>
      (b.publicationDate || "").localeCompare(a.publicationDate || "")
    )
    .filter((item) =>
      `${item.title} ${item.institution} ${item.number}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .slice(0, 5);

  const recentActivities = [...assessmentsWithStatus]
    .slice(0, 5)
    .map((item) => ({
      title: item.obligation || item.action || "Análise de impacto",
      detail: item.regulationName || item.institution || "Análise de impacto",
      status: item.effectiveStatus,
      color: getStatusColor(item.effectiveStatus),
    }));

  const navigation = [
    { label: "Visão geral", icon: LayoutDashboard },
    { label: "Monitor regulatório", icon: Landmark },
    { label: "Análise de impacto", icon: ClipboardCheck },
    { label: "Privacidade e LGPD", icon: LockKeyhole },
    { label: "Planos de ação", icon: ClipboardList },
    { label: "Políticas e normas", icon: FileText },
  ];

  if (activePage === "Monitor regulatório") {
    return (
      <MonitorRegulatorio
        onBack={() => setActivePage("Visão geral")}
      />
    );
  }

  if (activePage === "Análise de impacto") {
    return (
      <AnaliseImpacto
        onBack={() => setActivePage("Visão geral")}
      />
    );
  }

  if (activePage === "Planos de ação") {
    return (
      <PlanosAcao
        onBack={() => setActivePage("Visão geral")}
      />
    );
  }

  if (activePage === "Privacidade e LGPD") {
  return (
    <PrivacidadeLGPD
      onBack={() => setActivePage("Visão geral")}
    />
  );
}

if (activePage === "Políticas e normas") {
  return (
    <PoliticasNormas
      onBack={() => setActivePage("Visão geral")}
    />
  );
}

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={23} strokeWidth={2.2} />
          </div>

          <div className="brand-copy">
            <strong>compliance</strong>
            <span>INTELLIGENCE</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Fechar menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-icon">FI</div>
          <div className="workspace-copy">
            <strong>Finance Institution</strong>
            <span>Workspace principal</span>
          </div>
          <ChevronDown size={16} />
        </div>

        <div className="nav-label">MENU PRINCIPAL</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                className={`nav-item ${
                  activePage === item.label ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage(item.label);
                  setMobileMenu(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>

                {item.label === "Monitor regulatório" && (
                  <span className="nav-count">{regulationsCount}</span>
                )}

                {item.label === "Planos de ação" && (
                  <span className="nav-count">{pendingActionsCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="nav-label">PREFERÊNCIAS</div>

          <button
            className="nav-item"
            onClick={() => setActivePage("Configurações")}
          >
            <Settings size={18} />
            <span>Configurações</span>
          </button>

          <button
            className="nav-item"
            onClick={() => setActivePage("Central de ajuda")}
          >
            <HelpCircle size={18} />
            <span>Central de ajuda</span>
          </button>

          <div className="sidebar-profile">
            <div className="profile-avatar">AC</div>
            <div className="profile-copy">
              <strong>Administrador</strong>
              <span>Compliance Officer</span>
            </div>
            <MoreIcon />
          </div>

          <div className="sidebar-version">
            COMPLIANCE INTELLIGENCE · DEMO 1.0
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Fechar menu"
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(true)}
            aria-label="Abrir menu"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                type="text"
                placeholder="Buscar informações..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </div>

            <button
              className="icon-button notification-button"
              aria-label="Notificações"
            >
              <Bell size={19} />
              <span className="notification-dot" />
            </button>

            <div className="topbar-avatar">AC</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                CENTRAL DE INTELIGÊNCIA REGULATÓRIA
              </div>

              <h1>{activePage}</h1>

              <p>
                Acompanhe indicadores, obrigações e atualizações de Compliance
                em um só lugar.
              </p>
            </div>

            <div className="welcome-actions">
              <button className="secondary-button">
                <CalendarDays size={16} />
                {new Date().toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </button>

              <button
                className="primary-button"
                onClick={() => setActivePage("Monitor regulatório")}
              >
                <Plus size={17} />
                Novo registro
              </button>
            </div>
          </section>

          <section className="demo-notice">
            <div className="notice-icon">
              <Activity size={18} />
            </div>

            <div>
              <strong>Ambiente demonstrativo</strong>
              <span>
                Os indicadores principais são atualizados com base nos
                registros cadastrados nos módulos de monitoramento e análise
                de impacto.
              </span>
            </div>

            <span className="demo-tag">DEMO</span>
          </section>

          <section className="metrics-grid">
            <MetricCard
              title="Normativos monitorados"
              value={String(regulationsCount)}
              change="Total"
              description="normas cadastradas no monitor regulatório"
              icon={<Landmark size={19} />}
              color="purple"
              trend="up"
            />

            <MetricCard
              title="Atualizações recentes"
              value={String(recentRegulationsCount)}
              change={period}
              description="normas publicadas no período selecionado"
              icon={<FileText size={19} />}
              color="blue"
              trend="up"
            />

            <MetricCard
              title="Ações pendentes"
              value={String(pendingActionsCount)}
              change="Não concluídas"
              description="providências que exigem acompanhamento"
              icon={<CircleAlert size={19} />}
              color="orange"
              trend="alert"
              onClick={() => setActivePage("Planos de ação")}
            />

            <MetricCard
              title="Índice de conformidade*"
              value={complianceIndex === null ? "—" : `${complianceIndex}%`}
              change={
                complianceIndex === null
                  ? "Sem dados"
                  : `${completedAssessments} de ${totalAssessments}`
              }
              description="proporção de análises de impacto concluídas"
              icon={<ShieldCheck size={19} />}
              color="green"
              trend="up"
            />
          </section>

          <section className="content-grid">
            <div className="panel chart-panel">
              <div className="panel-heading">
                <div>
                  <h2>Panorama regulatório</h2>
                  <p>Distribuição das normas por órgão no período</p>
                </div>

                <select
                  className="period-select"
                  value={period}
                  onChange={(event) => setPeriod(event.target.value)}
                >
                  <option>Últimos 30 dias</option>
                  <option>Últimos 7 dias</option>
                  <option>Últimos 90 dias</option>
                </select>
              </div>

              <div className="chart-content">
                <div className="donut-area">
                  <div
                    className="donut-chart"
                    style={{ background: panoramaGradient }}
                  >
                    <div className="donut-center">
                      <strong>{panoramaTotal}</strong>
                      <span>Normativos</span>
                    </div>
                  </div>
                </div>

                <div className="chart-legend">
                  {panoramaGroups.map((item, index) => (
                    <LegendItem
                      key={item.label}
                      color={
                        [
                          "legend-purple",
                          "legend-blue",
                          "legend-pink",
                          "legend-gray",
                        ][index]
                      }
                      label={item.label}
                      value={String(item.count)}
                      percent={
                        panoramaTotal > 0
                          ? `${Math.round(
                              (item.count / panoramaTotal) * 100
                            )}%`
                          : "0%"
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="chart-footer">
                <span>
                  <span className="live-dot" />
                  Dados dos normativos cadastrados
                </span>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Monitor regulatório")}
                >
                  Ver monitor regulatório <ArrowRight size={15} />
                </button>
              </div>
            </div>

            <div className="panel compliance-panel">
              <div className="panel-heading">
                <div>
                  <h2>Status de conformidade</h2>
                  <p>Situação das análises de impacto cadastradas</p>
                </div>

                <button
                  className="more-button"
                  aria-label="Mais opções"
                >
                  •••
                </button>
              </div>

              <div className="compliance-score">
                <div className="score-circle">
                  <div>
                    <strong>
                      {complianceIndex === null ? (
                        "—"
                      ) : (
                        <>
                          {complianceIndex}<span>%</span>
                        </>
                      )}
                    </strong>
                    <small>Concluídas</small>
                  </div>
                </div>

                <div className="score-caption">
                  <span className="score-positive">
                    {completedAssessments} de {totalAssessments}
                  </span>
                  <span>análises concluídas</span>
                </div>
              </div>

              <div className="progress-list">
                <ProgressItem
                  label="Concluídas"
                  value={`${getPercentage(completedAssessments)}%`}
                  width={`${getPercentage(completedAssessments)}%`}
                  color="progress-purple"
                />

                <ProgressItem
                  label="Em andamento"
                  value={`${getPercentage(inProgressAssessments)}%`}
                  width={`${getPercentage(inProgressAssessments)}%`}
                  color="progress-blue"
                />

                <ProgressItem
                  label="Não iniciadas"
                  value={`${getPercentage(notStartedAssessments)}%`}
                  width={`${getPercentage(notStartedAssessments)}%`}
                  color="progress-orange"
                />

                <ProgressItem
                  label="Atrasadas"
                  value={`${getPercentage(overdueAssessments)}%`}
                  width={`${getPercentage(overdueAssessments)}%`}
                  color="progress-orange"
                />
              </div>

              <div className="compliance-footnote">
                <CheckCircle2 size={15} />
                <span>
                  *Índice calculado com base nas análises concluídas, não em
                  auditoria de conformidade efetiva.
                </span>
              </div>
            </div>
          </section>

          <section className="lower-grid">
            <div className="panel regulations-panel">
              <div className="panel-heading">
                <div>
                  <h2>Atualizações regulatórias</h2>
                  <p>Normas cadastradas no monitor regulatório</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Monitor regulatório")}
                >
                  Ver todas <ArrowRight size={15} />
                </button>
              </div>

              <div className="regulation-list">
                {filteredRegulations.length > 0 ? (
                  filteredRegulations.map((item) => {
                    const acronym = getInstitutionAcronym(item.institution);
                    const color =
                      getInstitutionGroup(item.institution) === "BACEN"
                        ? "purple"
                        : getInstitutionGroup(item.institution) === "CMN"
                        ? "blue"
                        : getInstitutionGroup(item.institution) ===
                          "ANPD / LGPD"
                        ? "green"
                        : "gray";

                    return (
                      <div
                        className="regulation-item"
                        key={item.id}
                      >
                        <div className={`institution-icon ${color}`}>
                          {acronym.slice(0, 2)}
                        </div>

                        <div className="regulation-info">
                          <div className="regulation-meta">
                            <span>{item.institution}</span>
                            <span className="meta-separator">·</span>
                            <span>{formatDate(item.publicationDate)}</span>
                          </div>

                          <strong>{item.title}</strong>

                          <span className="regulation-category">
                            {item.subject || item.number || "Regulatório"}
                          </span>
                        </div>

                        <div
                          className={`status-pill ${
                            item.status === "Concluída"
                              ? "green"
                              : item.status === "Em análise"
                              ? "blue"
                              : "orange"
                          }`}
                        >
                          <span />
                          {item.status}
                        </div>

                        <button
                          className="row-arrow"
                          aria-label="Ver atualização"
                          onClick={() =>
                            setActivePage("Monitor regulatório")
                          }
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty-search">
                    {allRegulations.length === 0
                      ? "Nenhum normativo cadastrado. Acesse o monitor regulatório para adicionar o primeiro registro."
                      : "Nenhuma atualização encontrada para sua busca."}
                  </div>
                )}
              </div>

              <div className="panel-bottom-link">
                <button
                  onClick={() => setActivePage("Monitor regulatório")}
                >
                  Acessar central de atualizações
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>

            <div className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h2>Atividades recentes</h2>
                  <p>Análises de impacto cadastradas</p>
                </div>

                <button
                  className="more-button"
                  aria-label="Mais opções"
                >
                  •••
                </button>
              </div>

              <div className="activity-list">
                {recentActivities.length > 0 ? (
                  recentActivities.map((activity, index) => (
                    <div
                      className="activity-item"
                      key={`${activity.title}-${index}`}
                    >
                      <div className={`activity-marker ${activity.color}`}>
                        {activity.status === "Concluída" ? (
                          <CheckCircle2 size={15} />
                        ) : activity.status === "Atrasada" ? (
                          <CircleAlert size={15} />
                        ) : (
                          <Clock3 size={15} />
                        )}
                      </div>

                      <div className="activity-info">
                        <strong>{activity.title}</strong>
                        <span>{activity.detail}</span>
                        <small>{activity.status}</small>
                      </div>

                      <span
                        className={`activity-status ${activity.color}`}
                      >
                        {activity.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="empty-search">
                    Nenhuma análise de impacto cadastrada.
                  </div>
                )}
              </div>

              <button
                className="activity-link"
                onClick={() => setActivePage("Análise de impacto")}
              >
                Ver análises de impacto <ArrowRight size={15} />
              </button>

              <button
                className="activity-link"
                onClick={() => setActivePage("Planos de ação")}
              >
                Acompanhar planos de ação <ArrowRight size={15} />
              </button>
            </div>
          </section>

          <footer className="page-footer">
            <span>© 2026 Compliance Intelligence</span>
            <span>Plataforma demonstrativa · Versão 1.0</span>

            <span className="footer-status">
              <span />
              Sistema em desenvolvimento
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function MetricCard({
  title,
  value,
  change,
  description,
  icon,
  color,
  trend,
  onClick,
}: {
  title: string;
  value: string;
  change: string;
  description: string;
  icon: ReactNode;
  color: string;
  trend: string;
  onClick?: () => void;
}) {
  return (
    <div
      className="metric-card"
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="metric-top">
        <span className={`metric-icon ${color}`}>{icon}</span>
        <button
          className="metric-more"
          aria-label="Mais informações"
          onClick={(event) => event.stopPropagation()}
        >
          •••
        </button>
      </div>

      <span className="metric-title">{title}</span>

      <div className="metric-value-row">
        <strong>{value}</strong>
        <span className={`metric-change ${trend}`}>{change}</span>
      </div>

      <span className="metric-description">{description}</span>
    </div>
  );
}

function LegendItem({
  color,
  label,
  value,
  percent,
}: {
  color: string;
  label: string;
  value: string;
  percent: string;
}) {
  return (
    <div className="legend-item">
      <span className={`legend-dot ${color}`} />
      <span className="legend-label">{label}</span>
      <strong>{value}</strong>
      <small>{percent}</small>
    </div>
  );
}

function ProgressItem({
  label,
  value,
  width,
  color,
}: {
  label: string;
  value: string;
  width: string;
  color: string;
}) {
  return (
    <div className="progress-item">
      <div className="progress-label">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>

      <div className="progress-track">
        <div
          className={`progress-fill ${color}`}
          style={{ width }}
        />
      </div>
    </div>
  );
}

function MoreIcon() {
  return <span className="more-icon">•••</span>;
}

export default App;
