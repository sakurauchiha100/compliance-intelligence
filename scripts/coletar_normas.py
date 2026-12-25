
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin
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


def make_id(institution, title, url):
    raw = f"{institution}|{url or title}".lower()
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:20]


def parse_date(value):
    if not value:
        return ""

    value = value.strip()

    formats = [
        "%d/%m/%Y",
        "%Y-%m-%d",
        "%a, %d %b %Y %H:%M:%S %z",
    ]

    for fmt in formats:
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            continue

    return ""


def collect_cvm():
    print("Consultando feed oficial da CVM...")

    response = requests.get(
        CVM_FEED,
        headers=HEADERS,
        timeout=30,
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)
    items = root.findall(".//item")

    results = []

    for item in items:
        title = item.findtext("title", default="").strip()
        link = item.findtext("link", default="").strip()
        description = item.findtext("description", default="").strip()
        pub_date = item.findtext("pubDate", default="").strip()

        if not title:
            continue

        results.append({
            "id": make_id("CVM", title, link),
            "institution": "Comissão de Valores Mobiliários",
            "number": "",
            "title": title,
            "publicationDate": parse_date(pub_date),
            "subject": description,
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
        timeout=30,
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

            subject = cells[1].get_text(" ", strip=True)
            status = (
                cells[2].get_text(" ", strip=True)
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
    ]

    for name, collector in collectors:
        try:
            collected.extend(collector())
        except Exception as error:
            message = f"{name}: {error}"
            errors.append(message)
            print(f"ERRO - {message}")

    if not collected and errors:
        print("Nenhuma fonte respondeu. O arquivo anterior será preservado.")
        sys.exit(1)

    previous = load_previous()
    merged = {item.get("id"): item for item in previous if item.get("id")}

    for item in collected:
        existing = merged.get(item["id"])

        if existing:
            # Preserva o status e as observações do usuário.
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