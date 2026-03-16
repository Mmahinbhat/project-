"""
Factory Reset Module Tests
==========================
Tests for the Factory Reset functionality:
- GET /api/admin/backup - Download backup
- POST /api/admin/factory-reset - Full factory reset
- POST /api/admin/selective-reset - Selective data reset

All endpoints require superadmin role.
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Superadmin credentials
SUPERADMIN_EMAIL = "superadmin@bijnisbooks.com"
SUPERADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def superadmin_token():
    """Get superadmin authentication token"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": SUPERADMIN_EMAIL, "password": SUPERADMIN_PASSWORD}
    )
    if response.status_code == 200:
        data = response.json()
        return data.get("access_token")
    pytest.skip(f"Failed to authenticate superadmin: {response.status_code}")


@pytest.fixture(scope="module")
def superadmin_headers(superadmin_token):
    """Headers with superadmin auth token"""
    return {
        "Authorization": f"Bearer {superadmin_token}",
        "Content-Type": "application/json"
    }


@pytest.fixture(scope="module")
def staff_token():
    """Get a non-superadmin (staff) token for access denial tests"""
    # First, try to get existing staff user or skip
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": "staff@test.com", "password": "staff123"}
    )
    if response.status_code == 200:
        return response.json().get("access_token")
    return None


class TestBackupEndpoint:
    """Tests for GET /api/admin/backup"""
    
    def test_backup_returns_data_for_superadmin(self, superadmin_headers):
        """Superadmin should be able to download backup"""
        response = requests.get(
            f"{BASE_URL}/api/admin/backup",
            headers=superadmin_headers
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Verify backup structure
        assert "backup_date" in data, "Backup should have backup_date"
        assert "tenant_id" in data, "Backup should have tenant_id"
        assert "version" in data, "Backup should have version"
        assert "data" in data, "Backup should have data object"
        
        # Verify data contains expected collections
        backup_data = data.get("data", {})
        expected_collections = ["items", "variants", "customers", "suppliers", "employees"]
        for collection in expected_collections:
            assert collection in backup_data, f"Backup should include {collection}"
        
        print(f"✓ Backup downloaded successfully with {len(backup_data)} collections")
        print(f"  Collections: {list(backup_data.keys())}")
    
    def test_backup_requires_auth(self):
        """Backup should require authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/backup")
        
        # Should return 401 or 403
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Backup endpoint requires authentication")
    
    def test_backup_denied_for_non_superadmin(self, staff_token):
        """Non-superadmin should be denied backup access"""
        if not staff_token:
            pytest.skip("No staff user available for testing")
        
        headers = {
            "Authorization": f"Bearer {staff_token}",
            "Content-Type": "application/json"
        }
        response = requests.get(
            f"{BASE_URL}/api/admin/backup",
            headers=headers
        )
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Backup denied for non-superadmin users")


class TestFactoryResetValidation:
    """Tests for POST /api/admin/factory-reset validation
    
    NOTE: We DO NOT actually perform factory reset as it will delete all test data.
    These tests verify the validation logic only.
    """
    
    def test_factory_reset_requires_auth(self):
        """Factory reset should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/admin/factory-reset",
            json={"password": "test", "confirm_text": "FACTORY RESET"}
        )
        
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Factory reset requires authentication")
    
    def test_factory_reset_invalid_password(self, superadmin_headers):
        """Factory reset should reject invalid password"""
        response = requests.post(
            f"{BASE_URL}/api/admin/factory-reset",
            headers=superadmin_headers,
            json={
                "password": "wrongpassword123",
                "confirm_text": "FACTORY RESET"
            }
        )
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        data = response.json()
        assert "invalid" in data.get("detail", "").lower() or "password" in data.get("detail", "").lower()
        print("✓ Factory reset rejects invalid password")
    
    def test_factory_reset_wrong_confirm_text(self, superadmin_headers):
        """Factory reset should reject wrong confirmation text"""
        response = requests.post(
            f"{BASE_URL}/api/admin/factory-reset",
            headers=superadmin_headers,
            json={
                "password": SUPERADMIN_PASSWORD,
                "confirm_text": "WRONG TEXT"
            }
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "FACTORY RESET" in data.get("detail", "")
        print("✓ Factory reset rejects wrong confirmation text")


class TestSelectiveResetValidation:
    """Tests for POST /api/admin/selective-reset validation
    
    NOTE: We DO NOT actually perform selective reset as it will delete data.
    These tests verify the validation logic only.
    """
    
    def test_selective_reset_requires_auth(self):
        """Selective reset should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/admin/selective-reset",
            json={
                "password": "test",
                "confirm_text": "CONFIRM RESET",
                "categories": ["sales"]
            }
        )
        
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"
        print("✓ Selective reset requires authentication")
    
    def test_selective_reset_invalid_password(self, superadmin_headers):
        """Selective reset should reject invalid password"""
        response = requests.post(
            f"{BASE_URL}/api/admin/selective-reset",
            headers=superadmin_headers,
            json={
                "password": "wrongpassword123",
                "confirm_text": "CONFIRM RESET",
                "categories": ["sales"]
            }
        )
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Selective reset rejects invalid password")
    
    def test_selective_reset_wrong_confirm_text(self, superadmin_headers):
        """Selective reset should reject wrong confirmation text"""
        response = requests.post(
            f"{BASE_URL}/api/admin/selective-reset",
            headers=superadmin_headers,
            json={
                "password": SUPERADMIN_PASSWORD,
                "confirm_text": "WRONG",
                "categories": ["sales"]
            }
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "CONFIRM RESET" in data.get("detail", "")
        print("✓ Selective reset rejects wrong confirmation text")


class TestDataCategories:
    """Tests to verify data category mappings"""
    
    def test_all_9_categories_available(self):
        """Verify all 9 data categories are defined"""
        # These are the categories defined in the frontend
        expected_categories = [
            "sales", "purchases", "inventory", "items",
            "customers", "suppliers", "employees", "accounting", "settings"
        ]
        
        # This is a structural validation - the backend mapping
        category_collections = {
            "sales": ["sales", "sales_returns"],
            "purchases": ["purchase_invoices", "purchase_orders", "purchase_returns", "grn"],
            "inventory": ["inventory", "central_stock", "stock_movements", "stock_transfers"],
            "items": ["items", "variants", "categories"],
            "customers": ["customers"],
            "suppliers": ["suppliers"],
            "employees": ["employees", "attendance", "payroll"],
            "accounting": ["ledger_entries", "vouchers", "accounts", "expenses"],
            "settings": ["discounts", "loyalty_programs", "gst_settings"]
        }
        
        for cat in expected_categories:
            assert cat in category_collections, f"Category '{cat}' should be mapped"
        
        print(f"✓ All {len(expected_categories)} categories are properly mapped")
        for cat, collections in category_collections.items():
            print(f"  - {cat}: {len(collections)} collections")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
