
import hashlib
import json
import re
import sys
import html
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode, urljoin
import xml.etree.ElementTree as ET

import requests
from bs4 import BeautifulSoup


ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public" / "data" / "regulations.json"

HEADERS = {
    "User-Agent": "ComplianceIntelligence/1.0 (regulatory monitoring portfolio)"
}

CVM_FEED = "http://www.cvm.gov.br/feed/legislacao.xml"

ANPD_URL = (
    "https://www.gov.br/anpd/pt-br/acesso-a-informacao/"
    "institucional/atos-normativos/regulamentacoes_anpd/"
)

BCB_API = (
    "https://www.bcb.gov.br/api/search/app/normativos/"
    "buscanormativos"
)

TIMEOUT = 40


def make_id(institution, title, url):
    raw = f"{institution}|{url or title}".lower()
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:20]


def clean_text(value):
    """
    Converte HTML em texto simples e remove espaços desnecessários.
    Também trata entidades HTML, como &nbsp; e &ordm;.
    """

    if value is None:
        return ""

    value = html.unescape(str(value))

    soup = BeautifulSoup(value, "html.parser")

    for element in soup(["script", "style", "noscript"]):
        element.decompose()

    text = soup.get_text(" ", strip=True)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def clean_cvm_description(value):
    """
    Extrai o assunto da descrição da CVM sem misturar
    links de documentos, versões consolidadas e consultas públicas.

    Prioriza os parágrafos anteriores à primeira linha horizontal.
    """

    if not value:
        return ""

    value = html.unescape(str(value))
    soup = BeautifulSoup(value, "html.parser")

    for element in soup(["script", "style", "noscript"]):
        element.decompose()

    relevant_paragraphs = []

    # Percorre parágrafos e linhas horizontais na ordem original.
    for element in soup.find_all(["p", "hr"]):

        # A primeira linha horizontal normalmente separa
        # o assunto da área de links e documentos.
        if element.name == "hr":
            break

        paragraph_text = element.get_text(" ", strip=True)

        if paragraph_text:
            relevant_paragraphs.append(paragraph_text)

    if relevant_paragraphs:
        result = " ".join(relevant_paragraphs)
    else:
        result = soup.get_text(" ", strip=True)

    result = html.unescape(result)
    result = re.sub(r"\s+", " ", result)

    # Remove espaços antes de pontuação.
    result = re.sub(r"\s+([.,;:])", r"\1", result)

    return result.strip()


def parse_date(value):
    if not value:
        return ""

    value = str(value).strip()

    formats = [
        "%d/%m/%Y",
        "%Y-%m-%d",
        "%Y-%m-%dT%H:%M:%SZ",
        "%Y-%m-%dT%H:%M:%S%z",
        "%a, %d %b %Y %H:%M:%S %z",
    ]

    for fmt in formats:
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            continue

    match = re.search(r"\d{4}-\d{2}-\d{2}", value)

    if match:
        return match.group(0)

    return ""


def collect_cvm():
    print("Consultando feed oficial da CVM...")

    response = requests.get(
        CVM_FEED,
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)
    items = root.findall(".//item")

    results = []

    for item in items:
        title = clean_text(
            item.findtext("title", default="")
        )

        link = item.findtext("link", default="").strip()

        description = item.findtext(
            "description",
            default="",
        )

        pub_date = item.findtext(
            "pubDate",
            default="",
        ).strip()

        if not title:
            continue

        results.append({
            "id": make_id("CVM", title, link),
            "institution": "Comissão de Valores Mobiliários",
            "number": "",
            "title": title,
            "publicationDate": parse_date(pub_date),
            "subject": clean_cvm_description(description),
            "status": "Não analisada",
            "officialUrl": link,
            "notes": "",
            "source": "CVM - Feed oficial de legislação",
            "sourceType": "automatic",
            "capturedAt": datetime.now(timezone.utc).isoformat(),
        })

    print(f"CVM: {len(results)} registros encontrados.")
    return results


