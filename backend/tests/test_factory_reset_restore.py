"""
Factory Reset Module - Restore Feature Tests
Tests for: Auto-Backup toggle, Restore from file endpoint, 4 tabs verification
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
SUPERADMIN_EMAIL = "superadmin@bijnisbooks.com"
SUPERADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def auth_token():
    """Get superadmin auth token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": SUPERADMIN_EMAIL,
        "password": SUPERADMIN_PASSWORD
    })
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip(f"Authentication failed: {response.status_code}")


@pytest.fixture
def api_client(auth_token):
    """Authenticated API client"""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {auth_token}"
    })
    return session


class TestRestoreFromFileEndpoint:
    """Tests for POST /api/admin/restore-from-file endpoint"""
    
    def test_restore_requires_authentication(self):
        """Test that restore endpoint requires authentication"""
        response = requests.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": "admin123",
            "categories": ["sales"],
            "backup_data": {"sales": []}
        })
        # Should return 401/403 without auth
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("PASS: Restore endpoint requires authentication")
    
    def test_restore_validates_password_correctly(self, api_client):
        """Test that restore endpoint rejects invalid password"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": "wrong_password_123",
            "categories": ["sales"],
            "backup_data": {"sales": []}
        })
        assert response.status_code == 401, f"Expected 401 for invalid password, got {response.status_code}"
        data = response.json()
        assert "invalid password" in data.get("detail", "").lower() or "password" in data.get("detail", "").lower()
        print("PASS: Restore endpoint validates password correctly")
    
    def test_restore_requires_categories(self, api_client):
        """Test that restore endpoint requires categories parameter"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": SUPERADMIN_PASSWORD,
            "backup_data": {"sales": []}
        })
        # Should fail validation - missing required field
        assert response.status_code == 422, f"Expected 422 for missing categories, got {response.status_code}"
        print("PASS: Restore endpoint requires categories")
    
    def test_restore_requires_backup_data(self, api_client):
        """Test that restore endpoint requires backup_data parameter"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": SUPERADMIN_PASSWORD,
            "categories": ["sales"]
        })
        # Should fail validation - missing required field
        assert response.status_code == 422, f"Expected 422 for missing backup_data, got {response.status_code}"
        print("PASS: Restore endpoint requires backup_data")
    
    def test_restore_with_valid_credentials_empty_data(self, api_client):
        """Test restore with valid credentials and empty data (should succeed without restoring anything)"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": SUPERADMIN_PASSWORD,
            "categories": ["sales"],
            "backup_data": {"sales": []}  # Empty array - nothing to restore
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        assert "categories_restored" in data
        print("PASS: Restore with valid credentials and empty data succeeds")
    
    def test_restore_with_multiple_categories(self, api_client):
        """Test restore with multiple categories"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": SUPERADMIN_PASSWORD,
            "categories": ["sales", "customers", "inventory"],
            "backup_data": {
                "sales": [],
                "customers": [],
                "inventory": []
            }
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print("PASS: Restore with multiple categories works")
    
    def test_restore_ignores_invalid_categories(self, api_client):
        """Test that restore ignores invalid/unknown categories"""
        response = api_client.post(f"{BASE_URL}/api/admin/restore-from-file", json={
            "password": SUPERADMIN_PASSWORD,
            "categories": ["invalid_category", "nonexistent"],
            "backup_data": {}
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert data.get("success") == True
        print("PASS: Restore ignores invalid categories gracefully")


class TestBackupEndpointStillWorks:
    """Verify backup endpoint still works after restore feature added"""
    
    def test_backup_endpoint_returns_valid_json(self, api_client):
        """Test that backup endpoint returns valid backup data"""
        response = api_client.get(f"{BASE_URL}/api/admin/backup")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify backup structure
        assert "backup_date" in data, "Missing backup_date in response"
        assert "tenant_id" in data, "Missing tenant_id in response"
        assert "data" in data, "Missing data in response"
        print(f"PASS: Backup endpoint returns valid JSON with {len(data.get('data', {}))} collections")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
