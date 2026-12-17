#!/usr/bin/env python3
"""Wrap the built tour (index.html) in a password gate.
The page is encrypted (AES-256-GCM, key from PBKDF2-SHA256, 250k iterations), so the
tour cannot be read from the page source without the password.
Usage: LOTUS_PASS='...' python3 scripts/encrypt.py build/tour.html index.html"""
import os, sys, base64, json, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
src, dst = sys.argv[1], sys.argv[2]
pw = os.environ['LOTUS_PASS'].encode()
data = open(src, 'rb').read()
salt, iv, it = os.urandom(16), os.urandom(12), 250000
key = hashlib.pbkdf2_hmac('sha256', pw, salt, it, 32)
ct = AESGCM(key).encrypt(iv, data, None)
b = lambda x: base64.b64encode(x).decode()
payload = json.dumps({'s': b(salt), 'i': b(iv), 'n': it, 'c': b(ct)})
html = open(os.path.join(os.path.dirname(__file__), 'gate.html'), encoding='utf-8').read().replace('__PAYLOAD__', payload)
open(dst, 'w', encoding='utf-8').write(html)
print('wrote', dst, len(html) // 1024, 'KB')
