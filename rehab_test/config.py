import os
from dotenv import load_dotenv
load_dotenv()
WEB_BASE_URL=os.getenv('WEB_BASE_URL','http://localhost:5173').rstrip('/')
API_BASE_URL=os.getenv('API_BASE_URL','http://localhost:8080').rstrip('/')
TEST_PHONE=os.getenv('TEST_PHONE','')
TEST_PASSWORD=os.getenv('TEST_PASSWORD','')
HEADLESS=os.getenv('HEADLESS','false').lower()=='true'
