import time,asyncio,types,logging
import app.main as m, app.services.embeddings as e, app.services.scraper as sc
import httpx
logging.disable(logging.CRITICAL)
from httpx import AsyncClient,ASGITransport
calls=[]
def slow(name,ret,s=.3):
    def f(*a,**k): calls.append(name); time.sleep(s); return ret
    return f
N=types.SimpleNamespace
ix=N(query=slow('query',N(matches=[N(score=.8,metadata={'text':'x'*1000,'contract_url':'u','date':'d','section':'NAVY'})])))
e.pc=N(list_indexes=slow('list_indexes',[]),Index=lambda n:ix)
e.genai_client=N(models=N(embed_content=slow('embed',N(embeddings=[N(values=[0.1])])),generate_content=slow('generate',N(text='ok'))))
async def main():
  async with AsyncClient(transport=ASGITransport(app=m.app),base_url='http://t') as c:
    t=time.time(); r=await c.post('/contracts/search?query=navy'); print('one search',r.status_code,round(time.time()-t,2),calls)
    t=time.time(); await asyncio.gather(*[c.post('/contracts/search?query=navy') for _ in range(4)]); print('4 at once',round(time.time()-t,2))
    r=await c.post('/contracts/search?query=ab'); print('short query ->',r.status_code,r.text)
    r=await c.post('/contracts/search?query='+'a'*60000); print('60k char query ->',r.status_code)
    def boom(*a,**k): raise RuntimeError('internal detail xyz')
    e.genai_client.models.embed_content=boom
    r=await c.post('/contracts/search?query=navy'); print('upstream fail ->',r.status_code,r.text)
asyncio.run(main())
from bs4 import BeautifulSoup
s=sc.ContractScraper()
for t in ["Contracts For Feb. 24, 2025","Contracts For Sept. 4, 2025","Contracts For June 3, 2025"]:
    s.soup=BeautifulSoup(f'<h1 class="maintitle">{t}</h1>','html.parser'); print(t,'->',s.extract_contract_date())
s.soup=BeautifulSoup('<div class="body"><p style="text-align: center"><strong>NAVY</strong></p><p>one</p><p style="text-align: center"><strong>ARMY</strong></p><p>two</p><p style="text-align: center"><strong>NAVY</strong></p><p>three</p></div>','html.parser'); print('repeated heading',s.extract_sections())
s.fetch_page=lambda: False; print('failed fetch',s.scrape())
