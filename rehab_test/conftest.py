import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from config import HEADLESS, WEB_BASE_URL


@pytest.fixture
def browser():
    options = Options()

    if HEADLESS:
        options.add_argument("--headless=new")

    options.add_argument("--window-size=1440,1000")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    driver = webdriver.Chrome(options=options)

    # 统一使用显式等待，不再设置隐式等待
    driver.set_page_load_timeout(30)
    driver.set_script_timeout(20)

    yield driver

    driver.quit()


@pytest.fixture
def web_url():
    return WEB_BASE_URL