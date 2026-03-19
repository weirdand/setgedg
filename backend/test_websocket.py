import asyncio
import websockets
import json

async def test_websocket():
    uri = "ws://localhost:8000/api/devices/ws"
    async with websockets.connect(uri) as websocket:
        for i in range(5):  # Получим 5 обновлений
            response = await websocket.recv()
            data = json.loads(response)
            print(f"Update {i+1}: {len(data['devices'])} devices found")
            await asyncio.sleep(2)

asyncio.run(test_websocket())
