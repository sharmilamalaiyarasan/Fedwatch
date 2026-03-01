import pdfplumber
import pandas as pd
import re
from pathlib import Path
from datetime import datetime

# -----------------------------
# CONFIG
# -----------------------------

RAW_FOLDER = Path("data_sources/idsp/raw_pdfs")
OUTPUT_FILE = Path("data/live_idsp_dataset.csv")

SOUTH_STATES = [
    "Tamil Nadu",
    "Kerala",
    "Karnataka",
    "Andhra Pradesh",
    "Telangana"
]

TARGET_DISEASES = [
    "Dengue",
    "Malaria",
    "Cholera",
    "Influenza",
    "Typhoid",
    "Acute Diarrhoeal Disease",
    "Acute Gastroenteritis"
]

DISEASE_MAP = {
    "Suspected Typhoid": "Typhoid",
    "Acute Diarrhoeal Disease": "Cholera",
    "Acute Gastroenteritis": "Cholera",
    "Viral Fever": "Influenza"
}

# -----------------------------
# FUNCTIONS
# -----------------------------

def extract_text(pdf_path):
    full_text = ""
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                full_text += text + "\n"
    return full_text


def parse_pdf(text):
    # Split using Unique ID pattern
    outbreak_blocks = re.split(r"(?=[A-Z]{2}/[A-Z]+/\d{4}/\d+/\d+)", text)

    records = []

    for block in outbreak_blocks:
        lines = block.strip().split("\n")
        if len(lines) < 5:
            continue

        first_line = lines[0]

        # Extract Unique ID
        uid_match = re.match(r"([A-Z]{2}/[A-Z]+/\d{4}/\d+/\d+)", first_line)
        if not uid_match:
            continue

        unique_id = uid_match.group(1)

        try:
            # Attempt extraction from first line
            parts = first_line.split()

            state = parts[1]
            district = parts[2]

            # Disease may be multiple words → detect until numeric cases
            disease_parts = []
            for p in parts[3:]:
                if p.isdigit():
                    break
                disease_parts.append(p)

            disease = " ".join(disease_parts)

            # Find first integer after disease
            numbers = [int(s) for s in parts if s.isdigit()]
            if len(numbers) < 2:
                continue

            cases = numbers[0]
            deaths = numbers[1]

            records.append({
                "unique_id": unique_id,
                "state": state.strip(),
                "district": district.strip(),
                "disease": disease.strip(),
                "weekly_cases": cases,
                "deaths": deaths
            })

        except:
            continue

    return pd.DataFrame(records)


def extract_week_year_from_filename(filename):
    # filename example: week_01_2025.pdf
    parts = filename.replace(".pdf", "").split("_")
    week = int(parts[1])
    year = int(parts[2])
    return week, year


def convert_week_to_date(week, year):
    return datetime.strptime(f"{year}-W{week}-1", "%Y-W%W-%w")


# -----------------------------
# MAIN PIPELINE
# -----------------------------

def main():
    print("🔍 Parsing all IDSP PDFs...")

    all_data = []

    for pdf_file in RAW_FOLDER.glob("*.pdf"):
        print(f"Processing {pdf_file.name}")

        week, year = extract_week_year_from_filename(pdf_file.name)
        week_date = convert_week_to_date(week, year)

        text = extract_text(pdf_file)
        df = parse_pdf(text)

        if df.empty:
            print(f"⚠ No data found in {pdf_file.name}")
            continue

        df["disease"] = df["disease"].replace(DISEASE_MAP)

        # Filter South India
        df = df[df["state"].isin(SOUTH_STATES)]

        # Filter Target Diseases
        df = df[df["disease"].isin(TARGET_DISEASES)]

        df["date"] = week_date

        all_data.append(df)

    if not all_data:
        print("❌ No valid outbreak data found.")
        return

    final_df = pd.concat(all_data, ignore_index=True)

    OUTPUT_FILE.parent.mkdir(exist_ok=True)
    final_df.to_csv(OUTPUT_FILE, index=False)

    print("✅ Live IDSP dataset created successfully!")
    print(f"Saved to: {OUTPUT_FILE}")
    print(final_df.head())


if __name__ == "__main__":
    main()