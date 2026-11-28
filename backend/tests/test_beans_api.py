async def test_create_bean_with_altitude(client):
    response = await client.post(
        "/beans",
        json={
            "name": "Ethiopia Yirgacheffe",
            "roaster": "Five Elephant",
            "origin": "Ethiopia",
            "process": "washed",
            "altitude": 1800,
            "roast_date": "2026-06-01",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Ethiopia Yirgacheffe"
    assert data["altitude"] == 1800
    assert "id" in data


async def test_get_bean_with_altitude(client):
    bean_response = await client.post(
        "/beans",
        json={
            "name": "Test Altitude Bean",
            "altitude": 1950,
        },
    )
    bean_id = bean_response.json()["id"]

    list_response = await client.get("/beans")
    assert list_response.status_code == 200
    beans = list_response.json()
    found = next((b for b in beans if b["id"] == bean_id), None)
    assert found is not None
    assert found["altitude"] == 1950

    get_response = await client.get(f"/beans/{bean_id}")
    assert get_response.status_code == 200
    assert get_response.json()["altitude"] == 1950


async def test_update_bean_altitude(client):
    bean_response = await client.post(
        "/beans",
        json={
            "name": "Test Altitude Bean",
            "altitude": 1800,
        },
    )
    bean_id = bean_response.json()["id"]

    update_response = await client.patch(
        f"/beans/{bean_id}",
        json={"altitude": 1950},
    )
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["altitude"] == 1950

    get_response = await client.get(f"/beans/{bean_id}")
    assert get_response.status_code == 200
    assert get_response.json()["altitude"] == 1950

async def test_get_bean_not_found(client):
    response = await client.get("/beans/9999")
    assert response.status_code == 404
