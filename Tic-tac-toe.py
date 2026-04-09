from pathlib import Path
import socketserver
from http.server import SimpleHTTPRequestHandler


HOST = "127.0.0.1"
PORT = 8000


def run_server() -> None:
    project_root = Path(__file__).resolve().parent

    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(project_root), **kwargs)

    with socketserver.TCPServer((HOST, PORT), Handler) as httpd:
        print(f"Serving Tic-Tac-Toe at http://{HOST}:{PORT}/index.html")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    run_server()