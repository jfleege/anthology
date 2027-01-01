"""Local-only Anthology server: static files plus validated JSON writes.

Run: python3 serve.py
Open: http://127.0.0.1:8000
No dependencies, credentials, GitHub commits, or network exposure.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote
from datetime import date
import argparse
import json
import re
import threading

from scripts.update_indexes import ROOT, CATEGORIES, SAFE_ID, atomic_json, update_indexes

WRITE_LOCK = threading.Lock()
MAX_BODY = 25000

def validate(raw):
    if not isinstance(raw, dict):
        raise ValueError("Expected an entry object.")
    category, entry_id = raw.get("category"), raw.get("id")
    if category not in CATEGORIES or not isinstance(entry_id, str) or not SAFE_ID.fullmatch(entry_id) or entry_id.lower() == "index":
        raise ValueError("Invalid category or entry ID.")
    def field(name, limit, required=False):
        val = raw.get(name,"")
        if not isinstance(val,str):
            raise ValueError(f"Invalid {name}.")
        val = val.strip()
        if len(val)>limit or (required and not val):
            raise ValueError(f"Invalid {name}.")
        return val
    title = field("title",160,True)
    creator = field("creator",160)
    logged = field("date",10)
    if logged:
        date.fromisoformat(logged)
    rating = raw.get("rating")
    if rating is not None and (type(rating) not in (float,int) or not 0 <= rating <= 5):
        raise ValueError("Rating must be between 0 and 5.")
    year = raw.get("year")
    if year is not None and (type(year) is not int or not 1 <= year <= 2100):
        raise ValueError("Invalid release year.")
    color = field("color",7)
    if not re.fullmatch(r"#[0-9a-fA-F]{6}",color):
        color = "#17616d"
    cover = field("cover",1000)
    url = urlsplit(cover)
    if cover and (url.scheme not in ("","https","http") or (url.scheme=="" and (url.netloc or cover.startswith("//")))):
        raise ValueError("Use a local image path or an HTTP(S) URL.")
    return dict(id=entry_id,category=category,title=title,creator=creator,year=year,date=logged,rating=rating,color=color,cover=cover,notes=field("notes",4000))

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def _json(self,status,body):
        encoded=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)
    def _local_host(self):
        # Blocks DNS rebinding and remote origins. Listener is bound to loopback only.
        host=self.headers.get("Host","")
        return host in (f"127.0.0.1:{self.server.server_port}",f"localhost:{self.server.server_port}")
    def do_GET(self):
        if not self._local_host():
            self.send_error(403)
            return
        path=urlsplit(self.path).path
        if path=="/api/health":
            self._json(200,{"anthology":True})
            return
        # Never serve version control or hidden files from the local project.
        if any(part.startswith(".") for part in unquote(path).split("/") if part):
            self.send_error(403)
            return
        if re.fullmatch(r"/content/(books|movies|music|games|art)/index\.json",path):
            with WRITE_LOCK:
                update_indexes()
        super().do_GET()
    def do_POST(self):
        if self.path!="/api/entries":
            self._json(404,{"error":"Unknown route."})
            return
        origin=self.headers.get("Origin")
        if not self._local_host() or origin != f"http://{self.headers.get('Host')}":
            self._json(403,{"error":"Only the local Anthology page may save entries."})
            return
        if self.headers.get_content_type()!="application/json":
            self._json(415,{"error":"Send JSON."})
            return
        try:
            size=int(self.headers.get("Content-Length",0))
            if not 1<=size<=MAX_BODY:
                raise ValueError("Entry is too large or empty.")
            record=validate(json.loads(self.rfile.read(size)))
            folder=ROOT/"content"/record["category"]
            dest=folder/(record["id"]+".json")
            if folder.is_symlink() or dest.is_symlink() or folder.resolve().parent != (ROOT/"content").resolve():
                raise ValueError("Invalid content path.")
            with WRITE_LOCK:
                atomic_json(dest,record)
                update_indexes()
            self._json(200,record)
        except (ValueError, TypeError, OSError) as exc:
            self._json(400,{"error":str(exc)})

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8000)
    args=parser.parse_args()
    print("Collection:",update_indexes(),flush=True)
    server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    print(f"Anthology is open at http://127.0.0.1:{args.port} (local JSON saving enabled)",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally:server.server_close()
