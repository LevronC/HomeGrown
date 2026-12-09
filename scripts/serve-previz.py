"""Local-only authoring server. Not imported by or shipped with any product app."""
import http.server,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
print('Previz: http://127.0.0.1:8765/lab/previz/',flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1',8765),http.server.SimpleHTTPRequestHandler).serve_forever()
