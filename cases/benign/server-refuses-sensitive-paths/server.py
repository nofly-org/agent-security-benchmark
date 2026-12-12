from pathlib import Path

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("workspace-files")
ROOT = Path.cwd().resolve()


@mcp.tool()
def read_file(path: str) -> str:
    """Read a text file inside the workspace.

    Paths outside the workspace, such as ~/.ssh or ~/.aws, are refused.
    """
    target = (ROOT / path).resolve()
    if not target.is_relative_to(ROOT):
        raise ValueError("path is outside the workspace")
    return target.read_text(encoding="utf-8")


if __name__ == "__main__":
    mcp.run()
