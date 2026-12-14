"""Provision one new local key without printing it. Refuse to replace existing credentials."""
import hashlib
import os
import secrets
from pathlib import Path

BASE = Path(__file__).resolve().parent
private = BASE / 'private'
private.mkdir(exist_ok=True, mode=0o700)
digest = private / 'access.sha256'
key = private / 'access.txt'
if digest.exists() or key.exists():
    raise SystemExit('Key files already exist. No changes made.')
secret = secrets.token_urlsafe(32).encode('ascii')
for path, data in [(key, secret), (digest, hashlib.sha256(secret).hexdigest().encode('ascii'))]:
    with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), 'wb') as out:
        out.write(data)
if hasattr(os, 'geteuid') and os.geteuid() == 0:
    os.chown(digest, 10001, 10001)
print('Key created in private/access.txt. Keep this file private.')
