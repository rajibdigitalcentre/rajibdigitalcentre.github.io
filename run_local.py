"""Optional loopback-only launcher. No dependencies beyond Python 3.8+."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import threading
import webbrowser

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.mjs': 'text/javascript', '.js': 'text/javascript',
                      '.wasm': 'application/wasm', '.onnx': 'application/octet-stream',
                      '.gz': 'application/gzip', '.woff2': 'font/woff2'}
    def list_directory(self, path):
        self.send_error(403)
    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent)
    try:
        httpd = ThreadingHTTPServer(('127.0.0.1', 8765), Handler)
    except OSError:
        httpd = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    with httpd:
        url = 'http://%s:%s/' % httpd.server_address
        print('RDC Smart Digital Tools is running at', url, flush=True)
        print('Keep this window open. To stop the local server, press Ctrl+C.', flush=True)
        threading.Timer(.35, webbrowser.open, args=(url,)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
