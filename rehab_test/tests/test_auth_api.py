import pytest
from config import API_BASE_URL, TEST_PHONE, TEST_PASSWORD
from api.auth_api import AuthApi


@pytest.mark.api
@pytest.mark.smoke
def test_password_login_contract():
    if not TEST_PHONE or not TEST_PASSWORD:
        pytest.skip('在.env配置专用测试账号')

    r = AuthApi(API_BASE_URL).login_password(
        TEST_PHONE, TEST_PASSWORD
    )

    assert r.status_code == 200, r.text

    result = r.json()

    # 后端约定：code=0 表示成功
    assert result.get("code") == 0, (
        f"登录失败：{result.get('message')}"
    )

    data = result.get("data")
    assert isinstance(data, dict), f"登录数据异常：{data}"

    assert data.get("accessToken"), "未返回 accessToken"

    user = data.get("user")
    assert isinstance(user, dict), f"用户信息异常：{user}"

    assert user.get("permissions") is not None, (
        "未返回用户权限信息"
    )


@pytest.mark.api
def test_invalid_phone_rejected():
    r = AuthApi(API_BASE_URL).login_password('not-a-phone', 'dummy')

    assert r.status_code == 200, (
        f"HTTP状态码异常：{r.status_code}，响应：{r.text}"
    )

    result = r.json()
    assert result.get('code') == 400, (
        f"预期业务错误码为400，实际响应：{result}"
    )
