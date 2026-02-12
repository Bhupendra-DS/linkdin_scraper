#!/usr/bin/env python
"""Quick test to verify all dependencies are installed"""
try:
    import fastapi
    import uvicorn
    import playwright
    import pandas
    import openpyxl
    import PyPDF2
    import requests
    from fastapi import File, UploadFile
    import websockets
    print("✅ All dependencies installed successfully!")
    print(f"FastAPI: {fastapi.__version__}")
    print(f"Pandas: {pandas.__version__}")
    print("Ready to start the server!")
except ImportError as e:
    print(f"❌ Missing dependency: {e}")
    print("Run: pip install -r requirements.txt")


















