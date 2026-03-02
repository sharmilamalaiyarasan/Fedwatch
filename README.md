# FedWatch: Outbreak Intelligence System

FedWatch is an advanced surveillance and predictive system designed to provide early warning signals for infectious disease outbreaks across India. By leveraging machine learning and real-time data from the Integrated Disease Surveillance Programme (IDSP), FedWatch helps health authorities and the public stay informed and take preventive action.

## 🚀 Vision

To minimize the impact of communicable diseases through data-driven foresight. FedWatch monitors over 700 districts, calculating risk probabilities and providing actionable intelligence.

---

## 📸 System Visualizations

### Dynamic Intelligence Stream
Monitoring real-time health signals with temporal progression and outbreak trends.

<img width="3000" height="1800" alt="image" src="https://github.com/user-attachments/assets/e862ff81-2e72-413f-a2ff-65fdb0f68f88" />

<img width="1800" height="750" alt="image" src="https://github.com/user-attachments/assets/e5b3c781-e5b7-4bc0-a4ea-301df8472e6b" />



### National Outbreak Map
Geospatial visualization of risk tiers (Low, High, Critical) across South Indian districts.

<img width="771" height="729" alt="image" src="https://github.com/user-attachments/assets/840e3230-0e3b-4342-88c5-d65ebd5c53a9" />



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
