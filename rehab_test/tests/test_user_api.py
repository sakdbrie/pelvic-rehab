import pytest
from config import API_BASE_URL,TEST_PHONE,TEST_PASSWORD
from api.auth_api import AuthApi
from api.user_api import UserApi
@pytest.fixture
def authed_api():
 if not TEST_PHONE or not TEST_PASSWORD: pytest.skip('在.env配置专用测试账号')
 r=AuthApi(API_BASE_URL).login_password(TEST_PHONE,TEST_PASSWORD); assert r.status_code==200,r.text
 a=UserApi(API_BASE_URL); a.bearer(r.json()['data']['accessToken']); return a
@pytest.mark.api
@pytest.mark.smoke
def test_users_requires_auth():
 r=UserApi(API_BASE_URL).list_users(); assert r.status_code in (401,403),r.text
@pytest.mark.api
@pytest.mark.smoke
def test_users_page_contract(authed_api):
 r=authed_api.list_users(); assert r.status_code==200,r.text
 d=r.json()['data']; assert isinstance(d['records'],list); assert isinstance(d['total'],int)
