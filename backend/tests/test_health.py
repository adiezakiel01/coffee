async def test_status_check(client):
    response = await client.get("/status")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "coffee brew tracker"}


async def test_health_alias(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "coffee brew tracker"}
