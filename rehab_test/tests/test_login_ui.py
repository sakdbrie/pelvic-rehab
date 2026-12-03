
import pytest
from config import TEST_PHONE, TEST_PASSWORD
from pages.login_page import LoginPage


@pytest.mark.ui
@pytest.mark.smoke
def test_login_to_user_page(browser, web_url):
    """管理后台登录成功后进入用户管理页面"""

    if not TEST_PHONE or not TEST_PASSWORD:
        pytest.skip("请在 .env 中配置专用测试账号")

    page = LoginPage(browser)
    page.open(web_url)
    page.login_password(TEST_PHONE, TEST_PASSWORD)

    # 验证登录后跳转
    assert "/user" in browser.current_url, (
        f"登录后未进入用户管理页面，当前地址：{browser.current_url}"
    )

    # 验证页面内容
    body_text = browser.find_element("tag name", "body").text
    assert "用户管理" in body_text, (
        f"页面未找到用户管理内容，当前页面文本：{body_text[:500]}"
    )
