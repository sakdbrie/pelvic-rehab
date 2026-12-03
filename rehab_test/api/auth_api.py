from api.client import ApiClient
class AuthApi(ApiClient):
 def login_password(self,phone,password): return self.post('/api/admin/v1/auth/login/password',{'phone':phone,'password':password})
 def send_sms_code(self,phone,scene='LOGIN'): return self.post('/api/admin/v1/auth/sms-code',{'phone':phone,'scene':scene})
 def login_sms(self,phone,sms_code): return self.post('/api/admin/v1/auth/login/sms',{'phone':phone,'smsCode':sms_code})
 def logout(self): return self.post('/api/admin/v1/auth/logout')
