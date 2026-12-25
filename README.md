# Compliance Intelligence

**Protótipo experimental de inteligência regulatória e gestão de Compliance.**

O Compliance Intelligence é um projeto independente de portfólio que explora a aplicação de tecnologia à rotina de Compliance, com foco em monitoramento regulatório, análise de impacto normativo, organização de planos de ação e proteção de dados.

A proposta é centralizar informações regulatórias e apoiar a transformação de atualizações normativas em informações estruturadas para as áreas de Compliance e Governança Corporativa.

## Objetivos do projeto

- Centralizar o acompanhamento de normativos regulatórios.
- Automatizar a coleta de publicações de fontes oficiais.
- Facilitar a identificação e o acompanhamento de atualizações normativas.
- Organizar análises de impacto e ações de adequação.
- Explorar oportunidades de aplicação de tecnologia à gestão de Compliance.

## Funcionalidades

### 1. Dashboard

Visão geral das informações e indicadores do ambiente de Compliance.

### 2. Monitor regulatório

- Consulta de normativos por instituição.
- Filtros e pesquisa de registros.
- Identificação da origem dos registros, diferenciando coletas automáticas e cadastros manuais.
- Consulta de informações e links para fontes oficiais.
- Acompanhamento do status de análise dos normativos.
- Exportação de registros.

### 3. Monitoramento regulatório automatizado

Integração com fontes institucionais para coleta de publicações:

- **CVM:** Feed oficial de legislação.
- **ANPD:** Página institucional de atos normativos.
- **Banco Central do Brasil (BCB):** API de busca de normativos.
- **Conselho Monetário Nacional (CMN):** Identificação de atos na consulta de normativos do BCB.

A coleta é executada por um script em Python e pode ser acionada automaticamente pelo GitHub Actions.

Os dados coletados são estruturados em JSON e disponibilizados ao dashboard.

### 4. Análise de impacto normativo

Módulo destinado à organização e ao acompanhamento das análises de impacto das alterações regulatórias.

### 5. Gestão de planos de ação

Organização de medidas de adequação, responsáveis, prazos e status de execução.

### 6. Privacidade e LGPD

Módulo voltado à organização de informações relacionadas à proteção de dados pessoais e à conformidade com a LGPD.

### 7. Políticas e normas internas

Espaço destinado à organização e ao acompanhamento de políticas e documentos internos.

## Tecnologias utilizadas

| Tecnologia     | Aplicação                                        |
| -------------- | ------------------------------------------------ |
| React          | Construção da interface                          |
| TypeScript     | Tipagem e estruturação do código                 |
| Vite           | Ambiente de desenvolvimento                      |
| CSS            | Estilização da interface                         |
| Lucide React   | Biblioteca de ícones                             |
| Python         | Automação da coleta regulatória                  |
| Requests       | Requisições às fontes externas                   |
| BeautifulSoup  | Processamento e extração de conteúdo HTML        |
| JSON           | Estruturação e armazenamento dos dados coletados |
| GitHub Actions | Automação e agendamento das coletas              |
| Git / GitHub   | Versionamento e hospedagem do código             |

## Arquitetura simplificada

O fluxo de monitoramento regulatório funciona da seguinte forma:

1. O GitHub Actions executa o processo de coleta.
2. O script Python consulta as fontes institucionais.
3. Os registros são tratados, padronizados e organizados.
4. Os dados são armazenados no arquivo `public/data/regulations.json`.
5. O dashboard consulta a base e apresenta os normativos coletados.

## Estrutura do projeto

```text
compliance-intelligence/
│
├── .github/
│   └── workflows/
│       └── monitoramento-regulatorio.yml
│
├── public/
│   └── data/
│       └── regulations.json
│
├── scripts/
│   └── coletar_normas.py
│
├── src/
│   ├── App.tsx
│   ├── MonitorRegulatorio.tsx
│   ├── AnaliseImpacto.tsx
│   ├── PlanosAcao.tsx
│   ├── PrivacidadeLGPD.tsx
│   └── PoliticasNormas.tsx
│
├── package.json
└── README.md
```

## Status do desenvolvimento

**Em desenvolvimento — protótipo experimental.**

Já foram implementados:

- Interface principal e módulos de gestão.
- Integração com fontes regul
