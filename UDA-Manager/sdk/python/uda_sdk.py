import requests
class UDAClient:
 def __init__(self,base_url,token):
  self.base=base_url.rstrip("/");self.s=requests.Session();self.s.headers["Authorization"]="Bearer "+token
 def devices(self):
  r=self.s.get(self.base+"/api/v1/devices",timeout=15);r.raise_for_status();return r.json()
 def tasks(self):
  r=self.s.get(self.base+"/api/v1/tasks",timeout=15);r.raise_for_status();return r.json()
 def create_task(self,device_id,task_type,payload=None):
  r=self.s.post(self.base+"/api/v1/tasks",json={"device_id":device_id,"task_type":task_type,"payload":payload or {}},timeout=15);r.raise_for_status();return r.json()