def collect_anpd():
    print("Consultando página oficial da ANPD...")

    response = requests.get(
        ANPD_URL,
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    results = []

    for table in soup.find_all("table"):
        for row in table.find_all("tr"):
            cells = row.find_all(["td", "th"])

            if len(cells) < 2:
                continue

            link_tag = cells[0].find("a", href=True)

            if not link_tag:
                continue

            title = link_tag.get_text(" ", strip=True)
            link = urljoin(ANPD_URL, link_tag["href"])

            if not title:
                continue

            subject = clean_text(
                cells[1].get_text(" ", strip=True)
            )

            status = (
                clean_text(cells[2].get_text(" ", strip=True))
                if len(cells) > 2
                else ""
            )

            date_match = re.search(
                r"\b\d{1,2}\s+de\s+"
                r"(janeiro|fevereiro|março|abril|maio|junho|"
                r"julho|agosto|setembro|outubro|novembro|dezembro)"
                r"\s+de\s+\d{4}\b",
                title,
                flags=re.IGNORECASE,
            )

            publication_date = ""

            if date_match:
                months = {
                    "janeiro": "01",
                    "fevereiro": "02",
                    "março": "03",
                    "abril": "04",
                    "maio": "05",
                    "junho": "06",
                    "julho": "07",
                    "agosto": "08",
                    "setembro": "09",
                    "outubro": "10",
                    "novembro": "11",
                    "dezembro": "12",
                }

                match = re.search(
                    r"(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})",
                    date_match.group(0),
                    flags=re.IGNORECASE,
                )

                if match:
                    day, month_name, year = match.groups()
                    month = months.get(month_name.lower())

                    if month:
                        publication_date = (
                            f"{year}-{month}-{int(day):02d}"
                        )

            results.append({
                "id": make_id("ANPD", title, link),
                "institution": "Autoridade Nacional de Proteção de Dados",
                "number": "",
                "title": title,
                "publicationDate": publication_date,
                "subject": subject,
                "status": "Não analisada",
                "officialUrl": link,
                "notes": f"Situação publicada pela ANPD: {status}",
                "source": "ANPD - Atos normativos oficiais",
                "sourceType": "automatic",
                "capturedAt": datetime.now(timezone.utc).isoformat(),
            })

    print(f"ANPD: {len(results)} registros encontrados.")
    return results


def normalize_bcb_row(row):
    """
    Converte os registros retornados pela busca do BCB
    para um formato uniforme.
    """

    if isinstance(row, dict) and "Cells" in row:
        row = {
            cell.get("Key"): cell.get("Value")
            for cell in row.get("Cells", [])
            if isinstance(cell, dict)
        }

    return row if isinstance(row, dict) else {}


def get_field(row, *names):
    for name in names:
        value = row.get(name)

        if value not in (None, ""):
            return value

    return ""


def collect_bcb_cmn():
    print("Consultando API oficial de normativos do BCB e CMN...")

    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=180)

    query_text = (
        "ContentType:normativo AND contentSource:normativos"
    )

    params = {
        "querytext": query_text,
        "rowlimit": 500,
        "startrow": 0,
        "sortlist": "Data1OWSDATE:descending",
        "refinementfilters": (
            f"Data:range(datetime({start_date.isoformat()}),"
            f"datetime({today.isoformat()}))"
        ),
    }

    response = requests.get(
        BCB_API,
        params=params,
        headers=HEADERS,
        timeout=TIMEOUT,
    )

    response.raise_for_status()
    data = response.json()

    total_rows = int(data.get("TotalRows", 0) or 0)

    print(f"BCB/CMN: {total_rows} resultados disponíveis na consulta.")

    results = []
    start_row = 0

    while start_row < total_rows:
        params["startrow"] = start_row

        page_response = requests.get(
            BCB_API,
            params=params,
            headers=HEADERS,
            timeout=TIMEOUT,
        )

        page_response.raise_for_status()
        page_data = page_response.json()

        rows = page_data.get("Rows", [])

        if not rows:
            break

        for original_row in rows:
            row = normalize_bcb_row(original_row)

            title = clean_text(
                get_field(row, "Title", "titulo", "Título")
            )

            number = clean_text(
                get_field(
                    row,
                    "NumeroOWSNMBR",
                    "Numero",
                    "numero",
                )
            )

            document_type = clean_text(
                get_field(
                    row,
                    "TipodoNormativoOWSCHCS",
                    "Tipo",
                    "tipo",
                )
            )

            subject = clean_text(
                get_field(
                    row,
                    "AssuntoNormativoOWSMTXT",
                    "Assunto",
                    "HitHighlightedSummary",
                )
            )

            publication_date = parse_date(
                get_field(
                    row,
                    "Data1OWSDATE",
                    "Data",
                    "data",
                )
            )

            official_url = clean_text(
                get_field(row, "Path", "Url", "URL")
            )

            if not title:
                title = " ".join(
                    part for part in [document_type, number]
                    if part
                )

            if not title:
                continue

            if official_url and official_url.startswith("/"):
                official_url = (
                    "https://www.bcb.gov.br" + official_url
                )

            if not official_url.startswith("http"):
                official_url = (
                    "https://www.bcb.gov.br/estabilidadefinanceira/"
                    "buscanormas?"
                    + urlencode({"conteudo": title})
                )

            type_text = f"{document_type} {title}".lower()

            if "cmn" in type_text:
                institution = "Conselho Monetário Nacional"
                source_name = "BCB - Busca de Normas - CMN"
            else:
                institution = "Banco Central do Brasil"
                source_name = "BCB - Busca de Normas"

            results.append({
                "id": make_id(institution, title, official_url),
                "institution": institution,
                "number": number,
                "title": title,
                "publicationDate": publication_date,
                "subject": subject,
                "status": "Não analisada",
                "officialUrl": official_url,
                "notes": (
                    f"Tipo de ato identificado na fonte: "
                    f"{document_type}"
                ),
                "source": source_name,
                "sourceType": "automatic",
                "capturedAt": datetime.now(timezone.utc).isoformat(),
            })

        start_row += len(rows)

        if len(rows) < 500:
            break

    print(f"BCB/CMN: {len(results)} registros coletados.")
    return results


