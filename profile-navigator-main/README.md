# LinkedIn Profile Scraper - Full Stack Application

A complete full-stack application for scraping LinkedIn profile experience data with real-time progress tracking, beautiful UI, and comprehensive analytics.

## 🏗️ Architecture

- **Backend**: FastAPI (Python) with WebSocket support for real-time updates
- **Frontend**: React 18 + TypeScript + Vite
- **UI**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand
- **3D Visualization**: Three.js (@react-three/fiber)
- **Charts**: Recharts

## 📁 Project Structure

```
profile-navigator-main/
├── backend/
│   ├── main.py              # FastAPI server with WebSocket
│   ├── scraper.py           # LinkedIn scraper with progress callbacks
│   ├── requirements.txt     # Python dependencies
│   └── uploads/             # Uploaded Excel files and results
├── src/
│   ├── components/          # React components
│   ├── lib/
│   │   ├── api.ts          # Backend API client
│   │   ├── types.ts        # TypeScript interfaces
│   │   └── useScraper.ts   # Custom hook for scraper logic
│   └── store/
│       └── scraperStore.ts  # Zustand state management
└── package.json
```

## 🚀 Setup Instructions

### Prerequisites

- Python 3.8+ 
- Node.js 18+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment (recommended):
```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate
```

3. Install Python dependencies:
```bash
pip install -r requirements.txt
```

4. Install Playwright browsers:
```bash
playwright install chromium
```

5. Start the FastAPI server:
```bash
python main.py
```

The backend will run on `http://localhost:8000`

### Frontend Setup

1. Navigate to project root:
```bash
cd profile-navigator-main
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## 📖 Usage

1. **Upload Excel File**
   - Open http://localhost:5173
   - Drag and drop an Excel file (.xlsx or .xls)
   - File must contain columns: `profile_url` or `drive_link` (or variations)
   - Optional: `Student Name`, `Batch Start Date`, `Batch End Date`

2. **Start Scraping**
   - Review profiles in the Profile Selector
   - Select/deselect profiles as needed
   - Click "Start Scraping" button
   - A browser window will open for LinkedIn login
   - You have 60 seconds to log in

3. **Monitor Progress**
   - Watch real-time logs in the Console
   - See progress in the 3D visualization
   - Track statistics in the Stats Cards
   - View results as they populate

4. **Export Results**
   - Results appear in the Results Table
   - Click "CSV" or "JSON" to export
   - CSV file is also saved in `backend/uploads/`

## 📊 Excel File Format

Your Excel file should have these columns:

| profile_url | drive_link | Student Name | Batch End Date |
|------------|------------|--------------|----------------|
| https://linkedin.com/in/... | | John Doe | 31-Mar-24 |
| | https://drive.google.com/... | Jane Smith | 31-Mar-24 |

**Column name variations supported:**
- `profile_url`, `Profile_URL`, `LinkedIn URL`, `linkedin_url`, `URL`
- `drive_link`, `Drive_Link`, `resume_link`, `Resume_Link`, `Google Drive`
- `Student Name`, `Student_Name`
- `Batch Start Date`, `Batch_Start_Date` (any column with "batch" and "start")
- `Batch End Date`, `Batch_End_Date` (any column with "batch" and "end")

## 🔧 Features

- ✅ Real-time WebSocket progress updates
- ✅ Beautiful glassmorphism UI design
- ✅ 3D progress visualization with Three.js
- ✅ Comprehensive analytics charts
- ✅ Excel file upload with validation
- ✅ Profile selection/deselection
- ✅ Real-time console logs
- ✅ Statistics tracking
- ✅ CSV/JSON export
- ✅ Google Drive PDF support
- ✅ Placement status classification (Pre/Post-iMarticus)

## 🐛 Troubleshooting

### Backend Issues

- **Port 8000 already in use**: Change port in `backend/main.py`
- **Playwright browser not found**: Run `playwright install chromium`
- **Import errors**: Make sure virtual environment is activated

### Frontend Issues

- **Port 5173 already in use**: Vite will suggest another port
- **CORS errors**: Check that backend is running on port 8000
- **WebSocket connection failed**: Ensure backend is running

### Scraping Issues

- **Login timeout**: Make sure to log in within 60 seconds
- **No results**: Check that LinkedIn profiles are accessible
- **Drive PDF errors**: Ensure Google Drive links are publicly accessible

## 📝 Notes

- The scraper runs in non-headless mode (browser visible) for login
- Rate limiting: 2 seconds between profiles
- Results are saved automatically to CSV
- WebSocket connection closes when scraping completes or is stopped

## 🎯 API Endpoints

- `POST /api/upload` - Upload Excel file
- `WebSocket /ws/scrape` - Real-time scraping progress
- `GET /api/download/{filename}` - Download results CSV
- `GET /` - Health check

## 📄 License

This project is for educational purposes.
