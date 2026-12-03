
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException


class LoginPage:
    # 登录表单定位器
    PHONE = (
        By.CSS_SELECTOR,
        'input[autocomplete="tel"], '
        'input[type="tel"], '
        'input[placeholder*="手机号"], '
        'input[placeholder*="手机号码"]'
    )

    PASSWORD = (
        By.CSS_SELECTOR,
        'input[type="password"], '
        'input[placeholder*="密码"]'
    )

    SUBMIT = (
        By.XPATH,
        '//button[contains(normalize-space(.), "登录")]'
    )

    def __init__(self, driver):
        self.driver = driver
        self.wait = WebDriverWait(driver, 15)

    def open(self, url):
        # 先打开登录页
        target_url = url.rstrip("/") + "/login"
        self.driver.get(target_url)

        print("打开页面：", self.driver.current_url)
        print("页面标题：", self.driver.title)

        try:
            self.wait.until(
                EC.visibility_of_element_located(self.PHONE)
            )
        except TimeoutException:
            self.driver.save_screenshot("login_page_load_failed.png")
            print("页面正文：",
                  self.driver.find_element(By.TAG_NAME, "body").text[:1000])
            raise

    def login_password(self, phone, password):
        try:
            # 输入手机号
            phone_input = self.wait.until(
                EC.visibility_of_element_located(self.PHONE)
            )
            phone_input.clear()
            phone_input.send_keys(phone)

            # 输入密码
            password_input = self.wait.until(
                EC.visibility_of_element_located(self.PASSWORD)
            )
            password_input.clear()
            password_input.send_keys(password)

            # 检查按钮是否存在、可见、可点击
            submit_button = self.wait.until(
                EC.element_to_be_clickable(
                    (By.CSS_SELECTOR, "button.login-btn"))
            )

            submit_button.click()

            print("登录按钮文本：", submit_button.text)
            submit_button.click()

            # 等待路由变化
            self.wait.until(
                lambda d: "/user" in d.current_url
            )

        except TimeoutException:
            self.driver.save_screenshot("login_timeout.png")
            print("登录失败时地址：", self.driver.current_url)
            print("页面标题：", self.driver.title)
            print("页面内容：",
                  self.driver.find_element(By.TAG_NAME, "body").text[:1000])
            raise
