#!/usr/bin/env python
"""Test WebSocket endpoint"""
import asyncio
import websockets
import json

async def test_websocket():
    uri = "ws://localhost:8000/ws/scrape"
    
    try:
        async with websockets.connect(uri) as websocket:
            print("✅ WebSocket connected!")
            
            # Send test message
            test_data = {
                "file_path": "test.xlsx"
            }
            await websocket.send(json.dumps(test_data))
            print(f"✅ Sent: {test_data}")
            
            # Wait for response
            response = await websocket.recv()
            print(f"✅ Received: {response}")
            
    except ConnectionRefusedError:
        print("❌ Connection refused - Is the server running?")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    print("Testing WebSocket connection...")
    asyncio.run(test_websocket())


