def load_previous():
    if not OUTPUT.exists():
        return []

    try:
        with OUTPUT.open("r", encoding="utf-8") as file:
            data = json.load(file)

        return data if isinstance(data, list) else []

    except (json.JSONDecodeError, OSError):
        print("Aviso: não foi possível ler o arquivo anterior.")
        return []


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    collected = []
    errors = []

    collectors = [
        ("CVM", collect_cvm),
        ("ANPD", collect_anpd),
        ("BCB/CMN", collect_bcb_cmn),
    ]

    for name, collector in collectors:
        try:
            collected.extend(collector())
        except Exception as error:
            message = f"{name}: {error}"
            errors.append(message)
            print(f"ERRO - {message}")

    if not collected and errors:
        print("Nenhuma fonte respondeu. Arquivo anterior preservado.")
        sys.exit(1)

    previous = load_previous()

    merged = {
        item.get("id"): item
        for item in previous
        if item.get("id")
    }

    for item in collected:
        existing = merged.get(item["id"])

        if existing:
            # Preserva o acompanhamento feito manualmente
            # no dashboard, mas atualiza os dados da fonte.
            item["status"] = existing.get(
                "status", item["status"]
            )

            item["notes"] = existing.get(
                "notes", item["notes"]
            )

        merged[item["id"]] = item

    output_data = sorted(
        merged.values(),
        key=lambda item: item.get("publicationDate", ""),
        reverse=True,
    )

    with OUTPUT.open("w", encoding="utf-8") as file:
        json.dump(
            output_data,
            file,
            ensure_ascii=False,
            indent=2,
        )

    print(f"Total de registros armazenados: {len(output_data)}")

    if errors:
        print("Atenção: algumas fontes apresentaram erros:")
        for error in errors:
            print(f"- {error}")


if __name__ == "__main__":
    main()
