"""Shared fixtures for backend pytest suite."""
import os
import time
import subprocess
import pytest
import requests
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / "frontend" / ".env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL not set")


def _create_session():
    """Insert test user + session_token via mongosh; return token."""
    token = f"test_session_{int(time.time() * 1000)}"
    js = f"""
use('test_database');
db.user_sessions.deleteMany({{session_token: /^test_session_/}});
db.users.updateOne(
  {{email: 'demo.tester@example.com'}},
  {{$set: {{user_id: 'user_testdemo01', email: 'demo.tester@example.com',
           name: 'مستخدم تجريبي', role: 'admin',
           picture: 'https://ui-avatars.com/api/?name=Demo',
           created_at: new Date().toISOString()}}}},
  {{upsert: true}}
);
db.user_sessions.insertOne({{
  user_id: 'user_testdemo01',
  session_token: '{token}',
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
"""
    subprocess.run(["mongosh", "--quiet", "--eval", js], check=True, capture_output=True)
    return token


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def session_token():
    return _create_session()


@pytest.fixture(scope="session")
def api_client(session_token):
    s = requests.Session()
    s.headers.update({
        "Authorization": f"Bearer {session_token}",
        "Content-Type": "application/json",
    })
    return s


@pytest.fixture(scope="session")
def anon_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s
