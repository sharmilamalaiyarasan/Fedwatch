# FedWatch: Outbreak Intelligence System

FedWatch is an advanced surveillance and predictive system designed to provide early warning signals for infectious disease outbreaks across India. By leveraging machine learning and real-time data from the Integrated Disease Surveillance Programme (IDSP), FedWatch helps health authorities and the public stay informed and take preventive action.

## 🚀 Vision

To minimize the impact of communicable diseases through data-driven foresight. FedWatch monitors over 700 districts, calculating risk probabilities and providing actionable intelligence.

---

## 📸 System Visualizations

### Dynamic Intelligence Stream
Monitoring real-time health signals with temporal progression and outbreak trends.

![Dynamic Intelligence Stream](screenshots/verify_sidebar_fix_1772380414931.webp)

### National Outbreak Map
Geospatial visualization of risk tiers (Low, High, Critical) across Indian districts.

![Outbreak Map](screenshots/verify_theme_visual_fix_1772379867673.webp)

### Premium Dark Mode
Modern, responsive design with full theme support for low-light environments.

![Landing Page Dark Mode](screenshots/landing_page_dark_mode_1772379748207.png)

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite), Tailwind CSS v4, Lucide Icons, Recharts (Dynamic Visualization), Leaflet (Mapping).
- **Backend**: Python (FastAPI), Uvicorn.
- **Data Science**: Machine Learning models for risk assessment, CSV-based ingestion from IDSP portals.
- **State Management**: React Context (AuthContext & ThemeContext).

## 📂 Project Structure

- `backend/`: FastAPI server and API endpoints.
- `frontend/`: React source code and assets.
- `data/`: Datasets and prediction CSVs.
- `models/`: Pre-trained ML models for disease prediction.
- `analysis/`: Notebooks and data processing scripts.

## ⚙️ Setup & Installation

### Prerequisites
- Node.js & npm
- Python 3.9+

### Backend Setup
```bash
# From the root directory
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
# From the frontend directory
cd frontend
npm install
npm run dev
```

## 📜 Surveillance Protocols
FedWatch integrates symptoms and precautions for target pathogens including:
- Dengue
- Malaria
- Chikungunya
- Typhoid
- Leptospirosis
- Japanese Encephalitis

---

*This project is built for health intelligence and proactive outbreak management.*
