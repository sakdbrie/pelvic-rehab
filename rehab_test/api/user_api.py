from api.client import ApiClient
class UserApi(ApiClient):
 def list_users(self,page=1,size=30,keyword=None,role=None):
  p={'page':page,'size':size}
  if keyword: p['keyword']=keyword
  if role: p['role']=role
  return self.get('/api/admin/v1/system/users',p)
