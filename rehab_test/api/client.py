import requests
class ApiClient:
 def __init__(self,base_url):
  self.base_url=base_url.rstrip('/'); self.session=requests.Session()
 def post(self,path,body=None): return self.session.post(self.base_url+path,json=body,timeout=15)
 def get(self,path,params=None): return self.session.get(self.base_url+path,params=params,timeout=15)
 def bearer(self,token): self.session.headers['Authorization']=f'Bearer {token}'
