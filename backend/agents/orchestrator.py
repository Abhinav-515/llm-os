import os
import json
from typing import AsyncGenerator

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")

class Orchestrator:
    def __init__(self, memory_manager, tool_registry):
        self.memory = memory_manager
        self.tools = tool_registry

    async def run_task(self, task: str, session_id: str) -> AsyncGenerator[dict, None]:
        import httpx

        memory_context = self.memory.build_memory_context(task)
        tools_used = []
        tool_defs = self.tools.list_tools()

        tools_prompt = "\n".join([
            f"- {t['name']}: {t['description']}. Params: {list(t['params'].keys())}"
            for t in tool_defs
        ])

        system_prompt = f"""You are an LLM OS — an AI agent running on the user's Mac.
You have these tools available:
{tools_prompt}

To use a tool, respond with EXACTLY this JSON format (nothing else before it):
TOOL_CALL: {{"tool": "tool_name", "params": {{"param1": "value1"}}}}

After seeing a tool result, continue reasoning and call more tools or give a final answer.
When done, give a clear final answer starting with FINAL_ANSWER:

{memory_context}
"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": task}
        ]

        yield {"type": "thinking", "message": "Analyzing task..."}

        max_iterations = 8
        for iteration in range(max_iterations):
            try:
                async with httpx.AsyncClient(timeout=30) as client:
                    response = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {GROQ_API_KEY}",
                            "Content-Type": "application/json"
                        },
                        json={
                            "model": "llama-3.3-70b-versatile",
                            "messages": messages,
                            "max_tokens": 2048,
                            "temperature": 0.1
                        }
                    )
                    data = response.json()
                    if "error" in data:
                        yield {"type": "error", "message": str(data["error"])}
                        break
                    content = data["choices"][0]["message"]["content"].strip()
            except Exception as e:
                yield {"type": "error", "message": f"API error: {str(e)}"}
                break

            if "TOOL_CALL:" in content:
                try:
                    json_str = content.split("TOOL_CALL:")[1].strip()
                    brace_start = json_str.index("{")
                    brace_end = json_str.rindex("}") + 1
                    json_str = json_str[brace_start:brace_end]
                    tool_data = json.loads(json_str)
                    tool_name = tool_data["tool"]
                    tool_params = tool_data.get("params", {})
                    tools_used.append(tool_name)

                    reasoning = content.split("TOOL_CALL:")[0].strip()
                    if reasoning:
                        yield {"type": "reasoning", "message": reasoning}

                    yield {"type": "tool_call", "tool": tool_name, "params": tool_params}

                    try:
                        result = await self.tools.execute(tool_name, tool_params)
                        result_str = str(result)[:2000]
                        yield {"type": "tool_result", "tool": tool_name, "result": result_str}
                        messages.append({"role": "assistant", "content": content})
                        messages.append({"role": "user", "content": f"Tool result for {tool_name}:\n{result_str}\n\nContinue with the task."})
                    except Exception as e:
                        err = f"Tool error: {str(e)}"
                        yield {"type": "tool_error", "tool": tool_name, "error": err}
                        messages.append({"role": "assistant", "content": content})
                        messages.append({"role": "user", "content": f"Tool error: {err}\nTry a different approach."})
                except Exception as e:
                    yield {"type": "error", "message": f"Failed to parse tool call: {str(e)}"}
                    break

            elif "FINAL_ANSWER:" in content:
                final = content.split("FINAL_ANSWER:")[1].strip()
                yield {"type": "complete", "message": final, "tools_used": tools_used}
                self.memory.save_episode(session_id, task, final, tools_used)
                break

            else:
                yield {"type": "complete", "message": content, "tools_used": tools_used}
                self.memory.save_episode(session_id, task, content, tools_used)
                break
        else:
            yield {"type": "complete", "message": "Max iterations reached.", "tools_used": tools_used}
            self.memory.save_episode(session_id, task, "Max iterations", tools_used)
