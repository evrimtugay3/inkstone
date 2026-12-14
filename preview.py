"""Serve a local development build on loopback only."""
import os
from pathlib import Path

base = Path(__file__).resolve().parent
private = base / 'private'
os.environ['INKSTONE_PUBLIC'] = 'dist'
os.environ['INKSTONE_DB'] = str(private / 'preview.sqlite')
from server import InkstoneServer

if not (base / 'dist/app.js').exists() or not (private / 'access.sha256').exists():
    raise SystemExit('First run npm run build and python create_key.py.')
origin = 'http://localhost:8080'
digest = (private / 'access.sha256').read_bytes().strip()
with InkstoneServer(('127.0.0.1', 8080), digest, origin) as server:
    print('Open ' + origin)
    server.serve_forever()
