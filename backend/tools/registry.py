import asyncio
import os
import subprocess
from datetime import datetime
from typing import Any, Callable, Dict


class ToolRegistry:
    def __init__(self):
        self._tools: Dict[str, dict] = {}
        self._register_defaults()

    def register(self, name: str, description: str, params_schema: dict, handler: Callable):
        self._tools[name] = {
            "name": name,
            "description": description,
            "params_schema": params_schema,
            "handler": handler,
        }

    def list_tools(self) -> list:
        return [
            {"name": t["name"], "description": t["description"], "params": t["params_schema"]}
            for t in self._tools.values()
        ]

    async def execute(self, tool_name: str, params: dict) -> Any:
        if tool_name not in self._tools:
            raise ValueError(f"Unknown tool: {tool_name}")
        handler = self._tools[tool_name]["handler"]
        if asyncio.iscoroutinefunction(handler):
            return await handler(**params)
        else:
            loop = asyncio.get_event_loop()
            return await loop.run_in_executor(None, lambda: handler(**params))

    def get_tool_definitions(self) -> list:
        defs = []
        for t in self._tools.values():
            defs.append({
                "name": t["name"],
                "description": t["description"],
                "input_schema": {
                    "type": "object",
                    "properties": t["params_schema"],
                    "required": list(t["params_schema"].keys()),
                },
            })
        return defs

    def _register_defaults(self):
        def run_shell(command: str) -> str:
            try:
                result = subprocess.run(
                    command, shell=True, capture_output=True, text=True, timeout=30
                )
                out = result.stdout.strip()
                err = result.stderr.strip()
                if result.returncode != 0:
                    return f"Error (code {result.returncode}): {err or out}"
                return out or "Command executed successfully (no output)"
            except subprocess.TimeoutExpired:
                return "Error: Command timed out after 30s"
            except Exception as e:
                return f"Error: {str(e)}"

        self.register("run_shell", "Execute a shell command on the Mac terminal",
            {"command": {"type": "string", "description": "The shell command to run"}},
            run_shell)

        def read_file(path: str) -> str:
            try:
                path = os.path.expanduser(path)
                if not os.path.exists(path):
                    return f"File not found: {path}"
                with open(path, "r", encoding="utf-8", errors="ignore") as f:
                    return f.read(4000)
            except Exception as e:
                return f"Error reading file: {str(e)}"

        self.register("read_file", "Read the contents of a file",
            {"path": {"type": "string", "description": "Absolute or ~ path to the file"}},
            read_file)

        def write_file(path: str, content: str) -> str:
            try:
                path = os.path.expanduser(path)
                os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
                with open(path, "w", encoding="utf-8") as f:
                    f.write(content)
                return f"File written: {path}"
            except Exception as e:
                return f"Error writing file: {str(e)}"

        self.register("write_file", "Write content to a file",
            {"path": {"type": "string", "description": "File path"},
             "content": {"type": "string", "description": "Content to write"}},
            write_file)

        def list_directory(path: str) -> str:
            try:
                path = os.path.expanduser(path)
                if not os.path.exists(path):
                    return f"Path not found: {path}"
                items = os.listdir(path)
                result = []
                for item in sorted(items)[:50]:
                    full = os.path.join(path, item)
                    kind = "dir" if os.path.isdir(full) else "file"
                    result.append(f"[{kind}] {item}")
                return "\n".join(result)
            except Exception as e:
                return f"Error: {str(e)}"

        self.register("list_directory", "List files in a directory",
            {"path": {"type": "string", "description": "Directory path (use ~ for home)"}},
            list_directory)

        async def web_search(query: str) -> str:
            try:
                proc = await asyncio.create_subprocess_exec(
                    "curl", "-s", "--max-time", "10",
                    f"https://api.duckduckgo.com/?q={query.replace(' ', '+')}&format=json&no_html=1",
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE
                )
                stdout, _ = await asyncio.wait_for(proc.communicate(), timeout=15)
                import json
                d = json.loads(stdout.decode())
                abstract = d.get("AbstractText", "")
                related = d.get("RelatedTopics", [])
                results = []
                if abstract:
                    results.append(abstract[:400])
                for r in related[:3]:
                    if isinstance(r, dict) and r.get("Text"):
                        results.append(r["Text"][:150])
                return "\n\n".join(results) if results else f"No results found for: {query}"
            except Exception as e:
                return f"Web search error: {str(e)}"

        self.register("web_search", "Search the web for information",
            {"query": {"type": "string", "description": "Search query"}},
            web_search)

        def get_clipboard() -> str:
            try:
                result = subprocess.run(["pbpaste"], capture_output=True, text=True)
                return result.stdout.strip() or "(clipboard is empty)"
            except Exception as e:
                return f"Error: {str(e)}"

        self.register("get_clipboard", "Get the current clipboard content (Mac only)",
            {}, get_clipboard)

        def set_clipboard(text: str) -> str:
            try:
                subprocess.run(["pbcopy"], input=text, text=True)
                return "Clipboard updated"
            except Exception as e:
                return f"Error: {str(e)}"

        self.register("set_clipboard", "Set text to the Mac clipboard",
            {"text": {"type": "string", "description": "Text to copy to clipboard"}},
            set_clipboard)

        def open_app(app_name: str) -> str:
            try:
                result = subprocess.run(["open", "-a", app_name], capture_output=True, text=True)
                if result.returncode != 0:
                    return f"Could not open {app_name}: {result.stderr.strip()}"
                return f"Opened {app_name}"
            except Exception as e:
                return f"Error: {str(e)}"

        self.register("open_app", "Open a Mac application by name",
            {"app_name": {"type": "string", "description": "App name e.g. Safari, Terminal, Calculator"}},
            open_app)

        def get_current_time() -> str:
            return datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        self.register("get_time", "Get the current date and time",
            {}, get_current_time)

        def run_python(code: str) -> str:
            try:
                import io, sys
                old_stdout = sys.stdout
                sys.stdout = io.StringIO()
                local_vars = {}
                exec(code, {"__builtins__": __builtins__}, local_vars)
                output = sys.stdout.getvalue()
                sys.stdout = old_stdout
                if output:
                    return output.strip()
                if local_vars.get("result"):
                    return str(local_vars["result"])
                return "Code executed (no output)"
            except Exception as e:
                return f"Python error: {str(e)}"

        self.register("run_python", "Execute Python code and return the output",
            {"code": {"type": "string", "description": "Python code to execute"}},
            run_python)
