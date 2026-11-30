#!/bin/sh
# Starts one static server per built variant of a reproduction and records
# the PIDs, so they can be stopped by PID: sh servers.sh start <repro> | stop
set -e
dir=$(cd "$(dirname "$0")" && pwd)
pids="$dir/.pids"
case "$1" in
  start)
    repro="$2"; port=4401
    for v in beta17 beta20 beta20p; do
      if [ -d "$repro/dist-$v/client" ]; then
        node "$dir/serve.mjs" "$repro/dist-$v/client" $port > /dev/null 2>&1 &
        echo $! >> "$pids"; echo "$v http://127.0.0.1:$port/"
      fi
      port=$((port + 1))
    done ;;
  stop)
    [ -f "$pids" ] && xargs kill < "$pids" 2>/dev/null; rm -f "$pids" ;;
esac
