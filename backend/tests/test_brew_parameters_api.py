async def test_create_parameter_for_valid_brew(client):
    brew_response = await client.post("/brews", json={"rating": 8})
    brew_id = brew_response.json()["id"]

    param_response = await client.post(
        f"/brews/{brew_id}/parameters",
        json={"key": "filter_type", "value": "Hario V60-02"},
    )
    assert param_response.status_code == 201
    data = param_response.json()
    assert data["key"] == "filter_type"
    assert data["brew_id"] == brew_id


async def test_create_parameter_for_nonexistent_brew(client):
    response = await client.post(
        "/brews/9999/parameters",
        json={"key": "technique", "value": "Rao spin"},
    )
    assert response.status_code == 404


async def test_delete_brew_parameter(client):
    brew_response = await client.post("/brews", json={"rating": 8})
    brew_id = brew_response.json()["id"]

    param_response = await client.post(
        f"/brews/{brew_id}/parameters",
        json={"key": "filter_type", "value": "Hario V60-02"},
    )
    assert param_response.status_code == 201
    parameter_id = param_response.json()["id"]

    # Verify parameter exists
    list_response = await client.get(f"/brews/{brew_id}/parameters")
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    # Delete the parameter
    delete_response = await client.delete(
        f"/brews/{brew_id}/parameters/{parameter_id}"
    )
    assert delete_response.status_code == 204

    # Verify parameter is gone
    list_response = await client.get(f"/brews/{brew_id}/parameters")
    assert list_response.status_code == 200
    assert len(list_response.json()) == 0

    # Second delete should return 404
    second_delete_response = await client.delete(
        f"/brews/{brew_id}/parameters/{parameter_id}"
    )
    assert second_delete_response.status_code == 404


async def test_delete_parameter_for_wrong_brew(client):
    brew1_response = await client.post("/brews", json={"rating": 8})
    brew1_id = brew1_response.json()["id"]

    brew2_response = await client.post("/brews", json={"rating": 7})
    brew2_id = brew2_response.json()["id"]

    param_response = await client.post(
        f"/brews/{brew1_id}/parameters",
        json={"key": "filter_type", "value": "Hario V60-02"},
    )
    assert param_response.status_code == 201
    parameter_id = param_response.json()["id"]

    # Try to delete using brew2_id
    wrong_brew_delete_response = await client.delete(
        f"/brews/{brew2_id}/parameters/{parameter_id}"
    )
    assert wrong_brew_delete_response.status_code == 404
