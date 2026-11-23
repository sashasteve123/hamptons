#!/bin/bash
curl -s -o /dev/null --max-time 2 http://127.0.0.1:8765/ || { cd /home/user/three-cities && (setsid nohup python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 < /dev/null &) ; sleep 1.5; }
