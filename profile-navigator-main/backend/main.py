import os
import json
from pathlib import Path
from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from typing import Optional
import uvicorn
import asyncio
from scraper import run as run_scraper
from starlette.websockets import WebSocketState

app = FastAPI(title="LinkedIn Scraper API")

# CORS middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory if it doesn't exist
UPLOADS_DIR = Path(__file__).parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)


@app.get("/")
async def root():
    """Health check endpoint"""
    return {"status": "ok", "message": "LinkedIn Scraper API is running"}


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload Excel file and return file info
    Returns: {success: bool, filename: str, rows: int, columns: list, file_path: str}
    """
    try:
        # Validate file type
        if not file.filename.endswith(('.xlsx', '.xls')):
            raise HTTPException(status_code=400, detail="Only .xlsx and .xls files are supported")
        
        # Save file
        file_path = UPLOADS_DIR / file.filename
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Read Excel to get info
        import pandas as pd
        df = pd.read_excel(file_path, engine="openpyxl")
        
        return {
            "success": True,
            "filename": file.filename,
            "rows": len(df),
            "columns": df.columns.tolist(),
            "file_path": str(file_path)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")


@app.websocket("/ws/scrape")
async def websocket_scrape(websocket: WebSocket):
    """
    WebSocket endpoint for real-time scraping progress
    Accepts: {"file_path": "path/to/file.xlsx"}
    Sends: Progress updates as JSON
    """
    # Accept WebSocket connection with CORS origins
    await websocket.accept()
    print(f"WebSocket connected from {websocket.client}")
    
    try:
        # Wait a moment for client to send data
        # Receive file_path from client
        try:
            data = await websocket.receive_json()
        except Exception as e:
            print(f"Error receiving initial message: {e}")
            await websocket.send_json({
                "status": "error",
                "message": f"Failed to receive file_path: {str(e)}"
            })
            await websocket.close()
            return
        
        file_path = data.get("file_path")
        
        if not file_path:
            await websocket.send_json({
                "status": "error",
                "message": "file_path is required"
            })
            await websocket.close()
            return
        
        # Validate file exists
        if not os.path.exists(file_path):
            await websocket.send_json({
                "status": "error",
                "message": f"File not found: {file_path}"
            })
            await websocket.close()
            return
        
        # Track progress for frontend
        total_scraped = 0
        total_failed = 0
        
        # Progress callback function - transforms scraper format to frontend format
        async def progress_callback(progress_data: dict):
            """Send progress update via WebSocket, transforming to frontend format"""
            if websocket.client_state != WebSocketState.CONNECTED:
                return
            try:
                # Transform scraper progress to frontend ScraperProgress format
                frontend_progress = {}
                
                # Map status values
                status_map = {
                    "login": "waiting_for_login",
                    "processing": "processing",
                    "completed": "success",
                    "skipped": "error",
                    "error": "error",
                    "complete": "complete"
                }
                
                scraper_status = progress_data.get("status", "processing")
                frontend_progress["status"] = status_map.get(scraper_status, "processing")
                
                # Copy message
                if "message" in progress_data:
                    frontend_progress["message"] = progress_data["message"]
                
                # Copy current/total
                if "current" in progress_data:
                    frontend_progress["current"] = progress_data["current"]
                if "total" in progress_data:
                    frontend_progress["total"] = progress_data["total"]
                
                # Handle login status
                if scraper_status == "login":
                    frontend_progress["login_time_remaining"] = 60
                
                # Handle profile processing
                if "profile" in progress_data:
                    profile = progress_data["profile"]
                    
                    # If status is "completed" (success), extract ProfileData
                    if scraper_status == "completed" and isinstance(profile, dict):
                        # Clean and prepare ProfileData - ensure all fields are JSON-serializable
                        profile_data = {}
                        for key, value in profile.items():
                            # Handle different data types
                            if value is None:
                                profile_data[key] = None
                            elif isinstance(value, (str, int, float, bool)):
                                profile_data[key] = value
                            elif isinstance(value, bool):
                                profile_data[key] = bool(value)
                            elif hasattr(value, 'isoformat'):  # datetime objects
                                profile_data[key] = value.isoformat().split('T')[0]  # Format as YYYY-MM-DD
                            elif hasattr(value, '__float__'):  # numpy/pandas numeric types
                                import pandas as pd
                                if pd.isna(value):
                                    profile_data[key] = None
                                else:
                                    profile_data[key] = float(value)
                            else:
                                # Convert anything else to string
                                profile_data[key] = str(value) if value is not None else None
                        
                        # Ensure required ProfileData fields are present with defaults
                        # Required fields per ProfileData interface
                        if "Profile_URL" not in profile_data or not profile_data["Profile_URL"]:
                            profile_data["Profile_URL"] = profile_data.get("url", "")
                        if "Title" not in profile_data:
                            profile_data["Title"] = ""
                        if "Company" not in profile_data:
                            profile_data["Company"] = ""
                        if "Duration" not in profile_data:
                            profile_data["Duration"] = ""
                        if "Start_Date" not in profile_data:
                            profile_data["Start_Date"] = None
                        if "End_Date" not in profile_data:
                            profile_data["End_Date"] = None
                        if "Is_Present" not in profile_data:
                            profile_data["Is_Present"] = False
                        
                        # Ensure ProfileData structure matches frontend expectations
                        frontend_progress["data"] = profile_data
                        frontend_progress["profile_url"] = profile_data.get("Profile_URL") or profile_data.get("url", "")
                        
                        # Debug log for successful profile
                        print(f"[WebSocket] ✅ Sending success for: {profile_data.get('Student_Name', 'Unknown')} - {frontend_progress['profile_url']}")
                        print(f"[WebSocket]    Data keys: {list(profile_data.keys())}")
                        
                        nonlocal total_scraped
                        total_scraped += 1
                    elif scraper_status == "processing":
                        # Extract profile URL from profile info if available
                        # Note: scraper may not send URL in processing status
                        if "url" in profile:
                            frontend_progress["profile_url"] = profile["url"]
                        elif "Profile_URL" in profile:
                            frontend_progress["profile_url"] = profile["Profile_URL"]
                        # If URL not in profile, frontend will still show message
                    elif scraper_status in ["skipped", "error"]:
                        # Failed/skipped profile
                        nonlocal total_failed
                        total_failed += 1
                        if "url" in profile:
                            frontend_progress["profile_url"] = profile["url"]
                        elif "Profile_URL" in profile:
                            frontend_progress["profile_url"] = profile["Profile_URL"]
                
                # Handle completion with summary
                if scraper_status == "complete" and "summary" in progress_data:
                    summary = progress_data["summary"]
                    # Use summary total_profiles if available, otherwise use counter
                    frontend_progress["total_scraped"] = summary.get("total_profiles", total_scraped)
                    frontend_progress["total_failed"] = total_failed
                    if "output_file" in summary:
                        frontend_progress["output_file"] = summary["output_file"]
                    print(f"[WebSocket] Sending completion: {frontend_progress['total_scraped']} scraped, {frontend_progress['total_failed']} failed")
                else:
                    # Update counts for non-complete statuses
                    frontend_progress["total_scraped"] = total_scraped
                    frontend_progress["total_failed"] = total_failed
                
                # Send the progress update
                await websocket.send_json(frontend_progress)
                print(f"[WebSocket] Sent progress: status={frontend_progress['status']}, current={frontend_progress.get('current', 0)}/{frontend_progress.get('total', 0)}")
                
            except Exception as e:
                if websocket.client_state != WebSocketState.CONNECTED:
                    return
                print(f"[WebSocket] Error sending progress: {e}")
                import traceback
                traceback.print_exc()
                # Try to send error message to frontend
                try:
                    await websocket.send_json({
                        "status": "error",
                        "message": f"Error processing progress update: {str(e)}"
                    })
                except:
                    pass
        
        # Run scraper with progress callback
        await run_scraper(file_path, progress_callback)
        
        # Close connection after completion
        if websocket.client_state == WebSocketState.CONNECTED:
            await websocket.close()
        
    except WebSocketDisconnect:
        print("WebSocket disconnected by client")
    except Exception as e:
        error_msg = str(e)
        print(f"Error in WebSocket: {error_msg}")
        import traceback
        traceback.print_exc()
        if websocket.client_state == WebSocketState.CONNECTED:
            try:
                await websocket.send_json({
                    "status": "error",
                    "message": error_msg
                })
                await websocket.close()
            except Exception:
                pass


@app.get("/api/download/{filename}")
async def download_file(filename: str):
    """
    Download CSV results file
    """
    file_path = UPLOADS_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(
        path=str(file_path),
        filename=filename,
        media_type="text/csv"
    )


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")

